# MOCEF W3 Invalid Document Policy

> **Owner Review (2026-12-31):** `M-HR-MOCEF-W3-OWNER-REVIEW-01` — `DOCS_ONLY_REVIEW`; Empfehlung für `OD-HR-MOCEF-W3-05`: **`FAIL_CLOSED_WITH_SAFE_ERROR_PREVIEW`**; Status **`PENDING_OWNER`**; **keine Genehmigung**; `W3_IMPLEMENTATION: NOT_AUTHORIZED`. Keine Produkt-/Test-/Browser-/Build-Ausführung.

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
| Decision | `OD-HR-MOCEF-W3-05` — **`PENDING_OWNER`** |
| Recommendation | **`FAIL_CLOSED_WITH_SAFE_ERROR_PREVIEW`** |

## 1. Verbindliche Fall-Policy (Empfehlung)

| Fall | Bedingung | Ergebnis / sichtbarer Status | Vorschau | Fehler-/Metadatenanzeige | Apply/Persistenz |
| --- | --- | --- | --- | --- | --- |
| A | Datei nicht lesbar (Abbruch/Read-Fehler/Encoding/leer/zu groß) | `INVALID_FILE` | **Keine** strukturierte Importvorschau | Lokalisierte sichere Fehlermeldung; optionale Dateimetadaten (Name/Größe) nur als Text, keine Rohbytes | Verboten |
| B | Syntax/Format ungültig, mehrdeutig, unterstützte Kennung/Version fehlt oder nicht unterstützt | `INVALID_FORMAT` | **Keine** gültige MOCEF-Vorschau behaupten | Verständliche Meldung; optional sichere Dateimetadaten | Verboten |
| C | Vertrag ungültig (`validateHrMocefExchange` schlägt fehl) | `INVALID_CONTRACT` | **Keine** Dokumentinhaltsvorschau; optional nur sichere Dateimetadaten | Verständliche Meldung mit stabilem Code/Stufe; optional allowlisteter Schema-Pfad; keine Content-Werte | Verboten |
| D | Vertrag gültig, Referenzen unvollständig/auffällig | `VALID_CONTRACT_WITH_SEMANTIC_WARNINGS` | **Schreibgeschützte Vorschau zulässig** | Fehlende/ungeprüfte Referenzen ausdrücklich kennzeichnen; keine uneingeschränkte Integritätsbestätigung | Verboten |
| E | Referenzintegrität nicht vollständig prüfbar | `NOT_FULLY_VERIFIED` | Read-only-Vorschau mit klarer Kennzeichnung zulässig; **keine vollständige semantische Freigabe** | Nicht geprüfte Referenzklassen explizit nennen | Verboten |

**Zusätzlich:** Ein vertraglich gültiges Dokument mit ausschließlich unterstützten und erfolgreich geprüften Referenzen kann `VALID` auf der begrenzten W3-Prüfachse sein; auch dann kein Apply und keine Aussage über nicht implementierte Semantik.

## 2. Präzedenz und Mapping V1–V4

| Stufe / Ergebnis | Folge |
| --- | --- |
| V1 File Validation fehlgeschlagen | `INVALID_FILE`; V2–V4 nicht ausführen; keine Dokumentvorschau |
| V2 Format Validation fehlgeschlagen | `INVALID_FORMAT`; V3–V4 nicht ausführen; keine MOCEF-Vorschau |
| V3 Contract Validation fehlgeschlagen | `INVALID_CONTRACT`; V4 nicht als „gültig“ ausführen; keine Dokumentvorschau |
| V3 erfolgreich, V4 bekannte nicht-bindende Lücke | `VALID_CONTRACT_WITH_SEMANTIC_WARNINGS` (Details `WARNING`) |
| V3 erfolgreich, V4 nicht ausreichend prüfbar | `NOT_FULLY_VERIFIED` (Details `NOT_FULLY_VERIFIED`) |
| V3 erfolgreich, V4 nur geprüfte Klassen ohne Befund | `VALID` (begrenzter Umfang; keine Vollintegritätsaussage) |
| V4 bindende Policy-Verletzung (nur falls künftig ausdrücklich beschlossen) | `INVALID`; keine Apply-Freigabe; Status sichtbar von `NOT_FULLY_VERIFIED`/`WARNING` getrennt |

**Gesamtpriorität:** `INVALID`/`INVALID_CONTRACT`/`INVALID_FORMAT`/`INVALID_FILE` > `NOT_FULLY_VERIFIED` > `WARNING` > `VALID`. Die semantische Policy (`OD-HR-MOCEF-W3-02`, Option C) bestimmt, welche Referenzen als geprüft, gewarnt oder ungeprüft gelten; V3 bleibt unverändert `validateHrMocefExchange`.

## 3. Sicherheitsanforderungen an Fehler und Vorschau

- **Keine vertraulichen HR-Inhalte ungefragt ausgeben:** Fehlermeldungen enthalten keine Content-Werte, keine Freitexte, keine Platzhalterwerte, keine rohen Parser-/Exception-Messages, keine Stacktraces, keine Dateipfade.
- **Keine HTML-Ausführung:** Dateiname, Fehlercode und Inhalte werden ausschließlich als Textknoten/`<pre>` dargestellt; kein `dangerouslySetInnerHTML`, kein HTML-/Markdown-Rendering, keine externen Links/Bilder/Skripte aus Dateiinhalten.
- **Keine Konsole/Telemetrie:** Kein `console.log`/`console.error` mit Dateiinhalt, Parser-Message oder sensitiven Werten; keine Crash-/Telemetrie-Anbindung, keine URLs/Clipboard-Downloads.
- **Keine externe Übertragung:** Keine `fetch`/XHR/WebSocket/Beacon-/AI-/Backend-Aufrufe; keine Speicherung; keine Datei-Upload-Komponente.
- **Sichere Meldungen:** stabile Fehlercodes (z. B. `hr_mocef_*`-Mapping), lokalisierte DE/EN-Texte, Stufe/Status; optional allowlisteter Schema-Pfad (Feldnamen + Indizes). Unbekannte Key-Namen, Dataset-IDs oder sonstige contentnahe Pfadsegmente werden nicht roh angezeigt.
- **Kein irreführendes „Erfolg“:** Bei `INVALID_*` keine Erfolgszusammenfassung, kein grüner „Import bereit“-Zustand, kein Download/Apply; bei `WARNING`/`NOT_FULLY_VERIFIED` klare Kennzeichnung der Grenzen.
- **Kein stale state:** Eine ungültige Datei darf keine vorherige gültige Preview weiter als aktuell anzeigen; Lifecycle gemäß `MOCEF_W3_STATE_LIFECYCLE_DECISION.md`.

## 4. Geplante Testfälle (nur vorgeschlagen, nicht ausgeführt)

- Fall A: nicht lesbare Datei, Read-Fehler, leere Datei, >1 MiB, ungültige UTF-8-Bytes/BOM; erwartet `INVALID_FILE`, keine Vorschau, keine HR-/Export-Mutation.
- Fall B: ungültige JSON-Syntax, doppelte JSON-Keys, Trailing-Data, Depth >32, fehlende/mehrfache Markdown-Sektion/-Fence, falsche Version, fehlende/fremde Vertragskennung, mehrdeutiges Format; erwartet `INVALID_FORMAT`.
- Fall C: Vertragsverletzungen (Pflichtfeld/Typ/Enum/Limit/`includedFields`/Relationship/Context/Origin-Referenz/Prozess-/Deadline-Referenz); erwartet `INVALID_CONTRACT`, sichere Meldung.
- Fall D/E: W2-Teilpaket mit fehlender `HR-REP`-Referenz → `VALID_CONTRACT_WITH_SEMANTIC_WARNINGS`; Dokument mit ungeprüften `HR-REQ`/`HR-INT`/`HR-APP`-Klassen → `NOT_FULLY_VERIFIED`; alle 9 Kategorien → Status gemäß Policy, keine Vollintegritätsbehauptung.
- Sicherheitsnegative: `<img onerror=…>`/`<script>`/`javascript:` in Titeln/Dateiname; manipulierte Markdown-Fences; gefährliche Objekt-Keys (`__proto__`/`constructor`/`prototype`) → `NOT_VERIFIED`-Gate und fail-closed-Test; keine Konsoleninhalte/Requests/Storage.
- State: Schließen/neue Datei/Abbruch/Modul-/Workspace-/Identitätswechsel/Demo-Reset → gemäß Lifecycle.

Alle Nachweise bleiben `PROPOSED_NOT_EXECUTED`; `W3-AC-05`/`06`/`07`/`08`/`11`/`12`/`15`/`16`/`17`/`18`/`22` werden erst nach tatsächlicher Ausführung bewertet.

## 5. Empfehlung / offene Entscheidung

**Empfehlung:** `FAIL_CLOSED_WITH_SAFE_ERROR_PREVIEW` in Kombination mit `OD-HR-MOCEF-W3-02` Option C (Read-only-Preview; V1/V2/V3-Fehler ohne Dokumentvorschau; V4-Warnungen/`NOT_FULLY_VERIFIED` sichtbar; kein Apply). `OD-HR-MOCEF-W3-05` bleibt **`PENDING_OWNER`**; der Owner muss die Fall-Policy, die Präzedenz und die erlaubten Fehlerinformationen ausdrücklich bestätigen.

**Status:** `REVIEW_COMPLETE_RECOMMENDATION_ONLY`; `OD-HR-MOCEF-W3-05: PENDING_OWNER`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `MOCEF-GAP-05: OPEN`.
