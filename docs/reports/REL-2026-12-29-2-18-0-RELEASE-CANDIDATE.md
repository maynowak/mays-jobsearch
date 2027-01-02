# REL-2026-12-29-2-18-0 — Release 2.18.0 (MINOR; PR #186, #187, #188, #189) — Release Candidate

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-RELEASE-2.18.0-RECOVERY` |
| Mode | `CONTROLLED_PREPARATION_AND_FEATURE_PUSH` — `OWNER_FINAL_RELEASE_APPROVAL=PENDING` |
| Commander model | `opencode-go/deepseek-v4.1-flash` (task-declared; runtime model independence not independently attested) |
| Cost / quota | OpenCode Go included quota; `ALLOW_EXTRA_BILLING=false`; cost attribution `UNKNOWN` |
| Repository / branch | `maynowak/mays-jobsearch` · `feature/jm-mocef-import-export-completion-01` |
| Base / Main | `main` @ `5ad627eaaf4287553759372afe8165bd567e2f36` — Release 2.17.5; unchanged, not merged |
| PR | [#189](https://github.com/maynowak/mays-jobsearch/pull/189) — Draft/OPEN, base `main`; exact final head and CI/Previews are recorded in the Commander handoff after controlled non-force push |
| Release ID | `rel-2026-12-29-2-18-0` |
| Version / impact | `2.18.0` (MINOR) on base `2.17.5`; existing `package.json` / `package-lock.json` 2.18.0 retained; no second version bump |
| Candidate date | `2026-12-29` (existing combined 2.18.0 candidate block/version state; consolidated on 2027-01-02) |
| Source checkpoint | `fc361a437810587a645ed5551d398b54146e00c8` (signed `test(hr): harden MOCEF E2E evidence and clear CodeQL findings`; product source unchanged; metadata commit follows) |
| Ledger record | `rel-2026-12-29-2-18-0` — `status: prepared`, `releaseApproval: pending`, `baseVersion: 2.17.5`, `version: 2.18.0`, `impact: MINOR`, PRs `#186`, `#187`, `#188`, `#189` each once; no `releaseCommit`, `tag`, `githubRelease` or `productionDeployments` |
| DE/EN release notes | `release-notes/2.18.0.md` — candidate, owner approval pending |
| R01 preflight | `PASS_LOCAL_ONLY` (authorized identity `maynowak <nowakbewerbung@gmail.com>`, no conflicting override) |
| R11 release status | Existing baseline 2.17.5 with baseline 21: `COMPLETE / NONE`; candidate 2.18.0 before publication/Main ledger is expected `UNKNOWN / COLLECT_MISSING_EVIDENCE`; no mutations |
| Status | **RELEASE CANDIDATE 2.18.0 PREPARED — OWNER FINAL RELEASE APPROVAL PENDING — PR #189 DRAFT — NO MAIN MERGE / NO TAG / NO GITHUB RELEASE / NO PRODUCTION DEPLOYMENT** |

## 1. Scope, PR ancestry and release classification

PRs #186, #187 and #188 are open Draft PRs against `main`; their head commits are **ancestors of the PR #189 head** and therefore already contained in the PR #189 branch history. They remain distinct classified PRs and are counted **exactly once** each; no second release or additional version bump is derived from them.

| PR | Head commit | Base | Classification | Ancestry / candidate treatment |
| --- | --- | --- | --- | --- |
| #186 — HR Workspace & Settings | `758b519c581d660a7d70dd8fffdf1ea690f388f5` | `5ad627ea…` | **MINOR** | Ancestor of PR #189 head; counted once as `#186:MINOR`, no separate release/bump |
| #187 — Docs Wave C | `8b4bb7ea4927e98d1c7d15aefd017ba7cfdc365b` | `5ad627ea…` | **NONE** | Ancestor of PR #189 head; counted once as `#187:NONE`, documentation only |
| #188 — Landingpage C00-B | `503e85c31f1606893020c9e745ca04f84d5fdf9d` | `5ad627ea…` | **PATCH** | Ancestor of PR #189 head; counted once as `#188:PATCH` |
| #189 — MOCEF Import/Export W1–W6 | prior head `860a59e68b3f7dffafa33922a4346496bdfda331`; recovery commits follow | `5ad627ea…` | **MINOR** | Integration PR carrying the completed branch; counted once as `#189:MINOR` |

- **Aggregate impact:** highest of `MINOR`, `NONE`, `PATCH`, `MINOR` = **MINOR**; `2.17.5 → 2.18.0`. No duplicate PR entries are stored in the ledger.
- **Existing candidate reconciliation:** the existing `2026-12-29 — HR Workspace, Docs Wave C und Landingpage C00-B` entry (#186/#187/#188) and the D11b `Unreleased — PR #189` entry were consolidated into one dated `2026-12-29 — Release 2.18.0 — HR Workspace, Docs Wave C, Landingpage C00-B und MOCEF Import/Export` entry with #186, #187, #188 and #189 each referenced once. The separate `Unreleased` block was removed so readiness no longer proposes an unintended `2.19.0`.
- **No second version preparation:** `package.json` and both `package-lock.json` version fields remain `2.18.0`; no dependency, lockfile structure or version-bump change was made.
- **No publication claim:** ledger status is `prepared`, `releaseApproval: pending`; no release commit, tag, GitHub Release or production deployment exists for 2.18.0.

## 2. CodeQL triage and minimal E2E test-only remediation

Pre-fix required `CodeQL` check `164739788493` on PR #189 failed with **13 new alerts** (10 high security severity, 2 warnings, 1 note), all in `tests/e2e/**`; no product source (`src/`, `api/`, config) was implicated. No query, suppression, dismissal, ruleset or security-gate change was made.

| Alerts | Count | Rule / severity | Files and locations | Triage and minimal fix |
| --- | ---: | --- | --- | --- |
| #182–#191 | 10 | `js/insecure-temporary-file` — high security severity | `tests/e2e/hr-mocef-w2-export.mjs:285`; `hr-mocef-w2-targeted-correction.mjs:362`; `hr-mocef-w3-import.mjs:378,383`; `hr-mocef-w4-apply.mjs:400,405`; `hr-mocef-w5-integrated.mjs:391,396`; `hr-mocef-w6-release-evidence.mjs:345,350` | Predicable `/tmp/opencode/...` defaults in E2E evidence scripts. Replaced by private `mkdtemp(path.join(tmpdir(), ...))` directories when no explicit evidence env path is configured; directories use mode `0700`, result JSON files use mode `0600`; explicit env override remains supported through resolved paths. No suppression. |
| #193, #194 | 2 | `js/trivial-conditional` — warning | `tests/e2e/hr-mocef-w2-export.mjs:64`; `tests/e2e/jm-hr-workspace-isolation-acceptance-01.mjs:40` | Redundant `if (!ready)` inside loops that only continue when `ready` is false; replaced with unconditional loop delay after non-ready iteration. Behavior preserved. |
| #192 | 1 | `js/unused-local-variable` — note | `tests/e2e/hr-mocef-w4-apply.mjs:188` | Removed unused `expectedJobRequired` assignment; no assertion removed. |

- Changed files are limited to the seven E2E test scripts (the six evidence/export/import harnesses plus the isolation harness); no product, API, package, config, workflow, ruleset, security-gate or trust-anchor change.
- Post-push exact-head CodeQL result and remaining open alert baseline are recorded in the Commander handoff after the non-force feature push.

## 3. Security alerts and baseline (separate review)

- **Current Main:** 21 open code-scanning alerts = **16 note + 5 warning, 0 high/critical, 0 unknown**; matches the existing 2.17.5 R11 baseline 21. Existing alerts were not dismissed or modified.
- **PR #189 pre-fix:** 34 open alerts on the PR scan = 21 inherited from Main + 13 new test-only alerts above. No old alert was reclassified as fixed by this task.
- **2.18.0 candidate baseline:** no new 2.18.0 baseline has been authorized or self-approved by this task. The existing Main baseline 21 is documented separately; after the test-only remediation, the exact PR security status is checked post-push and any residual baseline decision remains an explicit Owner/Security decision.

## 4. Evidence reuse and local verification

- **Full serial Vitest evidence (reused):** OD-W6-05 at `0605410d816da08fe9f753dd7065fdc545121dab` — **408/411 test files passed, 3 skipped; 4894/4899 tests passed, 5 skipped; 0 failures; 754.60 s**.
- **Further validity:** since `0605410d…` the branch only changed release-metadata/documentation files and seven E2E `.mjs` harness scripts. No `src/**`, `api/**`, package/lockfile, build configuration or Vitest-selected test changed; the changed E2E scripts are not selected by Vitest's `*.test.*`/`*.spec.*` pattern. The full-suite evidence therefore remains valid for the unchanged Vitest/product tree; no full-suite rerun is claimed.
- **Local recovery checks:** all seven affected E2E harnesses PASS with private `mkdtemp` evidence dirs (`0700` dirs / `0600` result files): W2 Export 12 viewport/language cells, 10 interaction checks, 8 downloads; W2 Targeted Correction 12 cells, 2 real-shell scenarios, 6 downloads; W3 Import 12 cells, 6 actual W2-generated files, 16 scenarios; W4 Apply 12 cells, 10 scenarios; W5 Integrated 12 DE/EN cells, keyboard apply/cancel, roundtrip, language preservation; W6 Release Evidence 4 DE/EN×320/1440 cells; HR workspace isolation acceptance 320–1440 px, keyboard, DE/EN, no additional API requests. Syntax checks (`node --check`) for all seven modified E2E scripts PASS; `npm run build` PASS; release-management tests **11 files / 253 tests PASS**; `release:verify` **6/6 PASS**; `audit:check` PASS (980 entries, 932 with report, 891 linked, 0 orphans, 0 new findings); report-index validation PASS; `check-pr-classification` PASS; `test:consent-regression` PASS; `git diff --check` PASS. Exact post-push HEAD checks/Previews are recorded in the Commander handoff.
- **Exact-head CI/Previews/QA:** both Vercel Preview deployments and all required checks are verified on the final pushed HEAD and recorded in the Commander handoff. Existing preview/browser evidence at earlier heads is reused only for unchanged product paths; fresh exact-head preview browser QA, R05 human/release review and post-deploy Production QA are not claimed as PASS.

## 5. Open items and missing preparation / QA

- **Owner final release approval:** `PENDING` — PR #189 remains Draft; no Main merge, tag, GitHub Release or Production deployment.
- **R05 / independent release review:** W3–W6 independent technical review is `FINDINGS — 2 LOW, 0 BLOCKER`; the release-level R05 human reviewer/exception recorded in the integration preparation is `WAITING_FOR_OWNER` / reviewer `UNASSIGNED` and remains open.
- **Exact-head verification:** final pushed HEAD CI, CodeQL/security status and both Vercel Previews are reported in the Commander handoff; any missing required check is a stop condition.
- **Manual accessibility:** manual screenreader `NOT_RUN`; `WCAG_CONFORMANCE NOT_CLAIMED`.
- **Product boundary residuals:** `MOCEF-GAP-05` remains **OPEN**; derived `HR-REQ`, `HR-NW`, `HR-INT`, `HR-APP`, `HR-REP` remain `NICHT ÜBERNEHMBAR`; HR/MOCEF data remains local and in-memory only; no backend, persistence, RIS, AWS or Terraform change.
- **Production QA:** not executed because no Production deployment is authorized; post-deploy QA remains a separate gate after any future Owner release approval.

## 6. Rollback path

- **Current state:** no merge/deployment/release occurred. Production remains on Main `5ad627ea…` (2.17.5) with known-good Vercel Production deployments: `mays-jobsearch` `https://mays-jobsearch-gij5ejlnm-maymilly.vercel.app` (deployment `8817020370`) and `mays-job-matcher` `https://mays-job-matcher-66hpcoi5s-maymilly.vercel.app` (deployment `8817039368`).
- **Before any future merge:** PR #189 stays Draft; corrections are new signed commits on the feature branch; no force-push, no branch deletion, no history rewrite.
- **If a later Owner-approved merge causes a defect:** owner-approved regular Vercel rollback/promote to the known-good 2.17.5 deployments, or a reviewed regular revert PR on `main`; no tag move, no force-push, no deletion of the feature branch or preserved evidence worktrees. Release ledger closure/tag remains a separate post-release step.

## DID / DONE / OPEN / BLOCKED

- **DID:** Verified PR refs, ancestry and classifications #186–#189; triaged and fixed the 13 test-only CodeQL findings; consolidated the 2.18.0 changelog; prepared the 2.18.0 ledger record, candidate report and DE/EN release notes; retained existing 2.18.0 version without a second bump; verified reused full-suite applicability; ran relevant recovery checks; documented R01/R11/security baseline and rollback path.
- **DONE:** Release candidate metadata is consistent on the feature branch under `rel-2026-12-29-2-18-0` (`prepared`, `pending`); PR #189 remains Draft; no publication action performed.
- **OPEN:** Owner final release approval; exact post-push checks/Previews verification in Commander handoff; R05 human/release review; optional preview/exact-head QA; `MOCEF-GAP-05`; manual screenreader/WCAG review; any future production QA.
- **BLOCKED:** No Main merge, tag, GitHub Release, Production deployment or security-gate/ruleset/baseline change; no self-approval of a 2.18.0 security baseline. Final merge/release remains **NO-GO until Owner final release gate and remaining release review/QA decisions are satisfied**.
