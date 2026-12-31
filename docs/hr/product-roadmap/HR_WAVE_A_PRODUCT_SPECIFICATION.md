# Wave A — Verbindliche Produktspezifikation: Local HR Assistant

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `OWNER_DECISIONS_AND_WAVE_A` |
| Ausführungsmodus | `CONTROLLED_DOCUMENTATION_ONLY` |
| Commander / Modell | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash) |
| Datum | 2026-12-31 |
| Wave-A-Status | **`OWNER_ACCEPTED`** — `OD-HR-WAVE-A-ACCEPTANCE-01` (`ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31); `WA_AC 18/18 PASS`, 0 FAIL, 0 NOT_VERIFIED, 0 blockierende Findings |
| Produktziel | `A_LOCAL_HR_ASSISTANT` — durch `OD-HR-01` **APPROVED** |
| Datenmodell | `IN_MEMORY_ONLY_FOR_TARGET_A` — durch `OD-HR-05` **APPROVED** |
| Analyse-/AI-Modell | `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` — durch `OD-HR-12` **APPROVED**; `external_ai_calls: false`; `additional_ai_billing: false` |
| Geprüfte Baseline | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Feature-Inventar | [`HR_FEATURE_INVENTORY.json`](HR_FEATURE_INVENTORY.json) — **unveränderte Klassifikation** (24 Einträge; 14/2/1/1/3/3/0) |
| Implementierungsstatus | `NOT_AUTHORIZED` — Wave A ist Produktdefinition, keine Entwicklungsfreigabe |
| Wave B–F | `PLANNED_NOT_AUTHORIZED` — unverändert nicht autorisiert |
| R05 | `WAITING_FOR_OWNER` — 0/42, Reviewer `UNASSIGNED`, Ziel `368672c941757c622619c4a97632d0237239af7d` unverändert |
| Main / Release | `main` unverändert (`5ad627ea…`, 2.17.5); `RELEASE = NOT_AUTHORIZED`; kein Push, Merge, Tag oder Deployment |

> **Verbindlichkeitsgrenze:** Diese Spezifikation fixiert ausschließlich den Produktumfang und die Akzeptanzkriterien von Zielbild A. Sie autorisiert **keine** Produktänderung, keine Implementierung, keinen Push, keinen Merge, kein Release, kein Tag, kein Deployment und keine RIS-/AWS-/Backend-Erweiterung. Die Feature-Klassifikation in `HR_FEATURE_INVENTORY.json` bleibt unverändert; bestehende Lücken werden nicht als erledigt umetikettiert.

## 1. Owner-Entscheidungen und Evidenz

### 1.1 Verbindliche Owner-Evidenz

**Quelle:** Owner-Direktive `M-HR-PRODUCT-ROADMAP-01 — Owner Decisions & Wave A — Product Definition`, Phase `OWNER_DECISIONS_AND_WAVE_A`, Datum **2026-12-31**.

```yaml
OD-HR-01:
  status: APPROVED
  decision: A_LOCAL_HR_ASSISTANT

OD-HR-05:
  status: APPROVED
  decision: IN_MEMORY_ONLY_FOR_TARGET_A

OD-HR-12:
  status: APPROVED
  decision: EXISTING_DETERMINISTIC_ANALYSIS_ONLY
  external_ai_calls: false
  additional_ai_billing: false
```

**Weitere Entscheidungen:** `OD-HR-02`, `OD-HR-03`, `OD-HR-04`, `OD-HR-06`, `OD-HR-07`, `OD-HR-08`, `OD-HR-09`, `OD-HR-10`, `OD-HR-11` bleiben ausdrücklich `PENDING_OWNER`. Es gibt keine stillschweigende Zustimmung zu diesen Entscheidungen.

**Maschinenlesbare Dokumentation:** [`HR_OWNER_DECISIONS.json`](HR_OWNER_DECISIONS.json), [`HR_OWNER_DECISION_MATRIX.md`](HR_OWNER_DECISION_MATRIX.md).

### 1.2 Technische und organisatorische Grenzen (verbindlich für diese Phase)

| Grenze | Wert |
| --- | --- |
| `MAX_CONCURRENT_WORKSTREAMS` | `2` |
| `ALLOW_EXTRA_BILLING` | `false` |
| `PRODUCT_CODE_CHANGES` | `false` |
| `NEW_BACKEND` | `false` |
| `RIS_EXTENSION` | `false` |
| `AWS_OPERATIONS` | `false` |
| `LOCAL_DOCUMENTATION_CHANGES` | `true` |
| `GIT_PUSH` / `MERGE` / `RELEASE` / `TAG` / `PRODUCTION_DEPLOYMENT` | `false` |
| `R05_STATUS` / `R05_TARGET_CHANGE` | `WAITING_FOR_OWNER` / `false` |

## 2. Produktdefinition — Was Zielbild A ist

### 2.1 Positionierung

**Mays Jobsearch — Local HR Assistant** ist ein lokaler, deterministischer Vorbereitungs- und Denkassistent für HR-Fachkräfte und kleine Recruiting-/Personalteams. Er hilft, Stellenentwürfe zu schärfen, Anforderungen zu prüfen, Interview- und Prozessvorbereitung zu strukturieren, Kommunikationsvorlagen zu formulieren, Inhalte im lokalen Arbeitsstand zu finden und eine lokale Datenvorschau zu nutzen.

**Nicht-positionierung:** kein Recruiting-/ATS-System, keine Bewerberdatenbank, keine Kandidatenrangliste, kein automatisches Scoring, kein „KI-Recruiting“, kein Nachrichtenversand, kein Freigabe-Workflow, kein HR-Backend, kein Compliance-/Rechtsprodukt und kein Ersatz für menschliche oder rechtliche Prüfung.

### 2.2 Zielnutzer und Nutzungsfälle

| Zielgruppe / Kontext | Kernaufgabe in Target A | Erwarteter Nutzen |
| --- | --- | --- |
| HR-Fachkraft / Recruiter:in in Vorbereitung | Stellenbeschreibung und Anforderungen lokal entwerfen, auf Unklarheiten prüfen, Interviewfragen vorbereiten | Strukturiertere Vorbereitung ohne externe Datenübertragung |
| Kleines HR-Team / Geschäftsführung ohne HR-System | Prozessschritte, Freigabebedarf, Fristen und Redundanzpotenziale lokal durchdenken | Transparente Diskussionsgrundlage; Entscheidung bleibt beim Menschen |
| Kommunikationsvorbereitung | Vorlagen für Bestätigung, Einladung, Status, Absage, interne Koordination lokal formulieren und prüfen | Weniger Formulierungsaufwand; keine automatische Außenwirkung |
| Qualitäts-/Onboarding-Demo | Synthetische HR-Übersicht und lokale Suche kennenlernen | Verständnis der Grenzen; keine echten HR-/Bewerberdaten |

### 2.3 Value Proposition

„HR-Vorbereitung strukturieren und prüfen — lokal im Browser, ohne Persistenz, ohne externe KI und ohne automatische Entscheidung über Menschen.“

### 2.4 Produktprinzipien

1. **Mensch entscheidet.** Alle Analysehinweise, Fragen, Vorschläge und Vorlagen sind Prüfmaterial; Änderungen und Nutzung erfolgen durch den Menschen.
2. **Local & In-Memory only.** Keine dauerhafte Speicherung, keine Server-Synchronisation, keine HR-API, keine Cookies/URL-Speicherung.
3. **Deterministische, vorhandene Analyse.** Ausschließlich bestehende regelbasierte HR-Funktionen; keine externen AI-/LLM-Aufrufe, keine zusätzlichen AI-Kosten.
4. **Fail-Safe & explizite Bestätigung.** Safety-Filter blockieren sensible Interviewkriterien fail-closed; Änderungen an Entwürfen/Analysen/Vorschlägen erfordern Bestätigung; Pflichtfreigaben werden nie automatisch entfernt.
5. **Wiederverwendung.** Bestehende HR-Shell, Contracts, UI-Primitives, i18n, Dialog-/Fokusmuster und Tests werden genutzt; keine neue Persistenz-/Service-Schicht in Target A.
6. **Ehrliche Grenzen.** Keine Production-, Rechts-, Compliance- oder Persistenzbehauptung; synthetische Daten, Teilfunktionen und Platzhalter sind sichtbar gekennzeichnet.

## 3. Erlaubter Zielumfang (verbindlich)

Die folgenden Fähigkeiten bilden den **erlaubten Target-A-Umfang** (bestehende Implementierungsstände unverändert gemäß Inventar). Ob eine Fähigkeit bereits `IMPLEMENTED_AND_TESTED`, `IMPLEMENTED_PARTIAL`, `LOCAL_DEMO_ONLY` oder `UI_PLACEHOLDER` ist, richtet sich weiterhin nach [`HR_FEATURE_INVENTORY.json`](HR_FEATURE_INVENTORY.json); die Klassifikation wird durch Wave A nicht geändert.

| Bereich | Feature-IDs | Erlaubter Umfang in Target A | Klar gekennzeichnete Grenze |
| --- | --- | --- | --- |
| Arbeitsbereich & Navigation | `HR-WM-01`, `HR-NAV-01`, `HR-OVERVIEW-01` | CAREER/HR-Umschalter (UI-Präferenz), HR-Shell, 7 Bereiche, Schnellnavigation, Compact/Wide, synthetische Übersicht | Keine Autorisierung/Rollen; CAREER bleibt Fail-Safe; Übersicht synthetisch/demo-only; keine Persistenz |
| Lokale Stellenentwürfe & Anforderungsanalysen | `HR-JOB-01`, `HR-REQ-01`, `HR-WORK-01` | Stellenbeschreibungs-Editor mit Live-Prüfung/Vorschau, Requirements Intelligence mit Review-Korrekturen, New Work Intelligence für 8 Arbeitsdimensionen | Nur lokale In-Memory-Drafts; deterministische Regeln; keine HR-Systemdaten, keine Persistenz, keine Rechts-/Semantikgarantie |
| Interview- und Prozessvorbereitung | `HR-INT-01`, `HR-INT-SAFE-01`, `HR-PROC-01`, `HR-RED-01`, `HR-APPR-01`, `HR-DEAD-01`, `HR-BUR-01` | Deterministischer Interviewplan/Agenda, Safety-Eligibility, Prozess-/Redundanz-/Approval-Analyse, Fristenanalyse, abgeleitetes Dashboard als lokale Vorbereitung | Keine Kandidatenbewertung/Rangliste/Scoring; keine echten Freigaben/Versand/Kalender/Benachrichtigungen; Hinweise sind Potenzial/Heuristik; keine gemessenen Einsparungen |
| Kommunikationsvorlagen | `HR-COMM-01` | 7 DE/EN-Vorlagen, Platzhaltervalidierung, unabhängige lokale Drafts, Vorschau, lokales Kopieren | Kein E-Mail-/Messenger-Versand; kein CRM/ATS; keine Persistenz; Nutzer muss Inhalte menschlich prüfen |
| HR-Suche & lokale Datenvorschau | `HR-SEARCH-01`, `HR-DATA-01`, `HR-MOCEF-01` | Suche über 11 lokale HR-Bereiche; Read-only-Vorschau von 9 MOCEF-HR-Kategorien im Datenarbeitsbereich; MOCEF-Vertrag/Validator nur als Draft-Bibliothek | Suche ohne Data Exchange/Settings/Platzhalterwerte, ohne Netz/Storage; Datenbereich ohne Export/Import/Apply; MOCEF-Registry unpubliziert, kein Produktworkflow |
| Vorhandene regelbasierte Analysefunktionen | alle deterministischen `hr*.ts`-Analyzer | Bestehende Regeln für Stellenprüfung, Anforderungen, Arbeitsdimensionen, Interview, Safety, Prozess, Redundanz, Approval, Deadlines, Dashboard, Kommunikation, Suche | Keine externen AI-/LLM-Dienste; keine neuen Analyse-Provider; keine Erfindung von Fakten oder Personenbewertungen; keine neuen Kosten |

**Nicht zum Target-A-Umfang gehörende, aber inventarisierte Punkte:**

- `HR-SETTINGS-01` bleibt `UI_PLACEHOLDER`; `OD-HR-04` ist offen.
- `HR-MOCEF-01`/`HR-DATA-01` bleiben `IMPLEMENTED_PARTIAL`; Export/Import/Apply/Redaktion/Konfliktlösung sind nicht freigegeben (`OD-HR-08` offen).
- `HR-DOC-01`, `HR-VIZ-01`, `HR-AI-01` bleiben `DOCUMENTED_ONLY`; keine Adapter/Generatoren/Renderer/externen AI-Pfade.
- `HR-BACKEND-01`, `HR-COLLAB-01`, `HR-ATS-01` bleiben `NOT_IMPLEMENTED` und gehören zu B/C.

## 4. Ausdrücklich nicht autorisierter Umfang

### 4.1 Owner-Ausschlüsse (verbindlich)

- **Keine persistente HR-Datenbank / keine HR-Datenpersistenz** — `OD-HR-05` bestätigt In-Memory-only.
- **Keine neuen HR-Backend-Dienste / keine HR-API**.
- **Keine externen KI-Aufrufe / keine zusätzliche AI-Abrechnung** — `OD-HR-12`, `external_ai_calls: false`, `additional_ai_billing: false`.
- **Keine produktiven Bewerberakten**, keine Kandidatenranklisten, kein automatisches Scoring, keine automatische Personenbewertung oder -auswahl.
- **Kein tatsächlicher Nachrichtenversand** (E-Mail, Messenger, SMS, Einladungen).
- **Keine ATS- oder RIS-Erweiterungen**; keine RIS-Schreibzugriffe/API-/Schema-/Consent-Änderungen.

### 4.2 Weitere Target-A-Ausschlüsse

- Keine tatsächlichen Freigabe-/Versandprozesse, keine Freigabeerteilung, keine Kandidatenkommunikation nach außen.
- Keine echte Kalender-/Benachrichtigungsplanung, keine Hintergrundjobs, keine Systemuhr-Abhängigkeit in der Analyse.
- Keine Persistenz in `localStorage`, `sessionStorage`, Cookies, IndexedDB, URL-Parametern oder Server; nur die bestehende allgemeine UI-Sprachpräferenz `mj-lang` ist zu unterscheiden und enthält keine HR-Daten.
- Keine HR-Datei-Exporte/Importe, kein MOCEF-Export/Import/Apply, keine HR-Dokumentgenerierung, kein Diagramm-Renderer, kein AI-Transportadapter.
- Keine produktive HR-System-, CRM-, ATS-, Kommunikations- oder Kalenderintegration.
- Keine neuen kostenpflichtigen Dienste oder Abhängigkeiten; `ALLOW_EXTRA_BILLING=false`.
- Keine Rechts-, Compliance-, Diskriminierungsfreiheits- oder Barrierefreiheitsgarantie; die Safety-Regeln sind unterstützende, menschlich zu prüfende Heuristiken.

## 5. Verbindliche Produktregeln und Schutzgrenzen

### 5.1 Lebensdauer und Isolation

- HR-Daten leben ausschließlich im React-In-Memory-Zustand des jeweiligen Tabs. Reload, Unmount, Logout oder Identitätswechsel können Entwürfe verlieren.
- Der CAREER/HR-Modus ist eine **UI-Präferenz**, keine Autorisierung, Rolle oder Mandantenzuordnung. CAREER ist der sichere Standard.
- Die HR-Shell wird erst bei Auswahl gemountet; Identitätswechsel remountet/bereinigt den Zustand; Career-Overlays werden im HR-Modus nicht gerendert.
- Bei Verlassen/Identitätswechsel werden keine HR-Daten in Career-Repositorys, RIS oder MOCEF-Apply übertragen.

### 5.2 Deterministische Analyse und Safety

- Alle Analysen sind lokal und deterministisch auf Basis der eingegebenen/aktuellen Drafts; es gibt keine externe AI-/LLM-Anfrage und keine neue Backend-Verarbeitung.
- Safety-Regeln müssen vor der Interviewplanung angewandt werden: `BLOCK` hat Vorrang; `BLOCK`/`REVIEW`-Quellen erzeugen keine Interviewfragen, Agenda-Einträge oder Toggles; `REVIEW` erfordert menschliche Prüfung.
- Bestehende F05-Restpunkte und Sprachmuster-Grenzen werden nicht als gelöst umklassifiziert; die Safety-Funktion ist eine Assistenz, keine Rechtsgarantie.
- Keine Bewertung/Rangliste/Score für Bewerber:innen; keine automatische Entscheidung oder Empfehlung über Personen.

### 5.3 Bestätigung und Transparenz

- Jede Änderung an Quellentexten/Entwürfen/Vorschlägen/Agenda/Kommunikation erfolgt durch explizite Nutzeraktion und Bestätigung; nichts wird automatisch angewendet.
- Redundanz-/Approval-/Deadline-/Dashboard-Hinweise sind als potenzial-/heuristikbasiert zu kennzeichnen; Pflichtfreigaben werden nie entfernt oder abgeschwächt; Schätzungen sind als solche sichtbar.
- Der HR-Übersichts-Reset betrifft nur den lokalen Overview-Snapshot, nicht den globalen Demo-Modus.
- Der Settings-Bereich zeigt weiterhin korrekt an, dass HR-Einstellungen nicht implementiert sind (bis OD-HR-04 anders entscheidet).

### 5.4 Kommunikation und Datenminimierung

- Kommunikationsvorlagen sind lokale Entwurfshilfen; kein Versand, keine automatische Außenwirkung. Platzhalterwerte können personenbezogene Daten enthalten und werden nicht in der HR-Suche indexiert.
- Nutzer können in Freitext versehentlich sensible/personenbezogene Daten eingeben; es gibt keine serverseitige Lösch-, Verschlüsselungs- oder Audit-Funktion, weil kein Server existiert. Hinweise auf lokale Lebensdauer sind sichtbar zu halten.
- Synthetische Demo-Daten bleiben als synthetisch gekennzeichnet; keine echten HR-/Bewerberdaten in Fixtures oder Evidence.

## 6. Akzeptanzkriterien für den lokalen HR-Assistenten

Die folgenden Kriterien sind die verbindlichen Abnahmekriterien für Zielbild A (Wave-A-Produktdefinition). Sie sind **keine** Aufforderung, in dieser Phase Tests erneut auszuführen. Bestehende Evidenz wird referenziert; neue Tests nur in einer separat freigegebenen Wave.

| ID | Akzeptanzkriterium | Nachweis / Prüfweg | Gate |
| --- | --- | --- | --- |
| `WA-AC-01` | Der Produktumfang entspricht exakt den freigegebenen Target-A-Fähigkeiten; nicht autorisierte Fähigkeiten (Persistenz, Backend, externe AI, Bewerberakten, Versand, ATS/RIS) werden weder implementiert noch behauptet. | Abgleich mit `HR_FEATURE_INVENTORY.json` (unveränderte Status) und dieser Spezifikation; Diff-/Doku-Review. | Wave A / jede spätere Freigabe |
| `WA-AC-02` | HR-Daten bleiben In-Memory-only: keine HR-Daten in localStorage/sessionStorage/Cookies/IndexedDB/URL/Server; keine HR-API-Aufrufe; keine externen AI-Aufrufe; keine zusätzlichen AI-Kosten. | Statische Quellprüfung der HR-Pfade + bestehende Browser-Isolationsevidenz (0 zusätzliche Requests, 0 suchbedingte Storage-Schreibvorgänge; `mj-lang` ausgenommen). | Wave A / Wave B |
| `WA-AC-03` | CAREER ist sicherer Standard; HR-Modus ist reine UI-Präferenz; Identitätswechsel/Logout setzt CAREER und HR-State zurück; Career-Overlays sind im HR-Modus nicht sichtbar; Rückkehr zu Career funktioniert ohne Datenleck. | Bestehende Tests `workspaceMode`, `WorkspaceModeSettings`, `DashboardV2.workspaceMode`; Browser-Evidenz `jm-hr-workspace-isolation-acceptance-01.mjs`. | Wave A / Wave B |
| `WA-AC-04` | Flüchtige Lebensdauer ist sichtbar und wahr: Entwürfe gehen bei Reload/Unmount/Identitätswechsel verloren; synthetische Übersicht ist gekennzeichnet; lokaler Demo-Reset betrifft nur den Overview-Snapshot und nicht den globalen Demo-Modus. | Bestehende Komponenten-/E2E-Evidenz (`HrDemoOverview.test.tsx`, `MAYS-HR-DATA-WORKSPACE-02-FUNCTIONAL-ACCEPTANCE.md`, UI-Hinweise). | Wave A / Wave B |
| `WA-AC-05` | Stellenbeschreibungs-Editor unterstützt lokale Entwürfe, Live-Prüfung, Vorschau und explizit bestätigten Ersatz unter Erhalt der Quelle; keine automatische Änderung. | Bestehende Tests `hrJobDescriptionAnalysis.test.ts`, `HrJobDescriptionWorkspace.test.tsx`; Doku-/UI-Review. | Wave A / Wave B |
| `WA-AC-06` | Requirements Intelligence erhält Quellherkunft, kategorisiert Anforderungen, meldet Prüfhinweise/Arbeitsformkonflikte, führt Review-Status und verlangt bei Quelländerung explizite Reanalyse vor Korrekturen; keine Rechts-/Semantikgarantie. | Bestehende Tests `hrRequirementsAnalysis.test.ts`, `HrRequirementsWorkspace.test.tsx`; Quellprüfung. | Wave A / Wave B |
| `WA-AC-07` | New Work Intelligence prüft die vorhandenen 8 Arbeitsdimensionen deterministisch, erfindet keine Arbeitgeberzusagen und übernimmt Text nur nach expliziter Bestätigung in das passende Jobfeld. | Bestehende Tests `hrWorkIntelligence.test.ts`, `HrWorkIntelligencePanel.test.tsx`. | Wave A / Wave B |
| `WA-AC-08` | Interview Assistant erzeugt deterministischen Plan/Agenda mit Quellenbezug; Safety blockiert sensible Quellen fail-closed; aus `BLOCK`/`REVIEW` entstehen keine Fragen/Agenda/Toggles; es gibt kein Scoring/Ranking, keinen Kalender und keinen Versand. | Bestehende Tests `hrInterviewAssistant.test.ts` (168 Tests; 124/124 Matrix), `HrInterviewWorkspace.test.tsx`, Preview-/Safety-Evidenz; Doku-Review. | Wave A / Wave B |
| `WA-AC-09` | Prozess-, Redundanz-, Approval-, Deadline- und Dashboard-Funktionen bleiben lokale Denkhilfen: Hinweise als Potenzial/Heuristik, Pflichtfreigaben unangetastet, explizite Bestätigung/Revalidierung, Schätzungen gekennzeichnet, keine tatsächliche Freigabe-/Kalender-/Benachrichtigungsausführung, keine gemessenen Einsparungen. | Bestehende Tests (`hrProcessAnalysis`, `hrProcessRedundancy`, `hrApprovalWorkflow`, `hrDeadlineIntelligence`, `hrBureaucracyDashboard` inkl. Komponenten); Doku-Review. | Wave A / Wave B |
| `WA-AC-10` | Kommunikationsvorlagen umfassen die 7 DE/EN-Vorlagen mit Validierung und unabhängigen lokalen Drafts; kein Versand; Platzhalterwerte werden nicht in der Suche indexiert; Kopieren nur nach gültiger lokaler Vorlage durch Nutzeraktion. | Bestehende Tests `hrCommunicationTemplates.test.ts`, `HrCommunicationWorkspace.test.tsx`, `HrExpansionLocalization.test.tsx`, `hrSearchIndex.test.ts`. | Wave A / Wave B |
| `WA-AC-11` | HR-Suche deckt die definierten 11 HR-Bereiche gruppiert/gefiltert ab, unterstützt sichere Hervorhebung und Navigation zu Tabs/Disclosures/Feldern, mutiert keine Daten und persistiert/vernetzt nichts; Data Exchange/Settings/Platzhalterwerte bleiben ausgeschlossen. | Bestehende Tests `hrSearchIndex.test.ts`, `HrWorkspaceSearch.test.tsx`, `HrWorkspaceSearchNavigation.test.tsx`; Preview-Evidenz UX01–UX16, Layout L01–L18, responsive 12/12 je Preview. | Wave A / Wave B |
| `WA-AC-12` | Lokaler Datenarbeitsbereich zeigt neun MOCEF-HR-Kategorien read-only als Datasets/Beziehungen/Feldauswahl/Vorschau; kein Export/Import/Apply; MOCEF-v1-Vertrag bleibt Draft/unpubliziert; AI-Metadaten werden nicht ausgeführt; keine Redaktions-/Konfliktlösungsbehauptung. | Bestehende Tests `hrWorkspaceData.test.ts`, `HrWorkspaceNavigation.test.tsx`, `mocef/hr/validator.test.ts` (7/7); Vertragsdoku. | Wave A / Wave B |
| `WA-AC-13` | Der HR-Settings-Bereich bleibt als „nicht implementiert" gekennzeichnet; es werden keine HR-Settings-Funktionen versprochen oder vorgetäuscht, solange OD-HR-04 nicht anders entschieden ist. | Bestehende Navigation-/Placeholder-Tests; UI-Textprüfung. | Wave A / Wave B |
| `WA-AC-14` | Alle sichtbaren HR-Texte sind in DE/EN lokalisiert; keine rohen i18n-Schlüssel; neue Texte nur mit DE/EN-Parität; Quellen bleiben unübersetzt. | Bestehende Lokalisierungs-/Search-/Navigationstests; responsive DE/EN-Matrix 12/12 je Preview. | Wave A / Wave B |
| `WA-AC-15` | Bestehende UX-/A11y-Basis bleibt erhalten: semantische Labels/Regionen, Tastatur-/Fokusführung, Dialoge mit Escape/Fokusmanagement, 44-px-Touch-Ziele, responsive 320–1440 px, DE/EN, reduced motion. Offene Punkte F05, Back-to-Top/Demo-Reset und manueller Screenreader-Test bleiben dokumentiert und werden vor einer Release-Freigabe in separat autorisierter Wave B geprüft; keine WCAG-Konformitätsbehauptung. | Bestehende Preview-Evidenz (L01–L18, UX01–UX16, responsive 12/12) und Tests; `HR_UX_ACCESSIBILITY_REGISTER.md`; Wave-B-Planung. | Wave A / Wave B |
| `WA-AC-16` | Die Feature-Klassifikation bleibt unverändert (24 Einträge: 14/2/1/1/3/3/0); jede Aussage in Doku/Produkt ist auf Implementierung und Evidenz rückführbar; keine erfundenen Tests oder Statusaufwertungen. | Abgleich `HR_FEATURE_INVENTORY.json`/`.md` gegen Baseline; Traceability-Review; Doku-Validierung. | Wave A / jede spätere Änderung |
| `WA-AC-17` | Keine Release-, Produkt-, Main- oder Production-Behauptung: `main` bleibt 2.17.5; R05 bleibt `WAITING_FOR_OWNER`; Version `2.18.0` in Previews ist keine Aufnahmefreigabe; kein Merge/Release/Tag/Deployment ohne separate Owner-Freigabe. | Quell-/Git-/Doku-Prüfung; `HR_RELEASE_DEPENDENCIES.md`; R05-Paket. | Wave A / Wave C + spätere Gates |
| `WA-AC-18` | Offene Entscheidungen bleiben offen: OD-HR-02/03/04/06/07/08/09/10/11 `PENDING_OWNER`; Wave B–F bleiben `PLANNED_NOT_AUTHORIZED`; die drei genehmigten Entscheidungen sind mit Owner-Evidenz dokumentiert; keine stillschweigende Ausweitung. | Abgleich `HR_OWNER_DECISIONS.json`/Matrix; Roadmap-Review; Doku-Validierung. | Wave A |

## 7. Traceability: Feature-Klassifikation (unverändert)

Die vollständige Matrix bleibt unverändert in [`HR_FEATURE_INVENTORY.json`](HR_FEATURE_INVENTORY.json) und [`HR_FEATURE_INVENTORY.md`](HR_FEATURE_INVENTORY.md). Kurzübersicht der Klassifikation:

| Status | Anzahl | Target-A-Behandlung |
| --- | --- | --- |
| `IMPLEMENTED_AND_TESTED` | 14 | Bestehender lokaler Kern; darf als vorhandene lokale Assistenz beschrieben werden, mit den Grenzen dieser Spezifikation |
| `IMPLEMENTED_PARTIAL` | 2 | Datenbereich nur Vorschau, MOCEF nur Draft-Bibliothek; keine Export-/Import-/Apply-Behauptung |
| `LOCAL_DEMO_ONLY` | 1 | HR-Übersicht synthetisch; keine echten HR-Daten |
| `UI_PLACEHOLDER` | 1 | HR-Settings bleiben Platzhalter (OD-HR-04 offen) |
| `DOCUMENTED_ONLY` | 3 | Dokument/Visualisierung/AI nur Vertragsmetadaten; keine Adapter/Generatoren/externen AI-Pfade |
| `NOT_IMPLEMENTED` | 3 | Persistenz/Backend/Team/ATS nicht vorhanden; B/C nicht autorisiert |
| `NOT_VERIFIED` | 0 | Keine unbelegte Aufwertung |

Die detaillierte Zuordnung zu Bereichen/Akzeptanzkriterien erfolgte in Abschnitt 3 und 6; die Feature-Dateien selbst wurden nicht verändert.

## 8. Nicht autorisierte Waves B–F

| Wave | Status | Unveränderte Grenze |
| --- | --- | --- |
| B — Product Quality | `PLANNED_NOT_AUTHORIZED` | Keine gezielten Tests/Korrekturen/F05-/Back-to-Top-Änderungen ohne separate Freigabe |
| C — Release Readiness | `PLANNED_NOT_AUTHORIZED` | Keine R05-Ausführung, kein Merge, kein Release/Tag/Deployment |
| D — Optional Team Workspace | `PLANNED_NOT_AUTHORIZED` | Keine Persistenz/Rollen/Teamfunktionen; OD-HR-02 offen |
| E — Optional Integrations | `PLANNED_NOT_AUTHORIZED` | Keine MOCEF-Export-/Import-/ATS-/Kalender-/Kommunikationsintegration; OD-HR-08 offen |
| F — Optional ATS Expansion | `PLANNED_NOT_AUTHORIZED` | Keine Bewerberakten/Pipeline/ATS; OD-HR-03 offen |

## 9. Offene Punkte und Grenzen (unverändert)

- **OD-HR-02/03/04/06/07/08/09/10/11:** `PENDING_OWNER` — siehe [`HR_OWNER_DECISION_MATRIX.md`](HR_OWNER_DECISION_MATRIX.md).
- **F05 (editierbare Vorschau):** dokumentierter LOW-Restpunkt; Bewertung/Disposition über OD-HR-06 in Wave B.
- **Back-to-Top/Demo-Reset:** `OBSERVED_NOT_REPRODUCED`; gezielter Reproduktionstest über OD-HR-07 in Wave B; kein Fix ohne Befund.
- **Manueller Screenreader/Real-Device-Test:** `NOT_RUN`; keine WCAG-Konformitätsbehauptung.
- **R05:** `WAITING_FOR_OWNER`, 0/42, Reviewer `UNASSIGNED`, Ziel unverändert; keine R05-Abnahme durch Wave A.
- **Release:** `main` 2.17.5, Feature/Integration 2.18.0; `OD-HR-09/10/11` offen; kein Push/Merge/Release/Tag/Deployment.

## 10. Wave-A-Abschluss und nächster Schritt

**Wave-A-Status:** **`OWNER_ACCEPTED`**. Die Produktspezifikation, die genehmigten Entscheidungen und die unveränderte Feature-Klassifikation sind dokumentiert und lokal validiert; der Owner hat Wave A am 2026-12-31 mit der separaten Entscheidung **`OD-HR-WAVE-A-ACCEPTANCE-01` (`ACCEPT_WAVE_A`, `APPROVED`)** angenommen (`WA_AC 18/18 PASS`, 0 FAIL, 0 NOT_VERIFIED, 0 blockierende Findings). Die Annahme ist keine Implementierungs-, Release- oder Wave-B-Freigabe; Findings/Residuals bleiben unverändert offen.

**Nächster Schritt:** `OWNER_REVIEW_OF_RECONCILED_DOCUMENTATION`.

**Stop:** Keine Implementierung, kein Push, kein Merge, kein Release, kein Tag, kein Deployment; R05 unverändert; Wave B–F unverändert nicht autorisiert.
