# MOCEF W3 File Safety Policy Decision

> **Owner Review (2026-12-31):** `M-HR-MOCEF-W3-OWNER-REVIEW-01` — `DOCS_ONLY_REVIEW`; Empfehlung für `OD-HR-MOCEF-W3-03`: **`LOCAL_STRICT_LIMITED_IMPORT`**; Status **`PENDING_OWNER`**; **keine Genehmigung**; `W3_IMPLEMENTATION: NOT_AUTHORIZED`. Keine Produkt-/Test-/Browser-/Build-Ausführung.

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W3-OWNER-REVIEW-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `OWNER_REVIEW_OF_W3_READINESS_AND_SEMANTIC_REFERENCE_POLICY` |
| Execution Mode | `DOCS_ONLY_REVIEW` |
| Datum | 2026-12-31 |
| Docs-Branch / Baseline | `docs/m-hr-product-roadmap-01` @ `66d82de0b1bbd6b838461f5e0941969d8e625c16` / Tree `25cc39e88109887c949f6d02af31363b3d8fe4b7` |
| Read-only W2 Source | `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da65955e36356b20ee01fe07950bc672fd` / Tree `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91` |
| Contract | `mays.hr-workspace-exchange` v1 Alpha — `DRAFT_UNPUBLISHED` |
| Reviewer / Independence | `openai/gpt-6-luna` / `NON_INDEPENDENT_REVIEW`; no independent external reviewer |
| Decision | `OD-HR-MOCEF-W3-03` — **`PENDING_OWNER`** |
| Recommendation | **`LOCAL_STRICT_LIMITED_IMPORT`** |
| Security Verification Caveat | Dangerous object keys: **`NOT_VERIFIED`**; must be tested/fail-closed before or with W3 implementation |

## 1. Empfohlene Grundregel

```yaml
FILE_PROCESSING: LOCAL_BROWSER_ONLY
MAX_RAW_BYTES: 1048576
MAX_DECODED_UTF8_BYTES: 1048576
UTF8_DECODING: FATAL_ON_INVALID_ENCODING
EXTENSION:
  authority: NON_AUTHORITATIVE
MIME:
  authority: NON_AUTHORITATIVE
CONTENT:
  authority: REQUIRED_FOR_FORMAT_DETECTION
SERVER_UPLOAD: FORBIDDEN
EXTERNAL_REQUESTS: FORBIDDEN
PERSISTENT_IMPORT_STATE: FORBIDDEN
RAW_HTML_EXECUTION: FORBIDDEN
MARKDOWN_HTML_RENDERING: FORBIDDEN
SENSITIVE_CONTENT_LOGGING: FORBIDDEN
```

**Leitregel:** Bei nicht eindeutig erkennbaren oder nicht sicher verarbeitbaren Dokumenten gilt **fail-closed**. Dateien werden ausschließlich lokal im Browser gelesen; keine Datei wird hochgeladen, an externe Dienste/AI gesendet, persistiert oder als HTML/Markdown gerendert.

## 2. Verbindliche Einzelentscheidungen (Empfehlung)

| # | Frage | Empfohlene Regel | Begründung / technischer Befund | Status |
| --- | --- | --- | --- | --- |
| 1 | UTF-8-BOM | **Zulassen und einmalig normalisieren:** nach fataler UTF-8-Dekodierung ein führendes `U+FEFF` entfernen; weitere/innere BOMs sind kein Encoding-Marker und bleiben Daten bzw. führen zu Formatfehler | `parseHrMocefMarkdown` entfernt bereits ein führendes BOM; `parseHrMocefJson` hat keine explizite BOM-Entfernung und verlässt sich auf JSON-Whitespace. V1 kann konsistent normalisieren, ohne Parser zu ändern | Empfehlung; `OD-HR-MOCEF-W3-03` |
| 2 | Endung/MIME widerspricht Inhalt | **Inhalt ist autoritativ; Abweichung als nicht-blockierende Metadatenwarnung** anzeigen (Alternative: strikte Ablehnung) | Bestehendes `exchangeImportDetection`-Prinzip: Dateiname wird nicht als Vertrauenssignal verwendet. Ein gültiger HR-Inhalt bleibt sicher validierbar; Endung/MIME sind keine Sicherheitsgrenze. Bei inhaltlicher Mehrdeutigkeit gilt Ablehnung | Empfehlung; `OD-HR-MOCEF-W3-03` |
| 3 | Mehrdeutiges Format | **Ablehnen** (`INVALID_FORMAT`, fail-closed) | Keine „best guess“-Auswahl zwischen Formaten; mehrere Maschinenblöcke/unklare Struktur werden nicht akzeptiert | Empfehlung |
| 4 | Nicht unterstützte MOCEF-Version | **Ablehnen** (`INVALID_FORMAT`/Versionsfehler; keine Konvertierung) | `validateHrMocefExchange` verlangt `schemaVersion === 1` (`hr_mocef_version`); keine stille Umdeutung | Empfehlung |
| 5 | Fehlende Vertragskennung | **Ablehnen** (fail-closed) | `format === "mays.hr-workspace-exchange"` und gültige Struktur sind Pflicht; kein Fallback auf Career-/Application-Parser | Empfehlung |
| 6 | Verschachtelte, syntaktisch gültige JSON-Inhalte | **Bestehende Grenzen ausreichend als Baseline:** `parseJsonStrict` maxDepth 32, 1 MiB raw/decoded, 250 Datasets, 500 Relationships, 500 Items/Array, 50k Text; Depth-/Size-Grenzen in W3-Tests verifizieren | Kein neuer Parser; die bestehenden Tiefen-/Größen-/Kardinalitätsgrenzen sind ausreichend für den begrenzten lokalen Scope; keine stillschweigende Vertragsänderung | Empfehlung; Test geplant |
| 7 | Doppelte JSON-Keys und gefährliche Objekt-Keys | **Doppelte Keys: abgelehnt** (bereits durch `parseJsonStrict`). **Gefährliche Keys: `NOT_VERIFIED` / fail-closed erforderlich** | Read-only-Quellprüfung: `parseJsonStrict` nutzt `keys`-Set und `out[key] = value(...)` auf einem normalen Objekt; `checkKeys` prüft `Object.keys(value)`. `__proto__` kann als Prototype-Setter wirken und ggf. nicht als Own-Key erscheinen; `constructor`/`prototype` sind ebenfalls negativ zu testen. Ohne Laufzeittest keine Behauptung „behandelt“; W3-Tests müssen das fail-closed verifizieren; bei bestätigter Lücke ist eine separate, minimal begrenzte Parser-Härtung mit Owner-Freigabe erforderlich | **`NOT_VERIFIED`**; Gate |
| 8 | Sensible Parserdetails in Fehlermeldungen | **Nur stabile Fehlercodes + lokalisierte sichere Meldung + Stufe**; optional allowlisteter Schema-Pfad mit Feldnamen/Indizes. **Verboten:** rohe Exception-/Parser-Messages, Stacktraces, Dateinamen in Logs, Content-Werte, unbekannte Key-Namen, Dataset-IDs aus Inhalt, Dateipfade, URLs/Clipboard/Telemetrie | `HrMocefContractError` trägt `code`/`path`; Parser-Meldungen können strukturelle Key-Namen enthalten (z. B. Duplicate-Key-Meldung), Validator-Pfade können contentnahe IDs enthalten. UI/Logs dürfen keine Rohdaten/Message blind ausgeben | Empfehlung |

## 3. Existing Parser Security Review (read-only)

| Prüfung | Befund | Konsequenz |
| --- | --- | --- |
| Duplikat-Keys | `parseJsonStrict` führt `keys`-Set und wirft `Duplicate JSON key` | Bestehende Ablehnung nutzbar; Rohmessage nicht anzeigen/loggen |
| Tiefe | `maxDepth = 32` in `parseJsonStrict` | Bestehende Baseline; Test mit Depth-Grenze geplant |
| Größe | `parseHrMocefJson`/`parseHrMocefMarkdown` prüfen `TextEncoder().encode(input).length > 1 MiB`; V1 prüft zusätzlich `File.size` | Raw- und decoded-Limit als Empfehlung; final `OD-HR-MOCEF-W3-03` |
| UTF-8 | Bestehende HR-Parser erhalten Strings; keine explizite `TextDecoder(..., { fatal: true })`-Prüfung in HR-Importpfaden | Neue V1-Decode-Grenze geplant; bestehende Career-Pfade nicht ändern |
| Objekt-Keys | Keine explizite Blocklist für `__proto__`/`constructor`/`prototype`; Plain-Object-Assignment in `parseJsonStrict` | **`NOT_VERIFIED`**; negative W3-Security-Tests + ggf. separate Parser-Härtung |
| BOM | Markdown: explizit entfernt; JSON: keine explizite Entfernung | V1-normalisierte BOM-Regel gemäß Entscheidung #1 |
| HTML/Markdown | Parser parsen nur Daten; kein HTML-/Markdown-Renderer in HR-Parser | Preview darf ausschließlich React-Textknoten/`<pre>` verwenden; kein `dangerouslySetInnerHTML` |

## 4. Sicherheits- und Datenschutzgrenzen

- **Lokal:** `File.arrayBuffer()` → `TextDecoder('utf-8', { fatal: true })` → Normalisierung nur nach Entscheidung; keine Server-/Worker-/API-/AI-Anfrage.
- **Größe:** Raw `File.size <= 1,048,576` und dekodierte UTF-8-Bytes `<= 1,048,576`; leere/Whitespace-only Datei ablehnen; danach erst Parser.
- **Keine Persistenz:** kein `localStorage`/`sessionStorage`/IndexedDB/Cookie/URL/Clipboard/Download/Telemetrie; State-Lebensdauer gemäß `MOCEF_W3_STATE_LIFECYCLE_DECISION.md`.
- **Keine Ausführung:** Dateiinhalt ist untrusted data; keine HTML-/Markdown-Interpretation, keine externen Ressourcen aus Inhalten, keine Logs/Stacktraces mit Inhalten.
- **Keine automatische Übernahme:** kein Apply/Download aus Import; keine Mutation von HR-Drafts/Exportauswahl.
- **Keine Aussage:** keine Anonymisierungs-, DSGVO-, Security- oder WCAG-Gesamtfreigabe; `MOCEF-GAP-05` bleibt offen.

## 5. Risiken / Alternativen / offene Entscheidung

- **Alternative zu #2:** strikte Ablehnung bei Endungs-/MIME-Widerspruch. Höherer Formalismus, aber kein Sicherheitsgewinn, da Inhalt ohnehin streng validiert wird; kann korrekt benannte Dateien unnötig blockieren.
- **Alternative zu #1:** BOM immer ablehnen. Einfacher, aber erschwert gängige Windows-UTF-8-Dateien; Parser-Toleranz wäre inkonsistent.
- **Offener Sicherheitsbedarf:** `__proto__`/`constructor`/`prototype`-Verhalten muss vor W3-Implementierungsabschluss getestet und dokumentiert werden. Eine Parseränderung ist **nicht autorisiert** und nur als separate, minimale Härtung nach Owner-Freigabe zulässig.
- **Offener Entscheidungsbedarf:** Der Owner muss `OD-HR-MOCEF-W3-03` mit allen acht Einzelpunkten (insbesondere BOM, Endungs-Widerspruch, gefährliche Keys) ausdrücklich bestätigen oder anpassen.

**Status:** `REVIEW_COMPLETE_RECOMMENDATION_ONLY`; `OD-HR-MOCEF-W3-03: PENDING_OWNER`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `MOCEF-GAP-05: OPEN`.
