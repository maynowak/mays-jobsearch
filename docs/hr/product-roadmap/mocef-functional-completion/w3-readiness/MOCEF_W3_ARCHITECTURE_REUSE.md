# MOCEF W3 Architecture & Reuse Analysis

> **W3 Readiness Authorization (2026-12-31):** `M-HR-MOCEF-W3-READINESS-01` — `DOCS_ONLY_DISCOVERY_AND_PLANNING`; `W3_READINESS: AUTHORIZED`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `W3_AC: PROPOSED_NOT_EXECUTED`; keine Produkt-/Test-/Browser-/Build-Ausführung. Historische W1-/W2-Entscheidungen bleiben erhalten.

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W3-READINESS-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `W3_IMPORT_READINESS` |
| Execution Mode | `DOCS_ONLY_DISCOVERY_AND_PLANNING` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `25e80cf6d02a3fbf9bfb85eafa6f78f5a4f0815f` · Tree `709eb6c7960d33c160fc59b1aaa9647d08401e2f` |
| Read-only Product Source | W2 `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da65955e36356b20ee01fe07950bc672fd` / Tree `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91`; Parent `ad16e8c9…`; W1 `40e77d77…` |
| Product Target | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| Contract | `mays.hr-workspace-exchange` v1 Alpha — `DRAFT_UNPUBLISHED` |
| Governance | `W3_READINESS: AUTHORIZED`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `W4/W5: NOT_AUTHORIZED`; `W6: FUTURE_DISCOVERY_ONLY`; `MOCEF-GAP-05: OPEN`; `WAVE_B: UNCHANGED`; `R05: WAITING_FOR_OWNER`; 12 Produktentscheidungen 4 APPROVED / 8 PENDING_OWNER |
| Grenzen | Nur Read-only-Quellinventar und Planung; keine Produkt-, Test-, Browser- oder Build-Ausführung; kein Push/PR/Merge/Release/Deployment |

## 1. Ergebnis der Bestandsaufnahme

Die HR-MOCEF-Bibliothek ist als **In-Memory-Vertrag, Parser, Validator, Serializer und Export-UI** vorhanden. Für W3 fehlen insbesondere:

- eine **HR-Datei-/Import-Erkennung** (die bestehende `exchangeImportDetection` kennt nur `mocef` und `career-context`, nicht HR);
- eine **HR-Dateiauswahl-/Importvorschau-UI** im `HrDataWorkspace`;
- eine **HR-spezifische Fehlercode-/i18n-Abbildung** für `hr_mocef_*` in der Import-UI;
- ein **vollständiger semantischer Referenzanalysator** über alle Content-Referenzen (nur `collectHrMocefReferenceWarnings` für `HR-REP.metrics[].sourceDatasetIds` vorhanden);
- eine **explizite UTF-8-Fatal-Dekodierung** in den vorhandenen Datei-Snippets (`File.text()` wird dort verwendet; keine `TextDecoder(..., { fatal: true })`-Prüfung);
- ein **Import-State-/Preview-Lebenszyklus**; W2 exportiert, importiert oder wendet keine HR-Daten an.

Die vorhandenen Career-/Application-MOCEF-Importpfade (`parseMocefMarkdown`, `ExchangeImportDialog`, `MocefExchangeWorkspace`, `CareerContextExchange`) sind **keine HR-Importpfade** und dürfen nicht stillschweigend für HR umgedeutet oder um Apply-Funktionalität erweitert werden. W3 muss den HR-Vertrag separat halten und bestehende Career-/Application-Pfade unverändert lassen.

## 2. API- und Reuse-Matrix

Status: `EXISTS` = im Quellcode vorhanden und direkt/als Baustein verwendbar; `PARTIAL` = vorhanden, aber nicht ausreichend für W3; `MISSING` = nicht vorhanden; `NOT_VERIFIED` = Verhalten nicht durch vorliegende Quellen/Tests belegt.

| component | existingFunction | sourceFile | input | output | validation | errorBehavior | limitations | reuseRecommendation |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HR JSON parser | `parseHrMocefJson` — **EXISTS** | `src/lib/mocef/hr/validator.ts` | JSON-String | `HrMocefExchangeV1` | UTF-8-String-Byte-Limit (`HR_MOCEF_MAX_BYTES`), `parseJsonStrict` (Duplikat-Keys, maxDepth 32, Trailing-Data), `validateHrMocefExchange` | wirft `HrMocefContractError` mit Code/Path; JSON-/Parserfehler werden als `hr_mocef_json_invalid` gekapselt | erwartet bereits dekodierten String; keine Datei-/Encoding-/Extension-Prüfung; kein separates Importmodell | **W3-01: direkt wiederverwenden**; davor V1-Datei-/UTF-8-Decode und V2-Format-Routing planen |
| HR Markdown parser | `parseHrMocefMarkdown` — **EXISTS** | `src/lib/mocef/hr/validator.ts` | Markdown-String | `HrMocefExchangeV1` | Byte-Limit, BOM-/CRLF-Normalisierung, genau eine `## Maschinendaten`-Sektion, genau ein `json`-Codefence, danach `parseHrMocefJson` | `hr_mocef_too_large`, `hr_mocef_machine_section`, `hr_mocef_machine_block`, JSON-/Validatorfehler | kein HTML-/Markdown-Rendering; keine Dateinamen-/Encoding-Prüfung; keine HR-spezifische Dateierkennung | **W3-01: direkt wiederverwenden**; Markdown-Inhalt bleibt untrusted data |
| HR contract validator | `validateHrMocefExchange` — **EXISTS** | `src/lib/mocef/hr/validator.ts` | `unknown` (typischerweise geparstes JSON-Objekt) | `HrMocefExchangeV1` | Envelope, Format/Schema/Source, Keys, Typen, Enums, Limits, Origin-/Relationship-/Content-Regeln, optionale Kontexte | wirft `HrMocefContractError` mit stabilem `code`/`path`; fail-closed bei unbekannten Feldern | prüft keine vollständige Content-Semantik (insbesondere diverse Content-IDs/Querverweise); keine Dateibyte-/Depth-Prüfung allein | **W3-04: unverändert als V3 einsetzen**; nicht stillschweigend erweitern; V4 separat |
| HR serializer | `serializeHrMocefJson`, `serializeHrMocefMarkdown` — **EXISTS** | `src/lib/mocef/hr/serializer.ts` | `HrMocefExchangeV1` | deterministischer JSON-/Markdown-String | ruft `validateHrMocefExchange`; `HR_MOCEF_MAX_BYTES` auf serialisierten Bytes | `hr_mocef_too_large`/Validatorfehler | nicht für Import nötig; kein Parser | **W3-Kompatibilitätstests/Beispielbuilder** verwenden; nicht ändern |
| HR format constants/limits | `HR_MOCEF_FORMAT`, `HR_MOCEF_SCHEMA_VERSION`, `HR_MOCEF_MAX_*`, `HR_MOCEF_CATEGORIES` — **EXISTS** | `src/lib/mocef/hr/types.ts` | – | Konstanten/Typen | Compile-/Laufzeitgrenzen | – | keine Datei-/Detektionsfunktion | **W3-03/04: direkt wiederverwenden** |
| HR contract error | `HrMocefContractError` — **EXISTS** | `src/lib/mocef/hr/types.ts` | code/message/path | Error-Instanz | – | strukturierter `code`/`path` | `message` kann technische Parserhinweise (z. B. Key-Namen) enthalten; UI darf keine Rohwerte/Message blind ausgeben | **W3-07: Code/Path sicher auf DE/EN-Meldungen abbilden** |
| W1 export builder/selection | `resolveHrMocefSelection`, `buildHrMocefExchange` — **EXISTS, geschützt** | `src/lib/mocef/hr/exportSelection.ts`, `src/lib/mocef/hr/exportBuilder.ts` | Read-Model + Selection + Metadata | `HrMocefExchangeV1` | Selection-/Contract-Validierung | `HrMocefContractError` | Exportfunktion, kein Import; W1-Owner-Abnahme mit Residuals; nicht ändern | **Nicht für W3-Import verwenden/ändern**; nur Fixture-/Roundtrip-Nachweis |
| Reference warning helper | `collectHrMocefReferenceWarnings` — **PARTIAL** | `src/lib/mocef/hr/exportReferenceWarnings.ts` | `HrMocefExchangeV1` | Warnungen `{datasetId, category, field, missingDatasetIds}` | prüft nur `HR-REP.metrics[].sourceDatasetIds` auf fehlende Datasets | keine Exception; read-only | deckt nicht `HR-INT`, `HR-REQ`, `HR-APP`, `HR-DEAD` oder ID-Eindeutigkeit ab; keine vollständige semantische Integrität | **W3-05: als erste OPTION_A-Basisfunktion nutzen**, Rest separat gemäß OD-HR-MOCEF-W3-02 |
| Strict JSON helper | `parseJsonStrict` — **EXISTS** | `src/lib/mocef/json.ts` | JSON-String, optional `maxDepth=32` | `unknown` | Duplikat-Keys, Depth-Limit, Trailing-Data, finite numbers | wirft `MocefError("mocef_json_invalid", …)`; von `parseHrMocefJson` gekapselt | keine Schemaprüfung/Dateigröße; Key-Sonderfälle (`__proto__`/`constructor`) sollten in W3-Sicherheitsprüfung betrachtet werden | **W3-01: über HR-Parser wiederverwenden; nicht ändern** |
| Career/Application parser | `parseMocefMarkdown`, `extractMachinePayload`, `validateApplicationDocument`, `validateCareerDocument` — **EXISTS, separater Vertrag** | `src/lib/mocef/parser.ts` | Markdown-String | Application-/Career-Dokument | eigener Vertrag/1-MiB-Limit | `MocefError` | erkennt HR-Format nicht; darf nicht für HR umgebogen werden | **Nicht für HR verwenden**; Career-/Application-Importpfade unverändert lassen |
| Career import detection | `detectExchangeImport` — **PARTIAL** | `src/lib/import/exchangeImportDetection.ts` | Markdown-String, `currentTarget` | `DetectedExchangeImport` (`mocef`/`career-context`) | `parseMocefMarkdown` + `parseCareerContextMarkdown`; Dateiname wird bewusst nicht verwendet | `invalid` mit bestehendem `errorKey` | Targets nur zwei; HR und JSON nicht unterstützt; `MOCEF_ERROR_KEYS` nur `mocef_*`; keine HR-Semantik | **W3-03: nur als Muster/optional als Erweiterungspunkt prüfen**; keine unbeabsichtigte Änderung an Career-Erkennung; HR-Adapter separat planen |
| File selection/read pattern | `readFile`/`onFile` in `MocefExchangeWorkspace`/`CareerContextExchange` — **PARTIAL** | `src/components/MocefExchangeWorkspace.tsx`, `src/components/CareerContextExchange.tsx` | `File` | Dateiinhalt + Pending-Dialog/Detection | `file.size > 1024*1024`, `await file.text()`, leerer Inhalt, Fehlerbehandlung, Read-Epoch | lokale Meldungen; kein Upload | nur `.md`/Markdown-Input; `file.text()` prüft UTF-8 nicht fatal; enthält Apply-/Importfolgepfade, die für W3 verboten sind; kein HR-Handler | **W3-02/08: lokales File-/Epoch-/Größenmuster übernehmen; Apply-Verhalten nicht übernehmen** |
| Shared import dialog | `ExchangeImportDialog` — **PARTIAL** | `src/components/ExchangeImportDialog.tsx` | `ExchangeImportFilePayload` + `DetectedExchangeImport` + Target | modaler Datei-/Format-/Kind-Dialog | Fokusfalle, Escape, Datei-Metadaten; roher Inhalt in `<pre>` | Rolle `dialog`, Fehler-/Hinweistexte | für Application/Career, nicht HR; zeigt optional rohes Markdown; Action öffnet Zielbereich; kein HR-Fehlermapping | **W3-06/07: Modal-/Fokusmuster prüfen; keine blinde Wiederverwendung mit Apply-Aktion oder Rohdatenanzeige** |
| Export UI/Data Workspace | `HrDataWorkspace` — **PARTIAL** | `src/components/HrDataWorkspace.tsx` | `datasets`, `relationships`, `onNavigate`, `selectionResetRequest`, `active` | Kategorien-/Dataset-/Feldauswahl, Exportvorschau, JSON-/Markdown-Download, Privacy-P1 | W1-Builder + Validator/Serializer; Privacy-P1; Statusmeldungen | validiert; Fehler-/Status-/Privacy-Dialoge | kein File-Input, kein Import-State, keine Importvorschau, keine Import-Fehlertexte | **W3-02/06/07/08: als Wirtskomponente erweitern**; Exportpfad und Privacy-P1 unverändert erhalten; keine zweite Datenaustauschoberfläche |
| HR shell/state | `HrWorkspaceShell` — **EXISTS** | `src/components/HrWorkspaceShell.tsx` | HR-Shell-Props | Snapshots/Read-Model/Reset/`active`-Signal an Data Workspace | Read-Model aus Snapshots; Reset-Invalidierung; `active={active && activeSection === 'dataExchange'}` | keine Import-/Apply-Fehlerbehandlung | Import-Preview-State existiert nicht; HR-Drafts dürfen von W3 nicht verändert werden | **W3-08: bestehende In-Memory-/Reset-/Active-Grenzen nutzen; keine neuen Persistenz- oder Apply-Pfade** |
| Workspace identity boundary | `DashboardV2` `workspaceIdentityKey`-Remount — **EXISTS** | `src/components/DashboardV2.tsx`, `src/components/DashboardV2AuthenticatedPreview.tsx` | Identität/Demo-Key | Shell-Remount bei Identitätswechsel | React-Key-Remount | kein Fehlerpfad | kein Import-State; kein Identitätswechsel in W3-Implementierung autorisiert | **W3-08: als Grenze einplanen; keine Identitäts-/Auth-Änderung** |
| Read-model builder | `buildHrWorkspaceReadModel` — **EXISTS** | `src/lib/hrWorkspaceData.ts` | HR-Snapshots | `HrWorkspaceReadModel` (`datasets`, `relationships`) | reine Ableitung; keine Importinhalte | wirft keine Vertragsfehler | kein Invers-Apply; importierte Dateien dürfen nicht in dieses Modell geschrieben werden | **W3-06: Read-only-Quelle und Datenmodellgrenze respektieren; nicht für Import mutieren** |
| Size formatting helper | `formatFileSize`, `fileSizeLocale` — **EXISTS** | `src/lib/fileSize.ts` | Bytes, Locale | lokalisierter Größenstring | reine Formatierung | – | nur Anzeige | **W3-07: für Dateimetadaten wiederverwenden** |
| Accessible dialog helper | `useAccessibleDialog` — **EXISTS** | `src/lib/useAccessibleDialog.ts` | Ref, open, onClose | Fokusfalle/Escape/Rückgabe/Inert | bestehendes Muster | – | kein automatisches File-Handling | **W3-10/11: falls ein W3-Dialog nötig ist, Muster wiederverwenden; keine neue Dialogarchitektur** |
| HR file selection | – — **MISSING** | – | – | – | – | – | kein `<input type="file">`/kein HR-Import im `HrDataWorkspace` | **W3-02 neu planen** |
| HR format/content detection | – — **MISSING** | – | – | – | – | – | `exchangeImportDetection` kennt HR nicht; `parseHrMocefJson`/`Markdown` müssen inhaltsbasiert geroutet werden | **W3-03 neu planen (ohne Dateinamen-Heuristik)** |
| HR import error mapping/i18n | – — **MISSING** | `src/i18n.tsx` hat `workspace.hr.dataWorkspace.*` Exporttexte und Career-/MOCEF-Importtexte, aber keine HR-Importabbildung | – | – | – | `hr_mocef_*` muss auf DE/EN abgebildet werden | **W3-07 planen** |
| Full semantic reference analyzer | – — **MISSING** (nur partieller HR-REP-Helper) | – | – | – | – | – | `MOCEF-GAP-05` offen; keine vollständige semantische Integritätsbehauptung | **W3-05 vor Implementierung über OD-HR-MOCEF-W3-02 entscheiden** |
| Explicit UTF-8 fatal decoder | – — **MISSING / NOT_VERIFIED** | bestehende File-Snippets nutzen `file.text()` | – | – | – | – | ersetzt ungültige Bytes typischerweise ohne fatalen Abbruch; W3 muss Kodierungsfehler zuverlässig erkennen | **W3-02/03: eigene Decode-Grenze vor `parseHrMocef*` planen; keine Änderung bestehender Career-Pfade** |
| HR import UI/preview | – — **MISSING** | `HrDataWorkspace` hat nur Exportvorschau | – | – | – | – | Dateiinfo, Status, Inhalt und Ergebnis fehlen | **W3-06/07/08 planen, ohne Apply-Button** |

## 3. Wiederverwendungsentscheidung

1. **Unverändert wiederverwenden:** `parseHrMocefJson`, `parseHrMocefMarkdown`, `validateHrMocefExchange`, `HrMocefContractError`, Typen/Limits, `formatFileSize`, `fileSizeLocale`, `useAccessibleDialog`-Muster, bestehende Design-Tokens/CSS-Klassen, `HrDataWorkspace`/`HrWorkspaceShell`-In-Memory-Grenzen.
2. **Als Muster übernehmen, nicht als fertige HR-Funktion:** lokale Dateiauswahl/Größen-/Epoch-Muster aus `MocefExchangeWorkspace`/`CareerContextExchange`; modale Fokus-/Statusmuster aus `ExchangeImportDialog`; `collectHrMocefReferenceWarnings` nur als Startpunkt für bekannte `HR-REP`-Warnung.
3. **Nicht wiederverwenden:** Career-/Application-Apply-Pfade, Career-Import-Detection ohne HR-Erweiterung, `parseMocefMarkdown` als HR-Parser, W1-Export-Builder als Importparser, externe AI-/Netzwerk-/Storage-Pfade.
4. **Nicht autorisiert:** Änderungen an Vertrag, Validator, Parser, Serializer, W1-Builder, bestehenden HR-Modulen, Career-Importpfaden, Persistenz, Backend, RIS, externer AI oder W4-Apply.

## 4. Offene Gaps / Entscheidungen

- `MOCEF-GAP-05`: vollständige Content-Referenz-/ID-Semantik offen; siehe `MOCEF_W3_SEMANTIC_REFERENCE_MATRIX.md` und `OD-HR-MOCEF-W3-02`.
- Fehlende HR-Datei-/Encoding-/Format-Detektion und fehlende Import-UI sind W3-Implementierungsumfang, nicht Bestandteil dieser Readiness.
- Keine vorhandene HR-Importteststrecke; W3-Tests sind ausschließlich geplant (`PROPOSED_NOT_EXECUTED`).

**Status:** `W3_REUSE_ANALYSIS_COMPLETE` (Dokumentation); `W3_IMPLEMENTATION: NOT_AUTHORIZED`.
