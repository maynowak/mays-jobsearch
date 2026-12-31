# MOCEF W2 Immutability Contract

> **Owner Approval Reconciliation (2026-12-31):** `OD-HR-MOCEF-W2-OWNER-APPROVAL-01` genehmigt `OD-HR-MOCEF-W2-PRIVACY-01` als **P1** (Checkbox + Bestätigungsdialog; `includeSensitiveValues` default `false`), `OD-HR-MOCEF-W2-01` als **staged W2 strategy** und Reference Integrity **OPTION_A (`WARN_AND_DISCLOSE`)**. `W2_IMPLEMENTATION` bleibt **`REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`**; alle W2-AC bleiben `PROPOSED_NOT_EXECUTED`; MC-01–18 `NOT_RUN`. Historische Readiness-/Proposal-Inhalte bleiben erhalten. Aktuelle Reconciliation: [MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md](../MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md).

> **W2 Owner Acceptance (2026-12-31):** `OD-HR-MOCEF-W2-ACCEPTANCE` — **`ACCEPT_W2_WITH_DOCUMENTED_RESIDUALS` / `APPROVED_WITH_RESIDUALS`** on `feature/jm-mocef-w2-export-ui-01` @ `ad16e8c9f31e731243ba9a7a7645bc8dc0c6b30c` / Tree `eb170e5c0b96cc6774e252c8a0fdf257cbbe7ea3`; W2-AC **18 SUPPORTED / 2 PARTIAL (`W2-AC-18`, `W2-AC-19`) / 0 UNSUPPORTED**; 4 LOW + 1 INFORMATIONAL findings remain open; W2 targeted correction `PLANNED`, not authorized; W3–W5 `NOT_AUTHORIZED`; historical implementation matrix/content preserved. Current record: [MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md](../MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md).
| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W2-READINESS-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `W2_EXPORT_UI_READINESS` |
| Execution Mode | `DOCS_ONLY_DISCOVERY_AND_PLANNING` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `17e89a2e81d5dc3b8ee36d2b66101824804fffe4` · Tree `a3a17f76d10cb83007750bf586efcdd2f99574e3` (erwartet, sauber) |
| Remote Docs | `c7a44cdcd532e65c47dfade66eeb41479341244e` (unverändert, kein Push) |
| W1 Feature Baseline | `feature/jm-mocef-w1-export-builder-01` · `40e77d7780566a1db816dddda30c4141f247cefe` · Tree `9d98c75ad89ccbabb557dc53a70376e8618196df` · Base `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` · `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` |
| Product Target | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| W1 Acceptance | `APPROVED_WITH_RESIDUALS` / `ACCEPT_W1_WITH_DOCUMENTED_RESIDUALS`; 12 AC: 11 SUPPORTED / 1 PARTIAL (`W1-AC-09`) / 0 UNSUPPORTED; Findings `MOCEF-W1-FIND-01/02/03`; Residual `MOCEF-W1-RES-01`/`MOCEF-GAP-05` |
| Governance | `W2_READINESS: AUTHORIZED`; `W2_IMPLEMENTATION: NOT_AUTHORIZED` / `PENDING_OWNER`; `W3_W5: NOT_AUTHORIZED`; `W6: FUTURE_DISCOVERY_ONLY`; `MOCEF_CONTRACT: V1_ALPHA / DRAFT_UNPUBLISHED`; `HR_PERSISTENCE/EXTERNAL_AI/RIS: NOT_AUTHORIZED`; `WAVE_B: UNCHANGED`; `R05: WAITING_FOR_OWNER`; Production-Entscheidungen 12 = 4 APPROVED / 8 PENDING_OWNER |
| Grenzen | Docs-only Readiness/Planung; keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine Tests, kein Browser, kein Build; keine W1-Integration; kein Push/PR/Merge/Release/Deployment. |

## 1. W1-Befund (`MOCEF-W1-FIND-03`)

W1 `buildHrMocefExchange` mutiert seine Eingaben nicht: Read-Model, Selection und Metadata bleiben unverändert; `origin`, `missingData` und Relationships werden kopiert. **Aber:** Content-Werte werden für nicht sensible Felder als Referenzen in das Rückgabedokument übernommen; `omitNestedPlaceholderValues` erzeugt nur flache Klone der betroffenen Template-Objekte. Verschachtelte Arrays/Objekte (z. B. `templates`, `requirements`, `metrics`) können daher zwischen Read-Model und Exportdokument geteilt sein. Der Serializer mutiert nicht, gibt aber ebenfalls keine tiefe Kopie zurück.

## 2. Verbindlicher W2-Immutabilitätsvertrag (Vorschlag)

```text
HR Read Model (immutable)
    ↓  read-only input
W1 Export Builder (pure; may share nested references)
    ↓  export document: treat as read-only snapshot
W2 Preview (strictly read-only; no mutation)
    ↓  serialized string only
Serializer (read-only; stableStringify/JSON formatting)
    ↓  immutable UTF-8 text
Local Download (Blob/Anchor; no state mutation)
```

| Objekt | Vertrag für W2 |
| --- | --- |
| `HrWorkspaceReadModel` (`datasets`, `relationships`) | **Immutabel** während der gesamten W2-Interaktion; darf von UI/Preview/Builder nie mutiert werden. |
| `HrMocefExportSelection` | Immutable Eingabe; Änderungen erzeugen eine neue Selection (State-Update), keine In-place-Mutation. |
| `metadata` | Immutable Objekt; `exchangeId`/`generatedAt` pro Exportvorgang neu erzeugen, nicht in bestehende Dokumente hineinschreiben. |
| `HrMocefExchangeV1` (Builder-Ergebnis) | **Read-only Snapshot** für Preview/Download. W2 darf Felder/Content/Arrays nicht direkt ändern; bei abgeleiteter Darstellung nur neue Strings/View-Modelle erzeugen. |
| Verschachtelte Content-Objekte (`templates`, `requirements`, `metrics` usw.) | Dürfen von W2 nicht mutiert werden; bei Bedarf tiefe defensive Kopie **vor** Änderung, nicht am Builder-Ergebnis. |
| Serialisierte Strings | Unveränderlicher Text; keine nachträgliche Manipulation/HTML-Interpretation; Download erzeugt neuen Blob aus String. |
| `URL`/Blob/Anchor | Nach Download/Fehler `revokeObjectURL`; kein Halten von Objekt-URLs über unnötige Lebensdauer; keine Mutation von Preview-Status durch Download-Helfer. |

**Umsetzungsregel für W2:** UI-Code darf das Exportobjekt weder für Preview noch für Download verändern. Wenn eine spätere Welle (z. B. W2-Anpassung oder W4) das Dokument verändern muss, ist **vorher** eine explizite defensive Tiefenkopie (`structuredClone`/äquivalenter geprüfter Helfer) und ein eigener Vertrag/Tests festzulegen; W1 wird hierfür nicht geändert. `validateHrMocefExchange`/Builder geben Referenzen zurück und dürfen nicht als Clone missverstanden werden.

## 3. Tests (Planung; keine Ausführung)

- Read-Model/Selection/Metadata vor und nach Build/Preview/Serialisierung per Deep-Equality/Snapshot vergleichen.
- Exportdokument und verschachtelte Content-Objekte vor/nach Preview/Download unverändert.
- Optional `Object.freeze`/Deep-Freeze in W2-Tests auf Read-Model/Dokument, um versehentliche Mutation sichtbar zu machen.
- Selection-Änderung/Abbruch/Fehlerpfad darf keine Mutation des vorherigen Dokuments oder Read-Models auslösen.
- Keine Änderung an W1-Tests/API in dieser Readiness; W2-Tests werden separat autorisiert.
