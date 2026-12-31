# HR Wave A — Owner Acceptance Proposal

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` (Reconciliation: `OD-HR-WAVE-A-ACCEPTANCE-01`) |
| Phase | `WAVE_A_OWNER_ACCEPTANCE` → `GOVERNANCE_RECONCILIATION` |
| Ausführungsmodus | `CONTROLLED_DOCUMENTATION_REVIEW` / `CONTROLLED_DOCUMENTATION_RECONCILIATION` |
| Datum | 2026-12-31 |
| Aktueller Owner-Acceptance-Status | **`OWNER_ACCEPTED`** |
| Owner-Entscheidung | `OD-HR-WAVE-A-ACCEPTANCE-01` — `ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31 |
| Charakter dieses Dokuments | Ursprünglicher Vorschlag/Abnahmevorbereitung; die Annahme durch den Owner ist hiermit revisionssicher dokumentiert |
| Acceptance Report | [`HR_WAVE_A_ACCEPTANCE_REPORT.md`](HR_WAVE_A_ACCEPTANCE_REPORT.md) |
| Acceptance Matrix | [`HR_WAVE_A_ACCEPTANCE_MATRIX.json`](HR_WAVE_A_ACCEPTANCE_MATRIX.json) |
| Findings-Register | [`HR_WAVE_A_FINDINGS_REGISTER.md`](HR_WAVE_A_FINDINGS_REGISTER.md) |
| Wave-A-Spezifikation | [`HR_WAVE_A_PRODUCT_SPECIFICATION.md`](HR_WAVE_A_PRODUCT_SPECIFICATION.md) |

> **Kritische Unterscheidung:** Die fachliche Abnahmevorbereitung ist **abgeschlossen** (`ACCEPTANCE_REVIEW = COMPLETE / PREPARED`; Matrix 18/18 PASS). Der Owner hat die separate Entscheidung **`OD-HR-WAVE-A-ACCEPTANCE-01` (`ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31)** getroffen; `OWNER_ACCEPTANCE = OWNER_ACCEPTED`, `WAVE_A = OWNER_ACCEPTED`. Dieses Dokument dokumentiert den ursprünglichen Vorschlag und die nachträgliche Annahme; es autorisiert weiterhin **keine** Implementierung, keinen Push, keinen Merge, kein Release, kein Tag und kein Deployment. Findings/Residuals bleiben unverändert offen.

## 1. Was der Owner mit `ACCEPT_WAVE_A` bestätigt hat

Durch eine ausdrückliche Owner-Abnahme würde bestätigt, dass:

1. die **Wave-A-Produktspezifikation** [`HR_WAVE_A_PRODUCT_SPECIFICATION.md`](HR_WAVE_A_PRODUCT_SPECIFICATION.md) für `A_LOCAL_HR_ASSISTANT` die verbindliche Produktdefinition bildet;
2. der Produktumfang die lokalen, deterministischen HR-Fähigkeiten umfasst (Stellenentwürfe, Anforderungs-/New-Work-Analyse, Interview-/Prozessvorbereitung, Redundanz-/Approval-/Fristenanalyse, Kommunikationsvorlagen, HR-Suche, lokale Datenvorschau) und die nicht autorisierten Grenzen (Persistenz, Backend, externe AI, Bewerberakten, Ranking/Scoring, Versand, Kalender, ATS/RIS, echte Freigabeausführung) ausdrücklich ausgeschlossen bleiben;
3. die bereits durch den Owner genehmigten Entscheidungen **OD-HR-01** (`A_LOCAL_HR_ASSISTANT`), **OD-HR-05** (`IN_MEMORY_ONLY_FOR_TARGET_A`) und **OD-HR-12** (`EXISTING_DETERMINISTIC_ANALYSIS_ONLY`; `external_ai_calls: false`; `additional_ai_billing: false`) korrekt und konsistent dokumentiert sind;
4. die Feature-Klassifikation **unverändert** bleibt (24 Einträge; 14/2/1/1/3/3/0; 0 `NOT_VERIFIED`);
5. die 18 Akzeptanzkriterien `WA-AC-01`..`WA-AC-18` mit **18 PASS / 0 FAIL / 0 NOT_VERIFIED** auf nachvollziehbarer bestehender Evidenz und Quellprüfung basieren;
6. die offenen Punkte F05 (LOW/OPEN), Back-to-Top/Demo-Reset (`OBSERVED_NOT_REPRODUCED`) und manueller Screenreader (`NOT_RUN`) sowie die neun offenen Owner-Entscheidungen (`OD-HR-02/03/04/06/07/08/09/10/11`) ausdrücklich offen bleiben und vor einer späteren Release-Freigabe über separat zu autorisierende Wave B bzw. separate Owner-Entscheide behandelt werden;
7. **R05, Main, Integration und Release** unverändert isoliert bleiben: `R05_STATUS = WAITING_FOR_OWNER`, 0/42, Reviewer `UNASSIGNED`, Ziel `368672c941757c622619c4a97632d0237239af7d`; `main` = `5ad627ea…` (2.17.5); keine Merge-/Release-/Deployment-Freigabe.

## 2. Vorgeschlagene Formulierung und angenommene Owner-Entscheidung

Die folgende Formulierung war der ursprüngliche Vorschlag; der Owner hat die Annahme mit `OD-HR-WAVE-A-ACCEPTANCE-01` / `ACCEPT_WAVE_A` / `APPROVED` am 2026-12-31 erklärt:

> **Ursprünglicher Vorschlag (historisch; durch `ACCEPT_WAVE_A` angenommen):**
> „Ich nehme Wave A (`M-HR-PRODUCT-ROADMAP-01`, `WAVE_A_OWNER_ACCEPTANCE`) auf Basis des Acceptance Reports, der 18/18-PASS-Matrix, des Findings-Registers und der unveränderten Feature-Klassifikation an. Zielbild A bleibt `A_LOCAL_HR_ASSISTANT` mit `IN_MEMORY_ONLY_FOR_TARGET_A` und `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` ohne externe AI-Aufrufe und ohne zusätzliche AI-Abrechnung. F05, Back-to-Top/Demo-Reset, manueller Screenreader sowie die übrigen offenen Owner-Entscheidungen bleiben offen. Wave B–F, R05, Merge, Release, Tag und Deployment bleiben unautorisiert.“

**Revisionssichere Owner-Evidenz:** `OD-HR-WAVE-A-ACCEPTANCE-01`, `OWNER_DECISION: ACCEPT_WAVE_A`, `OWNER_DECISION_STATUS: APPROVED`, `OWNER_DECISION_DATE: 2026-12-31`, `PRODUCT_TARGET: A_LOCAL_HR_ASSISTANT`, `DATA_MODEL: IN_MEMORY_ONLY`, `AI_MODEL: EXISTING_DETERMINISTIC_ANALYSIS_ONLY`, `EXPECTED_WAVE_A_STATUS: OWNER_ACCEPTED`.

## 3. Optionen des Owners

| Option | Bedeutung | Entscheidung / Status |
| --- | --- | --- |
| `ACCEPT_WAVE_A` | Wave-A-Produktdefinition als verbindlich annehmen; offene Punkte/Entscheidungen bleiben ausdrücklich offen; keine Implementierungs-/Wave-B-/Release-Freigabe | **Vom Owner angenommen** — `OD-HR-WAVE-A-ACCEPTANCE-01`, `ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31 |
| `ACCEPT_WITH_CONDITIONS` | Annahme nur unter zusätzlichen ausdrücklich benannten Bedingungen | Nicht gewählt / keine Bedingungen dokumentiert |
| `DEFER` | Keine Abnahme; weitere Dokumentations-/Evidenzprüfung anfordern | Nicht gewählt |
| `REJECT` | Wave-A-Produktdefinition nicht annehmen | Nicht gewählt |

**Bestätigte Annahme:** `ACCEPT_WAVE_A` mit ausdrücklichem Hinweis, dass F05/Back-to-Top/Demo-Reset/manueller Screenreader und die neun offenen Entscheidungen nicht mit abgenommen oder stillschweigend freigegeben werden.

## 4. Was eine Wave-A-Abnahme ausdrücklich NICHT autorisiert

Auch bei `ACCEPT_WAVE_A` bleiben unautorisiert:

- jegliche Produktcodeänderung, neue Features, UX-/Layout-Korrekturen oder neue Backend-Dienste;
- persistente HR-Daten, Datenbank, API, Cookies/Storage/URL-Speicherung oder Server-Synchronisation;
- externe AI-/LLM-Aufrufe, zusätzliche AI-Abrechnung oder neue kostenpflichtige Dienste;
- Bewerberakten, Kandidatenranking/Scoring, automatische Bewertung, Versand, Kalenderbuchungen, ATS-/RIS-Integrationen oder echte Freigabeausführung;
- Wave-B–F-Arbeiten (einschließlich F05-/Back-to-Top-Reproduktion, manuelle A11y-Tests, MOCEF-Export/Import, Team Workspace, ATS);
- `git push`, PR-Erstellung, Merge, Release, Tag, Deployment oder R05-Änderung/-Ausführung;
- Änderung von R05-Status, R05-Ziel oder Main/Integration.

## 5. Bedingungen und offene Punkte (bleiben offen)

| Punkt | Status | Zugeordnete Entscheidung / Wave |
| --- | --- | --- |
| F05 (editierbare Vorschau) | `LOW / OPEN` | `OD-HR-06` / Wave B (separat zu autorisieren) |
| Back-to-Top / Demo-Reset | `OBSERVED_NOT_REPRODUCED` | `OD-HR-07` / Wave B (gezielter Reproduktionstest) |
| Manueller Screenreader / WCAG | `NOT_RUN` / keine WCAG-Behauptung | Wave B / späteres Release-Gate |
| HR-Settings-Platzhalter | `UI_PLACEHOLDER` | `OD-HR-04` |
| MOCEF-/Export-/Import-/Redaktions-Scope | offen / nicht implementiert | `OD-HR-08` |
| Zielbild B (Team Workspace) | optional / nicht autorisiert | `OD-HR-02` |
| Zielbild C (Recruiting/ATS) | Future Option / nicht autorisiert | `OD-HR-03` |
| Version/Release-Fahrzeug | offen; Preview 2.18.0 keine Aufnahmefreigabe | `OD-HR-09` |
| R05-Reviewperson/Ziel | `WAITING_FOR_OWNER`, 0/42, `UNASSIGNED` | `OD-HR-10` / R05-Paket |
| Integration/Main/Production | `NOT_AUTHORIZED` | `OD-HR-11` |

## 6. Entscheidungsprotokoll (durch Owner-Direktive bestätigt)

| Feld | Wert |
| --- | --- |
| Decision-ID | `OD-HR-WAVE-A-ACCEPTANCE-01` |
| Owner-Entscheidung | **`APPROVED`** |
| Gewählte Option | **`ACCEPT_WAVE_A`** |
| Bedingungen / Begründung | 18/18 PASS, 0 FAIL, 0 NOT_VERIFIED, 0 blockierende Findings; F05/Back-to-Top/Demo-Reset/manueller Screenreader und 9 offene Produktentscheidungen bleiben unverändert offen |
| Datum | **2026-12-31** |
| Owner-Bestätigung | Owner-Direktive `OD-HR-WAVE-A-ACCEPTANCE-01 — Wave A Owner Acceptance — Governance Reconciliation` |
| Danach zulässiger nächster Schritt | `OWNER_REVIEW_OF_RECONCILED_DOCUMENTATION`; Wave B–F/Produktimplementierung weiterhin nur nach separater Freigabe |

**Keine automatische Wave-B-/Release-Freigabe; Findings bleiben unverändert; R05/Main/Release unverändert.**
