# JM-MEGA-ORCHESTRA-QUALITY-SECURITY-INTELLIGENCE-01 — Architecture Gate

- **Status:** Phase 0 complete; workgroups running.
- **Project:** `mays-jobsearch`
- **Base:** `a3e96097dd41bd35ba65f4091f9b7d7bf84826be`
- **Target branch:** `feature/jm-quality-security-intelligence-01`
- **Auditlog branch:** `docs/jm-auditlog-reconciliation-01` at `53a0975` (verified, documentation only)
- **Target version:** 2.8.0 candidate (impact to be confirmed from actual diff)
- **Production:** 2.7.3 deployed at `a3e9609`; 2.7.2/2.7.3 are untagged/unreleased.
- **No main merge, tag or production deployment in this gate.**

## Controller / workspace evidence

- `mays.mjs status`: profile `MAYS-OPENCODE-GO`, managed, strategy `GO_PLUS_FIRST`.
- `controller validate`: PASS — 18 agents, 17 allowlisted models; unavailable: `beam-free`, `gpt-5-nano`, `muse-ember-1.0`.
- `workspace validate`: PASS; `mays-jobsearch` base is behind local tracking, so writing worktree creation through the workspace helper is blocked; the isolated Git worktree was created directly from the verified auditlog branch. No base branch was rewritten.
- `ALLOW_PAID=true` only enables Go-subscription models; `ALLOW_EXTRA_BILLING=false`.

## Dependency graph

```
Architecture Gate (this document)
 ├── A Release Closure (read-only release docs / live gate)
 ├── B API Security & Cost (read-only inventory -> bounded fixes)
 ├── C Auth/Consent/RIS Acceptance (read-only matrix -> tests/docs)
 ├── D AI Matching Quality (synthetic evaluation -> small compatible changes)
 ├── E ATS Language & Quality (one writer)
 └── F Multi-Tab / Browser (read-only E2E)
        ↓
   G Integration / Independent Review
        ↓
   H 2.8.0 docs, ledger, auditlog, one draft PR
        ↓
   I Owner release decision (not executed here)
```

## Workgroups / ownership

| Workgroup | Type | Files / boundary | Status |
|---|---|---|---|
| B Security | read-only inventory | `api/ats-analysis.mjs`, `api/match.mjs`, `api/job-details.mjs`, relevant `_lib`; no edits until Commander approval | RUNNING |
| D/E Quality | read-only inventory | matching prompt/score paths, `api/_lib/ats.mjs`, `api/ats-analysis.mjs`, ATS tests/docs | RUNNING |
| C Auth/Consent | read-only matrix | jobsearch auth/consent/RIS consumer tests/docs; no RIS internals | RUNNING |
| A Release | docs/read-only | release reports, ledger, tags/releases, max 2 later explicit free live checks | PENDING inventory |
| F Multi-tab/Browser | read-only harness | existing E2E, Chromium/Firefox; WebKit only if technically available | PENDING |
| E/ATS writer | implementation | `api/_lib/ats.mjs`, `api/ats-analysis.mjs`, `src/api.ts`, `src/components/AtsOverlay.tsx`, ATS tests | BLOCKED until D inventory |
| G Integration | review/test | final branch only; no parallel writes | PENDING |
| H Release | docs | CHANGELOG, release notes, ledger, report index, auditlog; one PR | PENDING |

## Existing contracts to preserve

- Anonymous job search and the documented public AI endpoints remain available by default.
- Auth and storage consent are separate states; no blanket login or consent requirement for anonymous search.
- RIS is consumed only through the documented BFF/HTTP contract; no RIS repo/AWS/Cognito inspection.
- Translation quota remains active; 2.7.3 translation uses one provider attempt per model, max two model attempts, no paid fallback.
- Alerts remain 503; digest remains paused; cron remains fail-closed.
- Background, intelligence core, sphere/orbits, radar, 57B/57C sidebar, 58 labels, cards, dialogs and account/CV layouts remain frozen.
- No new provider, paid infrastructure, auto-generation on render/navigation, or unlimited retries.

## Acceptance scenarios

| Scenario | Required evidence |
|---|---|
| Anonymous visitor | job search and public AI functions work; no forced auth; no RIS profile/storage |
| Signed in, no storage consent | account functions per contract; clear state; no consent-dependent RIS storage |
| Signed in, valid consent | only implemented jobsearch-side RIS functions marked PASS |
| Consent refused/revoked | storage blocked; no auto-reactivation; deletion/export limits honest |
| RIS unavailable | search remains usable; bounded errors; no repeated paid work; no auth/consent bypass |
| Multiple tabs/users | independent workspaces; no foreign state/token transfer |
| DE/EN | matching/interview and new ATS analyses respect selected application language |
| Provider unavailable | bounded error, no uncontrolled retries/fallback, no auto-generation |
| Large/small result sets | matching/ATS and UI remain responsive and bounded |
| Browser/mobile | Chromium/Firefox; WebKit only with actual availability; reduced motion/mobile contracts |

## Cost/security invariants

- Every paid/provider attempt must be preceded by the configured budget/quota check.
- Actual provider attempts, not only logical requests, are counted.
- No fallback on quota/auth/network/provider/malformed errors where the contract forbids it.
- Translation uses the existing IP quota; IP limits are not represented as a global guaranteed cost cap.
- CORS `*` alone is not treated as a vulnerability; public endpoints stay public if their controls are verified.
- No PII, IP, token or secret in logs/reports; no real CVs in evaluation data.

## Release chain

- 2.7.2 stays deployed-unaccepted; no tag/release.
- 2.7.3 stays deployed with `PENDING_PROVIDER_AVAILABILITY`; max two later explicit free live checks if a free model is available.
- 2.7.3 tag may be created only on verified production commit `a3e9609` after successful live acceptance and owner decision.
- 2.8.0 is prepared on this branch only; no main merge/tag/deploy before the single owner release decision.
