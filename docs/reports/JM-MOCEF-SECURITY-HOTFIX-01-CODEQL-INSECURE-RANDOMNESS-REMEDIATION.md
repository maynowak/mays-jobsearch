# JM-MOCEF-SECURITY-HOTFIX-01 — Remediation of Four CodeQL HIGH Findings after Release 2.17.1

| Field | Value |
| --- | --- |
| Task ID | `JM-MOCEF-SECURITY-HOTFIX-01` |
| Status | **FOUR HIGH FINDINGS LOCALLY REMEDIATED — MOCEF AND CONSENT REGRESSIONS PRESERVED — SIGNED SECURITY HOTFIX CHECKPOINT READY — STOP FOR OWNER APPROVAL** |
| Main / base | `main` verified `167e6223ada4e3e09a6527b33f60160351faf223`; Release `v2.17.1` at `cad80dee350b3e1a3ddff986cc05c0731feadc91`; Ledger `rel-2026-12-21-2-17-1` `released`/`approved`; Production verified `Version 2.17.1 · production · main · 167e622` |
| Branch | `fix/jm-mocef-security-hotfix-01` (created from `main@167e6223`); no push/merge/deploy |
| Isolated worktree | `/home/dci-student/projects/mays-opencode-agents/worktrees/mays-jobsearch/jm-mocef-security-hotfix-01` |
| Version / release | `2.17.1` **unchanged** in `package.json`, `package-lock.json`, Changelog and Ledger; `2.17.2_PROPOSED` / `PATCH_PROPOSED` only documented, not applied |
| Channel / profiles | `PROFILE=MAYS-OPENCODE-GO`, `STRATEGY=GO_PLUS_FIRST`, `EXECUTION_PROFILE=STANDARD`, `ALLOW_PAID=true` (included quota only), `ALLOW_EXTRA_BILLING=false` |
| Commander / Implementer | Commander `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214); frontend-developer subagent `ses_d6715752bffeiT4ALBLVFciPB1`, model `opencode-go/deepseek-v4.1-flash` |
| Security Reviewer | `security-reviewer` (Claude Haiku 5.5, `opencode-go/claude-haiku-5-5`), session `ses_d670f3ba0ffem68xNcGFmP0iGz`, read-only: **PASS with conditions — no CRITICAL/HIGH blocker** |
| Cost | Included OpenCode Go quota; `ALLOW_EXTRA_BILLING=false`; model cost `UNKNOWN`; no paid tools/extra billing |

## 0. P0 — Preflight

- Remote `origin/main` and `main` verified `167e6223ada4e3e09a6527b33f60160351faf223`; Release commit `cad80dee...` GitHub PGP `verified=true/valid`; parents exact `75606740` + `8fbd5ce5`; PR #175 merged; PR #176 closure merged to `167e6223`.
- Tag `v2.17.1` object `cec2241bf860068288062f9f0288fdb1a3892e65` annotated/SSH-signed; GitHub verification `verified=true/valid`; GitHub Release `v2.17.1` non-draft/non-prerelease published.
- Ledger record `rel-2026-12-21-2-17-1` on `main`: `status: released`, `releaseApproval: approved`, `releaseCommit cad80dee...`, `tag v2.17.1`, `githubRelease v2.17.1`.
- Production read-only recheck: `Version 2.17.1 · production · main · 167e622` on `www.mays-job-matcher.app`, `mays-jobsearch.vercel.app`, `mays-job-matcher.vercel.app`; UX-06/routes/0 API writes/page errors PASS.
- Isolated worktree created through the existing workspace contract (`node bin/mays.mjs workspace start --project mays-jobsearch --task ... --task-id jm-mocef-security-hotfix-01 --base main --base-commit 167e6223... --mission-id JM-MOCEF-SECURITY-HOTFIX-01 --json`). The contract initially created `feature/agent-jm-mocef-security-hotfix-01`; the worktree branch was renamed to the required `fix/jm-mocef-security-hotfix-01` and the claim/prepared-task branch metadata was aligned; absolute worktree path documented above. Existing branches/releases were preserved.
- Four alerts verified exactly on `refs/heads/main` at `167e6223`, created `2026-12-21T13:22:12Z` by main-push analysis `2453354963` (commit `cad80dee`; closure analysis `2453492912` also 23): **#175** `src/lib/mocef/parser.ts:113`, **#176** `src/lib/mocef/preview.ts:154`, **#177** `src/lib/mocef/preview.ts:171`, **#178** `src/lib/mocef/preview.ts:434`; all `open`, `js/insecure-randomness`, `security_severity_level: high`, CWE-338.

## 1. P1 — Root Cause Analysis

### Confirmed facts

- All four alert messages name the **same source**: `Math.random()` at `src/lib/mocef/serializer.ts#L52` (“This uses a cryptographically insecure random number generated at Math.random() in a security context.”).
- Source at `serializer.ts:50-53` on `main@167e6223`:
  - preferred path: `crypto.randomUUID()` -> `${prefix}-${crypto.randomUUID()}`;
  - fallback: `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`.
- The four affected call sites are the four MOCEF document-ID producers in `src/lib/mocef/export.ts`: `buildPortfolioFiles` (`documentId("mocef-export")`, line 134), `buildTemplate` (`documentId("mocef-template")`, line 175), `buildChangesTemplate` (`documentId("mocef-changes-template")`, line 234), `buildConflictReport` (`documentId("mocef-conflict")`, line 297).
- The random value is used only for **MOCEF document IDs / references** in exported Markdown documents, templates and read-only conflict reports. These are not passwords, consent proofs, session tokens or authorization capabilities; existing authorization/session/consent paths do not depend on these IDs. Security contract: document IDs should remain unique, non-predictable and collision-resistant references.
- The API-reported alert locations (`parser.ts:113` `checkSalary` and `preview.ts:154/171/434` salary mapping lines) do not themselves contain random calls; the alert message still identifies `Math.random()` in `serializer.ts:52` as the source. The REST API exposed alert instances/messages only; CodeQL SARIF artifacts were not retained by the action run (`artifacts total_count=0`) and PR run logs were unavailable via API, so full scanner thread-flow paths could not be independently inspected. Any internal scanner mapping explanation beyond the confirmed source/caller facts is **UNKNOWN** and not asserted as confirmed.

### Why PR #175 was green while main showed the four alerts

- CodeQL workflow (`.github/workflows/codeql.yml`) runs on `pull_request` and `push: main` with the same CodeQL 2.27.7 / `javascript-typescript` / security-and-quality configuration.
- Confirmed analysis records: PR #175 merge-ref analysis `2453190283` (`refs/pull/175/merge`, commit `444b1586`) reported `results_count: 0`; prior PR #175 analyses likewise 0. The main baseline `75606740` analysis `2446528342` reported `results_count: 19` (16 note / 3 warning, no high). The post-merge main push analysis `2453354963` on `cad80dee` reported `results_count: 23` (4 high + 16 note + 3 warning) and created alerts #175–#178 at `2026-12-21T13:22:12Z`; the closure main analysis `2453492912` on `167e6223` again reported 23.
- Before merge, querying alerts on PR head/merge ref returned none; the PR checks and required ruleset status (`CodeQL`, `CodeQL Analysis`, Consent gate, PR release classification) were green because the workflow conclusions were success. The release verification checked those statuses and PR-head alert queries, not open default-branch alerts after the main-push analysis. The exact internal reason for PR merge-ref `results_count 0` versus main `23` cannot be confirmed from available API data (missing PR logs/SARIF); it is treated as a verified evidence discrepancy, not a guessed root cause.
- **Confirmed gate weakness:** release acceptance relied on PR/check status and did not compare open `refs/heads/main` alerts against the baseline after merge; the alerts appeared only in the main push analysis.

## 2. P2 — Minimal Security Correction

Changed files only:
- `src/lib/mocef/serializer.ts` (+4/-1): imports existing `secureRandomIdSuffix` from `../secureRandomId`; `documentId(prefix)` keeps `crypto.randomUUID()` as primary path and replaces the weak fallback with `${prefix}-${Date.now()}-${secureRandomIdSuffix()}`. No `Math.random()` remains in `src/lib/mocef` product code.
- New `src/lib/mocef/serializer.test.ts` (10 tests).

Security properties / compatibility:
- `secureRandomIdSuffix()` uses Web Crypto `crypto.getRandomValues` (`Uint8Array(7)`, base36) and throws fail-closed if Web Crypto is unavailable; there is no weak fallback.
- Existing `prefix-timestamp-suffix` fallback shape remains; primary UUID shape unchanged. Parser accepts document IDs as opaque strings up to 200 chars; MOCEF schema, parser, preview, fingerprints, conflict checks and roundtrip code are unchanged.
- No dependency/lockfile/version changes; no parser/preview product change; no Alert dismissal/suppression; no Ruleset/Scanner change; no AWS/RIS/Cognito/Allowlist/consent/remote-apply change.

## 3. P3 — Regression Protection and Security Evidence

- **Focused tests:** `npx vitest run --fileParallelism=false` on 14 files — **161/161 PASS** (`serializer.test`, parser, exchange, exchangeCompleteness, templates, portfolio, previewBinding, MocefImportUx03/UX-04, MocefRoundtrip01B, MocefSessionContinuity, ExchangeImportFlow, DashboardV2.navigationScroll test, secureRandomId test).
- New `serializer.test.ts` coverage:
  - source contains no `Math.random` and uses `secureRandomIdSuffix`;
  - `crypto.randomUUID` primary path, `Math.random` spy forbidden;
  - `getRandomValues` fallback when `randomUUID` missing (format `prefix-timestamp-7base36`, Web Crypto call, `Math.random` not called);
  - fail-closed for missing crypto / missing `getRandomValues` (throws; no `Math.random`);
  - all four export dataflows (`mocef-export`, `mocef-template`, `mocef-changes-template`, `mocef-conflict`) generate IDs via secure source, pass parser/schema validation and keep ID roundtrip;
  - salary parser/preview/apply regression for the four API-located salary paths: valid expectation/offer accepted, invalid amount/currency/period/unknown key rejected, create/update preview+apply preserve salary unchanged.
- **Full product suite:** **PASS — 361 test files passed / 3 skipped (364); 4333 tests passed / 5 skipped (4338); 0 failures; 861.10 s** (`npm test -- --maxWorkers=1`).
- **Build:** **PASS** (`npm run build` / `tsc -b && vite build`, exit 0; only existing chunk-size warning).
- **Consent regression gate (unchanged):** **PASS** — 26 files / 267 tests, 20 R-IDs / 67 markers, 6 Playwright scenarios / 148 checks, 0 failures.
- **Synthetic browser roundtrip (Chromium, local Vite, synthetic demo only):** **8/8 PASS, 0 API-writes, 0 Page-Errors** (`/tmp/opencode/jm-security-hotfix-01-browser.log`, `/tmp/opencode/jm-mocef-security-hotfix-01-browser/browser-roundtrip-results.json`): 31-create preview `Neu:31`/stock 32→63/compact list 420/3092px; explicit confirmation + Apply → 63 apps / 34 drafts; full export 63 snapshots/34 drafts/31 new; identical reimport `Duplikat:31` blocked/stock unchanged; full export 63; unchanged portfolio reimport read-only; MOCEF one instance top/collapsed; UX-06 deep-scroll main menu switch `mainTop=86`; 0 API writes/page errors.
- **G1/G4/G9 & Remote-Apply-Block:** files untouched; `MocefSessionContinuity`/focused suite and full suite green; Remote-MOCEF-Apply remains blocked; no auth/consent/storage changes. No alert dismissal.

## 4. P4 — Independent Security Review (Claude Haiku 5.5)

- **Verdict: PASS with conditions — no CRITICAL/HIGH blocker.**
- Confirmed: no `Math.random` in `src/lib/mocef` product code; `secureRandomIdSuffix()` uses Web Crypto and fails closed; all four export callers go through `documentId`; tests cover four dataflows and salary paths; no security/consent/remote/storage/version/ledger changes; no alert dismissals/suppressions.
- Required condition satisfied by Commander: `git diff --stat` confirms only `src/lib/mocef/serializer.ts` (+4/-1) and new `src/lib/mocef/serializer.test.ts`.
- Non-blocking findings / follow-ups:
  - **LOW/INFO:** `secureRandomIdSuffix` modulo-36 bias (`256 mod 36 = 4`, ~1.14 ratio; ~0.01 bit/char; not security-relevant for non-auth document IDs); optional rejection sampling later.
  - **MEDIUM — scope debt outside this hotfix:** other existing `Math.random` fallbacks remain in `App.tsx:2766` (`operationToken`, purpose to clarify), `App.tsx:1593`, `applications/manualJob.ts`, `sessionRepository.ts`, `risRemoteRepository.ts`, `ApplicationsSection.tsx`, `ApplicationHandoffDialog.tsx`, `ApplicationLetterComparison.tsx`, `ApplicationMigrationDialog.tsx`, `cvBuilder/*`, `tabSession.ts`; UI timing/IDs in `ModelSelector`/`JobStream`/`MatchPulse` are non-security. Not part of alerts #175–#178; recommend separate follow-up package.
  - **LOW/MEDIUM test notes:** source text check could be complemented by behavioral tests; UI behavior on fail-closed `documentId` error not separately tested; real random distribution tested by existing `secureRandomId.test.ts` (50 unique values), not in serializer test.
  - Alert closure on `main` is **NOT_VERIFIED** until separate owner approval + push/CodeQL re-analysis; no dismissal claimed. Full SARIF dataflow closure cannot be verified locally.

## 5. P5 — Security Gate Reconciliation Proposal

**Root cause of release-evidence mismatch (confirmed):** PR merge-ref CodeQL analyses reported `results_count 0`; main push analyses later produced 23 results including 4 high alerts; required check/Ruleset workflow status stayed green; release verification looked at PR-head refs/check status and missed newly created default-branch alerts.

**Proposed improvement for future release acceptance (no Ruleset/Scanner change):**
1. After merge to `main`, wait for the completed main-push CodeQL analysis on the exact release/main commit (`code-scanning/analyses?ref=refs/heads/main`).
2. Query open alerts on `refs/heads/main` (`code-scanning/alerts?state=open&ref=refs/heads/main`) and compare against the pre-release baseline by rule/severity/path/commit; fail closed on any new `high`/`critical` alert (matching Ruleset threshold `high_or_higher`).
3. Treat `CodeQL Analysis ... success` as workflow completion only, never as proof of zero alerts; do not rely on PR head/merge-ref alert queries alone.
4. Record both PR-head analysis and post-merge main alert counts in the release report; require owner decision before any exception; never auto-dismiss.
5. Keep Ruleset, query suite, CodeQL workflow and permissions unchanged unless separately approved.

## 6. P6 — Checkpoint / Version

- Version remains **`2.17.1`** (`package.json`, `package-lock.json`, Changelog, Ledger unchanged). `2.17.2_PROPOSED` / `PATCH_PROPOSED` is documented only as next candidate, not applied.
- Plan: signed local checkpoint commit on `fix/jm-mocef-security-hotfix-01` containing `serializer.ts`, `serializer.test.ts`, this report, `docs/AI_AUDITLOG.md` entry, and regenerated `AI_AUDITINDEX.md` / `REPORT_INDEX.*` / `SHA_EVIDENCE.json`; no push/merge/deploy. Release Report/Index/Audit verification repeated after index regeneration.
- **No push, no merge, no deployment, no tag/Release change, no alert dismissal, no product scope expansion.**

## DID / DONE / OPEN / BLOCKED

**DID:** Verified main/tag/release/ledger/production and alerts #175–#178; created isolated worktree through workspace contract and exact branch; analyzed common source/callers and PR-vs-main evidence discrepancy; delegated and independently reviewed minimal Web Crypto fix; ran focused/full suite/build/browser roundtrip/consent gate/security review; prepared proposal and local checkpoint.

**DONE:** `documentId` fallback now uses Web Crypto via existing `secureRandomIdSuffix` with no `Math.random`/unsafe fallback; schema/IDs/fingerprints/roundtrip preserved; focused 161/161, full suite 4333/5 skipped, build, consent 267/148/67 markers, browser roundtrip 8/8 PASS; no CRITICAL/HIGH security findings; report/audit/index and signed local checkpoint prepared.

**OPEN:** Owner approval for any push/PR; alert closure on GitHub requires post-push main CodeQL re-analysis and open-alert verification; `2.17.2_PROPOSED` release preparation not performed; outside-scope `Math.random` fallback debt and optional modulo-bias/test hardening follow-ups; existing known notes (A04 MISSING, G2/G3/G5–G8, Remote-MOCEF-Apply blocked, F1, B19/B29, UX06 LOW notes) remain.

**BLOCKED:** No push/merge/deploy/tag/Release/Ledger/Version change; no alert dismissal/suppression; no AWS/RIS/Cognito/Allowlist/consent/Remote-Apply changes; authenticated QA/live evidence not in scope.

**FOUR HIGH FINDINGS LOCALLY REMEDIATED — MOCEF AND CONSENT REGRESSIONS PRESERVED — SIGNED SECURITY HOTFIX CHECKPOINT READY — STOP FOR OWNER APPROVAL.**
