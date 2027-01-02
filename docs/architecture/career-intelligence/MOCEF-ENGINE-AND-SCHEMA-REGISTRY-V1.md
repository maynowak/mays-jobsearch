# MOCEF Markdown Engine & Schema Registry v1

> **Implementation status note (Wave B, 2026-12-27):** This document is a retained MOCEF v1 design baseline from the original 2.8.0/2.9.0 architecture work; it does not mean the feature is unimplemented. MOCEF/1 parser, export, preview, session-only atomic import/apply, read-only portfolio comparison, Career Dashboard and Career Context are implemented and verified in production baseline `v2.17.5` / `5ad627e`. **Remote-MOCEF-Apply and all remote writes remain BLOCKED.** Normative rules and limitations below remain the design baseline and require separate review where current behavior differs. See [MOCEF implementation status](README.md).

## 1. Engine pipeline (original design baseline)

1. **Read** UTF-8 Markdown, enforce a hard byte limit (1 MiB v1).
2. **Scan headings** and locate exactly one `## Maschinendaten` section.
3. **Find fences** in that section; exactly one `json` fence is allowed. Human prose, HTML, links and additional fences are not executable input.
4. **Extract** the JSON object; do not evaluate Markdown/HTML.
5. **Detect** `format` and `schemaVersion`; unknown major versions fail closed.
6. **Validate** against the immutable schema registry entry; reject `ownerId`, create-time IDs/timestamps/version and unknown required features.
7. **Normalize** only deterministic whitespace/Unicode and date formats; never silently coerce a different semantic value.
8. **Plan** operations: map targets, validate current snapshots, enforce expectedVersion, idempotency and conflict rules.
9. **Preview** a redacted diff: operation count, target, field paths, conflicts, unsupported fields, data classes and required consent.
10. **Apply** only after explicit confirmation, through the existing ApplicationV1 repository/BFF; never by parsing AI prose.

The engine returns `parsed`, `preview`, `validation`, `conflicts`, `unsupported` and `redactionSummary`; no write occurs during parse/validate/preview.

## 2. Schema registry record

```json
{
  "schemaId": "https://mays.app/schemas/mocef/application-exchange/v1",
  "format": "mays.application-exchange",
  "schemaVersion": 1,
  "status": "draft-for-review",
  "owner": "Mays Job Matcher",
  "canonicalExample": "examples/02-single-application.md",
  "maxBytes": 1048576,
  "maxOperations": 100,
  "maxSnapshotEntries": 250,
  "compatibleReaders": ["mocef-engine/1"],
  "published": false
}
```

Registry rules: published entries are immutable; schema versions are independent of package/application versions and HTTP API versions; a v1 reader must not accept a v2 major silently; extension semantics require an entry or are ignored with a warning.

## 3. Determinism and security properties

- The JSON block is the sole machine truth; Markdown prose cannot add operations.
- No HTML rendering, URL fetching, script execution or AI call is triggered by parsing.
- The same valid document and same snapshot produce the same preview/diff.
- A reject occurs before provider calls, Apify, RIS application writes or storage mutations.
- Unsupported fields are reported, not silently dropped.
- An AI-generated document has `producer.kind: "ai"` but no elevated trust.
- A preview is not an acceptance; the user confirms apply.
