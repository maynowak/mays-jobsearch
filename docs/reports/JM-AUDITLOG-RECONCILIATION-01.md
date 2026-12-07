# JM-AUDITLOG-RECONCILIATION-01 — Auditlog, Release and Backlog Reconciliation

- **Status:** COMPLETE for the documentation audit on isolated branch `docs/jm-auditlog-reconciliation-01`.
- **Base/main:** `a3e96097dd41bd35ba65f4091f9b7d7bf84826be`.
- **Scope:** documentation only. No product-code change, no main merge, no tag, no deployment.
- **Sources:** full `docs/AI_AUDITLOG.md` (9,213 lines), `docs/CHANGELOG.md`, `docs/release-management/RELEASES.json`, all release reports, Git tags, GitHub Releases, and current production/deployment evidence.
- **Historical preservation:** original entries remain in place. Later states are recorded as append-only reconciliation notes; no old evidence was deleted or rewritten into a success.

## 1. Executive summary

- 2.5.1, 2.6.0, 2.7.0 and 2.7.1 are **released** (tags and GitHub Releases verified).
- 2.7.2 is **deployed but unaccepted**, has no tag and no GitHub Release. Its live translation acceptance failed.
- 2.7.3 is **deployed at `a3e9609`**, has no tag and no GitHub Release. Live translation acceptance is `PENDING_PROVIDER_AVAILABILITY` after 3 explicit HTTP 429 `rate_limited` responses.
- The 2.7.3 code includes JM-UX-50B translation resilience, JM-UX-57C navbar/sidebar synchronization and JM-UX-58 radar-label improvements; local, HTTP-integration, Chrome visual and independent review evidence is present.
- The remaining highest-risk items are: live translation acceptance, live Cognito/multi-tab acceptance, the secure alerts/digest architecture, legacy unauthenticated analysis endpoints, cross-repo RIS erasure/export obligations, and the explicitly open ATS language subtask.
- No 2.7.4 is justified by external HTTP 429 alone. No further immediate live retry is performed by this audit.

## 2. Status and priority model

**Status:** DONE · PARTIAL · OPEN · BLOCKED · SUPERSEDED · DUPLICATE · UNKNOWN.

**Priority:** P0 release/security gate · P1 high · P2 normal · P3 documentation/low risk.

A historical STOP/BLOCKED entry is not automatically a current blocker. It is re-opened only when the auditlog lacks later resolution evidence.

## 3. Release integrity

| Version | Actual state | Tag | GitHub Release | Verified evidence |
|---|---|---|---|---|
| 2.5.1 | released | `v2.5.1` | `v2.5.1` | PR #104 merge `824e03f`; released 2026-12-06T08:42:20Z |
| 2.6.0 | released | `v2.6.0` | `v2.6.0` | PR #103 merge `3c468e4`; released 2026-12-06T09:20:35Z |
| 2.7.0 | released | `v2.7.0` | `v2.7.0` | PR #105 merge `37952ce`; released 2026-12-06T11:33:39Z |
| 2.7.1 | released | `v2.7.1` | `v2.7.1` | PR #106 merge `8300b14`; released 2026-12-06T14:55:56Z |
| 2.7.2 | deployed, acceptance failed | none | none | PR #107 merge `8b63bd4`; live translation failed; not released |
| 2.7.3 | deployed, acceptance pending provider availability | none | none | PR #108 merge `a3e9609`; 3× HTTP 429; not released |

Ledger entries for 2.5.1/2.6.0/2.7.0/2.7.1 now include verified release commits, tags, GitHub Releases and timestamps. Historical reports retain their original candidate text plus a reconciliation note.

### 2.7.2

- Production deployments recorded: `dpl_3cJ1BAinMGtvZo91ACsw7XXrLZct` and `dpl_HKyrJ5eH4rVJoGsNdghR2wRUsv42`.
- Gemma 26B free returned HTTP 502 `model_unavailable`; direct Gemma 31B free returned HTTP 200.
- No tag, no GitHub Release. It must not be described as a released version.

### 2.7.3

- PR #108 merged; deployed commit `a3e9609`; code checkpoint `8dc60ff`.
- Production deployments: `dpl_7SRuSXvUV1GPaUn1ePGVm9WkN69R` (matcher), `dpl_A1LMtvNrxrHZx9p8Eu9V4ocjXhTt` (jobsearch).
- Footer verified: `Version 2.7.3 · production · main · a3e9609`.
- Live checks: three explicit operations; all HTTP 429 `rate_limited`; provider attempts 1 each; fallback not attempted; quota status `allowed`. Request IDs: `4nvtf-1796580775249-279480a252e5`, `mhgl7-1796580777719-5702dfcdee4b`, `gthb6-1796580778862-047c75242ff9`.
- Acceptance status: `PENDING_PROVIDER_AVAILABILITY`. No successful live model/translation is claimed.
- Tag/release gate remains blocked. No version 2.7.4 is opened from the 429 alone.

## 4. Consolidated backlog

### 4.1 Release / documentation

| ID | Origin | Status | Priority | Evidence / remaining work | Scope |
|---|---|---|---|---|---|
| REL-273-LIVE | 2.7.3 live gate | OPEN | **P0** | 3× HTTP 429; free provider availability; retry only by later explicit mandate | 2.7.3 acceptance |
| REL-273-TAG | 2.7.3 report/ledger | BLOCKED | **P0** | No tag/release until live translation and live auth evidence policy is satisfied | 2.7.3 |
| REL-272-CLOSE | 2.7.2 report/auditlog | PARTIAL | P1 | Deployed-unaccepted; no tag/release; explicit disposition as superseded by 2.7.3 or retained failure record | release management |
| REL-LEDGER | RELEASES.json | DONE | P3 | 2.5.1/2.6.0/2.7.0/2.7.1 reconciled; 2.7.2/2.7.3 states recorded | documentation |
| REL-273-EVIDENCE | 2.7.3 report | DONE | P2 | Data-sparse live-429 evidence asset added and linked | documentation |
| REL-HISTORY | historical reports | DONE | P3 | Append-only reconciliation notes added to 2.5.1, 2.6.0, 2.7.0, 2.7.1 | documentation |
| REL-AUDIT-HYGIENE | auditlog L9155–9213 | OPEN | P3 | Duplicate 01C/01E blocks, mojibake and one missing branch/HEAD; preserve evidence, annotate | documentation |
| REL-ROADMAP | docs/ROADMAP.md | OPEN | P3 | Stale `cv-builder-workflow-02a` open entry; JM-46 fixed it | documentation |

### 4.2 Live acceptance and auth

| ID | Origin | Status | Priority | Evidence / remaining work | Scope |
|---|---|---|---|---|---|
| ACC-TRANSLATION | 2.7.2/2.7.3 reports | OPEN | **P0** | 2.7.3 429; 2.7.2 failed; no successful 2.7.3 live translation | 2.7.3 gate |
| ACC-COGNITO | 2.5.1–2.7.3 reports | OPEN/BLOCKED | P1 | Only synthetic multi-tab E2E; no authorised real Cognito acceptance | separate auth mandate |
| ACC-WEBKIT | auditlog JM-42 | BLOCKED | P2 | WebKit unavailable on host (`libavif16` etc.); Chromium/Firefox pass | CI/browser infrastructure |
| ACC-MANAGED | JM-UX-54A/54B, unified-results | PARTIAL | P3 | Commander tests authoritative; C-3/C-4 visual checks never executed; controller/test-runner blocks | evidence debt |

### 4.3 Security / privacy

| ID | Origin | Status | Priority | Evidence / remaining work | Scope |
|---|---|---|---|---|---|
| SEC-ALERTS | 2.5.1 containment; auditlog | PARTIAL/BLOCKED | **P1** | Alerts 503 and digest paused are intentional; full secure subscription/digest architecture remains unimplemented | separate feature |
| SEC-LEGACY-API | auditlog L1359 etc. | OPEN | **P1** | `/api/ats-analysis` and `/api/match` expose CORS `*` without service auth; analysis v1 is fail-closed default-off | post-2.7.x security |
| SEC-ANALYSIS-V1 | auditlog L8405–8425 | BLOCKED | P3 | Service/consent issuer, notice version, infra rate limiter, provider approval | external approvals |
| PRIV-ERASURE-EXPORT | auditlog JM-20/JM-23 | BLOCKED | **P1** | Cross-repo RIS erasure evidence and Art. 20 export; UI honestly unavailable | RIS mandate |
| PRIV-CV-VERSIONS | auditlog L110–122 | OPEN | P2 | `expectedVersion` missing for CV delete and search-profile update/delete | RIS contract |
| SEC-LEGACY-REDIS | auditlog L2183 etc. | BLOCKED | P2 | Legacy `cv-profile:` purge and provider deletion not verified; production Redis approval needed | separate privacy |
| SEC-CRON-SECRET | auditlog L98 | UNKNOWN | P2 | Fail-closed verified; production secret existence not inspected | operator verification |
| SEC-LICENCES | auditlog L2114–2163 | OPEN | P3 | Asset provenance, transitive licence texts, `package.json` license field | legal/housekeeping |
| SEO-GSC | auditlog L8347–8400 | OPEN | P3 | Search Console/index submission and JSON-LD not verified | external/SEO |

### 4.4 Product / UX

| ID | Origin | Status | Priority | Evidence / remaining work | Scope |
|---|---|---|---|---|---|
| UX-52-ATS | 2.7.0 report | OPEN | P2 | Matching/interview language shipped; ATS prompt/output language remains fixed English; ATS subtask open | 2.8.0 candidate |
| UX-TRANSLATION-LANGS | 2.7.0 report | OPEN (by design) | P3 | Only DE/EN supported; other languages stay original | optional |
| UX-TOUR | auditlog L8538/L9083 | OPEN | P3 | TOUR-01B–01F deferred; only 01A shipped | future |
| UX-54B-VISUAL | auditlog L43–45 | PARTIAL | P3 | C-3/C-4 visual acceptance not executed; no C-PASS | evidence |
| UX-ROADMAP | docs/ROADMAP.md | OPEN | P3 | Planned cover-letter failure UX, application matching, loading state, background model availability | future |
| UX-57C-58 | PR #108 | DONE | P3 | 57C wheel/navbar PASS; 58 visual labels PASS | 2.7.3 deployed |

### 4.5 Cross-repo RIS / external boundary

These items are outside this repository's direct mandate. They are recorded for completeness; no RIS repo/AWS/Cognito inspection or mutation was performed.

| ID | Origin | Status | Priority | Evidence / remaining work |
|---|---|---|---|---|
| X-RIS-ERASURE | auditlog L751/L797 | OPEN/EXTERNAL | **P0 external** | Partner erasure route/OpenAPI and consent-IaC drift on RIS side |
| X-RIS-CONTRACT | auditlog L797–833 | OPEN/EXTERNAL | P1/P2 | Cover-letter versions, search-profile versions, builder-CV references, multi-location validation |
| X-XREPO-DISPATCH | auditlog L1427–1619 | BLOCKED | P3 | GitHub-App credentials/default-branch workflow absent; likely obsolete |
| X-ERASURE-LIMITS | auditlog L5955–6242 | OPEN/EXTERNAL | P2 | S3 versions/backups/PITR/DPA explicitly not claimed |

### 4.6 Test / CI / tooling

| ID | Origin | Status | Priority | Evidence / remaining work |
|---|---|---|---|---|
| TEST-CI-STATUS | auditlog JM-48 | OPEN | P3 | Release-readiness/security evidence not a dedicated CI status |
| TEST-E2E-GUARD | auditlog L625 | PARTIAL | P2 | 37 scripts fixed; repo-wide `/api/_lib` guard not complete |
| TEST-CODQL-CATEGORIES | auditlog L266 | OPEN | P3 | Retired CodeQL categories still emit expected config warnings; active category has 0 alerts |
| TEST-SKIPS | auditlog L311 | ACCEPTED | P3 | Five opt-in live-suite skips |
| TEST-REPORTS | auditlog L587–588/L9163 | ACCEPTED | P3 | 2 missing historical reports, 2 SHA tokens, orphan report/assets baseline |
| TEST-RELEASE-32 | auditlog L9191 | UNKNOWN | P3 | Stale "2 isolated cases" claim; verify before reuse |
| TEST-MODEL | review records | ACCEPTED | P3 | Reviewer model unverified |

## 5. Closed / superseded (do not re-open)

- 2.7.1 tall sticky sidebar and 57C navbar synchronization: implemented and verified.
- 2.7.3 translation architecture: implemented and independently reviewed; live provider gate remains.
- 2.7.2 failed fallback: superseded by 2.7.3.
- Legacy `cv-profile:` code path: removed; historical Redis purge remains a separate blocked privacy item.
- Privacy policy v1.2 and `search-profile-storage/1.0` approval: closed; do not reopen.
- 21 legacy CodeQL main alerts, Dependabot cleanup and token-free multi-tab epoch: historical closure records preserved; current external counts are not reverified here.
- Cross-repo RIS DEV2/preview blocks superseded by later limited-pilot evidence where documented.

## 6. Recommended next scope

1. **P0 release gate:** keep 2.7.3 untagged/unreleased; perform a later explicit live translation acceptance when a free provider is available. No product change for the 429.
2. **P1 security/auth:** live Cognito/multi-tab acceptance with an authorised identity; secure alerts/digest architecture; legacy `/api/ats-analysis` and `/api/match` auth/CORS decision.
3. **P1 compliance:** RIS erasure/export contract evidence; do not cross the RIS boundary without a separate mandate.
4. **P2 product:** ATS language support (JM-UX-52 remainder); missing `expectedVersion` contract work; legacy Redis purge decision.
5. **P3 hygiene:** test/CI status, E2E guard completion, CodeQL category cleanup, historical report/index hygiene.

## 7. Orchestration evidence

| Workgroup | Session | Actual model | Verdict / scope |
|---|---|---|---|
| Auditlog extraction | `ses_db342341effek2VapwRjWtAwyj` (explore, read-only) | **Model unverified** (not independently verifiable) | Extracted open findings and release inconsistencies from all 9,213 auditlog lines |
| Independent review | `ses_db3bc0b1affegTDNoMrRO0KAOf` (reviewer, read-only) | **Model unverified** | PASS for 2.7.3 translation/57C at `6462c7a`; PASS for JM-UX-58 at `189170c` |
| Documentation reconciliation | this branch | Commander session | Docs-only; no product code, no main merge, no tag, no deployment |

Historical model identifiers were not inferred from roles. Where a model could not be independently verified, `Model unverified` is stated explicitly.

## 8. Verification and limits

- Tags/releases checked against `git ls-remote` and `gh release list`.
- Current 2.7.3 production deployments checked as READY; footer/build SHA checked.
- No product code was changed on this branch; no main merge, tag, GitHub Release or deployment was performed.
- No description, personal data, IP address or secret is included in this report.
- Live Cognito acceptance remains **PENDING**.
- The 2.7.3 translation acceptance remains **PENDING_PROVIDER_AVAILABILITY**; no success is claimed.

## 8. QSI 2.8.0 reconciliation update

This section updates the backlog after the QSI implementation branch; it does not remove historical entries.

| ID | QSI status | Evidence / remaining |
|---|---|---|
| SEC-LEGACY-API | PARTIAL | ATS/match/detail bounds, injection containment, provider timeout/free-price checks fixed; per-IP AI quota and count-on-failure remain P1/P2 |
| UX-52-ATS | DONE (local) / PENDING live AI | DE/EN ATS formulation, no regeneration, explicit consent UI; live model PENDING_PROVIDER_AVAILABILITY |
| ACC-COGNITO | PENDING | Chromium multi-tab 21/21; Firefox PASS; live authenticated acceptance still requires an authorized identity |
| REL-273 | OPEN/PENDING_PROVIDER_AVAILABILITY | 2.7.3 remains deployed at `a3e9609`, untagged/unreleased; 2.8.0 candidate is separate |
| REL-272 | PARTIAL | deployed-unaccepted, no tag/release; historical failure retained |
| SEC-ALERTS | BLOCKED | alerts 503/digest paused; no re-enable in QSI |
| PRIV-ERASURE-EXPORT | BLOCKED external | RIS erasure/export remains outside jobsearch mandate |
| AI-QUALITY | DONE (contract/dataset) / live PENDING | synthetic 10/12 dataset, target/description evidence, clamp/dedupe; no live model claim |
| QSI-RELEASE | CANDIDATE | 2.8.0 MINOR Draft PR #109; no merge/tag/deploy |

2.8.0 scope is additive/backward-compatible; 2.7.2 and 2.7.3 release states are unchanged.

## 9. MOCEF architecture backlog (2026-12-07)

`JM-CAREER-INTELLIGENCE-ARCHITECTURE-01` adds a design-only backlog; none of these are implemented.

| ID | Status | Priority | Scope / dependency |
|---|---|---|---|
| MOCEF-ENGINE | OPEN | P2 | Parser, single-block rule, schema registry, preview; depends on architecture approval |
| MOCEF-EXPORT | OPEN | P2 | Authorized projection/selective redaction; depends on ApplicationV1 |
| MOCEF-PREVIEW | OPEN | P2 | Dry-run/conflict/idempotency preview; depends on engine/export |
| MOCEF-APPLY | OPEN | P2 | Create/update/status/history/follow-up/cover-letter via ApplicationV1; session first |
| MOCEF-DASHBOARD | OPEN | P3 | Scoped metrics; depends on export |
| MOCEF-CONTEXT | OPEN | P3 | Facts/provenance/recommendations; separate consent/purpose |
| MOCEF-RESEARCH | OPEN | P3 | Citation/provenance model; no automatic fetching |
| MOCEF-RIS-COORD | BLOCKED | P2 | ApplicationDeadline/richer history/builder CV require RIS/XRepo coordination |
| MOCEF-SCHEMA-PUBLISH | OPEN | P3 | Publish immutable registry only after review |

MOCEF does not change 2.7.2/2.7.3/2.8.0 release state or existing production gates.
