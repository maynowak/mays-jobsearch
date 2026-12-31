# HR-Architektur & Wiederverwendung

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `OWNER_DECISIONS_AND_WAVE_A` |
| Ausführungsmodus | `CONTROLLED_DOCUMENTATION_ONLY` (Architekturanalyse aus Discovery-Baseline) |
| Datum | 2026-12-31 |
| Baseline | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Owner-Status | `OD-HR-01` APPROVED (`A_LOCAL_HR_ASSISTANT`), `OD-HR-05` APPROVED (`IN_MEMORY_ONLY_FOR_TARGET_A`), `OD-HR-12` APPROVED (`EXISTING_DETERMINISTIC_ANALYSIS_ONLY`) |
| Architekturprinzipien | `REUSE_FIRST`, `NO_DUPLICATE_SERVICES`, `NO_PARALLEL_AUTH_SYSTEM`, `NO_UNAUTHORIZED_RIS_EXTENSION`, `NO_UNCONTROLLED_PERSISTENCE`, `NO_UNNECESSARY_API_COSTS` |

> **Planungsgrenze:** Dieses Dokument beschreibt Wiederverwendung und Architekturvarianten. Es implementiert keine Architektur und autorisiert weder Persistenz noch Backend, RIS-Erweiterung, AWS/Terraform oder Produktcode.

## 1. Ist-Architektur des HR-Arbeitsbereichs (lokal)

```text
App.tsx (workspaceMode: CAREER | HR, In-Memory; Reset bei Identitätswechsel)
  └─ DashboardV2
       ├─ WorkspaceModeSection (Career-Einstellungen)
       ├─ Career-Bereiche (hidden/inert im HR-Modus; Career-Overlays nicht gerendert)
       └─ HrWorkspaceShell (lazy gemountet, Key = Identität/Demo/anonym)
            ├─ HrWorkspaceSearch (Suchindex aus aktuellem State)
            ├─ Navigation/Schnellzugriffe/Compact-Wide/Back-to-Top
            └─ Module (alle React-In-Memory):
                 HrDemoOverview, HrJobDescriptionWorkspace + HrWorkIntelligencePanel,
                 HrRequirementsCockpit + HrInterviewWorkspace,
                 HrProcessWorkspace (+ Redundanz, Approval, Deadline, Bureaucracy),
                 HrCommunicationWorkspace, HrDataWorkspace
```

**Datenfluss:** Alle Nutzereingaben und abgeleiteten Analysen leben in React-State/`useMemo` der Shell und ihrer Kinder. `hrWorkspaceData` erzeugt daraus ein lokales MOCEF-förmiges Read-Model für Data Exchange. Es gibt keinen HR-API-Aufruf, kein HR-Repository, keine HR-Datenbank, keine HR-Datei und keine HR-Storage-Schlüssel. Einziger persistenter UI-Wert im Umfeld ist die bestehende Sprachpräferenz `mj-lang`; der CAREER/HR-Modus selbst wird nicht gespeichert.

**Schichten:**

- **Verträge/Typen:** `src/lib/hrAlphaContracts.ts`, `src/lib/hrExpansionContracts.ts`, `src/lib/mocef/hr/types.ts`.
- **Deterministische Analyse:** `hrJobDescriptionAnalysis`, `hrWorkIntelligence`, `hrRequirementsAnalysis`, `hrInterviewAssistant`, `hrProcessAnalysis`, `hrProcessRedundancy`, `hrApprovalWorkflow`, `hrDeadlineIntelligence`, `hrBureaucracyDashboard`, `hrCommunicationTemplates`, `hrSearchIndex`.
- **UI:** `HrWorkspaceShell` + Module/Komponenten; gemeinsame Primitives `ui/Card`, `ui/Badge`, `ui/Button`, `ui/DashboardNavigation`, `HighlightedText`, `FieldClear`, `useAccessibleDialog`, `useLang`/`i18n.tsx`, `styles.css`.
- **Workspace-Isolation:** `workspaceMode.ts`, `WorkspaceModeSection.tsx`, `DashboardV2.tsx`, Identitäts-Keying in `App.tsx` / `DashboardV2AuthenticatedPreview`.
- **MOCEF-Grenze:** Eigener HR-Namensraum (`mays.hr-workspace-exchange`), getrennt von `mays.application-exchange` und `mays.career-context`; `validator.ts`/`serializer.ts`/`fixtures.ts` sind reine Bibliothek, Schema-Registry ist unpubliziert.

## 2. Wiederverwendbare Bausteine

| Baustein | Vorhandene Quelle | Wiederverwendung in A | In B/C (nur nach Freigabe) | Einschränkungen |
| --- | --- | --- | --- | --- |
| Workspace-Modus/Isolation | `src/lib/workspaceMode.ts`, `WorkspaceModeSection.tsx`, `DashboardV2.tsx`, `App.tsx` | **REUSE** unverändert | **ADAPT** für Rollen/Organisationen nur mit eigenem Autorisierungsmodell | UI-Modus ist keine Autorisierung; Identitäts-Keying nur Client-Grenze |
| HR-Shell/Navigation | `HrWorkspaceShell.tsx`, `hrNavigation.ts` | **REUSE** | **ADAPT** für neue Module/Rollenansichten | Sieben feste Bereiche; keine URL-Deep-Links |
| HR-Module/Contracts | `Hr*`-Komponenten, `hrAlphaContracts.ts`, `hrExpansionContracts.ts` | **REUSE** (lokale Assistenz) | **REUSE/ADAPT** als UI-/Analysebausteine; Datenmodell B/C separat | Kein Persistenz-/Servermodell |
| Deterministische Analyzer | `src/lib/hr*.ts` | **REUSE** | **REUSE** als reine Prüflogik, sofern fachlich freigegeben | Heuristisch, keine Rechts-/Semantikgarantie |
| UI-Primitives/Design-Tokens | `ui/Card`, `ui/Badge`, `ui/Button`, `DashboardNavigation`, `HighlightedText`, CSS | **REUSE** | **REUSE** | Kein neues Designsystem nötig |
| Dialog-/Fokus-Hook | `useAccessibleDialog.ts` | **REUSE** | **REUSE** | Keine vollständige WCAG-Zertifizierung |
| i18n DE/EN | `i18n.tsx`, `useLang` | **REUSE** | **ADAPT** für neue Rollen-/Teamtexte | Dynamische Inhalte/Labels pflegen |
| Tests/Evidence | Vitest/jsdom, Playwright/Chromium-E2E, Evidence-Closure-Struktur | **REUSE** | **REUSE** mit neuen Integrations-/Security-Tests | Keine unnötigen Voll-Läufe |
| Identität/Auth | bestehende OIDC/Cognito-Integration (`authIdentity`, App-Session) | **NICHT ERFORDERLICH** für lokales A; Identity-Key nur für Reset/Isolation | **REUSE** bestehende Auth; **NO PARALLEL AUTH** | Keine Rollen-/Mandantenautorisierung in HR vorhanden |
| Persistenz/API |—| **NICHT VERWENDEN** in A | **SEPARATE NEUE ARCHITEKTUR** nur nach Freigabe | Keine HR-Persistenz, kein RIS-Apply, keine RIS-Erweiterung ohne Auftrag |
| Career-MOCEF/ApplicationRepository | `src/lib/mocef/*`, Application-Persistenz | **NICHT FÜR HR-SEMANTIK WIEDERVERWENDEN** | Nur Low-Level-JSON-/Serializer-Muster nach Vertragsprüfung | HR hat eigenen Vertrag; ApplicationV1/Apply bleibt tabu |
| PDF/Dokument | CV-builder PDF-Export | **NICHT ALS HR-GENERATOR WIEDERVERWENDEN** | Möglicher technischer Baustein nach separater Prüfung | CV-spezifische Semantik; HR-Formatentscheidung offen |
| Externe AI-Dienste | — | **NICHT VERWENDEN** | Nur separate Freigabe/Consent/Kosten/Sicherheit | Target A deterministisch lokal |

## 3. Architektur Zielbild A — Empfehlung

**Empfehlung:** Bestehende React-/In-Memory-Architektur innerhalb von Mays Jobsearch beibehalten; keine neue Service-, Persistenz- oder Backend-Schicht einführen. Die bestehende lokale HR-Shell als klar gekapselten UI-/Analysebereich weiterverwenden; Qualitätsarbeit (Wave B) nur gezielt nach Befund.

**Begründung:**

- Erfüllt die Target-A-Grenzen (lokal, flüchtig, deterministisch, keine externen Kosten).
- Maximale Wiederverwendung von Komponenten, Contracts, Tests, i18n und Governance.
- Keine RIS-/AWS-/Cognito-/Terraform-Änderung und kein neues Vertrauensmodell nötig.
- Geringste Komplexität und kein Risiko einer unautorisierten Datenhaltung.

**Technische Leitlinien für A:**

1. Keine Speicherung von HR-Daten in localStorage/sessionStorage/Cookies/IndexedDB/URLs; keine HR-API-Aufrufe; keine externen AI-Calls.
2. CAREER bleibt sicherer Standard; UI-Modus darf nie als Autorisierung interpretiert werden.
3. Safety-Filter bleiben fail-closed; jede Änderung an Interviewfragen/Agenda bleibt an bestehende Eligibility gebunden; keine automatische Bewertung/Rangliste.
4. Mutationen nur über explizite Nutzerbestätigung; Quell-/Herkunftsanzeigen erhalten; keine automatische Kommunikation/Freigabe.
5. Keine Career-Daten im HR-Modus; Identity-Wechsel remountet HR-State; Career-Overlays bleiben im HR-Modus ungerendert.
6. `Demo zurücksetzen` bleibt lokal auf die HR-Übersicht begrenzt; kein Eingriff in globalen Demo-Modus.

## 4. Architekturvariante Zielbild B — HR Team Workspace (optional, nicht autorisiert)

Falls B später geplant wird, sind mindestens folgende Bausteine separat zu entwerfen: Identitäts-/Rollen-/Organisationsmodell, Mandantentrennung, persistentes Datenmodell mit Aufbewahrung/Löschung, Audit-Trail, Aufgaben-/Statusmodell, echte Freigabe-/Benachrichtigungsprozesse, Betriebs-/Backup-Konzept und Recht/Compliance (inkl. arbeitsrechtlicher Beteiligung). **Keine dieser Komponenten ist durch Target A bereits implementiert.**

| Variante | Beschreibung | Bewertung |
| --- | --- | --- |
| `B1` — Separater HR-Dienst/Store mit bestehender Identität | Eigene HR-Domäne/API/DB hinter bestehender Identität; Rollen/Mandantenfähigkeit explizit; UI-Shell wiederverwendet | **Empfohlene Richtung, falls B freigegeben wird**; keine RIS-Semantik, klare Grenze, aber eigener Sicherheits-/Datenschutz-/Betriebsaufwand |
| `B2` — Erweiterung bestehender Career-/RIS-Persistenz | HR-Daten an bestehende RIS-/Profile/Auth-Modelle anhängen | **Nicht empfohlen / nicht autorisiert**; RIS-Freeze, andere Domänen-/Consent-Semantik; würde expliziten RIS-Auftrag und Vertragsänderung erfordern |
| `B3` — Lokaler Export/Import ohne Server | Dateibasierter Austausch zwischen Nutzern | Nur als Teil von E nach separater Prüfung; erfüllt kein Team-/Rollen-/Audit-Ziel und birgt Datenabflussrisiken |

**Nicht verhandelbare B-Leitplanken (nur Planung):** keine parallele Authentifizierung; keine RIS-Änderung ohne ausdrückliche Freigabe; keine unkontrollierte Persistenz; technische Autorisierung serverseitig, nicht über UI-Sichtbarkeit; Datenschutz-/Aufbewahrungs-/Löschkonzept vor Implementierung; menschliche Freigabe vor externer Wirkung; `ALLOW_EXTRA_BILLING=false` und keine unnötigen API-Kosten.

## 5. Architektur Zielbild C — Recruiting/ATS (Future Option, nicht autorisiert)

Zielbild C würde eine eigenständige Mehrbenutzer-/Mandantenplattform mit Bewerberdaten, Recruiting-Pipeline, Kommunikations-/Terminmanagement, ATS-/HRIS-Integrationen und operativen Workflows erfordern. Sie darf **nicht** aus ApplicationRepository/MOCEF-Apply-Semantik abgeleitet werden. Wiederverwendbar wären allenfalls allgemeine UI-/Design-System-/Auth-/Test-/Governance-Bausteine nach Prüfung. Rechtsgrundlage, DSFA, Sicherheitsarchitektur, Betriebsmodell, Rollen/Rechte, Aufbewahrung/Löschung und ethische Leitplanken (keine automatische Bewerberbewertung, menschliche Letztentscheidung) sind vor jeder Planung separat zu klären. Keine Implementierung, kein Budget, kein Termin.

## 6. Migrations-/Reifepfad

`A (lokal, In-Memory) → Qualitäts-/Release-Gates (B/C? nein: Wave B/C) → separate B-Planung (Wave D) → optionale Integrationen (Wave E) → optionale ATS-Erweiterung (Wave F)`

Jeder Übergang benötigt eine explizite Owner-Entscheidung, ein eigenes Sicherheits-/Datenschutz-Review und eine belastbare Architektur-/Aufwandsschätzung. Es gibt keinen automatischen Übergang von A zu B oder C und keine automatische Veröffentlichung.

## 7. Wiederverwendungs-Entscheidungsbaum (Kurzform)

- Braucht die Funktion **externe Wirkung/Persistenz**? → Nein: Target A, lokal bleiben. Ja: Wave D/E/F, separate Freigabe.
- Braucht sie **Personendaten/Scoring**? → In Target A ausgeschlossen; jede spätere Bewerberverarbeitung nur unter C/D mit Recht/Sicherheit.
- Kann sie **deterministisch lokal** mit bestehenden UI-/Contract-Bausteinen gelöst werden? → REUSE.
- Würde sie **RIS/Auth/Storage** ändern? → Stopp, kein stillschweigender Umbau; nur separater Auftrag.
