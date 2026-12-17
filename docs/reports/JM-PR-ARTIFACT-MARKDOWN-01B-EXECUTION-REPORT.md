# JM-PR-ARTIFACT-MARKDOWN-01B — Execution Report

**Status:** `LOCAL VERIFIED — SECURITY REVIEW PASSED (LOCAL/SYNTHETIC) — LOCAL PUBLISHER INTEGRATION READY (NO LIVE PUBLICATION IMPLEMENTED)`
**Task:** Deterministic PR Artifact Evidence Contract and Markdown Generator
**Project:** `maynowak/mays-jobsearch` · **Repository visibility:** public
**Branch:** `feature/jm-pr-artifact-markdown-01`
**Base:** main `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7` · **Version:** `2.15.1` (unchanged)
**Release impact:** NONE · **Target version:** unchanged
**Local checkpoint:** this signed local branch checkpoint (no push, no PR, no main merge)
**Dependency:** `JM-PR-ARTIFACT-MARKDOWN-01A` (`DISCOVERY_ACCEPTED`)

## 1. Scope delivered

- `scripts/pr-artifacts/constants.mjs` — versioned schema/state/profile/allowlist constants and profile contracts.
- `scripts/pr-artifacts/sanitize.mjs` — UTF-8/control/invisible-character checks, Markdown escaping, URL/active-content/secret/PII sanitization.
- `scripts/pr-artifacts/validate.mjs` — strict fail-closed evidence validation, mandatory metadata, separate status dimensions, conflict/stale/PASS rules, commit-specific references.
- `scripts/pr-artifacts/render.mjs` — deterministic Markdown renderer for A01–A06, semantic/content hash computation, stable names, DID/DONE/OPEN/BLOCKED, tables, provenance, explicit missing-data indicators, configurable 256 KiB body cap.
- `scripts/pr-artifacts/generate.mjs` — local CLI; outside-repository/realpath/symlink output protection, 1 MiB input cap, exit codes 0/1/2; no network or publication.
- `scripts/pr-artifacts/index.mjs` — public library entry for future Workstream C integration.
- `scripts/pr-artifacts/README.md` — contract, security boundaries, CLI and integration notes.
- `tests/pr-artifacts/evidence-fixtures.mjs`, `evidence-contract.test.mjs`, `generator.test.mjs` — synthetic fixtures and positive/negative regression suites.
- AI_AUDITLOG, Report Index, Audit Index and this report.

**Not implemented:** live GitHub publication, privileged publisher workflow, attachments, workflow permission changes, GitHub CLI extension install, PAT/GitHub App, AWS/Vercel/IndexNow/release/tag/main merge, LLM calls in rendering.

## 2. Evidence contract (schemaVersion 1)

Mandatory fields: `schemaVersion`, `taskId`, `repository`, `pullRequestNumber`, `baseSha`, `headSha`, `testedSha`, `evidenceSource`, `evidenceTimestamp`, `artifactProfile`, `evidenceReferences`, `verificationStatus`, plus separate `engineeringStatus`, `qaResult`, `securityStatus`, `publicationStatus`, `ownerAuthorization`.

Conditional mandatory: `workflowRunId` and `workflowRunAttempt` when `evidenceSource: github-actions`.

Allowlisted optional content: `did`, `done`, `open`, `blocked`, `checks`, `metrics`. Unknown top-level/nested fields and unsupported schema versions fail closed. Evidence references require `{id,label,reference,commitSha}`; `commitSha` must equal `testedSha`.

Supported states: `PASS`, `FAIL`, `PARTIAL`, `SKIPPED`, `NOT_RUN`, `NOT_APPLICABLE`, `NO_DATA`, `ACCESS_BLOCKED`, `STALE`, `BLOCKED`.
Owner authorization is separate: `NOT_APPLICABLE`, `NOT_REQUIRED`, `PENDING`, `APPROVED`, `REJECTED`, `BLOCKED`.

Strict semantics:
- Missing evidence never infers `PASS`; narrative `did`/`done`/`metrics` never substitute for machine checks.
- If `testedSha != headSha`: `verificationStatus` must be `STALE`; no status dimension or check may be `PASS`.
- Any `PASS` dimension requires `verificationStatus: PASS`, matching commit references, a PASS check in the relevant category (`engineering` / `quality` / `security`), no non-PASS check except `NOT_APPLICABLE`, and consistent dimensions.
- Duplicate check IDs with different content fail as `CONFLICTING_EVIDENCE`.
- A03–A06 omit only unsupported `PASS`/`NOT_APPLICABLE` checks; unsupported non-pass checks are rejected `UNSUPPORTED_PROFILE_CHECK` and cannot be hidden.
- `pullRequestNumber: 0` is reserved for `evidenceSource: local-synthetic`.

### Evidence-source mapping

| Schema field / source | Existing project evidence mapped by future collector | B behavior |
|---|---|---|
| `taskId`, `repository`, `pullRequestNumber` | PR metadata / task report ID | Explicit input; no repo file inclusion |
| `baseSha`, `headSha`, `testedSha` | PR base/head and actual tested commit (never inferred from merge SHA) | Strict full SHA validation |
| `evidenceSource`, `workflowRunId`, `workflowRunAttempt` | Workflow run metadata / local synthetic source | Conditional validation; volatile fields excluded from semantic hash |
| `verificationStatus`, `engineeringStatus`, `qaResult`, `securityStatus`, `publicationStatus`, `ownerAuthorization` | Release classification, QA/Playwright/Vitest/CodeQL/audit evidence, publication/owner gates | Separate dimensions; no inference/conflation |
| `evidenceReferences`, `checks`, `metrics`, `did`/`done`/`open`/`blocked` | `REPORT_INDEX.json`, `RELEASES.json`, `SHA_EVIDENCE.json`, AI audit/report files, Vitest/Playwright JSON/Markdown evidence | Explicit sanitized text/structured input only; no arbitrary repository reads |
| `artifactProfile` | A01–A06 profile contract | Stable name + supported category filtering |

Existing validators/templates inspected for reuse: `docs/templates/EXECUTION_LOG_TEMPLATE.md`, `docs/templates/SUBAGENT_REPORT_TEMPLATE.md`, release-management JSON/ledger/trust-anchor contracts, `check-pr-classification.mjs`, `safe-path.mjs`, `release-consistency.mjs`, Vitest/Playwright evidence formats. Workstream B keeps the generator self-contained and dependency-free; the future collector will map canonical reports into this schema.

## 3. Profiles and stable artifact names

| Profile | Title | Artifact name | Scope |
|---|---|---|---|
| A01 | Engineering Summary | `jm-a01-engineering-summary` | Complete (all categories) |
| A02 | Quality Acceptance | `jm-a02-quality-acceptance` | Complete (all categories) |
| A03 | Security and Privacy | `jm-a03-security-privacy` | security, privacy, governance, general |
| A04 | UX Visual Acceptance | `jm-a04-ux-visual-acceptance` | ux, engineering, general |
| A05 | Release Readiness | `jm-a05-release-readiness` | release, governance, quality, security, engineering, general |
| A06 | SEO and GEO Acceptance | `jm-a06-seo-geo-acceptance` | seo, geo, engineering, general |

Stable section order: Metadata, Status Overview, DID, DONE, OPEN, BLOCKED, Metrics, Evidence Checks, Check Status Counts, Evidence References, Provenance. All values are escaped; missing sections render explicit `NO_DATA`/`NOT_APPLICABLE` indicators.

## 4. Security and privacy controls

- Explicit top-level and nested field allowlists; unknown schema/keys fail closed.
- UTF-8 validation; C0/C1 control chars, line breaks, bidi overrides and zero-width/BOM chars rejected.
- Markdown escaping for all user text; underscores escaped at emphasis boundaries while enum identifiers stay readable.
- Unsafe active content rejected: script/iframe/embed/form/svg/math/img etc., event handlers, `javascript:`/`vbscript:`/`data:` active schemes, `file://`, bare http(s)/ftp/www/mailto URLs, Markdown links/images.
- Secret/PII patterns rejected without echoing values: private keys, GitHub/GitLab/Google/Slack/OpenAI/AWS token patterns, JWTs/Bearer, password/secret/api-key assignments, labeled/bare 12-digit AWS account IDs, e-mail, phone.
- No arbitrary repository-file inclusion; no complete auditlog/CI log fields; explicit 256 KiB default rendered-body cap; CLI 1 MiB input cap; output must resolve outside this repository via realpath and existing symlink outputs are refused; output opened with `O_NOFOLLOW` when supported.
- Public repository: initial acceptance uses synthetic fixtures only; no real CVs, applications, profile data, credentials or personal data.

## 5. Tests and acceptance evidence

| Command / check | Result |
|---|---|
| `npx vitest run tests/pr-artifacts` | **52/52 PASS** (2 files) |
| `npx vitest run tests/pr-artifacts tests/release-management` | **305/305 PASS** (13 files; 253 release-management + 52 pr-artifacts) |
| `npm run build` | **PASS** (exit 0) |
| `npm run release:verify` | **6/6 PASS** |
| `npm run audit:check` | **PASS** (0 new findings) |
| Report Index / Reference Integrity | **PASS**, drift none |
| Trust-Anchor `SHA_EVIDENCE.json` | **unchanged** (`5faefb1df9c21c874cba353c7f96edbf70d0f03449c0a7ca68d8739353c12a9d`) |
| Version / release | unchanged `2.15.1`; no tag/release/deploy |

Coverage includes: valid evidence, missing evidence, invalid schema/unknown fields, malformed SHA, tested-SHA mismatch/stale, failed/skipped/cancelled/partial, conflicting evidence, secret/PII/unsafe Markdown/oversized reports, deterministic rendering, semantic hash stability, QA vs owner approval, A01–A06 profile contracts, CLI location/symlink/input limits.

## 6. Local synthetic acceptance reports (P5)

Both output files are outside repository-indexed paths under `/tmp/opencode/pr-artifact-b-acceptance/` and are byte-identical on regeneration.

| Profile | File | Bytes | Content SHA-256 | Semantic hash | CLI wall time |
|---|---|---:|---|---|---:|
| A01 Engineering Summary | `A01.synthetic.md` | 4035 | `e0c8f96b074b1f0c806ab0c347ee023e7512bd2ead06fae015dc823ca60fa41a` | `d340f664b016bf941aa178f187718cd0dad2c5c3f9779d2ab9b5475f7dd1a46b` | 59 ms |
| A02 Quality Acceptance | `A02.synthetic.md` | 4859 | `43c06070ab896c5ee510ae063815add43c954fdacce434dc300ef80aae4fb633` | `5b9e8fc293329d0c02166c9448e0ff8ee9a594bb736e470603e85b985f73c596` | 56 ms |

- CLI summaries (`A01.summary.json`, `A02.summary.json`) are exact CLI output; durations are in separate `measurements.json`.
- Evidence source mapping: both use `evidenceSource: local-synthetic`, `pullRequestNumber: 0`, synthetic SHA placeholders (not real commits), no real evidence or PII.
- A01/A02 are complete profiles: unsupported categories omitted = 0. A02 demonstrates separate `PARTIAL`/`NOT_RUN`/`PENDING` statuses, explicit FAIL/SKIPPED/NOT_RUN/NOT_APPLICABLE rows, and owner authorization separate from QA.
- Generation overhead: CLI wall time 59/56 ms including Node startup, no network/API calls, no LLM calls, no attachments.

## 7. Independent review (Claude Haiku 5.5, `opencode-go/claude-haiku-5-5`, session `ses_d8f2a47ddffe3PoxiDt0jViLg8`)

- **Round 1:** FAIL — fail-open findings H1/H1b (stale status dims/checks), H2 (narrative PASS), H3 (cross-dimension conflicts), H4 (hidden unsupported FAIL check), Medium M1–M4 (invisible chars, bare URLs, 12-digit/Slack tokens, optional commit refs), Low L1–L5. All addressed in correction round 1.
- **Round 2:** PASS-WITH-NOTES — remaining Medium (GitLab/Google secret patterns), Low labelling/CLI/summary items addressed in correction round 2.
- **Final confirmation:** **PASS-WITH-NOTES, no blocking findings**. Reviewer confirmed 52/52 tests, secret probes, summary reproducibility, sample hashes and CLI safety.
- **Residuals:** secret detection is pattern-based (unknown high-entropy/other token formats may pass; no secrets should ever be placed in evidence input); local CLI stat→read window and repository guard only cover this repository (writing elsewhere allowed by design); no live publication/publisher implemented; Preview contracts may change. Final target scope is **local/synthetic only, no live publication**.

## 8. Agent/model execution matrix and costs

| Role | Actual model | Mode / session | Result |
|---|---|---|---|
| Commander / Implementation / Test / Observer | `opencode-go/deepseek-v4.1-flash` | `NATIVE_COMMANDER`, current native session | Implemented contract/generator/CLI/tests; local samples; gates PASS |
| Independent Reviewer | `opencode-go/claude-haiku-5-5` | Native subagent session `ses_d8f2a47ddffe3PoxiDt0jViLg8` | PASS-WITH-NOTES after 2 correction rounds |
| Workstreams C/D | not started | planned | awaiting authorization/acceptance |

**Costs:** included OpenCode Go Plus subscription quota only; `ALLOW_EXTRA_BILLING=false`; no paid API calls; no additional LLM calls for rendering; no network publication; no AWS/Vercel/IndexNow activity.

## 9. Limitations

- No live GitHub PR Artifact publication, publisher workflow, attachments or preview UI test in this workstream.
- No collector/adapter implementation for existing reports yet; schema/source mapping is defined for future Workstream C integration.
- No product code, version change, tag, release, main merge, push or PR; local signed checkpoint remains on isolated branch.