# JM-RIS-QA-TEST-IDENTITY-01 — New QA Identity Verified — Dual Allowlist Update Blocked by Hidden Vercel Value

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-RIS-QA-TEST-IDENTITY-01` (resume with Owner update) |
| Status | **QA IDENTITY VERIFIED (PRODUCTION COGNITO) — DUAL ALLOWLIST UPDATE PREPARED — BLOCKED ON SAFE VERCEL HIDDEN ALLOWLIST PRESERVATION — NO MUTATIONS** |
| Expected / Actual Jobsearch HEAD | `06b99c6e70cf5dff4c67b1832b939443ff7b2736` (`%G?=G`) matched; worktree clean |
| Main / Version | `origin/main` `0bd562e791acbb6636cae9d5e194fe325c926dbe` unchanged; `2.16.0` unchanged |
| Mode | Read-only identity verification against existing production Cognito pool; no allowlist/config/Cognito/AWS/Vercel/RIS mutation; no login/grant/withdraw/regrant; no redeploy; no secrets/IDs/tokens/email in report or output |
| Output | Docs-only report; AI_AUDITLOG/index maintenance; signed local documentation checkpoint |

## DID / DONE / OPEN / BLOCKED

- **DID:** Verified the Owner-designated new synthetic QA identity internally in the production Cognito pool by exact e-mail match; confirmed Vercel `RIS_TEST_USER_ALLOWLIST` still sensitive/non-readable; checked current RIS allowlist state (2 entries, QA identity not yet present); prepared exact dual-allowlist update/preservation and redeploy plan; wrote this report and updated indexes.
- **DONE:** **New QA identity verified:** exactly one match; `enabled=true`; `UserStatus=CONFIRMED`; `email_verified=true`; created `2026-12-19T18:14:14.606Z`, modified `2026-12-19T18:14:59.635Z`; not the documented operator account; not in RIS allowlist yet; exact internal `issuer|sub` mapping is unique and valid (values not output). Personal Owner/Operator account unchanged. No user/allowlist/config change made.
- **OPEN / BLOCKED:** Hidden Vercel Production `RIS_TEST_USER_ALLOWLIST` remains `type: sensitive` with no readable value (`hasValueField=false`). Per Owner rule, it must not be overwritten/reconstructed without safely preserving all existing entries. Safe append is not possible through authorized CLI because the existing value cannot be read. RIS `CONSENT_PILOT_ALLOWLIST` was **not** updated alone to avoid an inconsistent dual-allowlist state.
- **NOT EXECUTED:** RIS allowlist append; Vercel allowlist append/update; production redeploy; QA allowlist membership check; login; E01–E09 grant/withdraw/regrant.

## Verified QA identity (no PII/IDs reproduced)

| Check | Result |
| --- | --- |
| Production Cognito pool | Same production issuer/pool as existing RIS allowlist/operator identity; pool total users now 6 (previous verification observed 5) |
| E-mail match for Owner-designated QA address | **exactly 1** |
| Enabled / status / e-mail verification | `enabled=true`, `CONFIRMED`, `email_verified=true` |
| Creation / modification (UTC) | `2026-12-19T18:14:14.606Z` / `2026-12-19T18:14:59.635Z` |
| Distinct from personal Owner/Operator | **yes** (sub differs from documented operator identity) |
| Internal issuer/sub assignment | **unique/assigned internally**; composite `<issuer>|<sub>` structurally valid; values deliberately not printed/stored in repo/report |
| Current RIS `CONSENT_PILOT_ALLOWLIST` | 2 existing entries (documented operator + stale/dangling entry); QA identity **not yet present** |
| Personal Owner account | unchanged; not used for QA/token/login |

## Dual Allowlist Update Plan (prepared; NOT executed)

### 1. RIS `CONSENT_PILOT_ALLOWLIST` (`ris-dev-dev-agent`, production)

- Current: **2 entries** (operator + stale/dangling entry without Cognito user); both must be preserved verbatim.
- Target: append exactly the verified QA `<issuer>|<sub>`; **3 entries total**; no wildcard, no other env/config/code changes.
- Required mechanism: AWS Lambda environment configuration update via established IaC/operations contract (or reviewed Lambda config update); infrastructure/config action only, no new pool, no code deploy, no product version change. **Only after** Vercel side can be safely updated under the same approval; no one-sided change made.

### 2. Vercel Production `RIS_TEST_USER_ALLOWLIST` (`mays-job-matcher` only)

- Current: `type: sensitive`, `hasValueField=false`; existing hidden value cannot be read via `vercel env ls/pull/run` (`25 Secret values cannot be pulled`).
- **Blocker:** authorized CLI cannot read the complete existing value and has no append operation; constructing/overwriting would risk dropping existing allowlist entries → explicitly forbidden. Secondary `mays-jobsearch.vercel.app` project has no RIS env and stays untouched.
- **Required safe path (Owner/Operator):** retrieve the full existing hidden `RIS_TEST_USER_ALLOWLIST` via an authorized Vercel Console/approved secret-management procedure that preserves all existing entries, append exactly the same verified QA `<issuer>|<sub>`, and update only the production environment for `mays-job-matcher`. If that cannot be done safely without reconstructing/overwriting unknown values, remain stopped.
- **Deployment requirement:** a controlled production redeploy of the existing approved `2.16.0` `mays-job-matcher` deployment is required for the changed Vercel env to take effect. No 2.16.1/local candidate deployment, no version change; no other config/flags.

### 3. Post-update verification (separate approved step)

- Verify QA identity membership in both allowlists internally (no values output), confirm primary host `www.mays-job-matcher.app` and existing user paths unchanged, then prepare continuation of `JM-RIS-MOCEF-OPERATIONAL-READINESS-02` (E01–E09 only after separate explicit Owner approval; production BFF remains 2.16.0 old gate; local Security-01 hardened `26b5fb36` remains separate).

## Evidence / Status Summary

- QA identity verification: **PASS** (`CONFIRMED`, verified e-mail, distinct from operator, exact unique internal issuer/sub).
- RIS allowlist preservation/append: **READY TO PLAN / NOT EXECUTED** (existing 2 entries safely readable via authorized AWS metadata; QA composite ready internally).
- Vercel hidden allowlist preservation/append: **BLOCKED / ACCESS_BLOCKED** (`sensitive`, no value readable; no safe append via authorized CLI).
- Production redeploy: **NOT EXECUTED**; login/consent tests: **NOT EXECUTED**; product/version/API changes: **NONE**.
- No new full test suite (no product change); existing evidence retained. `audit:check`/report-index/release-verify gates updated in final handoff; signed docs-only checkpoint prepared.
- Commander `opencode-go/deepseek-v4.1-flash`; `ALLOW_EXTRA_BILLING=false`; no paid calls; costs `UNKNOWN`.

**FINAL STATUS: NEW SYNTHETIC QA IDENTITY VERIFIED IN PRODUCTION COGNITO — DUAL ALLOWLIST UPDATE READY ONLY AFTER SAFE VERCEL SECRET PRESERVATION — PERSONAL OWNER ACCOUNT PRESERVED — NO MUTATIONS — STOP FOR OWNER/OPERATOR ACTION.**
