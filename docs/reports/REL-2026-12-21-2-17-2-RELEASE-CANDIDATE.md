# REL-2026-12-21-2-17-2 — Release 2.17.2 (PATCH; PR #178) — MOCEF Insecure Randomness Security Hotfix (Signed Replacement for PR #177)

| Field | Value |
| --- | --- |
| Release ID | `rel-2026-12-21-2-17-2` |
| Status | **RELEASED — PR #178 REGULARLY MERGED — SIGNED TAG v2.17.2 — GITHUB RELEASE PUBLISHED — PRODUCTION VERIFIED — LIFECYCLE CLOSURE IN CONTROLLED DOCS-ONLY PR** |
| Version / impact | `2.17.2` (PATCH); Base `2.17.1`; `TARGET_VERSION=2.17.2`, `RELEASE_IMPACT=PATCH`; `2.17.3` not proposed/applied |
| Source commit | `d16e8c1bad6400e3c04862184d64ab3676774e81` (`fix(security): replace MOCEF insecure randomness fallback`, local SSH signature `G`; GitHub `verified=true`, `reason=valid`; Parent `167e6223`) |
| Release commit | `ed503a59624c348dec68345f5128f2c4bc70db88` (`Merge pull request #178: 2.17.2 MOCEF insecure randomness security hotfix (PATCH)`, parents `167e6223` + `f9d36c91`, tree `d5c53941…` identical to PR head, GitHub PGP signature `verified=true`, `reason=valid`) |
| Tree | `d5c53941b89be18ee0cdc47a7a553c47c488da68` (PR head); product tree of `d16e8c1b` = `99005ee6c201bf718e4e122b433721b05256e3c9`, full-tree identical to accepted product checkpoint `44043ed7` (full diff 0, `src/` diff 0) |
| Branch / worktree | Feature branch `fix/jm-mocef-security-hotfix-01-signed` preserved at `f9d36c91`; closure branch `docs/rel-2-17-2-closure` (docs-only) |
| PR | [#178](https://github.com/maynowak/mays-jobsearch/pull/178) — **MERGED** regularly at exact head `f9d36c91`; base `main` updated to `ed503a59`; historical superseded Draft PR #177 closed as replaced with branch/commits preserved |
| Tag / GitHub Release | Annotated SSH-signed tag `v2.17.2` object `40f0d56a8efea9de4dc0affb5b30b2b15f942c0f` on release commit `ed503a59` (local `verify-tag` Good; GitHub `verified=true`, `reason=valid`); GitHub Release `v2.17.2` id `491459791` published `2026-12-21T15:54:02Z` (non-draft/non-prerelease) |
| Ledger record | `rel-2026-12-21-2-17-2`: `status: released`, `releaseApproval: approved`, `sourceCommit: d16e8c1b…`, `releaseCommit: ed503a59624c348dec68345f5128f2c4bc70db88`, `tag: v2.17.2`, `githubRelease: v2.17.2`, PR #178 PATCH with provenance note to #177; trace report this file + closure auditlog entry |
| DE/EN release notes | `release-notes/2.17.2.md` (status updated to RELEASED in closure PR) |
| Owner approval | `OWNER_FINAL_RELEASE_APPROVAL: APPROVED_FOR_EXACT_HEAD_f9d36c91db1ef9af3517bf66e53e46578b13a76c` for PR #178, Main `167e6223`, target `2.17.2` PATCH, `ALLOW_EXTRA_BILLING=false`; documented in PR #178 without head change |
| Task authorization | `JM-MOCEF-SECURITY-HOTFIX-01-SIGNATURE-RECOVERY` + final release execution on exact head `f9d36c91`; no further product changes |
| Commander / Implementer | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214); implementation support retained from hotfix frontend-developer session `ses_d6715752bffeiT4ALBLVFciPB1`; Security Reviewer Claude Haiku 5.5 session `ses_d670f3ba0ffem68xNcGFmP0iGz` |
| Cost | OpenCode Go included quota; `ALLOW_EXTRA_BILLING=false`; cost `UNKNOWN`; no paid tools/extra billing |

## 1. Release Scope and Governance

- Controlled final release execution for exact owner-approved head `f9d36c91`: regular head-locked merge, mandatory Main CodeQL security acceptance on the exact merge SHA, automatic Production verification, signed tag `v2.17.2`, GitHub Release `v2.17.2`, and docs-only lifecycle closure with ledger/report/auditlog/index updates.
- **No further product changes**, no ruleset/scanner weakening, no alert dismissal/suppression, no force-push or history rewrite, no signature/ruleset bypass, no Consent/RIS/Allowlist/AWS/Cognito mutation, no Remote-MOCEF-Apply enablement, and no manual Production deployment.
- Verified before final execution: remote `main` = `167e6223`; PR #178 exact head `f9d36c91`; both replacement commits GitHub-verified (`verified=true`, `reason=valid`); required checks green; Ruleset `main-production-protection` unchanged with `required_signatures` and strict required checks (`CodeQL`, `CodeQL Analysis (javascript-typescript, none)`, `PR release classification`, `Consent regression gate`).

## 2. Signature Recovery, Replacement Branch and Historical Provenance

- **Observed blocker (resolved):** local `%G?=G` for old commits `44043ed7` and `37c6f108` did not match GitHub verification (`verified=false`, `reason=no_user`) because `/home/dci-student/projects/Mays-Jobsearch/.git/config` overrode identity to `Mays Commander <mays-commander@localhost>`.
- **Authorized identity used:** `maynowak <nowakbewerbung@gmail.com>` with registered SSH key `/home/dci-student/.ssh/id_ed25519.pub`, `gpg.format=ssh`, `commit.gpgsign=true`; explicit per-commit author/committer identity; no repository config/ruleset weakening.
- **Replacement product commit `d16e8c1b`:** tree identical to accepted `44043ed7` (`99005ee6…`), parent `167e6223`, GitHub `verified=true`/`reason=valid`.
- **Release metadata commit `f9d36c91`:** parent `d16e8c1b`, GitHub `verified=true`/`reason=valid`; 2.17.2 metadata aligned to PR #178 and source commit `d16e8c1b`, with provenance to superseded Draft PR #177.
- **Historical provenance preserved:** old branch `fix/jm-mocef-security-hotfix-01` and commits `44043ed7`/`37c6f108` remain remote; local docs-closure `707503e9` in the old worktree remains untouched; PR #177 was closed as superseded with warning banner and comment `7917002087`; no deletion/force-push/history rewrite.

## 3. P1/P2 — Security Hotfix Content (unchanged from accepted product checkpoint `44043ed7`)

- `src/lib/mocef/serializer.ts` (+4/-1): `documentId(prefix)` keeps `crypto.randomUUID()` primary path; fallback uses existing `secureRandomIdSuffix()` (`src/lib/secureRandomId.ts`, Web Crypto `crypto.getRandomValues`, fail-closed without Web Crypto) instead of `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`.
- Affected values are MOCEF document IDs from four export flows (`mocef-export`, `mocef-template`, `mocef-changes-template`, `mocef-conflict`); references, not authentication/consent tokens; format/shape and parser acceptance retained; no `Math.random` remains in `src/lib/mocef` product code.
- No schema/parser/preview/fingerprint/conflict/roundtrip logic changes; no dependency/lockfile structure changes; no alert dismissals/suppressions; no consent/AWS/RIS/Cognito/Allowlist or Remote-MOCEF-Apply changes.
- New `src/lib/mocef/serializer.test.ts` (10 tests): source check, UUID primary path, Web Crypto fallback, fail-closed, all four export dataflows incl. parser/schema roundtrip, salary parser/preview/apply regressions.

## 4. Product Acceptance Evidence (preserved; replacement tree identical)

| Check | Result |
| --- | --- |
| Replacement tree equality | **PASS** — `d16e8c1b` tree = `44043ed7` tree `99005ee6…`; full diff 0; `src/` diff 0 |
| Focused tests on replacement commit | **PASS — `npx vitest run src/lib/mocef/serializer.test.ts`: 1 file / 10 tests** on `d16e8c1b`; accepted hotfix focused evidence 14 files / 161 tests remains applicable |
| Full suite (accepted `44043ed7`) | **PASS — `npm test`: 361 files passed / 3 skipped (364); 4333 tests passed / 5 skipped (4338); 0 failures; 861.10 s** |
| Build | **PASS** (`npm run build`, version `2.17.2`, only existing chunk-size warning); exact-head release classification also ran production build successfully |
| Synthetic browser roundtrip (accepted `44043ed7`) | **8/8 PASS, 0 API-writes, 0 Page-Errors**: 31-create 32→63/34 drafts, duplicate reimport 31 blocked, portfolio reimport read-only, MOCEF top/collapsed, UX-06 `mainTop=86` |
| Consent regression gate | **PASS** — accepted evidence 26 files / 267 tests, 20 R-IDs / 67 markers, 6 Playwright scenarios / 148 checks; exact-head PR run `50836731845` PASS 1m34s and Main merge run `50837160071` PASS |
| G1/G4/G9 & Remote-Apply block | Unchanged files and contract tests green; Remote-MOCEF-Apply remains blocked |
| Independent Security Review | `security-reviewer` Claude Haiku 5.5: **PASS with conditions — no CRITICAL/HIGH blocker**; LOW modulo-36 bias; MEDIUM outside-scope legacy `Math.random` fallbacks (separate follow-up) |

## 5. Mandatory Main-CodeQL Security Gate — PASSED on exact merge SHA

| Gate | Result |
| --- | --- |
| Main CodeQL workflow | `CodeQL Security Analysis` run `50837160131` **success** (job `156899406588`, 6m0s) on exact merge SHA `ed503a59624c348dec68345f5128f2c4bc70db88` |
| Completed analysis evidence | Main analysis id `2454558905`, commit `ed503a59`, ref `refs/heads/main`, created `2026-12-21T15:49:02Z`, `results_count: 19`, `rules_count: 201` (baseline `75606740` had 19; `167e6223` had 23 including 4 HIGH) |
| Alerts #175–#178 | **ALL `fixed`** — #175 `parser.ts:113`; #176 `preview.ts:154`; #177 `preview.ts:171`; #178 `preview.ts:434`; updated `2026-12-21T15:49:02Z`; `dismissed_at=null`, `dismissed_by=null`, `dismissed_reason=null` |
| Open alerts on Main | **19 total = 16 note + 3 warning; 0 HIGH; 0 CRITICAL**; baseline 19 accounted for; no new HIGH/CRITICAL findings |
| Dismissals / bypass | `code-scanning/alerts?state=dismissed` = **0**; no dismissals, no scanner/ruleset change, no bypass; workflow success was not used as sole evidence |

## 6. Main Gates and Automatic Production Verification

| Gate | Result |
| --- | --- |
| Main Consent regression gate | Run `50837160071` **success** (job `156899406462`, created 15:43:02Z, updated 15:44:31Z) |
| Main SEO gates | Run `50837160716` **success** (job `156899408172`), `SEO build artifacts` success 15:44:04Z |
| Main CodeQL / IndexNow | CodeQL run `50837160131` success; automatic IndexNow deployment_status run `50837575164` **success** (job `156900851792`, 15:45:34Z; prior duplicate event run `50837371933` skipped; no manual submission) |
| Automatic Production deployments | Both **SUCCESS**: `Production – mays-jobsearch` GitHub Deployment `8731368594` (15:44:03Z, `https://mays-jobsearch-ni7mw68wy-maymilly.vercel.app`); `Production – mays-job-matcher` GitHub Deployment `8731393670` (15:45:03Z, `https://mays-job-matcher-ofy8iktpv-maymilly.vercel.app`); Vercel bot automatic, no manual deployment |
| Production footers | **`Version 2.17.2 · production · main · ed503a5`** verified in real browser on `https://www.mays-job-matcher.app/`, `https://mays-jobsearch.vercel.app/`, `https://mays-job-matcher.vercel.app/` (HTTP 200, 0 Page-Errors) |
| Production-Browser-Smoke (synthetic, 0 API-Writes) | **14/14 PASS, 0 API-Writes/Page-Errors** (`/tmp/opencode/rel272-prod-browser.log`): MOCEF top/default collapsed; 31-Create preview Neu:31/32→63; apply 31 neu/0 aktualisiert → 63 snapshots/34 drafts; full export 63; identical reimport blocks 31 duplicates; unchanged portfolio reimport read-only; Desktop deep scroll → Einstellungen `mainTop=86`, nav switch Bewerbungen `mainTop=86`; Mobile deep scroll → Einstellungen `mainTop=84`, active settings, no overflow; 10 public core routes HTTP 200; `/profil` `noindex,nofollow` |
| Consent/RIS/Allowlist stability | Consent regression preserved; no Consent/RIS/Allowlist mutation; Remote-MOCEF-Apply remains blocked; no production API writes |

## 7. Owner Approval, Draft Removal and Head-Locked Merge

- Owner approval `APPROVED_FOR_EXACT_HEAD_f9d36c91db1ef9af3517bf66e53e46578b13a76c` documented in PR #178 body without changing head; body-update Release classification run `50836487730` **success** (52s, job `156897058892`).
- Draft removed; ready-for-review triggered Consent regression gate run `50836731845` **success** (1m34s, job `156897897028`); exact head still `f9d36c91`; required checks PASS; `mergeStateStatus=CLEAN`, `mergeable=MERGEABLE`.
- Exactly one regular merge via GitHub API with head lock `sha=f9d36c91db1ef9af3517bf66e53e46578b13a76c`, `merge_method=merge`; PR #178 **MERGED** at `2026-12-21T15:43:00Z`; merge commit `ed503a59624c348dec68345f5128f2c4bc70db88`; parents exactly `167e6223` + `f9d36c91`; tree `d5c53941…` identical to PR head; GitHub PGP signature `verified=true`, `reason=valid`; `origin/main` = `ed503a59`; feature branch preserved at `f9d36c91`.

## 8. Signed Tag, GitHub Release and DE/EN Notes

- Annotated SSH-signed tag **`v2.17.2`** object `40f0d56a8efea9de4dc0affb5b30b2b15f942c0f` on release commit `ed503a59624c348dec68345f5128f2c4bc70db88`; tagger `maynowak <nowakbewerbung@gmail.com>`; local `git verify-tag` Good signature; GitHub `verified=true`, `reason=valid`, `verified_at=2026-12-21T15:54:00Z`; pushed once.
- GitHub Release **`v2.17.2`** id `491459791`, non-draft/non-prerelease, published `2026-12-21T15:54:02Z`, URL `https://github.com/maynowak/mays-jobsearch/releases/tag/v2.17.2`, body from DE/EN `release-notes/2.17.2.md` (4937 chars); closure updates notes status to `RELEASED`.
- Release notes summarize the PATCH remediation of CodeQL HIGH `js/insecure-randomness` #175–#178, Web Crypto fix, preserved MOCEF schema/parser/preview/fingerprints/conflict/roundtrip, consent regression gate, G1/G4/G9 and Remote-MOCEF-Apply block; no new product features, no dismissals, no new dependencies; provenance to superseded Draft PR #177 preserved.

## 9. Workspace Signing Preflight — Follow-up Action Item

- **Follow-up ID:** `JM-WORKSPACE-SIGNING-PREFLIGHT-01` documented in report/auditlog/PR body; no ruleset/config weakening.
- **Required future preflight:** verify effective Git config with provenance, authorized GitHub-verified identity, registered SSH signing key, and after controlled push GitHub `verified=true`/`reason=valid` for every new commit before release metadata; STOP on `no_user`/false or mismatch. Preserve old branch/commits; never force-push or bypass rulesets.

## DID / DONE / OPEN / BLOCKED

**DID:** Re-verified exact head/signatures/required checks; documented Owner approval; removed Draft; performed one regular head-locked merge; verified merge signature/parents/tree/`origin/main`; waited for mandatory Main CodeQL analysis on exact merge SHA and verified alerts #175–#178 fixed with 0 open HIGH/CRITICAL and baseline 19; verified automatic Production deployments, footers and synthetic Production browser smoke; verified Consent/SEO/CodeQL/IndexNow Main gates; created and pushed signed tag `v2.17.2`; published GitHub Release `v2.17.2`; updated ledger/changelog/report/auditlog/indexes in docs-only lifecycle closure PR.

**DONE:** Release 2.17.2 published; all four HIGH alerts fixed; Main security and Production verified; Consent regression preserved; ledger released/approved with releaseCommit/tag/githubRelease bound; historical provenance to PR #177 preserved; workspace signing preflight follow-up documented.

**OPEN:** Final Main-CodeQL and Production verification after lifecycle-closure PR merge (recorded in the final Commander handoff); known non-blocking follow-ups: `JM-WORKSPACE-SIGNING-PREFLIGHT-01`, modulo-36 LOW bias, other legacy `Math.random` fallbacks outside `src/lib/mocef`, A04 `MISSING`, G2/G3/G5–G8 separately open, Remote-MOCEF-Apply blocked, F1/B19/B29/UX-06 notes; no blanket risk acceptance.

**BLOCKED:** No further product changes, no ruleset/scanner weakening, no alert dismissal, no Consent/RIS/Allowlist/AWS/Cognito mutation, no Remote-MOCEF-Apply enablement, no force-push/history rewrite, no manual Production deployment; old PR #177 branch/commit deletion without separate Owner approval remains blocked.
