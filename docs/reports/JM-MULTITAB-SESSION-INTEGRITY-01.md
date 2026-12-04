# JM-MULTITAB-SESSION-INTEGRITY-01 — Multi-Tab Session Integrity

**Date:** 2026-12-04
**Project:** Mays-Jobsearch
**Base:** `a3b8f6efb12aa8e13cd9f5c93a14df86952daeda` (Release Candidate 2.5.0, PR #102)
**Branch:** `fix/jm-multitab-session-integrity-01`
**Status:** **MULTITAB SESSION INTEGRITY VERIFIED — READY FOR RELEASE INTEGRATION**
**Version:** 2.5.0 unchanged · no push, Main merge, tag or deployment.

## 1. Root causes

1. **Per-tab OIDC identity.** `react-oidc-context`/`oidc-client-ts` defaulted to a tab-local `sessionStorage` user store. A new manually opened tab started as guest; no cross-tab handshake existed.
2. **No logout propagation.** `signOut` removed the user only from the calling tab; other tabs kept valid credentials until expiry.
3. **Shared demo flag.** `mj-demo-mode-open` lived in `localStorage`, so a demo started in one tab switched other anonymous tabs into demo mode.
4. **Uncoordinated durable data.** CV/search-profile hooks had no focus/visibility refresh and no cross-tab invalidation. Consent/erasure changes were not propagated.
5. **Late-response/identity races.** `/api/jobs`, `/api/match` and ATS operations lacked an identity-epoch guard for some paths; owner changes did not clear all visible workspace state.
6. **Backend-dependent conflict gap.** Applications and CV-builder saves use `expectedVersion`; some CV-delete/search-profile mutation paths do not. Fixing those requires BFF/RIS contract work outside this frontend mission (see §7).

## 2. Architecture decision

**SHARED IDENTITY — ISOLATED WORKSPACES — EXPLICIT PERSISTENCE.**

- The OIDC **user** remains in tab-local `sessionStorage`; it is never moved to `localStorage`, IndexedDB or a durable cookie. The transient OIDC `stateStore` remains the library default (`localStorage` for PKCE state/nonce, no tokens); this is a pre-existing, non-token artifact.
- A same-origin `BroadcastChannel` (`mj-tab-session-integrity-v1`) performs:
  - one-time new-tab user handshake (request/response),
  - login/refresh announcement so already-open tabs adopt the same identity,
  - logout/erasure removal so all tabs drop the identity,
  - non-personal control events (`consent-changed`, `data-changed`, `session-ended`).
- Search, results, filters, job detail, ATS/letter drafts, CV drafts and application drafts remain tab-local React/in-memory state.
- Durable CV/search-profile/application data remains server-authoritative; tabs refresh on focus/visibility and on control events, never from another tab’s personal payload.
- Demo mode moves to `sessionStorage`; a legacy localStorage value is migrated into the current tab and removed.

## 3. Changes

### Auth/session

- `src/lib/tabSession.ts`: tab-local OIDC `UserStore`, BroadcastChannel handshake, control events, no persistent user storage. Only `user:`/legacy `oidc.user:` keys are accepted on the channel; other sessionStorage keys are ignored. A non-personal `mj-tab-session-ended-at` tombstone blocks stale reads/responses after logout.
- `src/main.tsx`: custom `userStore`, callback URL cleanup, `TabSessionSync`.
- `src/components/TabSessionSync.tsx`: remote user/logout adoption, `clearStaleState`, focus/visibility expiry revalidation, local retry for transient renew failure (no destructive cross-tab logout).
- `src/lib/authFlow.ts`: logout fallback to `removeUser`, logout guard, sign-in reset.
- `src/App.tsx`: logout-aware `beforeunload`; identity reset clears ATS/dataset/matches/foundJobs/phase; jobs/match/runSearch epoch guards; removed CV-profile console log.
- `src/lib/demoMode.ts` and call sites: per-tab demo mode.

### Durable data / consent

- `src/lib/useCrossTabRefresh.ts`, `usePersistentCvStorage`, `usePersistentSearchProfiles`, `StorageConsentLive`: focus/visibility and control-event refresh.
- `AccountErasureAction`: completed erasure ends the identity in the originating tab and all peers (local + broadcast session-ended).
- `ApplicationsSection`/App: remote application list refresh on focus/data control event.
- No personal payload, CV content or tokens are placed in `localStorage` or non-auth control messages.

### Tests

- `tests/e2e/jm-multitab-session-integrity-01.mjs` (18 checks): anonymous/auth. independent searches, new-tab handshake, logout propagation, no localStorage token, concurrent AI association, reload/guest, demo isolation, source failure, late-response-after-logout, expired identity.
- `src/lib/demoMode.test.ts`: legacy migration and per-tab storage.
- `src/lib/authFlow.test.ts`: logout fallback to local removal.

## 4. Test matrix (required cases)

| # | Required case | Evidence | Result |
|---|---|---|---|
| 1 | Two anonymous tabs, different searches | E2E | PASS |
| 2 | Two authenticated tabs, different searches | E2E | PASS |
| 3 | Login + opening further tabs | E2E handshake, no interactive Cognito login | PARTIAL |
| 4 | Different CV/application drafts | tab-local repositories + existing session repository tests; no cross-tab payload | PARTIAL (store-level; no visual E2E) |
| 5 | Concurrent AI requests | E2E delayed independent match responses | PASS |
| 6 | Same saved document in two tabs | Applications expectedVersion + CV-builder save conflict tests; CV-delete/search-profile gap §7 | PARTIAL — backend scope |
| 7 | Consent withdrawal in another tab | control-event implementation + focus refresh; feature-flag UI not exercised end-to-end | PASS (control-level) |
| 8 | Logout/user switch with running requests | E2E late response after logout; A→B switch not E2E | PARTIAL |
| 9 | Reload, tab duplication, closing | E2E new tab/reload/guest; duplication/close not automated | PARTIAL |
| 10 | Session expiry / token refresh | E2E expired identity; visibility retry avoids global logout; live IdP renew not exercised | PARTIAL |
| 11 | Demo parallel to authenticated app | E2E per-tab demo; authenticated demo guard code | PARTIAL |
| 12 | Network errors / delayed responses | E2E source failure + delayed match + late logout response | PASS |

`PARTIAL` means the frontend contract is covered by E2E/store tests, but the full interactive Cognito/IdP or visual workflow is not exercised in this environment.

## 5. QA gates

- Full Vitest: **2595 passed / 5 skipped** (2600 tests).
- Build: PASS.
- API syntax (`node --check`): PASS.
- `npm run release:verify`: **5/5 PASS**.
- Multi-tab E2E: **PASS (18 checks)**; four tests are state/behavior assertions after explicit waits.
- No `api/**` changes; no new dependencies; no RIS/AWS/Cognito mutation.
- Background/Intelligence Core/scroll navigator files unchanged.

## 6. Residual risk and deliberate trust boundary

- The BroadcastChannel is same-origin scoped. A same-origin script context is treated as part of the application trust boundary, consistent with the browser same-origin model; it can request the OIDC user just as the app can use it. No cross-origin exposure exists, and tokens are never persisted in localStorage/IndexedDB. Only `user:`/legacy `oidc.user:` keys are accepted; payloads require matching `iss`, `sub`, `access_token`, `token_type` and `expires_at`.
- The channel accepts only `user:`/legacy `oidc.user:` keys, validates `iss`, `sub`, `access_token`, `token_type` and `expires_at` before loading a user, and ignores all non-user keys. A same-origin compromise remains an accepted residual risk of cross-tab identity sharing; it requires owner acceptance and would otherwise require a backend/IdP token-exchange design.
- Remote logout records a short tombstone so an in-flight renewal cannot immediately resurrect a logged-out identity; best-effort behavior after frozen tabs/bfcache remains documented.
- A transient renew/metadata failure is retried locally and does not broadcast a logout or erase other tabs' unsaved drafts. A genuine session end remains server-authoritative (401) and can be initiated explicitly; this mission does not silently destroy all tabs on a network error.

## 7. Remaining frontend LOW items

- Search-profile/CV-delete optimistic concurrency still needs BFF/RIS version support; last-write-wins remains for those exact mutation paths.
- Cross-tab control refresh is focus/visibility-driven; it is not a live collaborative editor.
- No real IdP silent-renew/third-party-cookie acceptance was performed.
- Existing low UX findings (rank label under filter, Unicode folding, remaining-list highlight, chip size) remain unchanged.

## 8. Backend scope STOP (Orchestra D)

`expectedVersion` is already enforced for applications and CV-builder saves, and preserved. The following paths do not yet send/forward a version:

- CV delete (`deleteCvDocument` → BFF CV handler),
- CV/ATS/manual search-profile update/delete (`searchProfilesApi` → BFF search-profile handler).

Completing conflict enforcement for those paths requires a BFF/RIS contract change and separate approval. **STOP for this sub-scope**; no backend/RIS change was made. A later mandate must align the BFF request shape and RIS contract before claiming cross-tab conflict prevention for those mutations.

## 9. Boundaries

- PR #102 was not updated, merged, tagged or deployed in this mission.
- No push, Main merge, tag, production deployment, force-push or ruleset bypass.
- No new persistent personal-data storage; no localStorage/IndexedDB for CV, application, profile, letter or token content.
- No real personal test data, no productive AI requests, no additional billing.
- Background Design Freeze, Intelligence Core Design Freeze and scroll navigators preserved.

## 10. Execution log

- `npx tsc -b` — PASS.
- `npm test -- --run` — **2595 passed / 5 skipped**.
- `npm run build` — PASS.
- `find api -name '*.mjs' -print0 | xargs -0 -n1 node --check` — PASS.
- `node tests/e2e/jm-multitab-session-integrity-01.mjs` — PASS (18 checks).
- `npx vitest run src/lib/tabSession.test.ts` — 3/3 PASS (payload, non-user key, logout tombstone).
- `npm run release:verify` — 5/5 PASS.
- Signed commits: `7235da7` (code), `2e9f187` (contract/report/auditlog), `1fdacb7` (index); follow-up remediation commits recorded in the final auditlog entry.
- Working tree clean before final review; no push.

## 11. Audit

- Contract update: `docs/contracts/JOBMATCHER-API-SESSION-BOUNDARY-01.md` (multi-tab taxonomy).
- Auditlog: `docs/AI_AUDITLOG.md`.
- This report and `REPORT_INDEX` are the release-integration trace.
