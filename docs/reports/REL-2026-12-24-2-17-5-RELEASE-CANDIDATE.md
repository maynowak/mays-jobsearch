# REL-2026-12-24-2-17-5 — Release 2.17.5 (PATCH; PR #184) — MOCEF and Career Usability Polish

| Field | Value |
| --- | --- |
| Release ID | `rel-2026-12-24-2-17-5` |
| Status | **RELEASE CANDIDATE 2.17.5 PREPARED — OWNER FINAL RELEASE APPROVAL PENDING — DRAFT PR #184 — NO MAIN MERGE / NO TAG / NO GITHUB RELEASE / NO PRODUCTION DEPLOYMENT** |
| Version / impact | `2.17.5` (PATCH); base `2.17.4`; `TARGET_VERSION=2.17.5`, `RELEASE_IMPACT=PATCH`; `ALLOW_EXTRA_BILLING=false` |
| Source checkpoint | `0ba319b7ea34911279f6dfc3e41636995b466d42` (`fix(mocef): harden infographic containment and record final review/browser evidence`; GitHub `verified=true`, `reason=valid`) |
| Release metadata commit | Follow-up signed commit on `feature/agent-jm-mocef-and-career-usability-polish-01` (version/lock `2.17.5`, changelog, prepared ledger record, release notes/report, audit/report indexes); product tree unchanged from `0ba319b7…` |
| PR | [#184](https://github.com/maynowak/mays-jobsearch/pull/184) — Draft, base `main`, head branch `feature/agent-jm-mocef-and-career-usability-polish-01`; exact metadata head recorded in final handoff |
| Base / Main before merge | `main @ 3838754307d3534060e2d313e593fdaa5c68e1a4` (Release 2.17.4 closure); main unchanged; base ancestor verified (branch 4 commits ahead after metadata commit) |
| Branch / worktree | `feature/agent-jm-mocef-and-career-usability-polish-01`; `/home/dci-student/projects/mays-xrepo-orchestration/worktrees/jm-mocef-and-career-usability-polish-01` |
| Ledger record | `rel-2026-12-24-2-17-5`: `status: prepared`, `releaseApproval: pending`, `sourceCommit: 0ba319b7…`, PR #184 PATCH; trace report this file + auditlog entry; no releaseCommit/tag/GitHubRelease |
| DE/EN release notes | `release-notes/2.17.5.md` (prepared candidate; owner approval pending) |
| Owner authorization | `ACTION=PREPARE_RELEASE_2_17_5`, `PR=184`, `EXPECTED_SOURCE_HEAD=0ba319b7ea34911279f6dfc3e41636995b466d42`, `OWNER_AUTHORIZATION=CONTROLLED_RELEASE_PREPARATION`, `REUSE_VERIFIED_EVIDENCE=true`, `ALLOW_EXTRA_BILLING=false` |
| Commander / Implementer | `opencode-go/deepseek-v4.1-flash` (environment-declared; runtime attestation not independent); cost `UNKNOWN` (OpenCode Go included quota) |

## 1. Scope and release-preparation boundary

- Prepared release metadata only for PR #184 on exact authorized source head `0ba319b7ea34911279f6dfc3e41636995b466d42`: version `2.17.4 → 2.17.5` (PATCH) in `package.json` and both root fields of `package-lock.json`, dated changelog entry `2026-12-24 — Release 2.17.5`, prepared ledger record `rel-2026-12-24-2-17-5`, DE/EN release notes, this report, audit entry and regenerated report/audit indexes.
- Product/source tree remains identical to `0ba319b7…`: no product code, API, schema, consent, RIS, allowlist, AWS, Terraform, dependency, workflow, security-gate, CodeQL or Remote-MOCEF-Apply change; no unnecessary test-suite or browser repetition; verified evidence reused per owner authorization.
- Owner final release approval, merge, tag, GitHub Release and Production deployment remain separate gates; no main merge/tag/release/deployment occurred.

## 2. Reused product evidence (source checkpoint `0ba319b7…`)

- Full serial suite: **365 files passed / 3 skipped, 4369 tests passed / 5 skipped, 0 failures**, 771.93s (`/tmp/opencode/jm-mocef-polish-full-suite-final.log`), run before final CSS `max-width:100%` containment hardening/harness screenshot reset; post-correction targeted 3 files/29 tests, build, consent gate and final browser harness passed.
- Final browser harness: **168/168 checks PASS**, 0 console/page errors, 0 native dialogs, 0 non-GET API requests, 0 external requests, matrix 1440/768/390/320 × DE/EN; evidence `/tmp/jm-mocef-polish-browser-AD9wRS/`, log `/tmp/opencode/jm-mocef-polish-browser-final5.log`.
- Existing MOCEF regression harness: **77/77 cases, 3794/3794 assertions PASS**, `/tmp/jm-mocef-ia-VoSlFI/`.
- Consent regression gate: **PASS** 26 files / 267 tests + 6 E2E scenarios / 148 checks; build/API syntax 75 checks/`release:verify` 6/6/audit/report-index gates PASS.
- Independent code review `ses_d5c1f6a79ffeY60nm1k8ORYTa7` (`opencode-go/claude-haiku-5-5`): PASS-WITH-NOTES; visual acceptance `ses_d5c1f6a71ffetV7HWZUqJxl02O` (`opencode-go/claude-haiku-5-5`): PASS-WITH-NOTES; apparent clipping traced to harness pan state and resolved by pan reset + containment checks; `REVIEW_UNVERIFIED` / `MODEL_UNVERIFIED` for runtime model independence remains honest.
- No Remote-MOCEF-Apply enablement; no real data; no paid AI calls; CodeQL #180/#181 untouched.

## 3. R11 and existing release-routine verification

- R11 read-only on 2.17.4 baseline (`--baseline-count 21`): **COMPLETE / NONE**, `readOnly=true`, `mutationsPerformed=[]`; Main unchanged at `3838754307d3534060e2d313e593fdaa5c68e1a4`.
- `prepare-release.mjs` read-only dry run for `rel-2026-12-24-2-17-5`, `--pr 184:PATCH`, `--date 2026-12-24`, `--source-commit 0ba319b7ea34911279f6dfc3e41636995b466d42`: proposed `2.17.4 → 2.17.5`, PATCH, package/lock `2.17.5`, changelog insertion, trace report/auditlog; no writes in git checkout.
- Candidate R11 status before Main ledger/tag/release remains expected `UNKNOWN / COLLECT_MISSING_EVIDENCE`; release artifacts for final publication (merge commit, tag/GitHub Release, production deployment) are intentionally not present before owner final release approval and are documented as still missing.

## 4. Metadata changes committed

- `package.json`: `"version": "2.17.5"`.
- `package-lock.json`: root `"version"` and `packages[""].version` both `2.17.5`.
- `docs/CHANGELOG.md`: new top entry `2026-12-24 — Release 2.17.5` with PR #184 (PATCH), replacing the prior Unreleased placeholder; "Release über PR #184 (Draft; Owner-Freigabe ausstehend)."
- `docs/release-management/RELEASES.json`: appended `rel-2026-12-24-2-17-5` (`prepared`, `releaseApproval: pending`, `sourceCommit: 0ba319b7…`, PR #184 PATCH, trace report/auditlog; no releaseCommit/tag/GitHubRelease).
- `release-notes/2.17.5.md`: DE/EN candidate release notes; `docs/reports/REL-2026-12-24-2-17-5-RELEASE-CANDIDATE.md`: this report; execution log addendum; `docs/AI_AUDITLOG.md`/`docs/AI_AUDITINDEX.md`; regenerated `REPORT_INDEX.json`/`REPORT_INDEX.md`/`SHA_EVIDENCE.json`.

## 5. Gates, PR update and open items

- Post-metadata gates executed: `prepare-release` dry-run, `npm run release:verify`, `npm run audit:check`, `validate-report-index.mjs`, `report-index.test.mjs`, `check-pr-classification.mjs --pr 184`, `git diff --check`; results recorded in audit log/final handoff.
- Existing Draft PR #184 updated with release-candidate status, release classification `PATCH`, report reference and `pending` approval; no merge/ready-for-review action.
- Exact-HEAD checks/previews for the metadata commit are verified after controlled non-force push and recorded in the final Commander handoff; required checks (CodeQL Analysis, Consent regression gate, PR release classification, CodeQL, Vercel previews) remain the gates before owner sign-off.
- **OPEN:** Owner final release approval; exact metadata-head CI/previews confirmation; merge, tag, GitHub Release and Production deployment are not authorized by this action.
- **BLOCKED:** No Remote-MOCEF-Apply enablement; no product/API/Consent/RIS/AWS/Terraform mutation; no main merge/tag/release/deploy; `REVIEW_UNVERIFIED` remains documented.

## DID / DONE / OPEN / BLOCKED

- **DID:** Confirmed PR #184 exact source head `0ba319b7…` and unchanged Main `38387543…`; ran read-only release-preparation dry-run; prepared 2.17.5 metadata, changelog, ledger candidate, DE/EN notes, candidate report, audit/index evidence; verified routine gates; updated existing Draft PR.
- **DONE:** Release candidate `2.17.5` (PATCH) prepared on branch at metadata commit; product tree unchanged; Draft PR #184 updated; exact-head CI/previews recorded after push.
- **OPEN:** Owner final release approval; merge/tag/GitHub Release/Production deployment; exact metadata-head CI/preview confirmation in final handoff.
- **BLOCKED:** No product/API/Consent/RIS/AWS/Terraform/Remote-MOCEF-Apply change; no main merge/tag/release/deployment; no claim that `REVIEW_UNVERIFIED` is an independent runtime attestation.
