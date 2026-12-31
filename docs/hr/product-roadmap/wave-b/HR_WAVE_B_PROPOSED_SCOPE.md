# HR Wave B — Proposed Scope (Discovery only)

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` / `WAVE-B-DISCOVERY` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `docs/m-hr-product-roadmap-01` @ `c7a44cdcd532e65c47dfade66eeb41479341244e` |
| Ziel | `A_LOCAL_HR_ASSISTANT` — `IN_MEMORY_ONLY` — `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` |
| Wave B | **`PLANNING_APPROVED_IMPLEMENTATION_NOT_AUTHORIZED`** — Scope-Planung `APPROVED` (`OD-HR-WAVE-B-SCOPE-01`), Implementierung `NOT_AUTHORIZED`, alle Vorschläge bleiben unverbindlich/ohne Implementierungsfreigabe |
| Wave B Acceptance | **`NOT_STARTED`** |
| Implementation | **`NOT_AUTHORIZED`** |

> **Verbindlichkeit:** Dieses Dokument ist ein **Vorschlag** zur Owner-Entscheidung. Es autorisiert keine Implementierung, keinen Testlauf, keinen Build, keinen Push und keine Änderung an Produktcode, Backend, Persistenz, RIS, AWS oder Terraform. Jede spätere Umsetzung benötigt eine separate ausdrückliche Owner-Freigabe.

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-WAVE-B-SCOPE-01` (`WAVE_B_SCOPE_PLANNING`, `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `APPROVED`) bestätigt vier Planungs-/Evidenzaktionen (`WB-OD-03`, `WB-OD-04`, `WB-OD-05`, `WB-OD-07`; `implementationAuthorized: false`). Aktueller Status: `WAVE_B_DISCOVERY: COMPLETE`, `WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`, `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`, `WAVE_B_ACCEPTANCE: NOT_STARTED`, `AC_TOTAL: 12 / AC_PASS: 0 / AC_FAIL: 0 / AC_NOT_STARTED: 12`, `SCREENREADER_TEST: NOT_RUN`; zwölf Produktentscheidungen unverändert `3 APPROVED / 9 PENDING_OWNER`. Historische Discovery-/Proposal-Snapshots unten bleiben erhalten; aktuelle Entscheidung siehe [`owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md`](owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md).

## 1. Klassifikation der Wave-B-Vorschläge

Zulässige Klassen: `TARGET_A_QUALITY_IMPROVEMENT`, `TARGET_A_DOCUMENTATION_IMPROVEMENT`, `FUTURE_PRODUCT_DISCOVERY`, `OUT_OF_SCOPE`, `REQUIRES_OWNER_DECISION`.

| Vorschlag-ID | Thema | Bezug | Klassifikation | Vorgeschlagener Inhalt | implementationAuthorized | Owner-Entscheidung |
| --- | --- | --- | --- | --- | --- | --- |
| `WB-S01` | F05 — Read-only-Vorschau vs. Label „Bearbeitbare Vorschau“ | WB-01 / F05 | `REQUIRES_OWNER_DECISION` (Disposition; bei Freigabe `TARGET_A_QUALITY_IMPROVEMENT`) | Zuerst gezielte Reproduktion/Begriffsprüfung; danach Entscheidung, ob Label/Erklärung angepasst oder als akzeptierter Restpunkt dokumentiert wird. Keine Funktion „editierbare Vorschau“ ohne separate Anforderung. | `false` | `OD-HR-06` (PENDING_OWNER) |
| `WB-S02` | Back-to-Top / Demo-Reset | WB-02 | `REQUIRES_OWNER_DECISION` (bei Reproduktion `TARGET_A_QUALITY_IMPROVEMENT`) | Gezielter Reproduktionstest bei 320/390/430/768/1024/1440 px, DE/EN, Scrollpositionen, Safe-Area/Zoom und Fokus; keine Layoutänderung ohne reproduzierten Befund. | `false` | `OD-HR-07` (PENDING_OWNER) |
| `WB-S03` | Manuelle Accessibility-Prüfung | WB-03, WB-06 | `REQUIRES_OWNER_DECISION` | Plan für Tastatur, Fokus, Screenreader, Semantik, Dialoge, Suchergebnisse, responsive Navigation, Zoom/Kontrast; nur nach separater Freigabe ausführen. Keine WCAG-Behauptung. | `false` | Separate Wave-B-Freigabe (Discovery-only) |
| `WB-S04` | Dokumentationsklärungen zu menschlichen Kompetenzen und KI-/Produktgrenzen | WB-05, `COMP-GAP-D01..D03` | `TARGET_A_DOCUMENTATION_IMPROVEMENT` | Präzisierung: lokale deterministische Analysen statt People Analytics; lokale Schutzmaßnahmen statt Vertraulichkeitsgarantie; Safety-Hinweise statt ethischer KI-/Rechtsprüfung; Vorlagen ohne Versand. Nur Dokumentation; keine Produktänderung. | `false` | Wave-B-Doku-Freigabe (separat) |
| `WB-S05` | Konsistenzprüfung Erklärbarkeit/Unsicherheiten | WB-05, `COMP-GAP-A01` | `REQUIRES_OWNER_DECISION` (Verifikation; bei bestätigtem Befund `TARGET_A_QUALITY_IMPROVEMENT`) | Prüfen, ob Basis-/Unsicherheits-/Grenzhinweise deterministischer Analysen über alle HR-Module konsistent sichtbar sind. Kein bestätigter Defekt; keine Änderung ohne Evidenz. | `false` | Wave-B-Scope-Freigabe (separat) |
| `WB-S06` | Optionaler lokaler Entscheidungs-/Unsicherheitsnotiz-Kandidat | `COMP-GAP-B01`, HC-21/HC-26/HC-29 | `FUTURE_PRODUCT_DISCOVERY` | Nur als langfristiger Discovery-Kandidat: nicht-persistente lokale Notiz zur Begründung/Unsicherheit menschlicher Entscheidungen. Keine Automatisierung, kein Scoring, keine externe AI, keine Persistenz. Nicht Target-A-Implementierung. | `false` | Keine bestehende `OD-HR-*`-Nummer zugeordnet; nur separate spätere Discovery, nicht Bestandteil dieser Freigabe |
| `WB-S07` | Backend, Persistenz, Rollen, HRIS, Payroll, ATS, Kalender, Versand | `COMP-GAP-C*`, Domain-Gaps | `OUT_OF_SCOPE` | Keine Aufnahme in Target A. Bleibt langfristige Produktoption (Waves C–F) und benötigt andere Governance/Architektur/Freigaben. | `false` | Wave B–F `PLANNED_NOT_AUTHORIZED` |
| `WB-S08` | Externe KI, generative Prompts, AI-Ranking/Auswahl, KI-News | HC-25/28/30, AI-Grenzen | `OUT_OF_SCOPE` | Nicht autorisiert; `OD-HR-12` bleibt `EXISTING_DETERMINISTIC_ANALYSIS_ONLY`, `external_ai_calls: false`, `additional_ai_billing: false`. Keine stille Einführung. | `false` | Bestehende AI-Grenze; neue AI-Entscheidung wäre separat |
| `WB-S09` | Wiederholung bereits grüner Tests ohne Anlass | WB-04 | `OUT_OF_SCOPE` | Bestehende Layout-/Such-/Responsive-/Safety-Matrizen werden referenziert, nicht ohne konkreten Anlass erneut ausgeführt. Gezielte mobile Live-Prüfung nur bei Bedarf/Freigabe. | `false` | Keine zusätzliche Aktion |

**Hinweis:** Die Zuordnung von `WB-S06` zu einer bestehenden `OD-HR-*`-Nummer ist nicht belegt; daher wird keine Nummer als freigegeben oder zugeordnet behauptet. Es bleibt ein unverbindlicher Discovery-Kandidat ohne Wave-B-Implementierungsfreigabe.

## 2. Explizit nicht in Target A / nicht in Wave B

- Keine ATS-, HRIS-, Payroll-, Performance-Management- oder Compensation-Funktionen in Target A.
- Keine Backend-, Auth-, Persistenz-, Datenbank- oder Integrationsarbeiten in Target A (nur als ausdrücklich gekennzeichnete zukünftige Produktoption möglich).
- Keine externe AI, kein Prompting, keine KI-Rangliste, keine automatisierte Einstellungs- oder Leistungsentscheidung.
- Keine Änderung der 24 Feature-Klassifikationen, des 7-Domänen-/50-Zeilen-Domain-Mappings, der 17 Domain-Gaps oder der 15 Domain-Empfehlungen.
- Keine Änderung der 12 Produktentscheidungen (`3 APPROVED / 9 PENDING_OWNER`) und keine automatische Wave-B-Autorisierung.
- Keine neue Rechts-/Datenschutz-/WCAG-Konformitätsbehauptung.

## 3. Empfohlene Reihenfolge nach einer späteren Freigabe

1. Owner-Review von Kompetenzmapping und Wave-B-Discovery.
2. Separate Entscheidung zu `WB-S01`/`WB-S02` und `WB-S03` (keine automatische Umsetzung).
3. Nur bei Freigabe: gezielte Verifikation (F05, Back-to-Top/Demo-Reset, manuelle A11y) mit dokumentierter Evidenz.
4. Erst nach bestätigten Befunden und separater Implementierungsfreigabe: minimale Target-A-Qualitätsmaßnahmen; anschließend erneute Verifikation und Acceptance.
5. `WB-S06` und alle Out-of-Scope-Punkte bleiben für spätere, separate Discovery-/Produktentscheidungen reserviert.

**Status:** Wave B bleibt **`PLANNED_NOT_AUTHORIZED`**; `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`; `WAVE_B_ACCEPTANCE: NOT_STARTED`.
