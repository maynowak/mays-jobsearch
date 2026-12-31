# MOCEF Category Capability Matrix

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-08` is **`APPROVED`** (`APPROVED_SCOPE_REFINEMENT`; contract remains `DRAFT_UNPUBLISHED`); `OD-HR-MOCEF-FC-01` Option A is **`APPROVED`** as the phased in-memory development strategy; `OD-HR-MOCEF-W1-01` remains **`PENDING_OWNER`** and W1 implementation is **`NOT_AUTHORIZED`**; W2–W5 implementation is **`NOT_AUTHORIZED`**; W6 is `FUTURE_DISCOVERY_ONLY`. Historical discovery/proposal content below remains preserved as a snapshot. Current record: [MOCEF_SCOPE_APPROVAL_RECONCILIATION.md](MOCEF_SCOPE_APPROVAL_RECONCILIATION.md).

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `FUNCTIONAL_DISCOVERY_AND_COMPLETION_PLANNING` |
| Execution Mode | `DISCOVERY_ONLY` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `2b6a5d76d405ec791820fed174ffe622a5c48b6f` · Tree `e1c6506e2ac6562aa2378827763d5257f9a104ff` (erwartet, sauber) |
| Remote Docs | `c7a44cdcd532e65c47dfade66eeb41479341244e` (unverändert, kein Push) |
| Analysierte Produktquelle | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` · `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` — ausschließlich lesend |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` · `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` — unverändert |
| Produktziel | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| Governance | `WAVE_A: OWNER_ACCEPTED` · `WAVE_B planning: APPROVED` · `WAVE_B implementation: NOT_AUTHORIZED` · `WAVE_B acceptance: NOT_STARTED` · `MOCEF_IMPLEMENTATION: authorized=false` · `HR_PERSISTENCE: authorized=false` · `R05: WAITING_FOR_OWNER` |
| Grenzen | Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine neuen Produkt-/Browser-/Testausführungen; keine externe AI; kein Push/PR/Merge/Release/Deployment. |
## 1. Zweck und Zählweise

Diese Matrix untersucht die **neun tatsächlichen HR-MOCEF-Kategorien** aus `HR_MOCEF_CATEGORIES` (`src/lib/mocef/hr/types.ts`) und `docs/architecture/hr-intelligence/MAYS-HR-MOCEF-EXCHANGE-CONTRACT-V1.md`. Es wurden keine Kategorien erfunden und keine Kategorienamen verändert. „Datenmodell/Read-Model/Preview“ vorhanden bedeutet **nicht**, dass ein funktionsfähiger Import/Export/Roundtrip existiert. Alle neun Kategorien sind `IMPLEMENTED_PARTIAL` im Sinne der Funktionsklassifikation; keine ist end-to-end `IMPLEMENTED_AND_TESTED`; keine ist nur „Preview-only“ ohne Vertrag/Read-Model.

| Kategorie | Name / Quelle | Typische Quelle | Vertrag + Read-Model | Preview | Import | Export | Roundtrip | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `HR-JOB` | Jobbeschreibung / Recruiting | user-authored | ja | ja | nein | nein | nein | `IMPLEMENTED_PARTIAL` |
| `HR-REQ` | Requirements-Analyse / HR Intelligence | derived | ja | ja | nein | nein | nein | `IMPLEMENTED_PARTIAL` |
| `HR-NW` | New-Work-Findings / Recruiting | derived | ja | ja | nein | nein | nein | `IMPLEMENTED_PARTIAL` |
| `HR-INT` | Interviewvorbereitung/Agenda / HR Intelligence | derived + Agenda user-authored | ja | ja | nein | nein | nein | `IMPLEMENTED_PARTIAL` |
| `HR-PROC` | Prozessentwurf original/proposal / Prozessmanagement | synthetic/user-authored | ja | ja | nein | nein | nein | `IMPLEMENTED_PARTIAL` |
| `HR-DEAD` | Fristen/Aktivitäten / Prozessmanagement | synthetic/user-authored/derived | ja | ja | nein | nein | nein | `IMPLEMENTED_PARTIAL` |
| `HR-COM` | Kommunikationsvorlagen / Kommunikation | synthetic/user-authored | ja | ja | nein | nein | nein | `IMPLEMENTED_PARTIAL` |
| `HR-APP` | Freigabeprozess-Analyse / Prozessmanagement | derived | ja | ja | nein | nein | nein | `IMPLEMENTED_PARTIAL` |
| `HR-REP` | Bürokratie-Dashboard-Snapshot / Prozessmanagement | derived | ja | ja | nein | nein | nein | `IMPLEMENTED_PARTIAL` |

## 2. Kategorie-Detailmatrizen

### HR-JOB — Jobbeschreibung (Recruiting)

| Bereich | Befund |
| --- | --- |
| Datenmodell | `HrJobContent` mit 7 optionalen String-Feldern (`title`, `originalDescription`, `responsibilities`, `requiredQualifications`, `optionalQualifications`, `employmentConditions`, `benefits`); Schema-Definition `jobDataset`; Dataset-Basis mit `datasetId`, `category`, `title`, `origin`, `sensitivity`, `includedFields`, `missingData`, `content`. |
| Erstellung | Lokaler Job-Draft in `HrJobDescriptionWorkspace`/`HrWorkspaceShell`; Read-Model erzeugt `hr-job-description-current` nur, wenn mindestens ein Textfeld nichtleer ist; `origin.kind=user-authored`, `sensitivity=internal`; leere Job-Quelle wird nicht als Dataset ausgegeben. |
| Bearbeitung | Quellfelder im Job-Description-Modul editierbar; keine Bearbeitung im Datenarbeitsbereich; Feldauswahl in `HrDataWorkspace` ändert nur die Vorschauauswahl. |
| Validierung | HR-Validator erlaubt nur die 7 Felder, prüft Typ/String/Länge und mindestens einen Content-Key; alle Felder sind optional, leere Strings werden akzeptiert. Kein automatischer Validatoraufruf im Read-Model; kein Import-/Export-Gate. |
| Vorschau | Ja: Kategorie, Dataset, Feldauswahl, Herkunft/Sensitivität und ausgewählte Felder in `HrDataWorkspace`; keine Exchange-Dokumentvorschau. |
| Import | `NOT_IMPLEMENTED` im Produkt: kein Datei-/Textimport, kein Apply, kein UI; `parseHrMocef*` nur Bibliothek. |
| Export | `NOT_IMPLEMENTED`: kein `HrMocefExchangeV1`-Builder, kein Serializer-/Download-Aufruf; UI-Hinweis „MOCEF-Export ist hier nicht aktiviert“. |
| Roundtrip | `NOT_IMPLEMENTED` im Produkt; synthetischer Contract-Fixture-Roundtrip-Test deckt HR-JOB mit ab; kein Quell-Snapshot-Roundtrip. |
| Fehlerszenarien | Contract-Tests prüfen unbekannte Felder/Versionen, Duplikate, Referenzen, Größen-/Formatfehler; kein sichtbarer UI-Fehlerpfad, weil kein Import/Export existiert. |

**Evidenz:** `src/lib/mocef/hr/types.ts`, `validator.ts`, `src/lib/hrWorkspaceData.ts`, `HrDataWorkspace.tsx`, `HrJobDescriptionWorkspace.tsx`; `validator.test.ts`; `hrWorkspaceData.test.ts`.

### HR-REQ — Requirements-Analyse (HR Intelligence)

| Bereich | Befund |
| --- | --- |
| Datenmodell | `HrRequirementsContent`: `analysisState` (`notRun`/`current`/`stale`), `requirements[]` (`HrRequirementExchangeItem`: id/text/originalText/category/importance/sourceField/sourceText), `issues[]` (id/kind/explanation/sourceText/affectedRequirementIds/proposedCorrection/reviewStatus), `reviewedIssueIds[]`, `reviewedSafetyRequirementIds[]`; Schema-Definition `requirementsDataset`. |
| Erstellung | Abgeleitete Analyse aus dem Job-Draft über Requirements-Workspace/Analyzer; Read-Model erzeugt `hr-requirements-current` nur wenn Requirements- oder Issues-Array nichtleer; `origin.kind=derived`, `origin.module=hrIntelligence`, `sourceDatasetIds=[hr-job-description-current]` falls Job vorhanden; `sensitivity=internal`. |
| Bearbeitung | Keine direkte Freitextbearbeitung der abgeleiteten Items im Datenarbeitsbereich; Job-Quelle/Review-Status im Requirements-Modul; Preview-Feldauswahl; Import würde laut Vertrag recomputed, nicht angewendet (nicht implementiert). |
| Validierung | Contract prüft erlaubte Content-Keys, Enums/Typen/Strings/Arrays; prüft **nicht** eindeutige Requirement-/Issue-IDs oder ob `affectedRequirementIds`/`reviewed*Ids` existieren; Validator ist nicht an Read-Model/Export gebunden. |
| Vorschau | Ja in `HrDataWorkspace` (ausgewählte Felder/Dataset; strukturierte Werte als JSON-Text in `<pre>`); keine Analyse-Grafik. |
| Import | `NOT_IMPLEMENTED`: kein Parsing-/Apply-Pfad; abgeleitete Kategorie darf künftig nicht als autoritative Mutation angewendet werden (Planung). |
| Export | `NOT_IMPLEMENTED`: Read-Model-Dataset + Auswahl werden nicht in ein Exchange-Dokument überführt. |
| Roundtrip | `NOT_IMPLEMENTED` im Produkt; Fixture-Roundtrip umfasst HR-REQ; kein Recompute-/Vergleichs-Roundtrip. |
| Fehlerszenarien | Contract-Tests decken Schema-/Referenzfehler allgemein ab; keine UI-Fehlerbehandlung; semantische ID-/Kreuzreferenzprüfung fehlt (Gap `MOCEF-GAP-05`). |

**Evidenz:** `src/lib/mocef/hr/types.ts` (`HrRequirementExchangeItem`), `validator.ts`, `src/lib/hrRequirementsAnalysis.ts`, `HrRequirementsWorkspace.tsx`/`HrRequirementsCockpit.tsx`, `hrWorkspaceData.ts`.

### HR-NW — New-Work-Findings (Recruiting)

| Bereich | Befund |
| --- | --- |
| Datenmodell | `HrNewWorkContent`/`HrNewWorkFinding`: `dimension`, `status` (`missing`/`mentioned`/`ambiguous`), `sourceText`, `explanation`, `suggestion`; Schema-Definition `newWorkDataset`. |
| Erstellung | Immer aus dem aktuellen Job-Draft abgeleitet (`analyzeHrWorkDimensions`); Read-Model fügt `hr-new-work-current` auch bei leerer Job-Quelle hinzu und setzt `missingData:[{field:"jobDescriptionSource",reason:"not-provided"}]`; `origin.kind=derived`, `module=recruiting`. |
| Bearbeitung | Keine direkte Bearbeitung; nur Job-Quelle ändern; Preview-Feldauswahl; abgeleitetes Ergebnis wird bei Quelländerung neu berechnet. |
| Validierung | Contract prüft Content-Keys, `status`-Enum, Strings/Typen; `dimension` ist im Exchange-Typ String (keine Enum-Prüfung); keine Referenz-/ID-Prüfung; kein Aufruf im Read-Model. |
| Vorschau | Ja: Findings-Dataset in `HrDataWorkspace`; Missing-Data-Hinweis sichtbar; keine separate Diagramm-/Findings-Ansicht. |
| Import | `NOT_IMPLEMENTED`; künftig nur Read-only-Vergleich/Recompute, kein autoritatives Apply (Planung). |
| Export | `NOT_IMPLEMENTED`: kein Dokument-Builder/Download. |
| Roundtrip | `NOT_IMPLEMENTED` im Produkt; Fixture-Roundtrip umfasst HR-NW; kein Recompute-Roundtrip. |
| Fehlerszenarien | Contract-Allgemeinprüfungen; keine UI-Importfehler; abgeleitete leere Quelle wird als Missing-Data statt als Fehler dargestellt. |

**Evidenz:** `src/lib/mocef/hr/types.ts`, `src/lib/hrWorkIntelligence.ts`, `HrWorkIntelligencePanel.tsx`, `hrWorkspaceData.ts`, `hrWorkspaceData.test.ts` (leere Job-Quelle).

### HR-INT — Interviewvorbereitung/Agenda (HR Intelligence)

| Bereich | Befund |
| --- | --- |
| Datenmodell | `HrInterviewContent`: `objective`, `agendaItems[]` (id/title/durationMinutes≥0/questionIds[]), `questions[]` (id/category technical/professionalExperience/competency/followUp/question/followUps[]/optionale requirementId & requirementSourceText), `safetyWarnings[]` (id/requirementId/sourceText/classification BLOCK|REVIEW/explanation), `mode` (short/initial/standard/technical/individual/pool), `suggestedDurationMinutes`≥0; Schema-Definition `interviewDataset`. |
| Erstellung | Abgeleiteter Plan aus Job+Requirements im Interview-Workspace; Agenda kann im UI bearbeitet werden (Titel, Dauer, Reihenfolge, Fragenauswahl); Read-Model erzeugt `hr-interview-current`, wenn Snapshot existiert und Fragen oder Agenda nichtleer; `origin.kind=derived` oder `user-authored` bei Agenda-Edit; `sourceDatasetIds=[hr-job-description-current]`; `sensitivity=synthetic`/`internal`. |
| Bearbeitung | Agenda/Modus im Interview-Workspace editierbar; Fragen/Safety abgeleitet; keine Bearbeitung im Datenarbeitsbereich; Preview-Feldauswahl; Reset setzt Agenda zurück und invalidiert Auswahl. |
| Validierung | Contract prüft enums/strings/numbers≥0/object keys; prüft **nicht** eindeutige IDs, ob `agendaItems.questionIds` auf enthaltene Fragen verweisen oder ob `safetyWarnings.requirementId` existiert; Validator nicht im Read-Model verdrahtet. |
| Vorschau | Ja: ausgewählte Content-Felder; Agenda/Fragen/Safety als JSON-artige Vorschau; keine Interview-UI im Datenarbeitsbereich. |
| Import | `NOT_IMPLEMENTED`; kein Import/Apply; künftige Agenda-Übernahme nur nach expliziter Planung/Owner-Freigabe, Fragen/Safety recomputed. |
| Export | `NOT_IMPLEMENTED`: kein Dokument-Builder/Download; Read-Model-Dataset kann allein nicht exportiert werden. |
| Roundtrip | `NOT_IMPLEMENTED` im Produkt; Fixture-Roundtrip enthält HR-INT (Agenda+Fragen); kein aktueller Interview-Snapshot-Roundtrip. |
| Fehlerszenarien | Contract-Tests allgemeine Typ-/Größen-/Formatfehler; keine UI-Importfehler; semantische Referenz-/ID-Prüfung offen (Gap `MOCEF-GAP-05`). |

**Evidenz:** `src/lib/mocef/hr/types.ts`, `validator.ts`, `src/lib/hrExpansionContracts.ts`, `src/lib/hrInterviewAssistant.ts`, `HrInterviewWorkspace.tsx`, `hrWorkspaceData.ts`; `Validator.test.ts`.

### HR-PROC — Prozessentwurf original/proposal (Prozessmanagement)

| Bereich | Befund |
| --- | --- |
| Datenmodell | `HrProcessContent`: `source` (`original`/`proposal`), optionale `name`/`objective`, `steps[]` mit id/title/responsibleRole/inputs/outputs/dependsOn[]/manual/approvalRequired; Schema-Definition `processDataset`. |
| Erstellung | Prozess-Original und Proposal im `HrProcessWorkspace` (initiales synthetisches Beispiel bzw. Nutzerbearbeitung); Read-Model erzeugt zwei Datasets `hr-process-original` und `hr-process-proposal`, Proposal mit `sourceDatasetIds:[hr-process-original]`; `origin.kind=synthetic` oder `user-authored`; `sensitivity=synthetic`/`internal`. |
| Bearbeitung | Original/Proposal im Prozessmodul editierbar (inkl. Schritte, Rollen, Abhängigkeiten, Flags); Reset erzeugt Beispiel neu und invalidiert Prozess-/abhängige Auswahlen; Preview-Feldauswahl; keine Bearbeitung im Datenarbeitsbereich. |
| Validierung | Contract prüft `source`-Enum, Step-Keys/Typen, eindeutige Step-IDs und bekannte `dependsOn`-Ziele; prüft keine Zyklenaussage und keine fachliche Vollständigkeit (leere Titel/Texte erlaubt); kein Read-Model-Validatoraufruf. |
| Vorschau | Ja: Original/Proposal-Datasets/Step-Inhalte in Auswahlvorschau und Beziehungen; keine Prozessvisualisierung. |
| Import | `NOT_IMPLEMENTED`; kein Import/Apply; künftige Planung: getrennte Original-/Proposal-Drafts, explizite Bestätigung, kein Auto-Apply. |
| Export | `NOT_IMPLEMENTED`: kein Dokument-Builder/Download; Read-Model-Datasets bleiben Vorschaudaten. |
| Roundtrip | `NOT_IMPLEMENTED` im Produkt; Fixture-Roundtrip enthält HR-PROC; kein Original-/Proposal-Vergleichsroundtrip. |
| Fehlerszenarien | Contract-Tests: doppelte Step-ID/unbekannte Abhängigkeit werden abgelehnt; keine UI-Fehlerbehandlung; Validator nicht im Exportpfad. |

**Evidenz:** `src/lib/mocef/hr/types.ts`, `validator.ts`, `src/lib/hrAlphaContracts.ts`, `HrProcessWorkspace.tsx`, `hrWorkspaceData.ts`, `hrWorkspaceData.test.ts` (synthetisch/user-authored Prozess).

### HR-DEAD — Fristen- und Abhängigkeitsanalyse (Prozessmanagement)

| Bereich | Befund |
| --- | --- |
| Datenmodell | `HrDeadlineContent`: `asOfDate` (ISO-Datum oder leer), `activities[]` mit id/stepId/title/responsibleRole/dueDate (ISO oder leer)/expectedDurationDays≥0/dependsOnActivityIds[]/confirmed/status (`pending`/`complete`); Schema-Definition `deadlineDataset`. |
| Erstellung | Deadline-Draft im `HrDeadlineWorkspace` innerhalb des Prozessmoduls (Beispiel/Nutzerbearbeitung); Read-Model erzeugt `hr-deadlines-current` aus `snapshot.process.deadlineDraft`; `origin.kind=user-authored` bei Deadline-Edit, sonst derived/synthetic; `sourceDatasetIds=[hr-process-original]`; `missingData` für fehlende `dueDate`. |
| Bearbeitung | Aktivitäten/Daten/Schätzung/Bestätigung im Deadline-Modul editierbar; Preview-Feldauswahl; kein Edit im Datenarbeitsbereich; Reset im Prozessmodul invalidiert Auswahl. |
| Validierung | Contract prüft ISO-Datum, eindeutige Activity-IDs, bekannte Activity-Abhängigkeiten, finite nonnegative Zahlen, Booleans, Status-Enum; prüft **nicht** `stepId` gegen HR-PROC-Datasets; kein Read-Model-Validatoraufruf. |
| Vorschau | Ja: ausgewählte Deadline-Felder/Aktivitäten in Vorschau; Missing-Data-Hinweis bei fehlenden Fälligkeiten. |
| Import | `NOT_IMPLEMENTED`; kein Import/Apply; künftig explizite Draft-Übernahme mit Datums-/Abhängigkeitsprüfung, keine Kalender-/Benachrichtigungsfunktion. |
| Export | `NOT_IMPLEMENTED`: kein Builder/Download. |
| Roundtrip | `NOT_IMPLEMENTED` im Produkt; Fixture-Roundtrip enthält HR-DEAD; kein Quell-Roundtrip. |
| Fehlerszenarien | Contract-Tests: Datums-/Referenzfehler; keine UI-Fehlerpfade; keine Cross-Dataset-`stepId`-Prüfung. |

**Evidenz:** `src/lib/mocef/hr/types.ts`, `validator.ts`, `src/lib/hrExpansionContracts.ts`, `HrDeadlineWorkspace.tsx`, `HrProcessWorkspace.tsx`, `hrWorkspaceData.ts`.

### HR-COM — Kommunikationsvorlagen (Kommunikation)

| Bereich | Befund |
| --- | --- |
| Datenmodell | `HrCommunicationContent.templates[]` mit `templateId`, `category` (`applicant`/`internal`), optional `subject`/`body`, optional `placeholderValues: Record<string,string>`; Schema-Definition `communicationDataset`. |
| Erstellung | Kommunikationsmodul hält pro Vorlage Subject/Body/Platzhalterwerte lokal; Read-Model erzeugt pro Template ein Dataset `hr-communication-<id>`; `origin.kind=user-authored` bei Edit sonst synthetic; `sensitivity=personal` bei Edit oder vorhandenem Platzhalterwert, sonst synthetic; `missingData` für `placeholderValues` wenn leer; Content enthält `placeholderValues` auch als leeres Objekt. |
| Bearbeitung | Vorlagen/Platzhalterwerte im Kommunikationsmodul editierbar; Reset einer Vorlage invalidiert nur deren Auswahl; Preview-Feldauswahl; keine Sendung/kein Versand. |
| Validierung | Contract prüft Keys/Typen/Enums und lässt beliebige `templateId`-Strings sowie beliebige Platzhalter-Schlüssel/Werte zu; keine Known-Template-Allowlist, keine Duplikatprüfung, keine automatische Redaktion; kein Read-Model-Validatoraufruf. |
| Vorschau | Ja: ausgewählte Template-Felder/Platzhalterwerte werden in der Vorschau angezeigt (unmaskiert, wie bestehendes Kommunikationsmodul); Sensitivitätslabel sichtbar; keine Exportvorschau. |
| Import | `NOT_IMPLEMENTED`; kein Import/Apply; kein Versandpfad; künftige Platzhalterwerte nur explizit/redigiert, keine automatische Übernahme (Gap/Owner-Policy). |
| Export | `NOT_IMPLEMENTED`; kein Builder/Download; keine Redaktions-/Default-Ausschlusslogik implementiert. |
| Roundtrip | `NOT_IMPLEMENTED` im Produkt; Fixture-Roundtrip enthält HR-COM; kein Template-/Platzhalter-Roundtrip. |
| Fehlerszenarien | Contract-Tests allgemeine Struktur-/Größenfehler; Datenschutz-/Platzhalter-Risiko nicht durch Validator gelöst; keine UI-Importfehler. |

**Evidenz:** `src/lib/mocef/hr/types.ts`, `validator.ts`, `src/lib/hrExpansionContracts.ts`, `HrCommunicationWorkspace.tsx`, `hrWorkspaceData.ts`, `hrWorkspaceData.test.ts` (Sensitivität personal).

### HR-APP — Freigabeprozess-Analyse (Prozessmanagement)

| Bereich | Befund |
| --- | --- |
| Datenmodell | `HrApprovalContent`: `stages[]` mit id/title/responsibleRole/requiredInputs/dependsOnStageIds[]/mode (`sequential`/`parallel`)/approvalRequired/sourceStepId; `missingResponsibilities[]`, `potentialBottlenecks[]`; Schema-Definition `approvalDataset`. |
| Erstellung | Abgeleitet via `HrApprovalWorkflowPanel` aus dem Original-Prozess; Read-Model erzeugt `hr-approval-current` nur wenn `snapshot.process.approval` vorhanden; `origin.kind=derived`, `module=processManagement`, `sourceDatasetIds=[hr-process-original]`; `sensitivity` synthetic/internal; `suggestions` der Analyse werden nicht in das Exchange-Content übernommen. |
| Bearbeitung | Keine Bearbeitung der abgeleiteten Stufen im Datenarbeitsbereich; Prozess-/Modusänderungen im Quellmodul; Preview-Feldauswahl. |
| Validierung | Contract prüft Keys/Enums/Booleans/Strings; prüft **nicht** eindeutige Stage-IDs, `dependsOnStageIds`-Ziele oder `sourceStepId`-Kreuzreferenz; kein Read-Model-Validatoraufruf. |
| Vorschau | Ja: ausgewählte Approval-Felder in Vorschau; keine Workflow-Ausführung. |
| Import | `NOT_IMPLEMENTED`; künftig nur Recompute aus Prozess, kein autoritatives Apply von Workflow-Ergebnissen; keine Ausführung von Freigaben. |
| Export | `NOT_IMPLEMENTED`; kein Builder/Download. |
| Roundtrip | `NOT_IMPLEMENTED` im Produkt; Fixture-Roundtrip enthält HR-APP; kein Recompute-Roundtrip. |
| Fehlerszenarien | Contract-Allgemeinprüfungen; keine Stage-Referenzprüfung; keine UI-Fehlerbehandlung. |

**Evidenz:** `src/lib/mocef/hr/types.ts`, `validator.ts`, `src/lib/hrApprovalWorkflow.ts`, `HrApprovalWorkflowPanel.tsx`, `HrProcessWorkspace.tsx`, `hrWorkspaceData.ts`.

### HR-REP — Bürokratie-Dashboard-Snapshot (Prozessmanagement)

| Bereich | Befund |
| --- | --- |
| Datenmodell | `HrReportContent`: `metrics[]` mit id/label/value (string|number|null)/unit (`activities`/`findings`/`days` optional)/basis (`measured`/`estimated`/`calculated`/`unavailable`)/sourceDatasetIds[]; optionale `notes[]`; Schema-Definition `reportDataset`. |
| Erstellung | Abgeleitet aus Original-/Proposal-Prozess und Deadline-Draft im Prozessmodul; Read-Model erzeugt `hr-report-bureaucracy-current` mit Metriken; `label` wird aus `metric.id` gesetzt; `origin.kind=derived`, `module=processManagement`, `sourceDatasetIds=[hr-process-original,hr-process-proposal,hr-deadlines-current]`; `sensitivity` synthetic/internal. |
| Bearbeitung | Keine Bearbeitung im Datenarbeitsbereich; Quell-Prozess/Deadlines bearbeiten; Preview-Feldauswahl; abgeleitete Metriken werden neu berechnet. |
| Validierung | Contract prüft Keys, basis-/unit-Enums, endliche Zahlen/Null/String, String-Arrays; prüft **nicht** eindeutige Metric-IDs oder ob `metric.sourceDatasetIds` im Envelope existieren; kein Read-Model-Validatoraufruf. |
| Vorschau | Ja: Metriken als Vorschau; keine Diagramm-/Dashboard-Wiedergabe im Datenarbeitsbereich. |
| Import | `NOT_IMPLEMENTED`; künftig nicht als Fakten/Change-Set anwenden, sondern aus validierten Quellen recomputen; keine Ausführung von Prozessen. |
| Export | `NOT_IMPLEMENTED`; kein Builder/Download; provenance/basis bleiben Vorschaudaten. |
| Roundtrip | `NOT_IMPLEMENTED` im Produkt; Fixture-Roundtrip enthält HR-REP; kein Quell-Roundtrip. |
| Fehlerszenarien | Contract-Tests allgemeine Struktur-/Größenfehler; keine semantische Metric-Referenzprüfung; keine UI-Fehlerpfade. |

**Evidenz:** `src/lib/mocef/hr/types.ts`, `validator.ts`, `src/lib/hrBureaucracyDashboard.ts`, `HrBureaucracyDashboard.tsx`, `HrProcessWorkspace.tsx`, `hrWorkspaceData.ts`.

## 3. Zusammenfassung der Kategorie-Fähigkeiten

- **Datenmodell:** 9/9 im HR-Vertrag typisiert und im JSON-Schema definiert; Schema-Registry ist unpubliziert/draft.
- **Erstellung/Bearbeitung:** 9/9 werden aus lokalen HR-Modulen/Read-Model gespeist; direkte Änderung nur in den jeweiligen Quell-/Editormodulen (Job, Interview-Agenda, Prozess, Deadline, Kommunikation); abgeleitete Kategorien werden nicht direkt bearbeitet.
- **Validierung:** 9/9 strukturell im HR-Validator vorhanden, aber **kein automatischer Aufruf** im Read-Model/Preview und keine HR-UI-Validierungsstrecke; semantische Lücken in [MOCEF_FUNCTIONAL_GAP_REGISTER.md](MOCEF_FUNCTIONAL_GAP_REGISTER.md) (`MOCEF-GAP-05`, `MOCEF-GAP-07`).
- **Vorschau:** 9/9 über `HrDataWorkspace` als lokale Auswahl-/Feldvorschau; keine vollständige Exchange-Dokumentvorschau.
- **Import:** 0/9 im Produkt; nur reine `parseHrMocef*`-Bibliothek.
- **Export:** 0/9 im Produkt; nur reine `serializeHrMocef*`-Bibliothek, kein Builder/Download.
- **Roundtrip:** 0/9 im Produkt; der synthetische Contract-Fixture-Test umfasst alle 9 Kategorien, ist aber kein aktueller Snapshot-/Apply-Roundtrip.
- **Fehlerszenarien:** Contract-Validator hat negative Tests; die Produktoberfläche hat keinen HR-Import-/Exportfehlerpfad.

**Grenzen:** Bestehende fachliche Modulanalysen (z. B. Interview-Safety, Requirements-Review, Prozess-/Deadline-Analyse) sind keine MOCEF-Importvalidierung. Ein Drilldown in einzelne Quellmodule ersetzt keinen ausgeführten MOCEF-Austauschtest.
