// Historical baseline frozen from JM-RELEASE-MANAGEMENT-01A discovery (2026-11-30).
// Source of evidence: docs/reports/JM-RELEASE-MANAGEMENT-01A-EXECUTION_LOG.md (Final Gate).
// This file documents historical exceptions. It must never be used to hardcode
// current inventory counts — live counts are always computed from the repository.
export const BASELINE_01A = Object.freeze({
  source: "docs/reports/JM-RELEASE-MANAGEMENT-01A-EXECUTION_LOG.md",
  date: "2026-11-30",
  classifiedReports: 611,
  duplicates: 0,
  missingReports: [
    {
      path: "docs/reports/JOBMATCHER-RIS-COGNITO-INTEGRATION-01-EXECUTION_LOG.md",
      evidence:
        "Backtick reference in auditlog entry 2026-11-05 · JM-WORKTREE-CONSOLIDATION-01; file absent on disk (01A §3).",
    },
    {
      path: "docs/reports/27-11-JM-DEMO-EXIT-01-EXECUTION_LOG.md",
      evidence:
        "Markdown link (2x) in docs/AI_AUDITLOG.md; target absent, neighbouring DEMO-01 reports exist (01A §3).",
    },
  ],
  unresolvedShaTokens: [
    {
      token: "c3fe23a",
      evidence: "Auditlog line 'HEAD: c3fe23a (MAYS-AURORA-GLASS-DASHBOARD-06-FINAL)' — object not in clone (01A §3).",
    },
    {
      token: "1e6dd34",
      evidence:
        "Auditlog line 'merge commit 1e6dd34' of integration/mays-p3-jobsearch — object not in clone (01A §3).",
    },
  ],
  unreferencedReports: 317,
  orphanAssets: 840,
  brokenLinks: Object.freeze({
    "wiki-style-unpublished": 23,
    "root-relative-written-in-docs": 4,
    "missing-target": 2,
    "absolute-path-github-valid": 2,
    "absolute-path-missing": 1,
  }),
  prsVerified: 41,
  shaTokenClasses: Object.freeze({
    numericRunOrDeploymentIds: 23,
    uuidFragments: 21,
    crossRepoRis: 26,
    crossRepoMaysOrders: 1,
    contentHashAbbreviations: 3,
    unresolved: 2,
  }),
});

// Reports added by the release-management tasks themselves (explicit accounting,
// Phase C/E). Paths absent from the repository are ignored by validation.
export const ACCOUNTED_REPORTS = Object.freeze({
  "docs/reports/JM-RELEASE-MANAGEMENT-01A-EXECUTION_LOG.md":
    "Added by JM-RELEASE-MANAGEMENT-01A (discovery report); registered in JM-REL-01B Phase C.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01B-EXECUTION_LOG.md":
    "Added by JM-REL-01B (module execution report); registered in Phase E.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01C-EXECUTION_LOG.md":
    "Added by JM-REL-01C (reference and link integrity checker execution report); registered in Phase C.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01E-QA-EXECUTION-LOG.md":
    "Added by JM-REL-01E-QA (reconciliation and hardening execution report); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01F-EXECUTION-LOG.md":
    "Added by JM-REL-01F (changelog reconciliation and final review); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01E-QA-01F-CONSOLIDATED-REPORT.md":
    "Added by the consolidated 01E-QA/01F closure (end-state verification report); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01G-EXECUTION-LOG.md":
    "Added by JM-REL-01G (release policy and version automation); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01H-EXECUTION-LOG.md":
    "Added by JM-REL-01H (final integration and PR gates); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-02-ACCEPTANCE-REPORT.md":
    "Added by JM-REL-02 (independent final acceptance); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-03D-SEC-EXECUTION-LOG.md":
    "Added by JM-REL-03D-SEC (security remediation and legacy CodeQL investigation); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-ACCEPTANCE-01.md":
    "Added by JM-47 (G05-D acceptance report); registered at creation.",
  "docs/reports/JM-REL-03D-POST-MERGE-EXECUTION_LOG.md":
    "Added by JM-REL-03D-POST-MERGE (index lifecycle fix execution log); registered at creation.",
});
