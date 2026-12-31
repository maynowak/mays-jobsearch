# HR Wave B — Prioritized Scope Proposal

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` / `WAVE-B_OWNER_REVIEW` |
| Datum | 2026-12-31 |
| Ausführungsmodus | `OWNER_REVIEW_PREPARATION_ONLY` |
| Branch | `docs/m-hr-product-roadmap-01` |
| Baseline lokal | `0899b72a2b0b11670391741a295c2d1c772f8870` (Tree `c91795253d24a2087a67545e35c9b155ffe447f6`) |
| Baseline remote | `c7a44cdcd532e65c47dfade66eeb41479341244e` — unverändert, kein Push |
| Produktziel | `A_LOCAL_HR_ASSISTANT` · `IN_MEMORY_ONLY` · `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` |
| Wave B | **`PLANNING_APPROVED_IMPLEMENTATION_NOT_AUTHORIZED`** · `WAVE_B_DISCOVERY: COMPLETE` · `WAVE_B_OWNER_SCOPE_PLANNING: APPROVED` (`OD-HR-WAVE-B-SCOPE-01`) · Implementation `NOT_AUTHORIZED` · Acceptance `NOT_STARTED` |
| Owner-Entscheidung | **`OD-HR-WAVE-B-SCOPE-01` — `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS` / `APPROVED` (2026-12-31)**; vier Planungs-/Evidenzaktionen genehmigt; historische Vorbereitungsstände als Snapshot erhalten; Implementierung `NOT_AUTHORIZED` |
| Screenreader | **`NOT_RUN`** — keine WCAG-Konformitätsbehauptung |

> **Grenzen:** Reine Dokumentations-/Entscheidungsvorbereitung. Keine Produkt-, Backend-, Persistenz-, RIS-, AWS- oder Terraform-Änderung; keine Browser-/Produkttests; kein Build; kein Push/PR/Merge/Release/Tag/Deployment. Keine externe AI, keine zusätzlichen Kosten. Bestehende Entscheidungen und Schutzwerte bleiben unverändert.

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-WAVE-B-SCOPE-01` (`WAVE_B_SCOPE_PLANNING`, `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `APPROVED`) bestätigt vier getrennte Planungs-/Evidenzaktionen: `WB-OD-03`/`WB-S01` (`APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING`; F05 bleibt `LOW/OPEN`), `WB-OD-04`/`WB-S02` (`REQUEST_MORE_EVIDENCE`; `OBSERVED_NOT_REPRODUCED`), `WB-OD-05`/`WB-S03` (`APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING`; `SCREENREADER_TEST: NOT_RUN`, Ausführung separat), `WB-OD-07`/`WB-S05` (`REQUEST_MORE_EVIDENCE`; `CG-A01 LOW/PARTIAL`). Die historischen Empfehlungen/Statuswerte in diesem Dokument bleiben als Review-Snapshot erhalten; aktuelle Entscheidung: [`HR_WAVE_B_OWNER_SCOPE_DECISION.md`](HR_WAVE_B_OWNER_SCOPE_DECISION.md), [`HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.md`](HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.md). **Keine Implementierungs-/Produkt-/Browser-/Build-/Release-Freigabe:** `WAVE_B: PLANNING_APPROVED_IMPLEMENTATION_NOT_AUTHORIZED`, `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`, `WAVE_B_ACCEPTANCE: NOT_STARTED`, `SCREENREADER_TEST: NOT_RUN`; zwölf Produktentscheidungen unverändert `3 APPROVED / 9 PENDING_OWNER`.

## 1. Prioritätsmodell

| Priorität | Bedeutung |
| --- | --- |
| `P0` | Blockierende Sicherheits- oder Funktionslücke |
| `P1` | Hohe Relevanz für Target A |
| `P2` | Sinnvolle Qualitätsverbesserung |
| `P3` | Optional oder später |

> **Evidenzbasierung:** Es wird **kein** künstlicher P0-Blocker erzeugt. Die einzige P0-Zeile ist bewusst leer, weil keine bestätigte blockierende Sicherheits-/Funktionslücke vorliegt.

## 2. Vorgeschlagene Wave-B-Baseline

| Priorität | Kandidaten | Scope-/Akzeptanzbezug | Abhängigkeiten | Risiken | Owner-Entscheidung | Implementierung |
| --- | --- | --- | --- | --- | --- | --- |
| `P0` | — | — | — | Keine bestätigte blockierende Lücke | — | `NOT_AUTHORIZED` |
| `P1` | Manuelle Accessibility-Verifikation (Tastatur, Fokus, Screenreader; Semantik/Zoom/Kontrast unterstützend) | `WB-S03`; `WB-AC-03`, `WB-AC-04`, `WB-AC-05`, unterstützend `06`, `07`, `09` | Bestehende Preview-/Komponentenevidenz; spätere A11y-Prüf-/Ausführungsfreigabe (`WB-OD-05`-Vorbereitung); `SCREENREADER_TEST: NOT_RUN` | Unbekannte manuelle Barrieren; Umgebungsaufwand; keine WCAG-Ableitung aus automatisierten Tests | `Ja` — `PENDING_OWNER` | `false` |
| `P1` | Governance-Guardrail (Querschnitt, kein Produkt-Candidate) | `WB-AC-12`; geschützte Werte | Bestehende Validatoren/Diff-/Secret-Scan | Unautorisierte Scope-/Governance-Änderung; kein Produktdefekt | `Ja` (separate Freigabe jeder Änderung) | `false` |
| `P2` | F05 — read-only Vorschau vs. Label „Bearbeitbare Vorschau“ | `WB-S01`; `WB-AC-01` | `OD-HR-06` (`PENDING_OWNER`); Reproduktion/Begriffsprüfung; Quelle `i18n`/`HrJobDescriptionWorkspace` | Erwartungsabweichung; Scope Creep zu Editierfunktion; keine unbelegte Änderung | `Ja` — `PENDING_OWNER` | `false` |
| `P2` | Back-to-Top / Demo-Reset — gezielte spätere Reproduktion | `WB-S02`; `WB-AC-02` | `OD-HR-07` (`PENDING_OWNER`); 320–1440 px/DE-EN/Scroll/Fokus | Beobachtung nicht reproduziert; falsche Defektdeklaration; Layout-/Reset-Semantik | `Ja` — `PENDING_OWNER` | `false` |
| `P2` | Dokumentationsklärungen zu menschlichen Kompetenzen/KI-/Produktgrenzen | `WB-S04`; `WB-AC-11`; `CG-D01..D03`, D-Gaps | Doku-Freigabe separat (`WB-OD-06`-Vorbereitung); keine Produkt-/Browserabhängigkeit | Missverständliche Produkt-/Rechts-/Analytics-Erwartung; Scope Creep | `Nein` (Doku-Freigabe separat) | `false` |
| `P2` | Erklärbarkeit/Unsicherheiten — gezielte Konsistenzprüfung | `WB-S05`; `WB-AC-10`; `CG-A01` | `CG-A01` `LOW/PARTIAL`; `WB-OD-07` (`PENDING_OWNER`); modulübergreifende Evidenz fehlt | Inkonsistente Erklärbarkeit; Überinterpretation; vorschnelle UI-Änderung | `Ja` — `PENDING_OWNER` | `false` |
| `P3` | Optionale unabhängige mobile Live-Prüfung 320/390 px | `WB-AC-08`; `WB-04` | Bestehende responsive 12/12 je Preview; separate Freigabe/Bedarf | Unnötige Wiederholung grüner Evidenz; mobile Barriere unentdeckt | `Ja` (nur optional/bei Bedarf) | `false` |
| `P3` | Optionaler lokaler Entscheidungs-/Unsicherheitsnotiz-Kandidat | `WB-S06`; `CG-B01` | Nur spätere separate Discovery; keine Persistenz/AI/Automatisierung | Scope Creep; Missverständnis als autorisierte Funktion | `Nein` (nicht Wave B; spätere separate Discovery) | `false` |
| `P3` | Backend/Persistenz/Rollen/HRIS/Payroll/ATS/Kalender/Versand | `WB-S07`; C-Gaps (`CG-HC-10/20/30`) | Waves C–F `PLANNED_NOT_AUTHORIZED`; `OD-HR-02/03/04/08` unverändert | Unzulässige Scope-/Architektur-/Datenschutz-/Betriebsrisiken | `Nein` (ausgeschlossen) | `false` |
| `P3` | Externe AI, generative Prompts, Ranking/Auswahl, KI-News | `WB-S08`; `OD-HR-12`; HC-25/28/30 | `OD-HR-12` APPROVED; Verbot externe Calls/Zusatzkosten | Verdeckte AI/Kosten, Bias/Datenschutz/Rechtsrisiko, Automatisierungsüberdehnung | `Nein` (bestehende AI-Grenze) | `false` |
| `P3` | Wiederholung bereits grüner Tests ohne Anlass | `WB-S09` | Bestehende Matrizen 18/18, 16/16, 12/12, 124/124, 404/404, 7/7 | Unnötige Testkosten; Verschleierung neuer Evidenzbedarfe | `Nein` (keine Aktion ohne Anlass) | `false` |

## 3. Ausdrücklich ausgeschlossene Funktionen (nicht Target A / nicht Wave B)

- **Keine** ATS-, HRIS-, Payroll-, Performance-Management- oder Compensation-Funktionen.
- **Keine** Backend-, Auth-, Persistenz-, Datenbank- oder Integrationsarbeiten (nur als gekennzeichnete spätere Produktoption außerhalb dieser Review).
- **Keine** externe AI, kein Prompting, keine KI-Rangliste/-Auswahl, keine KI-News, keine automatisierten Bewerberbewertungen oder Einstellungsentscheidungen; `external_ai_calls: false`, `additional_ai_billing: false`.
- **Keine** Kommunikationsversendung/E-Mail/CRM, kein Export/Import/Apply, keine neue Editierfunktion für die read-only Vorschau.
- **Keine** Produkt-, Browser- oder Build-Tests in dieser Review; keine Implementierung ohne separate Freigabe.

## 4. Abhängigkeiten und Risiken der Baseline

- **Entscheidungsabhängigkeit:** Die vier Scope-Vorschläge bleiben klassifikatorisch `REQUIRES_OWNER_DECISION`; ihre Planungs-/Evidenzaktionen (`WB-OD-03`, `WB-OD-04`, `WB-OD-05`, `WB-OD-07`) sind historisch `PENDING_OWNER` und aktuell durch `OD-HR-WAVE-B-SCOPE-01` **`APPROVED`** (Planung/Evidenz, `implementationAuthorized: false`). Bestehende `OD-HR-06`/`OD-HR-07` bleiben `PENDING_OWNER`; `3 APPROVED / 9 PENDING_OWNER` unverändert.
- **Evidenzabhängigkeit:** `SCREENREADER_TEST: NOT_RUN`; F05 `LOW/OPEN`; Back-to-Top/Demo-Reset `OBSERVED_NOT_REPRODUCED`; `CG-A01` `LOW/PARTIAL`; Kontrast/Zoom nicht gemessen; mobile Live-Prüfung 320/390 nicht unabhängig ausgeführt.
- **Governance-Abhängigkeit:** Waves B–F `PLANNED_NOT_AUTHORIZED`; R05 `WAITING_FOR_OWNER` (0/42, `UNASSIGNED`, Target `368672c941757c622619c4a97632d0237239af7d`); `OD-HR-09/10/11` unverändert; keine Freigabe für Merge/Release/Deployment.
- **Risiko-Wächter:** Keine Ergebnisbehauptung ohne Evidenz; keine WCAG-/Rechts-/Datenschutz-Konformitätsbehauptung; keine unbelegte Defektbehebung; keine Ausweitung in Backend/AI/HRIS.

## 5. Empfohlene Reihenfolge (nur nach separater Freigabe)

1. Owner-Beschluss `OD-HR-WAVE-B-SCOPE-01` (`APPROVED`, 2026-12-31) ist dokumentiert; nächster Schritt ist `OWNER_REVIEW_OF_RECONCILED_WAVE_B_SCOPE`. Keine automatische Implementierung/Testausführung.
2. Nur bei Freigabe: gezielte manuelle Accessibility-Verifikation (P1) und gezielte Evidenzarbeit für F05/Back-to-Top/`CG-A01` planen; keine automatische Ausführung.
3. Bestätigte Befunde dokumentieren; nur bei bestätigtem Befund separate Implementierungsfreigabe für minimale Target-A-Qualitätsmaßnahmen beantragen.
4. Nach Umsetzung separate Verifikation/Akzeptanzprüfung; alle 12 Kriterien bleiben bis dahin `NOT_STARTED`.
5. Keine automatische Wave-B-Implementierung; keine Änderung an Schutz-/Governance-Werten.
