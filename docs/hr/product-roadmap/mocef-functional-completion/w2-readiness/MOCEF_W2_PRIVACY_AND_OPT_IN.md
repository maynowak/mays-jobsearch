# MOCEF W2 Privacy & Opt-In

> **Owner Approval Reconciliation (2026-12-31):** `OD-HR-MOCEF-W2-OWNER-APPROVAL-01` genehmigt `OD-HR-MOCEF-W2-PRIVACY-01` als **P1** (Checkbox + Bestätigungsdialog; `includeSensitiveValues` default `false`), `OD-HR-MOCEF-W2-01` als **staged W2 strategy** und Reference Integrity **OPTION_A (`WARN_AND_DISCLOSE`)**. `W2_IMPLEMENTATION` bleibt **`REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`**; alle W2-AC bleiben `PROPOSED_NOT_EXECUTED`; MC-01–18 `NOT_RUN`. Historische Readiness-/Proposal-Inhalte bleiben erhalten. Aktuelle Reconciliation: [MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md](../MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md).

> **W2 Owner Acceptance (2026-12-31):** `OD-HR-MOCEF-W2-ACCEPTANCE` — **`ACCEPT_W2_WITH_DOCUMENTED_RESIDUALS` / `APPROVED_WITH_RESIDUALS`** on `feature/jm-mocef-w2-export-ui-01` @ `ad16e8c9f31e731243ba9a7a7645bc8dc0c6b30c` / Tree `eb170e5c0b96cc6774e252c8a0fdf257cbbe7ea3`; W2-AC **18 SUPPORTED / 2 PARTIAL (`W2-AC-18`, `W2-AC-19`) / 0 UNSUPPORTED**; 4 LOW + 1 INFORMATIONAL findings remain open; W2 targeted correction `PLANNED`, not authorized; W3–W5 `NOT_AUTHORIZED`; historical implementation matrix/content preserved. Current record: [MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md](../MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md).
| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W2-READINESS-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `W2_EXPORT_UI_READINESS` |
| Execution Mode | `DOCS_ONLY_DISCOVERY_AND_PLANNING` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `17e89a2e81d5dc3b8ee36d2b66101824804fffe4` · Tree `a3a17f76d10cb83007750bf586efcdd2f99574e3` (erwartet, sauber) |
| Remote Docs | `c7a44cdcd532e65c47dfade66eeb41479341244e` (unverändert, kein Push) |
| W1 Feature Baseline | `feature/jm-mocef-w1-export-builder-01` · `40e77d7780566a1db816dddda30c4141f247cefe` · Tree `9d98c75ad89ccbabb557dc53a70376e8618196df` · Base `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` · `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` |
| Product Target | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| W1 Acceptance | `APPROVED_WITH_RESIDUALS` / `ACCEPT_W1_WITH_DOCUMENTED_RESIDUALS`; 12 AC: 11 SUPPORTED / 1 PARTIAL (`W1-AC-09`) / 0 UNSUPPORTED; Findings `MOCEF-W1-FIND-01/02/03`; Residual `MOCEF-W1-RES-01`/`MOCEF-GAP-05` |
| Governance | `W2_READINESS: AUTHORIZED`; `W2_IMPLEMENTATION: NOT_AUTHORIZED` / `PENDING_OWNER`; `W3_W5: NOT_AUTHORIZED`; `W6: FUTURE_DISCOVERY_ONLY`; `MOCEF_CONTRACT: V1_ALPHA / DRAFT_UNPUBLISHED`; `HR_PERSISTENCE/EXTERNAL_AI/RIS: NOT_AUTHORIZED`; `WAVE_B: UNCHANGED`; `R05: WAITING_FOR_OWNER`; Production-Entscheidungen 12 = 4 APPROVED / 8 PENDING_OWNER |
| Grenzen | Docs-only Readiness/Planung; keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine Tests, kein Browser, kein Build; keine W1-Integration; kein Push/PR/Merge/Release/Deployment. |

## 1. Verbindlicher W1-Befund und Dokumentationsabgleich (`MOCEF-W1-FIND-01`)

**Tatsächliche W1-API:** `HrMocefSelectionItem.includeSensitiveValues?: boolean` (`src/lib/mocef/hr/exportSelection.ts`); standardmäßig `false`. In `src/lib/mocef/hr/exportBuilder.ts` werden bei `HR-COM` und Feld `templates` die verschachtelten `templates[].placeholderValues` bei `false` entfernt; nur bei `true` bleiben sie enthalten.

**Konflikt in der historischen W1-Spezifikation:** Die auf dem Dokumentationsbranch liegende `MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md` beschreibt an mehreren Stellen noch „`HR-COM.placeholderValues` nur bei expliziter Nennung in `fields`/Feldauswahl“. Das ist mit dem tatsächlichen Schema nicht identisch, weil `placeholderValues` kein Top-Level-Feld von `HR-COM` ist, sondern in `templates[]` verschachtelt liegt; die tatsächliche W1-Option ist `includeSensitiveValues: true`. Der W1-Feature-Report dokumentiert dies bereits; die Governance-Spezifikation ist noch nicht angepasst.

### 1.1 Vorbereitete Dokumentationskorrektur (historischer Readiness-Stand; inzwischen in W1-Spezifikation umgesetzt)

Historische W1-Aussagen bleiben aufbewahrt; die nachfolgende Präzisierung wurde mit der W2-Genehmigung in `MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md` als aktuelle Spezifikation umgesetzt (historischer Abschnitt dort erhalten):

```text
Ersetze in der W1-Spezifikation/Abnahme die Formulierung:
  "HR-COM placeholderValues ist never auto-included; caller must explicitly
   list it in the dataset field selection"
durch:
  "HR-COM templates[].placeholderValues is excluded by default. Selected
   templates include nested placeholderValues only when the selection item
   explicitly sets includeSensitiveValues: true; this opt-in is bound to the
   selected HR-COM templates field and is never enabled implicitly."
```

Zusätzlich sind in der W1-Spezifikation die Privacy-Regeln, die Akzeptanzbeschreibung `W1-AC-10` und der Testhinweis `W1-UT-09` auf diese Option abzugleichen. Keine Code-/API-Änderung; keine rückwirkende Änderung historischer Testergebnisse.

## 2. Verbindliche W2-Privacy-Policy (Vorschlag)

```yaml
defaultIncludeSensitiveValues: false
explicitUserOptInRequired: true
downloadWithoutOptIn:
  placeholderValues: EXCLUDED
downloadWithOptIn:
  placeholderValues: INCLUDED_ONLY_IF_SELECTED
  userConfirmation: REQUIRED
```

- **Standard:** `includeSensitiveValues: false`; `HR-COM.templates[].placeholderValues` werden nicht exportiert und nicht in der Exportvorschau angezeigt.
- **Opt-in:** Nur nach ausdrücklicher Benutzeraktion darf W2 `includeSensitiveValues: true` an W1 übergeben. Die Option ist an die ausgewählte `HR-COM`-Selection gebunden und wird bei Selection-Reset, Dataset-Abwahl, Kategorie-/Feldänderung oder Modul-/Identitätswechsel auf `false` zurückgesetzt.
- **Bestätigung:** Vor dem Export mit `placeholderValues` ist eine explizite Bestätigung erforderlich (Dialog oder klar sichtbare Bestätigungsfläche mit bewusstem Bestätigen; keine Vorauswahl). Abbruch/ESC lässt den Download nicht zu und sendet nichts.
- **Keine automatische Anhebung:** W2 darf `includeSensitiveValues` niemals still auf `true` setzen, auch nicht bei „Alle Datasets“ oder „Alle Kategorien“.
- **Wahrheitsgemäße Anzeige:** Ohne Opt-in wird in der Vorschau „Platzhalterwerte ausgeschlossen“ angezeigt; mit Opt-in muss klar sein, dass sensible Platzhalterwerte enthalten sind.
- **Keine Redaktions-/Compliance-Behauptung:** W2 führt keine allgemeine Anonymisierung, Maskierung oder DSGVO-Konformitätsgarantie ein.

## 3. Weitere sensible HR-Freitexte (Mission D3)

| Kategorie / Feld(er) | Risiko | W2-Schutzart |
| --- | --- | --- |
| `HR-JOB`: `originalDescription`, `responsibilities`, `requiredQualifications`, `optionalQualifications`, `employmentConditions`, `benefits` | Freitext kann personenbezogene/vertrauliche Angaben enthalten | `EXPLICIT_FIELD_SELECTION` — nur ausgewählte Felder; keine automatische Redaktion |
| `HR-REQ`: `requirements[].sourceText`, `issues[].sourceText`/`proposedCorrection` | Freitext/Quellzitate | `EXPLICIT_FIELD_SELECTION`; keine automatische Redaktion |
| `HR-NW`: `findings[].sourceText`, `explanation`, `suggestion` | Freitext | `EXPLICIT_FIELD_SELECTION`; keine automatische Redaktion |
| `HR-INT`: `objective`, `questions`, `safetyWarnings` | Rollen-/Personenbezug in Freitext möglich | `EXPLICIT_FIELD_SELECTION`; keine automatische Redaktion |
| `HR-PROC`: Rollen, Inputs/Outputs, Step-Texte | interne Prozessdaten | `EXPLICIT_FIELD_SELECTION`; keine automatische Redaktion |
| `HR-DEAD`: Rollen, Titel, Datumsangaben | interne Planungsdaten | `EXPLICIT_FIELD_SELECTION`; keine automatische Redaktion |
| `HR-COM`: `subject`, `body` | Freitext kann personenbezogene Daten enthalten | `EXPLICIT_FIELD_SELECTION`; keine automatische Redaktion |
| `HR-COM`: `templates[].placeholderValues` | explizit personenbezogene Platzhalterwerte | `NESTED_SENSITIVE_VALUES` — Default ausgeschlossen, nur mit `includeSensitiveValues: true` + `USER_CONFIRMATION`; keine automatische Redaktion anderer Werte |
| `HR-APP`: Rollen/Inputs/Analyse | interne Organisationsdaten | `EXPLICIT_FIELD_SELECTION`; keine automatische Redaktion |
| `HR-REP`: Metriken/Notizen | abgeleitete/provenienzbehaftete Daten | `EXPLICIT_FIELD_SELECTION`; keine automatische Redaktion |

**Abgrenzung:** W1/W2 implementieren **keine** automatische Redaktion (`AUTOMATIC_REDACTION`) für sämtliche Freitexte. Sensible Freitexte, die als ausgewähltes Top-Level-Feld exportiert werden, bleiben im Dokument; W2 zeigt Sensitivitäts-/Privacy-Hinweise. Zusätzliche Schutzmaßnahmen (z. B. feldweise Redaktion) wären eine separate Owner-Entscheidung und nicht Teil dieser Readiness.

## 4. Vorgeschlagene UI-Bestätigung (Owner-Entscheidungsvorschlag)

- **Option P1 (Empfehlung):** Explizite Checkbox im Exportvorschau-Bereich („Sensible HR-COM-Platzhalterwerte einschließen“) + separater Bestätigungsdialog vor Download mit Zusammenfassung der betroffenen Templates und klarer Abbruch-/Bestätigen-Aktion.
- **Option P2:** Nur Bestätigungsdialog beim Download (Checkbox entfällt) — einfacher, aber weniger sichtbarer Default.
- **Option P3:** Export sensibler Platzhalterwerte in W2 vollständig sperren (nur Default ohne Platzhalter; Opt-in später).

Vorgeschlagene Arbeitsbeschriftung (finale DE/EN-Wortwahl durch Owner zu bestätigen):

| Kontext | Deutsch | Englisch |
| --- | --- | --- |
| Vorschau-Hinweis (Default) | „Sensible Platzhalterwerte werden standardmäßig nicht exportiert.“ | “Sensitive placeholder values are not exported by default.” |
| Checkbox (Opt-in) | „Sensible HR-COM-Platzhalterwerte in den Export einschließen“ | “Include sensitive HR-COM placeholder values in the export” |
| Dialogtitel | „Sensible Platzhalterwerte exportieren?“ | “Export sensitive placeholder values?” |
| Dialogtext | „Der Export enthält ausgewählte Platzhalterwerte aus HR-COM. Bitte bestätigen Sie, dass Sie diese Werte einschließen dürfen.“ | “The export contains selected placeholder values from HR-COM. Confirm that you are allowed to include these values.” |
| Bestätigen | „Ja, Platzhalterwerte exportieren“ | “Yes, export placeholder values” |
| Abbrechen | „Abbrechen“ | “Cancel” |

Die finale Wortwahl/Bestätigungslogik bleibt ein eigener Owner-Beschluss (`OD-HR-MOCEF-W2-PRIVACY-01`) und ist in `MOCEF_W2_OWNER_DECISION_PROPOSAL.md` vorbereitet.

## 5. Aktuelle Owner-Entscheidung (2026-12-31)

**`OD-HR-MOCEF-W2-PRIVACY-01` — `APPROVED` / `APPROVE_OPTION_P1`.**

- Checkbox + separater Bestätigungsdialog sind verbindlich; `includeSensitiveValues` bleibt standardmäßig `false`.
- Jede Auswahländerung invalidiert eine zuvor erteilte Bestätigung; `HR-COM.templates[].placeholderValues` nur nach ausdrücklicher Auswahl und Bestätigung.
- Keine vollständige Anonymisierungs-/DSGVO-Behauptung; W1-API-Vertrag ist in der aktuellen W1-Spezifikation geklärt.
- **Finale DE/EN-Labels (festgelegt; Abweichung nur durch dokumentierte Owner-Entscheidung):**

| UI-Element | Deutsch | English |
| --- | --- | --- |
| Standard-Hinweis | Sensible Platzhalterwerte werden standardmäßig nicht exportiert. | Sensitive placeholder values are not exported by default. |
| Checkbox | Sensible HR-COM-Platzhalterwerte in den Export einschließen | Include sensitive HR-COM placeholder values in the export |
| Dialogtitel | Sensible Platzhalterwerte exportieren? | Export sensitive placeholder values? |
| Dialogtext | Der Export enthält ausgewählte Platzhalterwerte aus HR-COM. Bitte bestätigen Sie, dass Sie diese Werte einschließen dürfen. | The export contains selected placeholder values from HR-COM. Confirm that you are allowed to include these values. |
| Bestätigen | Ja, Platzhalterwerte exportieren | Yes, export placeholder values |
| Abbrechen | Abbrechen | Cancel |

W2-Implementierung bleibt `REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`; aktuelle Gesamtdokumentation: [`MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md`](../MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md).
