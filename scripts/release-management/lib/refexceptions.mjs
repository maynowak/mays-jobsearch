// Explicit, evidence-backed reference exceptions for JM-REL-01C.
// Every entry was investigated with `git log --all --full-history` (0 refs =
// path never existed in any ref of this repository) and the mentioning source.
// This registry is reviewed by hand: it must never be expanded automatically
// to hide newly introduced regressions.

export const REFERENCE_EXCEPTIONS = Object.freeze([
  // --- missing report path mentions (never existed in any ref) ---
  {
    path: "docs/reports/RIS-R08-DEV2-JOBSEARCH-INTEGRATION-HANDOFF.md",
    type: "cross-repository-report-mention",
    evidence:
      "git log --all --full-history: 0 refs. RIS-side handoff report mentioned from docs/reports/JM-RIS-INTEGRATION-01-ABSCHLUSS.md; Mays-RIS internals are out of scope (boundary).",
  },
  {
    path: "docs/reports/RIS-R08-RESOLVER-DEV2-GATEWAY-E2E-27.md",
    type: "cross-repository-report-mention",
    evidence:
      "git log --all --full-history: 0 refs. RIS-side E2E report mentioned from docs/reports/JM-RIS-INTEGRATION-01-ABSCHLUSS.md; Mays-RIS internals are out of scope (boundary).",
  },
  {
    path: "docs/reports/RIS-APPLICATION-DEV2-APPLY-E2E-25.md",
    type: "cross-repository-report-mention",
    evidence:
      "git log --all --full-history: 0 refs. RIS-side E2E report mentioned from docs/reports/JM-RIS-INTEGRATION-01-ABSCHLUSS.md; Mays-RIS internals are out of scope (boundary).",
  },
  {
    path: "docs/reports/RIS-R08-RIS-DEV-UPGRADE-EXECUTION.md",
    type: "cross-repository-report-mention",
    evidence:
      "git log --all --full-history: 0 refs. Mentioned from docs/reports/JM-RIS-INTEGRATION-01-ABSCHLUSS.md and JM-RIS-INTEGRATION-01A-CONTRACT.md; RIS-side report (boundary).",
  },
  {
    path: "docs/reports/RIS-R08-RG09-METRICS-PRIVACY-ASSESSMENT.md",
    type: "cross-repository-report-mention",
    evidence:
      "git log --all --full-history: 0 refs. Mentioned from docs/reports/JM-RIS-PRIVACY-RG09-ALIGNMENT-01-CROSS-REPO-REPORT.md; RIS-side report (boundary).",
  },
  {
    path: "docs/reports/APPLICATION-STORAGE-1.0-APPROVAL-PACKET.md",
    type: "cross-repository-report-mention",
    evidence:
      "git log --all --full-history: 0 refs. Mentioned from JM-RIS-STORAGE-ONE-SHOT-05-REPORT.md and JM-RIS-STORAGE-PILOT-02-PREVIEW-CONFIG.md; RIS-side approval artifact (boundary).",
  },
  {
    path: "docs/reports/APPLICATION-STORAGE-1.0-NOTICE-MAPPING.md",
    type: "cross-repository-report-mention",
    evidence:
      "git log --all --full-history: 0 refs. Mentioned from docs/reports/JM-RIS-STORAGE-PILOT-03-REPORT.md; RIS-side artifact (boundary).",
  },
  {
    path: "docs/reports/JM-RIS-STORAGE-PILOT-02-ENVIRONMENT-ANALYSIS.md",
    type: "never-existed-mention",
    evidence:
      "git log --all --full-history: 0 refs. Planned sibling report mentioned from JM-RIS-STORAGE-PILOT-02-PREVIEW-CONFIG.md but never written.",
  },
  {
    path: "docs/reports/RIS-CONSENT-DEPLOYMENT-UNBLOCK-03.md",
    type: "cross-repository-report-mention",
    evidence:
      "git log --all --full-history: 0 refs. Mentioned from docs/reports/XREPO-RIS-CONSENT-RECOVERY-02.md; RIS-side report (boundary).",
  },
  {
    path: "docs/reports/RIS-JOBSEARCH-01/02/03-EXECUTION_LOG.md",
    type: "prose-shorthand",
    evidence:
      "git log --all --full-history: 0 refs. Slash-notation series reference (RIS-JOBSEARCH-01/02/03) from RIS-JOBSEARCH-04-EXECUTION_LOG.md, not a literal path.",
  },
  {
    path: "docs/reports/STEP_36D_EXECUTION_LOG.md",
    type: "never-existed-mention",
    evidence:
      "git log --all --full-history: 0 refs. Sibling mentioned from STEP_36D_ATS_DATA_CONTRACT_AND_EXTRACTION_ARCHITECTURE.md; execution log never written.",
  },
  {
    path: "docs/reports/STEP_24_...EXECUTION_LOG.md",
    type: "placeholder",
    evidence:
      "git log --all --full-history: 0 refs. Literal ellipsis placeholder from STEP_25_HTML_ENTITY_AND_TRANSLATION_EXECUTION_LOG.md; the real file is STEP_24_GERMAN_FIRST_LOCALE_LOCATION_EXECUTION_LOG.md.",
  },
  {
    path: "docs/reports/agent-evidence/JM-RIS-STORAGE-ACTIVATION-01-ris-contract-verification.md",
    type: "never-existed-mention",
    evidence:
      "git log --all --full-history: 0 refs. Mentioned from JM-RIS-STORAGE-ACTIVATION-01-jobsearch-requirements.md; only the requirements file was committed to docs/reports/agent-evidence/.",
  },

  // --- missing asset mentions (never existed in any ref) ---
  {
    path: "docs/reports/assets/JM-CV-DESIGN-01/workspace-",
    type: "brace-expansion-notation",
    evidence:
      "git log --all --full-history: 0 refs. Prose brace expansion in docs/AI_AUDITLOG.md: assets/JM-CV-DESIGN-01/workspace-{start,editor}-{1440,390}.png — not a literal path.",
  },
  {
    path: "docs/reports/assets/JM-DEMO-GUIDED-TOUR-01/",
    type: "placeholder",
    evidence:
      "git log --all --full-history: 0 refs. Planned screenshot directory with <Step-Id> placeholder from 27-11-JM-DEMO-GUIDED-TOUR-01-ROADMAP-EXECUTION_LOG.md (roadmap step TOUR-01F); never created.",
  },
  {
    path: "docs/reports/27-11-JM-DEMO-EXIT-01-EXECUTION_LOG.md",
    type: "never-existed-mention",
    evidence:
      "git log --all --full-history: 0 refs. The path is named in docs/reports/JM-RELEASE-MANAGEMENT-01A-EXECUTION_LOG.md line 39, which documents this very finding; the two auditlog links were converted to NOT_LINKED in MAYS-AUDIT-REPORTING-RELEASE-01. Neighbouring DEMO-01 reports exist but are different tasks.",
  },
]);

// Repositories that are never inspected or fetched (Mays-RIS boundary).
export const FOREIGN_REPOSITORIES = Object.freeze([
  "maynowak/Mays-Recruiting-Intelligence-System",

]);

export function exceptionFor(path) {
  return REFERENCE_EXCEPTIONS.find((e) => e.path === path) || null;
}
