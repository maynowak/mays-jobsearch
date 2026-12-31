# HR Wave B — Targeted Fix Review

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

## 1. Zweck und Ergebnis

Diese Vorbereitung bewertet die abgeschlossene kontrollierte Wave-B-Testkampagne und erstellt **begrenzte Owner-Entscheidungsvorlagen** für F05, das reproduzierte Fokusverhalten und die noch ausstehende manuelle Screenreader-Prüfung. Es werden **keine** Produkt-, UI-, Backend-, Persistenz-, RIS-, AWS- oder Terraform-Änderungen und **keine** neuen Tests ausgeführt.

- **F05:** reproduzierter, eng begrenzter Label-/Read-only-Widerspruch; Option **A1** (`APPROVE_MINIMAL_LABEL_FIX_FOR_LATER_IMPLEMENTATION`) als Empfehlung; keine Implementierung.
- **Fokus (`WB-EV-FOCUS-01`):** reproduziertes Verhalten bei `interview:objective`; Ursache im lesenden Code nachvollziehbar; Auswirkung für Screenreader/Tastatur nicht abschließend bewertet; Empfehlung **B1** (`REQUEST_FULL_MANUAL_SCREENREADER_VERIFICATION_FIRST`).
- **Screenreader:** Smoke mit echten Orca-Speech-Outputs vorhanden; vollständige manuelle Matrix fehlt; Empfehlung **C1** (`AUTHORIZE_SEPARATE_MANUAL_SCREENREADER_TEST`) als separate spätere Prüfung; **keine** Ausführung in diesem Auftrag.
- **Back-to-Top/Demo-Reset:** `OBSERVED_NOT_REPRODUCED`; **NO_FIX_WITHOUT_REPRODUCED_DEFECT**; keine Korrektur.
- **Browserkonsole:** in sauberem Chromium/Firefox `NOT_REPRODUCED`; Original `UNATTRIBUTED`; **NO_APPLICATION_FIX_WITHOUT_ATTRIBUTION**.
- **Technische Isolation:** `TC 10/10 PASS`; keine neue Backend-/Persistenz-/Integrationsarbeit; Baseline erhalten.
- **Implementierungsautorisierungen:** **0**; `ownerApprovalRequired: true` für alle drei neuen Entscheidungsvorlagen; bestehende Owner-Entscheidungen unverändert.

## 2. Preflight und Evidenzverifikation

| Prüfung | Ergebnis |
| --- | --- |
| Branch | `docs/m-hr-product-roadmap-01` — PASS |
| Lokaler HEAD | `f76556ed71a9d351f3a5419dba0e4bc4e9693f01` — PASS |
| Lokaler Tree | `ba155464f55f9d32fc37da63a9dacf5b981a178f` — PASS |
| Remote-HEAD | `c7a44cdcd532e65c47dfade66eeb41479341244e` — unverändert erwartet |
| Worktree zu Beginn | clean — PASS |
| SSH-Signatur | gültig verifiziert (ED25519, Signer bestätigt) — PASS |
| Testevidenz | `docs/hr/product-roadmap/wave-b/evidence-tests/` vollständig gelesen; TA 16/0 PASS/0 FAIL/16 PARTIAL, Keyboard 14/2/0, Screenreader `ORCA_46_1_FIREFOX_155` / `SMOKE_PARTIAL`, TB 12/12 PASS, TC 10/10 PASS, formale WB-AC 12 / 0 PASS / 0 FAIL / 12 NOT_STARTED |
| Screenshots | 3 ausgewählte synthetische PNGs vorhanden (`a11y-06-readonly-objective-focus.png`, `backtotop-1440x500-recruiting-bottom.png`, `tb-320-de-overview.png`) |
| Neue Tests/Browser | **keine** ausgeführt — PASS |

## 3. Lesende Quellcode- und Dokumentenanalyse

| Kandidat | Gelesene Quellen | Befund |
| --- | --- | --- |
| F05 | `src/i18n.tsx` (`hrAlpha.job.preview` EN/DE, `hrUx.job.previewToggle`), `src/components/HrJobDescriptionWorkspace.tsx`, `src/components/HrJobDescriptionWorkspace.test.tsx`, Evidence-Tests/Findings | `hrAlpha.job.preview` liefert „Bearbeitbare Vorschau“/„Editable preview“ für h3 **und** aria-label; Toggle sagt korrekt „Schreibgeschützte …“/„Read-only …“; Vorschau ist `<section>`/`<dl>` mit 0 Eingabefeldern; Quellfelder/Bestätigungsdialog unverändert. |
| Fokus | `src/lib/hrSearchIndex.ts` (`interview:objective` vs. `interview:question`), `src/components/HrInterviewWorkspace.tsx`, `src/components/HrWorkspaceShell.tsx`, `src/components/HrWorkspaceSearchNavigation.test.tsx` | `interview:objective` hat keinen `focusId`; Fallback wählt das nicht fokussierbare `h3`; `.focus()` bleibt wirkungslos; Frage-Summary hat explizite `focusId` und erhält Fokus; Interviewtitel/Sicherheitswarnung nutzen bereits `tabIndex={-1}`. Kein Test für `interview:objective`. |
| Screenreader | `evidence-tests/HR_WAVE_B_ACCESSIBILITY_RESULTS.md/.json`, Test Execution Report, Findings | Orca 46.1 + Firefox 155 Smoke mit echten Speech-Outputs; vollständige 16-Fall-Matrix und menschliche Audio-Rückhörung fehlen; keine WCAG-Aussage. |

## 4. Priorisierung

| Priorität | Kandidat | Evidenz | Empfehlung |
| --- | --- | --- | --- |
| `P0` | — | Keine bestätigte blockierende Sicherheits-/Funktionslücke | Kein künstlicher P0-Blocker |
| `P1` | Manuelle Screenreader-Vervollständigung | TA 16 PARTIAL; Orca-Smoke teilweise; vollständige Matrix fehlt | Separater Test C1 empfehlen; keine Ausführung jetzt |
| `P2` | F05 Label-Fix; Fokus-Fix-Planung (bedingt) | F05 in 12/12 Zellen reproduziert; Fokus reproduziert, Auswirkung offen | A1 für minimale Textkorrektur; B1 zuerst manuelle Klärung, B2 danach bedingt |
| `P3` | Back-to-Top/Demo-Reset; Browserkonsole; technische Isolation | Nicht reproduziert bzw. 10/10 PASS | Keine Korrektur ohne neue Evidenz; Baseline erhalten |

## 5. Deliverables

- [HR_WAVE_B_TARGETED_FIX_DECISION_MATRIX.md](HR_WAVE_B_TARGETED_FIX_DECISION_MATRIX.md)
- [HR_WAVE_B_F05_FIX_PROPOSAL.md](HR_WAVE_B_F05_FIX_PROPOSAL.md)
- [HR_WAVE_B_FOCUS_FIX_PROPOSAL.md](HR_WAVE_B_FOCUS_FIX_PROPOSAL.md)
- [HR_WAVE_B_SCREENREADER_COMPLETION_PROPOSAL.md](HR_WAVE_B_SCREENREADER_COMPLETION_PROPOSAL.md)
- [HR_WAVE_B_NO_FIX_RATIONALE.md](HR_WAVE_B_NO_FIX_RATIONALE.md)
- [HR_WAVE_B_PROPOSED_ACCEPTANCE_CRITERIA.md](HR_WAVE_B_PROPOSED_ACCEPTANCE_CRITERIA.md)
- [HR_WAVE_B_IMPLEMENTATION_BOUNDARIES.md](HR_WAVE_B_IMPLEMENTATION_BOUNDARIES.md)
- [HR_WAVE_B_OWNER_DECISION_SUMMARY.md](HR_WAVE_B_OWNER_DECISION_SUMMARY.md)
- [HR_WAVE_B_TARGETED_FIX_REVIEW.md](HR_WAVE_B_TARGETED_FIX_REVIEW.md)

## 6. Validierung und nächster Schritt

- Validierung: JSON-/Markdown-/Link-/Governance-Prüfung PASS; Report-Index driftfrei; `release:check`, `release:references` (0 neu), `audit:check`, `validate-report-index`, `release:verify` 6/6 PASS; Secret-Scan PASS; Diff-Check PASS; keine Produkt-/Browser-/Screenreader-Testausführung in diesem Auftrag.
- **Nächster Schritt:** `OWNER_DECISION_ON_TARGETED_FIX_AND_MANUAL_ACCESSIBILITY` — ausschließlich Owner-Entscheidung; keine automatische Implementierung, formale Abnahme, R05-Freigabe, Push, Merge, Release oder Deployment.
