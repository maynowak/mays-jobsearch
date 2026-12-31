# MOCEF W3 State Isolation & Lifecycle

> **W3 Readiness Authorization (2026-12-31):** `M-HR-MOCEF-W3-READINESS-01` — `DOCS_ONLY_DISCOVERY_AND_PLANNING`; `W3_READINESS: AUTHORIZED`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `W3_AC: PROPOSED_NOT_EXECUTED`; keine Tests/Browser/Build.

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W3-READINESS-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `W3_IMPORT_READINESS` |
| Execution Mode | `DOCS_ONLY_DISCOVERY_AND_PLANNING` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `25e80cf6…` / Tree `709eb6c7…` |
| Read-only W2 Source | `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da…` / Tree `7bdb042d…` |
| Contract | `mays.hr-workspace-exchange` v1 Alpha — `DRAFT_UNPUBLISHED` |

## 1. Ausgangslage / vorhandene Zustandskonventionen

- `HrWorkspaceShell` hält Job-/Requirements-/Interview-/Prozess-/Kommunikations-Snapshots in lokalem React-State; `buildHrWorkspaceReadModel` leitet `datasets`/`relationships` per `useMemo` ab.
- `HrDataWorkspace` hält W2-Auswahl-/Export-/Privacy-State lokal; `active={active && activeSection === 'dataExchange'}` aus `HrWorkspaceShell` setzt Privacy-P1 bei Verlassen des Datenaustauschmoduls/Workspace-Wechsel zurück; `DashboardV2` remountet die HR-Shell über `workspaceIdentityKey`; `selectionResetRequest` ist der bestehende Demo-/Modul-Reset-Kanal.
- Es gibt **keinen** W3-Import-State, kein Import-Apply und keine Persistenz. Die vorhandenen Career-Importpfade besitzen Apply-Funktionen, dürfen aber für W3 nicht übernommen werden.

## 2. Vorgeschlagener W3-State-Vertrag (nicht implementiert)

W3-State ausschließlich im lokalen React-State von `HrDataWorkspace` (oder einer dort eingebundenen W3-Unterkomponente):

```text
W3State (pro Browser-Tab, flüchtig)
  fileMeta: { name, size } | null                 // reine Anzeige-Metadaten
  readEpoch: number                               // verwirft alte asynchrone Reads
  phase: idle | reading | file-error | invalid-format | invalid-contract | preview
  rawText: string | null                          // nur solange Preview/Fehlerkontext sie benötigt
  document: HrMocefExchangeV1 | null              // read-only Objekt; kein Schreibpfad
  validation: { format, contract, semantic } ...
  previewWarnings: ...
  selectedFile: ...                               // optional für Anzeige
```

- **Kein** `localStorage`/`sessionStorage`/`IndexedDB`/Cookie/Server/Backend/URL-Hash/Query/Clipboard/Download.
- **Keine** Mutation von `HrWorkspaceReadModel`, HR-Snapshots/-Drafts, Exportauswahl, Exportdokument oder W1-Ergebnissen.
- Importdaten werden **nicht** in `buildHrWorkspaceReadModel` oder in `HrWorkspaceShell`-Snapshots geschrieben; kein `onApply`/`importApply`-Callback in W3.
- `rawText`/`document` sind als untrusted data zu behandeln; UI rendert nur Klartext/abgeleitete Anzeigeobjekte, nie Roh-HTML.

## 3. Lifecycle-Matrix (Vorschlag; Owner-Entscheidung W3-04)

| Ereignis | Datei-/Preview-Verhalten | HR-Drafts/Exportauswahl | Begründung / bestehende Konvention |
| --- | --- | --- | --- |
| Datei auswählen | neue Datei ersetzt alte Datei-/Preview-/Fehlerdaten; laufende alte Read-Epoch wird verworfen | unverändert | keine stale Preview; neueste Auswahl gewinnt |
| Abbruch Dateiauswahl | bestehende Preview gemäß Entscheidung beibehalten oder löschen; kein neuer Apply/Write | unverändert | kein Datenverlust an HR-Drafts |
| Read-Fehler / ungültige Datei | sichere Fehlermeldung; alte Preview nicht als neue gültige Datei ausgeben | unverändert | fail-closed; keine stale Inhalte |
| Erneute Dateiauswahl | vorherige Validierung/Preview ungültig; neue Analyse | unverändert | W3-04/„new file wins“ |
| Wechsel Import ↔ Export | getrennte State-Slices; Exportauswahl bleibt erhalten; Import-Preview schreibt nicht in Export | Export bleibt unverändert | keine Vermischung; W2-Export unverändert |
| HR-Modulwechsel (DataExchange verlassen) | **empfohlen:** Import-State leeren (Datei/Text/Preview/Fehler), da sensible Inhalte nicht über Modulgrenzen gehalten werden sollen; alternativ mind. Preview verbergen, aber keine automatische Wiederherstellung | HR-Drafts bleiben unverändert | `active`-Signal aus W2; Owner-Entscheidung W3-04 |
| Career → HR / HR → Career | **empfohlen:** Import-State leeren; keine Wiederherstellung beim Rückwechsel | Career-/HR-Drafts bleiben gemäß bestehender Isolation unverändert | `DashboardV2`/`HrWorkspaceShell`-Mount-Grenze; keine Workspace-übergreifende Wiederherstellung |
| Identitätswechsel | Shell-Remount löscht gesamten W3-State | HR-Hülle neu gemountet | `workspaceIdentityKey`-Remount |
| Demo-Reset | laufende Reads verwerfen; Import-State gemäß W3-04 leeren/invalidieren; kein Apply | HR-Demo-/Modul-Reset wie bestehend | `selectionResetRequest`-Muster; keine Inhalte wiederherstellen |
| Schließen/Zurücksetzen der Vorschau | `rawText`, `document`, Warnings/Errors und Metadaten verwerfen; `phase=idle` | unverändert | explizite Nutzeraktion; keine Persistenz |
| Unmount | Read-Epoch erhöhen; Timer/Reader-Ergebnisse ignorieren; keine State-Updates nach Unmount | unverändert | React-Cleanup |
| Neue Datei während laufendem Read | alte Epoch wird ungültig; nur neueste Auswahl darf State setzen | unverändert | analog `readEpochRef` in bestehenden Importdialogen |

**Empfehlung W3-04:** Import-Preview-State ist streng flüchtig und wird beim Verlassen des Datenaustauschmoduls, beim Career↔HR-Wechsel, beim Identitätswechsel sowie bei Demo-Reset und Schließen geleert; innerhalb des geöffneten Datenaustauschmoduls bleibt die aktuelle Preview bis zur nächsten Auswahl/Reset sichtbar. Keine automatische Wiederherstellung über Grenzen hinweg, keine Persistenz. Die Entscheidung bleibt `PENDING_OWNER`; keine Implementierung in dieser Readiness.

## 4. Konsistenz- und Sicherheitsregeln

- Validierungsergebnis, Datei und Preview müssen aus derselben Epoch/Datei stammen; keine Kombination aus alter Datei und neuer Validierung.
- Ein ungültiges Dokument darf keine alte gültige Preview weiter als aktuell anzeigen; getrennte Fehler-/Statusanzeige gemäß W3-05.
- W3-State ist nicht Teil des HR-Read-Models und wird nicht in `buildHrWorkspaceReadModel` aufgenommen.
- Keine persistente Wiederherstellung, kein URL-/Tab-übergreifender Transfer, keine Download-/Clipboard-Übertragung der Importdatei.
- Sichtbare Importpreview darf keine HR-Entwürfe verändern; Schließen der Preview führt keine HR-Änderung rückgängig, weil nie eine geschrieben wurde.
- Alle Lifecycle-/Reset-Fälle sind als Tests geplant (`PROPOSED_NOT_EXECUTED`), insbesondere Sequenzen aus Mission H.

## 5. Geplante Nachweise (nicht ausgeführt)

1. HR-Drafts vorhanden → Datei auswählen → validieren → Preview anzeigen → schließen → HR-Drafts unverändert.
2. Ungültige Datei → keine Änderung an HR-Daten/Drafts/Export.
3. Erneute Dateiauswahl → neue Datei ersetzt alte Preview; keine stale Inhalte.
4. Abbruch/leere Auswahl → kein State-Leak, keine Änderung.
5. Modulwechsel, Career↔HR-Wechsel, Identitätswechsel, Demo-Reset, Unmount → definierter State-Reset gemäß W3-04; keine Persistenz.
6. Keine unerwarteten API-/External-Requests, keine unauthorized Storage-Writes.

**Status:** `W3_STATE_ISOLATION_SPEC_DEFINED` (Dokumentation); `OD-HR-MOCEF-W3-04: PENDING_OWNER`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`.
