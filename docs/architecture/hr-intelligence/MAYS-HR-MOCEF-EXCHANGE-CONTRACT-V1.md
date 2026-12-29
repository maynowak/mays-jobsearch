# Mays HR MOCEF Workspace Exchange — Contract v1 Alpha

**Status:** Draft for owner review; not published; no product import/export UI.
**Format:** `mays.hr-workspace-exchange`
**Schema ID:** `https://mays.app/schemas/mocef/hr-workspace-exchange/v1`
**Schema version:** integer `1`, independent of Career/Application MOCEF versions.

## 1. Scope and compatibility boundary

This is a new HR-specific envelope. It does not extend or reinterpret either existing format:

- `mays.application-exchange` remains an ApplicationV1 application/snapshot/operation contract.
- `mays.career-context` remains a read-only Career-context draft/context envelope.

The current Career MOCEF workspace is coupled to `ApplicationRepository`, `SessionApplicationV1` and application-specific `preview/apply` functions. It is not an HR write target. The current MOCEF parser dispatches only to the two formats above. HR content must use the dedicated `src/lib/mocef/hr/*` contract and validator and must never enter ApplicationV1 apply.

This package provides types, schema, pure validation/serialization and synthetic fixtures only. It adds no UI, HR repository, persistence, backend, permission, API or external AI adapter. The exchange-to-AI/document/diagram arrows in the development plan are future adapters; this file format is inert data, not executable instruction.

## 2. Envelope

The TypeScript contract is `HrMocefExchangeV1` in `src/lib/mocef/hr/types.ts`; the JSON Schema is `schemas/MAYS-HR-MOCEF-WORKSPACE-EXCHANGE-V1.schema.json`.

```json
{
  "format": "mays.hr-workspace-exchange",
  "schemaVersion": 1,
  "exchangeId": "synthetic-hr-exchange-01",
  "generatedAt": "2026-12-28T10:00:00.000Z",
  "sourceSystem": "mays-jobsearch",
  "sourceVersion": "1.0-alpha",
  "supportedCategories": ["HR-JOB", "HR-PROC"],
  "datasets": [],
  "relationships": [],
  "documentContext": {},
  "visualizationContext": {},
  "aiTransportContext": {}
}
```

`documentContext`, `visualizationContext` and `aiTransportContext` are optional metadata blocks. The actual contract fixture with all nine categories is `src/lib/mocef/hr/fixtures.ts`.

## 3. Dataset and selection model

Each dataset has a stable exchange-local `datasetId`, one HR category, a title, origin metadata, a sensitivity label, `includedFields`, optional explicit `missingData`, and category-specific `content`.

`includedFields` must exactly equal the top-level keys present in `content`. This makes a partial export explicit; omitted fields are not deletion instructions. `missingData` distinguishes absent/unknown/withheld/unsupported information from a selected field. `origin.kind` distinguishes `user-authored`, `derived` and `synthetic`; optional `sourceDatasetIds`, `sourceRevision` and `contentHash` are provenance hints, not authorization or authoritative version tokens.

| Category | Contract content | Current source / relation |
|---|---|---|
| `HR-JOB` | Partial job-description fields | `HrJobDescriptionDraft`; source for requirements/New Work/interview |
| `HR-REQ` | Requirement items and issues | Derived from `HR-JOB`; includes source text/field references |
| `HR-NW` | Dimension findings | Derived from `HR-JOB`; recomputed snapshot |
| `HR-INT` | Agenda, questions, safety warnings | Agenda may be user-edited; questions/warnings are derived from job/requirements |
| `HR-PROC` | `original` or `proposal`, name/objective/steps | Process steps include dependency IDs and approval/manual flags |
| `HR-DEAD` | As-of date and deadline activities | Activities reference process step IDs; dates/confirmation are distinct from estimates |
| `HR-COM` | Selected templates, subject/body, optional values | Placeholder values may be personal data and are omitted unless explicitly selected |
| `HR-APP` | Approval stages and analysis | Derived from process; stage modes are local UI state today |
| `HR-REP` | Metrics with basis/source IDs and notes | Derived; `calculated`/`estimated`/`unavailable` is explicit |

`relationships` provides dataset-level `derived_from`, `references`, `depends_on` and `groups` links. Endpoints must exist in the same envelope. Process-step and deadline-step IDs remain opaque domain references; the exact conflict/reconciliation policy is OD-03 and is not declared solved by this contract draft.

## 4. Document, diagram and AI metadata

- `documentContext` supports a document type, optional title, suggested section order, missing-data notes and **hints** for Markdown/JSON/PDF/DOCX. It does not generate a document. Existing PDF code is CV-specific; no DOCX package was found. OD-04/05 remain open.
- `visualizationContext` supports a diagram type, node/edge IDs and optional layout hints. Nodes can refer to an included dataset. No diagram renderer or external adapter is implemented.
- `aiTransportContext` holds a purpose enum, content description, missing-data notes, structure hints and style hints. There is deliberately no `systemPrompt`, `instructions`, tool, endpoint or executable field. All strings are untrusted data and must be escaped/quoted by a future adapter. No AI call occurs in this contract package.

## 5. Validation and serialization

`validateHrMocefExchange` is pure and allowlist-based. It checks exact envelope/content keys, format/version, enum values, required fields, ISO date/time, unique IDs, selected field/content agreement, dataset/category compatibility, references, finite numbers and configured bounds. Unsupported fields/versions and missing relationship targets fail closed.

`parseHrMocefJson` uses the existing strict duplicate-key/depth/trailing-data parser and the shared 1 MiB MOCEF limit. `parseHrMocefMarkdown` accepts exactly one `## Maschinendaten` section containing exactly one `json` fence. `serializeHrMocefJson` uses existing deterministic `stableStringify`; `serializeHrMocefMarkdown` wraps that JSON in a text-only MOCEF block. No HTML, links, provider work, network, storage or apply occurs.

Existing low-level utilities reused: strict JSON parser (`src/lib/mocef/json.ts`), deterministic stringify (`src/lib/mocef/serializer.ts`) and the current 1 MiB safety budget. Application-specific `MocefApplicationDocument`, Career `MocefCareerDocument`, `validateApplicationDocument`, `previewMocefImport` and `applyMocefImport` are not reused for HR semantics.

## 6. Versioning and registry

`docs/architecture/hr-intelligence/MAYS-HR-MOCEF-SCHEMA-REGISTRY-V1.json` is a separate, unpublished HR registry. v1 is draft-only and rejects unknown major versions. A published major must be immutable; incompatible type/meaning changes require v2. Output hints and registry draft status do not select a production export format or category.

## 7. Security, privacy and isolation

- No owner/account ID, authorization token, consent proof or credential belongs in this document.
- The exchange ID and dataset IDs are descriptive/export-local IDs, never authorization or persistence IDs.
- Source text, AI metadata, Markdown and imported files are untrusted; no embedded instruction is executed.
- Communication placeholders may contain names/contact details; future export UI must omit them by default and require explicit field selection/redaction.
- Job/process text may contain confidential business information or accidentally pasted personal data; source content must be selected and previewed before export.
- Derived reports/analyses are labelled with provenance and must be recomputed or shown read-only on import; they are not facts or write intent.
- Import conflict resolution, persistence, application of drafts and external tool transport remain unimplemented and require owner decisions.

## 8. Owner decisions still open

- `OD-01` — keep exchange/workspace strictly tab-session-only, or authorize a separate local store?
- `OD-02` — which of the nine supported categories are exposed in the first export UI; which fields are opt-in/redacted?
- `OD-03` — how to resolve stale source revisions, IDs and step/deadline references on import?
- `OD-04` — which document templates first?
- `OD-05` — actual output/transport formats and compatibility commitments?
- `OD-06` — visualization presentation and layout?

No owner decision was inferred. The schema's support for all nine categories is not approval to expose all of them in a product UI.
