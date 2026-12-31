# HR Wave B — Focus Fix Proposal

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

## 1. Befund und Evidenz

- **Finding:** `WB-EV-FOCUS-01` / `B2`; Status `PROPOSED_PENDING_REVIEW` / `USABILITY_IMPROVEMENT_CANDIDATE`; `accessibilityConformance.verified: false`; keine WCAG-Behauptung; `implementationAuthorized: false`.
- **Reproduktion (`WB-A11Y-06`):** `interview:objective` geöffnet (`targetSectionOpened: true`), sichtbar (`targetSectionVisible: true`), temporär markiert (`data-hr-search-hit="true"`), aber Fokus blieb auf dem Suchtreffer-Button (`focusRemainedOnSearchResult: true`, `focusMovedToTarget: false`).
- **Vergleichsverhalten:** `interview:question:`-Treffer fokussiert `hr-search-interview-summary-…` (SUMMARY); editierbares Stellentitel-/Qualifikationsfeld erhält Fokus und Selektion; Kommunikations-Reset-Dialog: Initialfokus im Dialog, Escape schließt und gibt Fokus an Auslöser zurück.
- **Screenshot:** [`../evidence-tests/screenshots/a11y-06-readonly-objective-focus.png`](../evidence-tests/screenshots/a11y-06-readonly-objective-focus.png).
- **Grenzen:** keine vollständige manuelle Screenreader-Matrix; keine menschliche Audio-Rückhörung; Auswirkung auf Nutzende daher nicht abschließend bewertet.

## 2. Lesende Navigations-/Fokusanalyse

| Element | Code-Befund | Bewertung |
| --- | --- | --- |
| Suchziel `interview:objective` | `src/lib/hrSearchIndex.ts` definiert `navigationTarget: commonNavigation('hrIntelligence', 'hr-search-interview-objective', { quickTargetId: 'interview', disclosureId: 'interview' })` **ohne `focusId`**. | Zielabschnitt wird gefunden und geöffnet; kein explizites Fokusziel. |
| Zielmarkup | `src/components/HrInterviewWorkspace.tsx`: `<section id="hr-search-interview-objective" aria-label=…>` mit `<h3>`-Überschrift; weder Section noch `h3` haben `tabIndex`. | `h3` ist ohne `tabindex` nicht programmatisch fokussierbar; `section` ebenfalls nicht fokussierbar. |
| Vergleich `interview:question` | `src/lib/hrSearchIndex.ts` setzt `focusId: hr-search-interview-summary-${question.id}`; `src/components/HrInterviewWorkspace.tsx` rendert `<summary id=…>` (nativ fokussierbar). | Explizites Fokusziel funktioniert; Fokus auf Summary beobachtet. |
| Fokus-Fallback | `src/components/HrWorkspaceShell.tsx` wählt `target = explicitFocus ?? anchorFocusable ?? innerFocusable ?? anchor`; `anchorFocusable` erkennt `input, textarea, select, button, summary, [tabindex]`; `innerFocusable` enthält zusätzlich `h1..h6`; dann `target.focus({preventScroll:true})`. | Für `interview:objective` wird `h3` als `innerFocusable` gewählt; `.focus()` auf nicht fokussierbares `h3` bleibt wirkungslos → Fokus bleibt auf dem aktivierten Suchtreffer. `scrollIntoView` und `data-hr-search-hit` bleiben unabhängig davon wirksam. |
| Bestehende wiederverwendbare Muster | `HrInterviewWorkspace` setzt `tabIndex={-1}` auf `h2#hr-interview-title` (`data-dialog-return-focus`) und auf Safety-Warnungen; `HrRequirementsCockpit` nutzt `tabIndex={-1}` auf `h2#hr-requirements-title` und Warnungen; `HrWorkspaceSearchNavigation.test.tsx` testet editierbares Feld, Safety, Interviewfragen-Summary und Kommunikationsziel (aber nicht `interview:objective`). | Fokussierbare Ziele sind ein etabliertes Muster; eine Änderung müsste dennoch die tatsächliche Screenreader-/Tastaturwirkung und Alternativen prüfen. |
| Rückkehr zur Ergebnisliste | Keine automatische Rückkehr-Einrichtung für `interview:objective`; der Fokus bleibt aktuell auf dem Suchtreffer (also faktisch am Auslöser). | Bei späterer Fokusverschiebung muss Rückkehr-/Orientierungsverhalten mitgeprüft werden; keine automatische Annahme. |

## 3. Mögliche Lösungsrichtungen (nur Analyse, keine Auswahl/Implementierung)

1. **Fokussierbares Ziel:** Zielabschnitt/Überschrift mit `tabIndex={-1}` (und ggf. explizitem `focusId`) fokussierbar machen, analog zu bestehenden Mustern. Vorteil: konsistenter Fokuswechsel; Risiko: unerwünschte Fokus-/Scrollwirkung, Screenreader-Doppelansage, Änderung für andere Ziele; nur nach manueller Prüfung.
2. **Fokus belassen + zugängliche Ankündigung:** Ergebnis/Suchtreffer bleibt fokussiert; Zielöffnung/Zielname wird über eine zugängliche Status-/Live-Meldung oder beschreibende Beziehung vermittelt. Vorteil: kein erzwungener Fokuswechsel; Risiko: Ankündigungsqualität/Dopplungen, zusätzliche UI-/ARIA-Komplexität; nur nach manueller Prüfung.
3. **Bewusstes Belassen mit Evidenz:** aktuelles Verhalten als ausreichend akzeptieren, wenn manuelle Prüfung zeigt, dass Ziel sichtbar/highlighted und für Tastatur/Screenreader ausreichend orientierend ist; keine Änderung.
4. **Defer:** keine Entscheidung ohne weitere Evidenz.

**Wichtig:** Eine Fokusverschiebung ist **nicht automatisch** die einzig richtige Lösung. Vor einer Fixplanung muss die manuelle Screenreader-/Tastaturprüfung (`OD-HR-WB-SCREENREADER-01` / B1) die tatsächliche Wirkung klären.

## 4. Vorgeschlagene Akzeptanzkriterien FOCUS

| ID | Kriterium | Status |
| --- | --- | --- |
| `FOCUS-AC-01` | Zielabschnitt ist nach Navigation eindeutig erkennbar. | `PROPOSED_NOT_EXECUTED` |
| `FOCUS-AC-02` | Tastaturnutzende können sich am Ziel zuverlässig orientieren. | `PROPOSED_NOT_EXECUTED` |
| `FOCUS-AC-03` | Screenreader-Nutzende erhalten ausreichenden Kontext. | `PROPOSED_NOT_EXECUTED` |
| `FOCUS-AC-04` | Editierbare Suchziele behalten ihre bisherige Funktion. | `PROPOSED_NOT_EXECUTED` |
| `FOCUS-AC-05` | Dialog- und Escape-Verhalten bleibt unverändert korrekt. | `PROPOSED_NOT_EXECUTED` |
| `FOCUS-AC-06` | DE/EN-Verhalten ist konsistent. | `PROPOSED_NOT_EXECUTED` |
| `FOCUS-AC-07` | Keine zusätzlichen API- oder Storage-Operationen. | `PROPOSED_NOT_EXECUTED` |

## 5. Entscheidungsvorlage / Empfehlung

```yaml
decisionId: OD-HR-WB-FOCUS-01
relatedFinding: WB-EV-FOCUS-01 / B2 / WB-S03 / WB-AC-04 (kontextuell WB-AC-07)
currentStatus: PENDING_OWNER
decisionQuestion: Soll das reproduzierte Fokusverhalten bei schreibgeschützten Interviewzielen zuerst durch eine vollständige manuelle Screenreader-/Tastaturprüfung
  geklärt werden (B1), oder soll bereits eine fokussierte UX-Fix-Planung (B2) bzw. eine Akzeptanz/Defer-Entscheidung erfolgen?
options:
- optionId: B1
  label: REQUEST_FULL_MANUAL_SCREENREADER_VERIFICATION_FIRST
  description: Zuerst eine separate manuelle Screenreader-/Tastaturprüfung (Orca/Firefox, Perspektive Orca/NVDA) des Interviewziels, der Fragen-Summaries,
    editierbarer Ziele, Dialoge und DE/EN anfordern; danach B2/B3 erneut bewerten.
  consequences: Keine Produktänderung jetzt; klärt tatsächliche Screenreader-/Orientierungswirkung und ob/welche Lösung nötig ist; verhindert
    voreilige Fokusänderung.
- optionId: B2
  label: APPROVE_FOCUSED_UX_FIX_PLANNING
  description: Eine eng begrenzte spätere Planung für Fokus-/Orientierungsverbesserung bei schreibgeschützten Lesetreffern zulassen (z. B. fokussierbares
    Ziel oder alternative zugängliche Ankündigung), weiterhin ohne Implementierung und mit manueller Verifikation.
  consequences: Planung kann beginnen; Fokusverschiebung wäre nicht automatisch einzige Lösung; keine Implementierung ohne separate Freigabe und
    Screenreader-Evidenz.
- optionId: B3
  label: ACCEPT_CURRENT_BEHAVIOR_WITH_EVIDENCE
  description: Aktuelles Verhalten (Ziel sichtbar/geöffnet und markiert, Fokus bleibt am Suchtreffer) auf Basis der vorhandenen Evidenz akzeptieren
    und als dokumentiertes Verhalten führen.
  consequences: Keine Änderung; setzt voraus, dass manuelle Orientierung/Screenreader-Wirkung ausreichend bewertet sind; Kandidat bleibt bis Begründung
    offen.
- optionId: B4
  label: DEFER
  description: Entscheidung ohne weitere Prüfung/Planung vertagen; WB-EV-FOCUS-01 bleibt als Kandidat dokumentiert.
  consequences: Kein Aufwand jetzt; unsicherer Accessibility-Kandidat bleibt offen.
recommendedOption: B1
rationale: Der beobachtete Fokuspfad ist im Code nachvollziehbar (interview:objective hat keinen focusId; Fallback wählt das nicht fokussierbare
  h3; focus() bleibt wirkungslos), aber die tatsächliche Auswirkung für Tastatur-/Screenreader-Nutzende ist ohne vollständige manuelle Prüfung
  nicht abschließend bewertet. Eine Fokusverschiebung ist nicht automatisch die einzige richtige Lösung (auch zugängliche Ankündigung/Statusmeldung
  oder bewusstes Belassen des Fokus sind zu prüfen). Daher zuerst B1; B2 kann danach gezielt beantragt werden. Keine WCAG-Behauptung.
evidence:
- HR_WAVE_B_FINDINGS_REGISTER.md (WB-EV-FOCUS-01 reproduziert, PROPOSED_PENDING_REVIEW)
- 'HR_WAVE_B_ACCESSIBILITY_RESULTS.md/.json (WB-A11Y-06: interview:objective Ziel sichtbar/markiert, Fokus bleibt Suchtreffer; Frage-Summary fokussiert;
  editierbares Ziel fokussiert)'
- HR_WAVE_B_ACCESSIBILITY_RESULTS.json -> screenreaderEnvironment (Orca 46.1/Firefox 155 Smoke; echte Speech-Outputs; vollständige 16-Fall-Matrix
  offen)
- evidence-tests/screenshots/a11y-06-readonly-objective-focus.png
- 'src/lib/hrSearchIndex.ts: interview:objective ohne focusId; interview:question mit focusId hr-search-interview-summary-…'
- 'src/components/HrWorkspaceShell.tsx: Fokus-Fallback explicitFocus ?? anchorFocusable ?? innerFocusable ?? anchor; innerFocusable umfasst h3,
  das ohne tabindex nicht fokussierbar ist'
- 'src/components/HrInterviewWorkspace.tsx: Interviewziel-Section/h3 ohne tabIndex; Frage-Summary ist natives summary; Sicherheitswarnung/Interviewtitel
  nutzen bereits tabIndex={-1}'
- 'src/components/HrWorkspaceSearchNavigation.test.tsx: Tests für editierbares Feld, Interviewfragen-Summary, Sicherheitswarnung; kein Test für
  interview:objective'
scopeBoundaries:
- Keine Produkt-/UI-/ARIA-Änderung in diesem Auftrag; kein neuer Testlauf.
- Mögliche spätere Fixplanung darf nur Fokus-/Orientierungsmechanismen für schreibgeschützte Ziele betreffen; keine neuen Features/Backend/Persistenz.
- Keine automatische Annahme, dass Fokusverschiebung die einzige Lösung ist; Alternativen (z. B. zugängliche Ankündigung) sind zu prüfen.
- Keine WCAG-Konformitäts-/Verletzungsbehauptung; WB-OD-05 bleibt unverändert.
affectedFiles:
- src/lib/hrSearchIndex.ts (potenzielle spätere Zieldefinition/focusId)
- src/components/HrInterviewWorkspace.tsx (potenzieller Fokus-/Semantikpunkt Interviewziel)
- src/components/HrWorkspaceShell.tsx (potenzielle Fokus-Fallback-/Zielbehandlung)
- src/components/HrWorkspaceSearchNavigation.test.tsx (potenzielle spätere Tests; keine Änderung jetzt)
testRequirements:
- 'Zuerst separat zu autorisierende manuelle Screenreader-/Tastaturprüfung (B1/C1): interview:objective, interview:question, editierbares Zielfeld,
  Dialog/Escape, DE/EN; echte Ansagen/Beobachtungen, keine Simulation'
- 'Falls später B2 freigegeben: Unit-/Komponententests für Zielfokus oder Ankündigung (je nach gewählter Lösung), Regression für editierbare Suchziele
  und Interviewfragen-Summary, Dialogfokus/Escape, keine Requests/Storage'
- Keine Tests in diesem Auftrag ausgeführt
dependencies:
- OD-HR-WB-SCREENREADER-01 (Vorschlag C1) für vollständige manuelle Prüfung
- WB-EV-FOCUS-01 bleibt PROPOSED_PENDING_REVIEW; keine automatische Schließung
- 'WB-OD-05 Planung APPROVED (implementationAuthorized: false); OD-HR-12 unverändert; keine neue AI/Backend-Funktion'
risks:
- Voreilige Fokusänderung könnte bestehende Tastatur-/Screenreaderflüsse oder Erwartungen verschlechtern
- Alternative zugängliche Mechanismen (Ankündigung/Status) werden übersehen
- Unbelegte WCAG-/Defektbehauptung; fehlende manuelle Evidenz
- Regression für editierbare Ziele/Interviewfragen/Dialoge bei späterer Änderung
implementationAuthorized: false
ownerApprovalRequired: true
```

**Implementierung in diesem Auftrag:** nicht autorisiert; keine Quelldatei geändert; keine neuen Tests/Browsersitzungen ausgeführt.
