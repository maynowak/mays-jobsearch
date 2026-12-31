# HR Wave B — Competency Gap Review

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

## 1. Geschützte Verteilung (unverändert)

| Klasse | Anzahl | Review-Priorität (Vorschlag) |
| --- | ---: | --- |
| `A_EXISTING_PRODUCT_GAP` | 1 | `P2` (1) |
| `B_FUTURE_DISCOVERY_CANDIDATE` | 1 | `P3` (1) |
| `C_OUT_OF_SCOPE_HR_CAPABILITY` | 3 | `P3` (3) |
| `D_DOCUMENTATION_CLARIFICATION` | 7 | `P2` (7) |
| `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | 23 | `P3` (23) |
| **Gesamt** | **35** | `P0: 0 · P1: 0 · P2: 8 · P3: 27` |

> **Unverändert:** 35 Einträge (30 Kompetenz-Summaries + 5 übergreifende), Verteilung A1/B1/C3/D7/E23; keine Umklassifikation, keine Löschung, keine Änderung des Gap-Registers oder der Feature-/Domain-Mappings. Menschliche Kompetenzen sind keine Softwarelücken.

## 2. Besondere Prüfung der A-Lücke (`CG-A01`)

| Feld | Befund |
| --- | --- |
| Gap-ID | `CG-A01` (A_EXISTING_PRODUCT_GAP) |
| Kompetenz | `HC-21` Entscheidungsfindung (menschliche Kompetenz; keine Softwareeigenschaft) |
| Betroffene Features | `HR-REQ-01`, `HR-INT-SAFE-01`, `HR-PROC-01`, `HR-BUR-01` |
| Severity / Evidenz | `LOW` / `PARTIAL` — **kein bestätigter Defekt** |
| Target A | `DIRECT` — betrifft die Qualität/Erklärbarkeit lokaler HR-Analysen |
| Wave-B-Bezug | `WB-S05` (Erklärbarkeit/Unsicherheiten), `WB-AC-10` (`P2`) |
| Owner-Entscheidung | `Ja` im Gap-Register; `WB-OD-07` historisch vorbereitet (`PENDING_OWNER`), aktuell durch `OD-HR-WAVE-B-SCOPE-01` **`APPROVED` / `REQUEST_MORE_EVIDENCE`**; `implementationAuthorization: false`; `CG-A01` bleibt `LOW/PARTIAL` |
| Empfehlung | Zuerst gezielte modulübergreifende Konsistenzprüfung; keine UI-/Produktänderung ohne bestätigten Befund und separate Freigabe. Kein automatischer Abschluss. |

## 3. B-, C-, D-, E-Einordnung

- **B — `CG-B01` (HC-21):** Optionaler nicht-persistenter Entscheidungs-/Unsicherheitsnotiz-Kandidat; **nicht Wave B/Target A**, `P3`, `DEFER`; spätere separate Discovery/Entscheidung; keine Persistenz/AI/Automatisierung.
- **C — 3 Einträge (`CG-HC-10`, `CG-HC-20`, `CG-HC-30`):** HRIS, HR-Administration/Payroll, Prompt/Generative AI; ausdrücklich außerhalb Target A; `P3`; keine Übernahme, keine Implementierung; spätere Produktstufe nur separat.
- **D — 7 Einträge (`CG-HC-04`, `CG-HC-19`, `CG-HC-26`, `CG-HC-29`, `CG-D01`, `CG-D02`, `CG-D03`):** Reine Dokumentationsklärungen zu lokalen deterministischen Analysen, Schutzmaßnahmen statt Garantie, Safety-Hinweisen statt AI-Ethik-/Rechtsprüfung und Nutzerkontrolle; `P2`; Vorschlag `WB-S04`/ggf. `WB-S05`; keine Produkt-/UI-Änderung und keine automatische Doku-Freigabe.
- **E — 23 Einträge (`CG-HC-01/02/03/05/06/07/08/09/11–18/21–25/27/28`):** Menschliche Kompetenzen; **keine Software-Feature-Lücken**; `P3`; menschliche Verantwortung dokumentieren, keine automatische Feature-Ableitung.

## 4. Vollständige Gap-Entscheidungsmatrix (35/35)

| Gap-ID | Kompetenz | Klasse | Severity | Target-Relevanz | Evidenz | Owner-Entscheidung | Features | Review-Empfehlung | Priority |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `CG-HC-01` | `HC-01` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-COMM-01, HR-INT-01, HR-JOB-01, HR-SEARCH-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-02` | `HC-02` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-INT-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-03` | `HC-03` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-WORK-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-04` | `HC-04` | `D_DOCUMENTATION_CLARIFICATION` | LOW | INDIRECT | VERIFIED | Nein | HR-BUR-01, HR-REQ-01, HR-DATA-01 | Reine Dokumentationsklärung im Rahmen `WB-S04`/ggf. `WB-S05` vorbereiten; keine Produkt-/UI-Änderung; keine automatische Doku-Freigabe; Grenzen/Unsicherheiten klar benennen. | `P2` |
| `CG-HC-05` | `HC-05` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-PROC-01, HR-BUR-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-06` | `HC-06` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-INT-SAFE-01, HR-REQ-01, HR-COMM-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-07` | `HC-07` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-COMM-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-08` | `HC-08` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-COMM-01, HR-INT-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-09` | `HC-09` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-COMM-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-10` | `HC-10` | `C_OUT_OF_SCOPE_HR_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-DATA-01, HR-MOCEF-01, HR-BACKEND-01 | Für Target A/Wave B ausgeschlossen; keine Übernahme; spätere Produktstufe nur bei separater Entscheidung. | `P3` |
| `CG-HC-11` | `HC-11` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-PROC-01, HR-BUR-01, HR-COMM-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-12` | `HC-12` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | — | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-13` | `HC-13` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-PROC-01, HR-BUR-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-14` | `HC-14` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-PROC-01, HR-APPR-01, HR-DEAD-01, HR-COMM-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-15` | `HC-15` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | — | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-16` | `HC-16` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-DEAD-01, HR-PROC-01, HR-COMM-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-17` | `HC-17` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-COLLAB-01, HR-COMM-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-18` | `HC-18` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | — | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-19` | `HC-19` | `D_DOCUMENTATION_CLARIFICATION` | LOW | INDIRECT | VERIFIED | Nein | HR-WM-01, HR-SEARCH-01, HR-DATA-01, HR-COMM-01 | Reine Dokumentationsklärung im Rahmen `WB-S04`/ggf. `WB-S05` vorbereiten; keine Produkt-/UI-Änderung; keine automatische Doku-Freigabe; Grenzen/Unsicherheiten klar benennen. | `P2` |
| `CG-HC-20` | `HC-20` | `C_OUT_OF_SCOPE_HR_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-PROC-01, HR-DEAD-01, HR-BUR-01, HR-BACKEND-01, HR-SETTINGS-01 | Für Target A/Wave B ausgeschlossen; keine Übernahme; spätere Produktstufe nur bei separater Entscheidung. | `P3` |
| `CG-HC-21` | `HC-21` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-REQ-01, HR-BUR-01, HR-INT-SAFE-01, HR-INT-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-22` | `HC-22` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-PROC-01, HR-WORK-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-23` | `HC-23` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-PROC-01, HR-REQ-01, HR-RED-01, HR-DEAD-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-24` | `HC-24` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-WORK-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-25` | `HC-25` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-AI-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-26` | `HC-26` | `D_DOCUMENTATION_CLARIFICATION` | LOW | INDIRECT | VERIFIED | Nein | HR-INT-SAFE-01, HR-REQ-01, HR-AI-01 | Reine Dokumentationsklärung im Rahmen `WB-S04`/ggf. `WB-S05` vorbereiten; keine Produkt-/UI-Änderung; keine automatische Doku-Freigabe; Grenzen/Unsicherheiten klar benennen. | `P2` |
| `CG-HC-27` | `HC-27` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-BUR-01, HR-DATA-01, HR-REQ-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-28` | `HC-28` | `E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-AI-01 | Menschliche Kompetenz – keine Softwarelücke und keine Wave-B-Implementierung; menschliche Verantwortung/Anwendungsgrenze dokumentieren; keine automatische Feature-Ableitung. | `P3` |
| `CG-HC-29` | `HC-29` | `D_DOCUMENTATION_CLARIFICATION` | LOW | INDIRECT | VERIFIED | Nein | HR-INT-01, HR-PROC-01, HR-COMM-01, HR-WM-01 | Reine Dokumentationsklärung im Rahmen `WB-S04`/ggf. `WB-S05` vorbereiten; keine Produkt-/UI-Änderung; keine automatische Doku-Freigabe; Grenzen/Unsicherheiten klar benennen. | `P2` |
| `CG-HC-30` | `HC-30` | `C_OUT_OF_SCOPE_HR_CAPABILITY` | LOW | NONE | VERIFIED | Nein | HR-AI-01, HR-COMM-01 | Für Target A/Wave B ausgeschlossen; keine Übernahme; spätere Produktstufe nur bei separater Entscheidung. | `P3` |
| `CG-A01` | `HC-21` | `A_EXISTING_PRODUCT_GAP` | LOW | DIRECT | PARTIAL | Ja — `WB-OD-07`: **`APPROVED` / `REQUEST_MORE_EVIDENCE`** (historisch `PENDING_OWNER`); `CG-A01` bleibt `LOW/PARTIAL` | HR-REQ-01, HR-INT-SAFE-01, HR-PROC-01, HR-BUR-01 | Als bestehende Target-A-Qualitäts-/Evidenzlücke LOW/PARTIAL behandeln: zuerst gezielte Konsistenzprüfung (`WB-S05`/`WB-AC-10`) nach Freigabe; kein bestätigter Defekt; keine UI-Änderung ohne Befund. Owner-Entscheidung bleibt `PENDING_OWNER` (`WB-OD-07`). | `P2` |
| `CG-B01` | `HC-21` | `B_FUTURE_DISCOVERY_CANDIDATE` | LOW | INDIRECT | PARTIAL | Ja — nur spätere separate Discovery, nicht Wave B | HR-REQ-01, HR-BUR-01, HR-INT-SAFE-01 | Nicht in Wave B/Target A aufnehmen; als optionalen nicht-persistenten Future-Discovery-Kandidaten belassen; spätere separate Entscheidung; keine Implementierung/Persistenz/AI. | `P3` |
| `CG-D01` | `HC-04` | `D_DOCUMENTATION_CLARIFICATION` | LOW | DIRECT | VERIFIED | Nein | HR-BUR-01, HR-REQ-01, HR-DATA-01 | Reine Dokumentationsklärung im Rahmen `WB-S04`/ggf. `WB-S05` vorbereiten; keine Produkt-/UI-Änderung; keine automatische Doku-Freigabe; Grenzen/Unsicherheiten klar benennen. | `P2` |
| `CG-D02` | `HC-19` | `D_DOCUMENTATION_CLARIFICATION` | LOW | DIRECT | VERIFIED | Nein | HR-WM-01, HR-COMM-01, HR-DATA-01, HR-AI-01 | Reine Dokumentationsklärung im Rahmen `WB-S04`/ggf. `WB-S05` vorbereiten; keine Produkt-/UI-Änderung; keine automatische Doku-Freigabe; Grenzen/Unsicherheiten klar benennen. | `P2` |
| `CG-D03` | `HC-26` | `D_DOCUMENTATION_CLARIFICATION` | LOW | INDIRECT | VERIFIED | Nein | HR-INT-SAFE-01, HR-REQ-01, HR-AI-01 | Reine Dokumentationsklärung im Rahmen `WB-S04`/ggf. `WB-S05` vorbereiten; keine Produkt-/UI-Änderung; keine automatische Doku-Freigabe; Grenzen/Unsicherheiten klar benennen. | `P2` |

## 5. Ergebnis

- **35/35 Gaps reconciled**, Verteilung unverändert (A1/B1/C3/D7/E23).
- **Keine neue Produktentwicklung, keine Wave-B-Implementierung, keine Änderung bestehender Register.**
- **A-Lücke:** `CG-A01` bleibt offen/zu verifizieren; **B:** nicht Wave B; **C:** ausgeschlossen; **D:** nur Doku; **E:** menschliche Kompetenz.
