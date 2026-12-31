# MOCEF W3 Import Preview UX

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

## 1. Einordnung in die bestehende Oberfläche

W3 erweitert ausschließlich den vorhandenen **`HrDataWorkspace`** (`src/components/HrDataWorkspace.tsx`) innerhalb des bestehenden HR-Datenaustauschmoduls. Keine zweite Datenaustauschoberfläche, keine neue Route, keine neue Shell, keine zweite Auswahlkomponente. Die bestehende W2-Exportvorschau und der Privacy-P1-Download bleiben unverändert funktionsfähig; der Importbereich wird separat (unterhalb/neben der bestehenden Bereiche; genaue Reihenfolge in W3-06 festzulegen) ergänzt.

**Verbindliche W3-Grenze — kein Apply:** In W3 gibt es keinen Button für „Import übernehmen“, „Daten anwenden“, „HR-Daten ersetzen“ oder „Datasets zusammenführen“. Auch keine versteckte Apply-Funktion, kein `onApply`-Callback und keine automatische Übernahme in `HrWorkspaceShell`-Snapshots. Eine spätere W4-Funktion darf in W3 höchstens als statischer, klar gekennzeichneter Hinweis ohne Aktionsmöglichkeit dokumentiert werden; empfohlen wird, in W3 **gar keinen** W4-Button zu rendern.

## 2. Fünf Bereiche der Importvorschau

### Bereich 1 — Datei auswählen

- Sichtbarer Bereich mit Titel/Beschreibung (DE/EN), lokalem Hinweis („Datei bleibt in diesem Browser-Tab; kein Upload, keine Speicherung“), Formatangabe `HR-MOCEF JSON (.json)` und `HR-MOCEF Markdown (.md)`, Größenlimit `1 MiB` und lokalem Datei-Input (native `<input type="file">` mit sichtbarem Label/Button; Muster: bestehende File-Inputs, ohne automatischen Upload).
- Zustände: keine Datei; Datei wird gelesen; Datei ausgewählt/analysiert; Fehler. Während des Lesens Status `role="status"`; erneute Auswahl bricht alte Lesung via Epoch ab.
- Abbruch/leere Auswahl lässt bestehende HR-Drafts und Exportauswahl unverändert. Dateiname wird nur als Text angezeigt, nie als HTML.
- Kein Drag-and-drop-Zwang in W3 (optional später); wenn vorhanden, gleiche Validierung und keine automatische Verarbeitung.

### Bereich 2 — Dateiinformationen

Nach erfolgreicher V1/V2/V3-Analyse (und ggf. auch bei nur teilweise gültigen Dateien gemäß W3-05) werden **Metadaten** angezeigt:

- Dateiformat (erkannt: HR-MOCEF JSON oder HR-MOCEF Markdown; unsicher/unbekannt bei Fehler).
- Vertragskennung `mays.hr-workspace-exchange` (nur wenn im Dokument erkannt/validiert; sonst „nicht erkannt“).
- Vertragsversion `schemaVersion` (erwartet `1`; nur bei gültiger Version anzeigen/als Abweichung markieren).
- Anzahl Kategorien (`supportedCategories`/tatsächlich vorhandene Kategorien), Datasets, Felder (Summe `includedFields`).
- Dateiname und Dateigröße (formatFileSize/fileSizeLocale) als reine Metadaten; keine Pfade, keine Rohdaten in der Konsole.
- Bei ungültigem Format/Vertrag: keine irreführende Erfolgszusammenfassung; gemäß `OD-HR-MOCEF-W3-05` nur sichere Metadaten/Fehlerstatus.

### Bereich 3 — Validierung (getrennte Statusachsen)

Drei getrennte Statuszeilen mit Text (nicht nur Farbe) und semantischem Status:

| Achse | Mögliche Zustände | Bedeutung |
| --- | --- | --- |
| Dateiformat (V1/V2) | `VALID` / `INVALID` | Datei gelesen, UTF-8/Format erkannt oder abgelehnt |
| Vertragsvalidierung (V3) | `VALID` / `INVALID` | `validateHrMocefExchange` erfolgreich/fehlgeschlagen |
| Semantische Referenzen (V4) | `VALID` / `WARNING` / `INVALID` / `NOT_FULLY_VERIFIED` | gemäß genehmigter W3-Semantik-Policy; keine Vollständigkeitsbehauptung |

- Statuswerte in `data-*`-Attributen für Tests, aber immer auch als sichtbarer Text und für Screenreader zugänglich.
- `NOT_FULLY_VERIFIED` ist ein eigener, klar benannter Zustand; er darf optisch nicht wie `VALID` erscheinen.
- Fehler werden mit `role="alert"`/Status angekündigt; verständliche DE/EN-Texte ohne Dateiinhalt/Werte/Stacktraces.
- Erfolgreicher V3-Lauf allein darf nicht als „vollständig semantisch gültig“ beschrieben werden.

### Bereich 4 — Inhalt (read-only)

- Kategorien als Überschriften/Gruppen (nur Kategorien aus dem Dokument; keine erfundenen Kategorien/Datasets/Felder).
- Je Dataset: `title`, `datasetId`, `category`, `origin.kind`, `sensitivity`, `includedFields`, optionale `missingData` und vorhandene Content-Werte.
- Inhalte werden als **Klartext/Code** dargestellt (`<pre>`/Textknoten), niemals als HTML oder gerendertes Markdown; keine externen Links/Bilder/Skripte aus Dateiinhalten, keine `dangerouslySetInnerHTML`-Nutzung, keine AI-Zusammenfassung.
- Strukturell lesbare JSON-Werte dürfen sicher serialisiert/pretty-printed werden; sensible Werte (z. B. `HR-COM`-Platzhalterwerte, Freitexte) sind untrusted Inhalt und werden nicht geloggt/hochgeladen. Keine automatische Redaktionsbehauptung.
- Referenzwarnungen/-hinweise werden bei den betroffenen Datasets/Feldern oder in einem eigenen Warnbereich angezeigt: Kategorie, Dataset, Referenzfeld, fehlende/unklare Referenz; keine erfundenen Target-IDs; bei `NOT_FULLY_VERIFIED` klar als ungeprüft markieren.
- Lange Inhalte/IDs müssen umbrechen; keine horizontale Überlaufbreite; bei Bedarf aufklappbare Bereiche (native `<details>`/semantische Buttons), ohne Inhalte zu verstecken oder unzugänglich zu machen.
- Keine „Vorher/Nachher“-Apply-Vorschau, keine HR-Draft-Diff-Anwendung, keine Schreibaktion.

### Bereich 5 — Ergebnis

- Verständliche Zusammenfassung: Dateiformat, Vertragskennung/-version, Anzahl Kategorien/Datasets/Felder, Status jeder Validierungsachse, Anzahl/Wesen der Warnungen (ohne sensible Werte), klarer Hinweis „Nur lokale Importvorschau — keine Daten wurden übernommen“.
- Bei `INVALID`: kein Erfolgs-Spinner/kein „Import bereit“; stattdessen konkreter nächster Schritt (Datei prüfen/neu exportieren/andere Datei wählen) ohne automatische Aktion.
- Bei `WARNING`/`NOT_FULLY_VERIFIED`: deutlicher Hinweis auf nicht vollständig geprüfte Semantik und `MOCEF-GAP-05`-Grenze; keine automatische Ergänzung fehlender Datasets.
- Kein Download, kein Clipboard, kein Auto-Save, kein Netzwerk.

## 3. Zustands- und Interaktionsregeln (Vorschlag)

| Aktion/Zustand | Erwartetes Verhalten |
| --- | --- |
| Neue Datei auswählen | Vorherige Preview-/Datei-/Fehlerdaten werden invalidiert; laufende alte Reads werden verworfen; neue Datei wird frisch gelesen |
| Abbruch Dateiauswahl | Keine Änderung an bestehender HR-Quelle/Exportauswahl; bestehende Vorschau bleibt gemäß Lifecycle-Regel unverändert oder wird nicht neu aufgebaut |
| Ungültige Datei | Fehlerstatus; keine irreführende Vorschau; keine HR-Datenänderung; vorherige Datei nicht als neue Datei ausgeben |
| Gültige Datei mit Warnung | Read-only Preview mit `WARNING`/`NOT_FULLY_VERIFIED`; kein Apply-Button |
| Wechsel Import/Export | Exportauswahl und HR-Drafts bleiben unberührt; Import ist separater State; keine Vermischung |
| HR-Modulwechsel | Modul verlassen beendet/verbirgt Import-Preview gemäß W3-04; keine automatische Wiederherstellung |
| Career↔HR-Wechsel | Kein Mitschleppen sensibler Importinhalte über Workspace-Grenzen; `active`-Signal/Shell-Grenze nutzen |
| Identitätswechsel | Shell-Remount löscht Import-State; keine Persistenz |
| Demo-Reset | Kein Import-Apply; definierte State-Invalidierung gemäß W3-04 |
| Schließen/Zurücksetzen der Vorschau | Datei-/Preview-State wird verworfen; HR-Drafts/Exportauswahl bleiben unverändert |

## 4. Wiederverwendung / Design-System

- Bestehende `HrDataWorkspace`-Struktur, i18n (`useLang`/`t`), CSS-Tokens/Klassen (`field-hint`, `btn-ghost`, `letter-btn`, `card`, Status-/Fehlerstile), `formatFileSize`/`fileSizeLocale`, ggf. `useAccessibleDialog` (nur falls ein Bestätigungs-/Detaildialog benötigt wird; kein neuer Dialogzwang für reine Read-only-Vorschau).
- Keine neue Route, kein neues Modal für den Basisfile-Input (native Dateiauswahl), keine zweite Export-/Importarchitektur.
- Neue i18n-Keys müssen DE/EN vollständig ergänzt werden; endgültige Texte in W3-07 (nicht in dieser Readiness).
- Responsive: 320/390/430/768/1024/1440 px; alle Bereiche und Aktionen ohne horizontales Overflow, ohne abgeschnittene Labels/Buttons; Datei-Input touch-freundlich.

## 5. Offene UX-Entscheidungen

- `OD-HR-MOCEF-W3-05`: Umgang mit ungültigen Dateien (keine Inhaltsvorschau vs. stark eingeschränkte Metadaten).
- `OD-HR-MOCEF-W3-04`: Sichtbarkeit/Lebensdauer beim Modul-/Workspace-Wechsel und Schließen.
- `OD-HR-MOCEF-W3-02`: Darstellung semantischer Warnungen/`NOT_FULLY_VERIFIED`.
- `OD-HR-MOCEF-W3-03`: Fehlermeldungen für Größe/Encoding/Format.
- Alle W3-ACs und Accessibility-Kriterien bleiben `PROPOSED_NOT_EXECUTED`; keine UI-Implementierung in dieser Readiness.

**Status:** `W3_PREVIEW_UX_SPEC_COMPLETE` (Dokumentation); `W3_IMPLEMENTATION: NOT_AUTHORIZED`.
