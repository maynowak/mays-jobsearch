# MOCEF Data Provenance v1

> **Implementation status note (Wave B, 2026-12-27):** This document is a retained MOCEF v1 design baseline from the original 2.8.0/2.9.0 architecture work; it does not mean the feature is unimplemented. MOCEF/1 parser, export, preview, session-only atomic import/apply, read-only portfolio comparison, Career Dashboard and Career Context are implemented and verified in production baseline `v2.17.5` / `5ad627e`. **Remote-MOCEF-Apply and all remote writes remain BLOCKED.** Normative rules and limitations below remain the design baseline and require separate review where current behavior differs. See [MOCEF implementation status](README.md).

## 1. Provenance model

Every career-context statement is one of:

- **source_supported** — directly supported by a supplied source and a locator;
- **self_reported** — supplied by the user, not independently verified;
- **derived** — computed from an authorized snapshot with a declared method/scope;
- **research_supported** — supported by a cited external source;
- **unknown** — no reliable evidence; must remain open.

A fact/claim without at least one local source ID or a research reference is invalid. A recommendation always starts as `proposed` and is not a fact.

## 2. Source registry

Source types: `cv`, `application_snapshot`, `user_statement`, `job_posting`, `research`, `external_document`. Each source has an opaque `id`, label, optional locator/coverage, `synthetic` flag and sensitivity class. `cv` sources reference an existing CV ID; they never contain PDF bytes or raw CV text.

## 3. Research provenance

A research reference requires a citation; optional DOI/URL/year/authors must be consistent. Synthetic test sources MUST set `synthetic: true` and must never be presented as real evidence. A finding requires at least one reference and a strength/limitations field. A recommendation derived from research must reference both the research source and the user's relevant fact where applicable.

## 4. Derived metrics

A metric declares `method`, `scope`, `asOf` and source IDs. “2 applications in this synthetic export” is not “2 applications in the complete career history”. Dashboard and AI summaries must preserve the scope.

## 5. Synthetic and personal data

- No real CVs, contact data, third-party names, emails, phone numbers or secrets in repository examples.
- Personal data in an authorized export is selective and redacted by default.
- Imported files cannot create consent or authorization.
- No provenance field can be promoted from self-reported to verified without evidence and user confirmation.

## 6. Chain and audit

The future engine records: document hash, schema version, producer, import user, selected scope, preview hash, applied operation IDs, target versions, conflicts and redaction summary. It does not log raw CV/contact content. Research citations are retained as supplied and marked synthetic when applicable.
