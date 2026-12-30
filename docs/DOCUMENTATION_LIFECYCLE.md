# Documentation Lifecycle

- **Status:** `ACTIVE_CANONICAL` (Wave E — DOC-09)
- **Owner:** Repository Owner / documentation maintenance; technical and legal surfaces remain with their owning reviewers.
- **Baseline:** `main` `5ad627eaaf4287553759372afe8165bd567e2f36`, version `2.17.5` (verified 2026-12-29).
- **Scope:** Lifecycle, ownership, evidence, update-trigger, archive, review and acceptance rules for repository documentation. This document does not change runtime, API, security, consent, licensing or governance policy and does not implement new CI gates.

---

## 1. Canonical ownership

- The repository is the source of truth for living documentation; proposals, historical reports and locally captured evidence must not silently replace canonical documents.
- Canonical owners are the files and directories that define the current contract:
  - Product/release context: `README.md`, `docs/CHANGELOG.md`, `docs/ROADMAP.md`.
  - Architecture and interfaces: `docs/ARCHITECTURE.md`, `docs/API_CONTRACT.md`, `docs/API_INVENTORY.md`, `docs/DEPLOYMENT.md`, `docs/AUTH_COGNITO.md`, `docs/USER_GUIDE.md`, `docs/wiki/*`.
  - Design: `docs/DESIGN_SYSTEM.md` (living specification) and the wave reconciliation/debt evidence alongside it.
  - Contracts and architecture scope: `docs/contracts/**`, `docs/architecture/**`.
  - This lifecycle and archive navigation: `docs/DOCUMENTATION_LIFECYCLE.md`, `docs/DOCUMENTATION_ARCHIVE_REGISTER.md`.
  - Release and audit governance remain owned by their existing processes (`docs/release-management/**`, `docs/AI_AUDITLOG.md`, `docs/AI_AUDITINDEX.md`).
- Historical reports, dated wave artifacts, screenshots and release evidence are preserved in place; they are evidence of their date, not automatic current-truth statements.
- Protected or owner-governed surfaces are changed only through their owning process. Documentation work must not modify runtime code, APIs, security/consent/licensing policy, legal pages or governance just to make stale prose match.

## 2. Document classifications

Each tracked documentation/evidence item carries one primary classification where classified:

| Class | Meaning | Typical handling |
| --- | --- | --- |
| `CURRENT` | Current-state canonical document tied to a verified baseline | Update with evidence; review before publication |
| `LIVING` | Maintained guide/reference expected to evolve | Update via change-trigger rules |
| `PLANNED` | Target/design/planning artifact not current implementation evidence | Keep explicit `PLANNED`/not-implemented wording |
| `HISTORICAL` | Dated report, release record, log, snapshot or old plan | Preserve; logical archive in place |
| `CONTRACT` | Contract/interface specification, possibly target or narrow-scope | State implemented vs proposed boundary |
| `GOVERNANCE_PROTECTED` | Governance, audit, release ledger/index, governance agents | Preserve; change only via owning process |
| `LEGAL_PROTECTED` | License, legal notice, privacy/legal-owned content | Preserve; Owner/Legal decision before wording change |
| `ASSET_SCREENSHOT` | Screenshot/image/PDF fixture | Preserve; synthetic-data check; reference integrity |
| `TEMPLATE` | Template/example | Keep reusable; avoid production claims |
| `GENERATED` | Derived extraction/build artifact | Do not treat as ordinary report; preserve provenance |

Product status is tracked separately (see §8) and must not be inferred solely from a file class or from a stale report title.

## 3. Evidence requirements

Documentation changes must be traceable to evidence proportional to the claim:

- **Baseline identity:** `main` commit SHA, package version, latest signed release tag/ledger entry, and whether the claim is about a merged branch, preview, or production.
- **Current-state claim:** source/config/tests or release/deployment evidence; state the exact scope and date. A bundle/footer check proves deployed identity, not every authenticated workflow.
- **API/route claim:** verify `api/**`, `src/**` clients, `vercel.json`, tests and `docs/API_INVENTORY.md` consistency; do not change API behavior to fit documentation.
- **Production vs merged vs preview vs local:** use the seven product-status values in §8. Never describe a branch or preview as production-verified.
- **Privacy/security/legal claim:** cite the owning contract/decision and preserve unknown status (`UNKNOWN`/`NOT_VERIFIED`) rather than inferring PASS. Do not access or publish production data or secrets.
- **Historical evidence:** keep original reports, screenshots, audit logs and checksums; corrections go into current reconciliation artifacts with provenance rather than rewriting historical bodies.
- **Review evidence:** independent review report identity/model, reviewed candidate SHA/tree or immutable digest, findings and verdict; Commander self-check is not independent review.

## 4. Update triggers

| Trigger | Required documentation action | Minimum verification |
| --- | --- | --- |
| Feature/fix merged to `main` | Update affected current docs, feature status, changelog/release metadata per project rule | Diff scope, tests/CI evidence, affected-doc links |
| Release/tag/ledger entry | Update release ledger, release reports/evidence and current production references | Version consistency, release readiness/references/verify |
| Preview/implemented-local work | State preview/local status and branch/head; do not present production | Branch/PR state, test/acceptance evidence, explicit limits |
| Route/API/env/deployment change | Reconcile `API_INVENTORY`, `ARCHITECTURE`, `DEPLOYMENT`, `AUTH_COGNITO` and related contracts | Source/config/test comparison; no API mutation |
| Design/token/component change | Update living `DESIGN_SYSTEM.md` and debt register as applicable | Design-system item accounting; no runtime change in docs-only work |
| Security/privacy/consent/legal change | Update only through owning reviewer; record decisions and unresolved items | Privacy/Legal/Security evidence; never weaken protections |
| Documentation-wave or audit reconciliation | Produce dated evidence, update archive classification/navigation, preserve originals | Diff scope, link/reference/index/audit checks, checksums |
| Design-system report/PR review finding | Reconcile every item against live evidence; record debt and status | Status vocabulary and counts; independent review status |
| New superseding document | Record successor and archive disposition for predecessor; keep old path | Reference/successor integrity; no relocation/deletion |
| Archive decision | Classify logically; physical migration requires separate explicit approval | Protected/legacy/legal duplicate checks |

## 5. Release responsibilities

- Release metadata and classification follow existing repository rules in `docs/release-management/README.md`, `RELEASES.json`, `REPORT_INDEX.json` and `PR-CLASSIFICATION-TEMPLATE.md`.
- A documentation-only change does not automatically require a product version bump; the release owner determines impact using the repository rules and ledger.
- Do not invent versions, release dates, tags or deployment identities. Historical version numbers remain historical and are not flagged merely for differing from current `main`.
- Current claims in living docs should identify the verified baseline; release/deployment owners verify automatic production deployments and post-deploy evidence separately from documentation merge.
- Documentation-only branches can have intentionally disabled Vercel Git deployments (`vercel.json` `docs/**=false` / `release-notes/**=false`); any external status must be diagnosed accurately, not faked or forced.

## 6. Archive policy

- Logical archive is the default for historical/superseded evidence: the path and blob stay in place and a discoverable archive register/navigation entry records context, protection, successor and dependencies.
- Allowed archive dispositions: `ACTIVE_IN_PLACE`, `LOGICAL_ARCHIVE`, `PROTECTED_IN_PLACE`, `PHYSICAL_ARCHIVE_CANDIDATE`, `UNRESOLVED`.
- No physical move, rename, deletion or retention change occurs without separate explicit approval; `PHYSICAL_ARCHIVE_CANDIDATE=0` unless separately approved/defined.
- Never relocate release reports, screenshots, audit logs, governance-dependent artifacts, historical design reports or legal duplicates.
- `docs/release-management/REPORT_INDEX.json` and audit indexes remain the owning report/audit systems; archive navigation must not introduce a competing report-index system.
- See [`DOCUMENTATION_ARCHIVE_REGISTER.md`](DOCUMENTATION_ARCHIVE_REGISTER.md) for the register schema, counts and navigation.

## 7. Review requirements and conflicts

- Independent review is required for final documentation acceptance where the mission/governance requires it; reviewer identity, model, exact reviewed candidate SHA/digest, findings, corrections and re-review status must be recorded.
- If no qualified independent reviewer is available, record `REVIEW_BLOCKED`; Commander self-check is not a substitute and paid/extra-billing models are not enabled silently.
- Conflicts are registered with stable IDs, original claim, verified current truth, proposed correction, evidence, sensitivity, decision owner and resolution status. Editing a file does not by itself mark a conflict resolved; Owner/Legal/Security acceptance may still be pending.
- Protected claims (licensing, privacy/consent, security boundaries, legal documents) remain explicitly open when a decision is required; never rewrite them to look resolved.
- Conflicts introduced by later `main` changes must be detected in delta reconciliation and tracked without renumbering prior IDs.

## 8. Product-status terminology

Use only these seven statuses consistently for feature/release claims:

- `PRODUCTION_VERIFIED` — verified released/available behavior for the stated scope/date.
- `MERGED_NOT_PRODUCTION_VERIFIED` — merged to main but production behavior/activation still unverified or partial.
- `PREVIEW_VERIFIED` — verified only in preview environment.
- `IMPLEMENTED_LOCAL` — implemented/verified locally/branch, not merged/preview/production.
- `PLANNED` — planned/design only, not implemented evidence.
- `BLOCKED` — blocked by an explicit dependency, policy or decision.
- `NOT_VERIFIED` — evidence missing/unavailable for the claim.

Do not advertise local/preview work as production capability. Preserve restrictions such as Remote-MOCEF-Apply blocked and default-off account erasure unless current authorized evidence proves a change.

## 9. Protected documents

Protected surfaces include at minimum:

- Governance/agent instructions (`AGENTS.md`, `docs/AGENTS.md`, `docs/PROJECT_RULES.md`, `.opencode/agents/**`).
- Audit/release governance (`docs/AI_AUDITLOG.md`, `docs/AI_AUDITINDEX.md`, `docs/audit-baseline.json`, `docs/AUDIT_*.md`, `docs/release-management/**`).
- Legal/licensing (`LICENSE.md`, `LICENSING.md`, `COMMERCIAL-LICENSING.md`, `LICENSE-HISTORY.md`, `PREMIUM-SERVICES.md`, `public/legal/**`, legal/privacy docs including `docs/mays_job_matcher_datenschutzerklaerung_1.0.md`, `docs/mays_job_matcher_datenschutzprinzipien.md`).
- Privacy/security/consent contracts and protected evidence; both legal duplicate paths are preserved and their canonical-source decision remains open.
- Historical design report `DESIGN-SYSTEM-02-REPORT.md` (blob `8c0882579eb47f6c82293f74b826cf46f2f06b1a`) remains unchanged.

## 10. Documentation acceptance criteria

A documentation candidate is acceptable only when individually supported:

1. Complete diff/scope shows documentation-only changes (or explicitly approved scope); no unauthorized runtime/infrastructure/governance/legal/archive changes.
2. Current baseline and affected claims are reconciled with evidence; no stale current-version claim is left in an actively maintained document.
3. Internal links, screenshot references, report/release references, audit references and successor references are valid or explicitly exempted as historical.
4. Historical evidence, protected paths and legal duplicates are preserved with checksums/blob identities.
5. Archive classification and active-document discoverability are current; no physical migration occurred without approval.
6. Required checks are run fresh and recorded with command/exit/result; unrun checks are `NOT_RUN`/`BLOCKED`; evidence reuse is explicit and justified.
7. Independent review is complete or explicitly `REVIEW_BLOCKED`; unresolved conflicts/owner/legal/privacy decisions are listed in the Owner acceptance package.

## 11. Existing tooling and minimal integration proposal

Existing tooling evaluated (inspect before running; no publishing/deploying commands):

| Command / surface | Existing coverage | Remaining gap relevant to lifecycle |
| --- | --- | --- |
| `npm run release:index` / `docs/release-management/REPORT_INDEX.json` | Report index, link check, generated metadata for reports | Does not track lifecycle class/successors for all docs; archive navigation must reference it, not replace it |
| `npm run release:check` / `release:references` / `release:metadata` / `release:readiness` / `release:verify` | Version consistency, release ledger/readiness, reference integrity, build metadata, SEO artifacts | Current-version checks focus on release/package artifacts; living docs use manual/evidence reconciliation |
| `npm run audit:check` | Audit/report linkage, known-finding gate | Audit log is not an ordinary report; historical review residuals stay separate |
| Docs/link/secret checks | Link integrity and secret scanning exist in repository scripts/tests | Missing-screenshot/successor/lifecycle-class/unsupported-production-claim checks are not yet a unified gate |

**Minimal future integration proposal (requires separate implementation authorization; not implemented here):**

- Extend existing release/documentation checks—not a second index—to detect: stale current-version claims in living docs while ignoring dated historical versions; broken local documentation links; missing referenced screenshots/assets; invalid successor references; missing lifecycle/archive classification for tracked docs; conflicting canonical documents; unsupported production claims against the feature-status matrix; and missing documentation updates when routes/APIs/release metadata change.
- Keep such checks advisory until separately classified, reviewed and approved; do not change mandatory CI gates or release process in this wave.

---

*This specification is documentation governance for maintenance; it does not alter the existing release, audit or security governance.*
