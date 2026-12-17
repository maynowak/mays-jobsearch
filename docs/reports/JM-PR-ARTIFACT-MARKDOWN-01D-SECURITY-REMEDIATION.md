# JM-PR-ARTIFACT-MARKDOWN-01 — Local Security Remediation Report

**Status:** `LOCAL SECURITY REMEDIATION — FIRST STAGE (SUPERSEDED BY FINAL FILESYSTEM HARDENING REPORT)`
**Scope:** Local remediation of all 17 new GitHub Advanced Security CodeQL findings for PR #167 / branch `feature/jm-pr-artifact-markdown-01`
**Base/remote HEAD:** `1f333da2f142d09edd25f83feaa9a2685dd7b6c2` (unchanged; no new commit, no push)
**Main:** `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7` unchanged · **Version:** `2.15.1`
**PR:** #167 remains draft/open/unmerged; no publication, PR, Actions, Vercel, merge, delete or release action occurred
**Trust anchor:** unchanged (`SHA_EVIDENCE.json` file SHA-256 `1b8074d0bcf8b8fed69a993ed9ff2dc10cc1af6b0091af6b6bd592bdf57b502d`, field `shaTokenEvidenceSha256` `5faefb1df9c21c874cba353c7f96edbf70d0f03449c0a7ca68d8739353c12a9d`)

> **Result boundary:** All 17 findings were investigated and remediated locally without
> suppressions or security-gate changes. A fresh GitHub Advanced Security rescan can only run after
> an owner-authorized commit/push; the 17 alerts are not claimed closed on GitHub until that rescan
> is observed. Existing uncommitted live-pilot closure documentation was preserved.

## 1. Findings — Investigation and Local Fixes

### HIGH (5): File-system race / TOCTOU

| # | Original finding | Proven cause | Local remediation |
|---|---|---|---|
| 1 | `scripts/pr-artifacts/collect-evidence.mjs:319` — `statSync` → `readFileSync(manifestPath)` | Path was checked with `statSync` and later read by path; replacement could change file between check and read | Manifest read now uses `readBoundedRegularFile` (`safe-io.mjs`): `openSync(O_RDONLY|O_NOFOLLOW|O_NONBLOCK)` → `fstatSync(fd)` → bounded `readSync(fd)` loop → `finally closeSync(fd)`; errors map to existing `MANIFEST_*` codes. No pre-read `statSync` path check remains. |
| 2 | `scripts/pr-artifacts/evidence-package.mjs:156` — `lstatSync`/`realpathSync` → `readFileSync(absolute)` | Package file was validated by path (`lstat`, `realpath`) and later read by path | `readPackageFile` now uses `readBoundedRegularFile(..., {rootReal})`; after open/fstat, Linux `/proc/self/fd/<fd>` (fallback `realpath` on non-Linux) verifies the opened file path equals the requested path and stays inside `realRoot`; final symlink rejected by `O_NOFOLLOW`; symlinked parent/file fails closed as `PACKAGE_SYMLINK`. No path stat/read race remains. |
| 3 | `scripts/pr-artifacts/evidence-package.mjs:352` — `existsSync`/`lstatSync(target)` → `openSync(target)` | Extraction target existence/type was checked by path and then opened by path; replacement could swap symlink/non-file | Target pre-checks removed. Target opened with `O_WRONLY|O_CREAT|O_NOFOLLOW` (no pre-truncate); after open, fd path containment against `realOut` is verified, `fstatSync` requires regular file with `nlink <= 1` (rejects hardlinks), then `ftruncateSync(fd,0)` and full write loop; `ELOOP`/`EISDIR` map to `UNSAFE_ARCHIVE_PATH`. Existing symlink target/intermediate dir/hardlink tests verify no outside file modification. |
| 4 | `scripts/pr-artifacts/extract-package.mjs:56` — `statSync` → `readFileSync(zipPath)` | Archive input checked by path and later read by path | Archive input read via `readBoundedRegularFile` with `maxArchiveBytes`; symlink/non-regular/oversized/missing mapped to explicit errors; no stat-then-read path use. |
| 5 | `scripts/pr-artifacts/generate.mjs:134` — `statSync` → `readFileSync(inputPath)` | Evidence input checked by path and later read by path | Input read via `readBoundedRegularFile` with `MAX_INPUT_BYTES`; symlink/non-regular/oversized/missing handled fail-closed; no stat-then-read path use. |

**Additional hardening from independent review:**
- `safe-io.mjs` opens with `O_NONBLOCK` as well as `O_NOFOLLOW`, so FIFO input cannot block the process; FIFO is rejected as non-regular in a child-process timeout regression test.
- Output-side path races in `generate.mjs` and `collect-evidence.mjs`: removed `lstatSync(out)` pre-checks; outputs open directly with `O_NOFOLLOW`; `ELOOP` maps to explicit symbolic-link rejection (`--out must not be a symbolic link` / `OUTPUT_SYMLINK`). Regression test covers collector output symlink target unchanged.
- `evidence-package.mjs` import cleanup removed `readFileSync`, `statSync`, `dirname`; `safe-io` centralizes fd-based bounded reads and path verification to avoid duplicate utilities.

### WARNING (1): Useless assignment

- `scripts/pr-artifacts/adapters/workflow-run.mjs:91`: removed unused initial `let status = "NO_DATA"`; every branch of the status mapping assigns `status` (`NOT_RUN`/`PASS`/`FAIL`/`SKIPPED`/`NO_DATA`). Status behavior unchanged; tests pass.

### NOTICES (11): Unused imports/variables

Removed without behavior change:
- `tests/pr-artifacts/publisher.test.mjs`: unused `COLLECTOR_ADAPTER_IDS`, `RUN_ATTEMPT`, `RUN_ID`.
- `tests/pr-artifacts/package-workflow.test.mjs`: unused `PACKAGE_LIMITS`.
- `tests/pr-artifacts/collector.test.mjs`: unused `writeSourceFiles`.
- `scripts/pr-artifacts/validate.mjs`: unused `FINDING_SEVERITIES`, `FINDING_STATUSES`, `REVIEW_VERDICT_VALUES`.
- `scripts/pr-artifacts/publish.mjs`: unused `writeFileSync`, `realpathSync`, `isAbsolute`, `relative`, `dirname`, `isPlainObject`, `REPO_ROOT_REAL`, and unused `HERE`.
- `scripts/pr-artifacts/evidence-package.mjs`: unused `dirname`, `statSync`, `readFileSync` removed with the fd-read remediation.

No `codeql`/`eslint-disable`/`nosec`/`nolint`/`lgtm`/`ts-ignore`/suppress markers were added; no workflow or security-gate file was changed.

## 2. Regression Tests and Verification

New/updated tests:
- `tests/pr-artifacts/security-race-remediation.test.mjs`: fd bounded read (regular/missing/directory/symlink/oversized/exact boundary), non-blocking FIFO child-process probe with timeout, package containment with symlink file/parent outside and inside root, oversized package file, collector manifest symlink/oversize, generate CLI symlink input, extract CLI symlink archive, collector CLI symlink output target-unmodified.
- `tests/pr-artifacts/package-workflow.test.mjs`: pre-existing symlink target, symlink intermediate extraction directory, hardlinked extraction target with outside inode unchanged; existing traversal/ZIP/CRC/limit tests retained.

| Gate | Result |
|---|---|
| `npx vitest run tests/pr-artifacts` | **165/165 PASS** (9 files) |
| `npx vitest run tests/pr-artifacts tests/release-management` | **418/418 PASS** (20 files; 165 + 253) |
| `npm run build` | **PASS** |
| `npm run release:verify` | **6/6 PASS** |
| `npm run audit:check` | **PASS** (0 new findings) |
| Report Index / Reference Integrity | **PASS**, drift none after local remediation report/index update |
| Trust anchor | **unchanged**, byte-identical to `origin/main` |

Local worktree contained remediation changes + preserved local closure documentation; remote branch HEAD remained `1f333da2…`, Main remained `f6af82d3…`; no push. **Final-hardening update:** see `docs/reports/JM-PR-ARTIFACT-MARKDOWN-01D-FINAL-FILESYSTEM-HARDENING.md` for final suite **175/175** (combined **428/428**), output-side FIFO/hardlink/temp-file hardening, private extraction temp directories, platform fail-closed checks and updated residual risks (F1–F7).

## 3. Independent Security Review

Reviewer: **Claude Haiku 5.5** (`opencode-go/claude-haiku-5-5`), native subagent session `ses_d8f2a47ddffe3PoxiDt0jViLg8` (title `Jobsearch · D-Security · Race Remediation Review · Claude Haiku 5.5`).

- First remediation review: **PASS-WITH-NOTES**, no blocking findings for the 17 fixes; recommended hardening N1 (FIFO/O_NONBLOCK), N2 (post-open target containment/deferred truncate/hardlink), N3 (output-side `lstat`→open); all addressed.
- Follow-up review after hardening: **PASS-WITH-NOTES**, no code-blocking findings; test gaps closed after review (FIFO child-process timeout, collector output symlink).
- Residual risks documented:
  - First-stage residuals were addressed in final hardening (output FIFO/hardlink/truncation, publisher CLI fd reads, path-free errors, existing-out refusal, private temp dirs). Remaining residuals are documented in the final hardening report: same-user intermediate-directory swap window for direct library extraction to an existing dir; same-user cleanup walk race (Node lacks openat); Linux-only platform gate; GHAS rescan pending owner-authorized push. No claim of complete race freedom.

## 4. Preserved Closure Evidence

The previously uncommitted closure documentation was preserved:
- `docs/reports/JM-PR-ARTIFACT-MARKDOWN-01D-LIVE-PILOT-REPORT.md` — content unchanged (SHA-256 `b63a9c5d31615827f5a47d8de9efa3bc8c3999dbf29830acb86813900f33534f`).
- `docs/AI_AUDITLOG.md` — prior closure entry preserved; new remediation entry appended.
- `docs/AI_AUDITINDEX.md`, `docs/release-management/REPORT_INDEX.json`, `REPORT_INDEX.md` — regenerated locally to include this report, closure report retained.
- No historical report or trust-anchor content was rewritten.

## 5. Final Target

`LOCAL SECURITY REMEDIATION READY — AWAITING OWNER PUSH AUTHORIZATION`

**STOP.** No push, no new PR, no artifact publication, no Actions trigger, no Vercel action, no merge, no release.
