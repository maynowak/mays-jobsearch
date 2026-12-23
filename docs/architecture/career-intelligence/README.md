# MOCEF — Mays Open Career Exchange Format

**Status:** Architecture / contract design only. No product implementation, no version bump, no deployment.
**Base:** `994e5881a8eaf722ede41e223346f95bcfcfde44` (2.8.0 production).
**Mission:** JM-CAREER-INTELLIGENCE-ARCHITECTURE-01.

## Purpose

MOCEF is a provider-independent, versioned Markdown exchange layer for application and career-context data. A human or any AI chat can read and write a Markdown document containing exactly one deterministic JSON machine block. The format is deliberately independent of the HTTP API and of the AI provider.

MOCEF does **not** replace `ApplicationV1`, the RIS BFF, the CV domain or the auth/consent contracts. It projects and imports only fields that the existing domain supports; unsupported and proposed fields are explicit.

## Module boundaries

| Module | Responsibility | Explicitly not responsible for |
|---|---|---|
| **A — Markdown Exchange Engine & Schema Registry** | MOCEF/1 parsing, one-block rule, schema registry, deterministic validation, version negotiation, canonical JSON extraction, AI-readable instructions | HTTP auth, persistence, RIS calls, UI layout |
| **B — Application Import/Export** | templates, selective export, mass import, create/update/status/history/follow-up operations, idempotency, expectedVersion conflicts, dry-run preview | direct RIS mutation, automatic sending, deletion, silent merges |
| **C — Career Dashboard** | metric definitions, deadlines, follow-ups, interview appointments, statistics from an authorized snapshot | inventing deadline data, mixing appointment classes, trend claims without an explicit population |
| **D — Personal Career Context** | facts, CV knowledge references, application-history summaries, research sources, provenance, evidence status, AI recommendations | storing raw CV PDFs, making claims without sources, diagnosing protected traits, replacing the CV |
| **E — Integration, Security, Privacy, API & Release** | trust boundaries, BFF/RIS mapping, selective release, threat model, API/XRepo contract, test strategy, dependency graph and roadmap | RIS implementation, AWS/Terraform/Cognito, new AI providers, new persistence in this mission |

## Data flow

```
Human / external AI
        │
        ▼
Markdown + exactly one MOCEF JSON block
        │  parse / validate / preview
        ▼
MOCEF Exchange Engine (2.9.0, jobsearch-side)
        │  session-only atomic apply in 2.9.0; remote writes blocked
        ▼
ApplicationV1 projection / explicit operations
        │
        ├── session repository (guest)
        └── RIS BFF (authenticated + GRANTED application-storage)
                │
                └── existing RIS ApplicationV1 contract
```

The CV/career context side is reference-based: MOCEF may cite an existing CV identifier and its evidence, but must never contain PDF bytes, raw CV text, tokens, hashes used as authorization, or private contact data by default.

## Canonical reference files

The three supplied drafts are preserved byte-for-byte in `reference/original/`:

- `bewerbung-vorlage-v1.md`
- `bewerbungsbestand-v1.md`
- `career-context-v1.md`

The evolved, normative template drafts are in `templates/`. The originals are not edited.

The product illustration **“Hey, guck mal! — Deine Bewerbungen und deine Lieblings-KI”** is stored as an unchanged owner-supplied original at `docs/assets/mocef/mocef-career-intelligence-overview.png` and as an optimized web asset at `public/images/mocef/mocef-career-intelligence-overview.webp`. It is an AI-generated static product illustration versioned **2.17.4** (not a live display of the running version); it shows the current MOCEF flow, read-only portfolio comparison, Career Dashboard and Career Context. The supplied graphic has German labels only; English UI reuses it and discloses the German-language graphic rather than faking a translation. The MOCEF workspace exposes it only through an explicit help button; no runtime AI call or external image provider is used.

## Contract versioning

- MOCEF format version: **1** (`schemaVersion: 1`).
- The Markdown envelope (one machine block, headings, AI instruction block) and the JSON schema are versioned independently from the HTTP API.
- HTTP API versioning remains endpoint-specific; this design does not change `/api/...` or RIS contracts.
- Unknown `extensions` are namespaced and never interpreted as core data.
- A future v2 must be additive or explicitly migrated; v1 readers must reject unknown required features, not silently reinterpret them.

## Important distinctions

These three concepts are **not interchangeable**:

1. **Bewerbungsfrist** — external employer deadline, proposed `extensions.planning.applicationDeadline`; not in ApplicationV1 or RIS ApplicationV1 today.
2. **Wiedervorlage** — the user's internal reminder, existing `ApplicationV1.followUp.dueOn` (calendar date).
3. **Interviewtermin** — existing history entry `kind: "interview"` with `scheduledAt` timestamp.

MOCEF v1 keeps them in separate fields and operations. A dashboard must label them separately.

## Delivery set

- `MOCEF-FORMAT-SPECIFICATION-V1.md`
- `MOCEF-FIELD-MAPPING-V1.md`
- `MOCEF-AI-COLLABORATION-GUIDE-V1.md`
- `MOCEF-IMPORT-CONFLICT-STRATEGY-V1.md`
- `MOCEF-DATA-PROVENANCE-V1.md`
- `MOCEF-DASHBOARD-METRICS-V1.md`
- `MOCEF-PRIVACY-THREAT-MODEL-V1.md`
- `MOCEF-API-XREPO-CONTRACT-V1.md`
- `MOCEF-TEST-STRATEGY-V1.md`
- `MOCEF-DEPENDENCY-AND-ROADMAP-V1.md`
- `MOCEF-APPLICATION-WORKFLOW-V1.md`
- `schemas/MOCEF-APPLICATION-EXCHANGE-V1.schema.json`
- `schemas/MOCEF-CAREER-CONTEXT-V1.schema.json`
- `templates/` (evolved drafts)
- `examples/` (synthetic cases)

## Non-goals

No parser/import implementation, no dashboard implementation, no RIS/AWS/Terraform/Cognito change, no new AI provider, no extra billing, no automatic AI calls, no production data, no version increase, no main merge and no deployment.

## Implementation status (2.9.0)

MOCEF/1 parser, export, preview and session-only atomic apply are implemented; read-only portfolio comparison, Career Dashboard and Career Context are available in 2.17.4. All MOCEF remote writes remain explicitly blocked; authorized RIS export and session import remain available. See `docs/reports/JM-MOCEF-EXCHANGE-INTELLIGENCE-01.md` and the illustrated help at `/images/mocef/mocef-career-intelligence-overview.webp`.
