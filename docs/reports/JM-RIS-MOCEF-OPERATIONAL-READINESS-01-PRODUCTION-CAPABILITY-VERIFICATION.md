# JM-RIS-MOCEF-OPERATIONAL-READINESS-01 — Production Capability Verification — Consent v4 & Owner-scoped Idempotency

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-RIS-MOCEF-OPERATIONAL-READINESS-01` |
| Title | Production Capability Verification — Consent v4 & Owner-scoped Idempotency |
| Phase / Policy | Read-only operational verification (`EXECUTION_PROFILE=ECO`); no product/RIS/flag/consent mutation; no push/merge/deploy |
| Jobsearch checkpoint | `6b56b358a12f27fa68ea0865caa1b358d26b0dc9` (parent), `26b5fb3683f97aafb1545e5c74589c841611615e` (Security-01 checkpoint) |
| Jobsearch main / version | `origin/main` `0bd562e791acbb6636cae9d5e194fe325c926dbe` unchanged; version `2.16.0` unchanged |
| RIS production target | `ris-dev-dev-agent` in `eu-central-1` (read-only metadata/code inspection); production host `www.mays-job-matcher.app` BFF probes; no AWS/RIS mutations |
| Output | Read-only production capability evidence + decision matrix; AI_AUDITLOG/index update; local docs-only signed checkpoint; no product change |

## DID / DONE / OPEN / BLOCKED

- **DID:** Verified Jobsearch checkpoint/main; inspected authorized Vercel production env metadata/readable config (without printing secrets), read-only AWS Lambda metadata/config/tags and downloaded/inspected the deployed Lambda bundle in `/tmp`; issued read-only unauth GET probes to production BFF status codes; checked GitHub RIS Main/PR #15 and open DSGVO candidates; inspected deployed v4 consent/proof code, re-consent logic, and owner-scoped idempotency implementation; wrote readiness matrix and release decision.
- **DONE:** Actual production RIS bundle **does support v4 proof fields, notice 1.0 approved, withdraw→regrant/re-consent semantics, and owner-scoped idempotency keys**; production Jobsearch primary host has BFF/consent/application flags enabled and canonical v4 text mapping configured; production RIS gates are enforced. Concrete remaining gaps are limited to values hidden by secret stores and non-mutating E2E/legacy-record evidence, plus the server-side duplicate-by-job guarantee being absent.
- **OPEN / ACCESS_BLOCKED:** Exact secret values in Vercel (`RIS_CONSENT_NOTICE_VERSION`, `RIS_APPLICATION_STORAGE_ENABLED`, `RIS_CONSENT_SERVICE_ENABLED` values, `RIS_TEST_USER_ALLOWLIST` membership, partner/credential values) are not exportable via `vercel env pull` (`[SENSITIVE]`); exact `RIS_CONSENT_NOTICE_VERSION` value therefore needs owner/operator confirmation or an authorized synthetic authenticated GET. No authenticated synthetic grant/reload/withdraw/regrant was executed (non-goals prohibit consent operations); existing production GRANTED records/proof composition were not scanned (no IDs/PII, no data mutation). Deployed `handler.py` content differs from GitHub `e95fe48`/`b1f8ddf` paths, so full-bundle commit provenance is partly `UNKNOWN` even though key consent/application modules match `e95fe48`.
- **BLOCKED:** No mutation or production config change performed; remote MOCEF apply remains blocked; joint PATCH not released here. Next action requires Owner/operator authorization for a bounded synthetic authenticated consent E2E / secret-value confirmation and a decision on duplicate-by-job contract.

## A — Production Inventory (observed)

### RIS production artifact (read-only AWS metadata)

| Item | Observed value |
| --- | --- |
| Lambda function | `ris-dev-dev-agent` (region `eu-central-1`), Version `$LATEST`, no alias listed |
| Last modified | `2026-11-17T18:16:03.000+0000` |
| Runtime | `python3.14` |
| CodeSha256 | `UCdPXzMRdBFnnPQyIj6C53YMfqg5qAm8PW8Gy3sk/Cs=` |
| Deployed tags | keys `Environment`, `Maker`, `Project` only (no commit/version tag) |
| Deployed env gates | `APPLICATION_CONSENT_ENFORCED=true`; `CONSENT_NOTICE_STATE_ENFORCED=true`; `CV_STORAGE_CONSENT_ENFORCED=true`; `SEARCH_PROFILE_STORAGE_CONSENT_ENFORCED=true`; `CONSENT_PILOT_ALLOWLIST` present and non-empty (value hidden); required table/config env keys present (values not printed) |
| Bundle provenance | Deployed `jobsearch/consent_contract.py`, `consent_repository.py`, `application_repository.py` SHA-256 hashes match RIS commit `e95fe48573cb61151a84f448e9e6376f4a7833d6` (PR #15 merge); deployed root `handler.py` differs from GitHub `lambda/handler.py` at `e95fe48`/current `b1f8ddf` → exact full-bundle commit is **UNKNOWN**; deployed consent route does pass v4 proof fields (`handler.py:725-737`) |
| RIS remote main | GitHub `b1f8ddf57a3aff4a61c48ace7733beb3a236fbb9` (2026-12-15); newer than deployed artifact; not evidence of production deployment |
| Open DSGVO candidates | PR #25 `integration/ris-dsgvo-main-consolidation-01` (open, updated 2026-12-19) and PR #19 draft — **not merged/deployed, not production evidence** |

### Jobsearch production env / BFF behavior (values safe/redacted)

Primary host `www.mays-job-matcher.app` (Vercel project `mays-job-matcher`):

| Variable / behavior | Observed | Status |
|---|---|---|
| `VITE_RIS_APPLICATION_STORAGE_ENABLED` | `true` | PASS |
| `VITE_RIS_CONSENT_UI_ENABLED` | `true` | PASS |
| `RIS_CONSENT_TEXT_VERSION` | matches canonical `application-storage-consent-2026-11-07-v4` | PASS |
| `RIS_CONSENT_TEXT_SHA256` | matches canonical v4 SHA-256 (`8722aed…43c7`, 64 hex) | PASS |
| `RIS_CONSENT_TEXT_STATE` | `APPROVED` | PASS |
| `RIS_CONSENT_NOTICE_VERSION` | variable present, marked Hidden Secret; value `[SENSITIVE]` not exportable | **ACCESS_BLOCKED / exact value UNKNOWN**; RIS code supports only Application notice `1.0` |
| `RIS_APPLICATION_STORAGE_ENABLED`, `RIS_CONSENT_SERVICE_ENABLED` | present as Hidden Secret; values not exportable; public BFF GET probes return **401 `unauthenticated`** (not 503 disabled/missing config) → both are behaviorally enabled/configured on primary host | **PASS behaviorally**, exact secret values not printed |
| `RIS_TEST_USER_ALLOWLIST`, `RIS_PARTNER_CREDENTIAL`, `RIS_API_BASE_URL`, `RIS_COGNITO_ISSUER`, `RIS_COGNITO_CLIENT_ID` | present (sensitive values hidden); allowlist membership not inspected | **PRESENCE PASS / content ACCESS_BLOCKED** |
| `www.mays-job-matcher.app/api/ris/consents?purpose=application-storage` unauth GET | HTTP **401 `unauthenticated`** | PASS: consent BFF enabled + config present; auth gate works |
| `www.mays-job-matcher.app/api/ris/applications` unauth GET | HTTP **401 `unauthenticated`** | PASS: application BFF enabled + config present; auth gate works |
| Secondary host `mays-jobsearch.vercel.app` same probes | HTTP **503 `consent_disabled`**, **503 `ris_disabled`**; project has no RIS env vars | RIS disabled on secondary host (operational topology note; canonical host is `www.mays-job-matcher.app`) |

No secrets, personal IDs, tokens or allowlist entries were printed or stored in the repository.

## B — Consent v4 Compatibility against Security Checkpoint `26b5fb36`

Deployed Lambda bundle inspection (read-only) proves the production contract fields expected by `01D-SECURITY-01` are present and compatible:

- **Notice registry:** `jobsearch/consent_contract.py` defines `application-storage` notice `1.0` with state `APPROVED`, label "operator-approved limited beta pilot", legal ref `JM-APPLICATION-STORAGE-V4-PILOT-2026-11-08` (`:102-110`). `catalog_payload` emits `noticeApproved` and `acceptedForNewGrant` (`:447-466`); deployed env `CONSENT_NOTICE_STATE_ENFORCED=true`, so approved/active notice states are enforced.
- **Text identity:** deployed `EXTERNAL_NOTICE_REFS["application-storage"]` maps canonical v4 version `application-storage-consent-2026-11-07-v4` to `noticeState=APPROVED`, `noticeVersion=1.0`, SHA-256 `8722aed9fa78e5ee49c2b5e5a031bfd53a7109bf625dfb0e0c99743fd82443c7` (`:159-166`); historical v1/v2/v3 are DRAFT/superseded. `validate_external_text`/`validate_consent_proof` reject unknown versions/hash mismatches and require v4 + Art.-9 proof for `specialCategoriesConsent=true` (`:362-448`).
- **Consent item/proof fields:** deployed `ConsentRepository.get/status_payload` returns `status`, `noticeVersion`, `specialCategoriesConsent`, `specialCategories`, `externalTextVersion`, `externalTextSha256` (`consent_repository.py:80-98`; `consent_contract.py:480-505`); handler `GET /v1/partner/me/consents` returns `items`, `catalog`, `externalRefs` (`handler.py:716-724`). `POST /consents` accepts/passes all proof fields (`:725-734`). Deployed code matches `e95fe48` for consent/application modules.
- **Re-consent / withdrawal:** deployed `consent_repository.grant` rejects an existing `GRANTED` consent with different proof (`RECONSENT_REQUIRED`) or different notice version (`CONSENT_ALREADY_GRANTED`) and requires withdrawal first; withdrawal works regardless of notice state (`:155-203,260-326`); after WITHDRAWN, grant records new proof and event `REGRANTED` (`:204-253,329-357`). Jobsearch `StorageConsentLive.tsx:219-260,383-421` enforces the corresponding **withdraw → re-grant** UI flow (grant disabled while `GRANTED`; explicit Art.-9 checkbox; server text/notice gates). **No in-place upgrade of old proof; withdraw/regrant path exists and is contract-compatible.**
- **Live mutation E2E:** NOT executed in this task (non-goals prohibit Grant/Withdraw/Regrant); code + deployed bundle + env evidence is PASS; live authenticated synthetic verification remains the concrete next action. Historical Live-E2E-02 defect was fixed in PR #15 / deployed artifact (consent modules match `e95fe48`); no claim of live runtime proof from old reports alone.
- **Existing GRANTED users:** any production GRANTED record without v4 proof/matching notice is write-blocked by the Security-01 server gate (`403 storage_consent_required`) and must withdraw/re-grant with v4; reads/export/delete remain available. No record scan was performed (no personal IDs/data), so exact population/state is **UNKNOWN**; no global migration/revocation.

## C — G3 Idempotency Contract (deployed code verified)

Observed in deployed `jobsearch/application_repository.py` (bundle matching `e95fe48`):

- **Owner binding:** `_scope(ctx) = tenant_id|user_id|partner_application_id|issuer` (`:117-119`); idempotency storage key `IDEMP#sha256(_scope(ctx) + "|" + client_key)` (`:156-157,261-269`). Client key alone is never the storage key; same key for two users maps to different records and cannot return another user's application. **PASS — server-side owner-scoped and isolated.**
- **Replay/duplicate guarantees:** create atomically writes application META and `IDEMP#hash` in one `TransactWriteItems` with conditional `attribute_not_exists(applicationId)` (`:259-271`); same key + same validated request hash returns original application on retry (`:280-285`); same key + different payload raises `IDEMPOTENCY_PAYLOAD_CONFLICT` (`:284`); delete removes the idempotency record with owner condition (`:596-608`); no TTL observed for application idempotency records. **PASS for same-key replay/payload-conflict isolation.**
- **Duplicate-by-job:** deployed create does **not** enforce server-side `(owner, jobId)` uniqueness or reject a second create with a different idempotency key for the same jobId; no duplicate-job check found in `application_repository.py`/`application_contract.py`; Jobsearch client `findByJob` is best-effort only. **OPEN / FAIL for distinct-key duplicate-by-job guarantee.** This is not a cross-owner idempotency leak; it is a separate duplicate guarantee gap for Owner decision.

## D — Cross-Repository DSGVO Coordination Classification

| Capability | Classification |
|---|---|
| Consent v4 proof validation/persistence/return | **1 — Implemented and deployed** (deployed Lambda bundle; consent modules match RIS `e95fe48`; env gates enabled) |
| Notice 1.0 approved + v4 text mapping/SHA + Art.-9 categories | **1 — Implemented and deployed** (deployed `consent_contract.py` + Lambda env `CONSENT_NOTICE_STATE_ENFORCED=true` / `APPLICATION_CONSENT_ENFORCED=true`; Jobsearch env text version/SHA/state match v4) |
| Withdraw + re-consent/regrant path | **1 — Implemented and deployed** (deployed `consent_repository.py`; Jobsearch UI withdraw→regrant; live E2E not run) |
| Server-side owner-scoped idempotency key/replay isolation | **1 — Implemented and deployed** (deployed `application_repository.py`; hashes match `e95fe48`) |
| Server-side duplicate-by-job uniqueness (different keys) | **4 — Not implemented** (no server constraint; client best-effort only) |
| DSGVO Main consolidation PR #25 / draft PR #19 | **3 — In existing RIS candidate** (open/draft; not merged/deployed; not production evidence) |
| Exact hidden Vercel secret values (`RIS_CONSENT_NOTICE_VERSION`, allowlist membership) / authenticated live consent E2E / existing GRANTED proof composition | **5 — Without operational evidence not verifiable / ACCESS_BLOCKED** (secret values not exportable; no authorized synthetic token; no data scan/mutation allowed) |

No parallel RIS implementation was started.

## E — Decision Matrix

| Capability | Production Evidence | Status | Required Action | Responsible Repository |
|---|---|---|---|---|
| RIS production artifact version | `ris-dev-dev-agent`, `$LATEST`, LastModified `2026-11-17T18:16:03Z`, CodeSha256 observed; consent/application modules match `e95fe48`; handler exact commit `UNKNOWN` | **PASS (capability)** / partial provenance | Record exact full-bundle commit if required; keep current artifact until next release gate | RIS / operations |
| Integrated provider contract | Deployed partner `/v1/partner/me/consents` + `/applications` handlers present; Jobsearch BFF public probes 401 on primary host | **PASS** | None for contract shape; continue auth/allowlist gates | RIS + Jobsearch |
| Consent v4 proof support | Deployed code validates/persists/returns v4 fields, notice 1.0 APPROVED, Art.-9 categories; env enforcement true | **PASS (deployed)** / live E2E not run | Run authorized synthetic authenticated grant/reload/withdraw/regrant after Owner go | RIS + Jobsearch |
| Production notice/text configuration | RIS notice 1.0 APPROVED/enforced; Jobsearch `RIS_CONSENT_TEXT_VERSION/SHA256/STATE` match v4; `RIS_CONSENT_NOTICE_VERSION` present but secret value unreadable; RIS only supports 1.0 | **PARTIAL PASS / ACCESS_BLOCKED exact BFF notice value** | Owner/operator confirm Vercel `RIS_CONSENT_NOTICE_VERSION=1.0` (or authenticated `GET /api/ris/consents` shows `noticeReason` null/`grantAllowed` true) | Jobsearch operations + RIS |
| Required flags/allowlist gates | Primary `www` BFF probes 401 not 503; VITE flags true; RIS Lambda four gates true; allowlist non-empty; secondary host RIS disabled | **PASS (primary)** / secret allowlist content ACCESS_BLOCKED | Confirm expected host topology (`www` vs `mays-jobsearch.vercel.app`); verify allowlist membership without exposing IDs | Jobsearch operations |
| Re-consent capability | Deployed code: withdraw→regrant, `RECONSENT_REQUIRED`/`CONSENT_ALREADY_GRANTED` if not withdrawn; UI supports withdraw/regrant; no in-place upgrade | **PASS (deployed contract/UI)** / live grant not run | Authorized synthetic live withdraw/regrant proof + operator plan for existing users | RIS + Jobsearch |
| Existing GRANTED compatibility | New BFF requires v4 proof; old proof blocked for writes; reads/export/delete preserved; no migration/revocation; production record composition not scanned | **BLOCKED for write continuity until re-consent** / population `UNKNOWN` | Operator plan for re-consent; aggregate (non-PII) inventory if needed | Jobsearch + RIS operations |
| G3 owner-scoped idempotency | Deployed `_scope` includes tenant/user/partner/issuer; hash scoped; atomic create+IDEMP; same-key replay returns original; mismatch 409 | **PASS (owner isolation/replay)** | None for owner isolation; retain tests/contract monitoring | RIS |
| G3 duplicate-by-job | No server-side `(owner, jobId)` uniqueness; different key can create duplicate; client findByJob best effort | **FAIL / OPEN** | Decide/implement server-side duplicate-by-job contract or explicitly scope/accept residual in Owner decision | RIS + Jobsearch BFF |
| DSGVO consolidation | PR #25 open/draft not deployed; remote main newer than deployed artifact | **CANDIDATE / NOT PRODUCTION** | Track separately; do not treat as deployed capability | RIS |
| Remote MOCEF apply | Jobsearch Security-01 keep blocked (no enablement); no batch API | **BLOCKED by contract** | Do not enable; separate future mission | Jobsearch + RIS |

### Release / Next-Action Recommendation

- **Option A (joint 2.16.1 PATCH):** not yet fully approved; **conditional release requires** (1) Owner/operator confirmation of the hidden Vercel `RIS_CONSENT_NOTICE_VERSION` value (expected `1.0`) and allowlist/flag confirmation; (2) authorized synthetic authenticated E2E (grant → reload/proof → withdraw → regrant) with current deployed bundle; (3) Owner decision on the open duplicate-by-job guarantee/G3 residual; (4) operator re-consent plan for legacy GRANTED records. All other major readiness checks are now **PASS with deployed evidence**.
- **Option B follow-up:** narrow, targeted operational action only (secret-value confirmation + synthetic authenticated consent E2E + Owner decision); no parallel RIS implementation.
- **Option C (split releases):** not needed now; preserve all existing commits/work; no branch reset/deletion.
- **Remote-MOCEF apply remains blocked**; no production flags, grants, withdrawals, data or code changed in this task.

## Test / Verification / Cost

- No new full product suite or product implementation (ECO/read-only; non-goal). Existing Security-01 evidence remains: API 127/127, RIS contract 169/169, frontend focus 251/251, full suite 348/4151 PASS, build PASS, browser 23/23, Independent Security Review PASS-WITH-NOTES.
- This task evidence: read-only AWS Lambda metadata/env gates/tags and downloaded deployed bundle inspected in `/tmp/opencode/jm-ris-operational-01/lambda-bundle`; read-only Vercel env presence/safe-value extraction; unauth GET probes to production BFF (status/codes only); GitHub read-only API for RIS PR #15/main/open candidates; no production mutation/no grant-withdraw no secret/ID outputs.
- Model: Commander `opencode-go/deepseek-v4.1-flash`; no subagents used in this ECO verification; costs `UNKNOWN`; `ALLOW_EXTRA_BILLING=false`; no paid calls.

**FINAL STATUS: ACTUAL PRODUCTION CAPABILITIES VERIFIED (RIS v4 proof/re-consent/owner-scoped idempotency + primary production flags) — CONCRETE ACCESS BLOCKERS IDENTIFIED (hidden secret notice value/allowlist, live synthetic consent E2E, legacy record inventory, duplicate-by-job contract) — CROSS-REPO DSGVO CANDIDATES SEPARATED — READY FOR TARGETED NEXT ACTION — STOP.**
