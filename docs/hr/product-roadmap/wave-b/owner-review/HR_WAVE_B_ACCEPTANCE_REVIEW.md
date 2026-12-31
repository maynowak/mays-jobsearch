# HR Wave B — Acceptance Criteria Review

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

## 1. Review-Status (unverändert)

| Kennzahl | Wert |
| --- | ---: |
| `AC_TOTAL` | 12 |
| `AC_PASS` | 0 |
| `AC_FAIL` | 0 |
| `AC_NOT_STARTED` | 12 |
| `SCREENREADER_TEST` | **`NOT_RUN`** |
| `WAVE_B_ACCEPTANCE` | **`NOT_STARTED`** |
| `WAVE_B_IMPLEMENTATION` | **`NOT_AUTHORIZED`** |
| `implementationAuthorized: false` | 12 / 12 |

> **Keine vorzeitigen PASS-Werte:** Alle 12 Kriterien wurden anhand der tatsächlichen [`HR_WAVE_B_ACCEPTANCE_PROPOSAL.md`](../HR_WAVE_B_ACCEPTANCE_PROPOSAL.md) geprüft; `originalRequirement` ist unverändert übernommen. Bestehende Evidenz bleibt `currentEvidence`; sie ersetzt keine neue Wave-B-Verifikation.
>
> **Owner-Scope-Planung (2026-12-31):** `OD-HR-WAVE-B-SCOPE-01` (`APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `APPROVED`) genehmigt vier Planungs-/Evidenzaktionen; alle 12 Kriterien bleiben `NOT_STARTED`, `AC_PASS: 0`, `implementationAuthorized: false`; keine Testausführung, `SCREENREADER_TEST: NOT_RUN`, keine WCAG-Behauptung.

> **Unabhängige Browser-Evidenz (2026-12-31, nachgelagert):** Der Browserbericht [`../browser-evidence/HR_WAVE_B_BROWSER_RECONCILIATION_REPORT.md`](../browser-evidence/HR_WAVE_B_BROWSER_RECONCILIATION_REPORT.md) wurde eingeordnet: 12 Browser-Tests (5/5/2), 4 Befunde, 16 konservative Zuordnungszeilen (11 `PARTIAL_EVIDENCE_FOR_AC`, 3 `CONTEXTUAL_EVIDENCE`, 2 `NOT_VERIFIED`, 0 `DIRECT_EVIDENCE_FOR_AC`). **Alle zwölf offiziellen Kriterien bleiben `NOT_STARTED`; 0 PASS / 0 FAIL / 12 NOT_STARTED.** Ein Stichproben-PASS ist kein offizieller AC-PASS; `implementationAuthorized: false`. Details: [`../browser-evidence/HR_WAVE_B_ACCEPTANCE_EVIDENCE_MAPPING.md`](../browser-evidence/HR_WAVE_B_ACCEPTANCE_EVIDENCE_MAPPING.md).

## 2. Vollständige Kriterienmatrix (12/12)

| acceptanceId | originalRequirement | scopeReference | verificationMethod | currentEvidence | missingEvidence | testEnvironment | expectedResult | priority | ownerDecisionRequired | status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `WB-AC-01` | F05: Verhältnis zwischen Label „Bearbeitbare Vorschau“ und tatsächlich schreibgeschützter Vorschau ist geklärt und dokumentiert/behoben oder als akzeptierter Restpunkt entschieden. | `WB-S01` — F05/Read-only-Vorschau (WB-01) | Gezielte UI-/Quellprüfung + Browser nur nach Freigabe; Text-/Verhaltensabgleich; Screenshot optional | `HR_WAVE_A_FINDINGS_REGISTER.md` F05 LOW/OPEN; `src/i18n.tsx` Label; `HrJobDescriptionWorkspace` Read-only-`<section>`/`<dl>`; Bestätigungsdialoge | Reproduktion/Bewertung im aktuellen Stand, Disposition `OD-HR-06`, ggf. Änderungs- und Regressionsevidenz | Später nach Freigabe: Quell-/UI-Abgleich in bestehender lokaler Preview; Browser/Screenshot optional; keine Ausführung jetzt. | F05 ist hinsichtlich Label/read-only-Vorschau geklärt und dokumentiert/entschieden; keine unbelegte Änderung und keine Editierfunktion. | `P2` | true | `NOT_STARTED` |
| `WB-AC-02` | Back-to-Top/Demo-Reset: Überdeckung ist reproduziert oder als nicht reproduziert dokumentiert; keine Änderung ohne reproduzierten Befund. | `WB-S02` — Back-to-Top/Demo-Reset (WB-02) | Browser-Verifikation nach Freigabe; Messung von Bounding-Boxen/Overlap, Fokus/Scroll | Owner-Produktbewertung S. 7 (`OBSERVED_NOT_REPRODUCED`); Quellprüfung lokaler Demo-Reset | Gezielte Reproduktion bei 320/390/430/768/1024/1440 px, DE/EN, Scrollpositionen, Safe-Area/Zoom, Fokus; Disposition `OD-HR-07` | Später nach Freigabe: Browser (bestehende lokale Preview), 320/390/430/768/1024/1440 px, DE/EN, Scrollpositionen/Safe-Area/Zoom/Fokus; Bounding-Box-/Overlap-Messung; keine Ausführung jetzt. | Überdeckung ist mit Evidenz reproduziert oder belastbar als nicht reproduziert dokumentiert; keine Layoutänderung ohne reproduzierten Befund. | `P2` | true | `NOT_STARTED` |
| `WB-AC-03` | Tastaturnavigation: alle HR-Bereiche, Schnellnavigation, Suche, Filter, Formulare, Dialoge und Ergebnisgruppen sind ohne Maus bedienbar; Fokus sichtbar. | `WB-S03` — Manuelle Accessibility (WB-03) | Manuelle Tastaturprüfung + ggf. Browser-Evidenz | Bestehende Layout-/Komponentenevidenz; `useAccessibleDialog`; Fokus-/Keyboard-Tests | Manuelle Tastaturprüfung mit Ergebnisprotokoll | Später nach Freigabe: manuelle Tastaturprüfung in bestehender lokaler Preview/Desktop-Browser, DE/EN; Testergebnisprotokoll; keine Ausführung jetzt. | Alle geprüften Bereiche sind per Tastatur ohne Maus bedienbar; Fokus sichtbar; Ergebnisprotokoll vorhanden; keine WCAG-Behauptung. | `P1` | true | `NOT_STARTED` |
| `WB-AC-04` | Fokusführung: Bereichswechsel, Suche→Fundstelle, Dialog öffnen/schließen/Escape, Rückkehr zum Auslöser, kein Fokus in verdeckten/inerten Bereichen. | `WB-S03` — Manuelle Accessibility (WB-03) | Manuelle Prüfung mit Browser/Fokusprotokoll | Bestehende Komponenten-/Preview-Evidenz (NAV-02-Fokusfixes) | Manuelle Bestätigung über alle relevanten Pfade | Später nach Freigabe: manuelle Fokusprüfung in bestehender lokaler Preview/Desktop-Browser, DE/EN; Fokusprotokoll; keine Ausführung jetzt. | Fokusführung über Bereichswechsel/Suche/Dialoge ist nachvollziehbar und sicher; kein Fokus in verdeckten/inerten Bereichen. | `P1` | true | `NOT_STARTED` |
| `WB-AC-05` | Screenreader: Landmarks, Überschriften, Labels, Formulargruppen, Safety-/Block-/Review-Status, Suchergebniszähler und Dialoge sind verständlich; **`SCREENREADER_TEST: NOT_RUN`** bleibt bis zur Prüfung bestehen. | `WB-S03` — Manuelle Accessibility (WB-03) | Manuelle Screenreader-Prüfung nach separater Freigabe; keine WCAG-Behauptung | `HR_UX_ACCESSIBILITY_REGISTER.md`; keine manuelle Screenreader-Evidenz | Vollständiger manueller Screenreader-Test (z. B. NVDA/VoiceOver je nach Umgebung) | Später nach Freigabe: manuelle Screenreader-Prüfung (Umgebung/Browser/Screenreader-Version vom Owner zu bestätigen), DE/EN; **`SCREENREADER_TEST: NOT_RUN`**; keine Ausführung jetzt. | Screenreader-Prüfung ist durchgeführt und protokolliert; bis dahin bleibt `SCREENREADER_TEST: NOT_RUN`; keine WCAG-Behauptung. | `P1` | true | `NOT_STARTED` |
| `WB-AC-06` | Semantische Struktur: Überschriftenhierarchie, native Controls, korrekte `aria-*`, keine rein farbliche Bedeutung. | `WB-S03` — Manuelle Accessibility (WB-03) | Manuelle Prüfung/DevTools nach Freigabe | Bestehende Quell-/Komponenten-Evidenz; keine vollständige manuelle Prüfung | Manuelle Semantikprüfung + ggf. AXTree-Stichprobe | Später nach Freigabe: manuelle Semantikprüfung/DevTools/AXTree-Stichprobe in bestehender lokaler Preview; DE/EN; keine Ausführung jetzt. | Semantik/Überschriften/native Controls/ARIA/keine rein farbliche Bedeutung sind manuell bestätigt; Ergebnisprotokoll vorhanden. | `P2` | true | `NOT_STARTED` |
| `WB-AC-07` | Suchergebnisse: Gruppierung, Zähler, Filter, Aufklapplimit, Hervorhebung, Fokus nach Navigation und Stale-Hinweis sind zugänglich und verständlich. | `WB-04` — HR-Suche/Navigation + `WB-S03` Accessibility | Manuelle/Preview-Prüfung nach Freigabe; keine unnötige Wiederholung grüner Matrix | Preview-Evidenz UX01–UX16 16/16 (+UX03b/UX05b); Live-Bericht bestätigt Umlaut-/Digraph-Varianten, Nulltreffer, Safety-Filter, Ziel-Fokus, Stale-Hinweis | Gezielte Screenreader-/Tastaturprüfung der Suchergebnisse; unabhängige mobile Live-Prüfung 320/390 | Später nach Freigabe: manuelle Tastatur-/Screenreader-Prüfung der Suchergebnisse in bestehender lokaler Preview, DE/EN; unabhängige mobile Live-Prüfung optional; keine Ausführung jetzt. | Suchergebnisse sind zugänglich/verständlich und fokussierbar; offene mobile Option dokumentiert; keine unnötige Wiederholung grüner Matrizen. | `P2` | true | `NOT_STARTED` |
| `WB-AC-08` | Responsive Navigation/DE-EN: 320/390/430/768/1024/1440 px, DE/EN, keine Überdeckung/Overflow, 44-px-Ziele, lange deutsche Labels. | `WB-04` — HR-Suche/Navigation (responsive/mobile) | Gezielte Browser-/Screenshot-Prüfung nach Freigabe | Bestehende responsive 12/12 je Preview; Layout L01–L18 18/18; DE/EN-Evidenz | Unabhängige mobile Live-Prüfung 320/390 (sofern als erforderlich entschieden) | Später nach separater Freigabe: unabhängige mobile Browser-/Screenshot-Prüfung 320/390 px, DE/EN; bestehende responsive Evidenz 12/12 bleibt referenziert; keine Ausführung jetzt. | Responsive Navigation/DE-EN ist unter den vorgesehenen Bedingungen ohne Overflow/Überdeckung nutzbar; optionale mobile Live-Prüfung dokumentiert. | `P3` | true | `NOT_STARTED` |
| `WB-AC-09` | Zoom/Kontrast: Textskalierung/Zoom ohne Verlust; Kontrastwerte gemessen, nicht geschätzt; keine WCAG-Behauptung ohne vollständige Prüfung. | `WB-S03` — Accessibility (WB-06) | Manuelle Messung/Prüfung nach Freigabe | Live-Bericht: Kontrast/Zoom **nicht gemessen**; bestehende CSS-Hinweise | Kontrastmessung, Zoom-/Textskalierungstest | Später nach Freigabe: manuelle Zoom-/Textskalierungs- und Kontrastmessung in bestehender lokaler Preview/Desktop-Browser, DE/EN; keine Schätzung; keine Ausführung jetzt. | Zoom/Textskalierung ohne Verlust; Kontrastwerte gemessen und dokumentiert; keine WCAG-Behauptung ohne vollständige Prüfung. | `P2` | true | `NOT_STARTED` |
| `WB-AC-10` | Human-Centered-Erklärbarkeit: Basis/Unsicherheiten/Grenzen deterministischer Analysen sind konsistent sichtbar; menschliche Letztentscheidung und Korrekturwege sind klar. | `WB-S05` — Erklärbarkeit/Unsicherheiten (`CG-A01`) | Dokumentations-/UI-Review + ggf. Browser nur nach Freigabe | Kompetenzmapping `COMP-GAP-A01` LOW/PARTIAL; bestehende Quellen-/Basisangaben und Bestätigungsdialoge | Frische Konsistenzprüfung über alle HR-Module; ggf. Doku-/UI-Klärung | Später nach Freigabe: Dokumentations-/UI-Review der bestehenden HR-Module; keine Produkt-/Browserausführung in dieser Phase. | Basis/Unsicherheiten/Grenzen sind modulübergreifend konsistent sichtbar und dokumentiert; menschliche Letztentscheidung/Korrekturwege klar; ggf. bestätigter Befund dokumentiert. | `P2` | true | `NOT_STARTED` |
| `WB-AC-11` | Menschliche Kompetenzen/KI-Grenzen: keine Kompetenzsimulation, keine automatische Personenentscheidung, keine externe AI, keine Persistenz; Doku/UI benennen Grenzen klar. | `WB-S04` — Dokumentationsklärungen + AI-Grenzen (`OD-HR-12`) | Dokumenten-/Textprüfung; kein Produkttest | Kompetenzmapping (30/30; AI-Grenzen); Target-A-In-Memory-/No-AI-/No-Send-Grenzen; `OD-HR-12` | Keine Implementierung; Klarstellung nur als Doku-Vorschlag (`WB-S04`) | Dokumenten-/Textprüfung mit bestehenden Dokumenten/Validatoren; keine Produktausführung/Browser-Tests. | Menschliche Kompetenzen/KI-Grenzen sind klar und ohne Kompetenzsimulation/AI-/Persistenzbehauptung dokumentiert; keine Produktänderung. | `P2` | true | `NOT_STARTED` |
| `WB-AC-12` | Keine unautorisierte Scope-/Governance-Änderung: Wave B bleibt `PLANNED_NOT_AUTHORIZED`; 24 Features/7 Domänen/50 Mappings/17 Gaps/15 Empfehlungen/12 Entscheidungen/R05 unverändert; keine Tests/Builds/Pushes. | Governance-/Preflight-Guardrail (alle Wave-B-Scopes) | Governance-Validatoren + Diff-/Secret-Scan | Diese Discovery; Git-Diff; bestehende Governance-Artefakte | Owner-Review und separate Freigabe | Governance-/Dokumentenprüfung mit bestehenden Validatoren, Diff-/Secret-Scan und Report-Index; keine Produktausführung. | Alle geschützten Werte/Governance-Grenzen sind unverändert; keine unautorisierte Implementierung/Tests/Builds/Pushes; Validatoren/Report-Index PASS. | `P1` | true | `NOT_STARTED` |

## 3. Unterscheidung der Evidenzarten

| acceptanceId | Bestehende Evidenz | Spätere Testausführung | Manuelle Accessibility | Fehlende Owner-Entscheidung |
| --- | --- | --- | --- | --- |
| `WB-AC-01` | F05-Register/Quellprüfung | gezielte UI-/Quellprüfung | nein | `OD-HR-06` (`PENDING_OWNER`) |
| `WB-AC-02` | Observation/Quellprüfung lokaler Reset | Browser-Reproduktion | nein | `OD-HR-07` (`PENDING_OWNER`) |
| `WB-AC-03` | Komponenten-/Preview-Evidenz | manuelle Tastaturprüfung | ja | A11y-Prüf-/Scope-Freigabe (`WB-OD-05`-Vorbereitung) |
| `WB-AC-04` | Komponenten-/Preview-Evidenz | manuelle Fokusprüfung | ja | A11y-Prüf-/Scope-Freigabe |
| `WB-AC-05` | keine manuelle SR-Evidenz | manueller Screenreader-Test | ja | A11y-Prüf-/Scope-Freigabe; `SCREENREADER_TEST: NOT_RUN` |
| `WB-AC-06` | Quell-/Komponentenevidenz | manuelle Semantikprüfung | ja | A11y-Prüf-/Scope-Freigabe |
| `WB-AC-07` | UX01–UX16/Preview/Live-Bericht | manuelle Such-A11y; mobile Prüfung optional | ja | A11y-/mobile Scope-Freigabe |
| `WB-AC-08` | responsive 12/12 je Preview; mobile Live-Prüfung offen | optionale mobile Browser-/Screenshot-Prüfung | nein | optionale mobile Freigabe (`WB-AC-08`) |
| `WB-AC-09` | Live-Bericht: nicht gemessen | manuelle Zoom-/Kontrastmessung | ja | A11y-Prüf-/Scope-Freigabe |
| `WB-AC-10` | `CG-A01` LOW/PARTIAL, Quellen-/Basisangaben | Dokumentations-/UI-Review | nein | `WB-S05`/`WB-OD-07` (`PENDING_OWNER`) |
| `WB-AC-11` | Kompetenzmapping/AI-Grenzen/Target-A-Doku | Text-/Dokumentprüfung | nein | separate Doku-Freigabe (`WB-S04`/`WB-OD-06`-Vorbereitung); `OD-HR-12` bereits APPROVED |
| `WB-AC-12` | Governance-Artefakte/Validatoren | Governance-Validierung/Diff-/Secret-Scan | nein | separate Implementierungs-/Scope-Freigabe; keine automatische Freigabe |

## 4. Prioritäten der Kriterien (Vorschlag)

| Priorität | Kriterien | Anzahl |
| --- | --- | ---: |
| `P1` | `WB-AC-03`, `WB-AC-04`, `WB-AC-05`, `WB-AC-12` | 4 |
| `P2` | `WB-AC-01`, `WB-AC-02`, `WB-AC-06`, `WB-AC-07`, `WB-AC-09`, `WB-AC-10`, `WB-AC-11` | 7 |
| `P3` | `WB-AC-08` | 1 |

**P0:** Keine bestätigte blockierende Sicherheits-/Funktionslücke. **Keine Ausführung:** Alle Kriterien bleiben `NOT_STARTED`; manueller Screenreader `NOT_RUN`; keine WCAG-Behauptung.
