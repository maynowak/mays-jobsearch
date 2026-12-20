# JM-CONSENT-REGRESSION-PROTECTION-01 — Execution Log

| Field | Value |
| --- | --- |
| Task ID | `JM-CONSENT-REGRESSION-PROTECTION-01` |
| Status | **READY FOR FINAL CI / OWNER MERGE + RULESET APPROVAL — MAIN SYNCED TO 2.17.0 — INDEPENDENT REVIEW PASS-WITH-NOTES + HARDENING APPLIED** |
| Starting base | `f1b67e3f75158a44e482c8afb84e662f0e07377f` (`2.16.0` at task start) |
| Synced `origin/main` | `480cbe32de6ef7ed91c27d04e2efddd37c0cc47a` — Release `2.17.0` merged/published while task ran (PR #170/#173/#174) |
| Worktree / branch | `worktrees/mays-jobsearch/jm-consent-regression-protection-01` / `feature/jm-consent-regression-protection-01` |
| Commits | `383cbfd6` initial signed checkpoint; `ae7a38a5` signed merge of `480cbe32`; hardening/final docs commit at final handoff |
| Version | `2.17.0` inherited unchanged from current `main` (no version bump by this PR; task initially observed `2.16.0`) |
| Release impact | `NONE` (test/CI/docs/tooling only; no product API/UI/runtime change) |
| Draft PR | #172 (will be updated with synchronized CI head; merge/ruleset remain separate Owner approval gates) |

## P0 — Preflight

- Starting `origin/main` verified exactly at `f1b67e3f`; isolated worktree/branch created from it.
- Acceptance baseline: production `2.16.0` recovery PR #171 (manual browser Grant/Reload/Withdraw/Regrant, allowlists preserved) is the functional baseline.
- After the other release completed, `origin/main` advanced to `480cbe32` (Release `2.17.0`). Conflict-free synchronization required only index/Auditlog resolution; product version remained inherited `2.17.0`.

## P1 — Permanent Regression Tests (R01–R20)

`scripts/consent/consent-regression-gate.mjs` binds the exact R01–R20 task labels to explicit executed test files **and** 67 concrete markers (actual test titles / assertion / check strings) across all 20 IDs. Missing file, unexecuted coverage, missing marker or malformed manifest fails before tests run; no globs/skips/pass-fallback.

| ID | Contract | Primary evidence markers/coverage |
| --- | --- | --- |
| R01 | Primary allowlist remains effective | API gate R01 + `ris-allowlist-additional` + `ris-consents` |
| R02 | Additive allowlist remains effective | API gate R02 + additive tests |
| R03 | Union of both allowlists works | API gate R03 + additive tests |
| R04 | Missing approval remains fail-closed | API gate R04/R07 + additive + applications |
| R05 | No wildcards or VITE secret exposure | API gate R05 + additive + boundary (`ris-boundary`) |
| R06 | Missing authentication returns 401 | API gate R06 + consents + E2E `gate-get-401` |
| R07 | Unapproved identity returns 403 | API gate R07 + + applications + E2E `gate-get-403` |
| R08 | Approved identity can load consent status | API gate R08 + consents + E2E full flows |
| R09 | Manual consent works | component grant/body test + API server-owned proof + E2E grant |
| R10 | Reload retains consent proof | component reload proof test + E2E persisted proof checks |
| R11 | Withdrawal works | component withdraw test + API withdraw + E2E withdraw/reload |
| R12 | Regrant works | **new component regrant test** (fresh Art.9 + second grant POST) + E2E regrant/reload |
| R13 | Identity switch discards old consent state | component identity-switch GET/alert wait-hardened tests |
| R14 | Failed status query blocks write actions | component 401/403/503 disabled/zero POST checks + E2E gate scenarios |
| R15 | No false text-version error for 401/403/503 | component 401 + `R14/R15` 503 + `consentResult` + E2E gate scenarios |
| R16 | No automatic consent | component loaded state zero POST + E2E zero pre-click writes |
| R17 | Art.9 and server-side proof gates preserved | API 422/no RIS POST + proof POST + component checkbox gate + E2E body field checks |
| R18 | Existing user permissions preserved | API additive malformed config cannot remove primary + union tests |
| R19 | CV, application and search-profile consent regression-free | RIS CV/applications/search/config-separation API suites + section/cv/persistent component/lib suites |
| R20 | Demo/guest mode remains without RIS write | E2E `demo-and-guest-no-writes` + `src/lib/demoMode.test.ts` |

- API file `tests/api/consent-regression-gate.test.mjs`: 12 new deterministic tests.
- `src/components/StorageConsentLive.test.tsx`: 3 new fail-closed/no-auto-POST tests plus the R12 regrant test; R13 waits for account-B GET/alert; total 33 UI tests in file.
- Gate runs 26 explicit Vitest files: **266 tests PASS**.

## P2 — Automated Playwright E2E

`tests/e2e/jm-consent-regression-gate-01.mjs`: local Vite, synthetic OIDC session/token (`.invalid`), all `**/api/**` mocked in memory (only local Vite `/api/_lib/**` modules), direct `@playwright/test` `chromium` import, no live API/consent mutation, no production credentials/screenshots written to repo.

- Desktop `1440×900` and Mobile `390×844`: initial required status; zero writes before manual click; checkbox unchecked/grant disabled until Art.9; manual grant → proof → reload persists with no extra write; withdraw → reload WITHDRAWN; fresh Art.9 + regrant → reload GRANTED; exactly 3 writes (grant/withdraw/regrant); request bodies contain no client notice/text/hash/category/proof fields; mobile no overflow; no console/page errors.
- 401/403/503 fresh contexts: exact account/session/service messages, no false Textfassung/mapping message, no diagnostics, disabled controls, zero writes.
- Demo/guest: synthetic demo content + guest not-logged-in view, zero RIS/BFF writes.
- Result: **6 scenarios / 148 checks PASS**, exit 0.

## P3 — Permanent CI Gate, CI Evidence & Negative Proof

- Workflow `.github/workflows/consent-regression-gate.yml`: workflow/job name exactly **`Consent regression gate`**; triggers every PR to `main` (`opened`, `synchronize`, `reopened`, `ready_for_review`) and every `push` to `main` plus `workflow_dispatch`; **no path filters**.
- PR-only step proves checked-out HEAD is integrated merge candidate (`HEAD == GITHUB_SHA`, merge commit, both base/head ancestors). Steps: `npm ci`, `npm run build`, `npx playwright install --with-deps chromium`, `npm run test:consent-regression`; no error suppression/skip/pass fallback; `permissions: contents: read`.
- CI on original draft head `383cbfd6`: new check **PASS in 1m19s** on integrated merge candidate `9bc471c7` (base `f1b67e3f`, head `383cbfd6`), 26/265 tests + 6 scenarios/148 checks; PR release classification PASS; CodeQL Analysis PASS; Vercel previews PASS. After main sync `ae7a38a5` / hardening, final push/CI rerun required and will be recorded in handoff.
- **Negative proof:** isolated throwaway copy `/tmp/opencode/jm-consent-negative-proof-01` mutated additive allowlist ignore; gate exited **1** with **7 failed tests** (R02/R03 + additive allowlist cases); copy removed; unchanged correct stand re-ran **exit 0**.
- Ruleset activation of `Consent regression gate` is **NOT DONE**; existing required checks remain CodeQL, CodeQL Analysis (javascript-typescript, none), PR release classification; adding our check requires separate Owner approval (preserve signatures/other gates).

## P4 — Documentation / Contracts

- `.env.example`: `RIS_TEST_USER_ALLOWLIST_ADDITIONAL` server-only additive exact `<issuer>|<sub>` format, preserves primary, no wildcards, missing/empty no-op, never `VITE_*`.
- `docs/DEPLOYMENT.md`: env-table row, additive preservation/no overwrite/reconstruct, permanent `Consent regression gate` / local command note.
- `docs/DEVELOPMENT_WORKFLOW.md`: permanent `Consent regression gate` in release gates on every PR/push main without path filters; Owner-only ruleset activation.
- `docs/release-management/RELEASES.md` §3a: gate semantics, impact `NONE` for test/CI/docs protection, product changes must not weaken/remove gate, ruleset change separate approval.
- No secrets/tokens/IDs/real PII/credentials documented.

## P5 — Parallel Workstream / Branch Audit (Read-Only)

- PR #170 was audited as SEO/content/docs only (no consent files, previously DIRTY) and has meanwhile been merged as part of released `2.17.0`; no consent conflict.
- Local MOCEF branch `feature/jm-mocef-real-world-roundtrip-01` at `82ad877c`: 14 ahead / 6 behind prior `main`; overlaps `src/components/StorageConsentLive.test.tsx` + RIS test/config files; read-only `git merge-tree` already showed conflicts in `docs/AI_AUDITINDEX.md`, `docs/AI_AUDITLOG.md`, `docs/release-management/REPORT_INDEX.json`, `REPORT_INDEX.md`; must be synchronized before later integration. No foreign branch modified and no MOCEF code mixed.
- Older consent/MOCEF remote branches are far behind main (`feature/jm-mocef-fa04-personal-career-knowledge` 6/199, `feature/jm-privacy-consent-center-01` 26/358 selected; docs historical branches 0 sensitive files). Synchronize before future integration; no foreign branch changed.

## P6 — Verification, Independent Review & Hardening

| Check | Result |
| --- | --- |
| Initial gate run | PASS — 26 files / 265 tests; E2E 6 scenarios / 148 checks |
| Negative proof | FAIL exit 1 as required (7 failures); restored PASS |
| Build + API syntax | PASS |
| Parallel full suite | 4075 passed / 5 skipped; 3 timing flakes isolated **15/15 PASS**; serial full suite **343 passed / 3 skipped (346); 4078 tests passed / 5 skipped, 0 failed** |
| PR #172 initial CI (`383cbfd6`) | Consent regression gate PASS 1m19s (merge candidate `9bc471c7`), release classification PASS, CodeQL PASS, Vercel PASS |
| Sync with released `main` | signed merge `ae7a38a5` (`383cbfd6` + `480cbe32`), version `2.17.0` inherited unchanged; doc conflicts resolved, indexes rebuilt |
| Post-sync gate/build | PASS — 26 files / 265 tests + E2E 148 checks; build PASS (before hardening) |
| Independent review | `reviewer-01`, model `opencode-go/claude-haiku-5-5`, session `ses_d6d22c1abffeKaD5hF55HxN1T0`, **PASS-WITH-NOTES**, no blocker; read-only tools/no shell, so commander independently re-verified commands/CI |
| Review-note hardening | 67 manifest markers for 20 R-IDs (test-level binding), direct `@playwright/test` chromium import, `ready_for_review` trigger, new R12 component test, wait-hardened R13, R14/R15 label; **post-hardening gate 26 files / 266 tests + 6 scenarios / 148 checks PASS** (UI file 33 tests PASS, YAML PASS) |
| Final push/CI | Pending at report write; exact head/check run IDs in final handoff |

- Owner merge approval and `main` ruleset extension approval remain separate. No merge/ruleset mutation yet.
- No production/AWS/RIS/allowlist/Cognito mutation in this task; current production remains released `2.17.0`.

## Cost / Model

- Commander `opencode-go/deepseek-v4.1-flash`; `ALLOW_EXTRA_BILLING=false`; paid calls/costs `UNKNOWN`/none observed; OpenCode Go included quota.
- Native test-developer implementers reported runtime free model; independent reviewer `opencode-go/claude-haiku-5-5` as preferred. No paid/external API calls for tests.
