# MOCEF W3 Acceptance Proposal

> **W3 Readiness Authorization (2026-12-31):** `M-HR-MOCEF-W3-READINESS-01` — `DOCS_ONLY_DISCOVERY_AND_PLANNING`; `W3_READINESS: AUTHORIZED`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; **alle W3-AC-01 bis W3-AC-24 `PROPOSED_NOT_EXECUTED`**; MC-01 bis MC-18 bleiben `NOT_RUN`; keine Tests/Browser/Build.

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

## 1. Statusregel

Dies sind **vorgeschlagene** W3-Akzeptanzkriterien. **Kein W3- oder MC-Test wurde in dieser Readiness ausgeführt.** W3-Implementierung ist `NOT_AUTHORIZED`; formale W3-Abnahme ist ein späterer separater Owner-Beschluss. Vorhandene W1-/W2-Ergebnisse bleiben historisch erhalten und werden nicht als W3-PASS umgedeutet.

## 2. W3-Akzeptanzmatrix

| ID | Kriterium | Vorgeschlagene Prüfung / Erwartung | Status |
| --- | --- | --- | --- |
| `W3-AC-01` | Lokale Dateiauswahl | Native Datei-Auswahl im bestehenden `HrDataWorkspace`; keine Server-/Netzwerkübertragung; Datei nur lokal lesen; Dateiname als Text-Metadatum; kein Auto-Select/Auto-Import | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-02` | JSON-Erkennung | Gültige HR-MOCEF-JSON-Datei wird inhaltsbasiert erkannt und über `parseHrMocefJson`/`validateHrMocefExchange` geprüft | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-03` | Markdown-Erkennung | Gültige HR-MOCEF-Markdown-Datei mit genau einer `## Maschinendaten`-Sektion und einem `json`-Fence wird inhaltsbasiert erkannt und über `parseHrMocefMarkdown`/`validateHrMocefExchange` geprüft | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-04` | Dateigrößenprüfung | Raw-Datei- und dekodierte UTF-8-Bytes gegen 1 MiB (`HR_MOCEF_MAX_BYTES`) prüfen; Größenfehler verständlich, keine Vorschau/Parseraufruf bei V1-Fehler | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-05` | Fehlerhafte Datei | Leere, unvollständige, ungültig kodierte oder syntaktisch fehlerhafte Datei wird sicher abgelehnt; keine Rohdaten/Stacktraces in UI/Logs | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-06` | Unbekanntes Format | Career-/Application-MOCEF, Prosa, HTML, PDF/fremde Formate werden als nicht unterstützt abgelehnt; kein Fallback auf Career-Parser | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-07` | Vertragskennung | `format = "mays.hr-workspace-exchange"` wird geprüft; fremde/fehlende Kennung fail-closed; keine stille Umdeutung | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-08` | Versionsprüfung | `schemaVersion = 1` wird geprüft; andere Versionen werden mit sicherem Fehler abgelehnt | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-09` | JSON-Parsing | Strikter JSON-Parser (`parseJsonStrict`): Duplikat-Keys, Trailing-Data, maxDepth 32, ungültige Syntax werden abgelehnt; gültige HR-JSON wird korrekt geparst | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-10` | Markdown-Parsing | Genau eine `## Maschinendaten`-Sektion, genau ein `json`-Fence; fehlende/mehrfache/falsch getaggte Blöcke werden abgelehnt; kein HTML-/Markdown-Rendering | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-11` | Bestehende Vertragsvalidierung | Jedes akzeptierte Dokument besteht den unveränderten `validateHrMocefExchange`; Pflichtfelder/Typen/Enums/Limits/includedFields/Relationships/Contexts werden geprüft; V4 wird separat geführt | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-12` | Semantische Referenzprüfung gemäß genehmigter Policy | Gemäß `OD-HR-MOCEF-W3-02` (z. B. Option C) werden V3-abgedeckte Referenzen als `VALID` und bekannte/unvollständig abgedeckte Content-Referenzen als `WARNING`/`NOT_FULLY_VERIFIED` (oder policyabhängig `INVALID`) ausgewiesen; `MOCEF-GAP-05` bleibt offen | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-13` | Importvorschau | Read-only Preview im bestehenden `HrDataWorkspace` mit Dateiinfo, Validierungsstatus, Inhalt und Ergebnis; kein Apply-Button, keine Schreibwirkung | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-14` | Kategorie-/Dataset-/Feldanzeige | Dokumentkategorien, Datasets, Felder und sicher dargestellte Inhalte werden vollständig und ohne erfundene Kategorien/Datasets/Felder angezeigt; keine HTML-Ausführung | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-15` | Verständliche Fehler und Warnungen | DE/EN-Fehler-/Warnmeldungen mit verständlichem Text/Status; keine sensiblen Werte/Stacktraces/Dateipfade in Meldungen oder Logs; `role="alert"`/Status | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-16` | Keine Übernahme in HR-Entwürfe | Dateiauswahl, Analyse, Vorschau und Schließen verändern keine HR-Snapshots/-Drafts; kein Import-/Apply-/Ersetzen-/Zusammenführen-Button oder Callback | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-17` | Keine Persistenz/Netzwerkanfragen | Keine HR-Storage-Writes (`localStorage`/`sessionStorage`/IndexedDB), keine API-/RIS-/External-AI-/Fremdnetzwerk-Requests; keine Datei-URL/Clipboard-Übertragung | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-18` | State Isolation | Neue/ungültige Datei, Abbruch, Import↔Export, Modul-/Workspace-/Identitätswechsel, Demo-Reset und Schließen halten HR-Drafts/Export unverändert und hinterlassen keinen stale/übergreifenden Import-State gemäß W3-04 | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-19` | DE/EN | Alle neuen Labels, Datei-/Status-/Fehler-/Warn-/Ergebnistexte vollständig auf Deutsch und Englisch; Dateigrößen lokalisiert; keine hartcodierten Texte | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-20` | Responsive | 320/390/430/768/1024/1440 px ohne horizontales Overflow, abgeschnittene Controls oder unerreichbare Aktionen; Preview-Inhalte scroll-/lesbar | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-21` | Tastatur/Accessibility | Dateiauswahl, Analyse-/Status-/Fehler-/Preview-/Schließen-Aktionen per Tastatur; Fokusführung/Fokus bleibt sichtbar; Status-/Fehleransagen gemäß W3-Accessibility-Plan; keine WCAG-Behauptung; manueller Screenreader nicht als PASS ohne Test | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-22` | Sicherheit bei nicht vertrauenswürdigen Inhalten | Kein HTML-/Markdown-Rendering, keine Skript-/URL-Ausführung, keine Logs mit Inhalten, Encoding-/Größen-/Depth-/Duplikat-/Vertragsfehler fail-closed, keine externen Requests/AI | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-23` | Bestehende HR-Funktionen unverändert | Bestehende HrDataWorkspace-Exportauswahl/-Download/Privacy-P1, HR-Module, Career-/Application-Import/Apply, W1-/W2-Verträge und Tests bleiben unverändert; W2-Abnahme-/Residualstatus erhalten | `PROPOSED_NOT_EXECUTED` |
| `W3-AC-24` | Kompatibilität mit tatsächlichen W2-Exportdateien | Reale/synthetische W2-Exportdateien (JSON und MOCEF-Markdown; Single-/Mehrkategorie/All-9, Relationships, Kontexte, `HR-COM`-Templates) werden ohne Fehlannahmen erkannt, validiert und read-only angezeigt; Content-Referenzlücken werden gemäß W3-02 behandelt | `PROPOSED_NOT_EXECUTED` |

## 3. Vorbedingungen / Abhängigkeiten

Die field-by-field Owner-Review-Aufschlüsselung (scope, expected behavior, test method, negative cases, security boundary, dependency) steht in [`MOCEF_W3_ACCEPTANCE_REVIEW_MATRIX.md`](MOCEF_W3_ACCEPTANCE_REVIEW_MATRIX.md). Sie ist ebenfalls ausschließlich vorgeschlagen und nicht ausgeführt.

- `OD-HR-MOCEF-W3-01` (Scope), `OD-HR-MOCEF-W3-02` (semantische Referenzpolitik), `OD-HR-MOCEF-W3-03` (File Safety/Resource Limits), `OD-HR-MOCEF-W3-04` (Preview Privacy/State Lifecycle), `OD-HR-MOCEF-W3-05` (Invalid Document Handling) sind `PENDING_OWNER`.
- Bestehende W2-Abnahme und Targeted-Correction-Abnahme bleiben erhalten; `MOCEF-GAP-05` bleibt offen; W1-Residuals bleiben offen.
- W3-Implementierung, W4-Apply, W5-Abnahme, W6-Storage-Reuse sind nicht autorisiert; keine W3-Testergebnisse vorhanden.
- `W2-AC-18: PARTIAL`, `W2-A11Y-10: NOT_RUN`, `MOCEF-GAP-05: OPEN` bleiben bestehen.

**Status:** `W3_ACCEPTANCE_PROPOSED` (alle 24 Kriterien `PROPOSED_NOT_EXECUTED`); `W3_IMPLEMENTATION: NOT_AUTHORIZED`.
