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

## Workstream C — collector, provenance, trusted links and publisher

### Collector and adapters

`collect-evidence.mjs` collects deterministic evidence from explicit local source files listed in a
strict collector manifest (`sources` array, adapter id + relative path). Adapters: `pr-classification`,
`workflow-run`, `vitest`, `playwright`, `codeql`, `task-reports`, `review-lifecycle`,
`release-readiness`, `seo-validator`. Each adapter exports metadata for source format, required
provenance, tested SHA policy, freshness, trust classification, status mapping, unsupported categories
and missing-data behavior. Missing/zero evidence maps to `NO_DATA`/`NOT_RUN`/`BLOCKED`; malformed or
provenance-mismatched input fails closed. No network calls and no raw CI/audit logs are accepted.

```bash
node scripts/pr-artifacts/collect-evidence.mjs --list-adapters
node scripts/pr-artifacts/collect-evidence.mjs \
  --manifest /tmp/package-sources/manifest.json \
  --out /tmp/evidence.json \
  --package-manifest-out /tmp/package-manifest.json
```

### Review lifecycle and trusted links

`reviewLifecycle` preserves numbered review rounds, findings by severity/status/blocking, correction
rounds, final result, residual risks and owner decision separately from current acceptance. Historical
`FAIL` rounds remain visible in rendered Markdown.

`evidenceReferences[].link` allows renderer-generated same-repository clickable references only from
validated structured data: `pr`, `commit`, `workflow-run`, `report-path` (allowlisted `docs/reports/*.md`
bound to the tested commit). Free-text URLs remain rejected. No attachments or external assets are
published.

### Publisher (default DRY_RUN; live disabled in Workstream C)

- `preparePublication` validates evidence + package manifest + trusted provenance and returns
  `PREPARED`/request. `publishArtifact` defaults to `DRY_RUN`; `mock` uses injected local mock client;
  `live` is denied fail-closed (`NOT_PUBLISHED`, `LIVE_PUBLICATION_DISABLED_IN_WORKSTREAM_C`).
- Provenance cross-checks trusted PR/workflow-run metadata: repository, same-repo (fork rejected), PR
  number, base/head/tested SHA, workflow name+path allowlist, `pull_request` event, completion/success,
  run id/attempt, PR association/head SHA.
- Dedup identity: repository + PR + artifact name/profile + tested SHA + semantic hash. Full rendered
  body hash is tracked separately. Unchanged semantics skip version creation even if volatile
  run/timestamp metadata changed; a new tested HEAD is never treated as unchanged from narrative alone.
  Existing remote association is checked before skipping; remote identity conflicts fail closed.
- Bounded retries for 429 (`Retry-After` cap)/5xx; ambiguous network writes are reconciled via GET before
  any retry and never blindly retried; read-back GET verifies name, commit, body hash and semantic
  identity; PR HEAD is rechecked before and after publication. API failures return explicit states
  (`ACCESS_BLOCKED`, `THROTTLED`, `FAILED`, `STALE`, etc.) with a sanitized fallback job summary.
- `evidence-package.mjs` validates bounded package directories and safely extracts untrusted ZIP
  artifacts (`extract-package.mjs`) with file/size/total limits, CRC32 checks, no symlinks, no traversal,
  no encryption/ZIP64, no nested archives and no path escapes.
- Prepared workflows: `.github/workflows/pr-artifacts-evidence.yml` (read-only, disabled by default) and
  `.github/workflows/pr-artifacts-publish.yml` (`workflow_run` on default branch, live disabled by
  `PR_ARTIFACTS_LIVE_PUBLICATION_ENABLED`, permissions `contents: read`, `pull-requests: write`,
  `actions: read`, no PAT/App/secrets, no PR checkout).

### Trust boundary and limitations (Workstream C)

- Evidence collection runs with a read-only token in the PR context. PR-controlled source files,
  collector output and any test-result claims are **untrusted, self-reported evidence**, not independent
  attestation. The privileged publisher runs trusted default-branch code, never checks out PR code,
  never executes artifact content, validates schema/sanitization with trusted code, and cross-checks
  repository/PR/workflow/event/run/attempt/head SHA metadata against trusted GitHub API/event metadata.
  Independent check-run/test attestation and live production verification remain Workstream D gates.
- Mock mode uses an explicitly supplied trusted fixture/API state (CLI `--mode mock` requires `--trusted`);
  mocks validate local behavior and must not be described as live GitHub acceptance. The Preview REST
  path (`GET/PUT /repos/{owner}/{repo}/pulls/{pull_number}/artifacts...`, API version `2026-03-10`) was
  verified in Discovery A against official docs and authenticated read-only GET; live writes remain
  disabled in Workstream C.
- Semantic dedup intentionally keeps older volatile metadata (run ID/timestamp) in the remote body when
  skipping `UNCHANGED`; `bodyHashMatches:false` is expected and documented rather than creating a new
  version solely for volatile metadata.
- `extract-package.mjs` enforces hard ceilings in addition to configurable smaller limits; intermediate
  directory checks are local-only TOCTOU-minimized. No attachments or external assets are published.

## Workstream D1 — attestation contract and gated owner-authenticated pilot mode

- Optional top-level `attestations` distinguishes `SELF_REPORTED`, `PLATFORM_REPORTED`,
  `INDEPENDENTLY_VERIFIED`, `REVIEWER_REPORTED`, `SYNTHETIC`, `OWNER_AUTHORIZED` and explicit `MISSING`.
  Validation prevents self-reported/synthetic evidence from claiming independent verification,
  requires GitHub Actions workflow provenance for `platformWorkflow: PLATFORM_REPORTED`, requires a
  review lifecycle for reviewer claims, and requires top-level owner approval for `OWNER_AUTHORIZED`.
  Rendered reports show the attestation table and explicit `MISSING` values.
- Synthetic-origin reports visibly carry `SYNTHETIC PILOT`, `NOT PRODUCT ACCEPTANCE` and
  `NOT RELEASE AUTHORIZATION` labels. Dedicated pilot artifact names must match `jm-pilot-*` and are
  restricted to SYNTHETIC attestation origin.
- `publish.mjs --mode owner-pilot` is a separately gated local owner-authenticated pilot mechanism:
  it requires both `--mode owner-pilot` and `--owner-authorized-pilot`, synthetic pilot scope
  (`local-synthetic`, dedicated pilot artifact name, SYNTHETIC attestations, no workflow provenance,
  positive PR number), and `GH_TOKEN` from existing local `gh` authentication. It validates actual PR
  metadata/head/base via GET, dedup/association, bounded PUT retry, read-back and head recheck; it never
  deletes, never calls PATCH, and does not enable the workflow/default-branch publisher path.
  Without the explicit flag it returns `NOT_PUBLISHED` / `OWNER_PILOT_AUTHORIZATION_REQUIRED` before any
  network call. Default mode remains `DRY_RUN`; Workstream C `live` mode remains denied.

### D2 pre-live review hardening (local fix checkpoint, not pushed)

- Custom pilot names are restricted to the exact profile-bound allowlist:
  `A01 → jm-pilot-a01-engineering-summary`, `A02 → jm-pilot-a02-quality-acceptance`.
  Any other `jm-pilot-*` name or profile mismatch fails closed.
- SYNTHETIC-origin evidence cannot claim `PASS` statuses, `PASS` checks, successful review acceptance
  (`PASS`/`PASS_WITH_NOTES`) or top-level `ownerAuthorization: APPROVED`; synthetic statuses use neutral
  states and `reviewLifecycle` renders `### Synthetic Review State (not product acceptance)`.
- Owner-pilot mode additionally requires `--authorized-pr-number` and full `--authorized-head-sha`
  (library: `authorizedPullRequestNumber`, `authorizedHeadSha`), matching evidence PR/head/tested SHA,
  and the trusted PR metadata must explicitly have `draft: true`. Any other open PR/head fails closed.
- D1 local pilot fixtures were regenerated with neutral statuses and are still templates; live binding
  to the actual draft PR number and verified HEAD is required after authorization.
