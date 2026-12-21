# JM-RIS-MOCEF-OPERATIONAL-READINESS-02 — Controlled Synthetic Consent v4 Live Acceptance — P0 STOP

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-RIS-MOCEF-OPERATIONAL-READINESS-02` |
| Title | Controlled Synthetic Consent v4 Live Acceptance |
| Status | **STOP FOR OWNER APPROVAL — P0 SYNTHETIC TEST ACCOUNT/TOKEN ACCESS_BLOCKED — P1/P2/P3 LIVE GATES NOT EXECUTED — NO MUTATIONS** |
| Branch / Worktree | `feature/jm-mocef-real-world-roundtrip-01` · `/home/dci-student/projects/mays-opencode-agents/worktrees/mays-jobsearch/jm-mocef-real-world-roundtrip-01` |
| Expected / Actual Jobsearch HEAD | `889340866ed5337ef141833310edaf9fe33eca44` (`%G?=G`, OPERATIONAL-READINESS-01 docs checkpoint) |
| Jobsearch Main / Version | `origin/main` `0bd562e791acbb6636cae9d5e194fe325c926dbe` unchanged; version `2.16.0` unchanged; `2.16.1_PROPOSED` not applied |
| Mode | Read-only P0 safety preflight; `EXECUTION_PROFILE=STANDARD`; no product/flag/RIS/AWS/Cognito mutation; no Grant/Withdraw/Regrant; no push/merge/deploy |
| Evidence sources | git state; AWS Lambda metadata/env gates (no secret values); public unauth BFF GET status probes; local credential-file names/key names (no values); prior OPERATIONAL-READINESS-01 evidence |
| Output | Docs-only STOP report; AI_AUDITLOG/index maintenance; signed local docs checkpoint |

## DID / DONE / OPEN / BLOCKED

- **DID:** Checkpoint/main/version verified; RIS production artifact and gates rechecked read-only; primary/secondary host BFF status probes repeated; local credential/session/token availability checked without printing values; synthetic-account and allowlist-membership evidence evaluated; P0 safety gate applied; STOP report/auditlog/index prepared.
- **DONE:** P0 deployment-artifact recheck and primary/secondary host behavior recheck **PASS**; no real Owner account used; no live mutation performed; existing work and checkpoints preserved.
- **OPEN / ACCESS_BLOCKED:** No explicitly authorized **synthetic test account** with usable production Cognito access token/session was found in the environment or local auth artifacts; no candidate synthetic identity is available to verify membership in `RIS_TEST_USER_ALLOWLIST` / RIS Lambda `CONSENT_PILOT_ALLOWLIST` (values hidden/inaccessible without exposing IDs/secrets); exact production `RIS_CONSENT_NOTICE_VERSION` secret value remains unexportable via CLI; authenticated `GET /api/ris/consents` cannot be performed without the synthetic token. **Owner must provide/provision a named synthetic test identity + obtain a production access token/session for it and confirm its allowlist membership (without committing credentials/IDs), and explicitly authorize the bounded E01–E09 mutation sequence before P1/P2/P3 can run.**
- **BLOCKED:** P1 authenticated notice/catalog verification; P2 E01–E09 live acceptance (no consent grant/reload/withdraw/regrant executed); P3 live observed proof-structure compatibility against Security checkpoint `26b5fb36`; P4 live re-consent/live data confirmation; release reassessment based on live PASS. No remote MOCEF enablement.

## P0 — Safety Preflight (executed read-only)

### Deployment artifact / RIS codeSha recheck

| Item | Observed (unchanged from OPERATIONAL-READINESS-01) |
| --- | --- |
| Lambda | `ris-dev-dev-agent` (`eu-central-1`), Version `$LATEST` |
| LastModified | `2026-11-17T18:16:03.000+0000` |
| CodeSha256 | `UCdPXzMRdBFnnPQyIj6C53YMfqg5qAm8PW8Gy3sk/Cs=` |
| Runtime | `python3.14` |
| Env gates | `APPLICATION_CONSENT_ENFORCED=true`, `CONSENT_NOTICE_STATE_ENFORCED=true`, `CV_STORAGE_CONSENT_ENFORCED=true`, `SEARCH_PROFILE_STORAGE_CONSENT_ENFORCED=true` |
| Allowlist gate | `CONSENT_PILOT_ALLOWLIST=PRESENT_NONEMPTY=true` (content not printed) |

### Primary / secondary host behavior

- **Primary `https://www.mays-job-matcher.app`:** unauth GET `/api/ris/consents?purpose=application-storage` → **401 `unauthenticated`**; `/api/ris/applications` → **401 `unauthenticated`** (BFF/consent enabled and config present; auth required).
- **Secondary `https://mays-jobsearch.vercel.app`:** same GETs → **503 `consent_disabled` / `ris_disabled`** (RIS configuration absent/unchanged; no changes made).
- No production flags, deployment artifacts or config were changed.

### Synthetic test account / allowlist / auth availability

- **No synthetic test account token/session found:** local environment variable names contain no RIS/Cognito/Jobsearch user access token; local files contain only `.env.example` and one `.env.local` with key `VERCEL_OIDC_TOKEN` (platform token, not a Jobsearch user token); no browser storage-state/cookie/synthetic-test-token artifacts found in the worktree/project/temp scope. No credentials or IDs were read/printed.
- **Allowlist membership not verifiable without a synthetic identity:** `RIS_TEST_USER_ALLOWLIST` in Vercel production is a Hidden Secret; RIS Lambda `CONSENT_PILOT_ALLOWLIST` is present/non-empty but its content is intentionally sensitive and not printed. There is no named synthetic candidate identity to check membership against; real Owner applicant account must not be used for automated mutation tests.
- **Explicit owner authorization:** the task text authorizes the bounded synthetic live sequence conditionally, but the P0 prerequisite—an explicitly authorized, identifiable synthetic test account with available token/session and verified allowlist membership—is missing. Per P0 rule: **STOP FOR OWNER APPROVAL.**
- **Impact pre-check:** no Withdraw/Regrant executed; no consent records, applications, grants, withdrawals or user data changed. On future authorized run, Withdraw/Regrant would affect only the designated synthetic identity's consent and must leave all other identities/applications untouched; existing GRANTED old-proof users remain write-blocked until re-consent.

## P1 — Read-only Configuration (NOT EXECUTED — blocked by missing synthetic auth)

- No authenticated `GET /api/ris/consents` was possible without the synthetic token; no secret values were extracted/printed.
- Prior OPERATIONAL-READINESS-01 evidence remains valid but is not a substitute for this task's authenticated GET: RIS deployed code contains `application-storage` notice `1.0` `APPROVED`, canonical v4 text version/SHA; Jobsearch production Vercel has `RIS_CONSENT_TEXT_VERSION` = v4, `RIS_CONSENT_TEXT_SHA256` = canonical v4, `RIS_CONSENT_TEXT_STATE=APPROVED`, `VITE_RIS_*` flags true; `RIS_CONSENT_NOTICE_VERSION` is present as Hidden Secret but exact value is `ACCESS_BLOCKED` (expected `1.0`, only value supported by deployed RIS registry).
- **P1 status: BLOCKED / ACCESS_BLOCKED** (requires synthetic authenticated GET or owner/operator confirmation of exact notice version; do not extract secrets).

## P2 — Controlled Synthetic Live Acceptance (NOT RUN)

No live consent operations were executed; no production mutation occurred. Acceptance gates:

| Gate | Requirement | Status |
| --- | --- | --- |
| E01 | Consent catalog/notice/v4 reference via authenticated GET | **BLOCKED — no synthetic token** |
| E02 | Synthetic v4 grant | **BLOCKED — not executed** |
| E03 | Reload + proof read-back | **BLOCKED — not executed** |
| E04 | All required proof fields verified | **BLOCKED — not executed** |
| E05 | Controlled withdrawal | **BLOCKED — not executed** |
| E06 | Withdrawal read-back | **BLOCKED — not executed** |
| E07 | Expected write-gate behavior | **BLOCKED — not executed** (note: current production BFF is 2.16.0 old gate; local Security-01 G4 gate is not deployed) |
| E08 | Re-grant | **BLOCKED — not executed** |
| E09 | Re-grant proof read-back | **BLOCKED — not executed** |

No employer messages, real applications, global consent migration, or third-party record changes occurred.

## P3 — Candidate Compatibility (not live-observed)

- No live proof structure was observed, so no live compatibility PASS is claimed.
- Important distinction preserved: **production Jobsearch BFF is still 2.16.0**; local Security-01 G4 server hardening (`26b5fb36`) is not deployed by this read-only task. A future live PASS against 2.16.0 old BFF must not be reported as a live PASS of the new hardened BFF; it can only validate the deployed RIS v4 contract/proof fields and the old BFF path. The new BFF G4 gate remains locally unit/API verified (Security-01 evidence: API 127/127, RIS/XRepo 169/169, focused 251/251, full 348/4151, build PASS, browser 23/23, Independent Review PASS-WITH-NOTES).
- Deployed RIS code evidence from OPERATIONAL-READINESS-01 (bundle matching `e95fe48` for consent/application modules) remains the only contract-level proof until an authorized synthetic live run is permitted.

## P4 — Existing Users, Re-Consent, G3 & Duplicate Contract

- **Re-consent flow for existing users:** deployed RIS supports Withdraw → Regrant (existing GRANTED with different proof/notice raises `RECONSENT_REQUIRED`/`CONSENT_ALREADY_GRANTED`; withdrawal is always available; regrant writes new proof/`REGRANTED` event); Jobsearch UI supports withdraw→regrant and explicitly disables grant while GRANTED; no in-place proof upgrade. Existing users without v4 proof remain write-blocked (`403 storage_consent_required`) but retain GET/export/delete. **No global migration/revocation/overwrite performed; no data deletion.**
- **User guidance:** UI should continue showing server proof status and clear notice/text/Art.-9 gates; support path is an explicit user-initiated withdrawal followed by a new v4 grant with Art.-9 checkbox; no automated migration and no blanket permission changes.
- **G3 owner-idempotency preserved:** deployed RIS code evidence (OPERATIONAL-READINESS-01) confirms owner-scoped idempotency key (`tenant|user|partner|issuer`), isolated users, atomic application+idempotency record, same-key replay returns original, same-key payload mismatch 409 `IDEMPOTENCY_PAYLOAD_CONFLICT`, deletion removes idempotency record owner-conditionally. No changes made in this task.
- **Duplicate-by-job:** remains a separate open fachlicher contract point (deployed RIS has no server-side `(owner, jobId)` uniqueness for distinct idempotency keys; client `findByJob` is best effort). No new create/batch/remote-MOCEF enablement; documented for separate Owner decision.

## P5 — Release Decision / Gate Matrix

| Gate / area | Status | Reason / next evidence |
|---|---|---|
| P0 RIS artifact/CodeSha recheck | **PASS** | Unchanged artifact metadata verified read-only |
| P0 primary/secondary host preservation | **PASS** | Primary 401 enabled; secondary 503 disabled unchanged |
| P0 authorized synthetic account + token/session | **BLOCKED / ACCESS_BLOCKED** | No synthetic user token/session found; Owner account forbidden; Owner must provision/authorize |
| P0 allowlist membership proof | **BLOCKED / ACCESS_BLOCKED** | Secrets hidden; no named synthetic candidate; membership cannot be asserted without exposing IDs |
| P1 exact notice 1.0 / catalog / v4 reference | **BLOCKED** | Requires authenticated GET or owner/operator secret confirmation; prior read-only code evidence PASS but not this live check |
| P2 E01–E09 live acceptance | **BLOCKED / NOT_RUN** | Missing synthetic credentials + mutation not authorized without synthetic identity |
| P3 live proof compatibility vs `26b5fb36` | **BLOCKED / NOT_OBSERVED** | No live run; production BFF still 2.16.0; local hardened BFF distinct |
| P4 re-consent/data preservation plan | **PASS (documented)** | Withdraw→regrant path defined; no data changed; G3 owner-scoping preserved; duplicate-by-job open |
| Release reassessment for 2.16.1 | **BLOCKED** | Do not claim consent v4 live contract verified until synthetic account/token + authenticated E01–E09 succeed; remote MOCEF remains blocked |

**Final Decision:** **STOP FOR OWNER APPROVAL.** Concrete needed access/decision: (1) provide/provision an explicitly designated synthetic test identity and obtain a production Cognito access token/session for it (without committing credentials/IDs), (2) confirm its membership in the production `RIS_TEST_USER_ALLOWLIST`/`CONSENT_PILOT_ALLOWLIST` (operator/owner confirmation without printing IDs), (3) explicitly authorize the bounded synthetic E01–E09 live sequence for that identity, and (4) confirm exact `RIS_CONSENT_NOTICE_VERSION=1.0` via operator/authenticated GET. No production changes, no real user data, no push/deploy; report and docs-only checkpoint only.

## Evidence / Cost / Model

- No new full product suite (ECO/STANDARD, no product change); Security-01 and OPERATIONAL-READINESS-01 evidence referenced. Only read-only AWS metadata/env gates, public unauth HTTP status probes, git/worktree checks, and local credential-file names/key names (no values).
- Model: Commander `opencode-go/deepseek-v4.1-flash`; costs `UNKNOWN`; `ALLOW_EXTRA_BILLING=false`; no paid calls; no subagents.
- Signed local docs-only checkpoint prepared; exact SHA/signature in final handoff.
