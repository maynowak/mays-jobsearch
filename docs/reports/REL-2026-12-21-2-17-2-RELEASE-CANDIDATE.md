# REL-2026-12-21-2-17-2 — Release Candidate 2.17.2 (PATCH; PR #177) — MOCEF Insecure Randomness Security Hotfix

| Field | Value |
| --- | --- |
| Release ID | `rel-2026-12-21-2-17-2` |
| Status | **RELEASE CANDIDATE 2.17.2 PREPARED — OWNER FINAL RELEASE APPROVAL PENDING — PR #177 Draft — NO MAIN MERGE / NO TAG / NO GITHUB RELEASE / NO DEPLOYMENT** |
| Version / impact | `2.17.2` (PATCH); Base `2.17.1`; `TARGET_VERSION=2.17.2`, `RELEASE_IMPACT=PATCH`; `2.17.3` not proposed/applied |
| Source commit | `44043ed7838cde5ff8bb900acbe2c74acf9cb682` (`fix(security): replace MOCEF insecure randomness fallback`, signed `G`; Parent `167e6223`) |
| Branch / worktree | `fix/jm-mocef-security-hotfix-01`; isolated worktree `/home/dci-student/projects/mays-opencode-agents/worktrees/mays-jobsearch/jm-mocef-security-hotfix-01` |
| PR | [#177](https://github.com/maynowak/mays-jobsearch/pull/177) — **OPEN/Draft**, base `main` `167e6223ada4e3e09a6527b33f60160351faf223`; real PR number used in release metadata |
| Ledger record | `rel-2026-12-21-2-17-2`: `status: prepared`, `releaseApproval: pending`, `sourceCommit: 44043ed7...`, PR #177 PATCH, trace report this file + auditlog; no `releaseCommit`/`tag`/`githubRelease` |
| DE/EN release notes | `release-notes/2.17.2.md` |
| Owner approval | `PUSH_AND_PREPARE_RELEASE` for exact head `44043ed7838cde5ff8bb900acbe2c74acf9cb682`; final release approval **pending** |
| Commander / Implementer | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214); frontend-developer session `ses_d6715752bffeiT4ALBLVFciPB1`; Security Reviewer Claude Haiku 5.5 session `ses_d670f3ba0ffem68xNcGFmP0iGz` |
| Cost | OpenCode Go included quota; `ALLOW_EXTRA_BILLING=false`; cost `UNKNOWN`; no paid tools/extra billing |

## 1. Release Preparation Scope and Governance

- Controlled preparation only: exact checked hotfix head `44043ed7` pushed to a new branch, Draft PR #177 created, then 2.17.2 release metadata added on this branch. **No main merge, no tag, no GitHub Release, no manual Production deployment, no alert dismissal or scanner/ruleset weakening, no further Math.random refactoring outside hotfix scope.**
- Verified before preparation: remote `main` = `167e6223ada4e3e09a6527b33f60160351faf223`; release `v2.17.1` at `cad80dee...`; tag `v2.17.1` verified; GitHub Release `v2.17.1` non-draft/non-prerelease; Ledger `rel-2026-12-21-2-17-1` released/approved; Production footer `Version 2.17.1 · production · main · 167e622` verified on three hosts (UX-06/route/browser checks PASS, 0 API writes/errors).
- Four HIGH CodeQL alerts #175–#178 (`js/insecure-randomness`, CWE-338) verified open on `refs/heads/main` at `167e6223` (created 13:22:12Z on main analysis `2453354963` at `cad80dee`); alert messages name common source `Math.random()` at `src/lib/mocef/serializer.ts#L52`; API locations are salary paths in `parser.ts:113` / `preview.ts:154,171,434` without random calls; full SARIF dataflow paths unavailable (`artifacts total_count=0`, PR logs unavailable) → scanner mapping detail **UNKNOWN**, not guessed.
- PR-vs-main evidence discrepancy: PR #175 merge-ref analyses had `results_count: 0`; main baseline `75606740` analysis 19 (16 note/3 warning); main `cad80dee` analysis 23 (4 High) created alerts after merge; workflow/ruleset status alone did not expose default-branch open alerts. See §5.

## 2. P1/P2 — Security Hotfix Content (unchanged from hotfix checkpoint `44043ed7`)

- `src/lib/mocef/serializer.ts` (+4/-1): `documentId(prefix)` keeps `crypto.randomUUID()` primary path; fallback now uses existing `secureRandomIdSuffix()` (`src/lib/secureRandomId.ts`, Web Crypto `crypto.getRandomValues`, fail-closed without Web Crypto) instead of `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`.
- Affected values are MOCEF document IDs from four export flows in `src/lib/mocef/export.ts`: `mocef-export`, `mocef-template`, `mocef-changes-template`, `mocef-conflict` (references, not authentication/consent tokens); format/shape and parser acceptance retained; no `Math.random` remains in `src/lib/mocef` product code.
- No schema/parser/preview/fingerprint/conflict/roundtrip logic changes; no dependency/lockfile structure changes; no alert dismissals/suppressions; no consent/AWS/RIS/Cognito/Allowlist or Remote-MOCEF-Apply changes.
- New `src/lib/mocef/serializer.test.ts` (10 tests): source check, UUID primary path, Web Crypto fallback, fail-closed, all four export dataflows including parser/schema roundtrip, salary parser/preview/apply regressions for the four API-located salary paths.

## 3. Product Acceptance Evidence (source hotfix `44043ed7`)

| Check | Result |
| --- | --- |
| Focused tests | **PASS — 14 files / 161 tests** (`serializer`, parser, exchange, exchangeCompleteness, templates, portfolio, previewBinding, MocefImportUx03/04, MocefRoundtrip01B, MocefSessionContinuity, ExchangeImportFlow, DashboardV2.navigationScroll, secureRandomId) |
| Full serial suite | **PASS — 361 test files passed / 3 skipped (364); 4333 tests passed / 5 skipped (4338); 0 failures; 861.10 s** |
| Build | **PASS** (`npm run build`; 2.17.2 after release metadata; only existing chunk-size warning) |
| Synthetic browser roundtrip | **8/8 PASS, 0 API-writes, 0 Page-Errors**: 31-create 32→63/34 drafts, compact list 420/3092px, duplicate reimport 31 blocked, full export 63, portfolio reimport read-only, MOCEF top/collapsed, UX-06 deep-scroll main menu `mainTop=86` |
| Consent regression gate | **PASS — unchanged**: 26 files / 267 tests, 20 R-IDs / 67 markers, 6 Playwright scenarios / 148 checks, 0 failures |
| G1/G4/G9 & Remote-Apply block | Unchanged files and contract tests/full suite green; Remote-MOCEF-Apply remains blocked |
| Independent Security Review | `security-reviewer` Claude Haiku 5.5: **PASS with conditions — no CRITICAL/HIGH blocker**; LOW modulo-36 bias; MEDIUM outside-scope legacy `Math.random` fallbacks (separate follow-up); alert closure requires future main re-analysis |
| Release prep gates | `check-version-consistency` PASS; `check-build-metadata` PASS (2.17.2, sha 44043ed); report/audit/release verification are completed before the signed release checkpoint (see §6) |

## 4. DE/EN Release Notes

Full DE/EN notes: `release-notes/2.17.2.md`. Summary: PATCH release remediates CodeQL HIGH `js/insecure-randomness` #175–#178 by replacing the shared MOCEF `Math.random` document-ID fallback with Web Crypto (`randomUUID` preferred, fail-closed `secureRandomIdSuffix` fallback), preserving MOCEF schema/parser/preview/fingerprints/conflict/roundtrip, consent regression gate, G1/G4/G9 and Remote-MOCEF-Apply block; no new product features, no alert dismissals, no new dependencies.

## 5. P5 — Post-Merge Security Gate Reconciliation

**Confirmed mismatch:** PR merge-ref CodeQL analysis `results_count 0`; main push analysis 23 including 4 High alerts; required workflow checks green; release acceptance had not checked open default-branch alerts after merge. **Mandatory improvement for this and future releases (no Ruleset/Scanner change):**

1. After merge to `main`, wait for the **completed Main CodeQL analysis on the exact merge SHA** (`refs/heads/main`); do not rely on workflow success alone.
2. Query open alerts on `refs/heads/main`; verify alerts **#175–#178 are closed/fixed** by the hotfix.
3. Verify **no new HIGH/CRITICAL alerts on main** versus baseline (expected baseline 19 = 16 note/3 warning; four fixed random alerts must disappear).
4. Only after successful Main security acceptance: create signed tag `v2.17.2` and GitHub Release with DE/EN notes; then account for both automatic Production deployments and verify footers/version/main SHA, Consent/CodeQL/SEO checks and existing required gates.
5. No alert dismissal, no Ruleset/Scanner weakening, no manual Production deployment, no tag/GitHub Release before security acceptance.

## 6. Final Preparation Gates & Exact-HEAD CI

| Gate | Result |
| --- | --- |
| Version / lockfile / changelog / ledger | `2.17.2` in package.json and both lockfile fields; 2.17.2 changelog entry with PR #177 PATCH; ledger `rel-2026-12-21-2-17-2` prepared/pending, sourceCommit `44043ed7`; no releaseCommit/tag/githubRelease |
| Release consistency / metadata / readiness / report index / references / SEO | Pending final index regeneration + `release:verify` before checkpoint commit |
| Audit / report index / diff check | Pending final docs/index update; `report-index.test.mjs` 30/30 target |
| Exact-HEAD CI / CodeQL / Consent / Release Classification / auto Previews | `PENDING_RELEASE_PUSH` — release-preparation commit will be pushed to existing Draft PR #177; no merge/tag/release until Owner final approval; PR head exact SHA and CI/previews to be recorded after push |

## DID / DONE / OPEN / BLOCKED

**DID:** Verified exact main/hotfix head/signatures/release/ledger/production and alerts #175–#178; pushed hotfix commit to branch; created Draft PR #177; prepared 2.17.2 package/lockfile/changelog/ledger/DE-EN notes/report/auditlog; documented post-merge security acceptance plan.

**DONE:** Local security correction and product acceptance preserved; 2.17.2 release candidate prepared with real PR #177; ledger prepared/pending; no product/UX changes beyond reviewed hotfix.

**OPEN:** Final index/release verification and signed checkpoint commit; push release-preparation commit (same Draft PR #177); exact-head CI/Consent/Classification/automatic preview verification; Owner final release approval; post-merge Main CodeQL/re-analysis and alert #175–#178 closure; `2.17.2` tag/GitHub Release/Production deployments only after security acceptance; outside-scope legacy `Math.random` follow-ups and known A04/G2/G3/G5–G8/Remote-Apply/F1/B19/B29/UX06 notes remain.

**BLOCKED:** No main merge, no tag, no GitHub Release, no manual Production deployment, no alert dismissal/scanner weakening, no consent/RIS/Allowlist/AWS/Cognito change, no Remote-MOCEF-Apply enablement, no additional Math.random refactorings outside hotfix scope.
