# JM-RIS-QA-TEST-IDENTITY-01 — Dedicated Synthetic Production QA Identity — P0–P4 Preparation

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-RIS-QA-TEST-IDENTITY-01` |
| Title | Dedicated Synthetic Production QA Identity |
| Status | **STOP FOR OWNER APPROVAL — NO EXISTING SUITABLE SYNTHETIC QA IDENTITY; EXACT PROVISIONING / ALLOWLIST CHANGE PLAN READY — NO MUTATIONS** |
| Expected / Actual Jobsearch HEAD | `bfe203ec38ff6662986fad691cf8d56dcc59a8d9` (`%G?=G`) matched; worktree clean |
| Main / Version | `origin/main` `0bd562e791acbb6636cae9d5e194fe325c926dbe` unchanged; `2.16.0` unchanged; no product/version/API/flag/RIS release change |
| Evidence scope | Read-only AWS Cognito/Lambda metadata, RIS deployed allowlist comparison (no values/IDs printed), Vercel production env keys/allowlists (secret values not printed), historical reports, Jobsearch auth UI/config; no new user pool, no Cognito/AWS/Vercel/RIS mutation |
| Output | Docs-only report, AI_AUDITLOG/index maintenance, signed local documentation checkpoint; no push/deploy/grant/withdraw/regrant |

## DID / DONE / OPEN / BLOCKED

- **DID:** P0 existing allowlist entries compared internally with documented operator identity and checked in the production Cognito user pool without outputting identifiers; historical Consent-Pilot/Restore/synthetic E2E reports reviewed; P1 regular production-compatible registration path and pool/client configuration verified read-only; P2 exact dual-allowlist change plan and deployment/infrastructure impact assessed; P3 secure login path documented without credentials; P4 continuation plan for `JM-RIS-MOCEF-OPERATIONAL-READINESS-02` prepared.
- **DONE:** **No existing suitable synthetic QA identity found.** Entry 1 of the RIS pilot allowlist is the documented real **operator/Owner account** (must not be used for automated mutation tests); entry 2 has **no existing Cognito user** in the production pool and is only a stale/dangling allowlist entry. Existing entries will be preserved; provisioning exactly one new isolated synthetic QA identity is required. No user, allowlist, config, token or data was changed/created/output.
- **OPEN / OWNER APPROVAL REQUIRED:** authorize (1) creation of exactly one synthetic QA identity (preferred regular self-registration via production UI with a dedicated QA mailbox, or Owner/operator admin creation in the existing pool), (2) exact `issuer|sub` insertion into both allowlists while preserving existing entries, (3) required Vercel production redeploy and RIS Lambda configuration update, and (4) later explicit E01–E09 consent acceptance (not part of this task).
- **BLOCKED:** No allowlist/config change, no production login/session, no E01–E09 grant/withdraw/regrant until separate Owner approval. Remote-MOCEF apply remains blocked; personal Owner account is excluded from QA mutation testing.

## P0 — Existing Allowlist Entries

Read-only internal checks (no IDs/emails/values output):

| Check | Result |
| --- | --- |
| RIS Lambda `CONSENT_PILOT_ALLOWLIST` entry count | **2** structurally valid `<issuer>|<sub>` entries, both same production Cognito issuer |
| Entry 1 | Matches documented operator identity in `JM-RIS-STORAGE-ONE-SHOT-05-E2E-AND-UI-STATUS-REPORT.md`; exists in production Cognito pool, enabled, `CONFIRMED`, email verified; **real operator/Owner account — not suitable/forbidden for automated QA mutation** |
| Entry 2 | Same issuer/pool, but **no Cognito user found** (`list-users` filter `sub` returns 0); not documented in historical reports; **stale/dangling allowlist entry — not a usable QA account** |
| Vercel `RIS_TEST_USER_ALLOWLIST` | Present as hidden secret in production `mays-job-matcher`; exact value not exportable/readable via CLI (`[SENSITIVE]`); membership for a new synthetic identity must be added by Owner/operator preserving existing content |
| Historical reports | Prior success used the existing operator account; Consent-Restore/Final/Live reports repeatedly state no valid authorized synthetic test identity/token/session existed; no dedicated synthetic production QA account was ever created/verified |

**Conclusion:** No suitable existing synthetic QA identity is available. Reuse is not possible without using the forbidden personal Owner account or a nonexistent stale entry. Proceed to a single-identity provisioning plan only; no mutation now.

## P1 — Regular Production-Compatible Provisioning / Registration Path

Read-only production Cognito pool/client facts (identifiers not printed):

- Existing production user pool (same issuer/pool as the operator identity) is configured with:
  - username attribute **email**; auto-verified attribute **email**; email required;
  - `AllowAdminCreateUserOnly=false` → **self-registration is enabled**; MFA currently `OFF`; deletion protection `INACTIVE`;
  - app client: OAuth **authorization code** flow, scopes `openid email profile`, identity provider `COGNITO`, token revocation enabled; allowed callback hosts include production `www.mays-job-matcher.app/auth/callback` (and local/dev callbacks); secure regular production login path exists without new infrastructure.
- **Regular registration route (preferred, no new pool):** Jobsearch production UI routes exist: `/registrieren` (regular email-only Cognito SignUp), `/email-bestaetigen` (ConfirmSignUp code), `/anmelden` (login), OAuth callback `/auth/callback` (`src/lib/oidcConfig.ts`, `src/lib/cognitoAuthApi.ts`, `src/App.tsx:316-319`). A dedicated QA email mailbox controlled by Owner/Operator can self-register through the normal production flow; email verification is required; no agent creates the user or chooses a password in this task.
- **Alternative regular provisioning route (Owner/Operator only):** create exactly one user in the *existing* production user pool via the Owner-controlled AWS/Cognito console/admin flow (standard provisioned user), no new pool/infrastructure; requires Owner approval and secure initial credential handling. No new infrastructure, no new user pool, no source/code change.
- **Isolation requirement:** dedicated QA identity must have a unique synthetic email/sub distinct from the Owner and all real applicant accounts; it must not reuse the operator account or the stale allowlist entry. No real applicant/Owner credentials may be used. No Konto/email/sub values are recorded in this report.

## P2 — Exact Change Plan for Allowlists (NOT EXECUTED)

After the QA identity is provisioned and its exact server-side `<issuer>|<sub>` is captured internally (never in reports/logs):

1. **RIS Lambda `CONSENT_PILOT_ALLOWLIST`** (production `ris-dev-dev-agent`, `eu-central-1`):
   - Current value: 2 entries (documented operator + stale entry; values not output).
   - Change: append exactly one entry `<verified-QA-issuer>|<verified-QA-sub>`; preserve both existing entries byte-for-byte; no wildcard, no format changes; resulting count 3.
   - Mechanism: AWS Lambda environment configuration update (`UpdateFunctionConfiguration` or reviewed Terraform/apply); this is an **infrastructure/config action**, not a new pool/resource or product code deploy. Requires separate Owner approval; no code/API change.
2. **Jobsearch Vercel Production `RIS_TEST_USER_ALLOWLIST`** (`mays-job-matcher`, only project serving the primary `www.mays-job-matcher.app`):
   - Current value hidden/secret; preserve full existing content (must be read/updated by authorized Owner/operator through Vercel secret process, never printed).
   - Change: append exactly one `<verified-QA-issuer>|<verified-QA-sub>` (same identity as RIS); no wildcard; keep both existing identities/entries intact; do not modify `mays-jobsearch` secondary project (RIS flags remain disabled there) and do not alter any other env/flags.
   - **Additional deployment required:** Vercel production env var changes are not injected into already-running deployments; a new controlled production deployment/redeploy of `mays-job-matcher` is required for BFF to see the updated allowlist. This is a production deployment action requiring separate Owner approval; no new infrastructure. Verify the resulting BFF config allows the QA identity and denies non-allowlisted identities via synthetic test only after both allowlist changes and deployments are complete.
3. **Verification after changes (separate approved step only):** confirm both allowlists contain exact identity (internally; no IDs in outputs), confirm primary `www.mays-job-matcher.app` behavior for synthetic login (and non-allowlisted denial), then prepare `OPERATIONAL-READINESS-02` continuation; do not run E01–E09 without separate explicit Owner approval.

## P3 — Secure Regular Login (prepared, not executed)

- **Login path:** normal production UI `https://www.mays-job-matcher.app/registrieren` → email verification at `/email-bestaetigen` (Owner/Operator-controlled QA mailbox receives code) → `/anmelden` → OAuth authorization code + PKCE callback `/auth/callback`; or existing-pool admin-provisioned user completing normal production login flow.
- No new infrastructure, no custom token injection, no auth bypass, no credentials in Git/Reports/Logs/Chat. Passwords/tokens/session data are never written to repository, reports, screenshots or command output; Owner/Operator delivers any needed QA credential/session only through an approved secret channel at execution time. The personal Owner account and its credentials are not used.
- The synthetic QA identity must be the only account added; existing accounts unchanged. No MFA/pool/policy change is proposed (existing pool config observed; changing MFA/pool settings would require separate approval).

## P4 — Continuation of JM-RIS-MOCEF-OPERATIONAL-READINESS-02

Once Owner approves and completes the P2 changes:
1. Capture the verified synthetic QA `<issuer>|<sub>` internally (no output of personal IDs/secrets); confirm membership in both allowlists; confirm primary host BFF/capability for QA identity.
2. Re-enter `JM-RIS-MOCEF-OPERATIONAL-READINESS-02` only for the bounded E01–E09 acceptance with explicit Owner authorization: catalog → v4 grant → reload/proof read-back → proof fields → withdraw → read-back → write gate → regrant → proof read-back; synthetic data only; no employer messages, no real applications, no global migration/other-user records; cleanup per approval.
3. Preserve critical separation: production Jobsearch BFF is still `2.16.0` with the old G4 gate; local Security-01 hardened BFF `26b5fb36` is not deployed. A live PASS against 2.16.0 must not be reported as live PASS of the hardened BFF.
4. Preserve existing users/data: Withdraw→Regrant only (no in-place proof upgrade); old GRANTED users without v4 proof remain write-blocked, reads/export/delete preserved; no global migration/revocation/overwrite; G3 owner-scoped idempotency evidence retained; duplicate-by-job separate open contract; no Remote-MOCEF release.
5. No grant/withdraw/regrant test is executed by this preparation task; no product code/version/API/remote-MOCEF change.

## Final Decision

**STOP FOR OWNER APPROVAL — DEDICATED SYNTHETIC QA IDENTITY NOT YET PROVISIONED — EXACT REGISTRATION PATH AND DUAL-ALLOWLIST/DEPLOYMENT CHANGE PLAN READY — PERSONAL OWNER ACCOUNT PRESERVED — NO MUTATIONS.**

Required Owner decision before any action: authorize either (a) creation of exactly one synthetic QA identity via the regular production `/registrieren` flow with a dedicated QA mailbox, or (b) Owner/operator creation of exactly one user in the existing production pool; then authorize the exact RIS Lambda and Vercel `RIS_TEST_USER_ALLOWLIST` append (preserving existing 2 RIS entries and hidden Vercel value) plus required production redeploy. No IDs/passwords/tokens/session data were output or stored.

## Evidence / Cost

- Read-only sources: Jobsearch worktree `bfe203ec` (HEAD; clean); historical reports under `docs/reports/`; production RIS Lambda allowlist metadata/count and Cognito pool/user checks internally (no values printed); Vercel production env metadata/secret-presence checks without values; local auth UI/config. No new product tests/full suite needed (no product change); existing Security-01/Readiness-01/02 evidence referenced.
- Commander model `opencode-go/deepseek-v4.1-flash`; no paid calls; `ALLOW_EXTRA_BILLING=false`; costs `UNKNOWN`. AI_AUDITLOG and report/audit indexes maintained; signed docs-only local checkpoint.
