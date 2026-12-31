# MOCEF W3 Privacy & Security Analysis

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

## 1. Datenschutz- und Sicherheitsrahmen

Importierte HR-MOCEF-Dateien sind **nicht vertrauenswürdige lokale Eingaben**. Sie können personenbezogene HR-Daten, sensible Freitexte, `HR-COM`-Platzhalterwerte, große/verschachtelte JSON-Strukturen oder HTML-/Markdown-ähnliche Zeichenketten enthalten. W3 ist eine lokale Read-only-Analyse im Browser; es gibt keinen Upload, keine externe AI, keine RIS-/Backend-Erweiterung, keine HR-Persistenz und keinen Apply-Pfad.

W3 darf weder eine vollständige Anonymisierung noch DSGVO-Konformität, Sicherheitszertifizierung oder WCAG-Konformität behaupten. Bestehende W2-Grenzen (`W2-AC-18 PARTIAL`, `W2-A11Y-10 NOT_RUN`, `MOCEF-GAP-05 OPEN`, W1-Residuals) bleiben unverändert.

## 2. Bedrohungsanalyse

| Bedrohung / Risiko | Betroffene Daten/Prozesse | Erforderliche Maßnahme (W3-Planung) | Status der Verifikation |
| --- | --- | --- | --- |
| Personenbezogene HR-Daten in Datei | alle Kategorien, `HR-COM`, Freitexte | ausschließlich lokale In-Memory-Verarbeitung; kein Upload/Netz/AI; keine Persistenz; keine Logs; Preview klar als lokal markieren | Spezifikation; Tests geplant |
| Sensible Platzhalterwerte | `HR-COM.templates[].placeholderValues` | als untrusted data anzeigen/speichern nur im In-Memory-Preview; keine automatische Redaktions-/DSGVO-Behauptung; keine externe Übertragung; Lifecycle gemäß W3-04 | geplant |
| HTML-/Skript-Injection in Strings | Titel, Inhalte, IDs, Dateiname, Fehlertexte | React-Textknoten/`<pre>`; kein `dangerouslySetInnerHTML`, kein rohes HTML/Markdown-Rendering; keine `href`-/Event-Ausführung; Dateiname als Text | geplant |
| Markdown-Manipulation | gefälschte Überschriften/Fences/Prosa | `parseHrMocefMarkdown` strikt: genau ein `## Maschinendaten`, genau ein `json`-Fence; kein Markdown-Renderer; Rohinhalt nicht als aktives Dokument interpretieren | bestehender Parser; W3-Tests geplant |
| Manipulierte JSON-Struktur | Duplikat-Keys, unbekannte Felder, falsche Typen/Enums | `parseJsonStrict` (Duplikate, Depth 32, Trailing-Data) + `validateHrMocefExchange` fail-closed; unbekannte Felder abgelehnt | bestehende Parser/Validator; W3-Tests geplant |
| Sehr große/verschachtelte Eingaben | Datei, Arrays, Objekte | 1-MiB-Grenze raw/decoded; maxDepth 32; 250 Datasets/500 Relationships/500 Items/50k Text; keine neuen Vertragsgrenzen; Reader-Schutz gemäß W3-03 | bestehende Limits; W3-Tests geplant |
| Ungültige UTF-8/BOM/Encoding | Dateiinhalt | neue `TextDecoder('utf-8', { fatal: true })`-Grenze; BOM-Policy gemäß W3-03; keine stillschweigende Ersetzung | **NOT_VERIFIED**, Implementierung geplant |
| Prototype-/Key-Sonderfälle | JSON-Keys wie `__proto__`/`constructor` | als untrusted Key behandeln; Parser-/Validatorverhalten in W3-Sicherheitsprüfung testen; keine Ausführung; separate Parserhärtung falls nötig | **NOT_VERIFIED**; Sicherheitsprüfung geplant |
| Fehlermeldungen mit sensiblen Werten | Errors/Logs/UI | keine Datei-/Feldwerte in `console`, DOM-Fehlern, URLs oder Reports; stabile Codes/erlaubte Pfade; lokalisierte Meldungen; keine Stacktraces/Pfade | geplant |
| Browserkonsole/Telemetry | Entwickler-/Diagnoseausgaben | kein `console.*` mit Importinhalt; keine neuen Telemetrie-/Crash-Reporting-Pfade | geplant |
| Temporäre Dateireferenzen | `File`/`ArrayBuffer`/Text/Strings | nur In-Memory, nach Reset/Verlassen freigeben; keine Object-URL-Downloads; keine Storage-/Cache-Nutzung; keine IndexedDB/localStorage/sessionStorage | geplant |
| Download-/Import-Zwischenzustände | Rohdaten, Preview, Fehler | kein Download-Button/Export aus Import; kein Clipboard; kein automatisches Speichern; keine URL-Übertragung | geplant |
| Workspace-/Identitätswechsel | Preview-/Dateizustand | State-Isolation gemäß W3-04: Löschen bei Modul-/Workspace-/Identitätswechsel/Demo-Reset; kein automatisches Wiederherstellen | geplant |
| Externe Übertragung | Datei-/Preview-Inhalte | keine `fetch`-/XHR-/WS-/Beacon-/AI-Aufrufe; keine Server-Upload-Komponente; keine RIS-/AWS-/Backend-Nutzung | geplant; Tests/Sperren in W3-09/10 |
| Automatische HR-Übernahme | HR-Snapshots/Entwürfe | kein Apply-Button/-Callback; Preview isoliert; `HrWorkspaceShell`/Read-Model nicht aus Importdaten schreiben | geplant |
| Dateiname/Pfad | UI/DOM | kein Pfadzugriff, keine HTML-Interpolation; Metadatum nur Text; Länge/Kontrollzeichen robust darstellen | geplant |

## 3. Datenschutzgrenzen und zulässige Aussagen

- **Zulässig:** „Die Datei wird lokal im Browser gelesen und nur als schreibgeschützte Vorschau dargestellt; es wird nichts hochgeladen, gespeichert oder in HR-Entwürfe übernommen.“
- **Nicht zulässig:** „Die Datei ist sicher“, „alle Daten sind anonymisiert“, „DSGVO-konform“, „vollständig semantisch geprüft“ oder „Screenreader-konform/WCAG-konform“.
- `HR-COM.placeholderValues` bleiben sensibel; W3 ist keine allgemeine Redaktion. Bei einer späteren W4-Übernahme wäre eine separate Privacy-/Consent-/State-Policy erforderlich.
- Previewinhalte sind für den lokalen Nutzer sichtbar; deshalb sind keine unnötigen Rohdaten-Dumps in der Konsole, keine Vorschau in Logs und kein automatisches Speichern zulässig.
- `aiTransportContext` ist ausschließlich inertes Vertragsobjekt; W3 ruft keine AI auf und interpretiert `systemPrompt`-/Instruktions-ähnliche Strings nicht (der Vertrag erlaubt solche Felder ohnehin nicht).

## 4. Sicherheits- und Testanforderungen (Planung, nicht ausgeführt)

1. Netzwerk-/Storage-Sperren: keine unerwarteten API-/External-Requests, keine HR-Storage-Writes; bestehende Infrastruktur-Requests separat von neuen HR-Anfragen bewerten.
2. Kein HTML-Rendering: Test mit `<img onerror=…>`, `<script>`, `javascript:`-Strings, manipulierten Dateinamen; ausschließlich Textknoten/`pre`.
3. Encoding/Decode: ungültige UTF-8-Bytes, BOM, CRLF, zu große raw/decoded Dateien, leere Datei.
4. Vertragsnegative: unbekannte Felder, falsche Version, Duplikate, falsche Enums, ungültige Relationships/Contexts, Oversize/Depth.
5. State-Isolation: ungültige/neue Datei, Abbruch, Modul-/Workspace-/Identitätswechsel, Demo-Reset, Schließen; HR-Drafts und Exportauswahl unverändert.
6. Fehler-/Log-Prüfung: keine Inhalte in Console/Fehlermeldungen/URLs; stabile Meldungen DE/EN.
7. W3-Implementierung/Tests/Browser/Build sind **nicht autorisiert**; alle Nachweise oben sind `PROPOSED_NOT_EXECUTED`.

## 5. Offene Datenschutz-/Sicherheitsentscheidungen

- `OD-HR-MOCEF-W3-03` — Encoding/BOM/Größe/Extension-safety.
- `OD-HR-MOCEF-W3-04` — Preview-State-Lebensdauer und Löschung.
- `OD-HR-MOCEF-W3-05` — Verhalten bei ungültigen Dokumenten.
- `OD-HR-MOCEF-W3-02` — keine Integritätsbehauptung ohne semantische Policy; `MOCEF-GAP-05` bleibt offen.
- `W3-AC-17`, `W3-AC-18`, `W3-AC-21`, `W3-AC-22` bleiben `PROPOSED_NOT_EXECUTED`.

**Status:** `W3_PRIVACY_SECURITY_ANALYSIS_COMPLETE` (Dokumentation); `W3_IMPLEMENTATION: NOT_AUTHORIZED`; keine Datenschutz-/Security-Gesamtfreigabe.
