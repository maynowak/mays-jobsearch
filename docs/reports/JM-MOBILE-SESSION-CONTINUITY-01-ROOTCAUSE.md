# JM-MOBILE-SESSION-CONTINUITY-01 — Root Cause and Session Contract

**Task:** JM-MOBILE-SESSION-CONTINUITY-01 (Workstream WG-A)
**Branch:** `feature/jm-mobile-session-continuity-01` (base `12bd42bb`, 2.14.3)
**Date:** 2026-12-15
**Model:** `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash)
**Status:** PARTIAL — in-contract hardening and regression groups implemented; CV mobile recovery needs an owner storage/retention decision.

## S01 — Approved retention rules today (historical vs current)

Quoted from the governing contracts/code:

- `docs/contracts/JOBMATCHER-API-SESSION-BOUNDARY-01.md:31`:
  `OIDC auth user | tab-local sessionStorage user:<authority>:<client_id> ... survives tab reload; new tab asks an existing tab; lost on all-tab close | logout/erasure broadcast removes every tab | tab session; never localStorage/IndexedDB`.
- `docs/contracts/JOBMATCHER-API-SESSION-BOUNDARY-01.md:32`: demo mode is tab-local `sessionStorage` `mj-demo-mode-open`; survives tab reload; exit clears current tab.
- `docs/contracts/JOBMATCHER-API-SESSION-BOUNDARY-01.md:25-26`: CV search profiles and ATS profiles are a module `Map` keyed by CV hash; `no; 12h lazy TTL while page lives`.
- `docs/contracts/JOBMATCHER-API-SESSION-BOUNDARY-01.md:126`:
  `- cv-profile:<hash> is retired; the old 30-day cache claim is historical only.`
  The table row at line 28 still mentions a 30-day Redis cache; it is stale relative to §6 and the code below.
- `docs/reports/JM-MOCEF-FA04-PERSONAL-CAREER-KNOWLEDGE.md:11`: career context lives only in tab `sessionStorage` (`mays.career-context.session.v1`), restored on reload in the same tab, cleared on tab close/reset; implemented identity-bound in `src/lib/career/contextSession.ts:9-17` and stored as `mays.career-context.session.v1:<profileKey>`.
- `api/profile.mjs:7-10`: `CV profile caching in Redis is retired as a product function. Every profile request is processed by the AI`; no server-side CV profile cache exists.
- `api/_lib/identity.mjs:6,48`: the legacy 1-year `mj_session` cookie constant still exists, but `api/jobs.mjs:45`, `api/match.mjs:80` and `api/job-details.mjs:401` only emit `clearSessionCookieHeader()` (no new guest cookie). Redis usage/detail counters are non-content metadata (`api/_lib/usage.mjs:17` 62 days; `api/_lib/detailEnrich.mjs:26` 7 days/details).
- `docs/contracts/JM-RIS-STORAGE-CONSENT-CONTRACT-01.md:9,122-126` and `JM-RIS-STORAGE-CONSENT-HANDOFF-V1.md:149-158`: durable RIS storage is gated by server-confirmed purpose consent; retention/erasure rules are OPEN and not approved for product implementation.

**Explicit distinction:** the 12-hour `cvProfileStore` TTL is an in-memory lazy purge, **not** a guaranteed mobile session recovery window. Closing/reloading a tab discards the JS heap and therefore the Map regardless of TTL.

## S02-S10 — Lifecycle root cause (file:line evidence)

1. **Where personal work state lives (memory only):**
   - CV workflow `cvState` (`documents` incl. `File`, hash, `letterText`, `suggestedProfile`, `cvProfile`, ATS results): `src/App.tsx:635`, initial value `src/App.tsx:181-214`.
   - Named search/ATS profiles: module `Map` `src/lib/cvProfileStore.ts:61` (fixed 12h window `:14,84`).
   - Manual search profiles: in-memory repository `src/App.tsx:415-426`, `src/lib/manualSearchProfiles.ts:221`.
   - Session applications: in-memory closure `src/App.tsx:256`, `src/lib/applications/sessionRepository.ts:62-76`.
   - CV-builder draft/profiles: in-memory repository/state `src/App.tsx:268-286`, `src/lib/cvBuilder/profileRepository.ts`.
   - Search results/filters: React state `src/App.tsx:246-249,329,635`; ATS overlay analysis/consent: `src/components/AtsOverlay.tsx:60-74`; letter draft: `src/components/LetterModal.tsx:158`.
2. **What mobile lifecycle events actually do today:**
   - Normal background/foreground, freeze/resume or bfcache while the tab's JS heap survives does **not** clear CV state: only handlers are remote-application refresh (`src/App.tsx:351-371`), cross-tab server refresh (`src/lib/useCrossTabRefresh.ts:20-33`) and auth revalidation (`src/components/TabSessionSync.tsx:33-112`). No handler writes/resets CV state on `visibilitychange`/`pagehide`/`pageshow`/`freeze`/`resume`.
   - `beforeunload` warning exists only when session applications, CV-builder content or builder profiles exist (`src/App.tsx:289-297`); it does not cover `cvState` and mobile browsers ignore it.
3. **Actual loss path:** when mobile OS memory pressure, tab discard, browser restart or reading-mode reload replaces the document, the entire JS heap is reinitialized. Only the approved `sessionStorage` keys (OIDC user, demo flag, identity-bound career context, tombstones) survive; `cvState`, the `cvProfileStore` Map, manual profiles, results and drafts restart empty. Re-uploading the same CV triggers a new AI call because `/api/profile` has no cache (`api/profile.mjs:7-10,122-130`). This is the owner finding.
4. **Auth refresh/expiry gap (fixed):** before this change, `TabSessionSync` only revalidated expired users on later `visibilitychange`/`pageshow` events; a reload/bfcache restore that already had an expired user and missed `pageshow` could leave the tab with an expired identity. Mount now revalidates and checks the logout tombstone (`src/components/TabSessionSync.tsx:33-44,104-106`).
5. **Cross-identity transient write gap (fixed):** `ApplicationsSection` previously wrote the old `careerContext` under the new identity key before its reset effect ran. Render-time scope reset now prevents any transient cross-identity write (`src/components/ApplicationsSection.tsx:187-225`).
6. **Single CV deletion gap (fixed):** `handleRemoveCvDocument` previously left the removed CV's hash bucket in the module Map; it now deletes only that CV bucket and clears derived workflow state (`src/App.tsx:1275-1310`, `src/lib/cvProfileStore.ts:256-263`).
7. **`auth:unverified` persistence guard (fixed):** career context now refuses reads/writes for `UNVERIFIED_AUTH_KEY`; tab user validation rejects empty `sub` (`src/lib/career/contextSession.ts:35-69`, `src/lib/tabSession.ts:72-87`).

## What was fixed (all within existing approved contract)

- `src/lib/career/contextSession.ts`: `auth:unverified` is non-persistent; stale unverified key removed on read.
- `src/components/ApplicationsSection.tsx`: identity switch resets career context before effects; old identity key cleared without transient write into the new key.
- `src/lib/tabSession.ts`: exported `isTabSessionEnded`; tightened OIDC user key validation (non-empty `sub`).
- `src/components/TabSessionSync.tsx`: mount/`pageshow` revalidation for expired users and logout-tombstone handling (no provider change).
- `src/lib/cvProfileStore.ts`: `deleteCvProfileBucket` for explicit single-CV deletion.
- `src/App.tsx`: synchronous in-flight guard on `createProfileFromPdf` (prevents duplicate `/api/profile` AI calls on double tap/resume), cleanup on completion, single-CV deletion clears bucket + derived CV state, CV data removal clears operation/ATS state.

## What still needs an owner decision (blocked)

1. **May mobile CV continuity be implemented with new tab-local session storage?** The current contract says workspace state (`search results, filters, detail dialogs, ATS/letter drafts, CV drafts and application drafts stay in the tab's React/module memory`, `JOBMATCHER-API-SESSION-BOUNDARY-01.md:142`) and CV profile lists are `no` durable/reload storage (`:25-26`). To recover the CV without reprocessing, the owner must approve a storage/retention contract for: allowed fields (parsed profile / hash / document metadata; explicitly exclude raw PDF `File` and decide on `letterText`), identity-bound key schema (`sessionStorage`), TTL (tab session only vs expiry), deletion triggers (logout/erasure/user switch, explicit CV delete, consent withdrawal), no cross-tab sync, and no raw-CV persistence. Until then this part is BLOCKED.
2. **Or should mobile recovery use durable account storage (RIS)?** That requires the separate purpose consent and retention/erasure contract (`JM-RIS-STORAGE-CONSENT-CONTRACT-01.md`, currently OPEN). No new durable storage was added.
3. **Consent withdrawal semantics for current-tab session state:** durable CV/search-profile consent withdrawal currently updates server-confirmed consent and re-reads lists; it does not purge the current tab's in-memory CV workflow/derived cache. Whether withdrawal must immediately purge session workflow state (and how this relates to server retention) needs owner/privacy decision.
4. **Server-side deletion/retention for CV data and RIS derived profiles** remains outside this repository (`JM-RIS-STORAGE-CONSENT-HANDOFF-V1.md:149-173`); no RIS/AWS/auth-provider change was made.

## Contract summary for WG-B/C/D/E

- **Approved tab-local `sessionStorage` keys:** `user:<authority>:<client_id>` (OIDC user, never localStorage/IndexedDB), `mj-demo-mode-open`, `mays.career-context.session.v1:<profileKey>` (not `auth:unverified`), `mj-tab-session-ended-at`, `mj-tab-login-intent-at`.
- **Memory-only (tab JS heap):** CV workflow (`File`, hash, parsed/suggested profile, ATS results), `cvProfileStore` hash buckets (12h fixed lazy TTL per bucket), manual search profiles, session applications, CV-builder drafts/profiles, search results/filters, ATS/letter drafts. These are lost on page discard/reload by design; no auto AI reprocess is triggered by visibility/pagehide/pageshow events.
- **Identity isolation:** OIDC identity is `iss + sub` only; `auth:unverified` is not persisted; identity switch increments session epoch, clears in-memory stores/state, profile lists and career context; logout/erasure broadcasts clear every tab; career context keys are identity-bound and cleared on switch/logout.
- **AI calls:** `/api/profile` always calls the model (no Redis cache); a CV is only sent after explicit consent/action; duplicate concurrent calls are blocked client-side; resume events never start a new call.
- **Tabs:** independent workspaces; no personal payload in BroadcastChannel or shared localStorage; durable lists refresh on focus/visibility/control events.

## Regression groups / evidence

- `SESSION_CONTINUITY_CONTRACT`: `src/lib/sessionContinuityContract.test.ts`, `src/components/TabSessionSync.test.tsx`, `src/App.mobileSessionContinuity.test.tsx` (approved session keys/lifecycle events, reload/remount behavior, auth revalidation/tombstone, no duplicate AI call, no auto reprocess).
- `CV_PROFILE_LIFECYCLE_CONTRACT`: `src/lib/cvProfileLifecycleContract.test.ts`, `src/App.mobileSessionContinuity.test.tsx` (12h fixed memory TTL, fresh heap empty, no browser storage writes, single/explicit deletion).
- `AUTH_IDENTITY_ISOLATION_CONTRACT`: `src/lib/authIdentityIsolationContract.test.ts`, `src/components/ApplicationsSection.identityContext.test.tsx`, `src/App.mobileSessionContinuity.test.tsx` (unverified non-persistence, logout/user switch, identity-bound keys, no transient cross-identity write, CV stores cleared on identity change).

**Commands executed (exact results):**

- `npx vitest run src/lib/sessionContinuityContract.test.ts src/components/TabSessionSync.test.tsx src/lib/cvProfileLifecycleContract.test.ts src/lib/authIdentityIsolationContract.test.ts src/components/ApplicationsSection.identityContext.test.tsx src/App.mobileSessionContinuity.test.tsx` → `Test Files 6 passed (6)`, `Tests 36 passed (36)`, exit 0.
- `npx vitest run src/App.test.tsx src/CvBuilderAuthIsolation.test.tsx src/lib/authFlow.test.ts src/lib/tabSession.test.ts src/lib/career/contextSession.test.ts src/lib/cvProfileStore.test.ts src/lib/usePersistentCvStorage.test.tsx src/components/StorageConsentLive.test.tsx src/components/PrivacyConsentArea.test.tsx src/components/AccountSection.test.tsx` → `Test Files 10 passed (10)`, `Tests 182 passed (182)`, exit 0.
- `npx tsc -b --pretty false` → exit 0.
- `npm run build` → exit 0 (`built in 1.60s`).

**Unverified / not run:** no Playwright/live IdP/Cognito call, no RIS or AWS access, no deployment/push; real mobile Safari/Android browser tab-discard behavior is inferred from platform behavior and jsdom synthetic events, not verified on device.
