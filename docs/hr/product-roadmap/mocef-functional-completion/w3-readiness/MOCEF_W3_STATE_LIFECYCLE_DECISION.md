# MOCEF W3 Preview State Lifecycle Decision

> **Owner Review (2026-12-31):** `M-HR-MOCEF-W3-OWNER-REVIEW-01` — `DOCS_ONLY_REVIEW`; Empfehlung für `OD-HR-MOCEF-W3-04`: **`EPHEMERAL_IN_MEMORY_ONLY`**; Status **`PENDING_OWNER`**; **keine Genehmigung**; `W3_IMPLEMENTATION: NOT_AUTHORIZED`. Keine Produkt-/Test-/Browser-/Build-Ausführung.

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W3-OWNER-REVIEW-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `OWNER_REVIEW_OF_W3_READINESS_AND_SEMANTIC_REFERENCE_POLICY` |
| Execution Mode | `DOCS_ONLY_REVIEW` |
| Datum | 2026-12-31 |
| Docs-Branch / Baseline | `docs/m-hr-product-roadmap-01` @ `66d82de0b1bbd6b838461f5e0941969d8e625c16` / Tree `25cc39e88109887c949f6d02af31363b3d8fe4b7` |
| Read-only W2 Source | `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da65955e36356b20ee01fe07950bc672fd` / Tree `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91` |
| Reviewer / Independence | `openai/gpt-6-luna` / `NON_INDEPENDENT_REVIEW`; no independent external reviewer |
| Decision | `OD-HR-MOCEF-W3-04` — **`PENDING_OWNER`** |
| Recommendation | **`EPHEMERAL_IN_MEMORY_ONLY`** |

## 1. Empfohlener State-Vertrag

W3-Import-State existiert ausschließlich flüchtig im lokalen React-State des geöffneten `HrDataWorkspace` (bzw. einer dort eingebundenen W3-Komponente), getrennt vom W2-Export-State und vom HR-Workspace-Read-Model.

```text
W3ImportState
  epoch: number                       // invalidiert stale async Reads/Analysen
  state: IDLE | READING | ANALYZING
         | VALID | WARNING | NOT_FULLY_VERIFIED
         | VALID_CONTRACT_WITH_SEMANTIC_WARNINGS
         | INVALID_FILE | INVALID_FORMAT | INVALID_CONTRACT
  fileMeta: { name, size } | null     // reine Text-Metadaten
  rawText: string | null              // nur solange Preview/Analyse sie benötigt
  document: HrMocefExchangeV1 | null  // read-only Objekt; kein Apply-Pfad
  validation: { format, contract, semantic }
  findings: ...                       // Warnungen/Not-Verified-Hinweise
```

- Kein `localStorage`, `sessionStorage`, `IndexedDB`, Cookie, URL-Hash/Query, Clipboard, Download, globaler Store, Backend oder External Service.
- Keine Mutation von `HrWorkspaceShell`-Snapshots/HR-Draft-Daten, `buildHrWorkspaceReadModel` oder der W2-Exportauswahl.
- Kein Apply-/Ersetzen-/Zusammenführen-/Konflikt-Callback; Import- und Export-State bleiben getrennte Slices.
- `rawText` und `document` werden als untrusted data behandelt; UI nur Textknoten/`<pre>`, keine HTML-/Markdown-Ausführung.

## 2. Konkrete State-Machine (für spätere Implementierungstests)

### Zustände

| Zustand | Bedeutung |
| --- | --- |
| `IDLE` | Keine Datei/kein Preview-State; Ausgangszustand |
| `READING` | Datei wird lokal gelesen/dekodiert; Epoch aktiv |
| `ANALYZING` | V1–V4-Analyse läuft; noch keine veröffentlichte Preview |
| `VALID` | Vertrag + unterstützte Referenzklassen ohne Befund; Read-only-Preview |
| `WARNING` | Vertrag gültig, bekannte nicht-bindende Referenzwarnung; Preview erlaubt |
| `VALID_CONTRACT_WITH_SEMANTIC_WARNINGS` | Vertrag gültig, mindestens eine bekannte unvollständige Referenzbedingung; Preview read-only |
| `NOT_FULLY_VERIFIED` | Referenzklasse(n) nicht ausreichend prüfbar; Preview read-only, keine Integritätsfreigabe |
| `INVALID_FILE` | Datei nicht lesbar/dekodierbar/leer/zu groß; keine Dokumentvorschau |
| `INVALID_FORMAT` | Syntax/Format nicht erkennbar/mehrdeutig/falsche Version; keine MOCEF-Vorschau |
| `INVALID_CONTRACT` | Vertrag ungültig; sichere Fehlermeldung, keine Dokumentvorschau |

`WARNING`, `VALID_CONTRACT_WITH_SEMANTIC_WARNINGS` und `NOT_FULLY_VERIFIED` können je nach Policy-Aggregation kombiniert berichtet werden; die sichtbare Gesamtaussage folgt `MOCEF_W3_INVALID_DOCUMENT_POLICY.md` und `MOCEF_W3_SEMANTIC_POLICY_DECISION.md`.

### Übergänge / Ereignisse

| Von | Ereignis | Nach | State-/Speicherverhalten |
| --- | --- | --- | --- |
| `IDLE` | `SELECT_FILE` | `READING` | `epoch++`; File-Metadaten setzen; alte Preview/Fehler löschen; Datei lokal lesen |
| `READING` | `READ_SUCCESS` | `ANALYZING` | Dekodierter Text nur bei gültigem UTF-8; sonst `INVALID_FILE` |
| `READING` | `READ_ERROR`/`TOO_LARGE`/`INVALID_ENCODING`/`EMPTY` | `INVALID_FILE` | `rawText/document/old preview=null`; keine strukturierte Vorschau |
| `ANALYZING` | `FORMAT_ERROR` | `INVALID_FORMAT` | `document=null`; keine gültige MOCEF-Vorschau behaupten |
| `ANALYZING` | `CONTRACT_ERROR` | `INVALID_CONTRACT` | `document=null`; sichere Fehlermeldung/Metadaten optional |
| `ANALYZING` | `RESULT(status)` mit aktueller Epoch | `VALID`/`WARNING`/`VALID_CONTRACT_WITH_SEMANTIC_WARNINGS`/`NOT_FULLY_VERIFIED` | Read-only-Preview; Statusachsen setzen |
| `ANALYZING`/`READING` | `STALE_RESULT` (alte Epoch) | unverändert | Ergebnis vollständig ignorieren; kein State-Update |
| beliebig außer `IDLE` | `SELECT_FILE` | `READING` | neue Datei ersetzt alte Preview/Fehler; `epoch++`; alte Reads werden ungültig |
| beliebig außer `IDLE` | `CANCEL` | `IDLE` | `epoch++`; File/Text/Document/Preview/Fehler verwerfen |
| beliebig außer `IDLE` | `CLOSE` | `IDLE` | wie `CANCEL`; keine HR-/Export-Änderung |
| beliebig | `SWITCH_IMPORT_EXPORT_VIEW` | unverändert | Import- und Export-State bleiben getrennt; keine Übernahme/Vermischung; W2-Exportauswahl unverändert |
| beliebig | `LEAVE_DATA_EXCHANGE_MODULE`/`WORKSPACE_CHANGE` | `IDLE` | `epoch++`; gesamten W3-State löschen; keine Wiederherstellung beim Rückwechsel |
| beliebig | `IDENTITY_CHANGE` | `IDLE` | Shell-Remount/Key-Wechsel löscht State; `epoch++` |
| beliebig | `DEMO_RESET` | `IDLE` | laufende Reads ignorieren; W3-State verwerfen; kein Apply |
| beliebig | `UNMOUNT` | `IDLE` | Cleanup; späte Promise-Ergebnisse ignorieren; keine State-Updates nach Unmount |

### Invarianten

1. **Single Source of Truth:** `state`/`document`/`validation`/`findings` gehören immer zur selben `epoch` und Datei.
2. **Fail-closed:** Ungültige/abgebrochene/stale Dateien dürfen keine alte gültige Preview oder alte Warnungen weiter als aktuell anzeigen.
3. **No Persistence:** Import-State wird nirgends dauerhaft gespeichert oder über Workspace-/Identitätsgrenzen wiederhergestellt.
4. **No Mutation:** Kein HR-Draft, Read-Model, Export-Dokument oder W2-Upload-/Download-Ergebnis wird durch Import-State verändert.
5. **No Mixing:** Import- und Exportauswahl sind getrennte Slices; ein Wechsel zwischen Import-/Exportansicht darf keine Datasets/IDs übernehmen.
6. **Release on Exit:** `CANCEL`, `CLOSE`, Modulverlassen, Workspace-/Identitätswechsel, Demo-Reset und Unmount setzen `rawText`, `document`, File-Referenzen, Warnings und Fehler zurück.

## 3. Existing State Conventions (read-only)

- `HrWorkspaceShell` hält HR-Snapshots lokal; `HrDataWorkspace` hält W2-Auswahl/Export/Privacy lokal; `active={active && activeSection === 'dataExchange'}` setzt Privacy-P1 bei Verlassen des Datenaustauschmoduls/Workspace-Wechsels zurück.
- `DashboardV2` remountet die HR-Shell per `workspaceIdentityKey`; `selectionResetRequest` ist der bestehende Demo-/Modul-Reset-Kanal.
- W3 muss diese In-Memory-/Reset-Grenzen nutzen und darf keine neue Persistenz oder zweite Export-/Importarchitektur einführen.

## 4. Geplante Lifecycle-/State-Tests (nur vorgeschlagen, nicht ausgeführt)

- HR-Drafts vorhanden → Datei auswählen → Preview → schließen → HR-Drafts unverändert.
- Neue Datei während laufendem Read → alte Epoch wird verworfen; nur neue Datei/Status sichtbar.
- Abbruch, Read-Fehler, ungültige Datei → keine stale Preview, keine HR-/Export-Mutation.
- Import-/Export-Wechsel → Exportauswahl bleibt identisch; keine Datasets übernommen.
- Verlassen des Datenaustauschmoduls, Career-/HR-Wechsel, Identitätswechsel, Demo-Reset, Unmount → W3-State gelöscht; keine Wiederherstellung; keine Storage-/API-Writes.
- Schließen → `rawText`/`document`/Fehler/Preview weg; kein Download/Clipboard.

Alle Testnachweise sind `PROPOSED_NOT_EXECUTED`; `W3-AC-18`/`W3-AC-16`/`W3-AC-17` werden erst nach tatsächlicher Ausführung bewertet.

## 5. Empfehlung / offene Entscheidung

**Empfehlung:** `EPHEMERAL_IN_MEMORY_ONLY` gemäß obiger State-Machine/Reset-Matrix; `OD-HR-MOCEF-W3-04` bleibt **`PENDING_OWNER`**. Der Owner muss die Lifecycle-Regeln (insbesondere Löschen beim Modul-/Workspace-/Identitätswechsel/Demo-Reset und Verhalten beim Import-/Export-Wechsel) ausdrücklich bestätigen; keine automatische Freigabe.

**Status:** `REVIEW_COMPLETE_RECOMMENDATION_ONLY`; `OD-HR-MOCEF-W3-04: PENDING_OWNER`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `MOCEF-GAP-05: OPEN`.
