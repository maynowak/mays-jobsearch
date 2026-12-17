# JM-PR-ARTIFACT-MARKDOWN-01D-SECURITY-CORRECTION-03

**Status:** `FILESYSTEM TEST ROOT CAUSE CORRECTED — ORIGINAL SECURITY ASSERTIONS PRESERVED — LOCAL SCANNER EVIDENCE DOCUMENTED — EXISTING SECURITY GATES UNCHANGED — SIGNED CHECKPOINT READY — AWAITING PUSH AUTHORIZATION`
**Task:** Resolve root cause of repeated CodeQL `js/file-system-race` findings 171/173 in the regression test; keep all 19 prior alerts fixed
**Base local/remote HEAD:** `d899109c6449c093fde57df5b948cbb09ef01fa9` (remote unchanged; signed local checkpoint prepared after this report)
**Main:** `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7` unchanged · **Version:** `2.15.1`
**PR:** #167 draft/open/unmerged · **No push / no artifact publication / no workflow trigger / no Vercel operation**

## 1. Root Cause and Complete CodeQL Dataflow

Official query reviewed: `github/codeql` `javascript/ql/src/Security/CWE-367/FileSystemRace.ql` and CodeQL query help (`js/file-system-race`, CWE-367, security severity 7.7). Local query pack copy exists at `/home/dci-student/.codeql/packages/codeql/javascript-queries/2.5.2/Security/CWE-367/FileSystemRace.ql` (+ `.qlx`).

Query semantics:
- `FileCheck` members: `open`, `openSync`, `exists`, `existsSync`, `stat`, `statSync`, `lstat`, `lstatSync`, `fstat`, `fstatSync`, `access`, `accessSync`; path argument is argument 0.
- `FileUse` members: `readFile`, `readFileSync`, `writeFile`, `writeFileSync`, `appendFile`, `appendFileSync`, `open`, `openSync`; path argument is argument 0.
- Alert requires `checkAndUseOnSame(check, use)` (same path string or aliased path) AND `useAfterCheck` (same basic block later node or domination) AND not (`exists*` check + `readFile*` use) AND path arg of use does not flow from a file handle returned by `open*`.
- Therefore **`openSync(out, "r")` is both FileCheck and FileUse with a path argument**. Any later path-based operation on the same path is reported; only operations whose path argument is an FD are exempt.

Historical failure chain (alerts 171 then 173):
1. Original test `tests/pr-artifacts/security-race-remediation.test.mjs` opened `oldFd = openSync(out, "r")` (FileCheck) before `writeOutputFileSafely(out, "NEW_CONTENT")`, then used path-based `readFileSync(out, "utf8")` (FileUse) after replacement → alert 171.
2. Correction-02 replaced the sink with `const newFd = openSync(out, "r")` after the same earlier `openSync(out, "r")` check → `openSync(out, "r")` at line 246 is a path-based FileUse (and FileCheck) following the earlier path check → alert 173.
3. Root cause was not the individual sink API; it was **combining two independent security assertions in one test on one sequential path**, causing a path-based check followed by a later path-based use after atomic replacement. This is a real query-pattern match, not a false positive: the test itself demonstrated a path-based TOCTOU shape.
4. Correction-03 removes that combined path sequence by splitting into independent tests with separate private temp fixtures. No function splitting or hidden dataflow was used to evade the scanner; production code was not changed.

### Complete affected-module review

- `openSync(out, "r")` at line 239 (old-inode test) is followed only by `readFileSync(oldFd, "utf8")` on an FD; the query's `getAFileHandle(...).flowsTo(use.getPathArgument())` exclusion applies.
- The new destination-content test opens no check before `readFileSync(out)`; it writes a private fixture, calls `writeOutputFileSafely`, and reads the literal expected `NEW_CONTENT` from the destination path.
- The hardlink test has no FS check before reading `target`/`hardlinkOut`; both literal `HARDLINK_ORIGINAL` assertions are preserved.
- Failure-preservation test (`EXISTING_OUTPUT` on CLI validation failure) is unchanged and separate.
- Cleanup test `statSync(temp)` now imports `statSync` (previously could pass vacuously via ReferenceError) and asserts `toThrow(/ENOENT/)`; no path-based use follows the check.
- No other same-path `FileCheck → FileUse` pattern exists in the affected test module; no production file changed.

## 2. Security Requirement → Regression-Test Mapping

| Security requirement | Test (separate private fixture) | Assertion preserved |
|---|---|---|
| Old inode preserved after atomic replacement | `preserves old inode content after atomic output replacement` (`pr-artifacts-output-old-inode-*`) | `oldFd` reads literal `OLD_CONTENT` after `writeOutputFileSafely(out, "NEW_CONTENT")`; FD closed in finally |
| New destination content verified | `writes replaced content to the destination path after atomic output replacement` (`pr-artifacts-output-new-path-*`) | destination path reads literal `NEW_CONTENT` after replacement; no prior path check in same test |
| Hardlink rejection + original content preservation | `rejects hardlinked output paths without modifying either link` (`pr-artifacts-output-hardlink-*`) | `safe-io` throws `SafeReadError kind=hardlink`; both hardlink paths still read `HARDLINK_ORIGINAL` |
| Existing output preserved on failure | `keeps an existing regular output file untouched when CLI validation fails` | CLI exit 2; existing `EXISTING_OUTPUT` remains unchanged |
| Symlink/FIFO/bounded/cleanup regression assertions | Existing tests retained | No removal or weakening; cleanup now uses imported `statSync` and `ENOENT` assertion |

All expectations are literal content assertions via Node `fs`/process behavior, not `writeOutputFileSafely`/`safe-io` as a self-verification oracle.

## 3. Minimal Changed Files

Code/test:
- `tests/pr-artifacts/security-race-remediation.test.mjs` — split combined test into three independent fixtures; added missing `statSync` import and tightened cleanup assertion to `ENOENT`.
- Production code (`scripts/pr-artifacts/**`): **no diff**.

Preserved/uncommitted closure and evidence (all included in signed local checkpoint without altering prior report hashes):
- `docs/reports/JM-PR-ARTIFACT-MARKDOWN-01D-SECURITY-RESCAN-02.md` (preserved hash `c5464de1…`)
- `docs/reports/JM-PR-ARTIFACT-MARKDOWN-01D-LIVE-PILOT-REPORT.md` (preserved `b63a9c5d…`)
- `docs/reports/JM-PR-ARTIFACT-MARKDOWN-01D-SECURITY-RESCAN.md` (preserved `dda3e4ec…`)
- `docs/AI_AUDITLOG.md`, `docs/AI_AUDITINDEX.md`, `docs/release-management/REPORT_INDEX.json`, `REPORT_INDEX.md` (local evidence updates)
- This report.

No `.github/**`, workflow, scanner configuration, ruleset, required-check, trust-anchor or product-version change; no suppressions.

## 4. Local CodeQL Availability / Result

- **`LOCAL_CODEQL = NOT_AVAILABLE / ACCESS_BLOCKED`**: no `codeql` CLI on PATH; no CodeQL database for current HEAD; local query pack `javascript-queries/2.5.2` exists with `FileSystemRace.ql`/`.qlx`; official query source reviewed.
- No tool installation, scanner version change, database creation, or suppression performed.
- **Vitest PASS is not a CodeQL PASS.** Actual GHAS rescan for alerts 171/173 requires an owner-authorized push; no claim they are closed on GitHub until observed.

## 5. Verification Gates

| Gate | Result |
|---|---|
| `npx vitest run tests/pr-artifacts` | **177/177 PASS** (9 files; previous baseline 175) |
| `npx vitest run tests/pr-artifacts tests/release-management` | **430/430 PASS** (20 files; previous baseline 428) |
| `npm run build` | **PASS** |
| `npm run release:verify` | **6/6 PASS** |
| `npm run audit:check` | **PASS** (0 new findings) |
| Report Index / reference integrity | **PASS**, drift none |
| Workflow/security-gate/scanner/ruleset/trust-anchor/version diff | **0**; no suppression |
| PR Artifacts | A01 ID `608772` v2; A02 ID `608783` v1; unchanged |
| Publisher / Main | publisher disabled; Main unchanged `f6af82d3…`; version `2.15.1` |

## 6. Independent Reviewer Result

Reviewer: **Claude Haiku 5.5** (`opencode-go/claude-haiku-5-5`), native subagent `ses_d8f2a47ddffe3PoxiDt0jViLg8`, title `Jobsearch · D-Correction-03 · Root Cause Review · Claude Haiku 5.5`.

- Verdict: **PASS-WITH-NOTES — no blocking findings.**
- Confirmed root cause against official/local `FileSystemRace.ql`, complete module path analysis, removal of FileCheck→FileUse path chain rather than sink migration, preservation of literal independent assertions, production code diff empty, preserved docs hashes, no gate/workflow changes.
- Notes: `statSync` cleanup assertion tightened to `ENOENT` (applied); pre-existing `closeSync` double-close Low follow-up retained without speculative refactor; GHAS rescan pending authorized push.

## 7. Signed Checkpoint / Proposed Single Controlled Push

- Signed local checkpoint created after this report and preserved docs/tests are committed (exact SHA in handoff); remote branch remains `d899109c…`; no push.
- Proposed after separate owner authorization: one non-force push of the new signed checkpoint to existing `feature/jm-pr-artifact-markdown-01` (no new PR, no artifact publication, no merge).
- Expected automatic CI/Vercel: existing Release classification, CodeQL/GHAS scan, PR Artifacts Evidence skipped, publisher disabled, IndexNow skipped on deployment_status; possible automatic Preview deployments for both projects; quotas UNKNOWN.
- GHAS rescan plan: verify alerts 154–170 remain `fixed`, 171 and 173 `fixed`, 172 remains `fixed`, zero new open alerts; if any finding remains STOP; no suppression/dismissal/gate change.

## 8. Final Target

`FILESYSTEM TEST ROOT CAUSE CORRECTED — ORIGINAL SECURITY ASSERTIONS PRESERVED — LOCAL SCANNER EVIDENCE DOCUMENTED — EXISTING SECURITY GATES UNCHANGED — SIGNED CHECKPOINT READY — AWAITING PUSH AUTHORIZATION`

**STOP.** No push, PR, publication, workflow trigger, Vercel operation, merge, release, deletion or credential change occurred.
