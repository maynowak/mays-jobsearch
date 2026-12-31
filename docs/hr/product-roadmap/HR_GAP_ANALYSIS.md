# HR-Gap-Analyse — Ist, Soll und offene Entscheidungen

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `GOVERNANCE_RECONCILIATION` |
| Ausführungsmodus | `CONTROLLED_DOCUMENTATION_RECONCILIATION` |
| Datum | 2026-12-31 |
| Baseline | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Zielbild A | `APPROVED` — `A_LOCAL_HR_ASSISTANT` (OD-HR-01/05/12, plus OD-HR-08 scope refinement for internal MOCEF library functions); Wave A **`OWNER_ACCEPTED`** (`OD-HR-WAVE-A-ACCEPTANCE-01`, 2026-12-31) |
| Zielbild B | `OPTIONAL_NOT_AUTHORIZED` |
| Zielbild C | `FUTURE_OPTION_NOT_AUTHORIZED` |
| Matrixquelle | [`HR_FEATURE_INVENTORY.json`](HR_FEATURE_INVENTORY.json) — unveränderte Feature-Klassifikation |

> **Trennregel:** Produktlücke ≠ Implementierungsfehler ≠ Sicherheitsbefund ≠ offene Produktentscheidung. In dieser Discovery werden **keine neuen Sicherheitsbefunde** ohne technische Evidenz behauptet. Bestehende, bereits dokumentierte Restpunkte werden unverändert referenziert.

## 1. Executive Summary

Der HR-Arbeitsbereich ist ein breiter, lokal geprüfter Funktionsstand (24 inventarisierte Einträge; 14 implementiert und getestet, 2 teilweise, 1 lokal-demo-only, 1 Platzhalter, 3 dokumentiert-only, 3 nicht implementiert). **Zielbild A ist durch OD-HR-01/05/12 bestätigt**; die verbindliche Wave-A-Spezifikation liegt in [`HR_WAVE_A_PRODUCT_SPECIFICATION.md`](HR_WAVE_A_PRODUCT_SPECIFICATION.md) und ist durch `OD-HR-WAVE-A-ACCEPTANCE-01` (`ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31) **OWNER_ACCEPTED**. Die verbleibenden Hauptlücken für **Zielbild A** sind:

1. `OD-HR-04` (Settings-Platzhalter) und weitere offene Produktentscheidungen; Findings/Residuals bleiben unverändert offen,
2. bewusst fehlende Persistenz/Exportfunktion sowie fehlende HR-interne Einstellungen (Platzhalter) im bestätigten Scope,
3. offene Qualitäts-/Evidenzpunkte (F05 LOW, Back-to-Top/Demo-Reset nicht reproduziert, manueller Screenreader-Test ausstehend),
4. fehlende Freigabe-/Release-Gates (R05, unabhängiges Review, Wave B–F nicht autorisiert, main/Production), die nicht durch Feature-Tests ersetzt werden dürfen.

**Zielbild B** und **C** sind vollständig unautorisiert; für sie fehlen Architektur, Persistenz, Rollen, Recht/Compliance und Betrieb.

## 2. Funktionsmatrix (verdichtet)

Die vollständige Feldmatrix mit `Feature-ID`, `HR-Modul`, `Ist-Funktion`, `Produktziel`, `Implementierungsstatus`, `Teststatus`, `Datenlebensdauer`, `Sicherheitsgrenze`, `UX-Status`, `Abhängigkeiten`, `Gap`, `Priorität`, `Aufwand`, `Owner-Entscheidung` und `Evidence` liegt maschinenlesbar in [`HR_FEATURE_INVENTORY.json`](HR_FEATURE_INVENTORY.json). Die folgende Übersicht fasst den Gap-Teil zusammen; die ausführlichen Sicherheits-/UX-/Datenfelder sind dort je Eintrag belegt.

| Feature-ID | HR-Modul | Ist-Funktion vs. Gap | Ziel | Status | Datenlebensdauer | Sicherheitsgrenze | UX-Status | Abhängigkeiten | Gap | Prio | Aufwand | Owner-Entscheidung | Evidence (Auszug) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `HR-WM-01` | Arbeitsbereich | CAREER/HR-Umschalter vorhanden; keine HR-Serverautorisierung | A | `IMPLEMENTED_AND_TESTED` | Tab-In-Memory; Reset bei Identität/Reload | UI-Präferenz, kein Auth/Rolle; Overlay-Isolation | Native Radios; 320–1440-Browser-Evidenz; SR offen | App, DashboardV2, HR-Shell | Settings-Platzhalter; nicht Production | P1 | S | OD-HR-01/04/05/11 | `src/lib/workspaceMode.ts`, `DashboardV2.workspaceMode.test.tsx` |
| `HR-NAV-01` | HR-Shell/Navigation | 7 Bereiche, Quick-Nav, Layouts vorhanden; keine URL-Deep-Links | A | `IMPLEMENTED_AND_TESTED` | Flüchtiger UI-State | Nur Navigation, kein Rechtecheck | Mobile/Layouts 18/18, DE/EN 12/12 je Preview; offener Overlap-Punkt | HrWorkspaceShell, hrNavigation, Module | Kein URL-State; Platzhalter; Produktion offen | P1 | S | OD-HR-01/04/07/11 | `HrWorkspaceShell.tsx`, `hrNavigation.ts`, Preview-Evidenz |
| `HR-OVERVIEW-01` | HR-Übersicht | Synthetische Demo vorhanden; keine echten HR-Daten | A | `LOCAL_DEMO_ONLY` | Synthetischer State; lokaler Reset | Keine PII/API/Storage | Lokaler Hinweis; Reset-Abgrenzung klären | HrDemoOverview, hrDemoData | Keine Produktivübersicht/Persistenz | P2 | S | OD-HR-01/05 | `HrDemoOverview.test.tsx`, `MAYS-HR-DATA-WORKSPACE-02-FUNCTIONAL-ACCEPTANCE.md` |
| `HR-JOB-01` | Stellenbeschreibung | Editor/Prüfung/Vorschau vorhanden; keine Persistenz/Export | A | `IMPLEMENTED_AND_TESTED` | In-Memory-Draft | Nutzerfreitext, lokal; keine AI/Netz | Editor/Vorschau-Tests; manuelle A11y offen | HrJobDescriptionWorkspace, Analyse | Keine Speicherung/Änderungshistorie | P1 | S | OD-HR-01/05 | `hrJobDescriptionAnalysis.test.ts`, `HrJobDescriptionWorkspace.test.tsx` |
| `HR-REQ-01` | Requirements | Analyse/Review-Korrekturen vorhanden; heuristisch, keine Rechtsprüfung | A | `IMPLEMENTED_AND_TESTED` | In-Memory; Stale-Schutz | Safety-Vorfilter; keine Personenbewertung | Fünf Tabs/Filter/Dialoge; DE/EN; SR offen | RequirementsCockpit, Analyse, Safety | Keine Persistenz/Review-Historie; Heuristikgrenzen | P1 | S | — | `hrRequirementsAnalysis.test.ts`, `HrRequirementsWorkspace.test.tsx` |
| `HR-WORK-01` | New Work | 8 Dimensionen vorhanden; feste Heuristik, keine externe Quelle | A | `IMPLEMENTED_AND_TESTED` | In-Memory-Draft | Keine erfundenen Arbeitgeberzusagen; explizite Bestätigung | Filter/Dialog; DE/EN; SR offen | Panel, hrWorkIntelligence | Keine Historie/echte HR-Daten | P2 | S | — | `hrWorkIntelligence.test.ts`, `HrWorkIntelligencePanel.test.tsx` |
| `HR-INT-01` | Interview Assistant | Plan/Agenda vorhanden; keine KI/Kalender/Protokolle | A | `IMPLEMENTED_AND_TESTED` | In-Memory; stale Fragen werden entfernt | Kein Scoring/Ranking; Safety-Grenze | Agenda/Modi/Safety-Tests; F05 LOW offen | InterviewWorkspace, hrInterviewAssistant | F05-Disposition; keine Persistenz | P1 | S | OD-HR-06/12 | `hrInterviewAssistant.test.ts`, `HrInterviewWorkspace.test.tsx` |
| `HR-INT-SAFE-01` | Interview Safety | BLOCK/REVIEW-Fail-Safe vorhanden; keine Rechtsgarantie | A | `IMPLEMENTED_AND_TESTED` | Zustandslose Regeln | Fail-closed sensible Kriterien; REVIEW menschlich | Warnungen DE/EN; Preview F09–F12; F05 LOW; SR offen | hrInterviewAssistant, Contracts | Musterüber-/unterblockung; F05; kein Legal Review | P1 | S | OD-HR-06/12 | `JM-HR-INTERVIEW-SAFETY-REMEDIATION-01-EXECUTION-LOG.md`, Matrix 124/124 |
| `HR-PROC-01` | Process Intelligence | Original/Vorschlag/Analyse vorhanden; keine Workflowausführung | A | `IMPLEMENTED_AND_TESTED` | In-Memory-Drafts | Hinweise potenziell, keine Ausführung | Explizite Bestätigung; DE/EN; SR offen | ProcessWorkspace, Analyse | Keine Persistenz/Workflow-Engine | P1 | S | — | `hrProcessAnalysis.test.ts`, `HrProcessWorkspace.test.tsx` |
| `HR-RED-01` | Redundanz | 7 Potenzialhinweise; begrenzte Transformationen | A | `IMPLEMENTED_AND_TESTED` | In-Memory-Vorschlag | Freigaben werden nie entfernt | Explizite Bestätigung; DE/EN | RedundancyPanel, Analyse | Keine gemessene Redundanz/Ersparnis | P2 | S | — | `hrProcessRedundancy.test.ts`, Panel-Tests |
| `HR-APPR-01` | Approval-Analyse | Stufen/Hinweise vorhanden; keine echte Freigabe | A | `IMPLEMENTED_AND_TESTED` | In-Memory-Modus | Keine automatische Freigabe; Pflicht bleibt | Karten/Toggle; DE/EN | ApprovalPanel, Analyse | Keine Rollen/Aufgaben/Audit | P2 | S | — | `hrApprovalWorkflow.test.ts`, Panel-Tests |
| `HR-DEAD-01` | Deadline Intelligence | Explizite Fristenanalyse; keine Uhr/Kalender | A | `IMPLEMENTED_AND_TESTED` | In-Memory-Draft | Keine Benachrichtigung/Ausführung | Befundarten/Dialoge; DE/EN | DeadlineWorkspace, Analyse | Keine echte Terminplanung/Historie | P2 | S | — | `hrDeadlineIntelligence.test.ts`, Workspace-Tests |
| `HR-BUR-01` | Bürokratie-Dashboard | 13 abgeleitete Kennzahlen; 0 gemessene Werte | A | `IMPLEMENTED_AND_TESTED` | Reine Ableitung | Keine gemessenen/Ersparnis-Claims | Basis/Quellen sichtbar; DE/EN | Dashboard, Analysen | Keine Historie/BI/Realized Savings | P2 | S | — | `hrBureaucracyDashboard.test.ts`, Dashboard-Test |
| `HR-COMM-01` | Kommunikationsvorlagen | 7 Vorlagen, Validierung, Kopieren; kein Versand | A | `IMPLEMENTED_AND_TESTED` | In-Memory; Clipboard per Nutzeraktion | Kein Versand; Platzhalter nicht in Suche | Entwürfe/Validierung/Reset; DE/EN | CommunicationWorkspace, Templates | Kein Versand/CRM; Rechtsprüfung offen | P2 | S | OD-HR-01/12 | `hrCommunicationTemplates.test.ts`, Workspace-Tests |
| `HR-SEARCH-01` | Zentrale HR-Suche | 11 Bereiche, Filter, Navigation; keine Persistenz/URL | A | `IMPLEMENTED_AND_TESTED` | Memo/Component-State | Read-only, keine Mutation/Netzwerk | UX 16/16, L18/18, 12/12 je Preview; SR offen | Search, Index, Shell, Module | Kein Deep-Link; feste 11 Bereiche | P2 | S | OD-HR-01/07 | `hrSearchIndex.test.ts`, Preview-/Closure-Evidenz |
| `HR-DATA-01` | Datenarbeitsbereich | Preview/Selektion vorhanden; kein Export/Apply | A | `IMPLEMENTED_PARTIAL` | In-Memory-Auswahl | Read-only, keine Autorisation/Redaktion | Preview/Reset; DE/EN | DataWorkspace, hrWorkspaceData, MOCEF | W1-Bibliothek implementiert/akzeptiert; W2-Strategie/Privacy P1/Option A genehmigt, W2-Implementierung `REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`; UI/Export/Import/Apply/Redaktion/Konflikte noch offen | P2 | M | OD-HR-08 (APPROVED_SCOPE_REFINEMENT) / W1 pending | `hrWorkspaceData.test.ts`, `MAYS-HR-DATA-WORKSPACE-02-FUNCTIONAL-ACCEPTANCE.md` |
| `HR-MOCEF-01` | HR-MOCEF-Vertrag | Vertrag/Validator/Serializer vorhanden; unpubliziert, keine UI | A/B | `IMPLEMENTED_PARTIAL` | Reine Bibliothek | Allowlist/1 MiB, inert; keine Auth-Tokens | Keine UI | `src/lib/mocef/hr/*` | Registry/UI/Repository/Export/Import fehlen; W1-Bibliothek akzeptiert (W1-AC-09 PARTIAL; Findings/Residuals); W2-Strategie/Privacy P1/Option A genehmigt; W2-Implementierung separat erforderlich | P3 | M | OD-HR-08 (APPROVED_SCOPE_REFINEMENT) / W1 pending / OD-HR-09 | `validator.test.ts` 7/7, Vertragsdoku |
| `HR-SETTINGS-01` | HR-Einstellungen | Platzhalter „nicht implementiert“ | A | `UI_PLACEHOLDER` | Keine Daten | Keine Eingaben/API/Storage | Klarer Empty-State; ggf. Navigation verwirrend | Shell, hrNavigation | Keine HR-Settings; Entscheidung nötig | P2 | S | OD-HR-04 | Navigation Platzhalter-Tests |
| `HR-DOC-01` | Dokument-Export | Nur Vertragshinweise; kein Generator | A/B | `DOCUMENTED_ONLY` | Keine | Keine Ausgabe; CV-PDF nicht HR-Semantik | Keine UI | MOCEF-Vertrag | Vorlagen/Formate/Generator fehlen | P3 | M | OD-HR-08/09 | MOCEF-Vertragsdoku |
| `HR-VIZ-01` | Visualisierung | Nur Metadaten; kein Renderer | A/B | `DOCUMENTED_ONLY` | Keine | Keine UI/Übertragung | Keine UI | MOCEF-Vertrag | Renderer/Präsentation fehlen | P3 | M | OD-HR-08 | MOCEF-Vertragsdoku |
| `HR-AI-01` | Externer AI-Transport | Nur inerter Metadatenblock; kein Adapter | B/C | `DOCUMENTED_ONLY` | Keine | Kein AI-Aufruf/Kosten; künftig hohe Prüfpflicht | Keine UI | MOCEF-Vertrag | Adapter/Consent/Kosten fehlen | P3 | L | OD-HR-12 | MOCEF-Vertragsdoku |
| `HR-BACKEND-01` | Persistenz/API/Rollen | Nicht implementiert | B | `NOT_IMPLEMENTED` | Keine | UI ist keine Autorisierung; Remote-Residuals UNKNOWN | Keine | Separate Architektur | Gesamte B-Basis fehlt | P3 | XL | OD-HR-02/05 | `HR_DEVELOPMENT_STATUS.md`, R05-Paket |
| `HR-COLLAB-01` | Team/Freigabeausführung | Nicht implementiert | B | `NOT_IMPLEMENTED` | Keine | Rollen/Audit/Arbeitsrecht nötig | Keine | HR-Backend, Recht | Teams/Aufgaben/Audit/echte Freigaben fehlen | P3 | XL | OD-HR-02 | `HR_DEVELOPMENT_STATUS.md` |
| `HR-ATS-01` | Recruiting/ATS | Nicht implementiert | C | `NOT_IMPLEMENTED` | Keine | Nicht autorisiert; Bewerberdaten/DSFA | Keine | Eigene Charta/Recht | Bewerberakten/Pipeline/Integrationen fehlen | P3 | XL | OD-HR-03 | `HR_DEVELOPMENT_STATUS.md` |

## 3. Gap-Kategorien

### 3.1 Produktlücken (kein Fehler, sondern fehlende Produktentscheidung oder bewusster Scope)

1. **Target A ist bestätigt; Wave A ist angenommen.** Zielbild A (`A_LOCAL_HR_ASSISTANT`), In-Memory (`IN_MEMORY_ONLY_FOR_TARGET_A`) und deterministische Analyse (`EXISTING_DETERMINISTIC_ANALYSIS_ONLY`) sind durch `OD-HR-01/05/12` **APPROVED**; Wave A ist durch `OD-HR-WAVE-A-ACCEPTANCE-01` (`ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31) **OWNER_ACCEPTED**; Findings/Residuals bleiben offen.
2. **HR-Settings-Platzhalter.** Der Bereich Einstellungen ist absichtlich leer; ob er in Target A bleibt oder später gefüllt wird, ist offen (`OD-HR-04`).
3. **Bewusst keine Persistenz.** Target A verliert Entwürfe bei Reload/Unmount; das ist durch `OD-HR-05` bestätigte Designentscheidung, kein Defekt, muss aber klar kommuniziert werden.
4. **Datenexport nicht aktiv.** Data Workspace ist nur Vorschau; Export/Import/Apply/Redaktion/Konfliktlösung fehlen. `OD-HR-08` ist als `APPROVED_SCOPE_REFINEMENT` genehmigt (Vertrag bleibt `DRAFT_UNPUBLISHED`; interne In-Memory-Bibliotheksfunktionen nur nach separater Wellenfreigabe); `OD-HR-MOCEF-FC-01` Option A ist als Entwicklungsstrategie genehmigt; `OD-HR-MOCEF-W1-01` wurde implementiert und über `OD-HR-MOCEF-W1-ACCEPTANCE` mit **`ACCEPT_W1_WITH_DOCUMENTED_RESIDUALS`** abgenommen (11/12 supported, `W1-AC-09` PARTIAL). Für W2 sind P1 (Checkbox + Bestätigungsdialog) und die phased Strategie mit `OPTION_A — WARN_AND_DISCLOSE` genehmigt; W2-Implementierung bleibt `REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`; W3–W5 `NOT_AUTHORIZED`.
5. **Dokumente/Diagramme/externe AI nicht implementiert.** Nur Vertragsmetadaten, keine Adapter; externe AI ist für Target A durch `OD-HR-12` ausgeschlossen; Dokument-/Visualisierungsadapter bleiben P3/Future und benötigen eigene Freigaben.
6. **Zielbild B/C nicht vorhanden.** Mehrbenutzerrollen, Persistenz, gemeinsame Entwürfe, echte Freigaben, Audit, ATS/Recruiting sind vollständig zukünftige Optionen (`OD-HR-02`, `OD-HR-03` offen).

### 3.2 Implementierungs-/Qualitätslücken (innerhalb des vorhandenen lokalen Umfangs)

1. **F05 (editierbare Vorschau) — dokumentierter LOW-Restpunkt.** Bereits in der Safety-Remediation dokumentiert, nicht durch diese Discovery neu bewertet; Disposition offen (`OD-HR-06`).
2. **Back-to-Top/Demo-Reset — mögliche Überdeckung beobachtet, nicht reproduziert.** Kein Produktfix ohne reproduzierbaren Befund; gezielter Test in Wave B (`OD-HR-07`).
3. **Manuelle Screenreader-/Tastatur-/Real-Device-Akzeptanz nicht vollständig.** Automatisierte Chromium-/jsdom-Evidenz vorhanden; manueller Screenreader-Test `NOT_RUN`; keine WCAG-Konformitätsbehauptung.
4. **Heuristische Analysen.** Requirements, New Work, Interview, Redundanz, Approval und Deadline nutzen deterministische Muster; sie können über-/unterblockieren oder False Positives erzeugen. Das ist eine dokumentierte Produktgrenze, kein neuer Sicherheitsbefund.
5. **Kein Production-/Main-Nachweis.** HR ist nicht in `main`/Production; Preview-Evidenz ist kein Production-Test. Main-/Release-Gates siehe [`HR_RELEASE_DEPENDENCIES.md`](HR_RELEASE_DEPENDENCIES.md).
6. **Dokumentationsdrift.** `docs/ROADMAP.md`/`docs/HR_DEVELOPMENT_STATUS.md` beschreiben den HR-Stand teilweise noch über PR #186/758b519c; tatsächlicher Feature-Kopf ist `a88c2f7a…` mit Such-/UX-Features und Evidence-Closure. Diese Roadmap referenziert den geprüften Stand; historische Berichte werden nicht umgeschrieben.

### 3.3 Sicherheits-/Datenschutzbefunde (dokumentiert, nicht neu erfunden)

- **Keine neuen Sicherheitsbefunde** in dieser Discovery. Die vorhandene Safety-Matrix F01/F02/F06/F07/F08/F09/F10/F11/F12 ist behoben/verifiziert; **F05 bleibt als LOW dokumentiert**.
- **UI-Modus ist keine Autorisierung.** Der CAREER/HR-Umschalter und die lokale HR-Shell sind reine UI-Präferenzen; es gibt keine serverseitige HR-Autorisierung, weil es keinen HR-Backend-Pfad gibt.
- **Remote-/Production-Sicherheitsresiduals** (RIS cross-user isolation, remote at-rest encryption, deployed TLS, production security acceptance) bleiben laut R05-Paket unverändert `UNKNOWN`/`NOT GRANTED` und werden durch dieses Dokument nicht umklassifiziert.
- **Freitext-/PII-Risiko:** Nutzerautorierter Freitext (Job, Kommunikation, Prozess) kann sensible/personenbezogene Daten enthalten; es gibt keine serverseitige Löschung/Verschlüsselung/Audit in Target A. Kommunikations-Platzhalterwerte werden bewusst nicht in der Suche indexiert; Data Workspace zeigt nur lokale Vorschau ohne Export.
- **Zukünftige B/C-Entscheidungen** benötigen eigene Rechtsgrundlage, DSFA, Rollen-/Rechte-/Mandantenmodell, Aufbewahrungs-/Löschkonzept und Sicherheitsprüfung; keine automatische Freigabe aus dieser Roadmap.

### 3.4 Offene Produktentscheidungen

| ID | Entscheidung | Status | Empfehlung |
| --- | --- | --- | --- |
| `OD-HR-01` | Target A Local HR Assistant bestätigen | `APPROVED` (2026-12-31) | `A_LOCAL_HR_ASSISTANT`; Wave A durch separate `OD-HR-WAVE-A-ACCEPTANCE-01` `OWNER_ACCEPTED` (2026-12-31) |
| `OD-HR-02` | Target B Team Workspace weiterverfolgen | `PENDING_OWNER` | Vorläufig zurückstellen; optional dokumentieren |
| `OD-HR-03` | Target C Recruiting/ATS | `PENDING_OWNER` | Als nicht autorisierte Langfristoption bestätigen |
| `OD-HR-04` | HR-Settings-Platzhalter | `PENDING_OWNER` | Platzhalter belassen und Text klären |
| `OD-HR-05` | In-Memory-only-Grenze | `APPROVED` (2026-12-31) | `IN_MEMORY_ONLY_FOR_TARGET_A`; Persistenz nur als separates B-Projekt |
| `OD-HR-06` | F05 LOW | `PENDING_OWNER` | In Wave B gezielt reproduzieren/bewerten; kein Fix ohne Befund |
| `OD-HR-07` | Back-to-Top/Demo-Reset + Reset-Abgrenzung | `PENDING_OWNER` | Gezielter Reproduktionstest in Wave B; kein Layoutfix ohne Befund |
| `OD-HR-08` | MOCEF-Vertrag/Export/Import Scope | `APPROVED` (2026-12-31) — `APPROVED_SCOPE_REFINEMENT` | Vertrag bleibt `DRAFT_UNPUBLISHED`; interne deterministische In-Memory-Bibliotheksfunktionen nur nach separater Wellenfreigabe; user-facing Export/Import/Download/Apply/Konflikte/Veröffentlichung nur mit eigenen Freigaben |
| `OD-HR-09` | Versions-/Release-Fahrzeug | `PENDING_OWNER` | Keine Festlegung; 2.18.0-Preview ist keine Aufnahmefreigabe |
| `OD-HR-10` | R05 Reviewer/Ziel | `PENDING_OWNER` | Unabhängige Reviewperson benennen; Ziel unverändert 368672c9 |
| `OD-HR-11` | Integration/main/Production | `PENDING_OWNER` | Jetzt nicht autorisieren; nach R05/Review separat entscheiden |
| `OD-HR-12` | AI-Grenze | `APPROVED` (2026-12-31) | `EXISTING_DETERMINISTIC_ANALYSIS_ONLY`; keine externen AI-Aufrufe/zusätzliche AI-Abrechnung |

Vollständige Optionen/Empfehlungen/Blockierwirkungen: [`HR_OWNER_DECISIONS.json`](HR_OWNER_DECISIONS.json) und [`HR_OWNER_DECISION_MATRIX.md`](HR_OWNER_DECISION_MATRIX.md).

## 4. Priorisierte Gap-Schließung für Zielbild A

| Reihenfolge | Vorhaben | Zugehörige Gaps/Entscheidungen | Prio | Aufwand | Wave |
| --- | --- | --- | --- | --- | --- |
| 1 | Zielbild A/In-Memory/deterministische Analyse bestätigt; Wave-A-Spezifikation erstellt und durch Owner angenommen (`WAVE_A: OWNER_ACCEPTED`); Findings/Residuals und OD-HR-04 weiter offen | OD-HR-01/05/12 APPROVED; OD-HR-WAVE-A-ACCEPTANCE-01 APPROVED; OD-HR-04 PENDING_OWNER | P0 | S | A |
| 2 | F05 und Back-to-Top/Demo-Reset gezielt prüfen; manuelle A11y-Prüfung ergänzen | UX-HR-01/02/03 | P1/P2 | S | B |
| 3 | Einstellungen-Text/Demo-Reset-Abgrenzung klären; keine unnötige Feature-Erweiterung | OD-HR-04/07 | P2 | S | B |
| 4 | R05-/Review-/Integrations-/Versionsgate vorbereiten und separat entscheiden | OD-HR-09/10/11 | P0 | S | C |
| 5 | Erst danach: optionale B-/C-/Integrationsplanung; MOCEF-Strategie Option A genehmigt, W1 umgesetzt/akzeptiert mit Residuals, W2-Strategie/Privacy P1/Option A genehmigt, W2-Implementierung separat ausstehend | OD-HR-02/03; OD-HR-08 APPROVED_SCOPE_REFINEMENT; OD-HR-MOCEF-W1-ACCEPTANCE APPROVED_WITH_RESIDUALS; OD-HR-MOCEF-W2-OWNER-APPROVAL-01 APPROVED | P3 | XL | D/E/F |

## 5. Abgrenzung

- **R05:** unverändert `WAITING_FOR_OWNER`, 0/42, Reviewer `UNASSIGNED`, Ziel `368672c941757c622619c4a97632d0237239af7d`. Keine Gap-Schließung in dieser Roadmap ändert R05.
- **Keine Produktänderung:** Gap-Analyse ist Planung; alle Umsetzungen benötigen separate Freigaben.
- **Keine Release-Freigabe:** Die Roadmap enthält keine automatische Release-Freigabe; main/Production bleiben unverändert.
