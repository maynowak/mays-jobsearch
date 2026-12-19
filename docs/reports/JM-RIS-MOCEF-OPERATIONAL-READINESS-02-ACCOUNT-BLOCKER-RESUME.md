# JM-RIS-MOCEF-OPERATIONAL-READINESS-02 — Account-Blocker Resume — Provisioning Plan

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-RIS-MOCEF-OPERATIONAL-READINESS-02` (resume) |
| Status | **STOP FOR OWNER APPROVAL — NO EXISTING SUITABLE SYNTHETIC TEST ACCOUNT/SESSION IDENTIFIED — MINIMAL PROVISIONING ORDER PREPARED — NO MUTATIONS** |
| Checkpoint / Main / Version | `279c18967e3f107d380779c6a1594c1ce00b6287` (`%G?=G`), parent `889340866ed5337ef141833310edaf9fe33eca44`; `origin/main` `0bd562e791acbb6636cae9d5e194fe325c926dbe`; version `2.16.0` unchanged |
| Mode | Read-only historical report scan + safe allowlist metadata count; no credentials/tokens/IDs printed; no product/flag/RIS/AWS/Cognito mutation; no new discovery mission, no full test suite |
| Evidence sources | Historical Jobsearch reports under `docs/reports/`; read-only RIS Lambda env metadata (allowlist count/format only); prior readiness-01/02 evidence; no live consent operation |

## DID / DONE / OPEN / BLOCKED

- **DID:** Historical Consent-Pilot/Consent-Restore/synthetic E2E reports scanned (redacted; identifiers not output); account nature and allowlist evidence classified; current allowlist entry count/format checked without values; minimal provisioning order for exactly one isolated synthetic test user prepared.
- **DONE:** Determined that historical live evidence used the **existing operator account**, not a dedicated synthetic test account; no suitable synthetic account with secure usable auth session/token can be confirmed from available evidence. No credentials/IDs changed or output.
- **OPEN / BLOCKED:** Need Owner/Operator decision: either identify an already-provisioned dedicated synthetic identity and provide a secure authentication path/session (without exposing IDs/credentials), or authorize the minimal provisioning order below. E01–E09 remain **NOT_RUN**; P1 authenticated notice check remains blocked; no production mutation occurred.
- **NOTE:** Current RIS Lambda `CONSENT_PILOT_ALLOWLIST` has **2 entries** (format `<issuer>|<sub>` structurally valid; values/IDs not printed); it cannot be assumed that either is a documented synthetic test account. Vercel `RIS_TEST_USER_ALLOWLIST` is hidden/not readable via CLI; membership cannot be asserted for an unnamed candidate. Owner account is forbidden for automated mutation tests.

## Historical report findings (redacted)

| Report | Account / allowlist / auth finding |
| --- | --- |
| `JM-RIS-STORAGE-ONE-SHOT-05-REPORT.md` | Initial run blocked: target is existing `www.mays-job-matcher.app` and **existing operator account**; "No new Cognito test account will be created"; verified operator `iss`/`sub` unavailable in copied browser; no allowlist/apply without identity. |
| `JM-RIS-STORAGE-ONE-SHOT-05-E2E-AND-UI-STATUS-REPORT.md` | Later production pilot used only the confirmed **operator identity** with synthetic application data; explicitly no general rollout, no new consent version; operator account was left with consent granted. This is not a dedicated synthetic test account. |
| `XREPO-JM-RIS-CONSENT-FINAL-01.md` | AUTH E2E blocked: no valid authorized limited-beta test session/access token available for the intended synthetic test identity; no test identity created; no real applicant data touched. |
| `XREPO-JM-RIS-CONSENT-LIVE-E2E-02.md` | Live run refreshed an **existing already-allowlisted pilot session** after operator login; "keine neue Testidentität"; later proof-persistence defect. Not a separate synthetic credential/session artifact. |
| `XREPO-RIS-CONSENT-RECOVERY-01/02/03.md` | No valid authorized test identity/token in workspace (`invalid_grant`); no new test identity created; existing pilot allowlist remains; Recovery-03 `NO APPLY`; synthetic Withdraw/Regrant live run still pending separate approval. |
| `JM-RIS-STORAGE-PILOT-02-REPORT.md`, `JM-RIS-STORAGE-PILOT-04-REPORT.md` | Dedicated test pool/one synthetic test identity and dual allowlist entries were **proposals/preconditions**, not applied evidence; no credentials or reusable session. |
| `SEARCH-PROFILE-STORAGE-03-REPORT.md` | Explicit: no Cognito test-user credentials or reusable session in workspace; session is `sessionStorage` (not reusable); requests operator-provided test credential/session or controlled production action. |
| `JM-CV-BUILDER-PDF-RIS-STORAGE-05-PILOT-E2E-GATE.md` | Test identity/environment approval PENDING; no identity/token/allowlist value used; live pilot E2E not executed. |
| Current production metadata | RIS Lambda allowlist has 2 structurally valid entries (values hidden); Vercel allowlist hidden; no documented synthetic identity or secure token/session found in local auth artifacts (only Vercel OIDC platform token). |

**Conclusion:** **No already-provisioned, explicitly suitable synthetic production test account with usable secure authentication session/token is confirmed.** Historical successful runs were operator-account pilot runs, not an isolated synthetic test account. The account blocker remains; do not use the Owner/real applicant account.

## Minimal provisioning order (for exactly one isolated synthetic test user; NOT executed)

1. **Owner/Operator decision:** confirm whether one of the existing 2 RIS pilot allowlist entries is in fact a dedicated synthetic test identity. If yes: Owner/Operator provides its secure authentication session/token via an approved secret handoff (no IDs/tokens in repo/report/logs; never Owner/real account). If no: authorize creation of **exactly one** isolated synthetic test identity (dedicated test Cognito pool or existing approved pool; distinct from Owner and all real users; no real applicant data).
2. **Provisioning approval (separate Owner GO):** create only that one synthetic test user in Cognito (Owner/Operator-controlled; no agent-side Cognito/AWS mutation in this task); no other user/account changes. Required identity metadata is the exact server-side `issuer|sub` pair (kept out of git/reports; only boolean/membership confirmation may be reported).
3. **Dual allowlist registration (separate Owner GO):** add the exact synthetic `<issuer>|<sub>` to:
   - Jobsearch primary production `RIS_TEST_USER_ALLOWLIST`, and
   - RIS Lambda `CONSENT_PILOT_ALLOWLIST`;
   preserve all existing entries, exact match only (no wildcard), do not modify existing users/flags/secondary host. No allowlist update without separate authorization.
4. **Secure auth path:** Owner/Operator obtains a production Cognito access token/session for the synthetic identity via normal login/refresh flow and provides it only through an approved secret channel to the authorized operator/Commander session; never place token/password in repo, report, logs, screenshots or command output. No new test identity may be created by the agent.
5. **Configuration evidence:** confirm production notice version expected `1.0`, v4 text version/SHA/state already verified in production env (text/SHA/STATE seen; exact `RIS_CONSENT_NOTICE_VERSION` hidden secret still Owner/Operator-confirm), RIS v4 proof support already observed in deployed `ris-dev-dev-agent` (`e95fe48` consent/application modules); no config change without separate approval.
6. **Acceptance execution (only after explicit Owner authorization of E01–E09):** run bounded synthetic sequence on `https://www.mays-job-matcher.app` only: E01 catalog → E02 v4 grant → E03 reload/proof read-back → E04 proof fields → E05 withdraw → E06 read-back → E07 write gate → E08 regrant → E09 proof read-back; no employer messages, no real applications, no global migration, no third-party records. Record results with synthetic data only, then clean up synthetic state (withdraw/delete synthetic records as authorized). Preserve distinction: production Jobsearch BFF is still `2.16.0` (old G4 gate); local hardened BFF `26b5fb36` is not deployed, so live PASS of 2.16.0 is not a live PASS of the hardened BFF.
7. **Existing users / data preservation:** re-consent remains Withdraw→Regrant (no in-place proof upgrade); old GRANTED users without v4 proof remain write-blocked, reads/export/delete preserved; no global migration/revocation; no unintended deletion/overwrite; existing owner/operator and other allowlist entries untouched.
8. **Contract follow-ups (not implemented here):** G3 owner-scoped idempotency/replay remains verified in deployed RIS code; duplicate-by-job remains a separate open fachlicher Vertragspunkt; no remote-MOCEF enablement; no new create/batch API.

## Gate status (unchanged/blocked)

| Gate | Status |
| --- | --- |
| P0 artifact/CodeSha recheck | PASS (read-only, unchanged) |
| P0 primary/secondary hosts | PASS (www 401 active; secondary 503 disabled unchanged) |
| P0 existing synthetic test account/session/token | **BLOCKED — not found / Owner/Operator confirmation or provisioning needed** |
| P0 allowlist membership for named synthetic identity | **BLOCKED — no named identity; allowlist contents hidden (2 entries observed)** |
| P1 notice/catalog authenticated GET | **BLOCKED — no synthetic token** |
| P2 E01–E09 | **BLOCKED / NOT_RUN — no mutation authorized/executed** |
| P3 live proof compatibility | **NOT_OBSERVED — no live run; 2.16.0 vs local hardened BFF distinction preserved** |
| P4 re-consent/data preservation plan | PASS documented; existing data unchanged |
| P5 release reassessment | BLOCKED pending synthetic account/token/Live acceptance |

## Evidence / Cost

- No new full test suite, no product code/config/version change; docs-only update; previous readiness evidence retained; read-only scans redacted; no credentials/IDs/PII exposed.
- Model `opencode-go/deepseek-v4.1-flash`; no paid calls; `ALLOW_EXTRA_BILLING=false`; costs `UNKNOWN`.

**Final status: ACCOUNT BLOCKER CONFIRMED (NO EXISTING SUITABLE SYNTHETIC SESSION) — MINIMAL PROVISIONING PLAN FOR EXACTLY ONE SYNTHETIC TEST USER READY — NO PRODUCTION MUTATIONS — STOP FOR OWNER APPROVAL.**
