# MOCEF Career Context Knowledge Model v1

> **Implementation status note (Wave B, 2026-12-27):** This document is a retained MOCEF v1 design baseline from the original 2.8.0/2.9.0 architecture work; it does not mean the feature is unimplemented. MOCEF/1 parser, export, preview, session-only atomic import/apply, read-only portfolio comparison, Career Dashboard and Career Context are implemented and verified in production baseline `v2.17.5` / `5ad627e`. **Remote-MOCEF-Apply and all remote writes remain BLOCKED.** Normative rules and limitations below remain the design baseline and require separate review where current behavior differs. See [MOCEF implementation status](README.md).

## 1. Entities

```
CareerContext
 ├── Source (cv | application_snapshot | user_statement | job_posting | research | external_document)
 ├── Fact (category, statement, evidenceStatus, sourceIds, sensitivity)
 ├── DerivedMetric (name, value, method, scope, asOf)
 ├── ResearchReference (citation, sourceType, synthetic, provenance)
 ├── ResearchFinding (statement, referenceIds, strength, limitations)
 ├── Recommendation (statement, sourceIds, status=proposed)
 └── OpenQuestion
```

The context is a **reviewable knowledge draft**, not an authoritative CV and not a hidden profile store. It references the CV domain by opaque ID; it does not contain PDF bytes, hashes used as auth, or private contact details.

## 2. Fact lifecycle

`unknown → self_reported/source_supported → reviewed/accepted` with source evidence. `derived` is produced by a declared method from an authorized snapshot. `research_supported` requires a research reference. An “accepted” fact still retains its original source and is never silently promoted.

## 3. Merge rules

- Additive by default: new facts/references appended with stable IDs; no silent overwrite.
- A changed statement with the same fact ID is a conflict; the user reviews the diff.
- User statements override AI assumptions, not the reverse.
- AI recommendations are `proposed` until explicit user action; accepted/rejected status is retained for provenance.
- No automatic research fetching, link following or provider call during import.
- A context may reference an ApplicationV1/Application snapshot, but application writes remain in MOCEF application exchange, not career context.

## 4. Relationship to existing product

| Existing domain | Relationship |
|---|---|
| CV domain (`CvDocument`, `ApplicationCvReferenceV1`) | opaque reference only; no PDF/raw text |
| ApplicationV1 | read-only snapshot reference or separate application exchange |
| ATS/matching | no score is copied as a fact; any metric is derived with method/scope |
| RIS consent | context storage requires separate purpose/consent; v1 is a file draft |
| Dashboard | metrics are derived, scoped and non-authoritative |

## 5. Research and recommendations

Research is not user fact. A finding must cite references; a recommendation must list local sources (facts/CV or research). Synthetic examples are explicitly marked synthetic. No diagnosis, protected-trait inference, invented employer or unverifiable citation is permitted. The review status remains `pending_user_review` until the user accepts/rejects.
