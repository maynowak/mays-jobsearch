#!/usr/bin/env node
// JM-REL-POST-MERGE-LEDGER-RECONCILIATION-01
// Read-only release lifecycle reconciliation. CHECK/PLAN never write repository
// files. APPLY is documentation-only and requires a matching plan hash, expected
// HEAD and explicit owner approval.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(HERE, "..", "..");
const LEDGER = "docs/release-management/RELEASES.json";

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stable(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function lifecycleFromDocumented(status) {
  if (status === "released") return "github-released";
  if (status === "owner-approved") return "owner-approved";
  if (/^superseded/.test(status)) return "superseded";
  if (status === "prepared") return "candidate-prepared";
  return "unknown";
}

function evidenceFor(entry, evidence) {
  const byId = evidence?.releases?.find((release) => release.releaseId === entry.releaseId) ?? {};
  const pr = byId.pr ?? {};
  const ci = byId.mainCi ?? {};
  const deployment = byId.deployment ?? {};
  const acceptance = byId.liveAcceptance ?? {};
  const tag = byId.tag ?? {};
  const github = byId.githubRelease ?? {};
  const approval = byId.ownerApproval ?? {};
  const mergeCommit = byId.mergeCommit?.commit ?? pr.mergeCommit ?? null;
  const ancestryPass = byId.mergeCommit?.ancestryVerified === true;
  const merged = pr.merged === true && pr.state === "MERGED" && Boolean(mergeCommit) && ancestryPass;
  const mainCiPass = ci.classification === "PASS" && ci.codeql === "PASS";
  const deployed = deployment.status === "SUCCESS" && deployment.sha === mergeCommit;
  const liveAccepted = acceptance.status === "PASS";
  const tagged = tag.verified === true && tag.commit === mergeCommit;
  const githubReleased = github.published === true && github.tag === tag.name;
  const approvalApproved = approval.status === "approved";
  const observed = [];
  const hasEvidenceEntry = Boolean(byId && Object.keys(byId).length > 0);
  if (!hasEvidenceEntry) {
    return {
      evidence: { pr, ci, deployment, acceptance, tag, github, approval, mergeCommit, ancestryPass },
      observed: "unknown",
      observedStates: [],
      missing: ["no release evidence supplied"],
      approvalApproved: false,
      merged: false,
      mainCiPass: false,
      deployed: false,
      liveAccepted: false,
      tagged: false,
      githubReleased: false,
    };
  }
  observed.push("candidate-prepared");
  if (approvalApproved) observed.push("owner-approved");
  if (merged) observed.push("merged");
  if (merged && mainCiPass) observed.push("main-ci-pass");
  if (merged && mainCiPass && deployed) observed.push("deployed");
  if (merged && mainCiPass && deployed && liveAccepted) observed.push("live-accepted");
  if (merged && mainCiPass && deployed && liveAccepted && tagged) observed.push("tagged");
  if (merged && mainCiPass && deployed && liveAccepted && tagged && githubReleased) observed.push("github-released");
  const missing = [];
  if (!approvalApproved) missing.push("owner approval");
  if (!merged) missing.push("verified merge commit/ancestry");
  if (!mainCiPass) missing.push("main CI PASS");
  if (!deployed) missing.push("production deployment SUCCESS with merge SHA");
  if (!liveAccepted) missing.push("live acceptance PASS");
  if (!tagged) missing.push("verified tag at merge SHA");
  if (!githubReleased) missing.push("published GitHub Release for tag");
  return {
    evidence: { pr, ci, deployment, acceptance, tag, github, approval, mergeCommit, ancestryPass },
    observed: observed[observed.length - 1] ?? "unknown",
    observedStates: observed,
    missing,
    approvalApproved,
    merged,
    mainCiPass,
    deployed,
    liveAccepted,
    tagged,
    githubReleased,
  };
}

function contradictions(entry, observed) {
  const found = [];
  const documented = lifecycleFromDocumented(entry.status);
  if (entry.status === "released" && observed.observed !== "github-released") {
    found.push(`documented released but lifecycle is ${observed.observed}`);
  }
  if (entry.status === "prepared" && observed.merged) {
    found.push("documented prepared but PR/merge evidence is present");
  }
  if (entry.releaseApproval !== "approved" && observed.approvalApproved) {
    found.push("documented approval pending but owner approval evidence is approved");
  }
  if (entry.status === "released" && !observed.tagged) found.push("released without verified tag");
  if (entry.status === "released" && !observed.githubReleased) found.push("released without GitHub Release");
  if (observed.evidence.mergeCommit && observed.merged === false && observed.evidence.pr.merged === true) {
    found.push("PR merged but merge commit/ancestry evidence is unverified");
  }
  if (observed.evidence.deployment.sha && observed.evidence.mergeCommit && observed.evidence.deployment.sha !== observed.evidence.mergeCommit) {
    found.push("deployment SHA does not match merge SHA");
  }
  if (observed.evidence.tag.commit && observed.evidence.mergeCommit && observed.evidence.tag.commit !== observed.evidence.mergeCommit) {
    found.push("tag commit does not match merge SHA");
  }
  if (observed.evidence.github.tag && observed.evidence.tag.name && observed.evidence.github.tag !== observed.evidence.tag.name) {
    found.push("GitHub Release tag does not match verified tag");
  }
  if (documented === "superseded" && observed.observed !== "unknown" && observed.observed !== "candidate-prepared") {
    found.push("superseded/bocked release has active lifecycle evidence");
  }
  return found;
}

function proposedChanges(entry, observed) {
  const changes = [];
  if (observed.observed === "github-released" && entry.status !== "released") {
    changes.push({ field: `releases[${entry.releaseId}].status`, from: entry.status, to: "released" });
    if (entry.releaseApproval !== "approved") {
      changes.push({ field: `releases[${entry.releaseId}].releaseApproval`, from: entry.releaseApproval ?? null, to: "approved" });
    }
    if (observed.evidence.mergeCommit && entry.releaseCommit !== observed.evidence.mergeCommit) {
      changes.push({ field: `releases[${entry.releaseId}].releaseCommit`, from: entry.releaseCommit ?? null, to: observed.evidence.mergeCommit });
    }
    if (observed.evidence.tag.name && entry.tag !== observed.evidence.tag.name) {
      changes.push({ field: `releases[${entry.releaseId}].tag`, from: entry.tag ?? null, to: observed.evidence.tag.name });
    }
    if (observed.evidence.github.tag && entry.githubRelease !== observed.evidence.github.tag) {
      changes.push({ field: `releases[${entry.releaseId}].githubRelease`, from: entry.githubRelease ?? null, to: observed.evidence.github.tag });
    }
  }
  return changes;
}

export function reconcileRelease(entry, evidence) {
  const observed = evidenceFor(entry, evidence);
  const documented = lifecycleFromDocumented(entry.status);
  const contradictionsFound = contradictions(entry, observed);
  const changes = proposedChanges(entry, observed);
  // A stale documented state that the plan explicitly corrects is not an APPLY
  // blocker. Genuine evidence contradictions (missing evidence, tag/SHA drift)
  // remain blocking.
  const resolvedByPlan = new Set();
  if (changes.some((change) => change.field.endsWith(".status") && change.to === "released")) {
    resolvedByPlan.add("documented prepared but PR/merge evidence is present");
  }
  if (changes.some((change) => change.field.endsWith(".releaseApproval") && change.to === "approved")) {
    resolvedByPlan.add("documented approval pending but owner approval evidence is approved");
  }
  const blockingContradictions = contradictionsFound.filter((item) => !resolvedByPlan.has(item));
  return {
    releaseId: entry.releaseId,
    version: entry.version,    DOCUMENTED_STATE: entry.status,
    OBSERVED_STATE: observed.observed,
    EXPECTED_STATE: observed.observed,
    documentedLifecycle: documented,
    EVIDENCE: observed.evidence,
    MISSING_EVIDENCE: observed.missing,
    CONTRADICTIONS: contradictionsFound,
    BLOCKING_CONTRADICTIONS: blockingContradictions,
    PROPOSED_CHANGES: changes,
    REQUIRED_OWNER_ACTION: changes.length || contradictionsFound.length
      ? "Review evidence; owner must approve documentation changes. No automatic approval."
      : "None",
  };
}

export function reconcileLedger(ledger, evidence) {
  const results = ledger.releases.map((entry) => reconcileRelease(entry, evidence));
  return {
    schema: "mays.release-lifecycle-reconciliation",
    schemaVersion: 1,
    generatedFrom: LEDGER,
    expectedHead: evidence?.head ?? null,
    ledgerHash: sha256(stable(ledger)),
    releases: results,
    summary: {
      total: results.length,
      blocked: results.filter((result) => result.BLOCKING_CONTRADICTIONS.length > 0).length,
      unknown: results.filter((result) => result.OBSERVED_STATE === "unknown").length,
      changes: results.reduce((count, result) => count + result.PROPOSED_CHANGES.length, 0),
    },
  };
}

export function planFromReconciliation(reconciliation, { releases = null } = {}) {
  const selected = Array.isArray(releases) && releases.length
    ? reconciliation.releases.filter((release) => releases.includes(release.releaseId))
    : reconciliation.releases;
  const changes = selected.flatMap((release) => release.PROPOSED_CHANGES.map((change) => ({ releaseId: release.releaseId, ...change })));
  const plan = {
    schema: "mays.release-lifecycle-plan",
    schemaVersion: 1,
    expectedHead: reconciliation.expectedHead,
    ledgerHash: reconciliation.ledgerHash,
    scope: Array.isArray(releases) && releases.length ? [...releases].sort() : null,
    changes,
    blocked: selected.filter((release) => release.BLOCKING_CONTRADICTIONS.length > 0).map((release) => release.releaseId),
    requiredOwnerAction: "Explicit owner approval required before APPLY.",
  };
  plan.planHash = sha256(stable({
    changes: plan.changes,
    expectedHead: plan.expectedHead,
    ledgerHash: plan.ledgerHash,
    blocked: plan.blocked,
    scope: plan.scope,
  }));
  return plan;
}

export function applyPlan(ledger, plan, { expectedHead, planHash, ownerApproved }) {
  if (ownerApproved !== true) throw new Error("APPLY requires explicit owner approval.");
  if (Array.isArray(plan.blocked) && plan.blocked.length > 0) throw new Error("APPLY stopped: plan contains blocked releases.");
  const calculatedPlanHash = sha256(stable({
    changes: plan.changes,
    expectedHead: plan.expectedHead,
    ledgerHash: plan.ledgerHash,
    blocked: plan.blocked,
    scope: plan.scope ?? null,
  }));
  if (!planHash || planHash !== calculatedPlanHash) throw new Error("Plan hash mismatch; APPLY stopped.");
  if (!expectedHead || expectedHead !== plan.expectedHead) throw new Error("Expected HEAD drift; APPLY stopped.");
  if (!plan.ledgerHash || plan.ledgerHash !== sha256(stable(ledger))) throw new Error("Ledger content drift; APPLY stopped.");
  const allowedFields = new Set(["releaseApproval", "status", "releaseCommit", "tag", "githubRelease", "releasedAt"]);
  const next = JSON.parse(JSON.stringify(ledger));
  for (const change of plan.changes) {
    const match = change.field.match(/^releases\[([^\]]+)\]\.([A-Za-z0-9]+)$/);
    if (!match) throw new Error(`Unsupported plan field: ${change.field}`);
    if (!allowedFields.has(match[2])) throw new Error(`Field is not allowed for APPLY: ${match[2]}`);
    const release = next.releases.find((entry) => entry.releaseId === match[1]);
    if (!release) throw new Error(`Release not found: ${match[1]}`);
    release[match[2]] = change.to;
  }
  return next;
}

function usage() {
  console.log(`Usage:
  node scripts/release-management/reconcile-release-lifecycle.mjs check --root <dir> --evidence <file> [--json]
  node scripts/release-management/reconcile-release-lifecycle.mjs plan --root <dir> --evidence <file> --out <file> [--release <id> ...] [--json]
  node scripts/release-management/reconcile-release-lifecycle.mjs apply --root <dir> --plan <file> --plan-hash <sha> --expected-head <sha> --owner-approved

  --release <id>  Limit PLAN scope to one or more releaseIds (repeatable). CHECK stays complete.

CHECK/PLAN are read-only. APPLY changes only docs/release-management/RELEASES.json after explicit owner approval, matching plan hash and expected HEAD.`);
}

function parseArgs(argv) {
  const [command = "help", ...rest] = argv;
  const opts = { command, root: DEFAULT_ROOT, evidence: null, out: null, plan: null, planHash: null, expectedHead: null, ownerApproved: false, json: false, releases: [] };
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === "--root") opts.root = resolve(rest[++i]);
    else if (arg === "--evidence") opts.evidence = resolve(rest[++i]);
    else if (arg === "--out") opts.out = resolve(rest[++i]);
    else if (arg === "--release") {
      const releaseId = rest[++i];
      if (!releaseId) throw new Error("--release requires a releaseId");
      opts.releases.push(releaseId);
    }
    else if (arg === "--plan") opts.plan = resolve(rest[++i]);
    else if (arg === "--plan-hash") opts.planHash = rest[++i];
    else if (arg === "--expected-head") opts.expectedHead = rest[++i];
    else if (arg === "--owner-approved") opts.ownerApproved = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--help" || arg === "-h") opts.command = "help";
    else throw new Error(`unknown argument: ${arg}`);
  }
  return opts;
}

function main() {
  let opts;
  try { opts = parseArgs(process.argv.slice(2)); } catch (error) { console.error(`malformed: ${error.message}`); return 2; }
  if (opts.command === "help") { usage(); return 0; }
  try {
    const ledgerPath = join(opts.root, LEDGER);
    // Read in one operation: a preceding existsSync would be a check-then-use
    // race (CodeQL js/file-system-race) and is unnecessary.
    let ledger;
    try {
      ledger = readJson(ledgerPath);
    } catch (error) {
      if (error.code === "ENOENT") throw new Error(`missing ${LEDGER}`);
      throw error;
    }
    if (opts.command === "apply") {
      if (!opts.plan) throw new Error("--plan is required");
      if (!opts.expectedHead) throw new Error("--expected-head is required");
      const plan = readJson(opts.plan);
      const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: opts.root, encoding: "utf8" }).trim();
      if (opts.expectedHead !== head) throw new Error(`Expected HEAD drift: argument ${opts.expectedHead} != actual ${head}`);
      if (plan.expectedHead !== head) throw new Error(`Plan HEAD drift: plan ${plan.expectedHead} != actual ${head}`);
      const dirty = execFileSync("git", ["status", "--porcelain", "--", LEDGER], { cwd: opts.root, encoding: "utf8" }).trim();
      if (dirty) throw new Error(`Ledger file has uncommitted drift: ${dirty}`);
      const next = applyPlan(ledger, plan, { expectedHead: head, planHash: opts.planHash, ownerApproved: opts.ownerApproved });
      writeFileSync(ledgerPath, `${JSON.stringify(next, null, 2)}\n`);
      console.log(`APPLIED ${plan.changes.length} documentation change(s) at HEAD ${head}`);
      return 0;
    }
    if (!opts.evidence) throw new Error("--evidence is required");
    const evidence = readJson(opts.evidence);
    if (!Array.isArray(ledger.releases)) throw new Error("ledger releases must be an array");
    const reconciliation = reconcileLedger(ledger, evidence);
    const plan = planFromReconciliation(reconciliation, { releases: opts.releases });
    if (opts.command === "check") {
      console.log(JSON.stringify(reconciliation, null, 2));
      return reconciliation.summary.blocked > 0 ? 1 : 0;
    }
    if (opts.command === "plan") {
      if (opts.out) writeFileSync(opts.out, `${JSON.stringify(plan, null, 2)}\n`);
      console.log(JSON.stringify(plan, null, 2));
      return plan.blocked.length > 0 ? 1 : 0;
    }
    throw new Error(`unknown command: ${opts.command}`);
  } catch (error) {
    console.error(`error: ${error.message}`);
    return 2;
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) process.exit(main());
