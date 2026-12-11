/**
 * MAYS native guard plugin — admission control for native child sessions.
 *
 * Reuses scripts/lib/guard.mjs, config/loop-guard.json, config/allowlist.json and
 * config/model-catalog.json. It never calls a model, never starts a session and owns
 * no persistent state beyond the in-memory slot map.
 *
 * Fail-closed: if the policy cannot be loaded, native delegation is denied.
 *
 * Design notes (D01 review):
 * - Billing and availability come from config/allowlist.json, not from the provider
 *   namespace. The catalog only resolves a full model ID to its short ID.
 * - A slot is NOT released when a tool call returns: a returned subagent call does not
 *   mean the child session has finished. Release happens on the owning session's
 *   idle/deleted/error event, on an explicit abort, or via the stale-slot reaper.
 * - Native admission always uses live caps. MOCK_SCENARIO / a non-default OPENCODE_BIN
 *   must never widen the limits for a real TUI session.
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const DELEGATION_TOOLS = new Set(["task", "subagent"]);
const ABORT_EVENT_TYPES = new Set(["session.idle", "session.deleted", "session.error"]);

/** Roles that must never delegate. */
/** Roles allowed to start child sessions. Everything else is blocked. */
const DELEGATOR_AGENTS = new Set(["commander", "task-commander"]);

/** Roles that must never delegate. */
const NO_DELEGATE_AGENTS = new Set([
  "task-observer",
  "reviewer-01",
  "reviewer-02",
  "security-reviewer",
  "architect",
  "explorer",
  "visual-reviewer",
  "test-runner",
  "test-developer",
  "analysis-01",
  "analysis-02",
  "analysis-03",
  "documentation",
  "infrastructure",
  "git-agent",
]);

const ALLOWED_BILLING = new Set(["FREE_TIER", "GO_SUBSCRIPTION_INCLUDED", "GO_SUBSCRIPTION_GO_PLUS"]);

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

/**
 * Adapter policy lives next to the plugin in the consuming repository:
 *   <workspace>/.opencode/mays-guard.json
 * It contains no absolute path, only the env var name and the pinned hash of the
 * central implementation. Absent policy means "the guard lives in this workspace".
 */
function loadAdapterPolicy(workspace) {
  return readJson(join(workspace, ".opencode", "mays-guard.json"));
}

/**
 * Canonical checkout of the current repository, derived from its own .git entry.
 * For a linked worktree `.git` is a file pointing at
 * `<canonical>/.git/worktrees/<name>`, so the canonical root is the part before
 * `/.git/`. Nothing is searched on the filesystem: only this declared path is read.
 */
function canonicalCheckout(workspace) {
  const dotGit = join(workspace, ".git");
  try {
    if (statSync(dotGit).isDirectory()) return workspace;
  } catch {
    return null;
  }
  try {
    const text = readFileSync(dotGit, "utf8").trim();
    const match = /^gitdir:\s*(.+)$/.exec(text);
    if (!match) return null;
    const gitdir = match[1];
    const marker = gitdir.lastIndexOf("/.git/");
    if (marker < 0) return null;
    return gitdir.slice(0, marker);
  } catch {
    return null;
  }
}

/**
 * Resolve a sibling project by NAME only, next to the canonical checkout.
 * A name containing a slash or `..` is rejected, so this cannot traverse or
 * search arbitrary locations.
 */
function resolveGuardProject(workspace, projectName) {
  if (typeof projectName !== "string" || !/^[A-Za-z0-9._-]+$/.test(projectName)) return null;
  if (projectName === "." || projectName === "..") return null;
  const canonical = canonicalCheckout(workspace);
  if (!canonical) return null;
  return join(dirname(canonical), projectName);
}

function resolveGuardRoot({ options, workspace, policy }) {
  if (typeof options?.guardRoot === "string" && options.guardRoot.length > 0) return options.guardRoot;
  const envName = typeof policy?.guardRootEnv === "string" ? policy.guardRootEnv : "MAYS_GUARD_ROOT";
  if (typeof process.env[envName] === "string" && process.env[envName].length > 0) return process.env[envName];
  const project = resolveGuardProject(workspace, policy?.codingGuard2026Project);
  if (project) return project;
  return workspace;
}

function sha256File(path) {
  try {
    return createHash("sha256").update(readFileSync(path)).digest("hex");
  } catch {
    return null;
  }
}

/** modelId -> allowlist entry, using the catalog only as an ID resolver. */
function loadModelPolicy(root) {
  const allowlist = readJson(join(root, "config", "allowlist.json"));
  const catalog = readJson(join(root, "config", "model-catalog.json"));
  if (!Array.isArray(allowlist?.models)) return null;

  const byShort = new Map();
  for (const model of allowlist.models) {
    if (model?.id) byShort.set(String(model.id), model);
  }

  const fullToShort = new Map();
  for (const [shortId, list] of Object.entries(catalog?.resolutions ?? {})) {
    if (!Array.isArray(list)) continue;
    for (const full of list) fullToShort.set(full, shortId);
  }
  return { byShort, fullToShort };
}

/**
 * Exact model evaluation: resolve ID, require availability, require an approved
 * billing class. Returns {ok, billing, shortId} or {ok:false, code, reason}.
 */
function evaluateModel(policy, modelId) {
  if (!policy) {
    return { ok: false, code: "GUARD_CONFIG_INVALID", reason: "allowlist unavailable" };
  }
  if (typeof modelId !== "string" || !modelId.includes("/")) {
    return { ok: false, code: "GUARD_BILLING_UNKNOWN", reason: `unresolvable model '${modelId}'` };
  }

  const shortFromCatalog = policy.fullToShort.get(modelId);
  const bare = modelId.split("/").slice(1).join("/");
  const candidates = [shortFromCatalog, bare, modelId].filter(Boolean);

  let entry = null;
  for (const candidate of candidates) {
    if (policy.byShort.has(candidate)) {
      entry = policy.byShort.get(candidate);
      break;
    }
  }
  if (!entry) {
    return {
      ok: false,
      code: "GUARD_MODEL_NOT_ALLOWED",
      reason: `model '${modelId}' is not in config/allowlist.json`,
    };
  }
  if (entry.available === false) {
    return {
      ok: false,
      code: "GUARD_MODEL_NOT_ALLOWED",
      reason: `model '${modelId}' is allowlisted but not available in this installation`,
    };
  }
  if (!ALLOWED_BILLING.has(entry.billing)) {
    return {
      ok: false,
      code: "GUARD_BILLING_UNKNOWN",
      reason: `model '${modelId}' billing '${entry.billing ?? "UNKNOWN"}' is not approved`,
    };
  }
  if (entry.provider === null || entry.provider === undefined) {
    return {
      ok: false,
      code: "GUARD_BILLING_UNKNOWN",
      reason: `model '${modelId}' has no confirmed provider route`,
    };
  }
  // Route must match the approved provider: an allowlisted short ID served by a
  // different route (e.g. openrouter instead of opencode-go) is a different
  // billing reality and must not inherit the Go-included approval.
  const requestedProvider = modelId.split("/")[0];
  if (requestedProvider !== entry.provider) {
    return {
      ok: false,
      code: "GUARD_MODEL_NOT_ALLOWED",
      reason: `model '${modelId}' routes through '${requestedProvider}' but is only approved on '${entry.provider}'`,
    };
  }
  return { ok: true, billing: entry.billing, shortId: entry.id };
}

function taskKeyFromArgs(args) {
  const explicit = args?.taskId ?? args?.task_id;
  if (typeof explicit === "string" && explicit.length > 0) return explicit;
  const agent = args?.subagent_type ?? args?.agent ?? args?.agentId ?? "unknown";
  const description = String(args?.description ?? "").slice(0, 40);
  return `native:${agent}:${description || "no-description"}`;
}

function childSessionFromOutput(output) {
  const metadata = output?.metadata ?? {};
  for (const key of ["sessionID", "sessionId", "session_id", "childSessionID"]) {
    if (typeof metadata[key] === "string" && metadata[key].startsWith("ses")) return metadata[key];
  }
  return null;
}

export default async function maysGuard(input, options) {
  const workspace = input?.worktree ?? input?.directory ?? process.cwd();
  const policy = loadAdapterPolicy(workspace);
  const root = resolveGuardRoot({ options, workspace, policy });
  const guardPath = join(root, "scripts", "lib", "guard.mjs");

  let guard = null;
  let loadError = null;
  if (!existsSync(guardPath)) {
    loadError = new Error(`guard module not found at ${guardPath}`);
  } else if (typeof policy?.guardSha256 === "string" && policy.guardSha256.length > 0) {
    const actual = sha256File(guardPath);
    if (actual !== policy.guardSha256) {
      loadError = new Error(
        `guard integrity mismatch: expected ${policy.guardSha256}, got ${actual ?? "unreadable"}`,
      );
    }
  }
  if (!loadError) {
    try {
      guard = await import(pathToFileURL(guardPath).href);
    } catch (error) {
      loadError = error;
    }
  }

  const modelPolicy = loadModelPolicy(root);
  const sessionAgents = new Map();
  const slots = new Map();

  function deny(code, reason) {
    const error = new Error(`[MAYS-GUARD] ${code}: ${reason}`);
    error.code = code;
    return error;
  }

  function release(callID, reason) {
    const entry = slots.get(callID);
    if (!entry) return;
    try {
      guard?.releaseSlot?.(entry.slot);
    } catch {
      /* best effort; the stale-slot reaper covers the rest */
    }
    slots.delete(callID);
  }

  function releaseBySession(sessionID) {
    for (const [callID, entry] of slots.entries()) {
      if (entry.sessionID === sessionID || entry.childSessionID === sessionID) release(callID);
    }
  }

  return {
    "chat.params": async (event) => {
      if (event?.sessionID && event?.agent) sessionAgents.set(event.sessionID, event.agent);
      if (!event?.model) return; // model not resolved yet; nothing to police

      const modelId = `${event.model.providerID}/${event.model.modelID}`;
      // If the policy cannot be loaded at all (no guard root, no allowlist), do NOT
      // block the primary turn: that would make the whole workspace unusable without
      // closing any security hole, because no child session can start anyway.
      // Delegation remains fail-closed further down.
      if (!modelPolicy) return;
      const verdict = evaluateModel(modelPolicy, modelId);
      if (!verdict.ok) throw deny(verdict.code, verdict.reason);
    },

    "tool.execute.before": async (event, output) => {
      if (!DELEGATION_TOOLS.has(event?.tool)) return;

      if (loadError) {
        throw deny("GUARD_CONFIG_INVALID", `guard unavailable: ${loadError.message}`);
      }
      // H1 (review): a loadable guard without a usable model policy would admit
      // delegation with no billing check at all. Delegation therefore requires the
      // policy; the primary turn stays available (see chat.params).
      if (!modelPolicy) {
        throw deny(
          "GUARD_CONFIG_INVALID",
          "model and billing policy unavailable (config/allowlist.json); delegation requires it",
        );
      }

      const agent = sessionAgents.get(event.sessionID) ?? "unknown";
      if (NO_DELEGATE_AGENTS.has(agent)) {
        throw deny("GUARD_DELEGATION_FORBIDDEN", `agent '${agent}' must not start child sessions`);
      }
      if (!DELEGATOR_AGENTS.has(agent)) {
        throw deny(
          "GUARD_DEPTH_EXCEEDED",
          `delegation from agent '${agent}' is not authorised (allowed: ${[...DELEGATOR_AGENTS].join(", ")})`,
        );
      }

      const args = output?.args ?? {};
      let result;
      const previousSlot = process.env.MAYS_GUARD_SLOT;
      try {
        result = guard.admit({
          // Native admission never uses gate caps, even if a mock env is present.
          mode: "live",
          kind: "controller",
          taskKey: taskKeyFromArgs(args),
          prompt: String(args?.prompt ?? args?.description ?? ""),
          // Native child starts are parallel units, not nested orchestrator calls.
          inherited: false,
        });
      } finally {
        // admit() writes the slot id into the env; restore it so parallel
        // admissions in this process cannot inherit each other's slot.
        if (previousSlot === undefined) delete process.env.MAYS_GUARD_SLOT;
        else process.env.MAYS_GUARD_SLOT = previousSlot;
      }

      if (!result?.ok) {
        throw deny(result?.code ?? "GUARD_DENIED", result?.reason ?? "admission denied");
      }
      slots.set(event.callID, {
        slot: result.slot,
        sessionID: event.sessionID,
        childSessionID: null,
        returnedAt: null,
      });
    },

    "tool.execute.after": async (event, output) => {
      if (!DELEGATION_TOOLS.has(event?.tool)) return;
      const entry = slots.get(event.callID);
      if (!entry) return;

      // A returned delegation tool call does NOT mean the child has finished.
      // Only bind the child session; release stays event-driven.
      entry.returnedAt = Date.now();
      const child = childSessionFromOutput(output);
      if (child) entry.childSessionID = child;

      const failed = Boolean(output?.metadata?.error) || /^(error|aborted|cancelled)/i.test(String(output?.output ?? ""));
      if (failed) release(event.callID, "tool reported failure");
    },

    event: async ({ event } = {}) => {
      const type = event?.type;
      if (!ABORT_EVENT_TYPES.has(type)) return;
      const sessionID = event?.properties?.sessionID ?? event?.properties?.info?.id;
      if (sessionID) releaseBySession(sessionID);
    },

    dispose: async () => {
      for (const callID of [...slots.keys()]) release(callID, "plugin dispose");
      sessionAgents.clear();
    },
  };
}
