# OD-W6-03 — Targeted Redis Hook Diagnosis Report

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `OD-W6-03` |
| Title | `Targeted Redis Hook Diagnosis` |
| Execution mode | `NATIVE_COMMANDER` |
| Commander model | `opencode-go/deepseek-v4.1-flash` (task-declared; profile `MAYS-OPENCODE-GO` / `STANDARD`) |
| Branch | `feature/jm-mocef-import-export-completion-01` |
| Worktree | `/home/dci-student/projects/mays-xrepo-orchestration/worktrees/jm-mocef-import-export-completion-01` |
| Expected HEAD at start | `1e2359e38c5d1de237735bd1efd23243563458c9` / Tree `6128438470784a635f304b29c9ae8179fa69b5c0` |
| R01 preflight | `PASS_LOCAL_ONLY` — authorized identity `maynowak <nowakbewerbung@gmail.com>`, SSH signing configured, no failures |
| Scope | Diagnose `tests/integration/ip-quota-parallel.test.mjs` `beforeAll` hang; check Docker/Vitest lifecycle and connection handling; at most one targeted test run after diagnosis; maintain auditlog/project report; sign and controlled-push verified diagnostic evidence |
| Cost status | `UNKNOWN`; `ALLOW_EXTRA_BILLING=false` |

## DID / DONE / VERIFIED / OPEN / BLOCKED / NOT_CLAIMED / OWNER_DECISIONS_REQUIRED

### DID

- Verified local/remote HEAD `1e2359e3…`, tree `61284384…`, signature, clean worktree, and R01 preflight.
- Read `docs/AI_AUDITLOG.md`, existing Redis test logs and prior JM-43/JM-44 maintenance reports.
- Inspected the exact `beforeAll` path and isolated the hang with a standalone Node reproduction of the same Docker/CLI/socket sequence.
- Applied a minimal test-only connection-lifecycle fix in `tests/integration/ip-quota-parallel.test.mjs`: settle on socket `end`/`close` and guard duplicate settlement.
- Ran the prescribed targeted test once after the diagnosis; verified container cleanup and Docker state.
- Updated auditlog, audit index and generated release-report index for the new report/fix evidence; the auditlog entry adds no new hex tokens, so the accepted SHA evidence hash remains unchanged and no trust-anchor re-acceptance is needed (confirmed via read-only verification).
- Prepared a signed local commit limited to the test-only fix and diagnostic evidence; controlled feature push follows under OD-W6-03 authorization, with remote verification recorded in the Commander handoff.

### DONE

- **Diagnosis complete:** the 60 s `beforeAll` timeout is caused by an unsettled Promise in `redisCommand()`.
- **Root cause:** Docker Desktop accepts the port-mapped TCP connection before Redis is listening and closes that first probe cleanly without `data` or `error`. `redisCommand()` only resolved on data and rejected on `error`; `end`/`close` was not handled, so the Promise stayed pending forever. Vitest’s `beforeAll` then hit its 60 s hook timeout. The subsequent readiness retry never happened.
- **Reproduction evidence:** standalone exact-sequence diagnostic with the image present showed `docker run` done at `+436ms`, `docker port` at `+493ms`, socket `connect` at `+497ms`, socket `close` at `+499ms` with no data/error; the Node process exited with code `13` (`Detected unsettled top-level await` at the `redisCommand` await). Container logs showed Redis `Ready to accept connections` immediately afterward; `docker exec redis-cli ping`, Python/Node probes and `redis-cli` after startup returned `PONG`. When the probe was delayed until after readiness, host-port `PING` succeeded in ~5 ms.
- **Minimal correction applied:** `redisCommand()` now has a `settled` guard and rejects on `end`/`close` if no reply was received, allowing the existing readiness loop to retry. Existing 500 ms per-probe timeout and 60 s hook timeout are unchanged; no assertion or test expectation was changed.
- **Targeted test result (one authorized run):** `npx vitest run --maxWorkers=1 tests/integration/ip-quota-parallel.test.mjs` → **PASS — 1 file / 6 tests passed**, duration 2.46 s; no leftover `mj-rest-redis-*` container; Docker image `redis:7-alpine` present.

### VERIFIED

- R01 `workspace.preflight`: `PASS_LOCAL_ONLY`, no failures.
- Before fix: existing serial suite and OD-W6-02 targeted run both failed with `Hook timed out in 60000ms` in `beforeAll`, 6 tests skipped.
- After fix: the single authorized targeted Redis test passed 6/6 in 2.46 s.
- `git diff` of the test change is restricted to socket settlement handling; no timeout value, assertion, product code, API, or dependency changed.
- Docker diagnostic: `redis:7-alpine` present; no leftover container after the targeted test.
- `redisCommand` failure race confirmed as Docker Desktop early port-proxy accept/close; default Docker context is unavailable to the user (`permission denied` on `/var/run/docker.sock`), so Docker Desktop context remains the operational prerequisite.
- Watchdog/audit checks after evidence updates: audit index check PASS; read-only release verification 6/6 PASS; report-index test 30/30 PASS; `git diff --check` PASS (all results recorded in Commander handoff).

### OPEN

- Full repository-wide Vitest suite was **not** repeated by this task (boundary: no full-suite repetition). Its earlier serial run still records the then-failing Redis suite; this task supplies isolated 6/6 PASS evidence for that test after the fix.
- W3/W4/W5/W6 Owner acceptance, `MOCEF-GAP-05`, F-1/F-2 and manual screenreader/WCAG decisions remain open/pending as previously reported.
- Push of the signed OD-W6-03 commit is controlled by the task instruction; if not yet completed at report creation, perform the exact feature push and verify remote head/preview per owner instruction.

### BLOCKED

- No Redis diagnosis blocker remains; the targeted test passed after the fix.
- No product/API/backend/RIS/AWS/Terraform/release/PR/merge/tag/deployment change is authorized or performed.

### NOT_CLAIMED

- No full-suite rerun/complete-green claim beyond the targeted test evidence.
- No production, product-owner acceptance, WCAG conformance, or release readiness claim.
- No change to Redis production configuration, provider logic, API behavior, timeouts, or assertions.

### OWNER_DECISIONS_REQUIRED

1. Confirm acceptance of the test-only Redis socket lifecycle fix and its isolated 6/6 PASS evidence.
2. Decide whether a fresh full-suite run is desired separately (not performed here).
3. Resolve remaining W3–W6 Owner acceptance and residual product/evidence decisions.

## Diagnosis detail

`tests/integration/ip-quota-parallel.test.mjs:85-115` (`redisCommand` before fix):

- `socket.on("data", ...)` resolved or rejected.
- `socket.on("error", reject)` handled errors.
- There was no `end`/`close` settlement path.
- With Docker Desktop, `connect()` can emit `connect`, then the published-port proxy closes the socket before Redis is ready. Node receives neither data nor `error`; the Promise is eternally pending. The existing `for (let i = 0; i < 50; i += 1)` readiness loop awaits that pending Promise on iteration 0 and never reaches retry sleep/next probe; Vitest reports the 60 s `beforeAll` timeout with 6 skipped tests.

Fix applied (test-only): add a `settled` guard and reject on `end`/`close`; preserve all timeouts/assertions and retry behavior. The probe now rejects quickly on the pre-ready close, the loop delays 100 ms and retries, and passes when Redis is ready.
