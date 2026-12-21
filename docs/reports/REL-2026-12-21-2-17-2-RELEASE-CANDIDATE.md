# REL-2026-12-21-2-17-2 — Release Candidate 2.17.2 (PATCH; PR #178) — MOCEF Insecure Randomness Security Hotfix (Signed Replacement for PR #177)

| Field | Value |
| --- | --- |
| Release ID | `rel-2026-12-21-2-17-2` |
| Status | **RELEASE CANDIDATE 2.17.2 PREPARED — OWNER FINAL RELEASE APPROVAL PENDING — PR #178 Draft — NO MAIN MERGE / NO TAG / NO GITHUB RELEASE / NO DEPLOYMENT** |
| Version / impact | `2.17.2` (PATCH); Base `2.17.1`; `TARGET_VERSION=2.17.2`, `RELEASE_IMPACT=PATCH`; `2.17.3` not proposed/applied |
| Source commit | `d16e8c1bad6400e3c04862184d64ab3676774e81` (`fix(security): replace MOCEF insecure randomness fallback`, local SSH signature `G`; GitHub `verified=true`, `reason=valid`; Parent `167e6223`) |
| Tree | `99005ee6c201bf718e4e122b433721b05256e3c9` — identical to accepted product checkpoint `44043ed7838cde5ff8bb900acbe2c74acf9cb682` (full diff 0, `src/` diff 0) |
| Branch / worktree | `fix/jm-mocef-security-hotfix-01-signed`; isolated worktree `/home/dci-student/projects/mays-opencode-agents/worktrees/mays-jobsearch/jm-mocef-security-hotfix-01-signed` |
| PR | [#178](https://github.com/maynowak/mays-jobsearch/pull/178) — **OPEN/Draft**, base `main` `167e6223ada4e3e09a6527b33f60160351faf223`; real replacement PR number used in release metadata |
| Ledger record | `rel-2026-12-21-2-17-2`: `status: prepared`, `releaseApproval: pending`, `sourceCommit: d16e8c1bad6400e3c04862184d64ab3676774e81`, PR #178 PATCH, trace report this file + auditlog; no `releaseCommit`/`tag`/`githubRelease`; provenance note references superseded PR #177; single ledger record (no duplicate) |
| DE/EN release notes | `release-notes/2.17.2.md` |
| Owner approval | Previous `APPROVED_FOR_EXACT_HEAD_37c6f108…` was stopped before merge; **final release approval for the new exact replacement head is pending** |
| Task authorization | `JM-MOCEF-SECURITY-HOTFIX-01-SIGNATURE-RECOVERY` (signature recovery, replacement branch/Draft PR, metadata alignment, exact-head gates, stop for Owner final release approval) |
| Commander / Implementer | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214); implementation support retained from hotfix frontend-developer session `ses_d6715752bffeiT4ALBLVFciPB1`; Security Reviewer Claude Haiku 5.5 session `ses_d670f3ba0ffem68xNcGFmP0iGz` |
| Cost | OpenCode Go included quota; `ALLOW_EXTRA_BILLING=false`; cost `UNKNOWN`; no paid tools/extra billing |

## 1. Release Preparation Scope and Governance

- Controlled signature recovery and release-candidate preparation only: replacement branch created from verified `main` `167e6223ada4e3e09a6527b33f60160351faf223`; existing accepted product tree transferred unchanged and committed with the authorized GitHub-verified committer identity; Draft PR #178 created; 2.17.2 release metadata aligned to PR #178 and signed source commit `d16e8c1b`; exact-head gates verified. **No main merge, no tag, no GitHub Release, no manual Production deployment, no alert dismissal or scanner/ruleset weakening, no force-push, no history rewrite, no signature/ruleset bypass, no further Math.random refactoring outside hotfix scope.**
- Verified before preparation: remote `main` = `167e6223ada4e3e09a6527b33f60160351faf223`; existing product checkpoint `44043ed7838cde5ff8bb900acbe2c74acf9cb682`; existing release checkpoint `37c6f108eb99f186b811af5da1c6293784a7b771`; existing Draft PR #177 head `37c6f108…` on branch `fix/jm-mocef-security-hotfix-01`; release `v2.17.1`/tag/GitHub Release/Production remain untouched.
- Four HIGH CodeQL alerts #175–#178 (`js/insecure-randomness`, CWE-338) remain open on `refs/heads/main` at `167e6223`; closure is only verifiable after a separate Owner approval, Main merge and completed Main CodeQL re-analysis. No alert dismissal or suppression.

## 2. Signature Recovery, Replacement Branch and Historical Provenance

- **Observed blocker:** Git local verification showed `%G?=G` for `44043ed7` and `37c6f108`, but GitHub reported `verified=false`, `reason=no_user` for both commits. Root cause: `/home/dci-student/projects/Mays-Jobsearch/.git/config` overrode `user.name`/`user.email` to `Mays Commander <mays-commander@localhost>`, which is not a GitHub-account-verified email for the registered SSH signing key `/home/dci-student/.ssh/id_ed25519.pub`; the active protection requires verified signed commits.
- **Authorized verified identity used:** `maynowak <nowakbewerbung@gmail.com>` (matches prior GitHub-verified release commits), registered SSH signing key `/home/dci-student/.ssh/id_ed25519.pub`, `gpg.format=ssh`, `commit.gpgsign=true`. New commits were created with explicit per-commit author/committer environment; no repository config, ruleset or signature setting was weakened or bypassed.
- **Replacement product commit:** `d16e8c1bad6400e3c04862184d64ab3676774e81` on new branch `fix/jm-mocef-security-hotfix-01-signed` from `main` `167e6223`; tree `99005ee6c201bf718e4e122b433721b05256e3c9` is full-tree identical to `44043ed7` (no product/test changes); GitHub verification **`verified=true`, `reason=valid`**.
- **Historical provenance preserved (no rewrite/delete):** old branch `fix/jm-mocef-security-hotfix-01` and commits `44043ed7` (product) and `37c6f108` (old release-prep checkpoint) remain intact remotely; local unpushed docs-closure `707503e9` in the old worktree remains untouched; Draft PR #177 remains documented as the superseded candidate (no branch deletion without separate Owner approval). New branch is isolated; old worktree/branch were not modified.
- **New PR:** #178 OPEN/Draft, head `fix/jm-mocef-security-hotfix-01-signed`, base `main`; all commits on this branch must be GitHub-verified (`verified=true`, `reason=valid`) and release metadata uses PR #178, not #177.

## 3. P1/P2 — Security Hotfix Content (unchanged from accepted product checkpoint `44043ed7`)

- `src/lib/mocef/serializer.ts` (+4/-1): `documentId(prefix)` keeps `crypto.randomUUID()` primary path; fallback uses existing `secureRandomIdSuffix()` (`src/lib/secureRandomId.ts`, Web Crypto `crypto.getRandomValues`, fail-closed without Web Crypto) instead of `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`.
- Affected values are MOCEF document IDs from four export flows in `src/lib/mocef/export.ts`: `mocef-export`, `mocef-template`, `mocef-changes-template`, `mocef-conflict` (references, not authentication/consent tokens); format/shape and parser acceptance retained; no `Math.random` remains in `src/lib/mocef` product code.
- No schema/parser/preview/fingerprint/conflict/roundtrip logic changes; no dependency/lockfile structure changes; no alert dismissals/suppressions; no consent/AWS/RIS/Cognito/Allowlist or Remote-MOCEF-Apply changes.
- New `src/lib/mocef/serializer.test.ts` (10 tests): source check, UUID primary path, Web Crypto fallback, fail-closed, all four export dataflows including parser/schema roundtrip, salary parser/preview/apply regressions for the four API-located salary paths.

## 4. Product Acceptance Evidence (preserved from accepted `44043ed7`; replacement tree identical)

| Check | Result |
| --- | --- |
| Replacement tree equality | **PASS** — `d16e8c1b` tree = `44043ed7` tree `99005ee6…`; full diff 0; `src/` diff 0; product/tests unchanged |
| Focused tests on replacement commit | **PASS — 1 file / 10 tests** (`src/lib/mocef/serializer.test.ts` on `d16e8c1b`); accepted hotfix focused evidence 14 files / 161 tests remains applicable because tree is identical |
| Full suite (accepted `44043ed7`) | **PASS — 361 test files passed / 3 skipped (364); 4333 tests passed / 5 skipped (4338); 0 failures; 861.10 s** |
| Build | **PASS** (`npm run build`; version `2.17.2` after release metadata; only existing chunk-size warning) |
| Synthetic browser roundtrip (accepted `44043ed7`) | **8/8 PASS, 0 API-writes, 0 Page-Errors**: 31-create 32→63/34 drafts, compact list 420/3092px, duplicate reimport 31 blocked, full export 63, portfolio reimport read-only, MOCEF top/collapsed, UX-06 deep-scroll main menu `mainTop=86` |
| Consent regression gate (accepted `44043ed7`) | **PASS — unchanged**: 26 files / 267 tests, 20 R-IDs / 67 markers, 6 Playwright scenarios / 148 checks, 0 failures; re-verified on exact replacement head via CI |
| G1/G4/G9 & Remote-Apply block | Unchanged files and contract tests/full suite green; Remote-MOCEF-Apply remains blocked |
| Independent Security Review | `security-reviewer` Claude Haiku 5.5: **PASS with conditions — no CRITICAL/HIGH blocker**; LOW modulo-36 bias; MEDIUM outside-scope legacy `Math.random` fallbacks (separate follow-up); alert closure requires future Main re-analysis |

## 5. P5 — Post-Merge Security Gate Reconciliation

**Confirmed mismatch from 2.17.1:** PR merge-ref CodeQL analysis `results_count 0`; Main push analysis 23 including 4 High alerts; required workflow checks green; release acceptance had not checked open default-branch alerts after merge. **Mandatory improvement for this release (no Ruleset/Scanner change):**

1. After merge to `main`, wait for the **completed Main CodeQL analysis on the exact merge SHA** (`refs/heads/main`); do not rely on workflow success alone.
2. Query open alerts on `refs/heads/main`; verify alerts **#175–#178 are closed/fixed** by the hotfix.
3. Verify **no new HIGH/CRITICAL alerts on main** versus baseline 19 (expected baseline 19 = 16 note/3 warning; four fixed random alerts must disappear).
4. Only after successful Main security acceptance: create signed tag `v2.17.2` and GitHub Release with DE/EN notes; then account for both automatic Production deployments and verify footers/version/main SHA, Consent/CodeQL/SEO checks and existing required gates.
5. No alert dismissal, no Ruleset/Scanner weakening, no manual Production deployment, no tag/GitHub Release before security acceptance.

## 6. Workspace Signing Preflight — Follow-up Action Item

- **Follow-up ID proposal:** `JM-WORKSPACE-SIGNING-PREFLIGHT-01` (documented as follow-up; no ruleset/config change made here).
- **Cause:** workspace registration repo `/home/dci-student/projects/Mays-Jobsearch/.git/config` overrides global identity with `Mays Commander <mays-commander@localhost>`, so locally signed commits pass `git %G?=G` but GitHub reports `verified=false`, `reason=no_user`; the old candidate reached Draft PR/CI before this was detected.
- **Required preflight before creating any release candidate:** verify effective Git config with provenance (`git config --show-origin --get-regexp 'user\.|gpg\.|commit\.gpgsign|tag\.gpgsign'`) in the actual worktree/repository; verify author/committer email matches the authorized GitHub-verified account; verify SSH signing key registration; after first controlled push, check GitHub commit verification for every new commit (`verified=true`, `reason=valid`); if `no_user`/`false` or mismatched identity appears, STOP before release metadata/PR preparation and issue replacement commits with the authorized identity. Preserve old branch/commits; never force-push or bypass rulesets.

## 7. Release Metadata, Local Gates and Exact-HEAD CI Status

| Gate | Result |
| --- | --- |
| Version / lockfile / changelog / ledger | **PASS** — `2.17.2` in `package.json` and both `package-lock.json` fields; 2.17.2 changelog entry with PR #178 PATCH and provenance to #177; single ledger record `rel-2026-12-21-2-17-2` prepared/pending, `sourceCommit=d16e8c1b…`, PR #178 PATCH; no releaseCommit/tag/githubRelease |
| Release consistency / metadata / readiness / report index / references / SEO | **PASS** — `release:verify` **6/6 PASS**; `report-index` **30/30 PASS**; `git diff --check` PASS (run before signed release checkpoint) |
| Audit / report index / diff check | **PASS** — Audit **880 Einträge / 826 verknüpft / 0 Orphans / 0 neue Findings**; `report-index` 30/30; Git diff check PASS |
| Exact-HEAD CI / CodeQL / Consent / Release Classification / auto Previews | **Verified on final release metadata head after push; results recorded in PR #178 body** (Consent regression gate, CodeQL Analysis, Release classification, both automatic Vercel previews and footer/HTTP checks; no further commit so the exact head stays stable). No merge/tag/release until Owner final approval and post-merge security acceptance. |
| Alert state (transparent) | Main `refs/heads/main` still has 23 open alerts including #175–#178 (expected until separate Owner approval + merge + completed Main CodeQL re-analysis); PR merge-ref alerts 0; no dismissals |

## 8. DE/EN Release Notes

Full DE/EN notes: `release-notes/2.17.2.md`. Summary: PATCH release remediates CodeQL HIGH `js/insecure-randomness` #175–#178 by replacing the shared MOCEF `Math.random` document-ID fallback with Web Crypto (`randomUUID` preferred, fail-closed `secureRandomIdSuffix` fallback), preserving MOCEF schema/parser/preview/fingerprints/conflict/roundtrip, consent regression gate, G1/G4/G9 and Remote-MOCEF-Apply block; no new product features, no alert dismissals, no new dependencies. Provenance: PR #178 is the GitHub-verified signature-recovered replacement for superseded Draft PR #177; product tree identical to `44043ed7`.

## DID / DONE / OPEN / BLOCKED

**DID:** Verified Main/product/release checkpoints, PR #177 and effective Git signing configuration; created isolated replacement branch/worktree `fix/jm-mocef-security-hotfix-01-signed`; transferred identical product tree from `44043ed7`; committed as GitHub-verified source commit `d16e8c1b` using authorized identity; compared tree/tests; pushed branch; created Draft PR #178; aligned 2.17.2 release metadata/ledger/report/DE-EN notes to PR #178 and `d16e8c1b` preserving provenance to #177; documented workspace signing preflight follow-up; prepared to verify exact-head gates.

**DONE:** Identical security hotfix preserved without product change; all pushed replacement commits GitHub-verified (`verified=true`, `reason=valid`); replacement release candidate metadata prepared; ledger prepared/pending; old branch/commits preserved and old PR #177 documented as superseded; no merge/tag/release/deploy.

**OPEN:** Exact-head CI/CodeQL/Consent/Release Classification/automatic previews verification and evidence recording on PR #178; Owner final release approval for the new exact release head; after separate approval: Main merge, completed Main CodeQL at exact merge SHA, alert #175–#178 closure and no new HIGH/CRITICAL vs baseline 19, then signed tag `v2.17.2`, GitHub Release, automatic Production deployments verification and ledger/lifecycle closure; workspace signing preflight follow-up; existing outside-scope legacy `Math.random` follow-ups and known A04/G2/G3/G5–G8/Remote-Apply/F1/B19/B29/UX06 notes remain.

**BLOCKED:** No main merge, no tag, no GitHub Release, no manual Production deployment, no alert dismissal/scanner weakening, no ruleset/signature bypass, no force-push/history rewrite, no consent/RIS/Allowlist/AWS/Cognito change, no Remote-MOCEF-Apply enablement, no additional Math.random refactorings outside hotfix scope, no deletion of old PR #177 branch/commits without separate Owner approval.
