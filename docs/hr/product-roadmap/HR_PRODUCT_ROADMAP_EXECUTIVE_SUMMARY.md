# HR Product Strategy, Consolidation & Development Roadmap — Executive Summary

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` |
| Mission | `HR_PRODUCT_STRATEGY_AND_ROADMAP` |
| Ausführungsmodus | `DISCOVERY_AND_PLANNING_ONLY` |
| Commander / tatsächliches Modell | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash) |
| Tatsächliche Ausführungsform | Sequenzielle Discovery/Planung durch den Commander; **keine** Subagenten/Managed Task-/Mission-Loops gestartet (max. 2 Workstreams nicht ausgeschöpft; `ALLOW_EXTRA_BILLING=false`, keine Zusatzkosten) |
| Datum | 2026-12-31 |
| Basis | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Dokumentations-Branch | `docs/m-hr-product-roadmap-01` (lokal, kein Push) |
| Produktziel A | `PROPOSED_NOT_APPROVED` |
| Produktziel B | `OPTIONAL` / `NOT_AUTHORIZED` |
| Produktziel C | `FUTURE_OPTION` / `NOT_AUTHORIZED` |
| Produktcodeänderungen | Keine |
| RIS-/AWS-/Terraform-Änderungen | Keine |
| R05 | `WAITING_FOR_OWNER` — 0/42, Reviewer `UNASSIGNED`, Ziel `368672c941757c622619c4a97632d0237239af7d` unverändert |
| Main | `5ad627eaaf4287553759372afe8165bd567e2f36` — unverändert (2.17.5) |

## 1. Kurzfazit

Der HR-Arbeitsbereich ist ein umfangreicher, lokal geprüfter **Local HR Assistant**-Prototyp, aber **kein Production-Produkt**: `main`/Production (2.17.5) enthält keinen HR-Arbeitsbereich; der Entwicklungsstand liegt auf Feature-/Integrationsbranches mit Preview-Version `2.18.0`, ohne R05-Abnahme, ohne Merge und ohne Production-Deployment. Die bestehende Substanz ist für **Zielbild A — Local HR Assistant** geeignet, sofern der Owner den Scope bestätigt und die In-Memory-/Safety-/No-AI-Grenzen ausdrücklich mitträgt. Zielbild B (Team Workspace) und C (Recruiting/ATS) sind vollständig unautorisierte Planungs- bzw. Langfristoptionen.

**Kernempfehlung:** Zielbild A bestätigen, Wave A als Produktspezifikation beauftragen, in Wave B nur gezielte offene Qualitäts-/A11y-Punkte prüfen (kein Fix ohne reproduzierten Befund und separate Freigabe) und Wave C ausschließlich als Release-Vorbereitung ohne R05-Ausführung/vorzeitige Freigabe behandeln.

## 2. Inventar und Ist-Klassifikation

**24 Einträge:** 14 `IMPLEMENTED_AND_TESTED`, 2 `IMPLEMENTED_PARTIAL`, 1 `LOCAL_DEMO_ONLY`, 1 `UI_PLACEHOLDER`, 3 `DOCUMENTED_ONLY`, 3 `NOT_IMPLEMENTED`, 0 `NOT_VERIFIED`.

- **Vollständig implementiert und getestet (lokal):** Workspace-Modus, HR-Shell/Navigation, Stellenbeschreibungs-Editor, Requirements Intelligence, New Work Intelligence, Interview Assistant, Interview Safety/Eligibility, Process Intelligence, Redundanzanalyse, Approval-Analyse, Deadline Intelligence, Bürokratie-Dashboard, Kommunikationsvorlagen, Zentrale HR-Suche.
- **Teilweise:** Lokaler Datenarbeitsbereich (nur Read-only-Vorschau, kein Export/Import/Apply) und HR-MOCEF-Contract v1 Alpha (Validator/Serializer/Bibliothek, unpubliziert, keine UI/Persistenz).
- **Demo-only:** HR-Übersicht mit synthetischen Fixtures.
- **Platzhalter:** HR-interner Einstellungen-Bereich (bewusst „nicht implementiert“).
- **Nur dokumentiert:** HR-Dokumenterzeugung, Visualisierung, externer AI-Transport (nur inerte Metadaten im MOCEF-Vertrag).
- **Nicht implementiert:** HR-Persistenz/API/Rollen/Mehrbenutzerbetrieb, Team-Kollaboration/echte Freigabeprozesse, Recruiting-/ATS-Plattform.
- **Nicht verifiziert:** 0 Einträge; offene Verifikationspunkte werden als UX-/Release-Residuals geführt, nicht als neue Features erfunden.

Details: [`HR_FEATURE_INVENTORY.json`](HR_FEATURE_INVENTORY.json) · [`HR_FEATURE_INVENTORY.md`](HR_FEATURE_INVENTORY.md) · [`HR_GAP_ANALYSIS.md`](HR_GAP_ANALYSIS.md).

## 3. Produktzielbilder

- **A — Local HR Assistant (`PROPOSED_NOT_APPROVED`):** lokale deterministische Assistenz für Stellenentwürfe, Anforderungsanalyse, Interviewvorbereitung, Prozess-/Freigabe-/Fristendenken, Kommunikationsvorlagen, HR-Suche und lokale Datenvorschau. Keine Bewerberakten, kein Ranking/Scoring, keine automatische Bewertung, keine echten Freigabe-/Versandprozesse, keine dauerhafte Speicherung, keine HR-Systemintegration, keine externe AI. Details: [`HR_PRODUCT_VISION.md`](HR_PRODUCT_VISION.md).
- **B — HR Team Workspace (`OPTIONAL_NOT_AUTHORIZED`):** würde Persistenz, Organisationen/Teams, Rollen/Berechtigungen, Aufgaben, gemeinsame Entwürfe, Status-/Audithistorie und echte Freigaben erfordern; nur Planungsvariante Wave D, separate Architektur-/Rechts-/Sicherheitsprüfung, keine RIS-Erweiterung.
- **C — Recruiting & ATS Platform (`FUTURE_OPTION_NOT_AUTHORIZED`):** Bewerberakten, Pipeline, Kommunikationshistorie, Termine, ATS/HRIS-Integrationen und mandantenfähiger Betrieb; langfristige Option Wave F, ausdrücklich nicht autorisiert.

## 4. Architektur und Wiederverwendung

Empfehlung für A: bestehende React-/In-Memory-Architektur innerhalb von Mays Jobsearch beibehalten; keine neue Service-/Persistenz-/Backend-Schicht; Wiederverwendung von Workspace-Isolation, HR-Shell, deterministischen Analyzern, UI-Primitives, `useAccessibleDialog`, i18n, Test-/Evidence-Mustern und MOCEF-Low-Level-Utilities (nur Vertrag). Keine parallele Auth, keine RIS-Erweiterung, keine unkontrollierte Persistenz, keine unnötigen API-Kosten. Details/Varianten für B/C: [`HR_ARCHITECTURE_REUSE.md`](HR_ARCHITECTURE_REUSE.md).

## 5. UX- und Accessibility-Lage

Bestehende Preview-Evidenz: Layout L01–L18 **18/18 je Preview**, Suche UX01–UX16 **16/16 je Preview** (+UX03b/UX05b), Responsive DE/EN **12/12 je Preview**, Safety **124/124**, HR **404/404**, MOCEF **7/7**, Build PASS, Release-Verifikation 6/6; 0 Browserfehler, 0 zusätzliche Requests, 0 suchbedingte Storage-Schreibvorgänge. Mobile-Messungen für 320/390 px (kein Overflow/keine Menüüberdeckung/44-px-Ziele/sichtbare Filter und Fokus) sind ergänzend validiert gegen die bestehende Responsive-Matrix.

**Offene Punkte:** F05 (editierbare Vorschau, dokumentierter LOW-Restpunkt), mögliche Überdeckung Back-to-Top/Demo-Reset (`OBSERVED_NOT_REPRODUCED`; kein Fix ohne Reproduktion), manueller Screenreader-Test `NOT_RUN`, keine WCAG-Konformitätsbehauptung. Details: [`HR_UX_ACCESSIBILITY_REGISTER.md`](HR_UX_ACCESSIBILITY_REGISTER.md).

## 6. Roadmap und Entscheidungen

| Wave | Ziel | Status | Aufwand |
| --- | --- | --- | --- |
| A | Product Definition (Target A, Scope, Akzeptanzkriterien, Entscheidungen) | `PLANNED_READY_FOR_OWNER_REVIEW` | S |
| B | Product Quality (gezielte UX-/A11y-Prüfung, Evidenzkonsolidierung) | `PLANNED_NOT_AUTHORIZED` | S |
| C | Release Readiness (Abhängigkeiten, Version/Checkliste; keine R05-Ausführung) | `PLANNED_NOT_AUTHORIZED` | S |
| D | Optional Team Workspace (nur Planungsvariante) | `PLANNED_NOT_AUTHORIZED` | XL |
| E | Optional Integrations (nur Planungsvariante) | `PLANNED_NOT_AUTHORIZED` | XL |
| F | Optional ATS Expansion (nur Langfristoption) | `PLANNED_NOT_AUTHORIZED` | XL |

Vollständige Wave-Steckbriefe mit allen Pflichtfeldern: [`HR_ROADMAP_WAVES_A_F.md`](HR_ROADMAP_WAVES_A_F.md) · [`HR_ROADMAP.json`](HR_ROADMAP.json).

**Offene Owner-Entscheidungen:** 12 (`OD-HR-01`–`OD-HR-12`), alle `PENDING_OWNER`; keine Entscheidung vorweggenommen. Details: [`HR_OWNER_DECISION_MATRIX.md`](HR_OWNER_DECISION_MATRIX.md) · [`HR_OWNER_DECISIONS.json`](HR_OWNER_DECISIONS.json).

## 7. Validierung (lokal, ohne Produkt-/Browser-Volltests)

| Prüfung | Ergebnis |
| --- | --- |
| Dokumentationskonsistenz / JSON-Syntax | **PASS** — 3/3 JSON valide; 24 Features, Statuszählung konsistent; 12/12 Entscheidungen `PENDING_OWNER`; alle referenzierten `OD-HR-*`-IDs aufgelöst; 0 fehlende Pflichtfelder; relative Markdown-Links gültig |
| Feature-Status-Abgleich gegen Quellcode/Evidenz | **PASS (Discovery)** — Quell-/Evidenzprüfung im Feature-Baum; Status in JSON/MD konsistent; bestehende Evidenz referenziert, nicht neu ausgeführt |
| Roadmap-Abhängigkeiten | **PASS** — A → B → C; D/E/F optional/separat; R05 separat; Wave-Steckbriefe vollständig |
| Owner-Entscheidungen vollständig | **PASS** — 12/12 dokumentiert, alle `PENDING_OWNER`; keine Entscheidung vorweggenommen |
| Keine Produktcode-/RIS-/Release-Änderungen | **PASS** — Änderungen ausschließlich `docs/hr/product-roadmap/**` plus generierter `docs/release-management/REPORT_INDEX.json` (LinkCheck-Zählerstände für die neuen Dokumente); kein Produktcode, keine RIS/AWS/Terraform-Datei |
| `npm run release:check` | **PASS** — Version 2.18.0/konsistenz, Footer, Changelog 48 Einträge |
| `npm run release:references` | **PASS** — keine neuen Link-/Referenzregressions; 24 gebrochene historische/externe Links als historische Ausnahmen; `new: 0` |
| `npm run audit:check` | **PASS** — 969 Einträge, 0 neue/known findings, 0 orphans |
| `npm run release:verify` | **PASS 6/6** — version consistency, build metadata, release readiness, report index (nach `build-report-index --write`), reference integrity, SEO build artifacts (nach `npm run build`, `dist/` ignoriert) |
| Build | **PASS** — `npm run build` erfolgreich (nur zur SEO-Build-Artefaktprüfung; keine neue Produktakzeptanz-Behauptung; `dist/` ist gitignored) |
| Secret-Scan | **PASS** — 0 Treffer in `docs/hr/product-roadmap/**` |
| Git-Diff-Check | **PASS** — `git diff --check` ohne Whitespace-Fehler |
| Produkt-/Browser-Tests | **NICHT AUSGEFÜHRT** in dieser Mission (keine Produktänderung); bestehende Evidenz nur referenziert |
| Lokaler signierter Checkpoint | nach Validierung erstellt; **kein Push**; exakter SHA im finalen Handoff |

> **In dieser Mission wurden keine vollständigen Browser- oder Produkttests ausgeführt** (keine Produktänderung; nur Dokumentation/Planung). Der lokale Build diente ausschließlich der bestehenden `release:verify`-Artefaktprüfung und erzeugt nur ignoriertes `dist/`.

## 8. Aktueller Statusblock

```text
TASK_ID: M-HR-PRODUCT-ROADMAP-01
EXECUTION_MODE: DISCOVERY_AND_PLANNING_ONLY
CURRENT_BRANCH: docs/m-hr-product-roadmap-01 (local, unpushed)
CURRENT_HEAD: baseline a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef -> local docs checkpoint (exact SHA in final handoff)

PRODUCT_TARGET_A: PROPOSED_NOT_APPROVED
PRODUCT_TARGET_B: OPTIONAL
PRODUCT_TARGET_C: FUTURE_OPTION

FEATURES_INVENTORIED: 24
FEATURES_IMPLEMENTED: 14 (IMPLEMENTED_AND_TESTED)
FEATURES_PARTIAL: 2
FEATURES_DEMO_ONLY: 1
FEATURES_PLACEHOLDER: 1
FEATURES_NOT_VERIFIED: 0
FEATURES_DOCUMENTED_ONLY: 3 (informativ)
FEATURES_NOT_IMPLEMENTED: 3 (informativ)

ARCHITECTURE_REUSE: REUSE_FIRST — bestehende React/In-Memory-Shell, Contracts, UI/i18n/Tests; keine neue Service-/Persistenzschicht in Target A
GAP_ANALYSIS: 24-Feature-Matrix + 4 Gap-Kategorien; keine neuen Sicherheitsbefunde
UX_RESIDUALS: F05 LOW; Back-to-Top/Demo-Reset OBSERVED_NOT_REPRODUCED; manueller Screenreader NOT_RUN

ROADMAP_WAVE_A: PLANNED_READY_FOR_OWNER_REVIEW
ROADMAP_WAVE_B: PLANNED_NOT_AUTHORIZED
ROADMAP_WAVE_C: PLANNED_NOT_AUTHORIZED
ROADMAP_WAVE_D: PLANNED_NOT_AUTHORIZED
ROADMAP_WAVE_E: PLANNED_NOT_AUTHORIZED
ROADMAP_WAVE_F: PLANNED_NOT_AUTHORIZED

OWNER_DECISIONS_REQUIRED: 12 (OD-HR-01..OD-HR-12, all PENDING_OWNER)

DOCUMENTATION_VALIDATION: PASS — JSON/Referenzen/Konsistenz; release:check PASS, release:references PASS (0 new), audit:check PASS, release:verify 6/6 PASS
SECRET_SCAN: PASS — 0 Treffer
GIT_DIFF_CHECK: PASS — nur Docs (docs/hr/product-roadmap/** + generierter REPORT_INDEX.json), keine Produktcode-/RIS-/Release-Änderung

LOCAL_CHECKPOINT: signed local docs-only commit after validation; exact SHA in final handoff
PUSH_STATUS: NOT_AUTHORIZED

R05_STATUS: WAITING_FOR_OWNER (0/42, UNASSIGNED, target 368672c941757c622619c4a97632d0237239af7d)
MAIN_STATUS: UNCHANGED (5ad627eaaf4287553759372afe8165bd567e2f36)
RELEASE_STATUS: NOT_AUTHORIZED
NEXT_ACTION: OWNER_REVIEW_OF_HR_PRODUCT_ROADMAP
```
