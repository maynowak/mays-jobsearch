# JM-RIS-QA-CONSENT-ACCESS-RECOVERY-01 — Complete Allowlist Recovery — Partial RIS Update + Vercel Owner Coordination STOP

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-RIS-QA-CONSENT-ACCESS-RECOVERY-01` |
| Status | **PARTIAL RECOVERY — RIS `CONSENT_PILOT_ALLOWLIST` UPDATED SAFELY (2→3, QA PRESENT) — VERCEL HIDDEN ALLOWLIST PRESERVATION BLOCKED — NO REDEPLOY/BROWSER/CONSENT CHANGE** |
| Jobsearch HEAD | `34e545d0dc88bd18dabdb9b9447a4be3a473d158` (`%G?=G`); Main `0bd562e791acbb6636cae9d5e194fe325c926dbe`; Version `2.16.0` unchanged |
| Authorized production change | **Only** RIS Lambda `ris-dev-dev-agent` environment `CONSENT_PILOT_ALLOWLIST`: append verified QA identity, preserve existing entries and all other Lambda env values |
| Not executed | Vercel `RIS_TEST_USER_ALLOWLIST` update (hidden value not safely readable), production redeploy, browser login verification, consent grant/withdraw/regrant; no product code/version/flag/API changes; no Owner account changes |

## DID / DONE / OPEN / BLOCKED

- **DID:** Verified QA identity (Owner-confirmed synthetic account) internally; read existing RIS Lambda allowlist safely; appended exactly one QA entry while preserving both existing entries and all other Lambda environment variables; verified post-update state/count/gates/code hash; checked Vercel Production `RIS_TEST_USER_ALLOWLIST` metadata (still `sensitive`, no value, `updatedAt` unchanged 2026-12-07); stopped before any Vercel overwrite/redeploy/browser test; documented owner/operator coordination requirement.
- **DONE (RIS side):** `ris-dev-dev-agent` `CONSENT_PILOT_ALLOWLIST` now **3 entries** (previous 2 preserved byte-for-byte; exactly one verified QA `<issuer>|<sub>` appended; no wildcard); QA membership **confirmed**; all other Lambda env values and CodeSha256 unchanged; Lambda LastModified `2026-12-19T19:07:06Z`; all gate flags remain true. No other user or permission removed.
- **OPEN / BLOCKED:** Vercel Production `RIS_TEST_USER_ALLOWLIST` (`mays-job-matcher`) remains `type: sensitive`, `hasValueField=false`, `updatedAt=2026-12-07T08:44:21.354Z`. Authorized CLI cannot read the hidden existing value (`vercel env pull` → `[SENSITIVE]`; `vercel env run` cannot inject secrets); no append operation exists. Reconstructing from RIS or overwriting unknown value is forbidden. **Concrete Owner/Operator contribution required:** either update Vercel env via an authorized console/secret process that preserves all existing entries and appends the verified QA identity, or provide the complete existing hidden value through an approved secure channel (never plain chat/report/repo) so it can be preserved and extended.
- **Not executed due Vercel blocker:** controlled production redeploy of existing approved `2.16.0` `mays-job-matcher` (needed for Vercel env change), visible browser login verification, verification of no `403 test_user_not_allowed`, consent-status loading/manual grant/reload proof. No 2.16.1 candidate deploy; no Remote-MOCEF enablement.

## Exact State After Authorized RIS Change (no IDs/secrets output)

| Check | Result |
| --- | --- |
| RIS Lambda | `ris-dev-dev-agent`, `eu-central-1`, `$LATEST`; LastModified `2026-12-19T19:07:06Z` |
| CodeSha256 | unchanged `UCdPXzMRdBFnnPQyIj6C53YMfqg5qAm8PW8Gy3sk/Cs=` (config-only update) |
| `CONSENT_PILOT_ALLOWLIST` before | 2 entries (existing documented operator + stale entry; preserved) |
| `CONSENT_PILOT_ALLOWLIST` after | **3 entries**; existing 2 preserved; exactly 1 verified QA entry added; no wildcard |
| QA membership | `qa_in_ris_allowlist=true` (internal check; IDs not printed) |
| Other Lambda env variables | unchanged (byte/value comparison PASS) |
| Gates | `APPLICATION_CONSENT_ENFORCED=true`, `CONSENT_NOTICE_STATE_ENFORCED=true`, `CV_STORAGE_CONSENT_ENFORCED=true`, `SEARCH_PROFILE_STORAGE_CONSENT_ENFORCED=true` |
| Vercel Production `RIS_TEST_USER_ALLOWLIST` | present, `type: sensitive`, `updatedAt: 2026-12-07T08:44:21.354Z`, `hasValueField: false`; unchanged/not read/not overwritten |
| Production redeploy | **NOT RUN** (blocked on Vercel allowlist update) |
| Visible browser / QA login / consent UI | **NOT RUN** in this resume (depending on Vercel update) |
| Consent grant/withdraw/regrant | **NOT RUN** |

## Required Owner/Operator Action (only remaining blocker)

1. **Vercel allowlist safely update (`mays-job-matcher` Production only):** Owner/Operator retrieves the existing full hidden `RIS_TEST_USER_ALLOWLIST` value via an authorized secret/console path, preserves all current entries, appends exactly the verified QA `<issuer>|<sub>` (the same identity already added to RIS allowlist; no wildcard), and saves. Alternatively provide the full existing value through a secure local channel approved by Owner so the agent can construct the preserved value without exposing it. **Never** reconstruct from RIS or create a new allowlist value from memory.
2. **Controlled Production redeploy:** deploy/redeploy the existing approved `2.16.0` `mays-job-matcher` production deployment so the updated Vercel env reaches the BFF. No 2.16.1 candidate, no version change, no other project/flags.
3. **Verify live read-only/UI:** confirm `GET /api/ris/consents` no longer returns `403 test_user_not_allowed`; visible browser login with QA account; Datenschutz/Datenspeicherung loads consent status; Owner can manually grant consent; status visible after reload. No automatic consent grant by agent; no real applicant data edits; no grant/withdraw/regrant writes until the UI/manual Owner action; read-only diagnosis only unless separately directed.
4. If Owner/Operator decides not to complete Vercel update, RIS QA allowlist entry can be reverted in a separate explicitly authorized operation preserving all existing entries; current state leaves QA blocked at BFF/Vercel gate (`403 test_user_not_allowed`), so no access is granted and existing users remain unchanged.

## Evidence / Cost

- Authorized production mutation performed: RIS Lambda env `CONSENT_PILOT_ALLOWLIST` append only; verified post-state 2→3, existing entries preserved, other env/CodeSha unchanged.
- Vercel secret metadata/CLI behavior unchanged; no value output; no tokens/headers/PII output.
- No new product tests/full suite (no product change); AI_AUDITLOG and report/audit indexes updated; signed docs-only local checkpoint (exact SHA in final handoff).
- Commander `opencode-go/deepseek-v4.1-flash`; `ALLOW_EXTRA_BILLING=false`; no paid calls; costs `UNKNOWN`.

**FINAL STATUS: RIS ALLOWLIST UPDATED AND VERIFIED — VERCEL ALLOWLIST UPDATE BLOCKED ON SAFE HIDDEN VALUE — NO REDEPLOY/BROWSER/CONSENT CHANGE — EXISTING USERS/OWNER ACCOUNT PRESERVED — STOP FOR OWNER/OPERATOR SECRET COORDINATION.**
