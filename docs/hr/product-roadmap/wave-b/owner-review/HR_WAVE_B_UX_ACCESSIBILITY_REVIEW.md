# HR Wave B — UX, Accessibility & Human-Centered Quality Review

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

> **Unabhängige Browser-Evidenz (2026-12-31, nachgelagert):** Der Browserbericht bestätigt Tastatur/Fokus nur als `PARTIAL`; `SCREENREADER_TEST: NOT_RUN`, `INDEPENDENT_RESPONSIVE: NOT_RUN`, `NETWORK_STORAGE_INSTRUMENTATION: NOT_RUN`; `wcagCompliance.verified: false`. F05 bleibt `LOW/OPEN`; neuer Kandidat `WB-EV-FOCUS-01` (`PROPOSED_PENDING_REVIEW`) für den Fokus bei schreibgeschützten Lesetreffern; Back-to-Top/Demo-Reset bleibt `OBSERVED_NOT_REPRODUCED`; B4 ist eine unattributierte Konsolenbeobachtung. Keine Implementierung/Statusänderung. Details: [`../browser-evidence/HR_WAVE_B_FINDING_RECONCILIATION.md`](../browser-evidence/HR_WAVE_B_FINDING_RECONCILIATION.md) · [`../browser-evidence/HR_WAVE_B_ACCESSIBILITY_TEST_PLAN.md`](../browser-evidence/HR_WAVE_B_ACCESSIBILITY_TEST_PLAN.md) · [`../browser-evidence/HR_WAVE_B_RESPONSIVE_TEST_PLAN.md`](../browser-evidence/HR_WAVE_B_RESPONSIVE_TEST_PLAN.md).

> **Ausgeführte Testkampagne (2026-12-31, nachgelagert):** [`../evidence-tests/HR_WAVE_B_ACCESSIBILITY_RESULTS.md`](../evidence-tests/HR_WAVE_B_ACCESSIBILITY_RESULTS.md) · [`../evidence-tests/HR_WAVE_B_RESPONSIVE_RESULTS.md`](../evidence-tests/HR_WAVE_B_RESPONSIVE_RESULTS.md) · [`../evidence-tests/HR_WAVE_B_FINDINGS_REGISTER.md`](../evidence-tests/HR_WAVE_B_FINDINGS_REGISTER.md). F05 in allen 12 Zellen reproduziert (`LOW/OPEN`); `WB-EV-FOCUS-01` (`interview:objective` Fokus bleibt Suchtreffer) reproduziert (`PROPOSED_PENDING_REVIEW`, `implementationAuthorized: false`); Back-to-Top/Demo-Reset `OBSERVED_NOT_REPRODUCED`; TB 12/12 PASS; keine WCAG-Behauptung.

## 1. Evidenzgrenze

Bestehende Evidenz wird **referenziert, nicht neu ausgeführt**: Layout L01–L18 18/18 je Preview; Suche UX01–UX16 16/16 (+UX03b/UX05b); responsive DE/EN 12/12 je Preview; Safety 124/124; HR 404/404; MOCEF 7/7; Evidence-Closure/Preview-JSONs; Quellprüfung `src/i18n.tsx`, `HrJobDescriptionWorkspace.tsx`, `HrDemoOverview.tsx`, `useAccessibleDialog`; Owner-Berichte 2026-12-31. Keine neuen Browser-/Produkttests, kein Build.

## 2. Residual-Review

| Residual | Status (unverändert) | Geprüfte Evidenz / Bewertung | Kleinste sinnvolle Option (Vorschlag, keine Freigabe) | Priorität |
| --- | --- | --- | --- | --- |
| F05 — Editierbare Vorschau (`WAF-02`, WB-01) | **`LOW / OPEN`** | Source: `hrAlpha.job.preview` = „Bearbeitbare Vorschau“/„Editable preview“, Vorschau ist `<section>`/`<dl>` ohne Eingabefelder; Bearbeitung außerhalb in Editor/Bestätigungsdialog; Retest/Bewertung laut Register nicht abschließend. Kein neuer Sicherheitsbefund. | **Option A (kleinste):** gezielt reproduzieren und read-only-Realität im Label/Erklärungstext präzisieren (z. B. „Schreibgeschützte Vorschau“/„Editable preview“-Abweichung klären) — nur als Vorschlag, keine Text-/Codeänderung in dieser Phase; Alternative: Restpunkt als akzeptiert dokumentieren. **Keine** neue Editierfunktion. | `P2` |
| Back-to-Top / Demo-Reset (`WAF-03`, WB-02) | **`OBSERVED_NOT_REPRODUCED`** | Beobachtung S. 7: „Nach oben“ teilweise über Rand von „Demo zurücksetzen“; nicht systematisch gemessen. Quellprüfung: lokaler Reset setzt nur Overview-Snapshot, nicht globalen Demo-Modus. | **Kein Defekt deklariert.** Gezielte spätere Reproduktion (siehe unten); Layoutänderung nur bei reproduziertem Befund und separater Freigabe. | `P2` |
| Manueller Screenreader (`WAF-04`, WB-03) | **`MANUAL_SCREENREADER: NOT_RUN`** | Keine manuelle Screenreader-Evidenz; automatisierte/Preview-Evidenz vorhanden; Kontrast/Zoom nicht gemessen; 320/390 nicht unabhängig live geprüft. | Konkreter manueller Prüfplan (unten) für spätere separate Freigabe; keine WCAG-Behauptung. | `P1` |
| HR-Suche & Navigation (WB-04) | Bestehende Preview-Akzeptanz PASS; mobile Live-Prüfung offen | Layout 18/18, Suche 16/16, responsive 12/12 je Preview; Live-Bericht bestätigt Umlaut-/Digraph-Varianten, Nulltreffer, Safety-Filter, Fokusziel, Stale-Hinweis; unabhängige mobile Live-Prüfung 320/390 nicht ausgeführt. | **Keine Wiederholung grüner Matrizen ohne Anlass**; gezielte mobile Live-Prüfung 320/390 nur bei Bedarf/separater Freigabe (P3, `WB-AC-08`); Such-A11y-Fälle in den manuellen A11y-Plan integrieren. | `P2` (A11y-Anteile `P1`; mobile Spot-Check `P3`) |
| Erklärbarkeit/Unsicherheiten (`CG-A01`, WB-05) | **`LOW / PARTIAL`, nicht bestätigter Defekt** | Bestehende Quellen-/Basis-/Unsicherheitsangaben und Bestätigungsdialoge; modulübergreifende frische Konsistenzprüfung fehlt (`WB-AC-10`). | Zuerst gezielte Konsistenzprüfung (`WB-S05`/`WB-OD-07`); keine UI-Änderung ohne Befund. | `P2` |

## 3. Back-to-Top / Demo-Reset — spätere Verifikation (nicht ausgeführt)

- **Viewports/Bedingungen:** 320, 390, 430, 768, 1024, 1440 px; DE/EN; unterschiedliche Scrollpositionen; Safe-Area/Zoom; Touch- und Tastaturbedienung.
- **Messung:** Bounding-Boxen/Overlap von „Nach oben“ und „Demo zurücksetzen“; Erreichbarkeit/Klickbarkeit/Fokus; kein Overflow; Kontrolle, dass der lokale Reset weiterhin nur den Overview-Snapshot betrifft (kein globaler Demo-Modus).
- **Ergebnis:** reproduzierter Befund mit Evidenz oder belastbares `OBSERVED_NOT_REPRODUCED`; **keine Änderung in dieser Phase**; `OD-HR-07` bleibt `PENDING_OWNER`.

## 4. Manueller Accessibility-Prüfplan (geplant, `SCREENREADER_TEST: NOT_RUN`)

**Vorbedingungen:** Nur nach separater Freigabe; bestehender lokaler Stand/Preview, kein neuer Build; Umgebung dokumentieren (OS, Browser, Screenreader-Version; z. B. NVDA/Firefox oder VoiceOver/Safari — konkrete Umgebung vom Owner zu bestätigen); DE/EN; Ergebnisse mit Status/Grenzen protokollieren; **keine WCAG-Konformitätsbehauptung**.

| ID | Prüfbereich | Konkreter Test / erwartetes Ergebnis | Status |
| --- | --- | --- | --- |
| `SR-01` | Semantik/Start | Landmarks, Überschriftenhierarchie und Seitenstruktur werden verständlich angesagt; keine fehlenden/doppelten Hauptüberschriften. | `NOT_RUN` |
| `SR-02` | Navigation/Tastatur | Alle HR-Bereiche/Schnellnavigation nur per Tastatur erreichbar; Tab-Reihenfolge logisch; sichtbarer Fokus; keine Falle in verdeckten Bereichen. | `NOT_RUN` |
| `SR-03` | Sucheingabe/-ergebnisse | Suchfeld/Label, Ergebniszähler, Gruppen, Filter und Hervorhebung werden verständlich angesagt; Nulltreffer-Fall verständlich. | `NOT_RUN` |
| `SR-04` | Filter/Aufklapplimit | Filterzustände und „mehr anzeigen“/Aufklappgrenzen sind per Tastatur/Screenreader bedienbar und angekündigt. | `NOT_RUN` |
| `SR-05` | Suchnavigation/Fokus | Navigation zu einem Suchergebnis setzt Fokus nachvollziehbar; Rückkehr/Stale-Hinweis bleibt verständlich; keine Fokusfalle. | `NOT_RUN` |
| `SR-06` | Stale-State | Veraltete Analyseergebnisse werden als solche angekündigt/verständlich markiert; keine falsche Aktualitätsbehauptung. | `NOT_RUN` |
| `SR-07` | Dialoge | Öffnen/Schließen per Tastatur/Escape; Fokusführung in den Dialog und zurück zum Auslöser; Titel/Beschreibung/Buttons werden angesagt. | `NOT_RUN` |
| `SR-08` | Formulare/Fehler | Labels, Gruppen (`fieldset`/`legend`), Pflicht-/Fehlerzustände und Statusmeldungen sind verständlich; keine rein farbliche Information. | `NOT_RUN` |
| `SR-09` | Safety/Block/Review | Safety-, BLOCK- und REVIEW-Kennzeichnungen werden zusätzlich zum Text verständlich vermittelt; keine Farbe allein; Disclaimer nicht verdeckt. | `NOT_RUN` |
| `SR-10` | Responsive Navigation | Mobile Navigation/Auswahl bei 320/390 px, 44-px-Ziele, kein Overflow/keine Überdeckung; DE/EN. | `NOT_RUN` |
| `SR-11` | DE/EN/lange Labels | Deutsch/Englisch konsistent; lange deutsche Labels werden nicht abgeschnitten/verdeckt; Sprachwechsel korrekt. | `NOT_RUN` |
| `SR-12` | Zoom/Kontrast | Textskalierung/Zoom ohne Verlust; Kontrastwerte gemessen (nicht geschätzt); sichere Fokus-/Zustandsindikatoren; erneute Prüfung von `SR-01`–`SR-10` bei Zoom soweit relevant. | `NOT_RUN` |

**Status des Plans:** `SCREENREADER_TEST: NOT_RUN`; `WAVE_B_OWNER_SCOPE_PLANNING: APPROVED` (nur Planung/Evidenz durch `OD-HR-WAVE-B-SCOPE-01`; tatsächliche Browser-/Screenreader-Ausführung separat freigabepflichtig); `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`; `WAVE_B_ACCEPTANCE: NOT_STARTED`.

## 5. Human-Centered HR Quality (Mission E, evidenzbasiert)

| Prüfbereich | Vorhandener Ansatz / Evidenz | Bewertung / Wave-B-Empfehlung (nur Vorschlag) |
| --- | --- | --- |
| Verständlichkeit von Empfehlungen | Deterministische Vorschläge mit Quellen-/Kontextbezug und expliziten Bestätigungsdialogen; keine undurchsichtigen Scores. | Beibehalten; konsistente Erklärung von Basis/Unsicherheiten prüfen (`CG-A01`, `WB-AC-10`); keine neuen Empfehlungs-Engines. |
| Erklärbarkeit deterministischer Ergebnisse | Dashboard-Kennzahlen mit Basis/Quellen; Requirements-/Prozess-/Deadline-/Approval-Hinweise als heuristisch/potenziell/geschätzt gekennzeichnet, wo zutreffend; `CG-D01`/`CG-D03`. | Keine gemessenen/People-Analytics-Behauptungen; Doku-Klärung `WB-S04`; keine externe AI. |
| Sichtbarkeit von Unsicherheiten | Bestehende Hinweise/Quellen; `CG-A01` `LOW/PARTIAL`; frischer modulübergreifender Nachweis fehlt. | Gezielte Konsistenzprüfung `WB-S05`; keine UI-Änderung ohne bestätigten Befund; keine WCAG-/Rechtsbehauptung. |
| Korrekturmöglichkeiten | Editierbare Entwürfe/Analyseergebnisse, explizite Bestätigungsdialoge, Erhalt des Originals, keine automatische Übernahme; Kommunikationsvorlagen lokal editierbar. | Beibehalten; menschliche Kontrolle nicht durch Automatisierung ersetzen; `WB-S01` betrifft nur Terminologie der read-only Vorschau. |
| Sensible HR-Inhalte | In-Memory-only/no external AI/no send; lokale Hinweise; Platzhalterwerte nicht in Suche indexiert; Freitext kann sensible Daten enthalten (`CG-D02`); Read-only-Datenvorschau. | Grenzen klar kommunizieren; keine Vertraulichkeitsgarantie; keine Persistenz/externe Übertragung; `WB-S04`. |
| Menschliche Entscheidungsverantwortung | Keine automatische Bewertung/Rangliste/Auswahl/Einstellungsentscheidung; deterministische Analysen sind Vorbereitungshilfen; Kompetenzmapping 30/30, 23 menschliche Kompetenzen ohne Softwareeigenschaft. | Ausdrücklich beibehalten; keine Kompetenzsimulation; keine automatisierten Personenentscheidungen; keine externe AI. |
| Transparenz fehlender Produktunterstützung | Kompetenzmapping: 16/30 mindestens indirekte Unterstützung (2 direkt, 14 indirekt), 9/30 konzeptionell, 5/30 ohne Unterstützung; 3/30 out of scope; 5 hinweisende AI-/Human-Grenzen. | Klar dokumentieren, wo keine Produktunterstützung besteht; keine automatische Feature-Ableitung; `WB-S04` und Gap-Review. |

**Ergebnis Mission E:** Mays HR unterstützt die Arbeit von HR-Fachkräften durch deterministische Vorbereitungs-, Strukturierungs- und Prüfhilfen, **ersetzt aber keine menschliche Kompetenz**. Keine externen KI-Funktionen, keine automatisierte Bewerberbewertung oder Einstellungsentscheidung werden vorgeschlagen oder autorisiert.
