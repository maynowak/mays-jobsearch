# HR Wave B — Owner Decision Proposal

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` / `WAVE-B-DISCOVERY` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `docs/m-hr-product-roadmap-01` @ `c7a44cdcd532e65c47dfade66eeb41479341244e` |
| Historischer Vorbereitungsstatus | **`PROPOSED_NOT_APPROVED`** — reine Entscheidungsvorlage (Snapshot vor Owner-Beschluss) |
| Aktueller Owner-Beschluss | **`OD-HR-WAVE-B-SCOPE-01` — `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS` / `APPROVED` (2026-12-31)** für `WB-OD-03`, `WB-OD-04`, `WB-OD-05`, `WB-OD-07`; Implementierung **`NOT_AUTHORIZED`** |
| Wave B | **`PLANNING_APPROVED_IMPLEMENTATION_NOT_AUTHORIZED`** — Scope-Planung `APPROVED` (`OD-HR-WAVE-B-SCOPE-01`), Implementierung `NOT_AUTHORIZED`, Acceptance `NOT_STARTED` |
| Wave B Acceptance | **`NOT_STARTED`** |

> **Historischer Vorbereitungsstatus:** Dieses Dokument war die Entscheidungsvorlage vor dem Owner-Beschluss. Die historischen Empfehlungen und `PROPOSED_NOT_APPROVED`-Statuswerte bleiben als Snapshot erhalten; der aktuelle Owner-Beschluss `OD-HR-WAVE-B-SCOPE-01` (`APPROVED`, 2026-12-31) ist in Abschnitt 0 dokumentiert. Er ändert weder die zwölf Produktentscheidungen (`3 APPROVED / 9 PENDING_OWNER`) noch erteilt er eine Implementierungs-, Browser-, Produkt- oder Release-Freigabe.

## 0. Owner Decision Reconciliation (2026-12-31)

| Unterentscheidung | Scope | Historische Empfehlung | Historischer Vorschlagsstatus | Aktueller Owner-Beschluss | Approved Action | implementationAuthorized |
| --- | --- | --- | --- | --- | --- | --- |
| `WB-OD-03` | `WB-S01` | `APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | `PENDING_OWNER` | **`APPROVED`** | **`APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING`** | `false` |
| `WB-OD-04` | `WB-S02` | `REQUEST_MORE_EVIDENCE` | `PENDING_OWNER` | **`APPROVED`** | **`REQUEST_MORE_EVIDENCE`** | `false` |
| `WB-OD-05` | `WB-S03` | `APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | `PENDING_OWNER` | **`APPROVED`** | **`APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING`** | `false` |
| `WB-OD-07` | `WB-S05` | `REQUEST_MORE_EVIDENCE` | `PENDING_OWNER` | **`APPROVED`** | **`REQUEST_MORE_EVIDENCE`** | `false` |

**Owner-Beschluss:** `OD-HR-WAVE-B-SCOPE-01` (`WAVE_B_SCOPE_PLANNING`, `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `APPROVED`, 2026-12-31; `implementationAuthorized: false`). Details: [`owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md`](owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md) und [`owner-review/HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.md`](owner-review/HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.md). Die Vorschläge `WB-OD-01`, `WB-OD-02`, `WB-OD-06`, `WB-OD-08` bleiben unverändert `PROPOSED_NOT_APPROVED` und sind nicht Teil dieses Beschlusses. Die historischen Vorlagen/YAML-Blöcke unten bleiben als Snapshot erhalten.

## 1. Historische Entscheidungsvorlagen (Snapshot vor Owner-Beschluss)

| Proposal-ID | Thema | Vorgeschlagene Frage an den Owner | Empfehlung | Status |
| --- | --- | --- | --- | --- |
| `WB-OD-01` | Ergebnis-Review | Werden Kompetenzmapping (`COMPLETE_VERIFIED`) und Wave-B-Discovery (`COMPLETE / READY_FOR_OWNER_REVIEW`) als Discovery-Ergebnis angenommen? | Annahme als Discovery-Ergebnis; **keine** automatische Implementierungsfreigabe | `PROPOSED_NOT_APPROVED` |
| `WB-OD-02` | Wave-B-Umsetzung | Wird eine separate, begrenzte Wave-B-Phase autorisiert — oder bleibt Wave B zunächst `PLANNED_NOT_AUTHORIZED`? | Zunächst Review; falls später gewünscht, nur gezielte Verifikation/Doku-Klärung innerhalb Target A autorisieren. Keine Backend-/AI-/Persistenz-/HRIS-Arbeit. | `PROPOSED_NOT_APPROVED` |
| `WB-OD-03` | F05 (Editierbare Vorschau) | Wie soll F05 (LOW/OPEN) disponiert werden: zuerst reproduzieren/prüfen, Label/Erklärung als Target-A-Qualitätsverbesserung anpassen (später) oder als akzeptierter Restpunkt dokumentieren? | Zuerst Reproduktion/Begriffsabgleich; danach separate Disposition. Bestehendes `OD-HR-06` bleibt PENDING_OWNER, bis der Owner entscheidet. | `PROPOSED_NOT_APPROVED` |
| `WB-OD-04` | Back-to-Top/Demo-Reset | Wird ein gezielter Reproduktionstest (OBSERVED_NOT_REPRODUCED) bei 320/390/430/768/1024/1440 px, DE/EN, Scrollpositionen, Safe-Area/Zoom, Fokus autorisiert? | Ja, nur als gezielte Verifikation; keine Layoutänderung ohne reproduzierten Befund. Bestehendes `OD-HR-07` bleibt PENDING_OWNER. | `PROPOSED_NOT_APPROVED` |
| `WB-OD-05` | Manuelle Accessibility | Wird ein späterer manueller A11y-Prüfplan (Tastatur, Fokus, Screenreader, Semantik, Dialoge, Suche, responsive Navigation, Zoom/Kontrast) autorisiert, und mit welcher Umgebung/Ressource? | Nur Planung/Verifikation nach separater Freigabe; **`SCREENREADER_TEST: NOT_RUN`**; keine WCAG-Behauptung. | `PROPOSED_NOT_APPROVED` |
| `WB-OD-06` | Dokumentationsklärungen | Werden die Doku-Klärungen `WB-S04` (menschliche Kompetenzen, deterministische Grenzen, lokale Schutzmaßnahmen, keine AI/People-Analytics-Behauptung) als reine Dokumentationsverbesserung freigegeben? | Ja, als reine Doku-Klärung ohne Produktcode-/Verhaltensänderung, sofern separat freigegeben. | `PROPOSED_NOT_APPROVED` |
| `WB-OD-07` | Erklärbarkeitskonsistenz | Wird eine gezielte Prüfung von `COMP-GAP-A01` (Basis/Unsicherheiten/Grenzen über alle HR-Module) freigegeben? | Ja, nur Verifikation; keine UI-Änderung ohne bestätigten Befund und separate Freigabe. | `PROPOSED_NOT_APPROVED` |
| `WB-OD-08` | Future Product Candidate | Soll `WB-S06` (optionaler lokaler Entscheidungs-/Unsicherheitsnotiz-Kandidat) nur als langfristiger Discovery-Kandidat weitergeführt werden? | Nicht in Target A / nicht in Wave B; nur als unverbindlicher Future-Kandidat dokumentieren. Keine Persistenz/AI/Automatisierung. | `PROPOSED_NOT_APPROVED` |

## 2. Unveränderte bestehende Entscheidungen und Grenzen

- `OD-HR-01` APPROVED — `A_LOCAL_HR_ASSISTANT`
- `OD-HR-05` APPROVED — `IN_MEMORY_ONLY_FOR_TARGET_A`
- `OD-HR-12` APPROVED — `EXISTING_DETERMINISTIC_ANALYSIS_ONLY`; `external_ai_calls: false`; `additional_ai_billing: false`
- `OD-HR-WAVE-A-ACCEPTANCE-01` APPROVED — `ACCEPT_WAVE_A` (separate Wave-A-Abnahme, 18/18 PASS)
- Neun Produktentscheidungen bleiben `PENDING_OWNER`: `OD-HR-02`, `03`, `04`, `06`, `07`, `08`, `09`, `10`, `11` (unverändert).
- `OD-HR-WAVE-B-SCOPE-01` APPROVED (2026-12-31) — vier Wave-B-Scope-Planungs-/Evidenzaktionen (`WB-OD-03/04/05/07`); `implementationAuthorized: false`; keine neue Editierfunktion, kein reproduzierter Defekt, `SCREENREADER_TEST: NOT_RUN`, keine neue KI/Analyse-Engine.
- Wave B bleibt ohne Implementierungs-/Testfreigabe (`WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`, `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`, `WAVE_B_ACCEPTANCE: NOT_STARTED`); Wave C–F bleiben `PLANNED_NOT_AUTHORIZED`; R05 bleibt `WAITING_FOR_OWNER` (0/42, Reviewer `UNASSIGNED`).
- Keine PR, kein Merge, kein Release, kein Tag, kein Deployment, kein Push; keine Produkt-/Browser-/Build-Ausführung.

## 3. Empfohlener nächster Schritt

1. Owner liest [`HR_COMPETENCY_MAPPING_REPORT.md`](../competency-mapping/HR_COMPETENCY_MAPPING_REPORT.md) und [`HR_WAVE_B_DISCOVERY_REPORT.md`](HR_WAVE_B_DISCOVERY_REPORT.md).
2. Owner entscheidet separat über `WB-OD-01` bis `WB-OD-08`; ohne Entscheidung bleibt alles unverändert.
3. Erst danach ggf. neue, isoliert autorisierte Wave-B-Arbeit — nie automatisch.

**Historischer Next Action nach dieser Discovery:** `OWNER_REVIEW_OF_COMPETENCY_MAPPING_AND_WAVE_B_DISCOVERY`.

**Aktueller Next Action nach Owner-Beschluss:** `OWNER_REVIEW_OF_RECONCILED_WAVE_B_SCOPE`.
