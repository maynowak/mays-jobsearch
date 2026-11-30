# release-management module

Report classification subsystem (JM-REL-01B). No external dependencies — Node 22 built-ins only.

Full usage documentation: [`docs/release-management/README.md`](../../docs/release-management/README.md)

## Commands

```bash
# Read-only drift check (never modifies the filesystem)
node scripts/release-management/build-report-index.mjs

# Explicit write mode: regenerate REPORT_INDEX.json + REPORT_INDEX.md
node scripts/release-management/build-report-index.mjs --write

# Read-only validation: schema, drift, references, historical baseline
node scripts/release-management/validate-report-index.mjs
```

## Files

| File | Purpose |
| --- | --- |
| `lib/index-core.mjs` | Deterministic inventory, classification, reconciliation, schema, Markdown rendering |
| `lib/baseline-01a.mjs` | Frozen 01A historical baseline (evidence for exceptions) + explicit task-report accounting |
| `build-report-index.mjs` | Index generator / drift detector (`--write` to persist) |
| `validate-report-index.mjs` | Read-only validator with fail-closed exit codes |

Exit codes: `0` pass/in-sync · `1` drift or validation regressions · `2` malformed input (fail-closed).

Invariants: `REPORT_INDEX.json` is the authoritative classification index; `REPORT_INDEX.md` is
generated from it. The module never deletes, renames or relocates reports or assets and never
overwrites entries whose `classification` is `"verified"`.
