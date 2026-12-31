# HR-Produktvision — Mays Jobsearch

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `GOVERNANCE_RECONCILIATION` |
| Ausführungsmodus | `CONTROLLED_DOCUMENTATION_RECONCILIATION` (vorherige Discovery bleibt Baseline-Evidenz) |
| Commander / Modell | `opencode-go/deepseek-v4.1-flash` |
| Datum | 2026-12-31 |
| Baseline | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Produktziel A | `APPROVED` — `A_LOCAL_HR_ASSISTANT` (`OD-HR-01`) |
| Datenmodell Target A | `IN_MEMORY_ONLY_FOR_TARGET_A` (`OD-HR-05`) |
| Analyse-/AI-Modell Target A | `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` (`OD-HR-12`; `external_ai_calls: false`, `additional_ai_billing: false`) |
| Produktziel B | `OPTIONAL_NOT_AUTHORIZED` |
| Produktziel C | `FUTURE_OPTION_NOT_AUTHORIZED` |
| Owner-Acceptance | **`OWNER_ACCEPTED`** — separates `OD-HR-WAVE-A-ACCEPTANCE-01`, `ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31 |
| Wave A | **`OWNER_ACCEPTED`** — Spezifikation: [`HR_WAVE_A_PRODUCT_SPECIFICATION.md`](HR_WAVE_A_PRODUCT_SPECIFICATION.md) |
| R05 | `WAITING_FOR_OWNER` — 0/42, Reviewer `UNASSIGNED`, Ziel unverändert |
| Produkt-/Merge-/Release-Status | Keine Produktimplementierung, kein Merge, kein Release, kein Tag, kein Push |

> **Evidenzgrenze:** Dieses Dokument beschreibt die Produktvision und ist durch die Owner-Entscheidungen OD-HR-01/05/12 vom 2026-12-31 für Zielbild A präzisiert; die verbindliche Spezifikation steht in `HR_WAVE_A_PRODUCT_SPECIFICATION.md`. Es ändert keine HR-, Career-, RIS-, API-, Vertrags- oder Release-Struktur. Alle Aussagen zum Ist-Zustand beruhen auf dem geprüften Branch-Baum und den referenzierten bestehenden Berichten/Tests; in dieser Mission wurden keine Produkt- oder Browser-Tests neu ausgeführt.

## 1. Ausgangspunkt

Mays Jobsearch ist in `main` / Production auf **2.17.5** (`5ad627ea…`) ein Career-Produkt für Jobsuche, Matching, CV-Arbeit und Bewerbungsunterstützung. Der HR-Arbeitsbereich ist **nicht** Teil dieses Production-Stands. Er existiert als umfangreicher, lokal geprüfter Entwicklungsstand auf Feature-/Integrationsbranches (`feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a…`, davor `integration/jm-main-preparation-01` @ `9a72dab7…`, PR #186 Draft) mit einer Version `2.18.0` in den Feature-Previews. Diese Version ist **keine Aufnahmefreigabe** in einen Release-Kandidaten und **keine Production-Verfügbarkeit**.

Der aktuelle HR-Stand ist ein **lokaler, deterministischer, In-Memory-basierter Assistenzprototyp** für HR-Vorbereitung und Prozessdenken. Er enthält keine HR-Datenbank, keine HR-API, keine echten Bewerberdaten, keine automatische Personenbewertung, keine Kandidatenrangliste und keine echte Freigabe-/Versandausführung. Genau diese Grenze ist die Stärke und der Ausgangspunkt der Produktstrategie.

## 2. Produktprinzipien

1. **Mensch entscheidet, System assistiert.** HR-Hinweise, Interviewfragen, Prozess- und Kommunikationsvorschläge sind Prüfmaterial; sie ersetzen keine menschliche Beurteilung und keine rechtliche Prüfung.
2. **Lokal zuerst, minimal datenhaltend.** Zielbild A verarbeitet Entwürfe ausschließlich im Browser-Tab (React-In-Memory). Keine Persistenz, kein Upload, kein Hintergrundprozess, keine externe AI-Anfrage.
3. **Wiederverwendung vor Neubau.** Bestehende Shell-, UI-, i18n-, Dialog-, Test- und Vertragsmuster werden genutzt; keine parallele Authentifizierung, keine unnötigen API-Kosten, keine RIS-Erweiterung ohne separate Freigabe.
4. **Sichtbare Grenzen.** Synthetic-/Demo-Daten, lokale Lebensdauer, fehlende Speicherung, fehlende externe Wirkung und fehlende HR-Systemanbindung werden in UI und Dokumentation klar benannt.
5. **Sicherheit durch Fail-Safe und Bestätigung.** Safety-Filter blockieren sensible Interviewkriterien fail-closed; Änderungen an Entwürfen/Analyse/Prozess/Kommunikation erfordern explizite Bestätigung; Freigaben werden nie automatisch entfernt.
6. **Keine stillschweigende Produktbehauptung.** Ein lokaler Prototyp ist kein zertifiziertes HR-/Compliance-Produkt, kein „KI-Recruiting“ und keine Produktivlösung.

## 3. Zielbild A — Local HR Assistant

### 3.1 Positionierung

Ein **lokaler HR-Vorbereitungsassistent** für HR-Fachkräfte und kleine Recruiting-/Personalteams, die Stellen und Prozesse strukturieren, Anforderungen klären, Interviewleitfäden vorbereiten, Fristen und Freigabebedarfe durchdenken sowie Kommunikationsentwürfe formulieren möchten — **ohne** Personenakten oder externe Systeme anzubinden.

**Nutzenversprechen:** „HR-Arbeit strukturieren und prüfen, lokal im Browser, ohne Daten an ein HR-System zu senden und ohne Menschen automatisch zu bewerten.“

### 3.2 Verbindlicher Ist-Kern (Target A — durch OD-HR-01/05/12 bestätigt; Implementierungsgrenzen unverändert)

| Baustein | Vorhandener Stand (Klassifikation) | Rolle in Target A |
| --- | --- | --- |
| Workspace-Umschalter CAREER/HR + Identitäts-Keying | `IMPLEMENTED_AND_TESTED` | Separater lokaler Arbeitsmodus; CAREER bleibt Fail-Safe-Standard |
| HR-Shell, Navigation, Compact/Wide, Quick-Nav, Back-to-Top | `IMPLEMENTED_AND_TESTED` | Einheitliche Arbeitsfläche mit sieben Bereichen |
| HR-Übersicht (synthetisch) | `LOCAL_DEMO_ONLY` | Onboarding-/Demofläche, keine echten HR-Daten |
| Stellenbeschreibungs-Editor + Live-Prüfung + Vorschau | `IMPLEMENTED_AND_TESTED` | Kernwerkzeug für Stellenentwurf und Klarheit |
| Requirements Intelligence | `IMPLEMENTED_AND_TESTED` | Anforderungen klassifizieren, Konflikte/Ambiguitäten prüfen, Review-Queue |
| New Work Intelligence | `IMPLEMENTED_AND_TESTED` | Acht Arbeitsdimensionen auf Klarheit prüfen |
| Interview Assistant + Agenda | `IMPLEMENTED_AND_TESTED` | Deterministischer Interviewleitfaden, Agenda, Quellenbezug |
| Interview Safety/Eligibility | `IMPLEMENTED_AND_TESTED`; F05 als dokumentierter LOW-Restpunkt | Fail-closed Schutz sensibler Kriterien; menschliche Prüfung bleibt nötig |
| Process Intelligence | `IMPLEMENTED_AND_TESTED` | Original-/Vorschlagsvergleich, Hinweise, explizite Bestätigung |
| Redundanzanalyse | `IMPLEMENTED_AND_TESTED` | Potenzialhinweise, keine bewiesenen Fakten; Freigaben unangetastet |
| Approval-Analyse | `IMPLEMENTED_AND_TESTED` | Freigabestufen/Bottlenecks als Denkhilfe; keine Ausführung |
| Deadline Intelligence | `IMPLEMENTED_AND_TESTED` | Explizite Termine/Abhängigkeiten/Schätzungen; keine Kalenderwirkung |
| Bürokratie-Dashboard | `IMPLEMENTED_AND_TESTED` | Abgeleitete Kennzahlen mit Basis/Quellen; keine gemessenen Einsparungen |
| Kommunikationsvorlagen | `IMPLEMENTED_AND_TESTED` | Sieben DE/EN-Vorlagen, Validierung, Vorschau, lokales Kopieren; kein Versand |
| Zentrale HR-Suche | `IMPLEMENTED_AND_TESTED` | 11 Bereiche, Filter, Sprung zur Fundstelle; keine Persistenz/Netzwerksuche |
| Lokaler Datenarbeitsbereich | `IMPLEMENTED_PARTIAL` | Read-only-Vorschau von 9 MOCEF-Kategorien; kein Export/Import/Apply |
| HR-interne Einstellungen | `UI_PLACEHOLDER` | Bewusst nicht implementiert; Verweis auf Career-Kontoeinstellungen |

Details und Testevidenz je Feature: [`HR_FEATURE_INVENTORY.json`](HR_FEATURE_INVENTORY.json) und [`HR_FEATURE_INVENTORY.md`](HR_FEATURE_INVENTORY.md).

### 3.3 Harte Abgrenzung von Zielbild A

Zielbild A umfasst **nicht**:

- persistente Speicherung oder Synchronisation von HR-Daten, Entwürfen oder Auswahlzuständen (weder localStorage/sessionStorage/Cookie noch Datenbank/API),
- produktive Bewerberakten, Bewerberdatenbank, Kandidatenranglisten oder automatische Bewerberbewertung/Scoring,
- autonome Entscheidungen, automatische Absagen, automatische Freigaben oder automatische Kommunikation,
- tatsächliche Freigabe- oder Versandprozesse, E-Mail-/Kalender-/ATS-Integrationen,
- produktive HR-System-, RIS-, AWS-, Cognito- oder Terraform-Integration,
- externe AI-/LLM-Dienste oder zusätzliche kostenpflichtige API-Aufrufe,
- MOCEF-Export/Import/Apply, HR-Dokumentgenerierung, Diagramm-Renderer oder AI-Transportadapter,
- Rechts-/Compliance-Garantien oder eine Aussage, dass die Safety-Heuristiken Diskriminierung vollständig verhindern.

### 3.4 Daten- und Sicherheitsmodell für A

- **Lebensdauer:** nur React-In-Memory je Tab; Reload/Unmount/Logout/Identitätswechsel können Entwürfe verlieren. Kein Persistenzversprechen.
- **Trennung:** CAREER/HR ist eine UI-Präferenz, **keine Autorisierung**. Die HR-Shell wird erst bei Auswahl verzögert eingehängt und per Identitäts-Key (`iss, sub`-basiert) neu montiert; Career-Overlays werden im HR-Modus nicht gerendert.
- **Lokalität:** kein HR-Netzwerkpfad; bestehende Browser-/Auth-/Hosting-Grenzen bleiben unverändert. HR-Daten werden nicht in Career-Repositorys, RIS-Speicher oder MOCEF-Apply geschrieben.
- **Sichtbare Kennzeichnung:** synthetische Fixtures sind als solche erkennbar; `Demo zurücksetzen` in der HR-Übersicht betrifft nur den lokalen Overview-Snapshot, nicht den globalen Demo-Modus.
- **Safety:** blockierte/geprüfte Interviewquellen erzeugen keine Fragen, Agenda-Einträge oder Toggles; `BLOCK` hat Vorrang; `REVIEW` bleibt menschlicher Prüfung vorbehalten. Das ist eine unterstützende Schutzmaßnahme, keine Rechtsgarantie.
- **Kommunikation:** Platzhalterwerte können personenbezogene Daten enthalten; sie werden nicht in der HR-Suche indexiert, nicht gesendet, nicht gespeichert und nicht in Data Exchange exportiert.
- **Freitext:** Nutzer können versehentlich vertrauliche/personenbezogene Inhalte eingeben; lokale Hinweise und Datenminimierung sind Teil der Produktgrenze, technische Durchsetzung außerhalb des Browsers existiert nicht, weil kein Server existiert.

### 3.5 Akzeptanzkriterien für Zielbild A (verbindlich durch Wave A)

Die vollständigen, prüfbaren Akzeptanzkriterien `WA-AC-01` bis `WA-AC-18` stehen in [`HR_WAVE_A_PRODUCT_SPECIFICATION.md`](HR_WAVE_A_PRODUCT_SPECIFICATION.md). Die drei Scope-Entscheidungen sind bestätigt (OD-HR-01/05/12); Wave A ist durch die separate Owner-Entscheidung **`OD-HR-WAVE-A-ACCEPTANCE-01` (`ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31)** **`OWNER_ACCEPTED`** (18/18 PASS). Findings/Residuals bleiben unverändert offen. Kernanforderungen:

1. Owner hat Zielbild A als `A_LOCAL_HR_ASSISTANT` bestätigt; Datenmodell `IN_MEMORY_ONLY_FOR_TARGET_A`; Analyse `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` ohne externe AI-Aufrufe/zusätzliche AI-Abrechnung.
2. Jede beworbene Funktion hat einen im Inventar belegten, unveränderten Status und keine unzulässige Produktbehauptung.
3. Lokale In-Memory-Lebensdauer, fehlende Persistenz und fehlende externe Wirkung sind in UI/Doku sichtbar.
4. Safety-Filter und menschliche Bestätigung sind als nicht-autonome Assistenz dokumentiert; F05 bleibt als offener LOW-Restpunkt (OD-HR-06) geführt.
5. Offene UX-Punkte (inkl. Back-to-Top/Demo-Reset und manuelle Screenreader-Prüfung) sind dokumentiert, reproduziert oder als Restpunkt entschieden.
6. Es existieren keine HR-Funktionen in `main`/Production und keine Wave-B–F-Freigabe ohne separate Owner-Entscheidung; R05 bleibt unangetastet.

## 4. Zielbild B — HR Team Workspace (optional)

**Status:** `OPTIONAL / OWNER_DECISION_REQUIRED` (OD-HR-02). Keine Planungs- oder Implementierungsfreigabe in dieser Mission.

Mögliche Erweiterungen gegenüber A:

- Organisationen, Teams, Rollen und Berechtigungen,
- persistente HR-Daten und gemeinsame Entwürfe,
- Aufgabenverteilung, Status-/Bearbeitungshistorie,
- tatsächliche Freigabeprozesse und kontrollierte Benachrichtigungen,
- Audit-Spur und kontrollierte Datenlebenszyklen (Aufbewahrung/Löschung/Export),
- Mehrbenutzerbetrieb mit sauberer Mandanten-/Identitätsgrenze.

Voraussetzungen für eine spätere Planung: explizite Owner-Entscheidung, separates Sicherheits-/Datenschutz-/Compliance-Konzept, Rollen-/Rechte-/Mandantenarchitektur, Persistenz- und Löschkonzept, Betriebsmodell und Wirtschaftlichkeitsprüfung. **Keine RIS-Erweiterung, keine parallele Auth und keine stillschweigende Persistenz** ohne separate Freigabe. Die bestehende lokale Target-A-Shell und Contracts sind wiederverwendbare Bausteine, nicht die B-Architektur.

## 5. Zielbild C — Recruiting-/ATS-Plattform (Future Option, nicht autorisiert)

**Status:** `FUTURE_OPTION / NOT_AUTHORIZED` (OD-HR-03). Keine Implementierung, keine Produktcharta, keine Termin-/Budgetzusage.

Mögliche langfristige Themen: Bewerberakten, Recruiting-Pipeline, Kommunikationshistorie, Terminmanagement, ATS-/HRIS-Integrationen, operative Workflows, mandantenfähiger Betrieb. Voraussetzungen: eigenständige Produktcharta, Rechts-/DSFA-/Sicherheitsprüfung, ethische und arbeitsrechtliche Leitplanken (insbesondere keine automatische Bewerberbewertung, menschliche Letztentscheidung), eigene Architektur- und Betriebsentscheidung. Zielbild C darf nicht aus Target A abgeleitet oder als „geplant/verfügbar“ kommuniziert werden.

## 6. Zielbild-Vergleich

| Dimension | A — Local HR Assistant | B — HR Team Workspace (optional) | C — Recruiting/ATS (Future Option) |
| --- | --- | --- | --- |
| Kernnutzer | HR-Fachkraft/Einzelperson oder kleines Team | HR-Team/Organisation | Recruiting-Organisation |
| Datenhaltung | Browser-In-Memory, flüchtig | persistent (erst nach Freigabe) | persistent, mandantenfähig (nicht autorisiert) |
| Personenbezug | keine Bewerberakten; freie Entwürfe können PII enthalten | Team-/HR-Daten, Rollen, Audit | Bewerberdaten, Pipeline, Kommunikation |
| Automatisierung | deterministische Hinweise, keine autonomen Entscheidungen | Freigabe-/Aufgabenworkflows nach Design | operative Recruiting-Prozesse |
| Externe Systeme | keine | optionale Integrationen | ATS/HRIS/Kalender/Kommunikation |
| Status | `APPROVED` (`A_LOCAL_HR_ASSISTANT`); Wave A `OWNER_ACCEPTED` (`OD-HR-WAVE-A-ACCEPTANCE-01`); Wave-B-Scope-Planung `APPROVED` (`OD-HR-WAVE-B-SCOPE-01`), Implementierung `NOT_AUTHORIZED` | `OPTIONAL_NOT_AUTHORIZED` | `FUTURE_OPTION_NOT_AUTHORIZED` |
| Nächster Schritt | `OWNER_REVIEW_OF_RECONCILED_WAVE_B_SCOPE` (keine Implementierungsfreigabe) | OD-HR-02 | OD-HR-03 / separate Charta |

## 7. Offene Owner-Entscheidungen

Alle Entscheidungen mit Optionen, Empfehlung und Blockierwirkung stehen in [`HR_OWNER_DECISION_MATRIX.md`](HR_OWNER_DECISION_MATRIX.md) und [`HR_OWNER_DECISIONS.json`](HR_OWNER_DECISIONS.json). Kurzreferenz:

- **OD-HR-01** Zielbild A bestätigen — **APPROVED** (`A_LOCAL_HR_ASSISTANT`, 2026-12-31)
- **OD-HR-02** Zielbild B optional/zurückstellen (`PENDING_OWNER`)
- **OD-HR-03** Zielbild C nicht autorisiert (`PENDING_OWNER`)
- **OD-HR-04** HR-Settings-Platzhalter (`PENDING_OWNER`)
- **OD-HR-05** In-Memory-only-Grenze — **APPROVED** (`IN_MEMORY_ONLY_FOR_TARGET_A`, 2026-12-31)
- **OD-HR-06** F05-Restpunkt (`PENDING_OWNER`)
- **OD-HR-07** Back-to-Top/Demo-Reset-Reproduktion (`PENDING_OWNER`)
- **OD-HR-08** MOCEF-Vertrag/Export-Scope (`APPROVED_SCOPE_REFINEMENT`, 2026-12-31; Vertrag `DRAFT_UNPUBLISHED`; interne In-Memory-Bibliotheksfunktionen nur nach separater Wellenfreigabe; `OD-HR-MOCEF-W1-01` `PENDING_OWNER`)
- **OD-HR-09** Versions-/Release-Fahrzeug (`PENDING_OWNER`)
- **OD-HR-10** R05-Reviewer/Ziel (`PENDING_OWNER`)
- **OD-HR-11** Integration/main/Production (`PENDING_OWNER`)
- **OD-HR-12** AI-Grenze — **APPROVED** (`EXISTING_DETERMINISTIC_ANALYSIS_ONLY`, 2026-12-31)

**Keine dieser Entscheidungen ist durch dieses Dokument vorweggenommen.** Zusätzlich ist die separate Wave-A-Abnahme `OD-HR-WAVE-A-ACCEPTANCE-01` (`ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31) dokumentiert; sie ist keine der zwölf Produktentscheidungen und ändert deren Zählung/Status nicht. Ebenso ist die separate Wave-B-Scope-Planungsentscheidung `OD-HR-WAVE-B-SCOPE-01` (`APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `APPROVED`, 2026-12-31) dokumentiert; sie bleibt außerhalb der zwölf Produktentscheidungen, ändert deren Zählung/Status nicht und erteilt **keine** Implementierungs-, Browser-, Produkt- oder Release-Freigabe (`WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`, `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`, `WAVE_B_ACCEPTANCE: NOT_STARTED`, `SCREENREADER_TEST: NOT_RUN`). Findings/Residuals bleiben offen; Wave B bleibt ohne Implementierungs-/Testfreigabe, Wave C–F bleiben `PLANNED_NOT_AUTHORIZED`.
