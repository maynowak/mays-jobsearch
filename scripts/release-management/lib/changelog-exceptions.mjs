// Explicit, evidence-backed changelog coverage exceptions (JM-REL-01E).
//
// A PR is only listed here when the reason is verifiable from merge metadata or
// the merged diff — the registry must never be used to silence a newly
// introduced gap. Every entry is reviewed by hand and carries its evidence.
// Exceptions that no longer match an auditlog PR record are reported as
// registry rot by check-version-consistency.mjs.
//
// Documented exceptions do NOT cover user-visible changes: PRs that ship a
// feature or fix stay unresolved (actionable finding) until the changelog entry
// is written by a human.

export const CHANGELOG_COVERAGE_EXCEPTIONS = Object.freeze([
  {
    pr: 4,
    type: "historical-pre-changelog",
    reason: "Merged before the release-entry changelog existed; no retro-fill by policy.",
    evidence:
      "PR #4 merged 2026-11-07T13:40:57Z (`gh pr view 4`); the oldest release entry in docs/CHANGELOG.md is 2026-11-22 (PR #10). Historical gaps are documented, never invented.",
  },
  {
    pr: 56,
    type: "historical-pre-changelog",
    reason:
      "Merged on the day the release-entry changelog was introduced; only that day's hotfix (PR #10) was recorded.",
    evidence:
      "PR #56 merged 2026-11-22T18:02:22Z (`gh pr view 56`); oldest release entry 2026-11-22. The auditlog records implementation/verification heads for PR #56 (docs/AI_AUDITLOG.md `PR [#56]`).",
  },
  {
    pr: 67,
    type: "documentation-only",
    reason: "Documentation consolidation; no runtime or user-visible behaviour change.",
    evidence:
      "Merge `aa57500` (docs consolidation). `gh pr view 67 --json files` lists README.md and docs/** only — no src/, api/ or public/ path.",
  },
  {
    pr: 87,
    type: "documentation-only",
    reason: "CodeQL remediation closing report; documentation only.",
    evidence:
      "Merge `51d97eae1de34f3acc13f2536afd64e54520be10`. `gh pr view 87 --json files` lists docs/AI_AUDITLOG.md and docs/reports/JM-SEC-CODEQL-MAIN-REMEDIATION-01.md only.",
  },
]);

export function exceptionForPr(pr) {
  return CHANGELOG_COVERAGE_EXCEPTIONS.find((entry) => entry.pr === pr) || null;
}
