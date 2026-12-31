# HR Wave A — Owner Acceptance Proposal

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `WAVE_A_OWNER_ACCEPTANCE` |
| Ausführungsmodus | `CONTROLLED_DOCUMENTATION_REVIEW` |
| Datum | 2026-12-31 |
| Aktueller Owner-Acceptance-Status | **`PENDING_OWNER`** |
| Charakter dieses Dokuments | **Vorschlag / Abnahmevorbereitung** — keine vollzogene Owner-Freigabe |
| Acceptance Report | [`HR_WAVE_A_ACCEPTANCE_REPORT.md`](HR_WAVE_A_ACCEPTANCE_REPORT.md) |
| Acceptance Matrix | [`HR_WAVE_A_ACCEPTANCE_MATRIX.json`](HR_WAVE_A_ACCEPTANCE_MATRIX.json) |
| Findings-Register | [`HR_WAVE_A_FINDINGS_REGISTER.md`](HR_WAVE_A_FINDINGS_REGISTER.md) |
| Wave-A-Spezifikation | [`HR_WAVE_A_PRODUCT_SPECIFICATION.md`](HR_WAVE_A_PRODUCT_SPECIFICATION.md) |

> **Kritische Unterscheidung:** Die fachliche Abnahmevorbereitung ist **abgeschlossen** (`ACCEPTANCE_REVIEW = COMPLETE / PREPARED`; Matrix 18/18 PASS). Die **tatsächliche Owner-Abnahme ist nicht erteilt**: `OWNER_ACCEPTANCE = PENDING_OWNER`. Dieses Dokument ersetzt keine Owner-Entscheidung und autorisiert keine Implementierung, keinen Push, keinen Merge, kein Release, kein Tag und kein Deployment.

## 1. Was der Owner bestätigen würde

Durch eine ausdrückliche Owner-Abnahme würde bestätigt, dass:

1. die **Wave-A-Produktspezifikation** [`HR_WAVE_A_PRODUCT_SPECIFICATION.md`](HR_WAVE_A_PRODUCT_SPECIFICATION.md) für `A_LOCAL_HR_ASSISTANT` die verbindliche Produktdefinition bildet;
2. der Produktumfang die lokalen, deterministischen HR-Fähigkeiten umfasst (Stellenentwürfe, Anforderungs-/New-Work-Analyse, Interview-/Prozessvorbereitung, Redundanz-/Approval-/Fristenanalyse, Kommunikationsvorlagen, HR-Suche, lokale Datenvorschau) und die nicht autorisierten Grenzen (Persistenz, Backend, externe AI, Bewerberakten, Ranking/Scoring, Versand, Kalender, ATS/RIS, echte Freigabeausführung) ausdrücklich ausgeschlossen bleiben;
3. die bereits durch den Owner genehmigten Entscheidungen **OD-HR-01** (`A_LOCAL_HR_ASSISTANT`), **OD-HR-05** (`IN_MEMORY_ONLY_FOR_TARGET_A`) und **OD-HR-12** (`EXISTING_DETERMINISTIC_ANALYSIS_ONLY`; `external_ai_calls: false`; `additional_ai_billing: false`) korrekt und konsistent dokumentiert sind;
4. die Feature-Klassifikation **unverändert** bleibt (24 Einträge; 14/2/1/1/3/3/0; 0 `NOT_VERIFIED`);
5. die 18 Akzeptanzkriterien `WA-AC-01`..`WA-AC-18` mit **18 PASS / 0 FAIL / 0 NOT_VERIFIED** auf nachvollziehbarer bestehender Evidenz und Quellprüfung basieren;
6. die offenen Punkte F05 (LOW/OPEN), Back-to-Top/Demo-Reset (`OBSERVED_NOT_REPRODUCED`) und manueller Screenreader (`NOT_RUN`) sowie die neun offenen Owner-Entscheidungen (`OD-HR-02/03/04/06/07/08/09/10/11`) ausdrücklich offen bleiben und vor einer späteren Release-Freigabe über separat zu autorisierende Wave B bzw. separate Owner-Entscheide behandelt werden;
7. **R05, Main, Integration und Release** unverändert isoliert bleiben: `R05_STATUS = WAITING_FOR_OWNER`, 0/42, Reviewer `UNASSIGNED`, Ziel `368672c941757c622619c4a97632d0237239af7d`; `main` = `5ad627ea…` (2.17.5); keine Merge-/Release-/Deployment-Freigabe.

## 2. Vorgeschlagene Formulierung für die Owner-Entscheidung

Die folgende Formulierung ist **nur ein Vorschlag** und wird erst durch eine ausdrückliche Owner-Erklärung wirksam:

> **Empfohlene Owner-Erklärung (nicht abgegeben):**
> „Ich nehme Wave A (`M-HR-PRODUCT-ROADMAP-01`, `WAVE_A_OWNER_ACCEPTANCE`) auf Basis des Acceptance Reports, der 18/18-PASS-Matrix, des Findings-Registers und der unveränderten Feature-Klassifikation an. Zielbild A bleibt `A_LOCAL_HR_ASSISTANT` mit `IN_MEMORY_ONLY_FOR_TARGET_A` und `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` ohne externe AI-Aufrufe und ohne zusätzliche AI-Abrechnung. F05, Back-to-Top/Demo-Reset, manueller Screenreader sowie die übrigen offenen Owner-Entscheidungen bleiben offen. Wave B–F, R05, Merge, Release, Tag und Deployment bleiben unautorisiert.“

## 3. Optionen des Owners

| Option | Bedeutung | Empfehlung des Commanders |
| --- | --- | --- |
| `ACCEPT_WAVE_A` | Wave-A-Produktdefinition als verbindlich annehmen; offene Punkte/Entscheidungen bleiben ausdrücklich offen; keine Implementierungs-/Wave-B-/Release-Freigabe | **Empfohlen** — die Abnahmevorbereitung ist vollständig, 18/18 PASS, keine FAIL-/NOT_VERIFIED-Kriterien; offene Residuals sind transparent und Wave B zugeordnet |
| `ACCEPT_WITH_CONDITIONS` | Annahme nur unter zusätzlichen ausdrücklich benannten Bedingungen (z. B. bestimmte Residuals vor weiterer Planung klären) | Zulässig; Bedingungen müssten explizit ergänzt und dokumentiert werden |
| `DEFER` | Keine Abnahme; weitere Dokumentations-/Evidenzprüfung anfordern | Zulässig; keine automatische Wirkung |
| `REJECT` | Wave-A-Produktdefinition nicht annehmen; Begründung dokumentieren | Zulässig; keine automatische Wirkung |

**Empfehlung:** `ACCEPT_WAVE_A` mit ausdrücklichem Hinweis, dass F05/Back-to-Top/Demo-Reset/manueller Screenreader und die neun offenen Entscheidungen nicht mit abgenommen oder stillschweigend freigegeben werden.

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

## 6. Entscheidungsprotokoll (leer — nicht ausgefüllt)

| Feld | Wert |
| --- | --- |
| Owner-Entscheidung | `PENDING_OWNER` |
| Gewählte Option (`ACCEPT_WAVE_A` / `ACCEPT_WITH_CONDITIONS` / `DEFER` / `REJECT`) |  |
| Bedingungen / Begründung |  |
| Datum |  |
| Owner-Bestätigung |  |
| Danach zulässiger nächster Schritt | erst nach separater Freigabe: z. B. Wave-B-Review/-Autorisierung oder weitere Dokumentationsklärung |

**Keine automatische Übernahme, keine Signatur im Namen des Owners, keine Wave-B-Freigabe durch dieses Dokument.**
