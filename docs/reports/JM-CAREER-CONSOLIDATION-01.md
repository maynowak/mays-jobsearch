# JM-CAREER-CONSOLIDATION-01 — Integrationsbasis für FA02–FA05

**Status:** INTEGRIERT — Build grün, 128 Career-Tests grün
**Branch:** `feature/jm-mocef-integration-01` · **Basis:** `main` (`90a81b7b`, 2.12.5) · **Version:** unverändert
**Grenzen:** kein Main-Merge, kein Release, kein Deployment, keine SEO-Änderung, keine Branch-Löschung.

## 1. Bestandsaufnahme

| Branch | ahead | behind | Stand | Bewertung |
|---|---:|---:|---|---|
| `feature/jm-career-intelligence-02-h0p` | 80 | 90 | 09.12. | **übernommen** (isoliert, kompiliert) |
| `...-h0` | 67 | 111 | 09.12. | Vorstufe von h0p |
| `...-g` | 57 | 111 | 09.12. | Vorstufe |
| `...-e` / `-f` | 17 | 111 | 09.12. | Vorstufe |
| `...-b` / `-c` / `-d` | 8 | 111 | 08.12. | Vorstufe |
| `docs/...-02-a` | 1 | 111 | 08.12. | Dokumentation |
| `docs/...-architecture-01` | 0 | 145 | 07.12. | vollständig in main |
| `feature/jm-application-workflow-intelligence-01` | 3 | 114 | 08.12. | **nicht übernommen** (API-Drift) |

Es existierte **kein** `feature/jm-mocef-integration-01`; der Branch wurde neu angelegt.

## 2. Übernommen

19 Dateien aus h0p, unverändert:

- `src/lib/career/{analytics,contextExchange,dashboard,knowledge,planning,research}.ts` + zugehörige Tests
- `src/components/{CareerDashboard,CareerContextExchange,CareerPlanningPanel}.tsx` + Tests
- `docs/examples/career-context-v1.synthetic.md`, `career-research-v1.synthetic.json`
- `src/styles.css`: 24 Zeilen (Konflikt gegen den aktuellen Stand manuell aufgelöst, Marker 0)

Die Module sind eigenständig: keine Änderung an `App.tsx`, `i18n.tsx` oder `main.tsx` in h0p, keine Verdrahtung.

## 3. Nicht übernommen — mit Begründung

`feature/jm-application-workflow-intelligence-01` (`MocefWorkflowPanel`, `lib/applications/workflow/*`) kompiliert gegen `main` **nicht**:

| Stelle | Abweichung |
|---|---|
| `previewMocefImport` | Signatur hat das vierte Options-Argument (`{ allowRemoteWrite }`) nicht mehr — 4 Aufrufe betroffen |
| `NewApplicationForm` | erwartet `onGenerate(job)` und `onSaveDraft(job, reference)`; der Workflow übergibt `initialJob`, `onSaveWorkflow`, `onGenerate()` ohne Argument |
| `MocefWorkflowPanel.tsx:408` | Props passen nicht zum aktuellen Formular-Vertrag |

Das ist eine **Vertragsänderung über 114 Commits**, keine Auflösung eines Merge-Konflikts. Der Code wurde entfernt statt mit Anpassungen hineingezwungen.

## 4. Verifikation

| Prüfung | Ergebnis |
|---|---|
| `npm run build` | **OK** |
| Career-Module (9 Dateien) | **128/128** |
| `seo:build` (Gate aus main) | PASS, 9 Routen |
| Gesamtsuite | 205/209 — 4 Fehlschläge, siehe unten |

Fehlschläge, eingeordnet:

| Test | Isoliert | Ursache |
|---|---|---|
| `CvBuilderEditorPdf.test.tsx` | 4/4 grün | Umgebungsflake |
| `lib/cvBuilder/pdfExport.test.ts` | 6/6 grün | Umgebungsflake |
| `report-index.test.mjs` | — | Index noch nicht neu erzeugt (in diesem Commit behoben) |
| `ManualSearchProfiles.authRace.test.tsx` | **2–3 von 4 rot, auch auf reinem `main`** | **vorbestehend**, nicht durch die Integration verursacht |

## 5. Verbleibende Lücken (konkrete Aufgaben)

### FA02 — Sequential Application Workflow
1. `previewMocefImport`-Aufrufe im Workflow auf die 3-Argument-Signatur umstellen und die Remote-Write-Sperre am aktuellen Vertrag verankern.
2. `MocefWorkflowPanel` auf den heutigen `NewApplicationForm`-Vertrag heben: `initialJob`-Vorbelegung durch `onGenerate(job)` ersetzen, `onSaveWorkflow` über `onSaveDraft(job, reference)` abbilden.
3. `REVIEW_STEP_BY_STEP` / `CONFIRMED_SEQUENTIAL`, Konfliktanzeige, `expectedVersion`, Wiederaufnahme aus dem übernommenen Workflow-Modul wiederherstellen.
4. Erst danach: Panel in `App.tsx` verdrahten (bewusst nicht Teil dieser Integration).

### FA03 — Career Dashboard Intelligence
1. `CareerDashboard` + `lib/career/dashboard.ts` in die Anwendung einhängen (Route oder Panel).
2. i18n-Schlüssel für die Komponenten ergänzen (h0p nutzt `useLang` ohne neue Keys).
3. Kennzahlen gegen echte Bewerbungsdaten verifizieren; keine erfundenen Statistiken.

### FA04 — Personal Career Knowledge
1. `contextExchange.ts`, `knowledge.ts`, `research.ts`, `planning.ts` verdrahten.
2. Import/Export-Roundtrip mit den synthetischen Beispielen belegen.
3. Datenschutz-/Owner-Kontrollen prüfen.

### FA05 — Product Acceptance
1. Modulmatrix A–G gegen die laufende Anwendung prüfen.
2. Export–KI–Import–Preview–Apply-Roundtrip.
3. Konflikt-, Datenschutz- und Sicherheitstests; Desktop/Tablet/Mobile.
4. Independent Review mit belegter Modell-Unabhängigkeit.

## 6. Offen aus der Vorgeschichte

`ManualSearchProfiles.authRace.test.tsx` ist auf `main` rot (2 von 4). Das ist ein eigener Befund und sollte separat adressiert werden — die Integration hat ihn nicht verursacht und nicht behoben.
