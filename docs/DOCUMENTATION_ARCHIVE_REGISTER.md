# Documentation Archive Register

- **Status:** `ACTIVE_CANONICAL` navigation/summary (Wave D — DOC-07)
- **Policy owner:** [`DOCUMENTATION_LIFECYCLE.md`](DOCUMENTATION_LIFECYCLE.md)
- **Baseline:** `main` `5ad627eaaf4287553759372afe8165bd567e2f36` (`v2.17.5`), documentation candidate branch `docs/jm-doc-lifecycle-wave-b-01` (PR #187, Draft; local candidate includes uncommitted reconciliation edits).
- **Archive principle:** logical archive in place only. **No physical migration, move, rename, deletion or retention change is performed.**

---

## 1. Purpose and navigation

This register makes historical and superseded documentation discoverable without removing it from Git or creating a second report-index system. It records the archive dimension for tracked documentation/evidence and points to the complete machine-readable reconciliation matrix in the Owner acceptance package.

- Living specification and rules: [`DOCUMENTATION_LIFECYCLE.md`](DOCUMENTATION_LIFECYCLE.md)
- Current verified roadmap and status boundaries: [`ROADMAP.md`](ROADMAP.md)
- Historical baseline inventory (2026-11-25, preserved): [`DOCUMENTATION_MATRIX.md`](DOCUMENTATION_MATRIX.md)
- Existing report index (owning system, not replaced): [`docs/release-management/REPORT_INDEX.json`](release-management/REPORT_INDEX.json)
- Existing release ledger: [`docs/release-management/RELEASES.json`](release-management/RELEASES.json)

## 2. Dispositions and dimensions

Allowed `archiveDisposition` values:

| Disposition | Meaning in this candidate | Physical action |
| --- | --- | --- |
| `ACTIVE_IN_PLACE` | Current/living/planned active or candidate documentation; stays visible and maintained at its existing path | None |
| `LOGICAL_ARCHIVE` | Historical/superseded evidence; metadata only, discoverable through path, register and report index | None |
| `PROTECTED_IN_PLACE` | Governance, audit, release-ledger/index, licensing/legal, consent/privacy or other protected surface | None; owning process only |
| `PHYSICAL_ARCHIVE_CANDIDATE` | Not assigned; requires separate definition and explicit approval | None |
| `UNRESOLVED` | Insufficient evidence/successor/provenance or owner decision; stays in place | None |

Independent classification dimensions recorded per entry in the current matrix companion:

`documentType`, `lifecycleStatus`, `accuracyStatus`, `protectionStatus`, `productStatus`, `archiveDisposition`, `reviewStatus`.

## 3. Current candidate counts (recalculated)

Baseline Wave A inventory: **2,549** entries (immutable `DOCUMENTATION_MATRIX.json`, SHA-256 `972329ad97e9493bcae6a7ca33d228ff73feba2345dcc851728e7e90bfd6b115`).

| Dimension | Historical Wave B.0 checkpoint | Current candidate | Difference |
| --- | ---: | ---: | ---: |
| `ACTIVE_IN_PLACE` | 171 | 177 | +6 new active candidate docs (3 Wave C design/API artifacts, HR development status, lifecycle, archive register) |
| `LOGICAL_ARCHIVE` | 2,321 | 2,321 | 0 |
| `PROTECTED_IN_PLACE` | 44 | 44 | 0 |
| `PHYSICAL_ARCHIVE_CANDIDATE` | 0 | 0 | 0 |
| `UNRESOLVED` | 13 | 13 | 0 |
| **Total entries** | **2,549** | **2,555** | **+6 new paths** |

Notes:
- The earlier Wave A.1 strategy count `PROTECTED_IN_PLACE=215` was split by Wave B.0 into `ACTIVE_IN_PLACE=171` + `PROTECTED_IN_PLACE=44`; both views are preserved for history.
- No entry is physically moved, deleted, renamed or reclassified away from a protected/legal path.
- Counts above are for the documentation candidate at this reconciliation; the Owner package's `DOCUMENTATION_MATRIX_CURRENT.json` carries all 2,555 per-entry records and can be regenerated from the candidate tree.

## 4. Register entry schema (complete data in current matrix JSON)

For each tracked documentation/evidence path the complete register records:

| Field | Meaning |
| --- | --- |
| `path` | Original repository path (unchanged) |
| `blob_sha` | Git blob (current candidate tree where applicable; historical Wave A blob retained in baseline companion) |
| `documentType` | `current`, `living`, `planned`, `contract`, `historical_report`, `historical_log`, `governance`, `legal`, `asset`, `generated`, `template`, `unknown` |
| `historicalContext` | Dated release/task/phase context or why historical |
| `relatedTask` | Originating task/PR/release where evidence exists; otherwise `UNKNOWN` (not invented) |
| `relatedRelease` | Linked release/version from ledger/history where present; otherwise `null` |
| `protectionStatus` | `protected_in_place`, `active_candidate`, `historical_unprotected`, `unknown` |
| `successorDocument` | Current living successor path where meaningful; otherwise `null` |
| `referenceDependencies` | Inbound/outbound reference evidence (from matrix/report checks; links are pointers, not rewrites) |
| `archiveDisposition` | One of the five dispositions above |
| `reviewStatus` | Existing review residual/owner/legal status where known |

## 5. Key protected and historical anchors

| Artifact / path class | Disposition | Evidence / rule |
| --- | --- | --- |
| `DESIGN-SYSTEM-02-REPORT.md` | `PROTECTED_IN_PLACE` | Blob `8c0882579eb47f6c82293f74b826cf46f2f06b1a` preserved; successor living spec `docs/DESIGN_SYSTEM.md` + `MAYS-JM-DOC-DESIGN-SYSTEM-RECONCILIATION.md`; never relocate |
| `docs/mays_job_matcher_datenschutzprinzipien.md` and `public/legal/prinzipien.md` | `PROTECTED_IN_PLACE` | Legal duplicate pair share blob `cb3330b40b3ca7eb4f67b8798369f8d13815e5fd`; both remain byte-unchanged; canonical-source decision remains open |
| `LICENSE.md`, `LICENSING.md`, `COMMERCIAL-LICENSING.md`, `LICENSE-HISTORY.md`, `PREMIUM-SERVICES.md` | `PROTECTED_IN_PLACE` | Licensing rights untouched; descriptive README wording conflict remains Owner/Legal decision |
| `docs/AI_AUDITLOG.md`, `docs/AI_AUDITINDEX.md`, `docs/audit-baseline.json`, `docs/AUDIT_*.md` | `PROTECTED_IN_PLACE` | Audit governance/evidence; not ordinary reports; owning process only |
| `docs/release-management/**` (ledger, report index, evidence) | `PROTECTED_IN_PLACE` | Release/ledger/index control; existing system remains authoritative; no second index |
| `AGENTS.md`, `docs/AGENTS.md`, `docs/PROJECT_RULES.md`, `.opencode/agents/**` | `PROTECTED_IN_PLACE` | Governance/agent-contract surfaces; unchanged |
| `docs/security/privacy/consent contracts`, `docs/mays_job_matcher_datenschutzerklaerung_1.0.md`, `public/legal/**` | `PROTECTED_IN_PLACE` / `UNRESOLVED` where owner decision pending | Privacy/security/legal decisions remain open; `docs/wiki/Security-and-Privacy.md` claim corrections remain owner-verified rather than silently rewritten |
| Historical release reports `docs/reports/REL-*`, `docs/reports/JM-*`, wave execution reports and screenshots | `LOGICAL_ARCHIVE` | Dated evidence preserved in place; superseded current-status claims are reconciled in current docs/reports, not rewritten historically |
| Historical design reports `DESIGN-SYSTEM-03..07-REPORT.md` | `LOGICAL_ARCHIVE` (design evidence) | Preserve as historical evidence; living reconciliation tracked in `docs/DESIGN_SYSTEM.md` |
| Unexplained/insufficient provenance entries | `UNRESOLVED` (13) | Stay in place; manual/owner review required |

## 6. Reference and integrity rules

- Active documentation remains discoverable from [`docs/wiki/Home.md`](wiki/Home.md), [`docs/wiki/_Sidebar.md`](wiki/_Sidebar.md), [`docs/ROADMAP.md`](ROADMAP.md) and this register.
- Release reports remain indexed by the existing report index; archive classification does not replace or renumber `REPORT_INDEX.json`.
- Successor pointers describe current guidance only; they do not authorize deleting or rewriting predecessor evidence.
- Historical version numbers inside dated reports are preserved and are not stale-current-version defects.
- Complete per-entry archive data for this candidate is delivered in `DOCUMENTATION_MATRIX_CURRENT.json` in the Owner acceptance package (same schema family as `DOCUMENTATION_MATRIX_PROPOSED_WAVE_B.json`, preserving Wave A/A.1/B data and adding current delta). The original workspace artifacts remain byte-preserved.

---

**Validation boundary:** no runtime/AWS/RIS/Cognito/Terraform/HR operation, no branch deletion, no physical archive migration, no legal/rights change, no independent-review claim. Publication and final Owner acceptance remain separately controlled.
