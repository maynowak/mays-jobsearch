# MOCEF W3 Owner Decision Matrix — Review 01

> **Owner Review (2026-12-31):** `M-HR-MOCEF-W3-OWNER-REVIEW-01` — `DOCS_ONLY_REVIEW`; five separate W3 decisions reviewed and documented, **all remain `PENDING_OWNER`**. Recommendations are not approvals. W3 implementation is `NOT_AUTHORIZED`; `MOCEF-GAP-05: OPEN`; W4/W5 not authorized; W6 `FUTURE_DISCOVERY_ONLY`.

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W3-OWNER-REVIEW-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase / Modus | `OWNER_REVIEW_OF_W3_READINESS_AND_SEMANTIC_REFERENCE_POLICY` / `DOCS_ONLY_REVIEW` |
| Datum | 2026-12-31 |
| Docs-Baseline | `docs/m-hr-product-roadmap-01` @ `66d82de0b1bbd6b838461f5e0941969d8e625c16` / Tree `25cc39e88109887c949f6d02af31363b3d8fe4b7` |
| W2-Feature-Baseline | `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da65955e36356b20ee01fe07950bc672fd` / Tree `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91` |
| Reviewer / Unabhängigkeit | `openai/gpt-6-luna` / `NON_INDEPENDENT_REVIEW`; keine unabhängige externe Reviewperson |
| Änderungen | Nur Review-Dokumentation und Governance-Verweise; keine Produkt-/Test-/Browser-/Build-Ausführung |

## 1. Entscheidungen

| Decision ID | Thema / Empfehlung | Technischer Befund | Alternativen | Risiken / offene Punkte | Abhängigkeiten | W3-Auswirkung | W4-Auswirkung | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `OD-HR-MOCEF-W3-01` | **Implementation Scope** — `READ_ONLY_IMPORT_PREVIEW` | HR-JSON-/Markdown-Parser, Validator und `HrDataWorkspace`-Host existieren; Datei-Detection/Import-UI fehlen. | `APPROVE_W3_READONLY_IMPORT_SCOPE`; read-only plus statischer disabled future hint; defer/reject. | W3 darf kein Apply, Draft-Mutation, Merge, Konfliktauflösung, Persistenz, Upload, AI oder Backend enthalten. | OD-W3-02..05; 24 W3-AC; separate Execution-Direktive. | Nur lokale Datei erkennen/lesen/validieren/read-only preview; vorhandene W2-Export-UI unverändert. | Kein Apply-Entitlement; W4 bleibt separate Autorisierung. | `PENDING_OWNER` |
| `OD-HR-MOCEF-W3-02` | **Semantic Reference Integrity** — `OPTION_C_LIMITED_IMPORT_POLICY` | V3 prüft Top-Level-/Prozess-/Deadline-Referenzen; `collectHrMocefReferenceWarnings` nur HR-REP; mehrere Content-ID-Klassen ungeprüft. | A Warning only; B strict preview; C limited policy; D separate hardening wave. | `HR-REQ`, `HR-INT`, `HR-APP`, `HR-DEAD.stepId`, `HR-COM.templateId`, `HR-REP`-IDs/refs bleiben teilweise `NOT_FULLY_VERIFIED`; keine Scheinpräzision. | tatsächliche Typen/Fixtures/Validator; OD-W3-05; semantische Härtung vor W4. | `VALID` nur für ausdrücklich unterstützte geprüfte Klassen; bekannte Lücken `WARNING`; nicht bewertbare Klassen `NOT_FULLY_VERIFIED`; preview read-only. | `MOCEF-GAP-05` bleibt `OPEN`; **W4_SEMANTIC_HARDENING REQUIRED BEFORE APPLY**, nicht autorisiert. | `PENDING_OWNER` |
| `OD-HR-MOCEF-W3-03` | **File Safety** — `LOCAL_STRICT_LIMITED_IMPORT` | HR-Parser prüfen String-Bytes bis 1 MiB; JSON strict parser hat maxDepth 32/duplicate-key rejection; kein fatal UTF-8 file decoder; object-key safety nicht verifiziert. | Raw+decoded 1 MiB/fatal UTF-8/content authority; strict extension/MIME; alternative documented limits/BOM policy. | BOM and extension mismatch policy require owner decision; `__proto__`/`constructor`/`prototype` behavior `NOT_VERIFIED`; no parser-hardening authorized. | existing `HR_MOCEF_MAX_BYTES`, `parseJsonStrict`, test gate; OD-W3-05. | fail-closed on read/decode/ambiguous/unsupported; raw+decoded byte limits; content-authoritative detection; safe error mapping. | Before any apply, unsafe object-key behavior must be resolved; a parser change needs separate authorization. | `PENDING_OWNER` |
| `OD-HR-MOCEF-W3-04` | **Preview Privacy / State Lifecycle** — `EPHEMERAL_IN_MEMORY_ONLY` | `HrDataWorkspace` and HR shell use local React state, `active`/reset boundary; identity remount exists; no import state exists. | Clear on all boundaries; hide/re-show within same tab; alternative explicit lifecycle. | File/text/preview are HR-sensitive; stale async read and import/export mixing risks; no storage or auto-restore. | `HrDataWorkspace.active`, `HrWorkspaceShell`, `DashboardV2.workspaceIdentityKey`, reset request. | Clear on new file/cancel/close/module/workspace/identity/demo reset; export and HR drafts unchanged. | No persisted pre-apply cache; W4 requires separate lifecycle/retention design. | `PENDING_OWNER` |
| `OD-HR-MOCEF-W3-05` | **Invalid Document Handling** — `FAIL_CLOSED_WITH_SAFE_ERROR_PREVIEW` | Existing parsers/validator produce `HrMocefContractError(code,path)`; raw parser messages can include structural/key details; no HR error mapping exists. | Fail-closed without content preview; partial technical preview flagged invalid; strict V4 block. | Don't expose content/stack/unknown key names; don't show stale valid preview after invalid selection; no misleading integrity success. | OD-W3-02/03/04; `HrMocefContractError`; DE/EN i18n. | V1→`INVALID_FILE`, V2→`INVALID_FORMAT`, V3→`INVALID_CONTRACT` (no content preview); V4 warnings/unknowns allow read-only preview with explicit status. | No apply regardless of status; stricter sem policy/hardening still required. | `PENDING_OWNER` |

## 2. Option C status and W4 gate

```yaml
OD_HR_MOCEF_W3_02:
  recommendation: OPTION_C_LIMITED_IMPORT_POLICY
  status: PENDING_OWNER
  approval: NONE
MOCEF_GAP_05: OPEN
W4_SEMANTIC_HARDENING:
  status: REQUIRED_BEFORE_APPLY
  implementationAuthorized: false
```

Under recommended Option C, `VALID` means only that a named, supported reference class was actually checked. `WARNING` reports a recognized but unmet non-blocking condition. `INVALID` applies only to a binding rule within the decided and tested scope. `NOT_FULLY_VERIFIED` means available checks are insufficient. A document-level valid contract is never represented as complete semantic integrity.

## 3. Decision closure requirements

For each decision the Owner must explicitly select an option (or provide a replacement), record date/rationale/scope, and preserve the `W3_IMPLEMENTATION: NOT_AUTHORIZED` gate until a separate execution directive exists. Silence, this review, and this recommendation are not approval. The existing twelve product decisions remain 4 approved / 8 pending; these five W3 decisions are separate.

**Status:** `W3_OWNER_DECISION_MATRIX_REVIEWED`; `OD-HR-MOCEF-W3-01`..`-05: PENDING_OWNER`; no decision approved automatically.
