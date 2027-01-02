# REL-2026-12-29-2-18-0 — Release 2.18.0 (MINOR; PR #186, #187, #188, #189) — Release Candidate & Final Release Record

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-RELEASE-2.18.0-RECOVERY` / `JM-RELEASE-2.18.0-R05-FINISH` / `JM-RELEASE-2.18.0` (controlled release execution + closure) |
| Mode | `CONTROLLED_RELEASE_EXECUTED` — Owner final release, automatic Production deployment, Production E2E and lifecycle closure authorized |
| Commander model | `opencode-go/deepseek-v4.1-flash` (task-declared; provider-level attestation `Model unverified`) |
| Cost / quota | OpenCode Go included quota; `ALLOW_EXTRA_BILLING=false`; cost attribution `UNKNOWN` |
| Repository / branch | `maynowak/mays-jobsearch` · PR #189 branch `feature/jm-mocef-import-export-completion-01` preserved at approved head; closure branch `docs/rel-2-18-0-closure` |
| Base / Main before merge | `main @ 5ad627eaaf4287553759372afe8165bd567e2f36` — Release 2.17.5; ancestor verified |
| Approved PR head | `48a294e5973e787737fc7e74059e270fb4b98b6d` (tree `485cf163a992029eb013cdacc94f8fbec3087a3b`) |
| Release commit / merge | `3dd3dbaaf4761a79078b7fb6b5345284ccbf5794` (`Merge pull request #189 from maynowak/feature/jm-mocef-import-export-completion-01`; parents `5ad627ea…` + `48a294e5…`; tree `485cf163…` identical to approved PR head; GitHub `verified=true`, `reason=valid`) |
| PR | [#189](https://github.com/maynowak/mays-jobsearch/pull/189) — **MERGED** regularly head-locked at `2027-01-02T12:44:51Z`; no branch deletion/force-push/history rewrite |
| Release ID | `rel-2026-12-29-2-18-0` |
| Version / impact | `2.18.0` (MINOR) on base `2.17.5`; `package.json` / both lockfile fields 2.18.0 retained; no second version bump |
| Candidate date | `2026-12-29`; consolidated/prepared `2027-01-02`; released `2027-01-02` |
| Source checkpoint | `e8fa526a6e2f745f62db3f15a25e7be41df480fb` (`fix(auth): isolate unverified authenticated profiles`); previous evidence `fc361a437810587a645ed5551d398b54146e00c8` and metadata `d78d9d98cf9a5de45c18746df3eddf642b3de24e` preserved historically |
| Ledger record | `rel-2026-12-29-2-18-0`: `status: released`, `releaseApproval: approved`, `releaseCommit: 3dd3dbaa…`, `tag: v2.18.0`, `githubRelease: v2.18.0`, PRs `#186/#187/#188/#189` each once |
| Tag | Annotated SSH-signed tag `v2.18.0`, object `492d5360669274cac9020a8248fb1fba029cc621`, target `3dd3dbaaf4761a79078b7fb6b5345284ccbf5794`; local `git verify-tag` Good; GitHub `verified=true`, `reason=valid`, `verified_at=2027-01-02T13:06:27Z` |
| GitHub Release | `v2.18.0`, numeric id `507625514`, node id `RE_kwDOT3e7cc4eQcAq`, non-draft/non-prerelease, published `2027-01-02T13:05:59Z`, target `main`, `https://github.com/maynowak/mays-jobsearch/releases/tag/v2.18.0` |
| Owner authorization | `OWNER_FINAL_RELEASE_APPROVAL=APPROVED_FOR_EXACT_HEAD`; `OWNER_AUTOMATIC_PRODUCTION_DEPLOY_APPROVAL=APPROVED`; `OWNER_PRODUCTION_E2E_APPROVAL=APPROVED`; `OWNER_SIGNED_TAG_APPROVAL=APPROVED_AFTER_PRODUCTION_QA`; `OWNER_GITHUB_RELEASE_APPROVAL=APPROVED_AFTER_PRODUCTION_QA`; lifecycle plan approval for hash `4375ef865bbaa1e9719ea8a1ddfa35c2da508843fffc18ef9ff3d587bafff07f` |
| R05 decision | `OWNER_AUTHORIZED_STAGED_ACCEPTANCE`; `R05_42=ACCEPT_WITH_DOCUMENTED_LIMITATIONS`; `R05_PRE_MERGE_PASS=false`; `R05_PRODUCTION_E2E=REQUIRED_POST_DEPLOY`; `R05_INDEPENDENT_REVIEW_STATUS=NOT_ATTESTED` — no R05 PASS claimed |
| Security decisions | `SEC-1=APPROVE_BASELINE_21_INHERITED_0_NEW`; `SEC-2=ACCEPT_AS_EXTERNAL_RESIDUAL`; `SEC-3=ACCEPT_AS_EXTERNAL_RESIDUAL`; `SEC-4=DEFINE_TLS_POLICY_ACCEPTANCE`; `SEC-5=GRANT_FOR_EXACT_RELEASE_SCOPE_ONLY`; `SEC-6=ACCEPT_AS_KNOWN_LOW`; `SEC-7=ACCEPT_WITH_ROLLBACK_RUNBOOK` |
| Rollback runbook | `/tmp/opencode/jm-2180-rollback-plan.md` (SHA-256 `aeaa0e5bc38801481731725f60f5f231f199d010afd2ca6d2247a46d35333df4`); known-good 2.17.5 Production baseline documented; not executed |
| R01 preflight | `PASS_LOCAL_ONLY` (identity `maynowak <nowakbewerbung@gmail.com>`, signing PASS, releaseReady=false local-only) |
| R11 final | **COMPLETE / NONE** (post-closure Main/ledger/tag/release/deployment/security reconciliation; exact final result in Commander handoff) |
| Status | **RELEASE 2.18.0 RELEASED — PRODUCTION VERIFIED — OWNER ACCEPTED FOR EXACT SCOPE — LIFECYCLE CLOSURE VIA DOCS-ONLY PR** |

## 1. Scope, PR ancestry and release classification

PRs #186 (MINOR), #187 (NONE), #188 (PATCH) and #189 (MINOR) are each counted exactly once; #186–#188 are ancestors of #189. Aggregate impact **MINOR**; `2.17.5 → 2.18.0`; no duplicate ledger entries and no second version bump.

- **PR #186 (MINOR):** HR Workspace & Settings local in-memory modules, Career/HR isolation, lazy HR shell, Redis readiness probes.
- **PR #187 (NONE):** Docs Wave C reconciliation, API inventory, deployment/auth docs, index/reference alignment.
- **PR #188 (PATCH):** Landingpage C00-B brand H1 separated from DE/EN tagline; navigation/search/responsive preserved.
- **PR #189 (MINOR):** MOCEF Import/Export W1–W6 local scope; auth identity-isolation hardening; all documented local-only/security boundaries preserved.

## 2. Owner decisions — R05, Security, rollback and release execution

```text
OWNER_RELEASE_DECISIONS_DATE=2027-01-02
R05_DECISION=OWNER_AUTHORIZED_STAGED_ACCEPTANCE
R05_42=ACCEPT_WITH_DOCUMENTED_LIMITATIONS
R05_PRE_MERGE_PASS=false
R05_PRODUCTION_E2E=REQUIRED_POST_DEPLOY
R05_INDEPENDENT_REVIEW_STATUS=NOT_ATTESTED
SEC-1=APPROVE_BASELINE_21_INHERITED_0_NEW
SEC-2=ACCEPT_AS_EXTERNAL_RESIDUAL
SEC-3=ACCEPT_AS_EXTERNAL_RESIDUAL
SEC-4=DEFINE_TLS_POLICY_ACCEPTANCE
SEC-5=GRANT_FOR_EXACT_RELEASE_SCOPE_ONLY
SEC-6=ACCEPT_AS_KNOWN_LOW
SEC-7=ACCEPT_WITH_ROLLBACK_RUNBOOK
OWNER_FINAL_RELEASE_APPROVAL=APPROVED_FOR_EXACT_HEAD
OWNER_AUTOMATIC_PRODUCTION_DEPLOY_APPROVAL=APPROVED
OWNER_PRODUCTION_E2E_APPROVAL=APPROVED
OWNER_SIGNED_TAG_APPROVAL=APPROVED_AFTER_PRODUCTION_QA
OWNER_GITHUB_RELEASE_APPROVAL=APPROVED_AFTER_PRODUCTION_QA
```

**R05 governance boundary:** the formal review on prior target `d78d9d98…` remains **BLOCKED** (49 cases: 27 PASS / 4 BLOCKED / 18 NOT_RUN / 0 FAIL). The Owner staged acceptance is recorded as limitation acceptance under `R05_42` and **does not declare R05 PASS**, does not convert `R05-35/36/37/41` or any NOT_RUN case to PASS, and does not fabricate independent review. `R05_PRODUCTION_E2E=REQUIRED_POST_DEPLOY` was fulfilled by the successful authenticated Production E2E below.

**Security scope:** Main baseline 21 open alerts = 16 note + 5 warning, 0 high/critical, 0 unknown. Residuals remain documented: `RIS_CROSS_USER_ISOLATION=PARTIAL` (deployed/production unknown; `RIS_ISOLATED_INTEGRATION_VERIFIED=false`), `REMOTE_AT_REST_ENCRYPTION=PARTIALLY_VERIFIED_DEV_ONLY` (production/KMS/PITR/rotation unknown), `DEPLOYED_TLS=PUBLIC_TLS_BASELINE_VERIFIED / TLS_CONFIGURATION_PARTIALLY_VERIFIED / TLS_POLICY_DECISION_REQUIRED / VULNERABILITY_ASSESSMENT_NOT_PERFORMED`. Owner acceptance is for this exact release scope only; no blanket security or WCAG PASS is claimed; no RIS/AWS/Cognito/allowlist mutation or security gate/ruleset/dismissal change occurred.

**Rollback runbook:** `/tmp/opencode/jm-2180-rollback-plan.md` documents the known-good 2.17.5 Production baseline (deployments `8817020370` / `8817039368` at `5ad627ea…`, URLs `https://mays-jobsearch-gij5ejlnm-maymilly.vercel.app` and `https://mays-job-matcher-66hpcoi5s-maymilly.vercel.app`), stop conditions, fix-forward/revert options and no-force-push/no-branch-deletion/no-tag-move rules. Not executed.

## 3. Merge and Main verification

- **Merge:** one regular head-locked merge via GitHub API with `sha=48a294e5973e787737fc7e74059e270fb4b98b6d`, `merge_method=merge`; merged `2027-01-02T12:44:51Z` as `3dd3dbaaf4761a79078b7fb6b5345284ccbf5794`. Parents `5ad627eaaf4287553759372afe8165bd567e2f36` + `48a294e5973e787737fc7e74059e270fb4b98b6d`; tree `485cf163a992029eb013cdacc94f8fbec3087a3b` identical to approved PR head; GitHub `verified=true` / `reason=valid`. Feature branch preserved; no force-push.
- **Pre-merge gates:** exact approved head checks PASS — `CodeQL` (“No new alerts in code changed by this pull request”, check-run `165038576089`), `CodeQL Analysis`, `PR release classification` with `Release approval status: approved`, `Consent regression gate`, Vercel Deployments/Previews; PR Draft removed under Owner approval; merge state `CLEAN`.
- **Main workflows at merge SHA:** `CodeQL Security Analysis` run `53299190889` success; `Consent regression gate` run `53299191045` success; `SEO gates` run `53299190906` success; `IndexNow submit` run `53299465898` success (earlier skipped duplicate `53299334192`).
- **Main security:** 21 open code-scanning alerts = 16 note + 5 warning, **0 high/critical**, 0 unknown; matches approved baseline; no dismissals/suppressions.
- **Exact-head evidence reused:** full serial suite at code commit `e8fa526a…`: `npx vitest run --maxWorkers=1` — 409/412 files passed, 3 skipped; 4905/4910 tests passed, 5 skipped; 0 failures; 1047.96 s. Focused identity/session tests 7 files/74 PASS; affected regressions 5 files/67 PASS; `npm run build` PASS; preview QA 12/12 cells / 156 checks PASS. No full-suite rerun without product change.

## 4. Automatic Production deployments and Production verification

Automatic Vercel Production deployments were triggered by the merge (creator `vercel[bot]`) at merge SHA `3dd3dbaaf4761a79078b7fb6b5345284ccbf5794`:

| Project | GitHub deployment | State | URL |
| --- | --- | --- | --- |
| mays-jobsearch | `9024076674` | SUCCESS | `https://mays-jobsearch-4h65uvh6b-maymilly.vercel.app` |
| mays-job-matcher | `9024092586` | SUCCESS | `https://mays-job-matcher-knfhmr8zw-maymilly.vercel.app` |

- Public Production domains `https://www.mays-job-matcher.app` and `https://mays-jobsearch.vercel.app`: HTTP 200; bundles contain full merge SHA `3dd3dbaa…`, version `2.18.0` and the identity-isolation transition-key code.
- Production validator (`node scripts/seo/validate-production.mjs --url https://www.mays-job-matcher.app --sha 3dd3dbaa… --json`): `ok=true`, `sitemapUrls=19`, exit 0.
- **Authenticated Production E2E (joint Owner login):** PASS — 11 checks; 19 overflow measurements max `-15 px`; 1440/390/320, DE/EN; Cognito/OIDC authenticated dashboard and tab navigation (overview/profile/cv/applications/preferences/settings); Career/HR isolation (`Career hidden+inert`, HR visible, return Career); HR search (36 synthetic results); MOCEF export (2 synthetic datasets) + import preview valid with 9 categories, derived `NICHT ÜBERNEHMBAR`, no apply; 116 RIS GET responses all HTTP 200; allowed API GETs only (`/api/models`, `/api/ris/applications`, `/api/ris/consents`, `/api/ris/cv-consents`, `/api/ris/cvs`, `/api/ris/search-profile-consents`); 0 API/RIS writes, 0 blocked writes, 0 external requests, 0 console/page errors. Result `/tmp/opencode/jm-2180-production-e2e-result.json` SHA-256 `28984839abc974ecc2741aca24d9548d00626882b1341f5ef80645c4bafac797`. Only authorized QA data; no real applicant data; no RIS writes.

## 5. Tag, GitHub Release and Lifecycle Closure

- **Tag:** signed annotated `v2.18.0` on merge commit `3dd3dbaa…`; pushed non-force; GitHub tag verification valid.
- **GitHub Release:** published `v2.18.0` (non-draft/non-prerelease) from final DE/EN release notes after successful Production E2E; published `2027-01-02T13:05:59Z`.
- **Lifecycle CHECK:** evidence file `/tmp/opencode/jm-2180-lifecycle-evidence.json`; documented state `prepared`, observed/expected `github-released`, missing evidence `[]`, blocking contradictions `[]`; nonblocking documented-state contradictions resolved by plan.
- **Lifecycle PLAN:** scope only `rel-2026-12-29-2-18-0`; changes: status `prepared→released`, releaseApproval `pending→approved`, releaseCommit `3dd3dbaa…`, tag `v2.18.0`, githubRelease `v2.18.0`; plan hash `4375ef865bbaa1e9719ea8a1ddfa35c2da508843fffc18ef9ff3d587bafff07f`; expected HEAD `3dd3dbaaf4761a79078b7fb6b5345284ccbf5794`.
- **Owner plan approval:** explicit `Plan freigeben – APPLY + Closure-PR` recorded; no automatic approval.
- **Lifecycle APPLY:** exit 0, `APPLIED 5 documentation change(s) at HEAD 3dd3dbaa…`; only `docs/release-management/RELEASES.json` release fields changed to released/approved with releaseCommit/tag/githubRelease.
- **Closure:** docs-only branch `docs/rel-2-18-0-closure` from `main @ 3dd3dbaa…`; only docs/release-management/release-notes/report/audit/index files changed; no product/API/public/version/security/ruleset/dependency/consent/allowlist/RIS/AWS/Terraform change. Closure PR/merge, post-closure Main checks/automatic Production deployments and final R11 `COMPLETE / NONE` are recorded in the final Commander handoff.

## 6. Residuals and explicit non-claims

- `MOCEF-GAP-05` remains **OPEN**; derived `HR-REQ`/`HR-NW`/`HR-INT`/`HR-APP`/`HR-REP` remain `NICHT ÜBERNEHMBAR`.
- Manual screenreader `NOT_RUN`; `WCAG_CONFORMANCE=NOT_CLAIMED`.
- No R05 PASS and no independent reviewer attestation; R05 formal result remains BLOCKED on prior target; Owner accepted limitations under `R05_42`.
- Existing security residuals remain documented and accepted only under the explicit Owner decisions for this exact release scope; no general security acceptance or future gate waiver.
- No real applicant data; no RIS/AWS/Cognito/allowlist/Terraform mutation; no risk acceptance beyond recorded decisions; no blanket Production/WCAG PASS.

## DID / DONE / OPEN / BLOCKED

- **DID:** confirmed R01/R11; documented Owner decisions and rollback runbook in PR body without head change; updated classification to `approved`; removed Draft; verified exact-head required checks; performed regular head-locked merge; verified merge signature/parents/tree; verified Main CodeQL/Consent/SEO/IndexNow gates and security baseline 21/0 high-critical; verified automatic Production deployments/bundles/domains; ran production validator 19 URLs; performed joint Owner-login authenticated read-only Production E2E; created/pushed signed annotated tag `v2.18.0`; published GitHub Release; ran lifecycle CHECK/PLAN/owner-approved APPLY; prepared docs-only lifecycle closure.
- **DONE:** Release 2.18.0 is merged, deployed automatically to Production, verified via Production QA, tagged, published as GitHub Release, and lifecycle ledger reconciled to `released`/`approved`.
- **OPEN:** Post-closure Main checks/automatic Production deployments on the docs-only closure merge and final R11 `COMPLETE / NONE` are recorded in the final Commander handoff; residuals remain explicitly documented.
- **BLOCKED:** none for the authorized release; R05 formal PASS remains not claimed by Owner decision, and no blanket security/WCAG claim exists.
