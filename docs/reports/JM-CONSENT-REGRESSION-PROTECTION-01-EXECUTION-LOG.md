# JM-CONSENT-REGRESSION-PROTECTION-01 — Execution Log

| Field | Value |
| --- | --- |
| Task ID | `JM-CONSENT-REGRESSION-PROTECTION-01` |
| Status | **IMPLEMENTED — GATE + NEGATIVE PROOF + DOCS READY — SIGNED CHECKPOINT — DRAFT PR / CI / OWNER APPROVAL PENDING** |
| Base `origin/main` | `f1b67e3f75158a44e482c8afb84e662f0e07377f` (verified) |
| Worktree / branch | `worktrees/mays-jobsearch/jm-consent-regression-protection-01` / `feature/jm-consent-regression-protection-01` |
| Version | `2.16.0` unchanged |
| Release impact | `NONE` (test, CI-gate, docs/tooling scope only; no product API/UI/runtime change, no version bump) |
| Merge / ruleset | **NOT DONE — separate Owner approval required** |

## P0 — Preflight

- `origin/main` verified exactly at `f1b67e3f75158a44e482c8afb84e662f0e07377f`; isolated worktree/branch created from it.
- Existing worktrees and foreign branches untouched. Version remains `2.16.0`.
- Acceptance baseline: production `2.16.0` recovery PR #171 (browser-verified manual Grant/Reload/Withdraw/Regrant, both allowlists preserved) is the functional baseline for the permanent tests.

## P1 — Permanent Regression Tests (R01–R20)

New/extended tests preserve all existing suites and bundle R01–R20 explicitly in `scripts/consent/consent-regression-gate.mjs` (manifest + coverage-binding check, hardcoded file list, no globs/skips/fallbacks):

| ID | Contract | Primary coverage |
| --- | --- | --- |
| R01 | Primary allowlist remains effective | `tests/api/consent-regression-gate.test.mjs`, `tests/api/ris-allowlist-additional.test.mjs`, `tests/api/ris-consents.test.mjs` |
| R02 | Additive allowlist remains effective | `tests/api/consent-regression-gate.test.mjs`, `tests/api/ris-allowlist-additional.test.mjs` |
| R03 | Union of both allowlists works | same API suites |
| R04 | Missing approval remains fail-closed | `tests/api/consent-regression-gate.test.mjs`, `tests/api/ris-allowlist-additional.test.mjs`, `tests/api/ris-applications.test.mjs` |
| R05 | No wildcards or VITE secret exposure | `tests/api/consent-regression-gate.test.mjs`, `tests/api/ris-allowlist-additional.test.mjs`, `tests/api/ris-boundary.test.mjs` |
| R06 | Missing authentication returns 401 | `tests/api/consent-regression-gate.test.mjs`, `tests/api/ris-consents.test.mjs`, E2E |
| R07 | Unapproved identity returns 403 | `tests/api/consent-regression-gate.test.mjs`, `tests/api/ris-applications.test.mjs`, E2E |
| R08 | Approved identity can load consent status | `tests/api/consent-regression-gate.test.mjs`, `tests/api/ris-consents.test.mjs`, E2E |
| R09 | Manual consent works | `src/components/StorageConsentLive.test.tsx`, `tests/api/consent-regression-gate.test.mjs`, E2E |
| R10 | Reload retains consent proof | `src/components/StorageConsentLive.test.tsx`, E2E |
| R11 | Withdrawal works | `src/components/StorageConsentLive.test.tsx`, `tests/api/ris-consents.test.mjs`, E2E |
| R12 | Regrant works | same suites + E2E |
| R13 | Identity switch discards old consent state | `src/components/StorageConsentLive.test.tsx` |
| R14 | Failed status query blocks write actions | `src/components/StorageConsentLive.test.tsx`, E2E |
| R15 | No false consent-text error for 401/403/503 | `src/components/StorageConsentLive.test.tsx`, `src/lib/consentResult.test.ts`, E2E |
| R16 | No automatic consent | `src/components/StorageConsentLive.test.tsx`, E2E |
| R17 | Art. 9 and server-side proof gates preserved | `tests/api/consent-regression-gate.test.mjs`, `tests/api/ris-consents.test.mjs`, `src/components/StorageConsentLive.test.tsx`, E2E |
| R18 | Existing user permissions preserved | `tests/api/consent-regression-gate.test.mjs`, `tests/api/ris-allowlist-additional.test.mjs` |
| R19 | CV, application and search-profile consent regression-free | `tests/api/ris-cvs.test.mjs`, `tests/api/ris-applications.test.mjs`, `tests/api/ris-search-profiles.test.mjs`, `tests/api/ris-config-separation.test.mjs`, `src/components/StorageConsentSection.active.test.tsx`, `src/components/StorageConsentSection.privacyCenter.test.tsx`, `src/components/CvConsentGate.test.tsx`, `src/components/PersistentCvList.consentUx.test.tsx`, `src/lib/cvStorageConsent.test.ts`, `src/lib/searchProfileStorageConsent.test.ts`, `src/lib/cvStorageApi.test.ts` |
| R20 | Demo/guest mode remains without RIS write | E2E + `src/lib/demoMode.test.ts` |

- New API file `tests/api/consent-regression-gate.test.mjs`: 12 deterministic tests (primary/additive/union, fail-closed 403 + zero RIS calls, wrong sub/issuer, wildcard literal not wildcard, 401 no token, GET 200 approved contract, Art. 9 422 without RIS POST, server-owned proof POST).
- Extended `src/components/StorageConsentLive.test.tsx`: 3 new fail-closed tests (401 message/no false text claims/no writes; 503 same; no automatic POST after successful load). All existing tests preserved.
- Gate list: 26 Vitest files incl. new `src/lib/demoMode.test.ts` mapping; 265 passed.

## P2 — Automated Playwright E2E

`tests/e2e/jm-consent-regression-gate-01.mjs`: local Vite, synthetic OIDC session/token (`.invalid` identity), ALL `/api/**` mocked in memory (only local Vite `/api/_lib/**` modules served by dev server), no live API/consent mutation, no production credentials, no screenshots written into repo.

- Desktop `1440×900` and Mobile `390×844`: initial required status; zero writes before manual action; checkbox unchecked/grant disabled until Art. 9; manual grant → proof → reload persists with no extra write; withdraw → reload WITHDRAWN; fresh Art. 9 + regrant → reload GRANTED; exactly 3 writes per flow (grant, withdraw, regrant); request body contains only purpose/boolean and no client notice/text/hash/category/proof fields; mobile no horizontal overflow; no console/page errors.
- Error/gate fresh contexts: 401 → session-expired message; 403 `test_user_not_allowed` → account-not-allowed message; 503 → service-unavailable message; each asserts no false Textfassung/mapping message, no diagnostics, disabled controls, zero writes.
- Demo/guest: demo context synthetic content and zero RIS/BFF writes; guest context not-logged-in view and zero RIS/BFF writes.
- Result: **6 scenarios / 148 checks PASS**, exit 0.

## P3 — Permanent CI Gate & Negative Proof

- Workflow `.github/workflows/consent-regression-gate.yml`: name and job name exactly **`Consent regression gate`**; triggers on every `pull_request` to `main` (no paths filter), every `push` to `main` (no paths filter), and `workflow_dispatch`.
- PR-only step verifies checked-out `HEAD == GITHUB_SHA`, is a merge commit, and both PR base/head SHAs are ancestors (integrated merge candidate). No `continue-on-error`, no skip/pass fallback, permissions `contents: read`.
- Steps: `npm ci`, `npm run build`, `npx playwright install --with-deps chromium`, `npm run test:consent-regression` (gate script runs Vitest list then E2E).
- Gate script `scripts/consent/consent-regression-gate.mjs` enforces R01–R20 manifest, coverage binding to executed files, explicit files existence, and nonzero propagation from both stages.
- **Negative proof:** in isolated `/tmp/opencode/jm-consent-negative-proof-01` copy, `mergeTestUserAllowlists` was mutated to ignore `RIS_TEST_USER_ALLOWLIST_ADDITIONAL`; gate exited **1** with **7 failed tests** (R02/R03 + additive allowlist cases), copy deleted; unchanged correct stand re-ran **exit 0** (26 files/265 tests + E2E PASS).
- Ruleset activation of the required check is **not done**; current ruleset requires existing CodeQL/classification checks. Owner approval is required for merge and ruleset extension.

## P4 — Documentation / Contracts

- `.env.example`: documented `RIS_TEST_USER_ALLOWLIST_ADDITIONAL` as server-only sensitive additive exact `<issuer>|<sub>` union, preserving primary, no wildcards, missing/empty no-op, never `VITE_*`.
- `docs/DEPLOYMENT.md`: env-table row + additive semantics + no overwrite/reconstruct primary + permanent `Consent regression gate` / `npm run test:consent-regression` note.
- `docs/DEVELOPMENT_WORKFLOW.md`: release gates now include permanent `Consent regression gate` on every PR/push main without path filters and Owner-only ruleset change.
- `docs/release-management/RELEASES.md`: new §3a documents the permanent check, `NONE` impact for test/CI/docs protection, product/consent changes may not remove/weaken the gate, ruleset change separate Owner approval.
- No secrets, tokens, user IDs, PII or production credentials documented.

## P5 — Parallel Workstream / Branch Audit (Read-Only)

- PR #170 (`feature/jm-seo-marketing-orchestra-d`): SEO/content/marketing/docs only; no consent/gate files; `DIRTY` / conflicting; must be synchronized before any later integration. No foreign branch modified.
- Local MOCEF worktree `feature/jm-mocef-real-world-roundtrip-01` at `82ad877c`: based on `0bd562e` (14 commits ahead / 6 behind `f1b67e3f`); changes overlap our new tests in `src/components/StorageConsentLive.test.tsx` and also touch `src/i18n.tsx`, RIS application tests/config; read-only `git merge-tree` already shows conflicts in `docs/AI_AUDITINDEX.md`, `docs/AI_AUDITLOG.md`, `docs/release-management/REPORT_INDEX.json`, `docs/release-management/REPORT_INDEX.md`. Must be synchronized/rebased onto current `main` before later integration; its consent changes must be reconciled with these gate tests.
- Older remote consent/MOCEF branches are substantially behind current main; selected audit: `origin/feature/jm-mocef-fa04-personal-career-knowledge` (ahead 6/behind 199, 1 sensitive file), `origin/feature/jm-privacy-consent-center-01` (ahead 26/behind 358, 1 sensitive file); docs-only consent branches have 0 sensitive files and are historical. No foreign branches changed; sync before future integration remains an explicit pre-integration step.

## P6 — Verification Evidence / Gates

| Check | Result |
| --- | --- |
| `git diff --check` | PASS |
| API syntax `node --check` all `api/**/*.mjs` | PASS |
| `npm run test:consent-regression` (final) | **PASS — 26 files / 265 tests; E2E 6 scenarios / 148 checks** |
| Negative proof gate run | **FAIL exit 1 as required** (7 failures), then restored run **PASS** |
| `npm run build` | PASS |
| Parallel full suite (`npm test -- --run`) | 4075 passed / 5 skipped; 3 timing flakes (`ApplicationsSection.stress`, `CvBuilderEditorPdf`, `MocefWorkspacePresentationContract`) |
| Flaky files isolated (`--maxWorkers=1`) | **15/15 PASS, 3 files** |
| Serial full suite (`npm test -- --run --maxWorkers=1`) | **343 passed / 3 skipped (346); 4078 tests passed / 5 skipped, 0 failed** |
| Independent review | **BLOCKED: runtime native-subagent guard capacity (`GUARD_CONCURRENCY maxConcurrent 2`, two stale live slots after native subagent runs); reviewer not executed.** Self-review performed; no false PASS claimed. |

- Open before merge: independent review requirement (or Owner acceptance of runtime limitation), PR creation/check verification, Owner merge approval, Owner-approved ruleset extension of `Consent regression gate`.
- No push, no commit yet at report creation; final signed checkpoint SHA and PR/CI evidence in handoff.

## Cost / Model

- Commander `opencode-go/deepseek-v4.1-flash`; `ALLOW_EXTRA_BILLING=false`; paid calls `UNKNOWN`/none observed; OpenCode Go included quota.
- Native test-developer subagents produced test/E2E/gate files (implementation reports retained by commander). No production/AWS/RIS mutation.
