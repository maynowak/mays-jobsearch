# JM-CONSENT-REGISTRATION-RECOVERY-01 — Execution Log

| Field | Value |
| --- | --- |
| Task ID | `JM-CONSENT-REGISTRATION-RECOVERY-01` |
| Status | **IN PROGRESS — CODE FIX + ADDITIVE PRODUCTION ENV PREPARED; PR #171 / PRODUCTION DEPLOY / BROWSER E2E IN PROGRESS** |
| Worktree | `worktrees/mays-jobsearch/jm-consent-registration-recovery-01` |
| Branch | `feature/jm-consent-registration-recovery-01` (from `origin/main` `0bd562e791acbb6636cae9d5e194fe325c926dbe`, Production version `2.16.0`) |
| Scope | Targeted consent-registration recovery; no MOCEF patch changes; no Owner account changes; no automatic consent |

## 1. Historical Successful Consent Repair (Evidence Used)

- `docs/reports/XREPO-RIS-CONSENT-RECOVERY-01.md`, `docs/reports/XREPO-RIS-CONSENT-RECOVERY-02.md`, `docs/reports/XREPO-RIS-CONSENT-RECOVERY-03.md`: consent service relies on the approved RIS `application-storage/1.0` notice and v4 text mapping; the Jobsearch BFF stays fail-closed when the notice/text is not approved. The historical fix restored the existing limited-beta approval values and separate proof persistence; no gate was disabled and no new legal approval was invented.
- `docs/reports/JM-RIS-STORAGE-ONE-SHOT-05-E2E-AND-UI-STATUS-REPORT.md`: the historical UI repair replaced hard-coded preparation/not-released labels with server-backed status, corrected the ownership notice, removed obsolete disabled diagnostics, and fixed the Art. 9 hint so an unchecked Art. 9 box no longer falsely claimed the consent text was unapproved. Production E2E with the operator identity verified GRANTED/APPROVED status, reload, withdrawal write-block, regrant, and synthetic data cleanup.
- Existing current evidence: Production `2.16.0`; verified QA account (`info.injob@gmx.net`, confirmed, enabled, email verified) separate from the operator; RIS `CONSENT_PILOT_ALLOWLIST` already updated safely to 3 entries preserving both existing entries; Vercel `RIS_TEST_USER_ALLOWLIST` is a sensitive hidden value and was not read, reconstructed or overwritten; previous visible-browser diagnostic showed `GET /api/ris/consents` → `403 test_user_not_allowed` five times.

## 2. Regular New-User Process vs. Pilot Release

- A regular Cognito registration creates/confirms a user identity; it does **not** grant access to the limited-beta RIS storage test surface.
- `RIS_TEST_USER_ALLOWLIST` (Vercel/BFF) and the RIS `CONSENT_PILOT_ALLOWLIST` are **operational pilot/test access gates**, separate from legally approved notice/text state and separate from per-account consent management.
- A `403 test_user_not_allowed` is therefore an account/pilot-gate rejection, not a consent-text approval problem. Consent management (status, grant, withdrawal, proof) remains gated per account and purpose and fail-closed; no global gate was disabled.

## 3. Targeted Code Repair (Separate from MOCEF)

Commit on isolated branch (not the MOCEF branch):

- `api/_lib/ris/config.mjs`: existing parsing of `RIS_TEST_USER_ALLOWLIST` unchanged; new optional server-only additive source `RIS_TEST_USER_ALLOWLIST_ADDITIONAL` is unioned as exact `issuer|sub` entries. Missing/empty is a no-op; both empty stays fail-closed; no wildcard semantics; no `VITE_`/browser exposure.
- `tests/api/ris-allowlist-additional.test.mjs`: 10 focused tests for primary parity, additive-only, union, malformed/empty/no-wildcard, missing-var no-op, all config surfaces, fail-closed.
- `src/components/StorageConsentLive.tsx` + `src/lib/consentResult.ts` + `src/i18n.tsx`: failed initial status loads no longer render false "Textfassung nicht freigegeben"/mapping-mismatch hints and map 401/403/503/timeout to accurate messages; text/mapping hints and diagnostics render only after a valid server status; approved text with a non-granted gate shows a neutral grant/notice block; independent review HIGH finding fixed by clearing all server-derived consent state on identity change and failed load (fail-closed, no stale proof/actions).
- Tests: `StorageConsentLive.test.tsx` + `consentResult.test.ts` now cover 403/503 loads, approved-text blocked-grant distinction, and identity-switch stale-state leak.

## 4. Verification Evidence

| Check | Result |
| --- | --- |
| API syntax (`node --check api/**/*.mjs`) | PASS |
| Focused RIS API suites (including new additive allowlist tests) | 145/145 PASS; focused recheck 76/76 PASS |
| Focused frontend consent tests | 35/35 PASS |
| `npm run build` | PASS |
| Full frontend suite | 4060 passed, 5 skipped; 1 timing-sensitive stress test failed at 23.6s then passed in isolation (18.5s) |
| Independent review | HIGH stale-state finding fixed and regression-covered; no remaining blocker noted for that fix |

## 5. Vercel Production Allowlist (Bestandserhaltend)

- `RIS_TEST_USER_ALLOWLIST_ADDITIONAL` created in Vercel Production as **sensitive**, value supplied directly via stdin from the verified QA identity already present in RIS allowlist evidence — no value/ID printed, no file written.
- Existing primary `RIS_TEST_USER_ALLOWLIST` untouched: `type=sensitive`, `updatedAt` unchanged (`2026-12-07T08:44:21.354Z`).
- No existing entry removed or replaced; no wildcards; additive union only becomes active with the code deployment containing the union support.

## 6. Open Items (This Report Updated on Completion)

- PR #171 classification/report/changelog gates PASS; merge/deploy of the isolated branch.
- Production deployment identity verification (deployment commit == footer Build SHA).
- Visible-browser E2E with manual QA login: privacy/consent area loads (no `403 test_user_not_allowed`), status/checkbox/grant button functional, Owner manually grants, reload preserves GRANTED, controlled withdraw/regrant verification, Owner account unchanged; no automatic consent; no real applicant data.
- Repeat targeted report/auditlog closure with final live evidence.

**Costs:** Commander `opencode-go/deepseek-v4.1-flash`; `ALLOW_EXTRA_BILLING=false`; paid calls `UNKNOWN`/none observed.
