# REL-2026-12-07-2-9-1 — MOCEF Checkbox Runtime PATCH Candidate

- **Status:** SUPERSEDED — never released; hotfix continues in 2.10.1. Local gates were green at the checkpoint.
- **Base main:** `fd3436213d9bacf7d6de9e932ed00ba5ec35a387`
- **Target version:** 2.9.1
- **Impact:** PATCH
- **PR:** #113
- **Source checkpoint:** `77fe64aa38f571c0b40a62271c22fb891d3844d1`
- **Docs/index delta:** documentation and report-index commits follow the source checkpoint.
- **Branch:** `feature/jm-mocef-ux-hotfix-01`

## Scope

- Fix the MOCEF optional-export checkbox event-lifetime crash by capturing the checked value before the functional state update.
- Preserve all initial privacy defaults and the existing MOCEF design.
- Add regression coverage for rapid toggles, selection preservation, repository rerender, empty state and synthetic remote mode.
- Add minimal read compatibility for historical release-ledger IDs and statuses; new IDs remain strict and historical records are unchanged.
- Add P1 backlog `JM-APPLICATION-RESILIENCE-AND-RECOVERY-01` without implementation.

## Gates

- Focused privacy/workspace tests: PASS.
- Release-tooling compatibility tests: 64/64 PASS.
- Full suite: 2748 passed / 5 skipped; Build, TypeScript, API syntax and `release:verify` 5/5 PASS.
- Chromium/Firefox desktop/mobile browser evidence: PASS.
- PR #113 required checks and both previews: final gate after push.
- Independent focused review: final gate after push.

- Historical note: the 2.9.1 tooling suite was 64/64; the integrated 2.10.1 tooling suite is 69/69.

## Limits

- No merge, deployment, tag or GitHub Release without the owner gate.
- No Privacy Consent Center changes; PR #112 remains separate.
- No general recovery implementation and no RIS/AWS/Terraform/Cognito changes.
