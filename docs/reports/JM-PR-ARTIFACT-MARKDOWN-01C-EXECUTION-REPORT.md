# JM-PR-ARTIFACT-MARKDOWN-01C — Execution Report

**Status:** `LOCAL COLLECTOR + PUBLISHER VERIFIED (SYNTHETIC/MOCK) — SECURITY REVIEW PASS-WITH-NOTES (LOCAL SCOPE) — CONTROLLED WORKSTREAM D PILOT GATES PREPARED — NO LIVE PUBLICATION`
**Task:** Automatic Evidence Collection and Secure Native PR Artifact Publisher
**Project:** `maynowak/mays-jobsearch` (public repository) · **Version:** `2.15.1` (unchanged)
**Branch:** `feature/jm-pr-artifact-markdown-01` · **Worktree:** `/tmp/opencode/jm-pr-artifact-markdown-01`
**Base/Main:** `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7` · **Local Workstream B checkpoint:** `09fa1c2c69a71c39ec7d742a87e54adebfa74846`
**Release impact:** NONE · **Target version:** unchanged · **Live publication:** disabled

> **Scope and trust boundary:** Workstream C is local implementation and synthetic/mock acceptance only.
> Evidence collection runs on PR-controlled inputs with a read-only token; those claims are PR
> self-reported, not independent attestation. The publisher runs trusted default-branch code, never
> executes artifact content, sanitizes/validates with trusted code and cross-checks repository/PR/
> workflow/event/run/attempt/head metadata against trusted GitHub API/event metadata. Live GitHub
> publication remains disabled and requires Workstream D authorization. Mock results are NOT live GitHub
> acceptance.

## 1. Delivered modules

- `scripts/pr-artifacts/collect-evidence.mjs` — strict manifest-driven collector with bounded source files, no symlinks/traversal, adapter registry, deterministic status derivation and package manifest output.
- `scripts/pr-artifacts/adapters/` — nine source adapters:
  `pr-classification`, `workflow-run`, `vitest`, `playwright`, `codeql`, `task-reports`,
  `review-lifecycle`, `release-readiness`, `seo-validator`; shared provenance guards and metadata contracts.
- `scripts/pr-artifacts/trusted.mjs` — structured same-repository trusted links (`pr`, `commit`, `workflow-run`, allowlisted `report-path` bound to tested commit) and strict path validation.
- `scripts/pr-artifacts/manifest.mjs` — canonical evidence digest, deterministic package manifest, strict manifest/evidence binding validation.
- `scripts/pr-artifacts/evidence-package.mjs` + `extract-package.mjs` — bounded package directory validation and safe ZIP extraction (limits, CRC32, symlink/traversal/encryption/ZIP64/nested-archive refusal, full write loop).
- `scripts/pr-artifacts/github-client.mjs` + `mock-github.mjs` — Preview REST client (injectable fetch) and in-memory mock API; no live write path in Workstream C.
- `scripts/pr-artifacts/provenance.mjs` — trusted metadata cross-check for repository, fork boundary, PR number/head/base, workflow identity allowlist, event, completion/success, run id/attempt and PR association.
- `scripts/pr-artifacts/publish.mjs` — `PREPARED`/`DRY_RUN`/`PUBLISHED`/`UNCHANGED`/`STALE`/`ACCESS_BLOCKED`/`THROTTLED`/`FAILED`/`NOT_PUBLISHED`; default `DRY_RUN`; live mode denied; semantic/content dedup, association check, remote conflict detection, bounded retry/backoff, ambiguous-write reconciliation, read-back verification, head rechecks and sanitized fallback job summary.
- Contract extensions in `constants.mjs`, `validate.mjs`, `sanitize.mjs`, `render.mjs`, `index.mjs`:
  review lifecycle (historical FAIL + correction rounds preserved separately from current acceptance), trusted structured links, in-body trust/synthetic labels, body-size limit and existing Workstream B compatibility.
- Workflows:
  - `.github/workflows/pr-artifacts-evidence.yml` — read-only `pull_request` evidence collection, disabled by default (`PR_ARTIFACTS_EVIDENCE_ENABLED`), no write permissions.
  - `.github/workflows/pr-artifacts-publish.yml` — trusted default-branch `workflow_run` publisher, disabled by default (`PR_ARTIFACTS_LIVE_PUBLICATION_ENABLED`), job permissions `contents: read`, `pull-requests: write`, `actions: read` only, no `contents: write`, no `pull_request_target`, no PR checkout, no PAT/App/secrets, explicit artifact allowlist + bounded extraction, live step still exits 1. Existing QA workflows unchanged.

## 2. Evidence adapter matrix

All 9 adapters export metadata for format, required provenance, tested-SHA policy, freshness, trust classification, status mapping, unsupported categories and missing-data behavior (`--list-adapters`).

| Adapter | Format | Required provenance / tested SHA | Status mapping / missing behavior |
|---|---|---|---|
| `pr-classification` | Markdown body | Existing `check-pr-classification.mjs` validator + repo root/PR; report path validated | Exit 0 PASS / exit 1 FAIL / exit 2 malformed; missing/malformed fails closed |
| `workflow-run` | JSON | Repo/head-repo, PR number, base/head SHA, workflow name AND path allowlist, `pull_request` event, run id/attempt, PR association | completed+success PASS; failure/timed-out FAIL; cancelled/skipped SKIPPED; incomplete NOT_RUN; unknown NO_DATA; mismatches fail closed |
| `vitest` | JSON | Manifest/context tested SHA; exact counts sum required | failed>0 FAIL; pending/todo PARTIAL; passed>0 with exact sum PASS; total 0 NO_DATA; malformed/unaccounted counts fail closed |
| `playwright` | JSON stats | Manifest/context tested SHA; structured stats only | unexpected/errors FAIL; skipped/flaky PARTIAL; expected>0 PASS; all zero NO_DATA; malformed fails closed |
| `codeql` | JSON | Repository/SHA exact match, analysis status, alerts.open | success+open 0 PASS; open>0/error FAIL; pending/queued NOT_RUN; missing alerts NO_DATA; mismatch fails closed |
| `task-reports` | JSON references | Allowlisted `docs/reports/*.md`, commitSha == testedSha, no file content | valid refs PASS; empty NO_DATA; traversal/encoded/unsafe paths and SHA mismatches fail closed |
| `review-lifecycle` | JSON | Reviewer identity/model, allowlisted source report bound to tested SHA, numbered rounds, corrections, final result, residual risks, owner decision | PASS/PASS_WITH_NOTES -> check PASS; FAIL -> FAIL; BLOCKED -> BLOCKED; NOT_RUN -> NOT_RUN; malformed fails closed; historical FAIL rounds preserved |
| `release-readiness` | JSON | Existing `validateRecord` reused on latest release; verification exitCode | released+exit0 PASS; prepared+exit0 PARTIAL; non-zero/other FAIL; missing verification NO_DATA; invalid ledger fails closed |
| `seo-validator` | JSON | Tested SHA equals testedSha, canonical host if url present, sitemapUrls count | ok+sitemapUrls>0 PASS; ok false FAIL; sitemapUrls 0 NO_DATA; wrong host/SHA or malformed fails closed |

**Profile mapping:** A01 collection pilot uses `pr-classification`, `workflow-run`, `vitest`, `task-reports`, `review-lifecycle` (security `NOT_APPLICABLE`, no fabricated PASS). A02 pilot uses all 9 adapters. A03 can map `codeql` (security) + governance/review adapters; A04 maps `playwright` (ux) + engineering/report adapters; A05 maps `release-readiness` + quality/security/governance; A06 maps `seo-validator` + engineering/report adapters. Missing mappings remain `NO_DATA`/`NOT_RUN`/`NOT_APPLICABLE`; never invented.

## 3. Review lifecycle and trusted references

- Review lifecycle extension stores reviewer identity/model, source report reference id, numbered rounds with findings (severity/blocking/status/summary), correction rounds, final result, residual risks and owner decision. Initial FAIL rounds remain in Markdown history; current acceptance is rendered separately. Validation rejects skipped round numbers, conflicting final result, unknown source references, invalid findings/corrections/owner decision.
- Structured trusted links render only same-repository `PR`, `commit`, `workflow-run` and allowlisted commit-bound `docs/reports/*.md` paths. Free-text URLs, encoded traversal (`%2e%2e`), backslashes, absolute paths, dot-segment repositories and unknown link fields are rejected. No attachments/external assets.

## 4. Security findings and corrections

- **Initial independent review: FAIL for broad final wording; local code PASS-with-notes.** Findings:
  - PR-controlled evidence / self-attestation and circular mock provenance: mock CLI now requires `--trusted` and builds mock state only from trusted data; mock server checks owner/repo/PR/run paths; tests prove forged repository/workflow against independent trusted state is rejected. Trust boundary and in-body `PR self-reported` / `Synthetic evidence` labels added; collector workflow comments documents PR output as untrusted.
  - Preview REST endpoint verification: official docs and authenticated read-only `GET /repos/maynowak/mays-jobsearch/pulls/1/artifacts` (`200 []`, API version `2026-03-10`) were verified in Workstream A/discovery; live PUT/PATCH remains unexercised until Workstream D pilot.
  - Repository dot-segment identities (`../..`, `owner/..`, etc.) rejected in schema/links/adapters/publisher; Vitest unaccounted counts rejected (sum must equal total); extract CLI hard ceilings and library limit validation added; archive write loop checks full write.
  - Remaining documented limitations: self-reported check conclusions are not independently attested; publisher cross-checks trusted run/PR metadata only (check-run attestation decision is a Workstream D gate); intermediate extraction-directory checks are local TOCTOU-minimized; semantic dedup intentionally keeps old volatile metadata in remote body (`bodyHashMatches:false`); endpoint PUT/live behavior must be verified in pilot.
- **Re-review verdict: PASS-WITH-NOTES, no blocking findings for local/synthetic/mock scope.**

## 5. Tests and gates

| Check | Result |
|---|---|
| `npx vitest run tests/pr-artifacts` | **142/142 PASS** (7 files) |
| `npx vitest run tests/pr-artifacts tests/release-management` | **395/395 PASS** (18 files; 253 release-management + 142 pr-artifacts) |
| `npm run build` | **PASS** |
| `npm run release:verify` | **6/6 PASS** |
| `npm run audit:check` | **PASS** (0 new findings) |
| Report Index / Reference Integrity | **PASS**, index in sync |
| Trust-Anchor `SHA_EVIDENCE.json` | **unchanged** (`5faefb1d…`) |
| Workstream B regression tests | preserved in 142/142 suite |
| Live publication | **disabled / denied; no real token or network write** |

Coverage includes valid/invalid provenance, forged workflow/repository/PR/run/attempt/SHA, external fork, current-head drift, superseded attempt, missing/malformed evidence package, unsafe archive paths/symlink/oversized/decompression limits, secret/PII/unsafe Markdown, trusted/untrusted links, failed-review-then-successful-correction, conflicting/missing test results, stable semantic dedup, different-HEAD update, concurrent head drift, ambiguous write reconciliation, bounded retry/backoff, read-back mismatch, dry-run default, live-write denial and existing Workstream B tests.

## 6. Local synthetic pilot (Not live GitHub acceptance)

Artifacts under `/tmp/opencode/pr-artifact-c-acceptance/` (generated by `/tmp/opencode/run-pr-artifact-c-pilot.mjs`); explicitly marked synthetic/mock.

| Profile | Package | Bytes (evidence / manifest / Markdown) | Collection | Render | Dry-run | Mock create/unchanged/update/stale/fallback |
|---|---|---:|---:|---:|---:|---|
| A01 Engineering Summary | `A01/` | 5,786 / 735 / 6,456 | 112.44 ms | 6.86 ms | 3.11 ms | 4.72 / 2.47 / 3.07 / 1.26 / 1.50 ms |
| A02 Quality Acceptance | `A02/` | 8,379 / 812 / 7,902 | 130.65 ms | 2.28 ms | 1.61 ms | 2.40 / 2.14 / 2.84 / 1.32 / 1.94 ms |

- **A01:** 5 checks, 5 references, verification/engineering/QA **PASS**, security `NOT_APPLICABLE`, publication `NOT_RUN`, owner authorization `PENDING`; semanticHash `70ec34eb…`, contentHash `b9756a15…`.
- **A02:** 9 checks, 9 references, verification/engineering/QA/security **PASS**, publication `NOT_RUN`, owner authorization `PENDING`; semanticHash `25096dff…`, contentHash `bd53680a…`.
- Mock lifecycle per profile: create `PUBLISHED/CREATED` HTTP 201 versions=1/body matches request/read-back commit == tested SHA; unchanged `UNCHANGED/SEMANTIC_CONTENT_UNCHANGED` versions remain 1/body stable/`bodyHashMatches:false` (intentional volatile metadata preservation); update `PUBLISHED/UPDATED` HTTP 200 versions=2/body matches updated request; stale `STALE/CURRENT_HEAD_DRIFT` published=false/0 artifacts; fallback simulated 403 `ACCESS_BLOCKED/API_ACCESS_DENIED` with sanitized job summary.
- Evidence source: both local-synthetic, PR 42 synthetic, synthetic SHAs; no real GitHub API calls or tokens; mock vs real explicitly separated.
- Package manifests validated against evidence digests; package/zip safety tests pass.

## 7. Workstream D pilot runbook and owner approval gates

**Status: NOT AUTHORIZED — live publication disabled.**

Required owner approvals before any live pilot:
1. Approve synthetic-only draft PR/pilot scope in public repository and acknowledge artifacts are public.
2. Confirm Feature Preview enablement for PR Artifacts and approve using the documented REST endpoint/live PUT-created test artifact in a dedicated pilot PR.
3. Approve a separate code gate change enabling live publication (current live path returns `NOT_PUBLISHED`; workflow variable alone is insufficient).
4. Decide independent check-run attestation requirement and privacy review for public artifact content.
5. Approve rollback/cleanup process; no automatic delete operations; delete is irreversible if separately approved.

Pilot steps (future, separately gated):
1. Revalidate official Preview docs/API version and repository Feature Preview state.
2. Create synthetic draft PR only; generate synthetic A01/A02 packages; verify read-only collection and package limits/provenance.
3. Verify `GITHUB_TOKEN` `pull-requests: write`/`contents: read`/`actions: read` boundary; no PAT/App/secrets; publisher checks out only default branch.
4. Exercise live PUT create, unchanged repeat (no new version), semantic update, new-head update, stale rejection, 429/503/fallback, read-back and concurrent run behavior on synthetic PR.
5. Verify Artifacts tab rendering, commit association, links, labels, public visibility and no extra Vercel deployment; never publish real CV/application/PII.
6. Record actual observed Preview limitations/measurements; keep live step disabled outside approved pilot.

## 8. Agent/model matrix and costs

| Role | Actual model | Session/mode | Result |
|---|---|---|---|
| Commander / implementation / test / observer | `opencode-go/deepseek-v4.1-flash` | Native Commander, current session | Implemented, tested, mock pilot, report/checkpoint |
| Independent Reviewer | `opencode-go/claude-haiku-5-5` | Native subagent `ses_d8f2a47ddffe3PoxiDt0jViLg8` | PASS-WITH-NOTES (local/mock scope) after 2 correction rounds |
| Workstream D | not started | planned | Awaiting separate authorization |

**Costs:** OpenCode Go Plus included quota only; `ALLOW_EXTRA_BILLING=false`; no paid API/live writes; no additional LLM calls for report generation; no AWS/Vercel/IndexNow.

## 9. AI_AUDITLOG compliance

AI_AUDITLOG, Report Index, Audit Index and reference integrity updated in the isolated branch; no raw commit tokens added to auditlog; historical reports untouched; trust anchor unchanged.
