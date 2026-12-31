# MOCEF W3 File Safety & Resource Limits Specification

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

## 1. Verbindliche Sicherheitsprinzipien

```yaml
LOCAL_FILE_PROCESSING: REQUIRED
SERVER_UPLOAD: FORBIDDEN
EXTERNAL_REQUESTS: FORBIDDEN
HR_STORAGE_WRITE: FORBIDDEN
EXTERNAL_AI_ANALYSIS: FORBIDDEN
UNTRUSTED_CONTENT_EXECUTION: FORBIDDEN
RAW_HTML_RENDERING:
  default: FORBIDDEN
PERSISTENT_IMPORT_STATE:
  default: FORBIDDEN
ERROR_LOGGING_OF_SENSITIVE_CONTENT: FORBIDDEN
```

W3 ist eine lokale Browser-Read-only-Vorschau. Es gibt keine Datei-Übertragung, keine externe API, keine externe AI, keine HR-Persistenz und keine automatische Übernahme in HR-Entwürfe or Storage. Keine Anonymisierungs-, DSGVO-, Security- oder WCAG-Gesamtfreigabe wird behauptet.

## 2. Dateiauswahl und lokaler Lesepfad (geplant, nicht implementiert)

1. Native Dateiauswahl `<input type="file">` (mit sichtbarem Button/Label; akzeptierte Hinweise `.json`, `.md` sowie ggf. passende MIME-Typen; finale `accept`-Liste in `OD-HR-MOCEF-W3-03`). Kein automatischer File-Picker, kein Upload.
2. Bei Auswahl: `File`-Metadaten `name`, `size` nur als Anzeige; keine Pfad-/HTML-Interpolation.
3. **V1-Lesegrenzen vor dem Parsen:**
   - `file.size` als raw bytes prüfen: `> HR_MOCEF_MAX_BYTES` (1 MiB) ⇒ lesen abbrechen, sichere Fehlermeldung.
   - Datei über `file.arrayBuffer()` lesen; mit `new TextDecoder('utf-8', { fatal: true })` dekodieren (neue W3-Grenze; bestehende `file.text()`-Muster sind nicht ausreichend für ungültige UTF-8-Erkennung).
   - Leere/Whitespace-only Texte ablehnen.
   - Einmalige BOM-Behandlung konsistent definieren (Vorschlag: ein führendes UTF-8-BOM vor der Inhaltsprüfung entfernen; Parser bleiben unverändert; Owner-Entscheidung W3-03).
   - Nach Dekodierung `TextEncoder().encode(text).length <= HR_MOCEF_MAX_BYTES` prüfen; danach erst V2/V3-Parser.
4. **Epoch-/Abbruchschutz:** Neuer Dateiauswahl-/Abbruch-/Reset-/Unmount-/Identitätswechsel erhöht eine Read-Epoch; ältere asynchrone Reads dürfen kein Ergebnis mehr anzeigen. Keine UI-Zustände aus alten Reads; kein automatischer Retry.
5. **Kein Upload/Download:** Keine `fetch`-/XHR-/WebSocket-/Beacon-/`sendBeacon`-Aufrufe, kein `URL.createObjectURL` für Importdateien, keine Serverpfade, keine Clipboard-Übertragung.

## 3. Ressourcen- und Vertragslimits

| Limit | Wert / Quelle | W3-Nutzung |
| --- | --- | --- |
| Datei raw bytes | 1 MiB (`HR_MOCEF_MAX_BYTES = 1024*1024`) | vor dem Lesen prüfen; gleiche Grenze wie W1/W2/Career-Dateipattern; finale Owner-Bestätigung W3-03 |
| Dekodierter UTF-8-Text | 1 MiB (`HR_MOCEF_MAX_BYTES`) | `parseHrMocefJson`/`parseHrMocefMarkdown` prüfen dies zusätzlich; W3 prüft vor Aufruf |
| JSON-Verschachtelung | maxDepth 32 (`parseJsonStrict`) | bestehende Grenze; kein neuer Parser, keine Umgehung |
| Datasets | 250 (`HR_MOCEF_MAX_DATASETS`) | Validator |
| Relationships | 500 (`HR_MOCEF_MAX_RELATIONSHIPS`) | Validator |
| Items pro Dataset-Array | 500 (`HR_MOCEF_MAX_ITEMS_PER_DATASET`) | Validator/objectArray/stringArray |
| Textfelder | 50.000 Zeichen (`HR_MOCEF_MAX_TEXT_LENGTH`) | Validator |
| `includedFields` | max 100, nicht leer, exakt Content-Keys | Validator |
| IDs | i. d. R. max 200 Zeichen | Validator |
| Kontextblöcke | `validateDocumentContext`/`validateVisualizationContext`/`validateAiTransportContext` | Validator; `aiTransportContext` bleibt inert |
| Dateiname | Anzeige-Metadatum; keine Pfadnutzung | neutrale Textdarstellung, begrenzte UI-Darstellung; keine Ausführung |

Die bestehenden Vertragslimits werden nicht verändert. Zusätzliche Reader-Limits (z. B. Zeichen-/Dateinamen-Anzeigegrenze, Timeout) sind nur als nicht-vertragliche UI-Schutzmaßnahmen in W3-03 zu beschließen; sie dürfen gültige 1-MiB-Dokumente nicht stillschweigend verändern.

## 4. Bedrohungs- und Missbrauchsfälle

| Bedrohung | Beispiel | Erforderliche Behandlung | Test-/Nachweisstatus |
| --- | --- | --- | --- |
| Sehr große Datei | >1 MiB JSON/Markdown | V1-Abbruch vor Parser; `hr_mocef_too_large`-ähnliche Meldung; keine Vorschau | geplant |
| Tiefe/komplexe JSON-Struktur | verschachtelte Arrays/Objekte | `parseJsonStrict` maxDepth 32 + Validator; keine Rekursion außerhalb bestehender Parser | geplant |
| Sehr viele Items/Datasets | 1000 Datasets/Items | bestehende Validatorgrenzen; fail-closed | geplant |
| Duplikat-JSON-Keys | doppelte `"format"`/Datasets-Keys | `parseJsonStrict` reject; keine letzte Gewinner-Semantik | bestehender Parser vorhanden; W3-Test geplant |
| Ungültige UTF-8-Bytes | truncated/invalid sequence | neue `TextDecoder(..., { fatal: true })`-Grenze; keine Rohdatenanzeige | geplant; bestehende `File.text()`-Muster nicht ausreichend |
| BOM/Encoding-Widerspruch | UTF-16/UTF-8-BOM | klare Encoding-Regel; ungültiges Encoding ablehnen; BOM einmalig normalisieren | geplant; Parser-Verhalten dokumentiert |
| Falsche Endung/MIME | `.json` mit Markdown-Inhalt oder umgekehrt | Endung/MIME nur Hinweis; Inhalt entscheidet; Widerspruch sichtbar machen oder strikt ablehnen gemäß W3-03 | geplant |
| Fremdes Format | Career-/Application-MOCEF, freie Prosa, HTML | kein Fallback auf Career-Parser; Format `INVALID`; keine HR-Vorschau | geplant |
| HTML/XSS in Strings | `<img onerror=…>`, `<script>` in Titel/Text | nur React-Textknoten/`<pre>`; kein `dangerouslySetInnerHTML`, kein HTML-/Markdown-Renderer; keine `href`-/Event-Ausführung | geplant |
| Markdown-Injection | gefälschte Codefences/Überschriften | nur `parseHrMocefMarkdown`-Struktur (genau ein `## Maschinendaten`, ein `json`-Fence); alles andere bleibt Daten-/Inert-Text, kein Markdown-Rendering | bestehender Parser; W3-Test geplant |
| Prototype-/Key-Sonderfälle | `__proto__`, `constructor`, `prototype` | als untrusted JSON-Key behandeln; Parser-/Validatorverhalten in W3-Sicherheitsprüfung testen; keine Ausführung; ggf. separate Parser-Härtung, nicht in W3-Readiness | **NOT_VERIFIED**; Sicherheitsprüfung geplant |
| Sensible Inhalte in Fehlern/Logs | Freitext/Platzhalterwerte in `HrMocefContractError.message` oder `console` | UI mappt nur stabile Fehlercodes/erlaubte Pfade auf DE/EN; keine `console.*`-Ausgabe von Dateiinhalt/Fehlertexten; keine Telemetrie | geplant |
| Fehler-Stack/File-Pfad | Browser-/Dateifehler | generische Meldung; keine Pfade/Stacktraces/Dateinamen in Konsole/Fehlerreport | geplant |
| State-Leak beim Wechsel | Import bleibt nach Modul-/Workspace-/Identitätswechsel sichtbar | In-Memory-State gemäß W3-State-Isolation löschen; `active`-Signal/Remount nutzen; keine Persistenz | geplant |
| Automatische Übernahme | Preview schreibt HR-Drafts/Read-Model | keine Schreibfunktion/kein Apply-Button; Read-only-State; keine `setState`-Kopplung an HR-Snapshots | geplant |
| Externe Übertragung | Upload/AI/API | keine Requests/Worker/Server; Netzwerk-/Storage-Spy-Tests geplant | geplant |
| Dateiname als UI-Injection | Dateiname mit Sonderzeichen/HTML | Textknoten, keine HTML-Interpolation; Längen-/Kontrollzeichen robust darstellen | geplant |

## 5. Fehlerausgaben und Protokollierung

- Fehlercodes aus `HrMocefContractError` (`hr_mocef_*`) werden in stabile W3-Fehlercodes/i18n-Keys abgebildet; die UI zeigt lokalisierte, verständliche Texte ohne Dateiinhalt, ohne Werte, ohne Stacktraces und ohne Browser-Pfade.
- `path` darf nur als technischer Pfadhinweis (z. B. `$.datasets[0].includedFields`) erscheinen, sofern er keine Werte enthält; keine Freitext-/Platzhalterwerte aus Content.
- Rohe Exception-`message`/JSON-Parser-Details werden nicht ungeprüft angezeigt oder geloggt; kein `console.log`/`console.error` mit Importinhalt; keine Crash-Reporting-/Telemetry-Anbindung.
- Fehlermeldungen und Statusmeldungen sind mit `role="alert"`/Status zugänglich und DE/EN lokalisiert (W3-AC-15/19/21).
- Keine Datei-/Importinhalte in URL-Hash/Query, Browser-Titel, Clipboard, Download, `localStorage`, `sessionStorage`, `IndexedDB` oder Cache.

## 6. Datenschutzgrenzen

- Importierte Dateien können personenbezogene HR-Daten, sensible Freitexte und `HR-COM`-Platzhalterwerte enthalten; sie bleiben untrusted data und werden ausschließlich lokal im Browser-Tab verarbeitet.
- Die Vorschau darf Inhalte nur als Klartext/Code-Ansicht darstellen; kein Roh-HTML-Rendering, keine externe Bild-/Font-/Skript-URL aus Dateiinhalten, keine AI-Zusammenfassung.
- Sensible Inhalte werden nicht geloggt, nicht persistiert und nicht über Workspace-Grenzen hinweg automatisch wiederhergestellt; die konkrete Lebensdauer/Reset-Regel ist in `MOCEF_W3_STATE_ISOLATION.md` und `OD-HR-MOCEF-W3-04` zu beschließen.
- Die Preview ist kein Export/Apply und ersetzt keine Rechtsgrundlage/DSGVO-Prüfung; keine Aussage „anonymisiert“ oder „DSGVO-konform“.

## 7. Offene Entscheidungen / Verifikation

- `OD-HR-MOCEF-W3-03`: endgültige Dateigrößen-/Encoding-/BOM-/Extension-/Dateinamen-Policy.
- `OD-HR-MOCEF-W3-04`: Aufbewahrung und Löschung des Import-Preview-State.
- `OD-HR-MOCEF-W3-05`: Verhalten bei V1/V2/V3/V4-Fehlern (keine Vorschau bei ungültigem Vertrag usw.).
- `Prototype-/Key-Sonderfälle`, `TextDecoder`-Fatalverhalten und tatsächliche Browser-/DOM-Sicherheit sind erst mit W3-Implementierung/Tests zu verifizieren; derzeit `NOT_VERIFIED`.

**Status:** `W3_FILE_SAFETY_SPEC_COMPLETE` (Dokumentation); `W3_IMPLEMENTATION: NOT_AUTHORIZED`.
