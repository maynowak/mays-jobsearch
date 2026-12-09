# release-management module

Report classification subsystem (JM-REL-01B), reference/link integrity (01C), version/changelog
consistency + release readiness (01D) and build-metadata verification (01E). No external
dependencies — Node 22 built-ins only.

Full usage documentation: [`docs/release-management/README.md`](../../docs/release-management/README.md)

## Commands

```bash
# Read-only drift check (never modifies the filesystem)
node scripts/release-management/build-report-index.mjs

# Explicit write mode: regenerate REPORT_INDEX.json + REPORT_INDEX.md
node scripts/release-management/build-report-index.mjs --write

# Read-only validation: schema, drift, references, historical baseline
node scripts/release-management/validate-report-index.mjs

# Reference and link integrity (read-only; --external verifies http(s) links)
node scripts/release-management/check-reference-integrity.mjs

# Version / changelog consistency (read-only)
node scripts/release-management/check-version-consistency.mjs

# Release readiness dry-run (read-only; proposes, never approves a release)
node scripts/release-management/check-release-readiness.mjs

# Build-identity verification (read-only; optional hypothetical version)
node scripts/release-management/check-build-metadata.mjs [--version X.Y.Z]

# Release preparation (read-only dry run; --write is fixture-only)
node scripts/release-management/prepare-release.mjs --release <id> --pr <N>:<IMPACT> [--pr ...]

# Post-merge ledger/lifecycle reconciliation (CHECK is read-only; PLAN writes only --out)
node scripts/release-management/reconcile-release-lifecycle.mjs check --root . --evidence evidence.json
node scripts/release-management/reconcile-release-lifecycle.mjs plan --root . --evidence evidence.json --out plan.json

# APPLY is documentation-only and requires explicit owner approval + plan hash + expected HEAD
node scripts/release-management/reconcile-release-lifecycle.mjs apply --root . --plan plan.json --plan-hash <sha> --expected-head <sha> --owner-approved

# Unified read-only verification (spawns the validators above)
node scripts/release-management/verify-release.mjs

# PR release-classification gate (read-only)
node scripts/release-management/check-pr-classification.mjs --body-file <path> [--pr <N>]
```

Equivalent npm entry points: `npm run release:index | release:check | release:references |
release:metadata | release:readiness | release:prepare | release:verify`.

All validators accept `--root <dir>` so fixtures can be validated without touching the
repository (used by `tests/release-management/`).

## Files

| File | Purpose |
| --- | --- |
| `lib/index-core.mjs` | Deterministic inventory, classification, reconciliation, schema, Markdown rendering |
| `lib/baseline-01a.mjs` | Frozen 01A historical baseline (evidence for exceptions) + explicit task-report accounting |
| `lib/refcheck.mjs` | Reference/link integrity analysis (local links, anchors, PR links, path mentions) |
| `lib/refexceptions.mjs` | Explicit, evidence-backed reference exceptions |
| `lib/changelog.mjs` | Strict SemVer, release-entry ordering, auditlog PR coverage detection, exception hygiene |
| `lib/changelog-exceptions.mjs` | Explicit, evidence-backed changelog coverage exceptions |
| `lib/release-consistency.mjs` | Single consistency routine shared by the 01D/01E CLIs + impact classification |
| `lib/build-metadata.mjs` | Build-identity contract: `buildInfo.ts` static checks, dynamic `buildInfo()` run, identity rendering/parsing |
| `build-report-index.mjs` | Index generator / drift detector (`--write` to persist) |
| `validate-report-index.mjs` | Read-only validator with fail-closed exit codes |
| `check-reference-integrity.mjs` | Read-only link/reference checker (historical store = `REPORT_INDEX.json`) |
| `check-version-consistency.mjs` | Read-only version/changelog consistency validator |
| `check-release-readiness.mjs` | Read-only readiness gate (PASS only without blocking findings) |
| `check-build-metadata.mjs` | Read-only build-metadata verifier (version source, lock, footer, buildInfo, hypothetical release) |
| `prepare-release.mjs` | Release preparation (dry run; deterministic next version, proposals, source-commit-bound identity, ledger, idempotency, stale/duplicate protection) |
| `verify-release.mjs` | Unified read-only verification orchestrator (no duplicated logic; spawns the validators) |
| `check-pr-classification.mjs` | Read-only PR classification gate (impact/task/report/changelog/test evidence/approval) |

## Consistency rules (01D/01E)

- `package.json` version must be strict `X.Y.Z` (no leading zeros, no `v`, no pre-release).
- `package-lock.json` `version` **and** `packages[""].version` are validated independently.
- `Footer.tsx` must render `version · env · branch · commitSha` in exactly this order.
- Changelog release entries (`YYYY-MM-DD — Title`) must be newest-first. The append-only
  historical appendix (`Unreleased`/version sections) is not an ordered release list and is
  excluded from the ordering rule.
- Every auditlog record `PR [#N]` (not marked `OPEN`/`DRAFT`) must be covered by the
  changelog (`#N`) or an explicit exception in `lib/changelog-exceptions.mjs`. Unresolved
  coverage is an actionable finding, never silently accepted.
- Malformed input (missing/unreadable file, invalid JSON, unknown argument) exits `2`.
- Pending changes without an explicit impact classification are `UNCLASSIFIED` and **block** the
  readiness gate — never silently `NONE`.
- Release preparation follows the policy in [`docs/release-management/RELEASES.md`](../../docs/release-management/RELEASES.md):
  explicit PR impacts, highest-impact aggregation, forward-only dates, source-commit-bound candidate
  identity, strict ledger schema, duplicate/concurrent/stale-candidate protection, validated idempotent
  no-ops, and separate approval/execution gates (`--write` is fixture-only and refuses git checkouts).
- `--fixture` is an explicit exception mode (missing dynamic build metadata tolerated) and is refused
  inside a git checkout — repository gates block when dynamic build-metadata verification is missing.

Exit codes: `0` pass/in-sync · `1` findings/drift · `2` malformed input (fail-closed).

Invariants: `REPORT_INDEX.json` is the authoritative classification index; `REPORT_INDEX.md` is
generated from it. The module never deletes, renames or relocates reports or assets and never
overwrites entries whose `classification` is `"verified"`.
