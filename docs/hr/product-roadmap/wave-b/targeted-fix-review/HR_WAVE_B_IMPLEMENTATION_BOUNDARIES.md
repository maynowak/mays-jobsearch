# HR Wave B — Implementation Boundaries

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-WAVE-B-TARGETED-FIX-01` |
| Parent Task | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `OWNER_REVIEW_AND_FIX_DECISION_PREPARATION` |
| Execution Mode | `DOCS_ONLY_DECISION_PREPARATION` |
| Datum | 2026-12-31 |
| Branch | `docs/m-hr-product-roadmap-01` |
| Baseline lokal | `f76556ed71a9d351f3a5419dba0e4bc4e9693f01` · Tree `ba155464f55f9d32fc37da63a9dacf5b981a178f` |
| Expected Remote | `c7a44cdcd532e65c47dfade66eeb41479341244e` — unverändert, kein Push |
| Getestetes Produkt | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` · `a88c2f7` (erwartete SHA `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef`) |
| Produktziel | `A_LOCAL_HR_ASSISTANT` |
| Wave B | `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED` · `WAVE_B_FORMAL_ACCEPTANCE: NOT_GRANTED` |
| Grenzen | Nur Dokumentation/Entscheidungsvorbereitung. Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine neuen Browser-/Produkt-/Screenreader-Tests; kein Push/PR/Merge/Release/Tag/Deployment; keine externe AI. |

## 1. Grundsatz

Dieser Auftrag ist **reine Dokumentations- und Entscheidungsvorbereitung**. Es werden keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderungen und keine neuen Tests/Browser-/Screenreader-Sitzungen ausgeführt. Auch kleine Textkorrekturen sind Produktcodeänderungen und benötigen eine separate ausdrückliche Owner-Freigabe.

## 2. Verbindliche Grenzen für eine mögliche spätere Korrekturrunde

| Bereich | Status |
| --- | --- |
| Neue Produktfeatures | `FORBIDDEN` |
| Neues HR-Backend / Auth / Rollen | `FORBIDDEN` |
| Neue Persistenz / Datenbank / Storage | `FORBIDDEN` |
| Externe AI / KI-Funktionen | `FORBIDDEN` |
| Automatisiertes Kandidaten-Ranking / automatisierte Einstellungsentscheidungen | `FORBIDDEN` |
| ATS- / HRIS- / RIS-Erweiterung | `FORBIDDEN` |
| AWS-Operationen / Terraform-Änderungen | `FORBIDDEN` |
| Neue Produkt-/Browser-/Screenreader-Tests in diesem Auftrag | `FORBIDDEN` |
| Produktcode-/UI-Änderung in diesem Auftrag | `FORBIDDEN` |
| Push / PR / Merge / Release / Tag / Deployment | `FORBIDDEN` |
| Zusätzliche Kosten / externe Dienste | `FORBIDDEN` |

## 3. Möglicher späterer Änderungsumfang (nur falls separat freigegeben)

| Kandidat | Möglicher minimaler Umfang | Ausdrücklich ausgeschlossen |
| --- | --- | --- |
| F05 Label/Read-only | Potenziell nur `hrAlpha.job.preview` DE/EN in `src/i18n.tsx` + gezielte Tests in `src/components/HrJobDescriptionWorkspace.test.tsx`; keine Komponentenlogik-Änderung erwartet | Editierfunktion, Datenmodell, Persistenz, Bestätigungslogik, neue Requests |
| Fokus `WB-EV-FOCUS-01` | Erst manuelle Screenreader-/Tastaturprüfung; danach ggf. später eine eng begrenzte Fokus-/Orientierungsplanung (z. B. fokussierbares Ziel oder zugängliche Ankündigung) | Automatische Fokusänderung, neue Features, Backend/Persistenz, WCAG-Behauptung ohne Prüfung |
| Screenreader-Vervollständigung | Später separate manuelle Prüfung (Testautorisierung), Protokoll/Evidenz; keine Produktdateien | Automatische Testausführung, Formale Abnahme, simulierte Ansagen |

## 4. Erforderliche Gates vor jeder späteren Implementierung

1. Ausdrückliche separate Owner-Freigabe (Entweder `OD-HR-WB-F05-01`/A1 und/oder `OD-HR-WB-FOCUS-01`/B2 nach B1; neue Vorlagen sind derzeit `PENDING_OWNER`).
2. Bestehende Owner-Entscheidungen unverändert: `OD-HR-06` und `OD-HR-07` bleiben `PENDING_OWNER`; `OD-HR-WAVE-B-SCOPE-01` bleibt `APPROVED` mit 0 Implementierungsautorisierungen; `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`; `WAVE_B_FORMAL_ACCEPTANCE: NOT_GRANTED`.
3. Für Fokus: zuerst manuelle Screenreader-/Tastaturklärung (`B1`/`C1`); keine Fokusänderung ohne Evidenz und Designentscheidung. Für F05: Textwerte/Begriffsabgleich bestätigt; keine Editierfunktion.
4. Gezielte Tests/Verifikation nur nach separater Freigabe: F05 DE/EN-Label/aria-label, Vorschau read-only, Quellfelder editierbar, Bestätigungsdialog unverändert, keine fetch-/Storage-Aufrufe; Fokus ggf. Unit-/A11y-Tests, Dialog/Escape, DE/EN, keine Requests/Storage; Screenreader-Protokoll nach Plan.
5. Dokumentations-/Governance-Validierung, diff/secret scan, Report-Index-Sync, signierter lokaler Checkpoint; kein Push/PR/Merge/Release/Tag/Deployment ohne separate Freigabe.
6. Keine automatische Änderung von Feature-Klassifikationen (24), Domain-Mapping (7/50/17/15), Kompetenzmapping (30/115/69/35), Wave A (18/18), R05 (0/42, `UNASSIGNED`).

## 5. Aktueller Status

`IMPLEMENTATION_AUTHORIZATIONS: 0` · `OWNER_APPROVAL_REQUIRED: true` für die drei Decision Proposals · `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED` · `WAVE_B_FORMAL_ACCEPTANCE: NOT_GRANTED`.
