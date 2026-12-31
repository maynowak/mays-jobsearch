# HR-Roadmap — Waves A bis F (Planung)

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `OWNER_DECISIONS_AND_WAVE_A` |
| Ausführungsmodus | `CONTROLLED_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Maschinenlesbar | [`HR_ROADMAP.json`](HR_ROADMAP.json) |
| Planungsstatus | A **`OWNER_ACCEPTED`** (separate Entscheidung `OD-HR-WAVE-A-ACCEPTANCE-01`, 2026-12-31); B **Scope-Planung `APPROVED`** (`OD-HR-WAVE-B-SCOPE-01`, 2026-12-31), Implementierung `NOT_AUTHORIZED`, Acceptance `NOT_STARTED`, Screenreader `NOT_RUN`; C–F `PLANNED_NOT_AUTHORIZED` |
| Aufwand | Relative Schätzung `S/M/L/XL`; **keine Termine, keine Versions- oder Budgetzusage** |

> **Verbindliche Grenzen:** Zielbild A ist durch `OD-HR-01` als `A_LOCAL_HR_ASSISTANT` **APPROVED**; In-Memory-only durch `OD-HR-05`; bestehende deterministische Analyse ohne externe AI durch `OD-HR-12` bestätigt. Wave A ist durch die separate Owner-Entscheidung **`OD-HR-WAVE-A-ACCEPTANCE-01` (`ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31)** **`OWNER_ACCEPTED`**; die verbindliche Spezifikation bleibt [`HR_WAVE_A_PRODUCT_SPECIFICATION.md`](HR_WAVE_A_PRODUCT_SPECIFICATION.md). Die Wave-B-Scope-Planung ist durch die separate Owner-Entscheidung **`OD-HR-WAVE-B-SCOPE-01` (`APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `APPROVED`, 2026-12-31)** genehmigt (`WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`, `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`, `WAVE_B_ACCEPTANCE: NOT_STARTED`, `SCREENREADER_TEST: NOT_RUN`); C–F bleiben `PLANNED_NOT_AUTHORIZED`; es gibt keine Produktimplementierungs-, Merge-, Release-, R05- oder RIS-/AWS-Freigabe. Findings/Residuals bleiben unverändert offen. Jede Umsetzung benötigt eine separate Owner-Freigabe.

## 1. Abhängigkeitsübersicht

```text
Wave A (Produktdefinition Target A, nur Planung)
   ├─→ Wave B (Produktqualität; Scope-Planung genehmigt durch OD-HR-WAVE-B-SCOPE-01; Verifikation/Implementierung nicht autorisiert)
   │       └─→ Wave C (Release Readiness / Abhängigkeiten; keine R05-Ausführung)
   │                 └─→ separate Gates: R05 → unabhängiges Review → Merge/Release/Deployment
   ├─ optional/separat: Wave D (Team Workspace, nur Planung nach OD-HR-02)
   │       └─ optional: Wave E (Integrationen, nur Planung nach OD-HR-08/12)
   └─ optional/getrennt: Wave F (ATS-Expansion, nur Planung nach OD-HR-03)
```

Wave D/E/F sind **keine** automatischen Folgewellen von A und dürfen nicht als genehmigte Entwicklungsaufträge verstanden werden. R05 bleibt ein separates Release-Gate und wird von dieser Roadmap weder ausgeführt noch verändert.

## 2. Wave A — Product Definition

```text
WAVE_ID: A
STATUS: OWNER_ACCEPTED
ACCEPTANCE_DECISION: OD-HR-WAVE-A-ACCEPTANCE-01 — ACCEPT_WAVE_A — APPROVED (2026-12-31); WA_AC 18/18 PASS, 0 FAIL, 0 NOT_VERIFIED, 0 blocking findings
OBJECTIVE: Zielbild A (Local HR Assistant) als Produktziel und präzisen Funktionsumfang definieren, Demo-/In-Memory-Grenzen und Akzeptanzkriterien festlegen und die notwendigen Owner-Entscheidungen vorbereiten.
SCOPE:
- Zielbild A und Nicht-Ziele spezifizieren (lokal, deterministisch, flüchtig; keine Bewerberakten, kein Ranking, keine automatische Bewertung, keine echten Freigaben/Versandprozesse, keine HR-Systemintegration, keine Persistenz, keine externe AI).
- Funktionsumfang mit HR_FEATURE_INVENTORY.json abgleichen; Demo-/Synthetikgrenzen und sichtbare Hinweise festlegen.
- Akzeptanzkriterien inkl. Safety-/Datenschutzgrenzen und menschlicher Letztentscheidung definieren.
- Owner-Entscheidungen OD-HR-01/05/12 mit Evidenz dokumentieren; OD-HR-04 bleibt offen.
DELIVERABLES:
- docs/hr/product-roadmap/HR_WAVE_A_PRODUCT_SPECIFICATION.md
- Abgleich in HR_OWNER_DECISIONS.json, HR_OWNER_DECISION_MATRIX.md, HR_ROADMAP.json und HR_PRODUCT_VISION.md
OUT_OF_SCOPE:
- Produktcode, neue Features, Tests oder Browserläufe.
- Persistenz, Backend, Rollen, Teamfunktionen, ATS, externe AI.
- R05-Ausführung, Merge, Release, Tag, Deployment, RIS-/AWS-Änderung.
DEPENDENCIES: M-HR-PRODUCT-ROADMAP-01 Abschluss; OD-HR-01/05/12 APPROVED; OD-HR-04 PENDING_OWNER; bestehende HR-Evidenz.
REUSE_COMPONENTS: HR_PRODUCT_VISION, HR_FEATURE_INVENTORY, HR_GAP_ANALYSIS, HR_ARCHITECTURE_REUSE, HR_UX_ACCESSIBILITY_REGISTER, bestehende HR-Berichte/Governance.
ACCEPTANCE_CRITERIA:
- Owner hat Zielbild A (`A_LOCAL_HR_ASSISTANT`), In-Memory (`IN_MEMORY_ONLY_FOR_TARGET_A`) und deterministische Analyse (`EXISTING_DETERMINISTIC_ANALYSIS_ONLY`) bestätigt (OD-HR-01/05/12 APPROVED).
- Scope, Nicht-Ziele, Datenlebensdauer und Sicherheitsgrenzen sind eindeutig dokumentiert.
- Akzeptanzkriterien WA-AC-01..WA-AC-18 sind prüfbar und trennen Produktlücke, Implementierungsqualität, Sicherheitsbefund und offene Produktentscheidung.
- Demo-/Synthetikdaten und Kommunikationsgrenzen sind nicht irreführend.
- Offene Entscheidungen (OD-HR-02/03/04/06/07/08/09/10/11) sind weiter PENDING_OWNER; keine stillschweigende Ausweitung.
TEST_STRATEGY: Dokumenten-/Traceability-Review; Abgleich gegen JSON-Inventar und Entscheidungen; lokale Doku-Validierung; keine Produkttests.
SECURITY_IMPACT: Keine technische Änderung; definiert Local-Only-, No-AI- und Safety-Grenzen.
DATA_IMPACT: Keine Datenänderung; In-Memory-only bestätigt.
UX_IMPACT: Definiert sichtbare Hinweise, Settings-/Demo-Erwartungen und Nutzergrenzen.
EFFORT_ESTIMATE: S
OWNER_DECISIONS: OD-HR-01 APPROVED, OD-HR-05 APPROVED, OD-HR-12 APPROVED, OD-HR-04 PENDING_OWNER
ENTRY_GATE: Roadmap-Paket lokal validiert; Owner-Review begonnen.
EXIT_GATE: Spezifikation erstellt und lokal validiert; Owner hat Wave A mit OD-HR-WAVE-A-ACCEPTANCE-01 (ACCEPT_WAVE_A, APPROVED, 2026-12-31) angenommen; Findings/Residuals bleiben unverändert offen; separate Entscheidung über Wave B/C weiterhin erforderlich.
```

## 3. Wave B — Product Quality

```text
WAVE_ID: B
NAME: Product Quality
STATUS: PLANNING_APPROVED_IMPLEMENTATION_NOT_AUTHORIZED
WAVE_B_DISCOVERY: COMPLETE
WAVE_B_OWNER_SCOPE_PLANNING: APPROVED — OD-HR-WAVE-B-SCOPE-01, APPROVE_FOUR_SCOPE_PLANNING_ACTIONS (2026-12-31)
WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED
WAVE_B_ACCEPTANCE: NOT_STARTED
SCREENREADER_TEST: NOT_RUN
AC_TOTAL: 12 / AC_PASS: 0 / AC_FAIL: 0 / AC_NOT_STARTED: 12
OWNER_SCOPE_ACTIONS: WB-OD-03/WB-S01 APPROVED (APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING); WB-OD-04/WB-S02 APPROVED (REQUEST_MORE_EVIDENCE); WB-OD-05/WB-S03 APPROVED (APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING); WB-OD-07/WB-S05 APPROVED (REQUEST_MORE_EVIDENCE); implementationAuthorized: false
OBJECTIVE: Bestehende HR-Qualität und Evidenz konsolidieren, offene UX-/A11y-Punkte gezielt prüfen und nur bei reproduzierten Befunden separat autorisierte Korrekturen vorbereiten.
SCOPE:
- F05 (editierbare Vorschau, dokumentiert LOW) gezielt reproduzieren/bewerten.
- Mögliche Überdeckung „Nach oben“/„Demo zurücksetzen“ bei 320/390/430/768/1024/1440 sowie Scroll-/Safe-Area-Zuständen gezielt reproduzieren.
- Mobile-Acceptance- und manuelle Screenreader-/Tastaturprüfung als gezielte Aufgaben planen.
- Bestehende HR-, Safety-, MOCEF- und Preview-Evidenz konsolidieren; keine unnötigen vollständigen Regressionen wiederholen.
- Textklarheit zu Demo-Reset (nur lokale HR-Übersicht) und Settings-Platzhalter prüfen.
OUT_OF_SCOPE:
- Produktänderungen ohne separate Implementierungsfreigabe.
- Neue Features, Persistenz, Backend, externe AI-Dienste, Integrationen.
- Vollständige Neuausführung grüner Suiten ohne konkreten Anlass.
- R05, Merge, Release, Deployment.
DEPENDENCIES: Wave A abgeschlossen/Target-A-Scope bestätigt; OD-HR-04/06/07; bestehende Evidenz aus JM-HR-UX-SEARCH-NAVIGATION-01/02 und JM-HR-INTERVIEW-SAFETY-REMEDIATION-01.
REUSE_COMPONENTS: Vitest/jsdom, Playwright/Chromium-E2E-Muster, bestehende Evidence-Closure, useAccessibleDialog, i18n DE/EN, Design-Tokens/CSS.
ACCEPTANCE_CRITERIA:
- F05 ist mit reproduzierbarem Befund oder als akzeptierter Restpunkt dokumentiert.
- Back-to-Top/Demo-Reset ist je Viewport mit Messergebnissen reproduziert oder als nicht reproduziert dokumentiert.
- Manuelle Screenreader-/Tastaturprüfung hat dokumentiertes Ergebnis; A11y-Lücken sind Gap/Entscheidung, nicht stillschweigend PASS.
- Bestehende grüne Evidenz wird referenziert statt unnötig neu ausgeführt; neue Tests nur bei konkretem Bedarf.
- Keine Produktänderung ohne separate Freigabe.
TEST_STRATEGY: Gezielte Reproduktionstests und manuelle A11y-Prüfung; Wiederverwendung vorhandener Matrizen/Evidenz; keine vollständige Produkt-/Browsersuite ohne Änderung.
SECURITY_IMPACT: Keine neue Sicherheitsbehauptung; bestätigt Safety-/Local-Only-Grenzen; F05 ohne neue Sicherheitsbefunde.
DATA_IMPACT: Keine Datenänderung; weiterhin lokal/in-memory.
UX_IMPACT: Gezielte Prüfung von Fokus, Überdeckung, Mobile, Tastatur, Screenreader und Textklarheit; Korrekturen nur nach Reproduktion.
EFFORT_ESTIMATE: S
OWNER_DECISIONS: OD-HR-06, OD-HR-07
ENTRY_GATE: Wave A abgeschlossen; Target-A-Scope bestätigt; Wave-B-Scope-Planung durch OD-HR-WAVE-B-SCOPE-01 (APPROVED, 2026-12-31) dokumentiert; Verifikations-/Implementierungsausführung weiter separat freizugeben.
EXIT_GATE: Alle offenen UX-/A11y-Punkte bewertet; reproduzierte Befunde separat entschieden/korrigiert oder dokumentiert akzeptiert; Evidenz konsolidiert; AC_TOTAL: 12 / AC_NOT_STARTED: 12; SCREENREADER_TEST: NOT_RUN; Implementierung/Ausführung nicht autorisiert.
```

## 4. Wave C — Release Readiness

```text
WAVE_ID: C
OBJECTIVE: Release-Abhängigkeiten transparent machen, Integrationsvoraussetzungen und Versionsstrategie als Vorschlag vorbereiten sowie eine Release-Checkliste bereitstellen, ohne R05 auszuführen oder Freigaben zu erteilen.
SCOPE:
- R05-Abhängigkeiten, Review-Paket und Governance-Gates referenzieren/aktuell halten.
- Integrationsvoraussetzungen (Feature-/Integrationsbranches, PR #186, Konfliktfreiheit, Evidenzstände) dokumentieren.
- Versionsstrategie als Option vorschlagen; keine Versionsänderung.
- Release-Checkliste inkl. Rollen, Stop-/Rollback-Kriterien und Production-Akzeptanzplan vorbereiten.
- Nach R05/Review und separaten Freigaben Integrations-/Merge-/Deployment-Entscheidungen einholen.
OUT_OF_SCOPE:
- R05 ausführen, verändern, ersetzen oder abnehmen.
- PR-Review ersetzen, Merge, Release, Tag, Production-Deployment, RIS-/AWS-Änderung.
- Automatische Versionserhöhung oder Changelog-Änderung ohne Owner-Freigabe.
DEPENDENCIES: Wave A/B; OD-HR-09/10/11; R05 WAITING_FOR_OWNER; unabhängige Reviews.
REUSE_COMPONENTS: R05-Review-Paket, docs/release-management/*, bestehende Governance-/Audit-/Report-Tooling, Vercel-Deployment-Policy.
ACCEPTANCE_CRITERIA:
- Alle Release-/Merge-/Deployment-Abhängigkeiten und nicht autorisierten Schritte sind dokumentiert.
- R05-Status/-Ziel unverändert und nicht als bestanden dargestellt.
- Versionsentscheidung bleibt OWNER_DECISION_REQUIRED.
- Release-Checkliste enthält Eintritts-/Austrittskriterien, Verantwortlichkeiten und Stop-/Rollback-Kriterien.
- Keine automatische Release-Freigabe.
TEST_STRATEGY: Dokumenten-/Governance-Review; Abgleich mit release-management-Tooling/R05-Paket; keine Produkt-/Browser-Volltests ohne Änderung; keine R05-Ausführung.
SECURITY_IMPACT: Keine technische Änderung; benennt offene Sicherheits-/Datenschutzresiduals und verbietet Umklassifizierung.
DATA_IMPACT: Keine Datenänderung.
UX_IMPACT: Keine UI-Änderung; Production-Akzeptanzkriterien nur für spätere separate Freigabe.
EFFORT_ESTIMATE: S
OWNER_DECISIONS: OD-HR-09, OD-HR-10, OD-HR-11
ENTRY_GATE: Wave A/B Ergebnisse dokumentiert; Release-Readiness-Auftrag ausdrücklich erteilt.
EXIT_GATE: R05 abgeschlossen/akzeptiert, unabhängige Reviews abgeschlossen, explizite Integrations-/Merge-/Release-/Deployment-Entscheidungen dokumentiert; ohne diese blockiert.
```

## 5. Wave D — Optional Team Workspace

```text
WAVE_ID: D
OBJECTIVE: Zielbild B nur als Planungsvariante beschreiben: Mehrbenutzerbetrieb, Organisationen/Teams, Rollen/Berechtigungen, persistente HR-Daten, Aufgaben, gemeinsame Entwürfe, Statushistorie, echte Freigabeprozesse, Audit und kontrollierte Datenlebenszyklen.
SCOPE:
- Architekturvarianten für Persistenz, Organisationen/Teams, Rollen/Berechtigungen und Aufgabenverteilung beschreiben.
- Datenlebenszyklus, Audit, Aufbewahrung/Löschung, Datenschutz-/Arbeitsrechtsprüfung als Voraussetzungen benennen.
- Wiederverwendung bestehender Identität/Auth, UI-Shell, Contracts und Tests aufzeigen; keine Parallel-Auth.
- Grober Aufwand XL und offene Entscheidungen dokumentieren.
OUT_OF_SCOPE:
- Implementierung, Datenbank, API, Auth-Änderung, RIS-Erweiterung, AWS/Terraform oder Production-Freigabe.
- Tatsächliche Persistenz von HR- oder Bewerberdaten.
- Echte Freigabe-/Versandprozesse.
DEPENDENCIES: OD-HR-02; separate Architektur-/Sicherheits-/Datenschutz-/Betriebsprüfung; Zielbild A abgeschlossen.
REUSE_COMPONENTS: bestehende OIDC/Cognito-Identitätsgrenzen, WorkspaceMode/Dashboard-Shell, HR-Komponenten, HR-Contracts, MOCEF-Low-Level-Utilities erst nach eigenem HR-Contract, Test-/Governance-Infrastruktur.
ACCEPTANCE_CRITERIA:
- Nur Planung; keine Implementierung oder Datenhaltung.
- Rollen-/Rechte-/Mandantenmodell, Datenlebenszyklus, Audit und Missbrauchsgrenzen sind offene Designentscheidungen.
- Keine Wiederverwendung von Career-Application-Semantik für HR-Daten ohne eigene Vertragsprüfung.
- Keine RIS-/AWS-Änderung ohne separate ausdrückliche Freigabe.
TEST_STRATEGY: Architektur-/Threat-/Privacy-Review; ggf. isolierte Prototypen nur mit separater Freigabe; keine Produkttests in dieser Discovery.
SECURITY_IMPACT: Hoher Sicherheits-/Datenschutzbedarf (Mandantentrennung, Rollen, Audit, Verschlüsselung, Aufbewahrung/Löschung); derzeit keine Freigabe.
DATA_IMPACT: Würde erstmals persistente HR-/Teamdaten einführen; erfordert Rechtsgrundlage, Lösch-/Aufbewahrungskonzept und Betriebsvereinbarung/Compliance-Prüfung.
UX_IMPACT: Neue Rollen-, Aufgaben-, Freigabe- und Kollaborationsoberflächen; nicht Teil von Target A.
EFFORT_ESTIMATE: XL
OWNER_DECISIONS: OD-HR-02, OD-HR-05, OD-HR-11
ENTRY_GATE: Explizite Owner-Entscheidung für B-Planung; Target A abgeschlossen; Recht/Sicherheit/Betrieb einbezogen.
EXIT_GATE: Freigegebene B-Architektur- und Datenschutz-/Sicherheitsentscheidung mit Implementierungsbudget; sonst Planung.
```

## 6. Wave E — Optional Integrations

```text
WAVE_ID: E
OBJECTIVE: Zielbild-B/C-Integrationen nur als Planungsvariante beschreiben: ATS/HRIS-Anbindung, MOCEF-Datenaustausch, Kommunikation, Kalender und externe Prozessausführung mit Sicherheits-/Consent-/Redaktionsgrenzen.
SCOPE:
- Integrationskatalog und Verantwortlichkeiten (HR, ATS, Kalender, Kommunikation) beschreiben.
- MOCEF-HR-Export/Import mit Feldauswahl, Redaktion, Konfliktlösung und Versionierung planen; kein Export in Target A.
- Compliance-/Consent-/Datenminimierungs- und Betriebsgrenzen benennen.
- Nur Planung, keine API-/Adapter-Implementierung.
OUT_OF_SCOPE:
- Externe API-Aufrufe, echte Nachrichten, Kalendereinträge, ATS-Schreibzugriffe, RIS/AWS-Änderungen.
- Aktivieren von MOCEF-Export/Import oder HR-Dokument-/Diagramm-/AI-Adaptern.
DEPENDENCIES: OD-HR-08/12; Wave D oder separate Integrationsarchitektur; Zielbild-A/B-Grenzen; separate Datenschutz-/Sicherheitsprüfung.
REUSE_COMPONENTS: MOCEF-HR-Contract/Validator als Draft; bestehende MOCEF-UI-/Konfliktmuster nur als Referenz; bestehende Auth-/BFF-Grenzen nur nach Prüfung; UI-Tokens/Komponenten.
ACCEPTANCE_CRITERIA:
- Nur Planung; kein aktiver Adapter/Export/Import/AI-Aufruf.
- Feldauswahl/Redaktion/Konflikt-/Versionierungsregeln sind offene Entscheidungen.
- Keine RIS-Erweiterung ohne ausdrückliche separate Freigabe.
- Menschliche Bestätigung vor jeder externen Wirkung.
TEST_STRATEGY: Contract-/Threat-Model-Review und ggf. synthetische Offline-Fixtures nur mit separater Freigabe; keine Live-Integrationstests.
SECURITY_IMPACT: Externe Angriffsfläche, Datenweitergabe und Consent-/Auftragsverarbeiterfragen; hoher Prüfbedarf, keine Freigabe.
DATA_IMPACT: Datenexport/-import und externe Verarbeitung; erfordert Datenminimierung, Redaktion, Aufbewahrung/Löschung und Rechtsgrundlage.
UX_IMPACT: Neue Import-/Export-/Konflikt-/Bestätigungsworkflows und klare Hinweise auf externe Wirkung.
EFFORT_ESTIMATE: XL
OWNER_DECISIONS: OD-HR-08, OD-HR-12, OD-HR-02, OD-HR-03
ENTRY_GATE: Explizite Owner-Entscheidung für Integrationsplanung; MOCEF-/Rechts-/Sicherheitsprüfung; Zielbild A/B geklärt.
EXIT_GATE: Freigegebene Integrationsarchitektur, Redaktions-/Consent-Regeln und Sicherheits-/Datenschutzprüfung; keine Implementierung ohne separate Freigabe.
```

## 7. Wave F — Optional ATS Expansion

```text
WAVE_ID: F
OBJECTIVE: Zielbild C nur als langfristige, ausdrücklich nicht autorisierte Option beschreiben: Bewerbungsakten, Recruiting-Pipeline, Statushistorie, operative Workflows und Organisationsverwaltung.
SCOPE:
- Grobe Produktcharta und Abgrenzung zu HR-Assistenz/Team Workspace skizzieren.
- Rechtliche, datenschutzrechtliche, sicherheits- und betriebliche Voraussetzungen für Bewerberdaten und ATS-Betrieb benennen.
- Wiederverwendbare vs. neu zu bauende Fähigkeiten benennen.
- Keine Implementierung, keine Produktversprechen, keine Termine.
OUT_OF_SCOPE:
- Jede Implementierung, Datenhaltung, Integration, Veröffentlichung oder Freigabe.
- Bewerberdaten, Ranking-/Scoring-Funktionen oder operative Recruiting-Workflows.
DEPENDENCIES: OD-HR-03; separate Produktcharta, Rechts-/DSFA-/Sicherheitsprüfung, Betriebsmodell.
REUSE_COMPONENTS: nur grundsätzliche UI-/Design-System-/Auth-/Test-Infrastruktur nach Prüfung; keine Career-Application-Semantik ungeprüft.
ACCEPTANCE_CRITERIA:
- Status bleibt FUTURE_OPTION / NOT_AUTHORIZED.
- Keine Aussage, dass ATS-/Recruiting-Funktionen verfügbar oder freigegeben sind.
- Rechtliche/ethische Grenzen (keine automatische Bewerberbewertung, menschliche Letztentscheidung) sind dokumentiert.
- Keine Termin-/Budgetzusage ohne belastbare Schätzung.
TEST_STRATEGY: Keine Tests; allenfalls späteres Product-Discovery-/Legal-Review mit separater Freigabe.
SECURITY_IMPACT: Sehr hoher Bedarf (Bewerberdaten, Mandantentrennung, Diskriminierungs-/KI-Risiken, Aufbewahrung/Löschung); derzeit keine Freigabe.
DATA_IMPACT: Würde Bewerber- und Recruitingdaten verarbeiten; nicht Teil von Target A/B.
UX_IMPACT: Nicht definiert; würde eigenständige Recruiting-Produktoberflächen erfordern.
EFFORT_ESTIMATE: XL
OWNER_DECISIONS: OD-HR-03
ENTRY_GATE: Separate Produktcharta-/Discovery-Entscheidung durch Owner; Zielbild B gereift; Rechts-/Sicherheitsprüfung zugesagt.
EXIT_GATE: Go/No-Go-Entscheidung mit eigenem Budget, Recht/Compliance, Architektur und Sicherheitsplan; sonst außerhalb des Auftrags.
```

## 8. Wave-übergreifende Abbruch- und Stop-Bedingungen

- Unerwartete Produktcodeänderung, unautorisierte API-/Backend-/RIS-Operation oder neue externe Dienste/Kosten.
- Versuch, R05-Ziel/-Status zu ändern oder R05 ohne unabhängige Reviewperson abzunehmen.
- Merge, Release, Tag oder Production-Deployment ohne separate ausdrückliche Freigabe.
- Persistenz von HR-/Bewerberdaten ohne Rechtsgrundlage, Architektur- und Sicherheitsfreigabe.
- Layoutänderung ohne reproduzierten UX-Befund.
- Unklare Baseline oder Abweichung von den dokumentierten Git-Referenzen.

**Aktueller Status:** Wave A Produktdefinition ist erstellt, lokal validiert und durch separate Owner-Entscheidung `OD-HR-WAVE-A-ACCEPTANCE-01` (`ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31) **`OWNER_ACCEPTED`**; Zielbild A/In-Memory/deterministische Analyse sind durch OD-HR-01/05/12 genehmigt. Die separate Wave-B-Scope-Planung ist durch `OD-HR-WAVE-B-SCOPE-01` (`APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `APPROVED`, 2026-12-31) genehmigt: `WAVE_B_DISCOVERY: COMPLETE`, `WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`, `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`, `WAVE_B_ACCEPTANCE: NOT_STARTED`, `AC_TOTAL: 12 / AC_NOT_STARTED: 12`, `SCREENREADER_TEST: NOT_RUN`. Keine Wave ist implementiert oder zur Umsetzung freigegeben; Wave B bleibt ohne Implementierungs-/Testfreigabe, Wave C–F bleiben `PLANNED_NOT_AUTHORIZED`; Findings/Residuals und 9 Produktentscheidungen bleiben unverändert. Nächster Schritt: `OWNER_REVIEW_OF_RECONCILED_WAVE_B_SCOPE`.
