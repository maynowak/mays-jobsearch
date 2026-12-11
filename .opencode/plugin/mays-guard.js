/**
 * MAYS native guard plugin — V2 entrypoint (OpenCode 2.0.24).
 *
 * Shape: `export default { id, setup(ctx) }`. `Plugin.define()` is an identity
 * function in the reference implementation, so no SDK import is required.
 *
 * Reuses config/loop-guard.json and scripts/lib/guard.mjs (the guard core). This file
 * only adapts the hooks; it contains no second guard implementation.
 *
 * Fail-closed for delegation, non-destructive for the primary turn.
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const DELEGATION_TOOLS = new Set(["task", "subagent"]);

/** Roles allowed to start child sessions. Everything else is blocked. */
const DELEGATOR_AGENTS = new Set(["commander", "task-commander"]);

/** Roles that must never delegate. */
const NO_DELEGATE_AGENTS = new Set([
  "task-observer",
  "reviewer",
  "reviewer-01",
  "reviewer-02",
  "second-reviewer",
  "security",
  "security-reviewer",
  "architect",
  "explorer",
  "test-author",
  "tester",
  "test-runner",
  "test-developer",
  "visual-reviewer",
  "analysis-01",
  "analysis-02",
  "analysis-03",
  "documentation",
  "infrastructure",
  "git-agent",
]);

const ALLOWED_BILLING = new Set([
  "FREE_TIER",
  "GO_SUBSCRIPTION_INCLUDED",
  "GO_SUBSCRIPTION_GO_PLUS",
]);

const ABORT_EVENT_TYPES = new Set(["session.idle", "session.deleted", "session.error"]);

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

/**
 * Canonical checkout of the current repository, derived from its own .git entry.
 * `.git` as a directory means the workspace is canonical; a file points at
 * `<canonical>/.git/worktrees/<name>`. Only this declared path is read.
 */
function canonicalCheckout(workspace) {
  const dotGit = join(workspace, ".git");
  try {
    if (statSync(dotGit).isDirectory()) return workspace;
  } catch {
    return null;
  }
  try {
    const match = /^gitdir:\s*(.+)$/.exec(readFileSync(dotGit, "utf8").trim());
    if (!match) return null;
    const marker = match[1].lastIndexOf("/.git/");
    if (marker < 0) return null;
    return match[1].slice(0, marker);
  } catch {
    return null;
  }
}

/** Resolve a sibling project by NAME only — no filesystem search. */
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
  for (const model of allowlist.models) if (model?.id) byShort.set(String(model.id), model);
  const fullToShort = new Map();
  for (const [shortId, list] of Object.entries(catalog?.resolutions ?? {})) {
    if (!Array.isArray(list)) continue;
    for (const full of list) fullToShort.set(full, shortId);
  }
  return { byShort, fullToShort };
}

function evaluateModel(policy, modelId) {
  if (!policy) return { ok: false, code: "GUARD_CONFIG_INVALID", reason: "allowlist unavailable" };
  if (typeof modelId !== "string" || !modelId.includes("/")) {
    return { ok: false, code: "GUARD_BILLING_UNKNOWN", reason: `unresolvable model '${modelId}'` };
  }
  const bare = modelId.split("/").slice(1).join("/");
  const candidates = [policy.fullToShort.get(modelId), bare, modelId].filter(Boolean);
  let entry = null;
  for (const candidate of candidates) {
    if (policy.byShort.has(candidate)) {
      entry = policy.byShort.get(candidate);
      break;
    }
  }
  if (!entry) {
    return { ok: false, code: "GUARD_MODEL_NOT_ALLOWED", reason: `model '${modelId}' is not allowlisted` };
  }
  if (entry.available === false) {
    return { ok: false, code: "GUARD_MODEL_NOT_ALLOWED", reason: `model '${modelId}' is not available` };
  }
  if (!ALLOWED_BILLING.has(entry.billing)) {
    return { ok: false, code: "GUARD_BILLING_UNKNOWN", reason: `billing '${entry.billing ?? "UNKNOWN"}' not approved` };
  }
  if (entry.provider === null || entry.provider === undefined) {
    return { ok: false, code: "GUARD_BILLING_UNKNOWN", reason: `model '${modelId}' has no confirmed route` };
  }
  const requestedProvider = modelId.split("/")[0];
  if (requestedProvider !== entry.provider) {
    return {
      ok: false,
      code: "GUARD_MODEL_NOT_ALLOWED",
      reason: `model '${modelId}' routes through '${requestedProvider}', approved only on '${entry.provider}'`,
    };
  }
  return { ok: true, billing: entry.billing, shortId: entry.id };
}

function taskKeyFromInput(input) {
  const explicit = input?.taskId ?? input?.task_id;
  if (typeof explicit === "string" && explicit.length > 0) return explicit;
  const agent = input?.agent ?? input?.subagent_type ?? input?.agentId ?? "unknown";
  const description = String(input?.description ?? "").slice(0, 40);
  return `native:${agent}:${description || "no-description"}`;
}

export default {
  id: "mays.guard",

  async setup(ctx) {
    const workspace = ctx.location?.directory ?? process.cwd();
    const options = ctx.options ?? {};
    const policy = readJson(join(workspace, ".opencode", "mays-guard.json"));
    const root = resolveGuardRoot({ options, workspace, policy });
    const guardPath = join(root, "scripts", "lib", "guard.mjs");

    let guard = null;
    let loadError = null;
    if (!existsSync(guardPath)) {
      loadError = new Error(`guard module not found at ${guardPath}`);
    } else if (typeof policy?.guardSha256 === "string" && policy.guardSha256.length > 0) {
      const actual = sha256File(guardPath);
      if (actual !== policy.guardSha256) {
        loadError = new Error(`guard integrity mismatch: expected ${policy.guardSha256}, got ${actual ?? "unreadable"}`);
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
    const slots = new Map();

    function deny(code, reason) {
      const error = new Error(`[MAYS-GUARD] ${code}: ${reason}`);
      error.code = code;
      return error;
    }

    function release(callID) {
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

    // Model and billing control.
    // The transform is intentionally NOT used: a first attempt removed every model
    // because the exact Model.Info shape at setup time is not what the guard expects,
    // which made the whole location unusable. Model and billing enforcement therefore
    // stays where it is verifiable: native provider policies (provider.use) plus the
    // admission check in execute.before below. Re-enabling a model transform requires
    // the exact providerID/id shape, proven on a scratch location first.
    await ctx.tool.hook("execute.before", async (event) => {
      if (!DELEGATION_TOOLS.has(event.tool)) return;
      if (loadError) throw deny("GUARD_CONFIG_INVALID", `guard unavailable: ${loadError.message}`);
      if (!modelPolicy) {
        throw deny("GUARD_CONFIG_INVALID", "model and billing policy unavailable; delegation requires it");
      }

      const agent = String(event.agent ?? "unknown");
      if (NO_DELEGATE_AGENTS.has(agent)) {
        throw deny("GUARD_DELEGATION_FORBIDDEN", `agent '${agent}' must not start child sessions`);
      }
      if (!DELEGATOR_AGENTS.has(agent)) {
        throw deny(
          "GUARD_DEPTH_EXCEEDED",
          `delegation from agent '${agent}' is not authorised (allowed: ${[...DELEGATOR_AGENTS].join(", ")})`,
        );
      }

      const input = event.input ?? {};
      let result;
      const previousSlot = process.env.MAYS_GUARD_SLOT;
      try {
        result = guard.admit({
          mode: "live",
          kind: "controller",
          taskKey: taskKeyFromInput(input),
          prompt: String(input?.prompt ?? input?.description ?? ""),
          inherited: false,
        });
      } finally {
        if (previousSlot === undefined) delete process.env.MAYS_GUARD_SLOT;
        else process.env.MAYS_GUARD_SLOT = previousSlot;
      }

      if (!result?.ok) throw deny(result?.code ?? "GUARD_DENIED", result?.reason ?? "admission denied");
      slots.set(event.id, { slot: result.slot, sessionID: event.sessionID, childSessionID: null });
    });

    // A returned delegation call does not mean the child finished: only a failed
    // call releases immediately, everything else waits for the session event.
    await ctx.tool.hook("execute.after", async (event) => {
      if (!DELEGATION_TOOLS.has(event.tool)) return;
      const entry = slots.get(event.id);
      if (!entry) return;
      const metadata = event.status === "completed" ? event.result?.metadata : undefined;
      for (const key of ["sessionID", "sessionId", "childSessionID"]) {
        if (typeof metadata?.[key] === "string" && metadata[key].startsWith("ses")) {
          entry.childSessionID = metadata[key];
          break;
        }
      }
      if (event.status === "error") release(event.id);
    });

    const controller = new AbortController();
    void (async () => {
      try {
        for await (const event of ctx.event.subscribe({ signal: controller.signal })) {
          if (!ABORT_EVENT_TYPES.has(event?.type)) continue;
          const sessionID = event?.properties?.sessionID ?? event?.properties?.info?.id;
          if (sessionID) releaseBySession(sessionID);
        }
      } catch {
        /* subscription aborted on unload */
      }
    })();

    return () => {
      controller.abort();
      for (const callID of [...slots.keys()]) release(callID);
    };
  },
};
