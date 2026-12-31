# HR-Feature-Inventar — Ist-Stand und Klassifikation

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` |
| Ausführungsmodus | `DISCOVERY_AND_PLANNING_ONLY` |
| Datum | 2026-12-31 |
| Geprüfter Stand | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Getesteter Produkt-HEAD | `0d52660762b82913a2ac87b567b09d327a0ac3ee` |
| Getesteter Preview-HEAD | `828f6b41fed64aa9d1d1f3ce0d9074f0125c6e67` |
| Maschinenlesbare Matrix | [`HR_FEATURE_INVENTORY.json`](HR_FEATURE_INVENTORY.json) |
| Test-/Evidenzhinweis | Bestehende Tests/Berichte/Preview-Evidenz werden referenziert; in dieser Discovery wurden **keine** Produkt-/Browser-Tests neu ausgeführt. |

> **Statusgrenze:** Die Klassifikation beschreibt Implementierung und vorhandene Evidenz im Feature-Baum. Sie ist **keine** Production-, Sicherheits-, Datenschutz- oder Release-Freigabe. Der HR-Arbeitsbereich ist nicht in `main`/Production; die Feature-Previews zeigen `2.18.0`, was keine Aufnahme in einen Release-Kandidaten freigibt.

## 1. Klassifikationsdefinition

| Status | Bedeutung in diesem Inventar |
| --- | --- |
| `IMPLEMENTED_AND_TESTED` | Nutzbarer Code-/UI-Pfad im Baseline-Baum vorhanden und durch bestehende Unit-/Komponenten-/Browser-Evidenz abgedeckt. Keine Produktionsfreigabe. |
| `IMPLEMENTED_PARTIAL` | Tragfähige getestete Code-/Vertragsbasis vorhanden, aber ein benannter End-to-End-Teil (z. B. Export/Import/Apply) fehlt. |
| `LOCAL_DEMO_ONLY` | Bewusst auf synthetische Fixtures/lokale Interaktion begrenzt; keine echte HR-Datenquelle, Persistenz oder externe Wirkung. |
| `UI_PLACEHOLDER` | Explizit gekennzeichneter Platzhalter ohne Funktion/Daten/Aktionen. |
| `DOCUMENTED_ONLY` | Nur Vertragsfelder, Metadatenhinweise oder Dokumentation; kein Generator, Renderer, Adapter oder Ausführungspfad. |
| `NOT_IMPLEMENTED` | Keine Implementierung im Baseline-Baum. |
| `NOT_VERIFIED` | Implementierung könnte existieren, erforderliche Evidenz fehlt/ist unklar. |

## 2. Inventarübersicht

**Gesamt: 24 Einträge** — 14 `IMPLEMENTED_AND_TESTED`, 2 `IMPLEMENTED_PARTIAL`, 1 `LOCAL_DEMO_ONLY`, 1 `UI_PLACEHOLDER`, 3 `DOCUMENTED_ONLY`, 3 `NOT_IMPLEMENTED`, 0 `NOT_VERIFIED`.

| ID | HR-Modul | Ist-Funktion (Kurzfassung) | Ziel | Implementierungsstatus | Datenlebensdauer | Wichtige Lücke | Prio | Aufwand |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `HR-WM-01` | Arbeitsbereich / Workspace-Einstellungen | CAREER/HR-Umschalter, CAREER-Fallback, Lazy-Mount, Career-Overlay-Isolation, Identitäts-Reset | A | `IMPLEMENTED_AND_TESTED` | In-Memory pro Tab; kein Storage/Cookie/URL | UI-Präferenz, keine Autorisierung; HR-Settings Platzhalter; nicht in main/Production | P1 | S |
| `HR-NAV-01` | HR-Workspace und Navigation | 7 Bereiche, gruppierte Schnellnavigation, Desktop/Mobil, Compact/Wide, Back-to-Top | A | `IMPLEMENTED_AND_TESTED` | In-Memory-Navigation; keine URL/Storage-Persistenz | Keine URL-Deep-Links; Einstellungen Platzhalter; Back-to-Top/Demo-Reset nicht reproduziert | P1 | S |
| `HR-OVERVIEW-01` | HR-Übersicht | Synthetische Positionen/Prozesse/Aktivitäten, lokaler Aktivitäts-Toggle/Reset | A | `LOCAL_DEMO_ONLY` | Synthetischer React-State; Reset nur lokal | Keine echten HR-Daten/Persistenz; Abgrenzung zum globalen Demo-Modus klären | P2 | S |
| `HR-JOB-01` | Stellenbeschreibungs-Editor | 7 Felder, Live-Prüfung, Vorschau, bestätigter Ersatz | A | `IMPLEMENTED_AND_TESTED` | In-Memory-Draft; Reload/Unmount verliert | Keine Persistenz/Export; heuristische Prüfung; kein HR-System | P1 | S |
| `HR-REQ-01` | Requirements Intelligence | Kategorien/Notwendigkeit, 8 Prüfhinweis-Typen, Arbeitsform-Konflikte, Review, bestätigte Korrekturen, 5 Tabs, Stale-State | A | `IMPLEMENTED_AND_TESTED` | In-Memory; analyseState current/stale/notRun | Heuristik statt semantischer/rechtlicher Prüfung; keine dauerhafte Review-Historie | P1 | S |
| `HR-WORK-01` | New Work Intelligence | 8 Arbeitsdimensionen, Status/Quelle/Vorschlag, Filter, bestätigte Textübernahme | A | `IMPLEMENTED_AND_TESTED` | In-Memory-Draft; kein Auto-Apply | Nur 8 Dimensionen/Sprachmuster; keine HR-Datenquelle/Historie | P2 | S |
| `HR-INT-01` | Interview Assistant / Agenda | Deterministischer Plan, 4 Kategorien, Follow-ups, Quellen, 6 Agenda-Modi, Reihenfolge/Dauer, Regenerieren | A | `IMPLEMENTED_AND_TESTED` | In-Memory; stale Fragen werden entfernt | Keine KI/Kalender/Protokolle; F05 LOW offen; keine Persistenz | P1 | S |
| `HR-INT-SAFE-01` | Interview Safety/Eligibility | Fail-closed BLOCK/REVIEW-Filter, keine Fragen/Agenda/Toggles aus sensiblen Quellen | A | `IMPLEMENTED_AND_TESTED` | Zustandslose Regeln; Warnungen nur im Plan | Keine Rechtsgarantie; Sprachmuster-Grenzen; F05 LOW; kein manueller SR-Test | P1 | S |
| `HR-PROC-01` | Process Intelligence | Original/Vorschlag editieren, Analyse, explizite Vorschlagsbestätigung, Reset/Deadline-Sync | A | `IMPLEMENTED_AND_TESTED` | In-Memory-Drafts | Keine Workflowausführung/Persistenz; Potenzialheuristiken | P1 | S |
| `HR-RED-01` | Redundanzanalyse | 7 potenzielle Befundarten, Quellen, nur Duplikat/fehlende Verantwortung transformierbar, Freigaben unangetastet | A | `IMPLEMENTED_AND_TESTED` | In-Memory-Vorschlag | Heuristisch, keine bewiesene Ersparnis; begrenzte Transformationen | P2 | S |
| `HR-APPR-01` | Approval-Analyse | Stufen aus Freigabeschritten, Abhängigkeiten, sequential/parallel lokal, Missing-Role/Bottleneck-Hinweise | A | `IMPLEMENTED_AND_TESTED` | In-Memory-Modus/Befunde | Keine echten Rollen/Freigaben/Aufgaben/Audit | P2 | S |
| `HR-DEAD-01` | Deadline Intelligence | Expliziter Stichtag, Aktivitäten/Dauern/Abhängigkeiten, 5 Befundarten, Abgleich/Explizit-Dialoge | A | `IMPLEMENTED_AND_TESTED` | In-Memory; keine Uhr/Kalender | Keine echte Terminplanung/Benachrichtigung/Historie | P2 | S |
| `HR-BUR-01` | Bürokratie-Dashboard | 13 abgeleitete Kennzahlen, Komplexitätsvergleich/Delta, Quellen, Basis calculated/estimated/unavailable | A | `IMPLEMENTED_AND_TESTED` | Reine Ableitung aus Drafts | Keine gemessenen Werte/Historie/BI-Export; 0 gemessene Kennzahlen | P2 | S |
| `HR-COMM-01` | HR-Kommunikationsvorlagen | 7 DE/EN-Vorlagen, 10 Platzhalter, Validierung, unabhängige Drafts, Vorschau, lokales Kopieren | A | `IMPLEMENTED_AND_TESTED` | In-Memory pro Vorlage; Clipboard nur Nutzeraktion | Kein Versand/E-Mail/ATS/CRM; keine Persistenz; Rechtsprüfung offen | P2 | S |
| `HR-SEARCH-01` | Zentrale HR-Suche | 11 Bereiche, gruppiert, Bereichs-/Safety-Filter, Umlautfaltung, 10er-Limit, sichere Highlights, direkte Navigation/5s-Markierung | A | `IMPLEMENTED_AND_TESTED` | Memo aus aktuellem State; keine Speicherung/URL/Netzwerk | Kein Deep-Link; 11 Bereiche ohne Data Exchange/Settings; heuristische Relevanz | P2 | S |
| `HR-DATA-01` | Lokaler Datenarbeitsbereich | 9 MOCEF-Kategorien, Herkunft/Sensitivität, Datasets/Beziehungen, Feldauswahl, Read-only-Vorschau, Reset-Invalidierung | A | `IMPLEMENTED_PARTIAL` | In-Memory-Auswahl/Preview | Kein Export/Import/Apply, keine Redaktion/Konfliktlösung; nur Preview | P2 | M |
| `HR-MOCEF-01` | HR-MOCEF-Contract v1 Alpha | Eigener Vertrag, 9 Kategorien, Validator/Serializer, 1 MiB-Limits, synthetische Fixtures; Registry unpubliziert | A/B | `IMPLEMENTED_PARTIAL` | Reine DTO-/String-Bibliothek; keine Persistenz | Keine UI/Repository/Export/Import/Apply; Draft; OD-01…OD-06 offen | P3 | M |
| `HR-SETTINGS-01` | HR-interne Einstellungen | Explizit „nicht implementiert“-Platzhalter mit Verweis auf Career-Kontoeinstellungen | A | `UI_PLACEHOLDER` | Keine Daten | Keine HR-Settings; Klärung beibehalten oder später spezifizieren | P2 | S |
| `HR-DOC-01` | HR-Dokumenterzeugung/Export | Nur documentContext-Hinweise im MOCEF-Vertrag; kein Generator/Download | A/B | `DOCUMENTED_ONLY` | Keine Laufzeitdaten | Kein Generator/Vorlagen/Formatentscheidung | P3 | M |
| `HR-VIZ-01` | HR-Visualisierung/Diagramme | Nur visualizationContext-Hinweise; kein Renderer/Adapter | A/B | `DOCUMENTED_ONLY` | Keine Laufzeitdaten | Kein Diagramm-Renderer; OD-06 offen | P3 | M |
| `HR-AI-01` | Externer HR-AI-Transport | Nur inerter aiTransportContext; kein Prompt/Tool/Endpunkt/Aufruf | B/C | `DOCUMENTED_ONLY` | Keine Übertragung/Speicherung | Kein Adapter/Consent/Kostenrahmen; für A ausdrücklich nicht vorgesehen | P3 | L |
| `HR-BACKEND-01` | HR-Persistenz/API/Rollen/Mehrbenutzer | Nicht implementiert: keine HR-API/DB/Persistenz/Serverrollen/Mandanten | B | `NOT_IMPLEMENTED` | Keine (nur In-Memory in A) | Vollständige B-Basis fehlt; separate Architektur/Recht/Sicherheit nötig | P3 | XL |
| `HR-COLLAB-01` | HR-Teamzusammenarbeit/Freigaben | Nicht implementiert: keine Teams/Rollen/Aufgaben/gemeinsamen Entwürfe/Status-/Audit-/Freigabeausführung | B | `NOT_IMPLEMENTED` | Keine | Vollständige Kollaborations-/Prozessausführung fehlt; Wave D | P3 | XL |
| `HR-ATS-01` | Recruiting-/ATS-Plattform | Nicht implementiert: keine Bewerberakten/Pipeline/Kommunikationshistorie/Termine/ATS-Integrationen | C | `NOT_IMPLEMENTED` | Keine | Langfristige, nicht autorisierte Option; eigene Charta/Recht/Sicherheit | P3 | XL |

Die vollständigen Felder je Feature (`hrModule`, `istFunktion`, `productTarget`, `implementationStatus`, `testStatus`, `dataLifetime`, `securityBoundary`, `uxStatus`, `dependencies`, `gap`, `priority`, `effort`, `ownerDecisionRequired`, `evidence`) stehen in [`HR_FEATURE_INVENTORY.json`](HR_FEATURE_INVENTORY.json).

## 3. Test- und Evidence-Basis (referenziert, nicht neu ausgeführt)

- **HR-Regression:** 30 Dateien / **404/404 Tests PASS** laut bestehender Evidence-Closure `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-02/results/evidence-closure.json` und `docs/reports/JM-HR-UX-SEARCH-NAVIGATION-INTEGRATION-READINESS.md`.
- **Safety-/Interview-Matrix:** **168 Tests** in `src/lib/hrInterviewAssistant.test.ts`; **124/124** Original-/Explorativ-Matrixkombinationen PASS (90 Original + 34 Explorativ), Acceptance 20/20; F01/F02/F06/F07/F08/F09/F10/F11/F12 behoben/verifiziert; F05 bleibt dokumentierter LOW-Restpunkt.
- **MOCEF HR:** **7/7** Validator-Tests PASS in `src/lib/mocef/hr/validator.test.ts` / Evidence-Closure.
- **Search/Layout/Responsive:** Layout L01–L18 **18/18 je Preview**, Suche UX01–UX16 **16/16 je Preview** (+UX03b/UX05b), Responsive DE/EN **12/12 je Preview** auf beiden Preview-Projekten (Tests auf Preview-Head `828f6b41…`, Produktcode `0d526607…`).
- **Build:** PASS laut bestehender Evidence-Closure; **Release-Verifikation:** 6/6 PASS (bestehende Evidenz).
- **Browser-/Storage-Grenze:** 0 Browserfehler, 0 zusätzliche Requests, 0 suchbedingte Storage-Schreibvorgänge je Preview; bestehender DE/EN-Sprachwechsel schreibt ausschließlich `mj-lang`.
- **Grenze:** Keine dieser Zahlen wurde in `M-HR-PRODUCT-ROADMAP-01` neu erhoben; die Mission ist `DISCOVERY_AND_PLANNING_ONLY`. Ein Production-Test des HR-Bereichts existiert nicht und wird nicht beansprucht.

## 4. Quellen und Traceability

Primäre Quellen: `src/**` (HR-Komponenten/-Bibliotheken), `docs/reports/JM-HR-*`, `docs/reports/MAYS-HR-*`, `docs/evidence/JM-HR-*`, `docs/evidence/MAYS-JOBSEARCH-MAIN-INTEGRATION-PREPARATION-01/**`, `docs/architecture/hr-intelligence/**`, `docs/HR_DEVELOPMENT_STATUS.md`, `docs/ROADMAP.md`. Die tatsächliche Implementierung im Baseline-Baum hat Vorrang vor älteren Statusberichten; historische Abweichungen sind in `HR_GAP_ANALYSIS.md` dokumentiert.
