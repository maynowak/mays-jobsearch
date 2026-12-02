<!--
Default pull-request template (JM-REL-03B).
The "Release classification" block is validated read-only by
.github/workflows/release-classification.yml. Missing, unknown, empty or
conflicting values block the gate. Policy: docs/release-management/RELEASES.md
-->

## Summary

<!-- What does this pull request change, and why? -->

## Changes

-

## Release classification

- Release impact: UNCLASSIFIED
- Task ID: <TASK-ID>
- Report reference: docs/reports/<TASK-ID>-EXECUTION-LOG.md
- Changelog requirement: required
- Test evidence: <command and result>
- Release approval status: pending

<!--
Release impact (choose exactly one, delete the others):
  NONE        docs-only / tooling / tests without user-visible product change
  PATCH       bug fix without new functionality
  MINOR       new backwards-compatible functionality
  MAJOR       breaking change (API/contract/route)
  UNCLASSIFIED not yet decided — blocks the gate on purpose

Rules:
- Release impact must appear exactly once with a known value.
- Report reference must be an existing canonical docs/reports/*.md path.
- Changelog requirement: "required" (a #<PR> entry must exist) or
  "not required" (allowed only for NONE).
- Test evidence must reference a command or a test path.
- Release approval status: pending | approved | not required.
- UNCLASSIFIED, empty fields and conflicting duplicates block the gate.
-->
