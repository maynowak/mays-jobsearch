# MOCEF Test Strategy v1

> **Implementation status note (Wave B, 2026-12-27):** This document is a retained MOCEF v1 design baseline from the original 2.8.0/2.9.0 architecture work; it does not mean the feature is unimplemented. MOCEF/1 parser, export, preview, session-only atomic import/apply, read-only portfolio comparison, Career Dashboard and Career Context are implemented and verified in production baseline `v2.17.5` / `5ad627e`. **Remote-MOCEF-Apply and all remote writes remain BLOCKED.** Normative rules and limitations below remain the design baseline and require separate review where current behavior differs. See [MOCEF implementation status](README.md).

This is a test design, not an implementation. No test runner or product code is added in this mission.

## 1. Layers

| Layer | Tests |
|---|---|
| Schema | JSON parse, draft 2020-12 validation, required fields, additionalProperties, enum/pattern/limits |
| Parser | one-block rule, multiple/missing fences, invalid JSON, unknown major, Markdown/HTML safety |
| Mapping | ApplicationV1 ↔ MOCEF field matrix, server-owned rejection, RIS unsupported fields, builder-CV limitation |
| Roundtrip | export → parse → no-op preview for every supported field; selective fields preserved; unsupported reported |
| Operations | create/update/status/history/followUp/cover-letter; no delete/send; expectedVersion; idempotency; duplicate operationId |
| Conflict | version conflict, target mismatch, owner forbidden, consent missing, partial/all-or-nothing |
| Security | prompt injection, XSS, malicious URL, oversized/deep body, secret/PII redaction, cross-user |
| Dashboard | metric formulas, zero denominators, timezone, deadline/follow-up/interview separation, scope labels |
| Career context | provenance, evidence status, synthetic sources, research citation, recommendation review |
| AI collaboration | generated examples validate; no operation executes during parse/preview; no invented facts in golden fixtures |
| API contract | future preview/import/export envelope, auth/consent, error codes, requestId; mocked only |
| XRepo | existing RIS BFF contracts preserved; no direct RIS call; conflict/503 behavior |
| Browser | Markdown preview and imported data rendering if later implemented; Chromium/Firefox; WebKit only if available |

## 2. Golden fixtures

Use `examples/` and `reference/original/` as immutable fixtures. Every evolved template and example must have a schema validation result. Original files remain unchanged and are never used as a write contract.

## 3. Property-based / fuzz cases

- random field order/Whitespace/Unicode normalization;
- duplicate operation IDs and duplicate slugs/IDs;
- dates near month/year boundaries and timezone offsets;
- extra unknown extensions (ignored, not writes);
- nested/oversized JSON and deeply nested history;
- malicious Markdown instructions, script tags, data URLs, `javascript:` URLs;
- owner IDs, tokens, CV/PDF bytes and secrets injected in every free-text field;
- conflicting expectedVersion and stale preview hashes.

## 4. Acceptance gates (design baseline)

1. Schema/parser/fixtures: 100% valid examples; negatives fail closed.
2. No application write occurs before explicit preview+apply; no AI call in parse/preview.
3. Roundtrip supported fields is lossless; unsupported fields are visibly reported.
4. RIS consent preflight remains server-side; no write without GRANTED.
5. Dashboard metrics match hand-computed synthetic fixtures with scope/timezone.
6. No PII/secrets in logs, reports or fixtures.
7. Existing full suite/build/API/release checks remain green.
8. Independent architecture/security review before implementation.

## 5. Non-tests / non-claims

No live AI quality, no live Cognito/RIS acceptance, no WebKit pass, no production import and no statistical matching superiority is claimed by this architecture mission.
