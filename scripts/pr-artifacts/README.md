# PR Artifact Markdown Generator (Workstream B)

Deterministic local evidence contract and Markdown renderer for native GitHub Pull Request Artifacts.
This module performs **no live publication**, no network requests, no file inclusion and no LLM calls.

## Profiles

| Profile | Title | Stable artifact name |
| --- | --- | --- |
| `A01` | Engineering Summary | `jm-a01-engineering-summary` |
| `A02` | Quality Acceptance | `jm-a02-quality-acceptance` |
| `A03` | Security and Privacy | `jm-a03-security-privacy` |
| `A04` | UX Visual Acceptance | `jm-a04-ux-visual-acceptance` |
| `A05` | Release Readiness | `jm-a05-release-readiness` |
| `A06` | SEO and GEO Acceptance | `jm-a06-seo-geo-acceptance` |

A01 and A02 support all evidence categories (complete rendering). A03–A06 render only their supported
categories; unsupported `PASS`/`NOT_APPLICABLE` checks are omitted and reported as `NOT_APPLICABLE`.
Unsupported non-pass checks fail validation (`UNSUPPORTED_PROFILE_CHECK`) and can never be hidden by a
profile contract.

## Evidence schema `schemaVersion: 1`

Mandatory fields:

- `schemaVersion` (`1`)
- `taskId`, `repository`, `pullRequestNumber`
- `baseSha`, `headSha`, `testedSha` (full 40/64 lowercase hex SHA; `testedSha` is never inferred from `headSha`)
- `evidenceSource`, `evidenceTimestamp` (UTC ISO-8601 `...Z`)
- `workflowRunId`, `workflowRunAttempt` (required when `evidenceSource` is `github-actions`; optional otherwise)
- `artifactProfile` (`A01`–`A06`)
- `evidenceReferences` (array of `{id, label, reference, commitSha}`; `commitSha` is mandatory and must equal `testedSha`)
- `verificationStatus`
- separate status fields: `engineeringStatus`, `qaResult`, `securityStatus`, `publicationStatus`, `ownerAuthorization`

Optional allowlisted content fields: `did`, `done`, `open`, `blocked`, `checks`, `metrics`.
Unknown top-level or nested fields fail closed.

States: `PASS`, `FAIL`, `PARTIAL`, `SKIPPED`, `NOT_RUN`, `NOT_APPLICABLE`, `NO_DATA`,
`ACCESS_BLOCKED`, `STALE`, `BLOCKED`.

`ownerAuthorization` is distinct from QA (`qaResult`), engineering, security and publication status.
Missing evidence never infers `PASS`; if `testedSha !== headSha`, `verificationStatus` must be `STALE`
and no status dimension or check may be `PASS`. Any `PASS` dimension requires `verificationStatus: PASS`,
at least one evidence reference with matching `commitSha`, machine checks in the relevant category
(`engineering` for engineering, `quality` for QA, `security` for security), and no FAIL/PARTIAL/SKIPPED/
NOT_RUN/NO_DATA/ACCESS_BLOCKED/STALE/BLOCKED checks. Narrative `did`/`done`/`metrics` never substitute
for machine checks. `pullRequestNumber: 0` is reserved for `evidenceSource: local-synthetic`.

## Security and privacy boundaries

- Explicit field allowlist; unknown schema versions and unknown fields are rejected fail-closed.
- UTF-8/control-character validation; Markdown escaping for every rendered value.
- Rejection of unsafe links, raw active HTML/Markdown, secret patterns and PII patterns; error messages
  never echo rejected values.
- Configurable conservative rendered-body limit (default `262144` bytes = 256 KiB).
- Evidence references are text only; no repository files are read, no complete auditlog/CI log is accepted
  as a field, and no external assets/attachments are rendered.
- Repository is public: publish synthetic-only fixtures until a separately approved pilot.

## Semantic duplicate detection

`semanticHash` is SHA-256 over canonical evidence with volatile execution metadata removed
(`workflowRunId`, `workflowRunAttempt`, `evidenceTimestamp`). Identical semantic evidence produces the same
hash across reruns/attempts; rendered `contentHash` is SHA-256 of the deterministic Markdown body.

## CLI

```bash
node scripts/pr-artifacts/generate.mjs \
  --input /tmp/evidence.json \
  --out /tmp/report.md \
  [--max-bytes 262144]
```

`--out` must resolve outside the repository-indexed tree via realpath, and existing symlink outputs are
refused; local/temporary outputs only. Input evidence is capped at 1 MiB. Exit codes:
`0` generated, `1` validation/security/size failure, `2` malformed arguments/input. The CLI prints a JSON
summary with profile, artifact name, bytes, `contentHash`, `semanticHash`, and output path.

## Library integration (future Workstream C)

`scripts/pr-artifacts/index.mjs` exports `generateArtifact`, `renderMarkdown`, `validateEvidence`,
`computeSemanticHash`, `computeContentHash`, `PROFILE_CONTRACTS`, `STATES`, and
`MAX_BODY_BYTES_DEFAULT` for a future trusted publisher. Workstream C must not execute rendered content.
