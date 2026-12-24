# REL-2026-12-24-2-17-5 — Release 2.17.5 (PATCH; PR #184) — MOCEF and Career Usability Polish

| Field | Value |
| --- | --- |
| Release ID | `rel-2026-12-24-2-17-5` |
| Status | **RELEASED — PR #184 REGULARLY MERGED — SIGNED TAG v2.17.5 — GITHUB RELEASE PUBLISHED — MAIN CODEQL/SECURITY AND AUTOMATIC PRODUCTION DEPLOYMENTS VERIFIED — AUTHENTICATED PRODUCTION QA 17/17 CHECKS PASS — LIFECYCLE CLOSURE IN CONTROLLED DOCS-ONLY PR** |
| Version / impact | `2.17.5` (PATCH); base `2.17.4`; `TARGET_VERSION=2.17.5`, `RELEASE_IMPACT=PATCH`; `ALLOW_EXTRA_BILLING=false` |
| Source checkpoint | `0ba319b7ea34911279f6dfc3e41636995b466d42` (`fix(mocef): harden infographic containment and record final review/browser evidence`; GitHub `verified=true`, `reason=valid`) |
| PR head | `06a0e6df58bde03ed7852ab1740a2d901d17b912` (`release: prepare 2.17.5 release candidate metadata for PR #184`; GitHub `verified=true`, `reason=valid`) |
| Base / Main before merge | `main @ 3838754307d3534060e2d313e593fdaa5c68e1a4` (Release 2.17.4 closure); no Main drift; base ancestor verified |
| Release commit / merge | `98e7c0791a98cb0b1207b56a063d57679e5816a2` (`Merge pull request #184 from maynowak/feature/agent-jm-mocef-and-career-usability-polish-01`; parents `3838754307…` + `06a0e6df…`; tree `c2f042a094a581ec52ba99093af105c06110137c` identical to PR head; GitHub `verified=true`, `reason=valid`) |
| Branch / worktree | Feature branch `feature/agent-jm-mocef-and-career-usability-polish-01` preserved at `06a0e6df`; closure branch `docs/rel-2-17-5-closure` docs-only |
| PR | [#184](https://github.com/maynowak/mays-jobsearch/pull/184) — Draft removed under owner approval; **MERGED** regularly at `2026-12-24T07:58:19Z` at exact head `06a0e6df`; base `main` updated to `98e7c079` |
| Tag / GitHub Release | Annotated SSH-signed tag `v2.17.5` object `21f0d9d00b8fd1d667a903825b83294e9454927b` on release commit `98e7c079` (local `git verify-tag` Good; GitHub `verified=true`, `reason=valid`, `verified_at=2026-12-24T09:13:11Z`); GitHub Release `v2.17.5` numeric id `495874837` / node id `RE_kwDOT3e7cc4djnMV`, published `2026-12-24T09:13:38Z` (non-draft/non-prerelease), target `main`, URL `https://github.com/maynowak/mays-jobsearch/releases/tag/v2.17.5` |
| Ledger record | `rel-2026-12-24-2-17-5`: `status: released`, `releaseApproval: approved`, `sourceCommit: 0ba319b7…`, `releaseCommit: 98e7c079…`, `tag: v2.17.5`, `githubRelease: v2.17.5`, PR #184 PATCH; trace report this file + closure auditlog entry |
| DE/EN release notes | `release-notes/2.17.5.md` (final RELEASED status) |
| Owner authorization | `OWNER_FINAL_RELEASE_APPROVAL=APPROVED_FOR_EXACT_HEAD` for exact head `06a0e6df58bde03ed7852ab1740a2d901d17b912`; `OWNER_AUTOMATIC_PRODUCTION_DEPLOY_APPROVAL=APPROVED`; `PRODUCTION_AUTH_QA=REQUIRED_POST_DEPLOY`; `REMOTE_MOCEF_APPLY=BLOCKED`; `REUSE_VERIFIED_EVIDENCE=true`; `ALLOW_EXTRA_BILLING=false` |
| Commander / Implementer | `opencode-go/deepseek-v4.1-flash` (environment-declared; runtime attestation not independent); cost `UNKNOWN` (OpenCode Go included quota) |

## 1. Scope, governance and preflight

- Controlled final release execution for exact owner-approved PR head `06a0e6df` on unchanged Main `38387543`: regular head-locked merge, Main-CodeQL/security and automatic Production deployment verification, read-only authenticated Owner Production QA, production validator/19-URL SEO contract, signed annotated tag `v2.17.5`, GitHub Release `v2.17.5`, and docs-only lifecycle closure.
- **R01/signing:** separate read-only routine preflight **PASS_LOCAL_ONLY** (identity `maynowak <nowakbewerbung@gmail.com>`, no conflicting overrides, SSH commit signing required/enabled, governance hash unchanged). `workspace.mjs validate` failed closed on local `gpg.ssh.allowedSignersFile` not configured (`COMMIT_SIGNATURE_INVALID`); all four introduced commits were cryptographically verified with an explicit temporary allowed-signers list and GitHub `verified=true`/`reason=valid`. Claim/config were not modified or bypassed.
- **R11 baseline:** read-only `release.status` for 2.17.4 with baseline 21 → **COMPLETE/NONE**, `readOnly=true`, no mutations, Main `38387543`; candidate 2.17.5 pre-publication expected `UNKNOWN / COLLECT_MISSING_EVIDENCE`; final post-closure R11 result recorded in final Commander handoff.
- **Visual acceptance:** owner final release approval for exact head `06a0e6df` confirmed owner-approved visual acceptance; synthetic screenshots `/tmp/jm-mocef-polish-browser-AD9wRS/`; owner-approved rollback procedure `/tmp/opencode/jm-2175-rollback-plan.md` prepared (no migration; prior Production deployments `8795957992`/`8795932645` at `38387543` recorded; fix-forward or owner-approved regular revert; no force-push/branch deletion/tag move).
- **Legacy claim boundary:** existing Workspace Manager claim remains untouched; no claim migration, no R01 bypass. **No new product implementation, dependency, Consent/RIS/AWS/Terraform, Remote-MOCEF-Apply, security-gate/ruleset change, alert dismissal/suppression, manual deployment or manual IndexNow submission.**

## 2. Product evidence (reused, exact source checkpoint `0ba319b7`)

- **Full serial suite:** 365 test files passed / 3 skipped (368), **4369 tests passed / 5 skipped (4374), 0 failures**, 771.93s (`/tmp/opencode/jm-mocef-polish-full-suite-final.log`), run before final CSS containment hardening and screenshot-pan harness reset; targeted post-correction 3 files/29 tests, build, consent gate and final browser harness re-verified.
- **Final browser harness:** **168/168 PASS**, 0 console/page errors, 0 native dialogs, 0 non-GET API, 0 external requests, matrix 1440/768/390/320 × DE/EN; evidence `/tmp/jm-mocef-polish-browser-AD9wRS/`.
- **Existing MOCEF regression harness:** 77/77 cases, 3794/3794 assertions PASS (`/tmp/jm-mocef-ia-VoSlFI/`).
- **Consent regression gate:** PASS, 26 files/267 tests + 6 E2E scenarios/148 checks; API syntax 75 files PASS; build PASS; `git diff --check` PASS.
- Independent code review and visual review configured `opencode-go/claude-haiku-5-5` returned `PASS-WITH-NOTES`; runtime model independence remains `REVIEW_UNVERIFIED` / `MODEL_UNVERIFIED` (not claimed as independently attested).

## 3. PR #184 exact head, required checks and previews

- PR head `06a0e6df58bde03ed7852ab1740a2d901d17b912` and base Main `38387543` confirmed; PR body documented owner final release approval (`Release approval status: approved`); Draft removed; mergeable/clean revalidated.
- Required checks on exact head `06a0e6df` after ready-for-review: **SUCCESS** — CodeQL, CodeQL Analysis (`javascript-typescript, none`), Consent regression gate, PR release classification, Vercel Deployments/Maymilly, Vercel Preview Comments, both Vercel projects.
- Preview deployments on `06a0e6df`: `https://mays-job-matcher-mvzgdoh27-maymilly.vercel.app` (deployment `8814765398`) and `https://mays-jobsearch-aga80sdgh-maymilly.vercel.app` (deployment `8814749474`); HTTP 200 `/` and `/profil`; bundle contains `2.17.5` and `06a0e6d`.
- Exactly one regular head-locked merge `PUT /pulls/184/merge` with `sha=06a0e6df…`, `merge_method=merge`: merged `2026-12-24T07:58:19Z` as `98e7c0791a98cb0b1207b56a063d57679e5816a2`; parents `38387543…` + `06a0e6df…`; tree identical to PR head; GitHub `verified=true`/`reason=valid`; feature branch preserved.

## 4. Main CI/security, deployments, production validator and IndexNow

- **Main workflows on exact merge SHA `98e7c079`:**
  - CodeQL Security Analysis run `51540795437` **success** (5m44s, completed `2026-12-24T08:04:13Z`)
  - Consent regression gate run `51540795381` **success** (1m38s)
  - SEO gates run `51540795493` **success**
  - IndexNow submit run `51541081756` **success** (`deployment_status` on `98e7c079`, created `08:00:16Z`, completed `08:00:54Z`, HTTP 200 accepted); duplicate/predecessor run `51540936420` skipped; **no manual IndexNow submission**
- **Open security alerts on Main:** **21 open = 16 note + 5 warning, 0 HIGH / 0 CRITICAL**, baseline 21; 0 dismissed; CodeQL #180/#181 (`js/useless-comparison-test`, warning) remain open and untouched (separate cleanup, no suppression/dismissal).
- **Automatic Production deployments (creator `vercel[bot]`, exact merge SHA):**
  - `Production – mays-jobsearch` GitHub deployment `8815165747`, state **success**, created `2026-12-24T07:59:18Z`, URL `https://mays-jobsearch-j5j7vpl1x-maymilly.vercel.app`
  - `Production – mays-job-matcher` GitHub deployment `8815180638`, state **success**, created `2026-12-24T08:00:14Z`, URL `https://mays-job-matcher-rb21jq9lb-maymilly.vercel.app`
  - Both deliver JS build identity **`2.17.5` / `98e7c07`**; canonical hosts `https://www.mays-job-matcher.app`, `https://mays-jobsearch.vercel.app`, `https://mays-job-matcher.vercel.app` HTTP 200 `/`, `/datenschutz`, `/impressum`; no manual deployment.
- **Existing production validator:** `node scripts/seo/validate-production.mjs --url https://www.mays-job-matcher.app/ --sha 98e7c079… --json` → `{ ok: true, sitemapUrls: 19 }`; 19-URL SEO contract, canonical landing, IndexNow key file, sitemap and all public routes preserved (`/tmp/opencode/jm-2175-production-validator.json`).

## 5. Authenticated Production QA (read-only, owner manual login)

- **Owner manual login only:** reused the existing visible Chrome session (`CDP 9224`, profile `/tmp/opencode/jm-2174-qa-manual-profile`) where the Owner had logged in manually; no credentials read/stored/entered by automation, no automated login, no automatic consent. All non-GET/HEAD/OPTIONS `/api/**` requests blocked and counted.
- **Result: 17/17 checks PASS** — preflight + **8/8 authenticated matrix** (1440/768/390/320 × DE/EN) + **8/8 public demo synthetic matrix** (1440/768/390/320 × DE/EN); **0 API writes, 0 native dialogs, 0 console errors, 0 page errors**.
- **Authenticated checks:** footer `Version 2.17.5 · production · main · 98e7c07`; session user/token/profile present; remote storage mode; `GET /api/ris/consents` 200 and `GET /api/ris/applications` 200 (QA account 0 applications, empty state); no stale copy; remote synthetic 2-create MOCEF document → **2 recognized / 0 effective / 2 policy-blocked / 0 conflicting / 0 applied**, 2 policy rows, Apply disabled, remote block copy present, 0 writes; new infographic loaded with 1672×941, responsive containment, loading placeholder + no layout jump (1440 DE), keyboard zoom/reset and fullscreen wired, DE/EN disclosure for German-only graphic; no horizontal overflow.
- **Demo synthetic production checks (32 synthetic applications):** export selection metadata (title, company, status, application date or “Erstellt am”/“Created on”; same-company group distinguishable); full export 32 snapshots → unchanged read-only re-import; no-op comparison filter navigation applies without alertdialog and preserves preview; area switch preserves preview; real dirty import draft guarded with continue preserving draft and discard applying view; **0 native dialogs** (no duplicate confirmation); Career Dashboard source shares all use filtered total 32 (11/10/8/3 core + demo 29/3 distribution), widths/labels/tooltips/notes consistent, explicit unknown-source row, rounding note and legacy/timeline scope labels; no overflow.
- **Filled production-data QA:** QA account has **0 applications**; no authorized suitable filled production data available → **`FILLED_PRODUCTION_DATA_QA=NOT_VERIFIED`** (honestly retained; demo/synthetic and local harness cover loaded-with-data).
- Evidence: `/tmp/opencode/jm-2175-prod-qa-results.json`, `/tmp/opencode/jm-2175-prod-qa-TypW13/` (results + 8 screenshots), `/tmp/opencode/jm-2175-prod-qa6.log`.

## 6. Tag, GitHub Release and lifecycle closure

- Annotated SSH-signed tag `v2.17.5` object `21f0d9d00b8fd1d667a903825b83294e9454927b` on `98e7c0791a98cb0b1207b56a063d57679e5816a2`; push once non-force; GitHub `verified=true`, `reason=valid` at `2026-12-24T09:13:11Z`.
- GitHub Release **`v2.17.5`** id `495874837` / node id `RE_kwDOT3e7cc4djnMV`, title `v2.17.5 — MOCEF and Career Usability Polish (PATCH)`, non-draft/non-prerelease, published `2026-12-24T09:13:38Z`, target `main`, URL `https://github.com/maynowak/mays-jobsearch/releases/tag/v2.17.5`; body from prepared DE/EN notes (`release-notes/2.17.5.md`), synchronized to final RELEASED notes in closure.
- **Lifecycle reconciliation:** evidence `/tmp/opencode/jm-2175-lifecycle-evidence.json`; `check` observed `github-released`, missing `[]`, blocking contradictions `[]` after planned correction; scoped plan `rel-2026-12-24-2-17-5`, plan hash `28c41b2f25a8f1294e676b15ee7e5140b3eb460be48c5f3429d03e34e6591334`, expected HEAD `98e7c079…`; `apply --owner-approved` updated ledger status `released`, approval `approved`, `releaseCommit: 98e7c079…`, `tag: v2.17.5`, `githubRelease: v2.17.5`.
- **Docs-only closure:** branch `docs/rel-2-17-5-closure` from `main @ 98e7c079`; only docs/release-management/release-notes/report/audit/index files changed; no product/API/public/version/security/ruleset/dependency/Consent/Allowlist/RIS/AWS/Terraform change; version remains `2.17.5`; no legacy claim migration. Closure gates: `npm run release:verify` 6/6 PASS, `audit:check` PASS, report-index validation/test PASS, lifecycle check consistent, `git diff --check` PASS; closure PR/merge, automatic Main CI/Production deployment and final R11 recorded in final Commander handoff.

## 7. Residuals and honest limits

- `REVIEW_UNVERIFIED` / `MODEL_UNVERIFIED`: runtime model independence cannot be independently attested; no comparable independent-trust PASS is claimed.
- `FILLED_PRODUCTION_DATA_QA=NOT_VERIFIED`: QA account has 0 applications; demo/local synthetic fixtures cover loaded-with-data; no real data modified.
- Known low-priority notes retained without blanket risk acceptance: informal help trigger, scroll-cue subtlety, static 2.17.4 illustration version constant, UTC date display, harmless `confirmed` parameter name shadow.
- CodeQL #180/#181 open warnings remain untouched, no suppression/dismissal; baseline 21 acknowledged by R11.
- Remote-MOCEF-Apply remains blocked; no product/API/Consent/RIS/AWS/Terraform mutation; no manual deployment/IndexNow.

## DID / DONE / OPEN / BLOCKED

- **DID:** Revalidated R01/R11/Main/PR/signatures/checks; documented owner approval in PR body; updated PR classification (`approved`) and removed Draft; verified exact head/Main and merged exactly once regularly; verified merge parents/tree/signature; observed Main CodeQL/Consent/SEO/IndexNow and automatic Production deployments; ran production validator 19-URL contract; executed owner-manual-login read-only Production QA 17/17 across matrix with 0 API writes; created/pushed signed annotated tag `v2.17.5`; published GitHub Release `v2.17.5`; applied lifecycle reconciliation; updated docs/ledger/notes/report/audit/indexes.
- **DONE:** Release 2.17.5 published and verified; tag and GitHub Release bound to exact merge commit `98e7c079`; Production deployments verified with version 2.17.5; authenticated Production QA PASS (filled production-data QA retained NOT_VERIFIED); lifecycle ledger released/approved; closure docs committed; exact closure PR/Main gates and R11 `COMPLETE / NONE` recorded in final Commander handoff.
- **OPEN:** Final closure docs-only PR merge and post-closure automatic Main CI/Production deployment + final R11 verification (performed after this report commit; see final handoff).
- **BLOCKED:** No Remote-MOCEF-Apply enablement, no product/API/Consent/RIS/AWS/Terraform/security-gate/ruleset change, no alert dismissal/suppression, no manual deployment/IndexNow, no filled production-data claim, no independently attested model claim.
