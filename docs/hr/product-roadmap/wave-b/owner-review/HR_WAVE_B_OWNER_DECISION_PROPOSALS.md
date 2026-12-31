# HR Wave B — Owner Decision Proposals (Prepared, Not Approved)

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

## 0. Aktueller Owner-Beschluss (Reconciliation, 2026-12-31)

| decisionId | scopeId | Historischer Status | Empfehlung (historisch) | Aktueller Owner-Beschluss | Approved Action | implementationAuthorization |
| --- | --- | --- | --- | --- | --- | --- |
| `WB-OD-03` | `WB-S01` | `PENDING_OWNER` | `APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | **`APPROVED`** | **`APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING`** | `false` |
| `WB-OD-04` | `WB-S02` | `PENDING_OWNER` | `REQUEST_MORE_EVIDENCE` | **`APPROVED`** | **`REQUEST_MORE_EVIDENCE`** | `false` |
| `WB-OD-05` | `WB-S03` | `PENDING_OWNER` | `APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | **`APPROVED`** | **`APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING`** | `false` |
| `WB-OD-07` | `WB-S05` | `PENDING_OWNER` | `REQUEST_MORE_EVIDENCE` | **`APPROVED`** | **`REQUEST_MORE_EVIDENCE`** | `false` |

**Owner-Beschluss:** `OD-HR-WAVE-B-SCOPE-01` (`APPROVED`, 2026-12-31; `implementationAuthorized: false`). Die historischen YAML-Blöcke unten behalten `currentStatus: PENDING_OWNER` und ihre ursprünglichen Empfehlungen als Snapshot; der aktuelle Beschluss ist in diesem Abschnitt dokumentiert. Keine Implementierung, keine Testausführung, keine Produkt-/Release-Freigabe.

## 1. Historische Übersicht der vier vorbereiteten Entscheidungen (Snapshot)

| decisionId | scopeId | Thema | currentStatus | recommendedOption | implementationAuthorization |
| --- | --- | --- | --- | --- | --- |
| `WB-OD-03` | `WB-S01` | F05 — Read-only-Vorschau vs. Label „Bearbeitbare Vorschau“ | `PENDING_OWNER` | `APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | `false` |
| `WB-OD-04` | `WB-S02` | Back-to-Top / Demo-Reset | `PENDING_OWNER` | `REQUEST_MORE_EVIDENCE` | `false` |
| `WB-OD-05` | `WB-S03` | Manuelle Accessibility-Prüfung | `PENDING_OWNER` | `APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | `false` |
| `WB-OD-07` | `WB-S05` | Konsistenzprüfung Erklärbarkeit/Unsicherheiten | `PENDING_OWNER` | `REQUEST_MORE_EVIDENCE` | `false` |

> **Keine Genehmigung:** Alle Entscheidungen sind reine Vorbereitungen. `APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` ist ausdrücklich **keine Implementierungsfreigabe**; Tests, Builds, UI-/Textänderungen oder Produktänderungen bleiben bis zu separaten ausdrücklichen Owner-Freigaben unzulässig. `implementationAuthorization: false` gilt für jede Option. Bestehende `OD-HR-*`-Status bleiben unverändert (`3 APPROVED / 9 PENDING_OWNER`).

## 2. Entscheidungsvorlagen
### WB-OD-03 — WB-S01: F05 — Read-only-Vorschau vs. Label „Bearbeitbare Vorschau“

```yaml
decisionId: WB-OD-03
scopeId: WB-S01
originalRequirement: Zuerst gezielte Reproduktion/Begriffsprüfung; danach Entscheidung, ob Label/Erklärung angepasst oder als akzeptierter
  Restpunkt dokumentiert wird. Keine Funktion „editierbare Vorschau“ ohne separate Anforderung.
currentStatus: PENDING_OWNER
decisionQuestion: Soll ein minimaler späterer Begriffs-/Erklärungsabgleich für die read-only Vorschau (keine Editierfunktion) als Planungsgegenstand
  zugelassen werden, oder bleibt F05 zunächst als Restpunkt offen?
options:
- optionId: APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING
  description: Nur spätere Planung/Verifikation gemäß Scope-Vorschlag zulassen; keine Implementierung, keine Ausführung, keine Änderung
    an Produkt/Code/Doku ohne separate Freigabe.
  consequences: Planungs-/Entscheidungsvorbereitung kann fortgesetzt werden; der Restpunkt/Prüfbedarf bleibt bis zur Evidenz und separaten
    Umsetzungsfreigabe offen.
- optionId: DEFER
  description: Vorschlag zunächst nicht weiterverfolgen; Restpunkt/Prüfbedarf bleibt unverändert offen und wird zu einem späteren Zeitpunkt
    erneut vorgelegt.
  consequences: Kein Aufwand jetzt, aber offener Restpunkt bleibt bestehen; keine Änderung an Status/Evidenz.
- optionId: REJECT
  description: Vorschlag für Wave B nicht weiterverfolgen; bestehende Klassifikation/Restpunkt bleibt unverändert, soweit nicht gesondert
    vom Owner disponiert.
  consequences: Keine Wave-B-Aktion; Restpunkt bleibt als dokumentierte Beobachtung/Lücke bestehen; keine automatische Schließung.
- optionId: REQUEST_MORE_EVIDENCE
  description: Zuerst gezielte Evidenz/Verifikation im beschriebenen Umfang anfordern; danach erneute Entscheidungsvorlage.
  consequences: Evidenzgewinn vor Disposition; kein Implementierungs- oder Änderungsauftrag; Status bleibt `PENDING_OWNER`.
recommendedOption: APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING
recommendationRationale: Kleine, klar abgegrenzte Begriffs-/Erklärungsabweichung ist durch Quellprüfung belegt; kleinste sinnvolle Option
  ist eine spätere Begriffs-/Erklärungsklärung ohne neue Editierfunktion. Zuerst Reproduktion und Disposition `OD-HR-06`; keine Implementierung.
evidence:
- '`HR_WAVE_A_FINDINGS_REGISTER.md` WAF-02/WAF-03 (F05 `LOW/OPEN`)'
- '`HR_UX_ACCESSIBILITY_REGISTER.md` WB-01'
- '`src/i18n.tsx`: `hrAlpha.job.preview` = „Bearbeitbare Vorschau“ / „Editable preview“'
- '`HrJobDescriptionWorkspace.tsx`: Vorschau als `<section>`/`<dl>` ohne Eingabefelder; Bestätigungsdialoge für Änderungen'
- '`HR_WAVE_B_SCOPE_DECISION_MATRIX.md` WB-S01'
dependencies:
- '`OD-HR-06` bleibt `PENDING_OWNER`'
- spätere gezielte Reproduktion/Verifikation nur nach separater Freigabe
- keine editierbare-Vorschau-Funktion ohne separate Anforderung
risks:
- Niedrige Schwere, aber Erwartungsabweichung/Verständnisrisiko
- Scope Creep zu einer Editierfunktion
- unbelegte Änderung ohne Reproduktion vermeiden
implementationAuthorization: false
```

### WB-OD-04 — WB-S02: Back-to-Top / Demo-Reset

```yaml
decisionId: WB-OD-04
scopeId: WB-S02
originalRequirement: Gezielter Reproduktionstest bei 320/390/430/768/1024/1440 px, DE/EN, Scrollpositionen, Safe-Area/Zoom und Fokus;
  keine Layoutänderung ohne reproduzierten Befund.
currentStatus: PENDING_OWNER
decisionQuestion: Soll zuerst eine gezielte Reproduktionsprüfung von Back-to-Top/Demo-Reset durchgeführt werden (ohne Layoutänderung),
  oder bleibt der Punkt ohne weitere Evidenz offen?
options:
- optionId: APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING
  description: Nur spätere Planung/Verifikation gemäß Scope-Vorschlag zulassen; keine Implementierung, keine Ausführung, keine Änderung
    an Produkt/Code/Doku ohne separate Freigabe.
  consequences: Planungs-/Entscheidungsvorbereitung kann fortgesetzt werden; der Restpunkt/Prüfbedarf bleibt bis zur Evidenz und separaten
    Umsetzungsfreigabe offen.
- optionId: DEFER
  description: Vorschlag zunächst nicht weiterverfolgen; Restpunkt/Prüfbedarf bleibt unverändert offen und wird zu einem späteren Zeitpunkt
    erneut vorgelegt.
  consequences: Kein Aufwand jetzt, aber offener Restpunkt bleibt bestehen; keine Änderung an Status/Evidenz.
- optionId: REJECT
  description: Vorschlag für Wave B nicht weiterverfolgen; bestehende Klassifikation/Restpunkt bleibt unverändert, soweit nicht gesondert
    vom Owner disponiert.
  consequences: Keine Wave-B-Aktion; Restpunkt bleibt als dokumentierte Beobachtung/Lücke bestehen; keine automatische Schließung.
- optionId: REQUEST_MORE_EVIDENCE
  description: Zuerst gezielte Evidenz/Verifikation im beschriebenen Umfang anfordern; danach erneute Entscheidungsvorlage.
  consequences: Evidenzgewinn vor Disposition; kein Implementierungs- oder Änderungsauftrag; Status bleibt `PENDING_OWNER`.
recommendedOption: REQUEST_MORE_EVIDENCE
recommendationRationale: Beobachtung ist ausdrücklich `OBSERVED_NOT_REPRODUCED`; ein Layout-/Codeeingriff wäre ohne Reproduktion nicht
  begründet. Zuerst gezielte Evidenz bei den definierten Viewports/DE-EN/Scroll-/Fokusbedingungen; danach separate Disposition.
evidence:
- '`HR_WAVE_A_FINDINGS_REGISTER.md` WAF-03 (`OBSERVED_NOT_REPRODUCED`)'
- '`HR_UX_ACCESSIBILITY_REGISTER.md` WB-02'
- '`HR_WAVE_B_DISCOVERY_REPORT.md` WB-02'
- '`src/components/HrDemoOverview.tsx`: lokaler Reset setzt nur Overview-Snapshot'
- 'Owner-Produktbewertung S. 7: beobachtete mögliche Überdeckung, nicht systematisch gemessen'
dependencies:
- '`OD-HR-07` bleibt `PENDING_OWNER`'
- gezielter späterer Reproduktionstest bei 320/390/430/768/1024/1440 px, DE/EN, Scrollpositionen, Safe-Area/Zoom, Fokus
- keine Layoutänderung ohne reproduzierten Befund
risks:
- Kein bestätigter Defekt; falsche Defektbehandlung vermeiden
- Überdeckung könnte unentdeckt bleiben
- unbeabsichtigte Änderung der Demo-Reset-/Layout-Semantik
implementationAuthorization: false
```

### WB-OD-05 — WB-S03: Manuelle Accessibility-Prüfung

```yaml
decisionId: WB-OD-05
scopeId: WB-S03
originalRequirement: Plan für Tastatur, Fokus, Screenreader, Semantik, Dialoge, Suchergebnisse, responsive Navigation, Zoom/Kontrast;
  nur nach separater Freigabe ausführen. Keine WCAG-Behauptung.
currentStatus: PENDING_OWNER
decisionQuestion: Soll ein späterer manueller Accessibility-Prüfplan (Tastatur, Fokus, Screenreader, Semantik, Dialoge, Suchergebnisse,
  responsive Navigation, Zoom/Kontrast) als Planungs-/Verifikationsgegenstand zugelassen werden?
options:
- optionId: APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING
  description: Nur spätere Planung/Verifikation im Sinne eines manuellen A11y-Prüfplans zulassen; keine Testausführung/Implementierung
    durch diese Option; keine WCAG-Behauptung.
  consequences: Planungs-/Entscheidungsvorbereitung kann fortgesetzt werden; der Restpunkt/Prüfbedarf bleibt bis zur Evidenz und separaten
    Umsetzungsfreigabe offen.
- optionId: DEFER
  description: Vorschlag zunächst nicht weiterverfolgen; Restpunkt/Prüfbedarf bleibt unverändert offen und wird zu einem späteren Zeitpunkt
    erneut vorgelegt.
  consequences: Kein Aufwand jetzt, aber offener Restpunkt bleibt bestehen; keine Änderung an Status/Evidenz.
- optionId: REJECT
  description: Vorschlag für Wave B nicht weiterverfolgen; bestehende Klassifikation/Restpunkt bleibt unverändert, soweit nicht gesondert
    vom Owner disponiert.
  consequences: Keine Wave-B-Aktion; Restpunkt bleibt als dokumentierte Beobachtung/Lücke bestehen; keine automatische Schließung.
- optionId: REQUEST_MORE_EVIDENCE
  description: Zuerst gezielte Evidenz/Verifikation im beschriebenen Umfang anfordern; danach erneute Entscheidungsvorlage.
  consequences: Evidenzgewinn vor Disposition; kein Implementierungs- oder Änderungsauftrag; Status bleibt `PENDING_OWNER`.
recommendedOption: APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING
recommendationRationale: Accessibility ist Target-A-relevant; automatisierte/Preview-Evidenz existiert, aber manueller Screenreader-/Tastatur-/Fokus-/Zoom-/Kontrastbedarf
  ist `NOT_RUN` bzw. nicht gemessen. Empfohlen wird nur die spätere Planung/Verifikation (keine Implementierung, keine WCAG-Behauptung).
evidence:
- '`HR_WAVE_A_FINDINGS_REGISTER.md` WAF-04 (`MANUAL_SCREENREADER: NOT_RUN`)'
- '`HR_UX_ACCESSIBILITY_REGISTER.md` WB-03/WB-06 und manueller Prüfplan'
- '`HR_WAVE_B_DISCOVERY_REPORT.md` WB-03/WB-04'
- Bestehende Layout-/Such-/Responsive-Evidenz (L01–L18, UX01–UX16, responsive 12/12 je Preview)
- 'Live-Bericht: Kontrast/Zoom nicht gemessen; mobile Live-Prüfung 320/390 nicht unabhängig ausgeführt'
dependencies:
- separate spätere A11y-Prüf-/Ausführungsfreigabe
- zu bestätigende Umgebung/Ressource (z. B. Browser + Screenreader)
- keine Produktänderung ohne Befund und separate Freigabe
- Release-Gates `OD-HR-09/10/11` bleiben unabhängig
risks:
- Unbekannte manuelle Barrieren
- unzulässige WCAG-Ableitung aus automatisierten Tests
- Aufwand/Umgebungsabhängigkeit
- kein bestätigter P0-Blocker
implementationAuthorization: false
```

### WB-OD-07 — WB-S05: Konsistenzprüfung Erklärbarkeit/Unsicherheiten

```yaml
decisionId: WB-OD-07
scopeId: WB-S05
originalRequirement: Prüfen, ob Basis-/Unsicherheits-/Grenzhinweise deterministischer Analysen über alle HR-Module konsistent sichtbar
  sind. Kein bestätigter Defekt; keine Änderung ohne Evidenz.
currentStatus: PENDING_OWNER
decisionQuestion: Soll zuerst eine gezielte Konsistenzprüfung der Erklärbarkeit/Unsicherheiten über die bestehenden HR-Module erfolgen,
  bevor über mögliche UI-/Doku-Klärungen entschieden wird?
options:
- optionId: APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING
  description: Nur spätere Planung/Verifikation gemäß Scope-Vorschlag zulassen; keine Implementierung, keine Ausführung, keine Änderung
    an Produkt/Code/Doku ohne separate Freigabe.
  consequences: Planungs-/Entscheidungsvorbereitung kann fortgesetzt werden; der Restpunkt/Prüfbedarf bleibt bis zur Evidenz und separaten
    Umsetzungsfreigabe offen.
- optionId: DEFER
  description: Vorschlag zunächst nicht weiterverfolgen; Restpunkt/Prüfbedarf bleibt unverändert offen und wird zu einem späteren Zeitpunkt
    erneut vorgelegt.
  consequences: Kein Aufwand jetzt, aber offener Restpunkt bleibt bestehen; keine Änderung an Status/Evidenz.
- optionId: REJECT
  description: Vorschlag für Wave B nicht weiterverfolgen; bestehende Klassifikation/Restpunkt bleibt unverändert, soweit nicht gesondert
    vom Owner disponiert.
  consequences: Keine Wave-B-Aktion; Restpunkt bleibt als dokumentierte Beobachtung/Lücke bestehen; keine automatische Schließung.
- optionId: REQUEST_MORE_EVIDENCE
  description: Zuerst gezielte Evidenz/Verifikation im beschriebenen Umfang anfordern; danach erneute Entscheidungsvorlage.
  consequences: Evidenzgewinn vor Disposition; kein Implementierungs- oder Änderungsauftrag; Status bleibt `PENDING_OWNER`.
recommendedOption: REQUEST_MORE_EVIDENCE
recommendationRationale: '`CG-A01` ist `LOW / PARTIAL` und ausdrücklich kein bestätigter Defekt; eine UI-Änderung wäre ohne frische
  modulübergreifende Konsistenzprüfung nicht begründet. Zuerst Evidenz/Review; danach separate Entscheidung über minimale Klärung.'
evidence:
- '`HR_COMPETENCY_GAP_REGISTER.md` `CG-A01` (LOW/PARTIAL; HC-21; HR-REQ-01, HR-INT-SAFE-01, HR-PROC-01, HR-BUR-01)'
- '`HR_WAVE_B_COMPETENCY_IMPLICATIONS.md`'
- '`HR_WAVE_A_FINDINGS_REGISTER.md` WAF-10/WAF-11'
- bestehende Quell-/Basis-/Unsicherheitsangaben und Bestätigungsdialoge
dependencies:
- '`WB-S05`/`WB-AC-10`; frische Konsistenzprüfung über alle HR-Module'
- ggf. `OD-HR-06` für F05-Terminologie
- keine UI-Änderung ohne bestätigten Befund und separate Freigabe
risks:
- Inkonsistente Erklärbarkeit/Unsicherheitskommunikation
- Überinterpretation deterministischer Analysen
- vorschnelle UI-Änderung ohne Evidenz
implementationAuthorization: false
```
