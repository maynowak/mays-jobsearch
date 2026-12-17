# JM-PR-ARTIFACT-MARKDOWN-01D-SECURITY-CORRECTION-02

**Status:** `TWO NEW GHAS FINDINGS LOCALLY REMEDIATED — ORIGINAL SECURITY ASSERTIONS PRESERVED — EXISTING SECURITY GATES UNCHANGED — SIGNED CHECKPOINT READY — AWAITING PUSH AUTHORIZATION`
**Task:** Remediate exactly the two new GHAS findings from check run `154475643332` on head `9be6f62df7ff5f82b0de3d59d7f41717780f5e5c`
**Scope:** Local correction + signed local checkpoint only; no push, PR change, artifact publication, workflow/security-gate change, merge, release, deletion or credential change
**Base local/remote HEAD:** `9be6f62df7ff5f82b0de3d59d7f41717780f5e5c` (unchanged remote; new local checkpoint after commit)
**Main:** `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7` unchanged · **Version:** `2.15.1`
**Trust anchor:** unchanged (`1b8074d0…` file hash; field `5faefb1d…`)

## 1. Exact CodeQL Finding Analysis

### Finding 171 — HIGH `js/file-system-race` (alert 171)

- **File:** `tests/pr-artifacts/security-race-remediation.test.mjs` (reported line 246 in pre-correction file).
- **GHAS/CodeQL annotation:** check run `154475643332`, annotation level failure, title “Potential file system race condition”, message “The file may have changed since it was checked”; the check link pointed to line 239 columns 21–39 = `openSync(out, "r")`.
- **Exact dataflow:** the test opened `oldFd = openSync(out, "r")` before calling `writeOutputFileSafely(out, "NEW_CONTENT")`, then after replacement performed a path re-open via `readFileSync(out, "utf8")`. CodeQL treats the earlier path operation (`openSync(out, "r")`) as the checked state and the later path read (`readFileSync(out, ...)`) as the sink; between them the path was atomically replaced by `writeOutputFileSafely`.
- **Narrow correction:** after the replacement, the test opens a fresh descriptor with `const newFd = openSync(out, "r")` and reads through the descriptor via `readFileSync(newFd, "utf8")`, closing `newFd` in `finally`. No path-based `readFileSync(out)` follows the earlier `openSync(out)` check.
- **Independent assertion preserved:** `oldFd` still reads the old inode content `OLD_CONTENT` after replacement (proves old inode was not truncated and path replacement did not mutate it); the fresh `newFd` reads the destination path content `NEW_CONTENT`; hardlink assertions remain unchanged. The verification uses Node `fs` directly, not `safe-io`/`writeOutputFileSafely` to verify itself; no test removal or weakening.
- **Residual caveat:** GHAS verdict for alert 171 is only closed after an owner-authorized push/rescan; no local claim of GitHub alert closure.

### Finding 172 — WARNING `js/useless-assignment-to-local` (alert 172)

- **File:** `scripts/pr-artifacts/safe-io.mjs` line 181 = `tempCreated = false;` immediately after `renameSync(tempPath, out)` inside `writeOutputFileSafely`.
- **Investigation / cleanup control flow:**
  - `tempCreated` starts `false`; set `true` only after successful `openSync(tempPath, O_CREAT|O_EXCL|O_NOFOLLOW)`.
  - On any exception before or during `renameSync`, `catch` closes `fd` if still defined and unlinks `tempPath` only when `tempCreated` is true.
  - After successful `renameSync` there is no remaining throwing statement before function exit; the `catch` cannot execute on the success path, so the assignment was never read.
- **Narrow correction:** removed only `tempCreated = false;`. Observable success/failure/exception cleanup behavior is unchanged. Reviewer probes: success replaces content and leaves no temp file; hardlink refusal leaves target unchanged and no temp; read-only parent fails `write_failed` with no temp; missing parent fails `parent_missing`; directory fails `not_file`.

## 2. Minimal Changed Files

Code/test correction (this task):
- `tests/pr-artifacts/security-race-remediation.test.mjs` — fd-based destination read; independent security assertions preserved.
- `scripts/pr-artifacts/safe-io.mjs` — removed dead `tempCreated = false;` assignment only.

Evidence/closure updates (local, combined into signed checkpoint with preserved earlier closure docs):
- `docs/reports/JM-PR-ARTIFACT-MARKDOWN-01D-SECURITY-CORRECTION-02.md` (this report)
- `docs/AI_AUDITLOG.md`, `docs/AI_AUDITINDEX.md`, `docs/release-management/REPORT_INDEX.json`, `docs/release-management/REPORT_INDEX.md`
- Preserved unchanged: `docs/reports/JM-PR-ARTIFACT-MARKDOWN-01D-LIVE-PILOT-REPORT.md` (SHA-256 `b63a9c5d…`), `docs/reports/JM-PR-ARTIFACT-MARKDOWN-01D-SECURITY-RESCAN.md` (SHA-256 `dda3e4ec…`).

No other code or security-gate file changed.

## 3. Tests / Acceptance Evidence

| Gate | Result |
|---|---|
| `npx vitest run tests/pr-artifacts` | **175/175 PASS** (9 files) |
| `npx vitest run tests/pr-artifacts tests/release-management` | **428/428 PASS** (20 files) |
| `npm run build` | **PASS** |
| `npm run release:verify` | **6/6 PASS** |
| `npm run audit:check` | **PASS** (0 new findings) |
| Report Index / reference integrity | **PASS**, drift none |
| Workflow/security-gate/scanner/ruleset/trust-anchor diff | **0** (`.github/**`, `SHA_EVIDENCE.json` unchanged; no suppression) |
| Existing pilot artifacts | unchanged: A01 ID `608772` v2; A02 ID `608783` v1 |
| Publisher / Main / version | publisher disabled; Main `f6af82d3…`; version `2.15.1` unchanged |

## 4. Independent Reviewer Result

Reviewer: **Claude Haiku 5.5** (`opencode-go/claude-haiku-5-5`), native subagent session `ses_d8f2a47ddffe3PoxiDt0jViLg8` (`Jobsearch · D-Correction-02 · Security Review · Claude Haiku 5.5`).

- Verdict: **PASS-WITH-NOTES** — no blocking findings for the two targeted GHAS items; signed local checkpoint ready, not pushed.
- Confirmed: finding 171 path sink eliminated, fd-based independent assertion preserved, no circular safe-io verification; finding 172 dead assignment removal correct, cleanup preserved on success/failure/exception; rescan docs hashes match; only two code/test files changed plus preserved docs; no gate/workflow/suppression changes.
- Documented residual (pre-existing, not introduced by this correction, left unchanged per scope): if `closeSync(fd)` at safe-io line 178 throws, catch may close the same `fd` again and skip temp unlink; Low follow-up outside this two-finding scope.

## 5. Proposed Single Controlled Push / Rescan Plan

After separate explicit owner authorization:
- One non-force push of the signed correction checkpoint to existing feature branch `feature/jm-pr-artifact-markdown-01` (no new PR, no artifact publication, no merge).
- Expected automatic CI: existing `Release classification` and `CodeQL Security Analysis`/GHAS check on new head; `PR Artifacts Evidence` remains skipped; publisher workflow remains disabled/absent on Main; `IndexNow submit` skips on deployment_status; existing Vercel Git integration may create Preview deployments for `mays-jobsearch`/`mays-job-matcher` (no manual deploy; quotas UNKNOWN).
- GHAS rescan acceptance: wait for GHAS check on new head; verify alerts 171/172 fixed and original 17 alerts 154–170 remain fixed; verify no new alerts; no dismissal/suppression/gate change; if any finding remains, STOP before merge/release.

## 6. Final Target

`TWO NEW GHAS FINDINGS LOCALLY REMEDIATED — ORIGINAL SECURITY ASSERTIONS PRESERVED — EXISTING SECURITY GATES UNCHANGED — SIGNED CHECKPOINT READY — AWAITING PUSH AUTHORIZATION`

**STOP.** No push, PR, publication, workflow trigger, Vercel operation, merge, release, deletion or credential change was performed.
