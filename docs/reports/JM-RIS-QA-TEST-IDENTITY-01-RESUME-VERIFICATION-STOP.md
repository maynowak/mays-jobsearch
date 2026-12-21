# JM-RIS-QA-TEST-IDENTITY-01 — Resume Verification STOP

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-RIS-QA-TEST-IDENTITY-01` (resume) |
| Title | Dedicated Synthetic Production QA Identity — Resume Enablement |
| Status | **STOP — QA IDENTITY NOT VERIFIED IN PRODUCTION POOL; HIDDEN VERCEL ALLOWLIST CANNOT BE SAFELY PRESERVED/EXTENDED; NO ALLOWLIST/DEPLOYMENT/LIVE CHANGES** |
| Expected / Actual Jobsearch HEAD | `a3a114472f769fad2d7af924d57886367198af51` (`%G?=G`) matched; worktree clean |
| Main / Version | `origin/main` `0bd562e791acbb6636cae9d5e194fe325c926dbe` unchanged; `2.16.0` unchanged |
| Mode | Read-only safety verification; **no** AWS/Cognito/Vercel/RIS allowlist mutation; **no** production redeploy; **no** login or consent grant/withdraw; no secrets/IDs/emails/tokens output |

## DID / DONE / OPEN / BLOCKED

- **DID:** Expected HEAD/Main/version verified; production Cognito user pool checked read-only against known operator/allowlist identity; Vercel `RIS_TEST_USER_ALLOWLIST` metadata/CLI export and `vercel env run` behavior checked; exact allowlist preservation/append feasibility assessed against explicit STOP rule; findings documented and indexes updated.
- **DONE:** **STOP applied before any mutation.** No user, allowlist entry, env var, Lambda configuration, production deployment, consent or data changed. Personal Owner account untouched. No secrets/IDs output.
- **OPEN / BLOCKED:** (A) No newly registered, separately confirmed synthetic QA user is verifiable in the production Cognito pool; exact `issuer|sub` is missing. (B) The existing Vercel production `RIS_TEST_USER_ALLOWLIST` is a sensitive/hidden value that authorized CLI paths cannot read; preserving and appending is not safely possible. Owner/operator decision and secure execution path required before any change.
- **NOT RUN:** RIS `CONSENT_PILOT_ALLOWLIST` append, Vercel `RIS_TEST_USER_ALLOWLIST` append/update, production redeploy, QA allowlist membership verification, login tests, E01–E09 grant/withdraw/regrant.

## P0 — QA Identity Verification (failed)

Production Cognito pool (derived internally from the same issuer used by the RIS allowlist; no pool/user identifiers printed):

- Pool users observed: **5** total.
- **Operator user present:** matches the documented operator subject; active/confirmed/email-verified — personal Owner account preserved/unmodified.
- Other users: **4** (`3` confirmed, `1` unconfirmed); creation timestamps are historical (Oct 29, Nov 29, Nov 30), **none created at/after the prior preparation checkpoint (Dec 19)**, and none matched synthetic/QA/test naming patterns in the safe classifier.
- No new confirmed synthetic QA identity matching the Owner authorization statement (“neu registriert, separat bestätigt”) could be verified. No existing other user may be assumed to be the QA identity (they may be real accounts). Exact `issuer|sub` was not supplied in the authorization text and is not discoverable safely without selecting an arbitrary user.
- **Required:** Owner/Operator confirms the exact QA identity internally (`issuer|sub` via approved channel, never in reports/chat) and that registration/confirmation succeeded in the target production pool (not a preview/test pool or another account). If registration did not occur, execute the minimal provisioning order separately.

## P0/P2 — Vercel Hidden Allowlist Preservation Check (STOP)

`RIS_TEST_USER_ALLOWLIST` in Vercel Production (`mays-job-matcher`):

- Metadata: `type: "sensitive"`, `target: ["production"]`, `hasValueField: false`; value is not returned by the authorized CLI.
- `vercel env pull --environment=production` writes `[SENSITIVE]` placeholder for sensitive values; `vercel env run -e production -- ...` reports: **“25 Secret values cannot be pulled from the `production` Environment”** and does not inject the hidden allowlist value.
- Vercel CLI provides `env add/update/remove`, not an append operation; `env update` requires supplying a complete new value. Without the hidden existing entries, constructing a new value would **overwrite unseen existing allowlist entries**, which is explicitly forbidden.
- Therefore the hidden existing Vercel allowlist value **cannot safely be preserved and extended** via authorized automation. Per explicit instruction: **STOP** before any allowlist/config/deployment change.
- **RIS-side consistency:** RIS Lambda `CONSENT_PILOT_ALLOWLIST` still has its existing 2 entries (documented operator + stale entry without Cognito user); it was **not** modified because updating only RIS while Vercel cannot be safely updated would create a broken/mismatched gate state.

## Exact Next Action (Owner/Operator; no agent mutation without separate approval)

1. **QA identity confirmation:** Provide/verify internally the exact newly registered synthetic QA `issuer|sub` in the target production pool (or complete provisioning via the approved regular path first). No IDs/emails in reports/chat/Git; no use of Owner/real accounts. If an existing synthetic test user is intended, Owner must explicitly confirm its exact internal identity.
2. **Safe Vercel allowlist path decision (required before any update):** Owner/operator must use an approved authorized secret-management/Vercel-console procedure that can preserve the full existing hidden `RIS_TEST_USER_ALLOWLIST` value and append the verified `<issuer>|<sub>` (no wildcard, no replacement from memory/reconstruction), or explicitly authorize a separate migration procedure. The agent will not overwrite or reconstruct the hidden value. Owner/Operator must also confirm `RIS_TEST_USER_ALLOWLIST` contains the intended existing entries and that the update is applied to `mays-job-matcher` production only (not `mays-jobsearch` secondary, RIS flags untouched).
3. **Only after 1–2 are satisfied and separately approved:** append the same verified `<issuer>|<sub>` to RIS `CONSENT_PILOT_ALLOWLIST` preserving both existing entries (Lambda config/IaC action, no new pool/code/API), and perform the required controlled production redeploy of the existing approved 2.16.0 `mays-job-matcher` deployment for the Vercel env update (no 2.16.1 candidate, no version change).
4. Verify QA allowlist membership and primary host `www.mays-job-matcher.app` plus existing host/user paths read-only; only then resume `JM-RIS-MOCEF-OPERATIONAL-READINESS-02` E01–E09 with separate explicit consent-test authorization. No grant/withdraw/regrant in this task.

## Evidence / Status Summary

- **P0 QA identity verified:** **FAIL/BLOCKED** — no new confirmed synthetic QA user found; exact issuer/sub missing.
- **P0 Vercel allowlist safe preservation:** **BLOCKED** — hidden sensitive value not readable; safe append impossible via current authorized CLI; explicit STOP rule triggered.
- **RIS/Vercel allowlist changes:** **NOT EXECUTED** (0 mutations); **production redeploy:** NOT EXECUTED; **login tests/consent tests:** NOT EXECUTED.
- Existing checkpoint/HEAD `a3a11447`, Main `0bd562e`, Version `2.16.0` unchanged; worktree clean; no product/version/API changes; no secrets/IDs/tokens output.
- Model: Commander `opencode-go/deepseek-v4.1-flash`; `ALLOW_EXTRA_BILLING=false`; no paid calls; costs `UNKNOWN`.
- AI_AUDITLOG and report/audit indexes updated; docs-only signed local checkpoint (exact SHA in final handoff).
