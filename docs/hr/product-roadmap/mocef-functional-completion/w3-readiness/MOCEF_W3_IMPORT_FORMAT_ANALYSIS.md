# MOCEF W3 Import Format Analysis

> **W3 Readiness Authorization (2026-12-31):** `M-HR-MOCEF-W3-READINESS-01` — `DOCS_ONLY_DISCOVERY_AND_PLANNING`; `W3_READINESS: AUTHORIZED`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `W3_AC: PROPOSED_NOT_EXECUTED`. Keine Produkt-/Test-/Browser-/Build-Ausführung.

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

## 1. Unterstützte HR-MOCEF-Dateiformate

W3 unterstützt ausschließlich die beiden bestehenden HR-MOCEF-Darstellungen:

1. **HR-MOCEF JSON** — UTF-8-JSON-Dokument mit `format: "mays.hr-workspace-exchange"` und `schemaVersion: 1`, geparst durch `parseHrMocefJson` und validiert durch `validateHrMocefExchange` (`src/lib/mocef/hr/validator.ts`).
2. **HR-MOCEF Markdown** — UTF-8-Markdown mit genau einer Überschrift `## Maschinendaten` und genau einem ` ```json `-Codefence; der Maschinenblock wird durch `parseHrMocefMarkdown` extrahiert und über `parseHrMocefJson`/`validateHrMocefExchange` validiert (`src/lib/mocef/hr/validator.ts`).

Nicht unterstützt: Career-`mays.application-exchange`, Career-Context `mays.career-context`, PDF, DOCX, ZIP, Archive, freie Prosa, HTML oder Screenshots. Diese Formate dürfen nicht als HR-MOCEF akzeptiert und nicht über Career-Parser umgedeutet werden.

## 2. Format-Erkennung (geplante W3-03-Grenze)

Die Erkennung muss **inhaltsbasiert** erfolgen; Dateiname, Endung und MIME-Typ sind ausschließlich Metadatenhinweise und dürfen kein Sicherheits- oder Vertrauenssignal sein (bestehendes Prinzip in `exchangeImportDetection.ts`).

| Prüfschritt | JSON-Kandidat | Markdown-Kandidat | Fehlerfall | Geplantes Verhalten |
| --- | --- | --- | --- | --- |
| Dateiauswahl | `.json`-Hinweis akzeptiert | `.md`-Hinweis akzeptiert | abgebrochen/leer | keine Datei, keine Änderung; Statusmeldung |
| Dateigröße (V1) | raw bytes ≤ 1 MiB und UTF-8 decoded bytes ≤ 1 MiB | wie JSON | zu groß | `hr_mocef_too_large`-äquivalente W3-Meldung; keine Vorschau |
| Dekodierung (V1) | gültiges UTF-8, einmalige BOM-Behandlung definiert | wie JSON | ungültige Kodierung | sichere Fehlermeldung; keine Rohdatenausgabe |
| Inhaltserkennung (V2) | `parseHrMocefJson` erfolgreich | `parseHrMocefMarkdown` erfolgreich | andere/ungültige Struktur | Format-Status `INVALID`; keine HR-Vorschau |
| Vertragskennung (V2/V3) | `format === "mays.hr-workspace-exchange"` | Maschinenblock enthält dieselbe Kennung | fremdes MOCEF/Career/Application-Format | als „nicht unterstütztes Format“ ablehnen; keine Career-Erkennung |
| Vertragsversion (V3) | `schemaVersion === 1` | wie JSON | andere Version | `hr_mocef_version`-Fehler; keine stille Konvertierung |
| MOCEF-Erkennung | `format` und `schemaVersion` werden durch Validator geprüft | wie JSON | mehrdeutig/mehrere Maschinenblöcke | fail-closed; keine Auswahl „best guess“ |

### 2.1 Dateiendungen und widersprüchliche Hinweise

- Der Dateidialog soll `.json` und `.md` als Auswahlhinweis anbieten (`accept`-Planung; exakte Attributwerte in W3-03 bestätigen).
- Die tatsächliche Erkennung erfolgt ausschließlich über validierten Inhalt. Eine `.json`-Endung mit gültigem HR-Markdown-Inhalt ist kein Sicherheitsproblem, aber ein **Metadaten-Widerspruch**; empfohlen wird eine sichtbare nicht-blockierende Warnung oder eine dokumentierte strikte Regel (Owner-Entscheidung `OD-HR-MOCEF-W3-03`). Keine automatische Dateinamen-Heuristik.
- Dateiname wird ausschließlich als Text-Metadatum angezeigt; keine Einbettung in HTML, keine Pfadnavigation, keine Verwendung als Dateisystempfad.
- Leere/Whitespace-only Dateien werden vor dem Parser abgelehnt; unvollständige JSON-/Markdown-Dateien werden über die bestehenden Parser-/Validatorfehler abgelehnt.

## 3. Bestehende Parserfähigkeiten (tatsächlich im Code)

| Fähigkeit | Nachweis | Grenze |
| --- | --- | --- |
| JSON-Syntaxprüfung | `parseHrMocefJson` → `parseJsonStrict` | Duplikat-Keys, maxDepth 32, Trailing-Data, finite numbers |
| HR-Formatkennung | `parseHrMocefJson`/`parseHrMocefMarkdown` → `validateHrMocefExchange` | `HR_MOCEF_FORMAT` und `HR_MOCEF_SCHEMA_VERSION` fest v1 |
| Markdown-Maschinensektion | `parseHrMocefMarkdown` | genau ein `## Maschinendaten`, genau ein `json`-Fence; BOM/CRLF-Normalisierung; keine HTML-Interpretation |
| Dataset-/Feldstruktur | `validateHrMocefExchange` | `includedFields` muss exakt den Content-Keys entsprechen; unbekannte Felder fail-closed |
| Relationship-/Origin-Referenzen | `validateHrMocefExchange` | Dataset-Existenzprüfung; Content-Referenzen nur teilweise (siehe Referenzmatrix) |
| Byte-/Limitprüfung | `HR_MOCEF_MAX_BYTES` + `parseHrMocef*`; `HR_MOCEF_MAX_DATASETS`, `...RELATIONSHIPS`, `...ITEMS_PER_DATASET`, `...TEXT_LENGTH` | String-Byteprüfung in Parsern; `validateHrMocefExchange` allein prüft nicht die Gesamtdateigröße |
| Explizite UTF-8-Fatalprüfung | **nicht vorhanden** in HR-Parsern; diese akzeptieren String | neue W3-Dateidekodierung muss fehlerhafte UTF-8-Bytes vor dem Parser ablehnen |
| HR-Dateierkennung | **nicht vorhanden**; `exchangeImportDetection` kennt nur `mocef`/`career-context` | W3-03 muss HR-Erkennung separat ergänzen bzw. planen |

### 3.1 Encoding-/BOM-Verhalten

- `parseHrMocefMarkdown` entfernt ein führendes BOM (`U+FEFF`) und normalisiert CRLF/CR zu LF, bevor die Sektion gesucht wird.
- `parseHrMocefJson` führt keine explizite BOM-Entfernung durch; es verlässt sich auf `parseJsonStrict`-Whitespacebehandlung. W3-03 muss die BOM-Regel für JSON/Markdown konsistent festlegen und mit ungültigem UTF-8 testen; keine Änderung des bestehenden Parsers ohne separate Freigabe.
- Bestehende Datei-Snippets in `MocefExchangeWorkspace`/`CareerContextExchange` nutzen `file.text()` ohne fatale UTF-8-Prüfung. Sie sind Muster für lokalen Read, nicht für W3-Encoding-Sicherheit.

## 4. Größenlimit und Ressourcengrenzen

- **Wiederverwendung empfohlen:** `HR_MOCEF_MAX_BYTES = 1024 * 1024` (1 MiB), identisch zu W1/W2/Parsern und bestehender Career-/MOCEF-Dateiauswahl (dort `file.size > 1024 * 1024`).
- V1 prüft **raw file bytes** (`File.size`) vor dem Lesen; nach der Dekodierung wird die UTF-8-Byte-Länge gegen `HR_MOCEF_MAX_BYTES` geprüft, bevor `parseHrMocef*` läuft. Beide Grenzen sind konservativ; die endgültige Regel (raw vs. decoded, BOM-Inklusion) ist `OD-HR-MOCEF-W3-03`.
- Weitere bestehende Grenzen: 250 Datasets, 500 Relationships, 500 Items pro Dataset-Array, 50.000 Zeichen Text, 100 `includedFields`, 200 Zeichen IDs, `parseJsonStrict` maxDepth 32. W3 darf keine neuen Vertragsgrenzen erfinden; zusätzliche Datei-/Reader-Limits sind in der File-Safety-Spezifikation zu beschließen.
- Kein ZIP-/Dekompressionspfad, kein Netzwerk-/Worker-/Server-Upload, kein automatischer Download.

## 5. Kompatibilität mit W2-Exportdateien

- W2-Exportdateien werden von `serializeHrMocefJson`/`serializeHrMocefMarkdown` mit `format`, `schemaVersion`, `sourceSystem`, Datasets, Relationships und optionalen Kontexten erzeugt.
- W3 muss mit gültigen W2-JSON- und W2-Markdown-Dateien (inkl. Single-/Mehrkategorie/All-9, Relationships, optionalen Kontexten, `HR-COM`-Templates und synthetischen `placeholderValues` als untrusted content) parsen und eine read-only Vorschau erzeugen können.
- W2-Exportdateien mit **Content-Referenzlücken** (z. B. `HR-REP`-Teilpaket) bleiben vertraglich gültig; W3 darf sie nicht stillschweigend als vollständig semantisch geprüft darstellen. Die Behandlung folgt `OD-HR-MOCEF-W3-02`.
- W3 darf Dateien mit unbekannten zusätzlichen Feldern, fremden Formaten, falscher Version, ungültigen Enums oder ungültiger `includedFields`-Übereinstimmung nicht akzeptieren; die bestehenden fail-closed-Validatorregeln bleiben bindend.

## 6. Offene Format-Entscheidungen

- `OD-HR-MOCEF-W3-03`: Dateigrößen-/Encoding-/BOM-/Extension-Policy und Fehlerbehandlung.
- `OD-HR-MOCEF-W3-05`: Sichtbarkeit bei ungültigem Format/Vertrag (keine Vorschauinhalte vs. stark eingeschränkte Metadaten).
- `OD-HR-MOCEF-W3-02`: Semantische Content-Referenzprüfung; Format-/Vertragsvalidierung allein genügt nicht für eine Integritätsbehauptung.
- Alle W3-ACs in `MOCEF_W3_ACCEPTANCE_PROPOSAL.md` bleiben `PROPOSED_NOT_EXECUTED`.

**Status:** `W3_IMPORT_FORMAT_SPEC_COMPLETE` (Dokumentation); `W3_IMPLEMENTATION: NOT_AUTHORIZED`.
