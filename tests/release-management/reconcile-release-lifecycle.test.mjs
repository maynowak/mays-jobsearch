import { describe, expect, it } from "vitest";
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
    const result = reconcileRelease(release(), evidence());
    expect(result.OBSERVED_STATE).toBe("github-released");
    expect(result.EXPECTED_STATE).toBe("github-released");
    expect(result.CONTRADICTIONS.length).toBeGreaterThan(0);
    expect(result.PROPOSED_CHANGES.some((change) => change.to === "released")).toBe(true);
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
    expect(result.PROPOSED_CHANGES.some((change) => change.field.endsWith("releaseApproval") && change.to === "approved")).toBe(true);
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
    const ledger = { releases: [release()] };
    const plan = planFromReconciliation(reconcileLedger(ledger, evidence()));
    expect(plan.planHash).toHaveLength(64);
    expect(planFromReconciliation(reconcileLedger(ledger, evidence())).planHash).toBe(plan.planHash);
    expect(() => applyPlan(ledger, plan, { expectedHead: head, planHash: "bad", ownerApproved: true })).toThrow(/hash/i);
    expect(() => applyPlan(ledger, plan, { expectedHead: "wrong", planHash: plan.planHash, ownerApproved: true })).toThrow(/HEAD/);
    expect(() => applyPlan(ledger, plan, { expectedHead: head, planHash: plan.planHash, ownerApproved: false })).toThrow(/owner approval/i);
  });

  it("applies only proposed documentation fields without dropping historical evidence", () => {
    const ledger = { releases: [release({ trace: { report: "docs/reports/REL.md", auditlog: "historical" } })] };
    const plan = planFromReconciliation(reconcileLedger(ledger, evidence()));
    const next = applyPlan(ledger, plan, { expectedHead: head, planHash: plan.planHash, ownerApproved: true });
    expect(next.releases[0].status).toBe("released");
    expect(next.releases[0].trace).toEqual(ledger.releases[0].trace);
    expect(ledger.releases[0].status).toBe("prepared");
  });
});
