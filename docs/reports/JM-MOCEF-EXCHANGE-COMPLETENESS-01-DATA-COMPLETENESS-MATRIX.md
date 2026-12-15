# JM-MOCEF-EXCHANGE-COMPLETENESS-01 — MOCEF Data Completeness Matrix

**Program:** JM-PRODUCT-DEVELOPMENT-ORCHESTRA-01 · WG-B
**Worktree:** `worktrees/mays-jobsearch/jm-mocef-exchange-completeness-01`
**Branch:** `feature/jm-mocef-exchange-completeness-01` (base `12bd42bb`, version 2.14.3 unchanged)
**Scope:** MOCEF application exchange + personal career context exchange modules and their tests.
**Mode:** LOCAL_FIRST — no push, no deployment, no live provider/RIS calls, no RIS mutation.

> This file is written in the mandated order: **B01–B03 inventory first**, before any code change. Implementation results and test evidence are appended/updated after the code gates run.

## B01 — Inventory of existing MOCEF contracts and modules

| Area | Location | Responsibility |
| --- | --- | --- |
| Application format types | `src/lib/mocef/types.ts:12-152` | format constants, snapshot/operation/document types |
| Career format envelope type | `src/lib/mocef/types.ts:154-172` | `mays.career-context` envelope type |
| Strict JSON parser | `src/lib/mocef/json.ts:4-85` | duplicate-key/depth/trailing-data rejection |
| Markdown parser/validator | `src/lib/mocef/parser.ts:19-325` | single `Maschinendaten` block, schema validation, limits |
| Serializer | `src/lib/mocef/serializer.ts:3-57` | canonical stable stringify, SHA-256, Markdown writer |
| Application export | `src/lib/mocef/export.ts:6-192` | selection, snapshot projection, 250/1 MiB segmentation, templates |
| Application preview/apply | `src/lib/mocef/preview.ts:23-396` | preview statuses, conflict/version checks, session-only batch apply |
| Application exchange tests | `src/lib/mocef/exchange.test.ts:1-280`, `src/lib/mocef/parser.test.ts:1-61` | export/import/parser regressions |
| Career context domain model | `src/lib/career/knowledge.ts:1-340` | sources/facts/metrics/research/recs validation + merge |
| Career context exchange | `src/lib/career/contextExchange.ts:1-647` | export/preview/apply, URL/locator privacy, provenance trust caps |
| Career context session store | `src/lib/career/contextSession.ts:1-99` | tab/identity-bound `sessionStorage` |
| Career exchange tests | `src/lib/career/contextExchange.test.ts:1-487`, `contextTrust.test.ts`, `contextSession.test.ts` | E01–E14, H0 privacy/URL/trust regressions |
| Normative format spec | `docs/architecture/career-intelligence/MOCEF-FORMAT-SPECIFICATION-V1.md:1-162` | envelope, ops, snapshot projection, deterministic export/import promise |
| Field mapping | `docs/architecture/career-intelligence/MOCEF-FIELD-MAPPING-V1.md:1-110` | ApplicationV1 ↔ MOCEF native/projection/unsupported matrix |
| Import conflict strategy | `docs/architecture/career-intelligence/MOCEF-IMPORT-CONFLICT-STRATEGY-V1.md:1-57` | stages, conflict classes, all-or-nothing, idempotency |
| Privacy threat model | `docs/architecture/career-intelligence/MOCEF-PRIVACY-THREAT-MODEL-V1.md:1-79` | data classes, default redaction, T1–T14 |
| API/XRepo contract | `docs/architecture/career-intelligence/MOCEF-API-XREPO-CONTRACT-V1.md:1-73` | future endpoints (not implemented), RIS partial support |
| Provenance model | `docs/architecture/career-intelligence/MOCEF-DATA-PROVENANCE-V1.md:1-36` | evidence/source/provenance rules |
| Schemas | `docs/architecture/career-intelligence/schemas/MOCEF-APPLICATION-EXCHANGE-V1.schema.json`, `MOCEF-CAREER-CONTEXT-V1.schema.json` | JSON Schema draft 2020-12 |
| Templates/examples | `docs/architecture/career-intelligence/templates/*.md`, `examples/*.md` | synthetic golden fixtures parsed by tests |
| RIS BFF mapping (read-only ref) | `api/_lib/ris/map.mjs:1-290`, `api/_lib/ris/applicationsHandler.mjs:1-260` | RIS field constraints + consent preflight (analysis only, not edited) |

## B02 — What the application export contains today (baseline)

- Envelope: `format`, `schemaVersion: 1`, `kind: "portfolio"`, `documentId`, `generatedAt`, `language: "de"`, `producer: {kind:"jobsearch", name:"mays-job-matcher"}`, `exportScope`, `extensions["mays.exchange"|"mays.partition"]` (`export.ts:90-115`).
- Snapshot per application (`export.ts:31-73`): `applicationId` (= `localId`), `version`, `job` (jobId/title/companyName/location/source/originalUrl/jobOrigin), `status`, `applicationDate`, `applicationChannel`, `createdAt`, `updatedAt`.
- Opt-in only: `contact` (`includeContact`), `notes` (`includeNotes`), `followUp.note` (`includeNotes`), `documents.coverLetterDraft`/`coverLetterVersions` (`includeCoverLetters`), `documents.cvReference` (`includeCvReference`), `statusHistory`/`history` (`includeHistory`).
- Always included in non-summary export: `documents.documentStatus` when documents block is included, `salary` (expectation/offer), `followUp` without note.
- `summaryOnly` excludes documents/contact/notes/salary/followUp/history (`export.ts:56-68`).
- Templates: empty template (`export.ts:159-174`) and changes template with `extensions["mays.targets"]` (`export.ts:176-192`).

## B03 — Contract promises vs. baseline gaps

| Gap ID | Finding (baseline) | Contract reference |
| --- | --- | --- |
| G1 | `includeCoverLetters` / `includeCvReference` alone do not include the `documents` block unless `includeDocuments` is also set; workspace compensates, direct API callers silently lose selected data. | Field mapping §1 documents rows; §5 rule 5 ("never silently drop … when user requested a selected-field export") |
| G2 | `salary` is exported by default in every non-summary export, although salary expectation is listed as Personal and must be selective/redacted by default. No `includeSalary` selection exists. | Privacy threat model §1 line 8, §4; Format spec §6 |
| G3 | No exporter exists for the agreed `kind: "conflict"` / `exportScope: "conflict_report"` document although schema + example 06 define it and conflict strategy §3 requires a user-facing conflict report. | Format spec §2; schema `conflict`; example `06-version-conflict.md`; Import/conflict strategy §3 |
| G4 | Parser does not validate several schema-defined snapshot/operation fields: `salary`, `contact` limits, `applicationDate`/`applicationChannel`/`createdAt`/`updatedAt`, `statusHistory`/`history` shapes, `documents.coverLetterVersions[].jobId` vs `job.jobId`, unique version IDs; update changes `applicationDate`/`applicationChannel`/`contact`/`salary`; create `contact`/`salary`; envelope `producer`/`language`/kind↔scope constraints/conflict body. | JSON schemas; Format spec §1–§5, §8; Field mapping §5 |
| G5 | `append_history` preview does not reject a history event ID that already exists on the target, so imported history IDs can collide (reference integrity). | Field mapping history rows; Data provenance §6 chain/IDs; schema history IDs are opaque stable IDs |
| G6 | Document-level `extensions.mays.planning.applicationDeadline` (example 07) produces no preview warning; only operation-level `planning` warns. Unsupported proposed deadline is silently ignored. | Format spec §10 ("unsupported fields are reported, never silently dropped without a warning"); example 07 |
| G7 | Career-context preview silently drops `extensions`, locators, finding strength, recommendation/fact review status without warnings. | Format spec §10; Data provenance |
| G8 | RIS compatibility is only documented in architecture docs, not in an evidence report with actual BFF mapping references. | API/XRepo contract §3–§4; Field mapping §1, §4 |

## DATA COMPLETENESS MATRIX

Legend: **YES** implemented/verified; **SELECTIVE** only by explicit opt-in; **NO** not allowed by contract; **PARTIAL** exists but has a noted gap; **N/A** not applicable.

| DATA_CATEGORY | CONTRACT_REFERENCE | EXPORT_ALLOWED | EXPORT_IMPLEMENTED | IMPORT_IMPLEMENTED | ROUNDTRIP_RESULT | REFERENCE_INTEGRITY | PRIVACY_BOUNDARY | EVIDENCE | LIMITATIONS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Envelope (format/schemaVersion/kind/documentId/generatedAt/language/producer/exportScope/extensions) | Format spec §2; schemas | YES | YES (`export.ts:90-115,159-192`) | YES parse (`parser.ts:246-271`) | PASS roundtrip (parse preserves envelope, generator timestamps new) | `documentId` opaque, never auth | extensions namespaced; no secrets | `exchange.test.ts`, `parser.test.ts` | Envelope language fixed `de` in portfolio/changes-template |
| Job reference (`jobId`, title, `companyName`, `location[]`, `source[]`, `originalUrl`, `jobOrigin`) | Field mapping §1 lines 14-20; schema `job` | YES | YES (`export.ts:40`) | YES create snapshot/read-only; job immutable on update | PASS (`MOCEF_ROUNDTRIP_CONTRACT`) | `jobId` stable; source job requires http(s) URL | Public job metadata | new contract tests | RIS stores single location/source; multi-value is non-lossless for RIS |
| Application status | Field mapping `snapshot[].status`; schema `status` | YES | YES | YES via `transition_status` only | PASS | Status changes require `expectedVersion`; draft→submitted needs confirmation | Public | `exchange.test.ts:129-147`, new tests | RIS `stage` mapping; `at` server-assigned on RIS |
| Application dates/channel (`applicationDate`, `applicationChannel`, `createdAt`, `updatedAt`) | Field mapping §1 lines 26,38-39; schema | YES | YES (`export.ts:42-43,69-70`) | Dates/channel update/create; `createdAt`/`updatedAt` server-owned read-only | PASS | Server-owned timestamps never accepted from create/update (`parser.ts:275,312`) | Public/work metadata | new parser/roundtrip tests | RIS may regenerate timestamps |
| `documents.documentStatus` | Field mapping line 25; schema | YES (when documents selected) | YES | YES create/update | PASS | Enum `missing|draft|ready` validated | Non-personal metadata | new tests | — |
| `documents.coverLetterDraft` | Field mapping line 21; Format spec §6 | SELECTIVE (`includeCoverLetters`) | YES (direct selection bug G1 fixed) | YES create/update | PASS | — | Personal free text; default excluded | `MOCEF_EXPORT_CONTRACT`, `MOCEF_ROUNDTRIP_CONTRACT` | RIS max 100k; MOCEF max 50k |
| `documents.coverLetterVersions[]` | Field mapping line 22; schema `coverLetterVersion` | SELECTIVE (`includeCoverLetters`) | YES | YES via create(single) and `add_cover_letter_version`; update replace rejected | PASS | `versionId` unique; `jobId` must equal owning job; `createdAt` ISO | Personal content; default excluded | new parser/preview/reference tests | Create accepts max one version; RIS supports |
| `documents.cvReference` | Field mapping line 23; Career context model §4 | SELECTIVE (`includeCvReference`) | YES (direct selection bug G1 fixed) | YES create/update snapshot read | PASS | Opaque `cvId`/`documentId` only; no PDF/hash/raw CV | Reference-only; default excluded | new tests | RIS rejects builder CV (`builder_cv_unsupported`) |
| `contact` (name/email/phone) | Field mapping line 27; schema `contact` | SELECTIVE (`includeContact`) | YES | YES create/update | PASS | — | PII; default excluded; parser limits aligned to schema (200/320/100) | `exchange.test.ts:61-71` + new tests | RIS consent-gated writes; mass import blocked |
| `notes` | Field mapping line 28; schema | SELECTIVE (`includeNotes`) | YES | YES create/update | PASS | — | Personal free text; default excluded; max 10,000 | `exchange.test.ts:218-231` + new tests | RIS consent-gated |
| `salary` (expectation/offer) | Field mapping lines 29-30; schema `salary`; privacy model line 8 | SELECTIVE (`includeSalary`, default excluded after fix G2) | YES (explicit `includeSalary`) | YES create/update | PASS | amount>0, ISO-4217 3-letter currency, period enum validated | Personal; redacted by default | new privacy/roundtrip/parser tests | No UI checkbox in `MocefExchangeWorkspace` (frontend-owned); API opt-in only |
| `followUp` (`dueOn`, `status`, `completedAt`, `note`) | Field mapping lines 31-34; schema `followUp` | YES for dueOn/status/completedAt; note SELECTIVE (`includeNotes`) | YES (`export.ts:60-66`) | YES create/update/`set_follow_up` (null removal) | PASS | `dueOn` calendar date separate from deadline/interview | `note` personal, redacted unless notes opt-in | `exchange.test.ts:97-113,218-231` + new tests | RIS `at`/null-removal limitations; followUp null removal on RIS not proven lossless |
| `statusHistory` | Field mapping line 35; schema max 500 | SELECTIVE (`includeHistory`) | YES (`export.ts:68`) | Read-only snapshot; no bulk import (use `transition_status`) | PASS | Entries validated; opaque/derived | Personal/history; default excluded | new parser/roundtrip tests | No bulk status-history import (explicit contract limit) |
| `history` (feedback/interview/note) | Field mapping line 36; schema max 1000 | SELECTIVE (`includeHistory`) | YES (`export.ts:68`) | Read-only snapshot; new entries via `append_history` | PASS | Unique event IDs enforced in parser/preview (G5 fix) | Personal; default excluded | new tests | RIS history shape normalized on read |
| Proposed `applicationDeadline` (`extensions.mays.planning`) | Field mapping line 49; example 07; format spec §10 | Extension only (warning) | NO persistence (no source data); planning in create op is warning-only | Preview warning; never persisted | N/A — not persisted, not invented | Separate from followUp/interview | Proposal only, `user_review_required` | new warning test | No ApplicationV1/RIS field; future XRepo contract needed |
| Conflict report (`kind: "conflict"`, `conflict_report`) | Format spec §2; schema; example 06; conflict strategy §3 | YES (safe metadata only) | Baseline NO → YES `buildConflictReport` after fix G3 | Read-only; apply rejected (no operations); `exportScope` must be `conflict_report` | PASS parse/export test | target id/version/operationId + validated safe reason (character allowlist, max 500, no URL/markup/control chars); no raw notes/contact | Safe summary only | new tests | Not an apply input; UI conflict export not wired (module only) |
| Operations (`create`, `update`, `transition_status`, `append_history`, `set_follow_up`, `add_cover_letter_version`) | Format spec §4; conflict strategy; schema | YES (changes documents) | YES templates | YES preview + session apply | PASS preview/apply tests | operationId unique; expectedVersion required; owner/status/job mutation forbidden; history/cover-letter IDs checked | Confirmation for draft→submitted; no delete/send; RIS mass import blocked | `exchange.test.ts`, new `MOCEF_IMPORT_CONTRACT` | RIS writes blocked in MOCEF preview/apply; individual BFF path only |
| Forbidden: `ownerId`, tokens, cookies, CV bytes/raw text, RIS credentials, other user IDs, secrets | Format spec §3,§6; privacy model T4,T8,T9 | NO | NO (allowlist projection; parser rejects unknown keys) | Rejected (`mocef_owner_forbidden` / schema invalid) | PASS negative tests | Server-derived only | Never exported/imported; cross-identity session invalidation exists | new `MOCEF_PRIVACY_CONTRACT` tests; `contextSession.test.ts` | Live auth/RIS ownership evidence external/PENDING |
| Career envelope (`mays.career-context`: format/schemaVersion/kind/documentId/language/asOf/reviewStatus) | Format spec §7; career schema | YES | YES (`contextExchange.ts:279-347`, `serializer.ts:40-44`) | YES (`contextExchange.ts:367-438`, `parser.ts:416-432`) | PASS portable roundtrip; `reviewStatus` deliberately reset to `pending_user_review` | documentId opaque; version mismatch rejected | No auth/consent created | `contextExchange.test.ts` E01/E02/E12 + new tests | `MocefCareerDocument` parser is envelope-only; semantic validation lives in `knowledge.ts` |
| Career `sources[]` (`id`, type, label, synthetic, sensitivity, `referenceId`, coverage, locator) | Career model §1; provenance §2 | YES without locator; locator SELECTIVE (`includeLocator`) | YES; locator omitted by default | YES; locator stripped on parse/preview; secret source rejected | PASS for portable fields; locator intentionally not roundtripped by default | `referenceId` opaque preserved; `sourceIds` checked | Locator may hold paths/PII → omitted; secret sensitivity rejected; credential URLs rejected | `contextExchange.test.ts`, new roundtrip/privacy tests | includeLocator is API-only; no UI toggle |
| Career `facts[]` + source references | Career model §1-§3; provenance §1,§4 | YES | YES | YES with trust cap (new facts ≤ `self_reported`, review forced pending) | PASS portable fields; `reviewStatus`/evidence cap intentional | Every fact sourceId must resolve; duplicate IDs rejected | No automatic promotion | `contextTrust.test.ts`, `contextExchange.test.ts` | Semantic completeness not claimed by envelope parser |
| Career `derivedMetrics[]` | Career model §1; provenance §4 | YES | YES | YES | PASS (new test) | `sourceIds` must resolve | Scoped/non-authoritative | new roundtrip test | — |
| Career `researchReferences[]` | Career model §5; provenance §3 | YES (URL sanitized) | YES | YES (URL sanitized; credential URLs rejected) | PASS portable fields | `provenanceSourceId` must resolve; duplicate IDs rejected | Credential/token URLs stripped/rejected; no link following | `contextExchange.test.ts` H0-R7/H0P + new tests | URL query/fragment stripped on export |
| Career `researchFindings[]` | Career model §5; schema `finding` | YES | YES | YES with strength forced `unknown` | PARTIAL — deliberate trust downgrade (`strength` not preserved) | `referenceIds` must resolve | No evidence elevation | `contextExchange.test.ts` E01/H0-R6 | Deliberate trust rule, documented in matrix |
| Career `recommendations[]` | Career model §3,§5; schema `recommendation` | YES | YES | YES; status forced `proposed` on import | PASS portable fields; status reset intentional | `sourceIds` must resolve | AI proposals never auto-accepted | `contextExchange.test.ts` E09 + new tests | Deliberate trust rule |
| Career `openQuestions[]` | Career model §1; schema | YES | YES | YES | PASS (new test) | Strings de-duplicated on merge | User-controlled text; unsafe URLs rejected | new roundtrip test | — |
| Career `extensions` | Format spec §2; contextExchange comment | NO (opaque local data) | NO — stripped with warning after fix G7 | Ignored (deleted before validation) | Not roundtripped by design | Not interpreted as writes | May hold local identifiers; excluded | `contextExchange.ts:322-324,382-384` + new warning test | Intentionally non-portable |

## B04 — Export extension decision (AGREED categories only)

Only categories already defined by the v1 contract are touched:
1. Fix direct `documents` selection semantics for `includeCoverLetters` / `includeCvReference` (G1).
2. Move `salary` behind explicit `includeSalary` opt-in, default redacted (G2). No new personal-data category is introduced.
3. Add `buildConflictReport` for the already-defined `kind: "conflict"` / `conflict_report` envelope using only safe fields (G3).

No new persistence layer, no new MOCEF engine, no new field names beyond the optional selection flag.

## B05 — Import path review

| Stage | Module | Baseline behaviour | Risk found |
| --- | --- | --- | --- |
| Parse | `parser.ts:316-325`, `json.ts:4-85` | strict JSON, one block, size limits | schema gaps G4 |
| Validate | `parser.ts:246-291` | envelope/operations/limits | snapshot salary/history/dates not validated; kind↔scope not enforced |
| Preview | `preview.ts:144-303` | all-or-nothing statuses, version/storage/duplicate checks, sequential simulation | duplicate history event ID not rejected (G5); document planning extension not warned (G6) |
| Apply | `preview.ts:365-392` | session only, `runBatch` clone, fingerprint recompute inside lock | forged preview revalidated; stale preview rejected `mocef_preview_stale` |
| Career preview/apply | `contextExchange.ts:480-599` | confirm required, conflicts block, trust caps | normalizations not warned (G7) |
| RIS | `preview.ts:163-165,372` | remote mass import explicitly blocked | no RIS mutation; consent remains BFF-owned |

## B08 — Conflict handling and atomicity review

- Preview blocking statuses: `duplicate`, `version_conflict`, `unknown_target`, `storage_conflict`, `unsupported`, `blocked` → `canApply=false` (`preview.ts:298-301`).
- Apply: requires interactive session repository with `runBatch` (`preview.ts:373-374`); runs preview inside transaction clone, compares fingerprint, rejects if stale or blocked, requires explicit UI confirmation for `draft→submitted` (`preview.ts:375-389`).
- Session `runBatch` runs against a private clone under lock and discards the clone on error (`sessionRepository.ts:331-365`); regression exists in `exchange.test.ts:209-216`.
- No delete/send/auto-rebase/last-write-wins operations exist (`parser.ts:206-208`).
- Gap: duplicate history event IDs (G5) could collide; fix in preview.

## B10 — RIS interface compatibility (read-only analysis; no RIS mutation)

Evidence from this repository only: `docs/architecture/career-intelligence/MOCEF-API-XREPO-CONTRACT-V1.md:43-73`, `MOCEF-FIELD-MAPPING-V1.md:7-50,84-99`, `api/_lib/ris/map.mjs:63-184`, `api/_lib/ris/applicationsHandler.mjs:110-140,196-250`.

| MOCEF field/operation | RIS BFF/domain compatibility | Limitation / action |
| --- | --- | --- |
| `job.location[]` / `job.source[]` | RIS mapper rejects multiple values (`unsupported_location_multiple`, `unsupported_source_multiple`); manual empty location → `""` (`map.mjs:44-67`) | Non-lossless multi-value; report warning to user; no bulk import in MOCEF |
| `job.companyName` / `originalUrl` | Mapped to RIS `company` / `url` (`map.mjs:69-83`) | Exact value at BFF; field rename internal |
| `documents.cvReference` | RIS rejects `cvSource: "builder"` with `builder_cv_unsupported` (`map.mjs:104-113`) | Builder CV reference is read/display only, not RIS-writable |
| `documents.coverLetterDraft` | RIS max 100,000 vs MOCEF 50,000 (`map.mjs:98-100`) | MOCEF bound is stricter, lossless within v1 |
| `status` / `transition_status` | RIS mapper maps 7 statuses, `confirm: status === "submitted"`; consent preflight `requireGrantedApplicationConsent` (`applicationsHandler.mjs:113-129,237-243`) | `at` timestamps are server-assigned/advisory on RIS, not lossless |
| `followUp` | `toRisPatch` passes `followUp` through (`map.mjs:134-137`); UI bridge drops null (`remoteSessionRepository.ts`: `followUp ?? undefined` → omitted in JSON) | Follow-up removal on RIS not proven; contract says confirm with RIS; mass import blocked |
| `history` / `append_history` | RIS history endpoint exists (`POST ?action=history`, `applicationsHandler.mjs:215-222`); RIS-derived statusHistory from history (`map.mjs:251-268`) | No bulk status-history import; history read-only in snapshot |
| `salary`, `contact`, `notes` | Accepted by RIS create/patch passthrough; writes require GRANTED consent (`map.mjs:129-160`) | Consent remains server-side; MOCEF remote mass import blocked |
| `applicationDeadline` extension | No RIS or ApplicationV1 field | Planning-only warning; separate XRepo contract required |
| Mass import / `applyMocefImport` on RIS | Blocked in preview (`blocked`) and apply (`mocef_ris_import_blocked`) | Authorized RIS export + session import remain; no direct RIS calls |
| RIS auth/owner | BFF verifies token + test-user allowlist + derives `ownerId` from `identity.sub` (`applicationsHandler.mjs:154-185`) | No MOCEF client credential handling; live RIS acceptance PENDING |

## B11 — Privacy and identity boundary verification

- Owner identity: `ownerId` forbidden in create/update/snapshot; parser allowlists reject it; target IDs only address the current repository (`parser.ts:155,216-218`; `preview.ts:190-197`).
- Export defaults: contact/notes/cover letters/CV reference/history excluded unless explicitly selected; salary now excluded unless `includeSalary: true`; summary excludes optional blocks (`export.ts:31-73`).
- Career context: no raw CV/PDF, locators omitted by default, `extensions` stripped, secret sources rejected, credential-bearing URLs rejected or stripped, imported review/evidence can never be promoted (`contextExchange.ts`, `knowledge.ts`).
- Session identity: career context session keys bound to `authProfileKey`; other identities cleared (`contextSession.ts:15-20,68-78`); application repository generation invalidation (`sessionRepository.ts:30-33,351-362`).
- No RIS consent is created/inferred; remote writes blocked in MOCEF import.

## B12 — Owner acceptance checklist

Practical checklist for the owner (local only; no deployment):

1. Open MOCEF workspace, export selected applications with **no** checkboxes: confirm job/status/dates only; no contact, notes, cover letters, CV reference, history, salary, follow-up note.
2. Enable each opt-in checkbox individually: confirm the corresponding category appears in the Markdown machine block; confirm `includeHistory` includes statusHistory/history; confirm follow-up note requires notes opt-in.
3. Confirm salary is absent by default and present only when explicitly selected through the API option `includeSalary: true` (UI toggle is a documented follow-up).
4. Export a portfolio, re-import its Markdown as a preview: portfolio is read-only and rejected for apply; no write occurs.
5. Create/update/status/history/follow-up/cover-letter changes document: preview every item, confirm `draft→submitted` requires explicit confirmation, apply atomically in session repository, verify equal data on re-export.
6. Force a version conflict (change target after preview): preview blocks with `version_conflict`/stale fingerprint; nothing is partially applied.
7. Attempt RIS import: preview items are `blocked` and apply throws `mocef_ris_import_blocked`; no RIS/BFF call or mutation.
8. Career context export → preview → apply: confirm preview, `reviewStatus` stays `pending_user_review`, research strength forced `unknown`, recommendations `proposed`, locator/extensions not exported; no secret/credential URL present.
9. Switch identity in the same tab: confirm previous career context session is cleared and no context is restored across profiles.
10. Error paths: invalid schema version, duplicate JSON key, >1 MiB, >100 ops, >250 snapshot, ownerId injection, duplicate history/cover-letter IDs are rejected without echoing private content.

## Implementation and test evidence (final)

### Code changes (owned scope only)

| Gap | File | Change |
| --- | --- | --- |
| G1 | `src/lib/mocef/export.ts` | `includeCoverLetters` / `includeCvReference` now imply the `documents` block for direct callers; `includeDocuments` remains supported. |
| G2 | `src/lib/mocef/export.ts` | New optional `includeSalary` selection; salary expectation/offer now redacted unless explicitly selected and never in `summaryOnly`. |
| G3 | `src/lib/mocef/export.ts` | Added `buildConflictReport` for `kind: "conflict"` / `exportScope: "conflict_report"` with safe metadata only; `safeReason` is trimmed and validated against a strict character allowlist (max 500, no URLs/markup/control characters). |
| G4 | `src/lib/mocef/parser.ts` | Added schema-aligned validation: salary, contact limits, snapshot dates/channel/history/statusHistory, cover-letter version jobId/unique-ID/date/language/model, create/update contact/salary/date/channel checks, producer/language, kind↔exportScope constraints for all four kinds (portfolio, changes, conflict, template), conflict body/op count, planning fields, `confirmed` boolean, external storage rejected. |
| G5 | `src/lib/mocef/parser.ts`, `src/lib/mocef/preview.ts` | Duplicate history event IDs rejected in snapshot parsing and `append_history` preview; duplicate cover-letter version IDs rejected; cover-letter version timestamp validated in preview. |
| G6 | `src/lib/mocef/preview.ts` | Document-level `extensions.mays.planning.applicationDeadline` now produces the planning-only warning; still never persisted. |
| G7 | `src/lib/career/contextExchange.ts` | Career preview emits warnings when extensions/locators are dropped, finding strength is reset to `unknown`, or review/status is reset; parser-scoped dropped-field facts ensure the warnings also fire on the real Markdown/JSON parse path. |
| G8 | this report | RIS compatibility analysis recorded with repository-only evidence (B10); no RIS/API/infrastructure files touched. |
| Safety | `src/lib/mocef/parser.ts` | `ownerId` in snapshot or create input now returns `mocef_owner_forbidden`; create input still rejects other server-owned fields. |

### Test groups established

`src/lib/mocef/exchangeCompleteness.test.ts` contains the mandated groups:
`MOCEF_EXPORT_CONTRACT`, `MOCEF_IMPORT_CONTRACT`, `MOCEF_ROUNDTRIP_CONTRACT`, `MOCEF_PRIVACY_CONTRACT`.

### Commands executed (real results)

| # | Command | Exit code | Result |
| --- | --- | --- | --- |
| 1 | `npx vitest run src/lib/mocef/exchangeCompleteness.test.ts src/lib/mocef/exchange.test.ts src/lib/mocef/parser.test.ts src/lib/career/contextExchange.test.ts src/lib/career/contextTrust.test.ts src/lib/career/contextSession.test.ts` | `0` | PASS — 6 files, 86 tests passed (correction round 1: includes Markdown-path warning test, conflict/template scope rejection tests, hostile safeReason test) |
| 2 | `npx vitest run src/components/MocefExchangeWorkspace.test.tsx src/components/MocefExchangeWorkspace.privacy.test.tsx src/components/MocefExchangeWorkspace.inflight.test.tsx src/components/MocefWorkflowPanel.test.tsx src/components/CareerContextExchange.test.tsx src/components/ApplicationsSection.identityContext.test.tsx` | `0` | PASS — 6 files, 19 tests passed |
| 3 | `npx tsc -b --pretty false` | `0` | PASS — no diagnostics |
| 4 | `npm run build` | `0` | PASS — `tsc -b && vite build`, 418 modules transformed, built in 1.47s (Vite config extension warning and >500 kB chunk warnings pre-existing) |

### Deliverable 1 summary counts

- Total data categories in matrix: **27** (18 application-exchange, 9 career-context).
- `EXPORT_ALLOWED = YES/SELECTIVE`: **24**; extension-only **1** (`applicationDeadline`, warning, never persisted); `NO` **2** (forbidden owner/token/CV/secret class; career `extensions` intentionally non-portable).
- `EXPORT_IMPLEMENTED = YES`: **24** of the 24 allowed categories (selective where marked); planning remains warning-only, forbidden/extension categories remain excluded by design.
- `IMPORT_IMPLEMENTED`: **24** categories have a validated parse/import path (2 of them are read-only snapshot/conflict validation without write-apply; `statusHistory`/`history` are never bulk-applied, conflict reports are never applied); planning is warning-only; forbidden fields are rejected; career `extensions` are ignored with a warning.
- `ROUNDTRIP_RESULT`: **24 PASS** (including negative/privacy roundtrip and parse/export roundtrip for conflict report); **1 PARTIAL** (career research finding `strength` deliberately reset to `unknown`); **2 not roundtripped by design** (planning deadline not persisted, career extensions dropped with warning).
- Test counts: focused MOCEF/career = **86 passed** (6 files); focused MOCEF/career UI regressions = **19 passed** (6 files).
- Correction round 1 (WG-B, after independent review of `fd0c3146`):
  - M1 fixed: `parseCareerContextJson` records dropped extensions/locators/strength-reset facts in a parser-scoped weak map; `previewCareerContextImport` reads them so the three warnings fire on `parseCareerContextMarkdown → previewCareerContextImport` (and `parseAndPreviewCareerContextMarkdown`). Object-path warning behaviour retained.
  - M2 fixed: `validateApplicationDocument` now enforces `kind: "conflict"` → `exportScope: "conflict_report"` and `kind: "template"` → `exportScope: "template"`.
  - L2 fixed (in scope): `buildConflictReport` validates `safeReason` against a strict character allowlist (trimmed, max 500, no URLs/markup/control characters) and throws `mocef_schema_invalid`.
  - L3 fixed: corrected line citations for timestamp rejection and career-context validation in this matrix.
  - L4 not in WG-B ownership: salary UI toggle moves to WG-C (`src/components/**` untouched).

### What remains open / unverified

- No UI checkbox for `includeSalary` in `MocefExchangeWorkspace.tsx` (frontend-owned file not changed); salary is redacted by default and selectable via the module API only.
- Conflict report exporter is module-level; no UI action wired.
- RIS live acceptance, consent GRANTED/WITHDRAWN paths, and remote writes remain unverified by design (no live RIS call, no deployment).
- RIS `followUp` null removal through the existing UI bridge remains unproven (documented limitation; `remoteSessionRepository.ts` omits `undefined` in JSON).
- `MocefCareerDocument` envelope parser does not claim semantic validation; semantic validation stays in `knowledge.ts`/`contextExchange.ts`.
- Full `npm test` matrix was not run (not required for this task; only the approved focused vitest files, `tsc -b --pretty false`, and `npm run build` were executed).
