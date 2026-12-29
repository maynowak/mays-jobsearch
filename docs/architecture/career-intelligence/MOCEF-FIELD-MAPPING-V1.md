# MOCEF Field & Capability Matrix v1

> **Implementation status note (Wave B, 2026-12-27):** This document is a retained MOCEF v1 design baseline from the original 2.8.0/2.9.0 architecture work; it does not mean the feature is unimplemented. MOCEF/1 parser, export, preview, session-only atomic import/apply, read-only portfolio comparison, Career Dashboard and Career Context are implemented and verified in production baseline `v2.17.5` / `5ad627e`. **Remote-MOCEF-Apply and all remote writes remain BLOCKED.** Normative rules and limitations below remain the design baseline and require separate review where current behavior differs. See [MOCEF implementation status](README.md).

Legend: **N** native ApplicationV1/RIS field; **P** projection/derived; **R** reference-only; **X** unsupported/extension; **N/A** not applicable.

## 1. ApplicationV1 → MOCEF application exchange

| MOCEF v1 path | ApplicationV1 source | Status | RIS ApplicationV1 | Roundtrip / notes |
|---|---|---|---|---|
| `target.storage` | repository kind | **P** | `session`/`ris` | Never trusted as authorization; server selects storage |
| `session adapter` | SessionApplicationV1 flat fields | **P** | not RIS | Flat coverLetterDraft/documentStatus/cvReference and null removal need explicit adapter; no automatic job mutation |
| `target.id` | `applicationId` | **N** | `applicationId` | Required only for existing target; create omits |
| `snapshot[].applicationId` | `applicationId` | **N** | `applicationId` | Read-only; server-owned |
| `snapshot[].version` | `version` | **N** | `version` | Read-only; import ignores |
| `snapshot[].job.jobId` | `job.jobId` | **N** | `job.jobId` | Exact |
| `snapshot[].job.title` | `job.title` | **N** | `job.title` | Exact |
| `snapshot[].job.companyName` | `job.companyName` | **N** | `job.company` | Field renamed at BFF; exact value |
| `snapshot[].job.location` | `job.location[]` | **N** | one string | RIS rejects multiple locations; manual empty location uses `""` |
| `snapshot[].job.source` | `job.source[]` | **N** | one string | RIS rejects multiple values |
| `snapshot[].job.originalUrl` | `job.originalUrl` | **N** | `job.url` | http(s) only |
| `snapshot[].job.jobOrigin` | `job.jobOrigin` | **N** | derived `manual` | Missing means `source` in legacy data |
| `snapshot[].documents.coverLetterDraft` | `documents.coverLetterDraft` | **N** | supported | Max 100k in RIS mapping; selective release |
| `snapshot[].documents.coverLetterVersions[]` | `documents.coverLetterVersions` | **N** | supported | IDs/timestamps/content; PII-risk selective |
| `snapshot[].documents.cvReference` | `documents.cvReference` | **N** | uploaded CV only | Builder CV references are rejected by RIS mapping (`builder_cv_unsupported`) |
| `snapshot[].documents.documentStatus` | `documents.documentStatus` | **N** | supported | `missing|draft|ready` |
| `snapshot[].applicationDate` | `applicationDate` | **N** | supported | ISO timestamp with explicit `Z`/offset; stored legacy calendar-only `YYYY-MM-DD` is normalized at the export boundary to `YYYY-MM-DDT00:00:00.000Z` (technical anchor, not apply time); invalid values block export explicitly |
| `snapshot[].applicationChannel` | `applicationChannel` | **N** | supported | `online|email|portal|postal|other` |
| `snapshot[].contact` | `contact` | **N** | supported | Selective release; default omit; PII |
| `snapshot[].notes` | `notes` | **N** | supported | Free text; selective/PII |
| `snapshot[].salary.expectation` | `salary.expectation` | **N** | supported | amount/currency/period |
| `snapshot[].salary.offer` | `salary.offer` | **N** | supported | amount/currency/period |
| `snapshot[].followUp` | `followUp` | **N** | supported | `dueOn` calendar date; not application deadline |
| `snapshot[].followUp.dueOn` | `followUp.dueOn` | **N** | supported | Wiedervorlage only |
| `snapshot[].followUp.status` | `followUp.status` | **N** | supported | `open|completed` |
| `snapshot[].followUp.completedAt` | `followUp.completedAt` | **N** | supported | ISO timestamp |
| `snapshot[].status` | `status` | **N** | `stage` | Map seven statuses only |
| `snapshot[].statusHistory` | `statusHistory` | **N/P** | derived if absent | Read-only, opaque/derived entries; no bulk import of history |
| `snapshot[].history` | `history` | **N** | history | feedback/interview/note; read-only in snapshot |
| `snapshot[].createdAt` | `createdAt` | **N** | supported | Server timestamp |
| `snapshot[].updatedAt` | `updatedAt` | **N** | supported | Server timestamp |
| `snapshot[].ownerId` | `ownerId` | **N** | server-owned | MUST NOT appear in import/create; optional only internal |
| `operations[].operationId` | none | **X** | none | Idempotency key, not a domain field |
| `operations[].expectedVersion` | `version` target | **N/P** | required | Must match current version; required for all mutations |
| `operations[].input` (create) | `CreateApplicationDraftInputV1` | **N** | supported subset | No status/owner/ID/timestamps |
| `operations[].changes` (update) | `UpdateApplicationDraftInputV1` | **N** | supported subset | Cannot change job/status/version/IDs; `job` mutation is not in ApplicationV1 |
| `operations[].to` / transition | `TransitionApplicationStatusInputV1` | **N/P** | supported | `draft→submitted` needs confirmed; optional `at` is server-assigned on RIS and must not be treated as lossless |
| `operations[].event` | feedback/interview/note | **N** | supported | `interview.scheduledAt` is appointment |
| `operations[].followUp` | set follow-up | **N/P** | supported | Separate from deadline/interview; `null` removal semantics require RIS confirmation |
| `operations[].version` (cover letter) | cover-letter version | **N** | supported | Exact existing version contract |
| `extensions.mays.planning.applicationDeadline` | none | **X** | unsupported | Proposed external deadline; not persisted/RIS |
| `extensions.mays.planning.verification` | none | **X** | none | `user_review_required` etc.; no auto-trust |
| `delete` operation | repository delete | **X** | supported by BFF but not MOCEF v1 | Deliberately excluded; deletion remains explicit UI/API |
| send/apply/submit-to-employer | none | **X** | none | Never in MOCEF |

## 2. CV, profile and career-context fields

| MOCEF path | Existing source | Status | Notes |
|---|---|---|---|
| `sources[].id` | source metadata | **X** | Context-local ID, no auth meaning |
| `sources[].type=cv` | `CvDocument`/`ApplicationCvReferenceV1` | **R** | Opaque `cvId`/documentId/label only; no PDF/raw text |
| `sources[].type=application_snapshot` | ApplicationV1 projection | **R/P** | Authorized snapshot metadata only |
| `sources[].type=user_statement` | user input | **X** | `self_reported`, no invented fact |
| `sources[].type=research` | external citation | **X** | Requires provenance/citation |
| `facts[].statement` | derived/supplied fact | **X** | Must be reviewed; not an authoritative CV |
| `facts[].evidenceStatus` | provenance | **X** | `source_supported|self_reported|derived|research_supported|unknown` |
| `facts[].sourceIds` | provenance | **X** | Must point to local sources |
| `researchReferences[].citation` | external source | **X** | Verifiable citation; synthetic must say synthetic |
| `researchFindings[].referenceIds` | research | **X** | Findings are not user facts |
| `recommendations[].status` | AI proposal | **X** | `proposed|accepted|rejected`; user review required |
| `derivedMetrics[].method/scope` | dashboard | **P** | Must declare snapshot scope; no global claim |
| raw CV PDF/text | CV domain | **X** | Never in MOCEF |
| auth token/cookie/secret | none | **X** | Never in MOCEF |
| search-profile data | search-profile consent domain | **X** | Not part of MOCEF v1 |

## 3. Capability matrix by operation

| Capability | MOCEF v1 | ApplicationV1 | RIS BFF | Notes |
|---|---|---|---|---|
| Read portfolio | `portfolio` snapshot | list/get/export | GET/export | Selective fields; authorized scope |
| Read metrics | not a MOCEF operation | none | GET `action=metrics` available | Dashboard may use an authorized server-side metric endpoint; no new endpoint in MOCEF |
| Create draft | `create` | create | POST | IDs/status/version server-owned |
| Update fields | `update` | update/patch | PATCH | expectedVersion mandatory |
| Status transition | `transition_status` | transitionStatus | POST status | `confirmed` for submitted |
| Add feedback/interview/note | `append_history` | add* | POST history | Interview timestamp distinct |
| Set follow-up | `set_follow_up` | update followUp | PATCH | Wiedervorlage only |
| Add cover letter version | `add_cover_letter_version` | addCoverLetterVersion | POST cover-letter | Existing version contract |
| Delete | **not supported** | delete | DELETE | explicit UI only |
| Send/apply | **not supported** | none | none | never automatic |
| Application deadline | extension only | absent | absent | future contract |
| Builder-CV reference | snapshot/read display | ApplicationV1 supports | RIS rejects | document limitation |
| Full CV content | **not supported** | CV domain | CV BFF | reference only |

## 4. Unsupported / future fields

- `applicationDeadline` is not part of ApplicationV1 or RIS ApplicationV1. It remains a namespaced planning extension until a coordinated schema/RIS change.
- Multiple `job.location` values are supported by ApplicationV1 but RIS stores one string; export/import must mark this as non-lossless for RIS.
- Builder-CV references are supported by ApplicationV1 but not by the current RIS mapper.
- Status history bulk import is unsupported; use one explicit transition per operation.
- Deletion, sending, employer submission, attachments/PDF storage, job-board accounts, salaries beyond the existing three fields and search-profile data are outside MOCEF v1.

## 5. Compatibility rules

An importer MUST:

1. reject `ownerId`, `applicationId` in create input, computed timestamps and server-owned version fields from clients;
2. require `expectedVersion` for all existing-target mutations;
3. preserve supported values on no-op roundtrip;
4. report unsupported fields and RIS-only limitations before applying anything;
5. never silently drop contact/CV/notes when the user requested a selected-field export;
6. treat `applicationDeadline`, `followUp.dueOn` and interview `scheduledAt` as distinct values.
