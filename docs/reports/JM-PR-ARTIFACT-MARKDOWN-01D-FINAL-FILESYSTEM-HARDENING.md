# JM-PR-ARTIFACT-MARKDOWN-01 — Final Filesystem Hardening Report

**Status:** `FINAL FILESYSTEM HARDENING VERIFIED — SIGNED REMEDIATION CHECKPOINT READY — AWAITING SINGLE CONTROLLED PUSH AUTHORIZATION`
**Scope:** Accept local CodeQL remediation baseline and perform narrowly scoped final hardening of documented residual filesystem risks
**Base remote HEAD:** `1f333da2f142d09edd25f83feaa9a2685dd7b6c2` (unchanged until authorized push)
**Main:** `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7` unchanged · **Version:** `2.15.1`
**PR:** #167 remains draft/open/unmerged · **Artifact publication/PR/Actions/Vercel:** none this task
**Trust anchor:** unchanged (`SHA_EVIDENCE.json` file SHA-256 `1b8074d0bcf8b8fed69a993ed9ff2dc10cc1af6b0091af6b6bd592bdf57b502d`, field `shaTokenEvidenceSha256` `5faefb1df9c21c874cba353c7f96edbf70d0f03449c0a7ca68d8739353c12a9d`)

## 1. DID — Final Hardening Scope

- **Hardlinked/existing outputs:** `safe-io.mjs` `writeOutputFileSafely` now preflights an existing destination with `O_WRONLY|O_NOFOLLOW|O_NONBLOCK` without truncation, rejects symlinks and `nlink > 1` hardlinks, rejects FIFO/non-regular destinations without hanging, then writes to an exclusive random temp file (`O_CREAT|O_EXCL|O_NOFOLLOW`, mode 0600, `verifyOpenedPath`, `nlink === 1`) and atomically `renameSync`s it over the destination. No direct `O_TRUNC`/in-place truncation of a pre-existing inode exists.
- **Private/exclusive creation:** extraction CLI creates a private `mkdtempSync` 0700 directory inside the resolved parent, extracts there with exclusive target creation, atomically renames the completed directory to `--out`, and cleans the private temp directory on failure; existing `--out` paths (file, symlink, empty or non-empty directory) are refused via `openSync` preflight with `OUTPUT_EXISTS` (race residual same-user documented). Library `extractZipSafely` creates/validates non-symlink non-group/other-writable roots, creates subdirs 0700, and targets with `O_CREAT|O_EXCL|O_NOFOLLOW` (existing targets rejected).
- **Intermediate-directory race review:** library extraction still cannot use `openat` in Node; direct callers using an existing directory rely on non-group/other-writable root + intermediate checks + post-open `/proc/self/fd` containment + exclusive creation; CLI production path isolates extraction in a private 0700 temp dir under the resolved parent and atomically renames, eliminating other-user write access. Same-user concurrent attacker assumptions are documented below.
- **Platform fail-closed:** `assertSupportedFilesystemSecurity` requires Linux plus positive `O_NOFOLLOW`/`O_NONBLOCK`; called from all `safe-io` operations, `publish.mjs` `preparePublication`, `publishArtifact`, and publisher CLI main before reading inputs; non-Linux/unsupported constants return `UNSUPPORTED_PLATFORM_SECURITY` or exit 2. No weaker realpath fallback remains.
- **Cleanup:** `cleanupPrivateDirectory` rejects symlink/non-directory roots, unlinks symlink entries without traversing them, recurses only on `lstat` real directories and uses `unlinkSync`/`rmdirSync` (no `rmSync` recursive); CLI failure cleanup uses this helper and tests verify outside files/directories survive and no `.pr-artifact-extract-*` temp paths leak.
- **Publisher CLI reads:** `publish.mjs` JSON reads route through `readBoundedRegularFile` (bounded, O_NOFOLLOW/O_NONBLOCK, fd-based), so symlink inputs are rejected and FIFO inputs do not hang.
- **Path-free errors:** `extract-package.mjs` emits error code/name only, not filesystem error messages with absolute temp/out paths; `ARCHIVE_SYMLINK`/`ARCHIVE_TOO_LARGE`/`ARCHIVE_NOT_REGULAR` have explicit codes; existing `--out` yields `OUTPUT_EXISTS`.
- **Existing output cannot be truncated:** tests prove an open descriptor to an old inode still reads old content after safe replace; invalid input leaves existing regular output untouched; hardlinked outputs remain unchanged in both generate/collect CLIs and direct helper; symlink targets remain unchanged.
- **No suppressions/gate changes:** no `codeql`/`eslint-disable`/`nosec`/`nolint`/`lgtm`/`ts-ignore`/suppression markers added; `.github/**` and `scripts/release-management/SHA_EVIDENCE.json` unchanged; no security scanner/workflow/ruleset/config threshold edit.

## 2. Changed files (local working tree; no push)

New:
- `scripts/pr-artifacts/safe-io.mjs` (fd reads, platform gate, safe output write, private cleanup, `/proc/self/fd` containment)
- `tests/pr-artifacts/security-race-remediation.test.mjs`
- `docs/reports/JM-PR-ARTIFACT-MARKDOWN-01D-SECURITY-REMEDIATION.md` (first-stage evidence + final update pointer)
- `docs/reports/JM-PR-ARTIFACT-MARKDOWN-01D-FINAL-FILESYSTEM-HARDENING.md` (this report)
- `docs/reports/JM-PR-ARTIFACT-MARKDOWN-01D-LIVE-PILOT-REPORT.md` (preserved uncommitted closure evidence, unchanged; SHA-256 `b63a9c5d31615827f5a47d8de9efa3bc8c3999dbf29830acb86813900f33534f`)

Modified:
- `scripts/pr-artifacts/adapters/workflow-run.mjs` (warning fix)
- `scripts/pr-artifacts/collect-evidence.mjs` (fd manifest read; safe output write; error mapping)
- `scripts/pr-artifacts/evidence-package.mjs` (fd package reads/containment; private/exclusive extraction; root/subdir mode checks; no O_TRUNC target)
- `scripts/pr-artifacts/extract-package.mjs` (fd archive read; private temp dir + atomic rename; existing out refusal; path-free errors)
- `scripts/pr-artifacts/generate.mjs` (fd input read; safe output write)
- `scripts/pr-artifacts/publish.mjs` (platform fail-closed; unused imports cleanup; fd JSON reads in CLI)
- `scripts/pr-artifacts/validate.mjs` (unused imports cleanup)
- `tests/pr-artifacts/collector.test.mjs`, `package-workflow.test.mjs`, `publisher.test.mjs` (import cleanup; extraction hardlink/symlink/cleanup/out tests)
- `docs/AI_AUDITLOG.md`, `docs/AI_AUDITINDEX.md`, `docs/release-management/REPORT_INDEX.json`, `docs/release-management/REPORT_INDEX.md` (local evidence/index updates; closure entries retained)

## 3. Security Findings & Remediation Mapping

### CodeQL 17 findings (11 → final local fixes)

| ID / Class | Location(s) | Mapping |
|---|---|---|
| HIGH TOCTOU read | `collect-evidence.mjs:319`, `evidence-package.mjs:156`, `extract-package.mjs:56`, `generate.mjs:134` | Replaced path stat/lstat→read with `readBoundedRegularFile` fd open/fstat/bounded read/close and `/proc/self/fd` containment; manifest/input/archive symlink/FIFO/oversize fail closed |
| HIGH TOCTOU write target | `evidence-package.mjs:352` | Removed exists/lstat pre-check; exclusive `O_CREAT|O_EXCL|O_NOFOLLOW` target open, post-open containment, regular/nlink==1 check, bounded write, no existing-target truncation; CLI private temp dir + exclusive output |
| WARNING unused initializer | `adapters/workflow-run.mjs:91` | Removed unused initial status; all branches assign |
| NOTICES unused imports/vars | `publisher.test.mjs`, `package-workflow.test.mjs`, `collector.test.mjs`, `validate.mjs`, `publish.mjs`, `evidence-package.mjs` | Removed unused symbols; no behavior change |

### Final hardening findings from independent review

| Finding | Fix / disposition |
|---|---|
| F1 FIFO output open hang | Added `O_NONBLOCK` to output preflight; FIFO output tests with process timeout in generate/collect CLI; ENXIO maps non-regular error |
| F2 publisher CLI plain `readFileSync` | Replaced with `readBoundedRegularFile`; symlink JSON input rejected before parse; test added |
| F3 absolute paths in extract CLI errors | Catch prints code/name only; explicit safe error codes; tests updated |
| F4 existing empty `--out` replaced silently | Preflight refuses any existing `--out` with `OUTPUT_EXISTS`; test added |
| F5 direct-library parent swap empty outside file | Documented residual: Node lacks openat; CLI private temp dir + atomic rename used for production extraction; no content written before verification; no truncation of existing outside file |
| F6 cleanup same-user path race | Documented residual same-user threat assumption; symlink entries unlinked without traversal, symlink roots rejected; no rmSync; outside file probe survives |
| F7 stale prior report numbers/claims | Updated first-stage remediation report pointer and created this final report with final 175/175 test count and residuals |

## 4. Test Evidence & Gates

| Gate | Result |
|---|---|
| `npx vitest run tests/pr-artifacts` | **175/175 PASS** (9 files) |
| `npx vitest run tests/pr-artifacts tests/release-management` | **428/428 PASS** (20 files) |
| `npm run build` | **PASS** |
| `npm run release:verify` | **6/6 PASS** |
| `npm run audit:check` | **PASS** (0 new findings) |
| Report Index / Reference Integrity | **PASS**, drift none |
| Trust anchor | unchanged, byte-identical to `origin/main` |
| Workflow/security-gate diff | `.github/**` and `SHA_EVIDENCE.json` unchanged |

Targeted tests cover: hardlink target unchanged; existing regular output old-inode untouched; invalid input output untouched; symlink output/target unchanged; FIFO input/output child-process timeout; exact bounded-read boundary; symlink file/parent inside/outside root; package extraction symlink target/intermediate, hardlink target, existing target unchanged, group/world-writable root rejection; private CLI extraction mode 0700, cleanup failure no temp leftovers; cleanup symlink root rejection/outside files preserved; unsupported platform/constants fail closed.

## 5. Independent Reviewer Result

Reviewer: **Claude Haiku 5.5** (`opencode-go/claude-haiku-5-5`), session `ses_d8f2a47ddffe3PoxiDt0jViLg8` (`Jobsearch · D-Final · Filesystem Trust Boundary Review · Claude Haiku 5.5`).
- Pre-fix final review: **PASS-WITH-NOTES, not final** due F1/F7 and recommendations F2–F4.
- F1–F4 fixed and tests expanded; final confirmation after docs update recorded in handoff. No suppression/gate change.
- Honest residual statement: Linux `O_NOFOLLOW` + `/proc/self/fd` containment + private temp dirs narrow intermediate-directory risk but do not make path-based directory walk completely race-free because Node has no `openat`; same-user concurrent attacker assumptions remain for direct library existing-dir extraction and cleanup walk. Non-Linux fails closed for publisher/tooling.

## 6. Remaining Residual Risks

- Linux same-user race in direct `extractZipSafely` caller-supplied existing directory: an intermediate path swapped between `lstat` and target `O_EXCL` open could create an empty file outside root before post-open rejection; no content written/no existing file truncated. Production CLI isolates in private 0700 temp directory and atomically renames; documented assumption: no concurrent same-user attacker inside private temp dir.
- Cleanup walk uses path `lstat` + `readdir`/`unlink`/`rmdir`; symlinks are unlinked, never traversed, but Node lacks `openat`/dirfd recursion for a fully race-free same-user cleanup.
- Linux-only platform gate: non-Linux fails closed (`UNSUPPORTED_PLATFORM_SECURITY`); no weaker fallback.
- GHAS CodeQL rescan requires owner-authorized push; alerts are not claimed closed on GitHub until rescan observed.
- Existing artifact/release evidence unchanged; no artifact deletion; no merge/release.

## 7. Proposed Single Controlled Push & GHAS Rescan Plan

- Proposed single push after explicit owner authorization: push the signed local remediation checkpoint (branch `feature/jm-pr-artifact-markdown-01`) with `git push` (no force, no additional PR). This will update PR #167's head; no artifact publication or repeated pilot operation is included.
- Expected automatic CI on push/PR: existing `Release classification` (pull_request) and `CodeQL Security Analysis`/GitHub Advanced Security CodeQL check; `PR Artifacts Evidence` remains skipped (draft + variable unset); publisher workflow remains disabled/absent on main; `IndexNow submit` may be skipped on deployment_status; existing Vercel Git integration may create Preview deployments for `mays-jobsearch` and `mays-job-matcher` (not manual; quota still UNKNOWN).
- GHAS rescan plan: after push, wait for automatic CodeQL analysis check on new head; verify all 17 prior alerts absent or inspect any remaining/new findings with exact annotations; no dismissal/suppression; if any blocking finding remains, STOP and do not merge/release. Record rescan result and update closure evidence; no artifact deletion or main merge.

## 8. Final Target

`FINAL FILESYSTEM HARDENING VERIFIED — SIGNED REMEDIATION CHECKPOINT READY — AWAITING SINGLE CONTROLLED PUSH AUTHORIZATION`

**STOP.** No push, PR, publication, Actions trigger, Vercel action, merge, release, deletion, credential, workflow/security-gate or trust-anchor change in this task.
