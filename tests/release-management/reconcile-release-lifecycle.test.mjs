import { describe, expect, it } from "vitest";
import { spawnSync, execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  applyPlan,
  planFromReconciliation,
  reconcileLedger,
  reconcileRelease,
} from "../../scripts/release-management/reconcile-release-lifecycle.mjs";

const head = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const merge = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
const release = (overrides = {}) => ({
  releaseId: "rel-test-2-13-0",
  title: "Test release",
  version: "2.13.0",
  status: "prepared",
  releaseApproval: "pending",
  tag: null,
  githubRelease: null,
  ...overrides,
});
const evidence = (overrides = {}) => ({
  head,
  releases: [{
    releaseId: "rel-test-2-13-0",
    pr: { state: "MERGED", merged: true, mergeCommit: merge },
    mergeCommit: { commit: merge, ancestryVerified: true },
    mainCi: { classification: "PASS", codeql: "PASS" },
    deployment: { status: "SUCCESS", sha: merge },
    liveAcceptance: { status: "PASS" },
    tag: { name: "v2.13.0", commit: merge, verified: true },
    githubRelease: { published: true, tag: "v2.13.0" },
    ownerApproval: { status: "approved" },
    ...overrides,
  }],
});

describe("release lifecycle reconciliation", () => {
  it("reconciles a complete lifecycle to released with proposed ledger changes", () => {
    const result = reconcileRelease(release({ status: "owner-approved", releaseApproval: "approved" }), evidence());
    expect(result.OBSERVED_STATE).toBe("github-released");
    expect(result.EXPECTED_STATE).toBe("github-released");
    expect(result.CONTRADICTIONS).toEqual([]);
    expect(result.PROPOSED_CHANGES.some((change) => change.to === "released")).toBe(true);
  });

  it("treats a stale prepared ledger corrected by the plan as non-blocking", () => {
    const ledger = { releases: [release()] };
    const rec = reconcileLedger(ledger, evidence());
    const result = rec.releases[0];
    expect(result.OBSERVED_STATE).toBe("github-released");
    expect(result.CONTRADICTIONS.length).toBeGreaterThan(0);
    expect(result.BLOCKING_CONTRADICTIONS).toEqual([]);
    const plan = planFromReconciliation(rec);
    expect(plan.blocked).toEqual([]);
    const next = applyPlan(ledger, plan, { expectedHead: head, planHash: plan.planHash, ownerApproved: true });
    expect(next.releases[0].status).toBe("released");
    expect(next.releases[0].releaseApproval).toBe("approved");
  });

  it("scopes a plan to selected releases and ignores unrelated blockers", () => {
    const ledger = {
      releases: [
        release(),
        release({ releaseId: "rel-other", version: "2.13.1", status: "released" }),
      ],
    };
    const rec = reconcileLedger(ledger, evidence());
    const plan = planFromReconciliation(rec, { releases: ["rel-test-2-13-0"] });
    expect(plan.scope).toEqual(["rel-test-2-13-0"]);
    expect(plan.blocked).toEqual([]);
    expect(plan.changes.every((change) => change.releaseId === "rel-test-2-13-0")).toBe(true);
  });

  it("separates merged/approved from release closure and reports contradictions", () => {
    const result = reconcileRelease(release(), evidence({
      deployment: { status: "PENDING", sha: null },
      liveAcceptance: { status: "UNKNOWN" },
      tag: { name: null, commit: null, verified: false },
      githubRelease: { published: false, tag: null },
    }));
    expect(result.OBSERVED_STATE).toBe("main-ci-pass");
    expect(result.EXPECTED_STATE).toBe("main-ci-pass");
    expect(result.CONTRADICTIONS.join(" ")).toMatch(/prepared|approval/);
    expect(result.PROPOSED_CHANGES.some((change) => change.field.endsWith("releaseApproval"))).toBe(false);
  });

  it("keeps missing live acceptance as MISSING_EVIDENCE/UNKNOWN, never PASS", () => {
    const result = reconcileRelease(release(), evidence({
      liveAcceptance: { status: "UNKNOWN" },
      tag: { name: null, commit: null, verified: false },
      githubRelease: { published: false, tag: null },
    }));
    expect(result.MISSING_EVIDENCE).toContain("live acceptance PASS");
    expect(result.EXPECTED_STATE).toBe("deployed");
  });

  it("detects tag/deployment SHA mismatches", () => {
    const result = reconcileRelease(release(), evidence({
      deployment: { status: "SUCCESS", sha: "cccccccccccccccccccccccccccccccccccccccc" },
      tag: { name: "v2.13.0", commit: "dddddddddddddddddddddddddddddddddddddddd", verified: true },
    }));
    expect(result.CONTRADICTIONS.join(" ")).toMatch(/deployment SHA|tag commit/);
  });

  it("preserves superseded releases and is deterministic", () => {
    const ledger = { releases: [release({ status: "superseded-never-released" })] };
    const a = reconcileLedger(ledger, evidence());
    const b = reconcileLedger(ledger, evidence());
    expect(a).toEqual(b);
    expect(a.releases[0].DOCUMENTED_STATE).toBe("superseded-never-released");
  });

  it("produces a stable plan hash and blocks hash/head/approval drift", () => {
    const ledger = { releases: [release({ status: "owner-approved", releaseApproval: "approved" })] };
    const plan = planFromReconciliation(reconcileLedger(ledger, evidence()));
    expect(plan.planHash).toHaveLength(64);
    expect(planFromReconciliation(reconcileLedger(ledger, evidence())).planHash).toBe(plan.planHash);
    expect(() => applyPlan(ledger, plan, { expectedHead: head, planHash: "bad", ownerApproved: true })).toThrow(/hash/i);
    expect(() => applyPlan(ledger, plan, { expectedHead: "wrong", planHash: plan.planHash, ownerApproved: true })).toThrow(/HEAD/);
    expect(() => applyPlan(ledger, plan, { expectedHead: head, planHash: plan.planHash, ownerApproved: false })).toThrow(/owner approval/i);
  });

  it("applies only proposed documentation fields without dropping historical evidence", () => {
    const ledger = { releases: [release({ status: "owner-approved", releaseApproval: "approved", trace: { report: "docs/reports/REL.md", auditlog: "historical" } })] };
    const plan = planFromReconciliation(reconcileLedger(ledger, evidence()));
    const next = applyPlan(ledger, plan, { expectedHead: head, planHash: plan.planHash, ownerApproved: true });
    expect(next.releases[0].status).toBe("released");
    expect(next.releases[0].trace).toEqual(ledger.releases[0].trace);
    expect(ledger.releases[0].status).toBe("owner-approved");
  });
});

describe("APPLY safety hardening", () => {
  it("rejects missing evidence as unknown", () => {
    const result = reconcileRelease(release(), { head, releases: [] });
    expect(result.OBSERVED_STATE).toBe("unknown");
    expect(result.MISSING_EVIDENCE).toContain("no release evidence supplied");
  });

  it("rejects tampered plan content even with the original hash", () => {
    const ledger = { releases: [release({ status: "owner-approved", releaseApproval: "approved" })] };
    const plan = planFromReconciliation(reconcileLedger(ledger, evidence()));
    plan.changes.push({ releaseId: "rel-test-2-13-0", field: "releases[rel-test-2-13-0].status", from: "owner-approved", to: "released" });
    expect(() => applyPlan(ledger, plan, { expectedHead: head, planHash: plan.planHash, ownerApproved: true })).toThrow(/hash/i);
  });

  it("rejects ledger content drift and blocked plans", () => {
    const cleanLedger = { releases: [release({ status: "owner-approved", releaseApproval: "approved" })] };
    const plan = planFromReconciliation(reconcileLedger(cleanLedger, evidence()));
    const drifted = { releases: [{ ...cleanLedger.releases[0], title: "drifted" }] };
    expect(() => applyPlan(drifted, plan, { expectedHead: head, planHash: plan.planHash, ownerApproved: true })).toThrow(/drift/i);

    const blockedLedger = { releases: [release({ status: "released", releaseApproval: "approved" })] };
    const blockedPlan = planFromReconciliation(reconcileLedger(blockedLedger, { head, releases: [] }));
    expect(blockedPlan.blocked).toContain("rel-test-2-13-0");
    expect(() => applyPlan(blockedLedger, blockedPlan, { expectedHead: head, planHash: blockedPlan.planHash, ownerApproved: true })).toThrow(/blocked/i);
  });

  it("rejects fields outside the allowed ledger set", () => {
    const ledger = { releases: [release({ status: "owner-approved", releaseApproval: "approved" })] };
    const plan = planFromReconciliation(reconcileLedger(ledger, evidence()));
    plan.changes = [{ releaseId: "rel-test-2-13-0", field: "releases[rel-test-2-13-0].title", from: "Test release", to: "Tampered" }];
    plan.planHash = "0".repeat(64);
    expect(() => applyPlan(ledger, plan, { expectedHead: head, planHash: plan.planHash, ownerApproved: true })).toThrow(/hash|allowed/i);
  });
});

describe("CLI APPLY Git gates", () => {
  it("rejects HEAD drift, then applies only with matching HEAD/plan and stops on dirty ledger", () => {
    const root = mkdtempSync(join(tmpdir(), "release-reconcile-"));
    mkdirSync(join(root, "docs", "release-management"), { recursive: true });
    const ledgerPath = join(root, "docs", "release-management", "RELEASES.json");
    const ledger = { schemaVersion: 1, releases: [release({ status: "owner-approved", releaseApproval: "approved" })] };
    writeFileSync(ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
    const evidencePath = join(root, "evidence.json");
    execFileSync("git", ["init"], { cwd: root });
    execFileSync("git", ["config", "user.email", "test@example.test"], { cwd: root });
    execFileSync("git", ["config", "user.name", "Test"], { cwd: root });
    execFileSync("git", ["add", "."], { cwd: root });
    execFileSync("git", ["commit", "-m", "fixture"], { cwd: root });
    const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
    writeFileSync(evidencePath, JSON.stringify({ ...evidence(), head }, null, 2));
    const cli = resolve("scripts/release-management/reconcile-release-lifecycle.mjs");
    const planPath = join(root, "plan.json");
    const planResult = spawnSync(process.execPath, [cli, "plan", "--root", root, "--evidence", evidencePath, "--out", planPath], { encoding: "utf8" });
    expect(planResult.status).toBe(0);
    const plan = JSON.parse(readFileSync(planPath, "utf8"));
    const before = readFileSync(ledgerPath, "utf8");
    const wrongHead = spawnSync(process.execPath, [cli, "apply", "--root", root, "--plan", planPath, "--plan-hash", plan.planHash, "--expected-head", "deadbeef", "--owner-approved"], { encoding: "utf8" });
    expect(wrongHead.status).toBe(2);
    expect(readFileSync(ledgerPath, "utf8")).toBe(before);
    const applied = spawnSync(process.execPath, [cli, "apply", "--root", root, "--plan", planPath, "--plan-hash", plan.planHash, "--expected-head", head, "--owner-approved"], { encoding: "utf8" });
    expect(applied.status).toBe(0);
    expect(JSON.parse(readFileSync(ledgerPath, "utf8")).releases[0].status).toBe("released");
    const dirtyBefore = readFileSync(ledgerPath, "utf8");
    const dirty = spawnSync(process.execPath, [cli, "apply", "--root", root, "--plan", planPath, "--plan-hash", plan.planHash, "--expected-head", head, "--owner-approved"], { encoding: "utf8" });
    expect(dirty.status).toBe(2);
    expect(readFileSync(ledgerPath, "utf8")).toBe(dirtyBefore);
  });
});
