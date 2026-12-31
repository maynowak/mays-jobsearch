# MOCEF W2 Owner Approval — Reconciliation

> **W2 Owner Acceptance (2026-12-31):** `OD-HR-MOCEF-W2-ACCEPTANCE` — **`ACCEPT_W2_WITH_DOCUMENTED_RESIDUALS` / `APPROVED_WITH_RESIDUALS`** on `feature/jm-mocef-w2-export-ui-01` @ `ad16e8c9f31e731243ba9a7a7645bc8dc0c6b30c` / Tree `eb170e5c0b96cc6774e252c8a0fdf257cbbe7ea3`; W2-AC **18 SUPPORTED / 2 PARTIAL (`W2-AC-18`, `W2-AC-19`) / 0 UNSUPPORTED**; 4 LOW + 1 INFORMATIONAL findings remain open; W2 targeted correction `PLANNED`, not authorized; W3–W5 `NOT_AUTHORIZED`; historical implementation matrix/content preserved. Current record: [MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md](MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md).

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-MOCEF-W2-OWNER-APPROVAL-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `W2_OWNER_APPROVAL_RECONCILIATION` |
| Execution Mode | `DOCS_ONLY_GOVERNANCE_RECONCILIATION` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `945f824fe080a538b8af26f0fd2d674a721040e6` · Tree `dc84a3dda99cbe4de7b0e1b442373dd8027a414f` (erwartet, sauber) |
| Remote Docs | `c7a44cdcd532e65c47dfade66eeb41479341244e` (unverändert, kein Push) |
| W1 Feature Baseline | `feature/jm-mocef-w1-export-builder-01` · `40e77d7780566a1db816dddda30c4141f247cefe` · Tree `9d98c75ad89ccbabb557dc53a70376e8618196df` (unverändert) |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` · `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` |
| Product Target | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| W1 Acceptance | `APPROVED_WITH_RESIDUALS`; 12 AC = 11 SUPPORTED / 1 PARTIAL (`W1-AC-09`) / 0 UNSUPPORTED; Findings/Residuals unverändert |
| Contract | `mays.hr-workspace-exchange` v1 Alpha — `DRAFT_UNPUBLISHED` |

## 1. Ausdrücklich genehmigte Owner-Entscheidungen

Quelle: Owner Approval `HR-MOCEF W2` / Task `OD-HR-MOCEF-W2-OWNER-APPROVAL-01` (2026-12-31).

| Entscheidung | Status | Inhalt |
| --- | --- | --- |
| `OD-HR-MOCEF-W2-PRIVACY-01` | **`APPROVED` — `APPROVE_OPTION_P1`** | Checkbox + separater Bestätigungsdialog; `includeSensitiveValues` default `false`; sensible `HR-COM.templates[].placeholderValues` nur nach ausdrücklicher Auswahl/Bestätigung; jede Auswahländerung invalidiert eine zuvor erteilte Bestätigung; keine Anonymisierungsbehauptung; W1-API-Vertrag vor W2-Implementierung abgeglichen; finale DE/EN-Labels festgelegt (Abschnitt 3). |
| `OD-HR-MOCEF-W2-01` | **`APPROVED` — `APPROVE_PHASED_W2_IMPLEMENTATION_STRATEGY`** | Stufenweise W2-Implementierungsstrategie mit Wiederverwendung des bestehenden W1-Export-Builders und der HR-Datenaustauschoberfläche; Reference Integrity **`OPTION_A_WARN_AND_DISCLOSE`**; W2-Implementierung selbst benötigt eine separate Execution-Direktive. |
| Reference Integrity | **`OPTION_A — WARN_AND_DISCLOSE`** | Mögliche content-interne Referenzlücken vor dem Download verständlich anzeigen; keine Behauptung vollständiger semantischer Integrität; keine automatische Vertrags-/Validatoränderung; keine stille Ergänzung ausgeschlossener Datasets; keine automatische Schließung von `MOCEF-GAP-05`; gesonderte Klärung/Härtung vor W3/W4. |
| `W2_IMPLEMENTATION` | **`REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`** | Keine Produktcodeänderung, keine Test-/Browser-/Build-Ausführung in diesem Auftrag; `implementationAuthorized: false`; nächste Aktion `M-HR-MOCEF-W2-IMPLEMENTATION-01 — SEPARATE_EXECUTION_AUTHORIZATION`. |

## 2. Privacy-API-Klärung / `MOCEF-W1-FIND-01`

Die aktuelle W1-Spezifikation wurde mit der tatsächlichen W1-Implementierung abgeglichen:

- **Tatsächliche API:** `HrMocefSelectionItem.includeSensitiveValues?: boolean` in `src/lib/mocef/hr/exportSelection.ts`; Default `false`; `src/lib/mocef/hr/exportBuilder.ts` entfernt bei `false` die verschachtelten `HR-COM.templates[].placeholderValues`, bei `true` bleiben sie im ausgewählten `templates`-Feld enthalten.
- **Aktuelle Spezifikation:** `MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md` verwendet jetzt durchgehend `includeSensitiveValues: true` für die HR-COM-Platzhalterfreigabe; die frühere Formulierung „explizite Feldauswahl“ ist aus den aktiven Regeln entfernt und als historischer Wortlaut in Abschnitt 9 aufbewahrt.
- **Historische Dokumente:** Die früheren W1-Akzeptanzzeilen (`PROPOSED_NOT_EXECUTED`), Testberichte und Ergebnisstände bleiben unverändert erhalten; `MOCEF_W1_ACCEPTANCE_PROPOSAL.md` trägt einen Klarstellungshinweis.
- **Keine technische API-Änderung:** W1-Commit `40e77d77…` bleibt unverändert; keine W1-/Vertragsänderung.

## 3. Verbindliche Privacy-UX-Regeln und finale DE/EN-Beschriftung

**Verbindliche Regeln für W2 (noch nicht implementiert):**

1. `includeSensitiveValues` bleibt standardmäßig `false`; keine automatische Aktivierung durch „Alle Kategorien“/„Alle Datasets“.
2. Sensible `HR-COM.templates[].placeholderValues` dürfen nur nach ausdrücklicher Auswahl der Checkbox **und** separater Bestätigung im Dialog exportiert werden.
3. Jede Auswahländerung (Dataset-/Feld-/Kategorieänderung, Reset, Modul-/Identitätswechsel, Stale-Bereinigung) invalidatiert eine zuvor erteilte Bestätigung; erneuter Download erfordert erneute Bestätigung.
4. Abbruch/ESC im Dialog führt zu keinem Download; Opt-in bleibt ohne Bestätigung wirkungslos.
5. Keine vollständige Anonymisierungs-/DSGVO-Behauptung; andere HR-Freitexte bleiben explizite Feldauswahl ohne automatische Redaktion.
6. Die folgenden DE/EN-Texte sind die **festgelegte W2-Spezifikation** (aus dem genehmigten P1-Vorschlag übernommen). Eine Abweichung ist nur durch eine dokumentierte Owner-Entscheidung zulässig.

### Finale DE/EN-Privacy-Beschriftung (festgelegt)

| UI-Element | Deutsch | English |
| --- | --- | --- |
| Standard-Hinweis (Opt-in aus) | Sensible Platzhalterwerte werden standardmäßig nicht exportiert. | Sensitive placeholder values are not exported by default. |
| Checkbox-Label | Sensible HR-COM-Platzhalterwerte in den Export einschließen | Include sensitive HR-COM placeholder values in the export |
| Dialogtitel | Sensible Platzhalterwerte exportieren? | Export sensitive placeholder values? |
| Dialogtext | Der Export enthält ausgewählte Platzhalterwerte aus HR-COM. Bitte bestätigen Sie, dass Sie diese Werte einschließen dürfen. | The export contains selected placeholder values from HR-COM. Confirm that you are allowed to include these values. |
| Bestätigen-Button | Ja, Platzhalterwerte exportieren | Yes, export placeholder values |
| Abbrechen-Button | Abbrechen | Cancel |

**Label-Status:** `FIXED_IN_W2_SPEC` — vom Owner wurde P1 (Checkbox + Bestätigungsdialog) genehmigt; die konkrete Wortwahl ist damit für die W2-Umsetzung festgelegt und vor Implementierung nachvollziehbar dokumentiert. Keine Abweichung ohne dokumentierte Owner-Entscheidung.

## 4. Reference Integrity — verbindliche W2-Grenze

- **Politik:** `OPTION_A — WARN_AND_DISCLOSE`.
- **Warnpflicht:** Vor dem Download muss die Exportvorschau verständlich anzeigen, wenn bekannte content-interne Referenzen (insbesondere `HR-REP.metrics[].sourceDatasetIds`) auf nicht ausgewählte Datasets verweisen. Die Warnung nennt betroffene Kategorie/Dataset/Referenzfeld, ohne sensible Inhalte offenzulegen.
- **Keine stillen Ergänzungen:** W2 darf fehlende Datasets nicht automatisch hinzufügen und keine Content-Werte umschreiben.
- **Keine automatische Vertrags-/Validatoränderung:** Der v1-Validator akzeptiert solche Dokumente weiterhin; `MOCEF-W1-RES-01`/`MOCEF-GAP-05` bleiben **`DOCUMENTED_DEFERRED_LIMITATION`** und werden nicht als geschlossen bezeichnet.
- **W3/W4-Gate:** Vor W3/W4 ist die semantische Referenzintegrität gesondert zu klären und eine erforderliche Härtung separat zu autorisieren. Bis dahin keine Behauptung vollständiger semantischer Referenzintegrität.
- **Warnung + bewusste Aktion:** Download bleibt nur nach bewusster Benutzeraktion möglich; die Warnung muss vor dem Download sichtbar sein (gegebenenfalls mit Bestätigungshaken im W2-Detail; keine automatische Schließung).

## 5. Abgleich mit den 20 W2-Akzeptanzkriterien

Alle 20 Kriterien bleiben **`PROPOSED_NOT_EXECUTED`**; `MC-01`–`MC-18` bleiben **`NOT_RUN`**; W2-Implementierung ist **`REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`**.

| W2-AC | Auswirkung der Owner-Entscheidung | Status |
| --- | --- | --- |
| `W2-AC-01`–`W2-AC-08` | Unverändert: Export-UI, Selektion, Feldauswahl, JSON-/Markdown-Download, Validator-Kompatibilität. Wiederverwendung von W1/W1-Branch ist als Strategie genehmigt; Implementierung nur nach separater Execution-Direktive. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-09` Privacy-Default | `includeSensitiveValues` default `false`; HR-COM-Platzhalterwerte standardmäßig ausgeschlossen; P1 genehmigt. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-10` Sensible Werte nur mit Opt-in | P1 Checkbox + Bestätigungsdialog; Auswahländerung invalidiert Bestätigung; finale DE/EN-Labels nach Abschnitt 3 festgelegt. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-11` Fehlerbehandlung | Unverändert; Privacy-Gate/Fehler ohne sensible Daten; P1 erforderlich. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-12` Stale Selection | Unverändert; Stale-/Reset-Änderung invalidiert zusätzlich jede Privacy-Bestätigung. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-13` Immutabilität | Unverändert; FIND-03-Vertrag bleibt bindend. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-14`–`W2-AC-18` | Unverändert: keine Persistenz/Requests, DE/EN, Responsive, Accessibility; Labels müssen final gemäß Abschnitt 3 umgesetzt werden. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-19` Referenzintegrität/Teilpakete | **OPTION_A — WARN_AND_DISCLOSE** ist verbindliche W2-Policy; Warnung vor Download; keine automatische Vertrags-/Validatoränderung; GAP-05 bleibt offen; W3/W4-Gate. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-20` Bestehende HR-Module unverändert | Unverändert; weiterhin bindend. | `PROPOSED_NOT_EXECUTED` |

## 6. Bewahrung von W1-Residuals und Governance

| Bereich | Status nach W2-Genehmigung |
| --- | --- |
| `W1_OWNER_ACCEPTANCE` | `APPROVED_WITH_RESIDUALS`; `W1-AC-09` PARTIAL; `MOCEF-W1-FIND-01` durch aktuelle Spezifikation geklärt (historischer Wortlaut erhalten); `FIND-02` Testhärtung nur mit Ausführungsfreigabe; `FIND-03` Immutabilitätsvertrag; `RES-01`/`GAP-05` deferred vor W3/W4 |
| W2-Implementierung | `REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`; `W2_IMPLEMENTATION: NOT_AUTHORIZED` bis zur separaten Direktive |
| W2-Akzeptanz | `NOT_STARTED`; 20 W2-AC `PROPOSED_NOT_EXECUTED`; MC-01–18 `NOT_RUN` |
| W3–W5 | `NOT_AUTHORIZED` |
| W6 Career-Storage-Reuse | `FUTURE_DISCOVERY_ONLY` |
| `HR_PERSISTENCE` | `NOT_AUTHORIZED` |
| `MOCEF_CONTRACT` | `V1_ALPHA` / `DRAFT_UNPUBLISHED` |
| `NEW_BACKEND` / `RIS_EXTENSION` / `EXTERNAL_AI` | `NOT_AUTHORIZED` / `FORBIDDEN` |
| Produktentscheidungen | 12 gesamt: 4 `APPROVED` / 8 `PENDING_OWNER` unverändert |
| Wave B / R05 | unverändert; R05 `WAITING_FOR_OWNER` (0/42, `UNASSIGNED`) |

## 7. Historische Erhaltung und Dokumentationsabgleich

- Historische W1-Dokumente und frühere W2-Readiness-/Proposal-Inhalte bleiben erhalten; die neuen Owner-Entscheidungen sind als aktuelle Reconciliation dokumentiert bzw. durch Callouts ergänzt.
- `MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md` enthält die aktive Privacy-API-Korrektur und bewahrt die frühere Formulierung in Abschnitt 9.
- `MOCEF_W2_PRIVACY_AND_OPT_IN.md`, `MOCEF_W2_REFERENCE_INTEGRITY_POLICY.md`, `MOCEF_W2_OWNER_DECISION_PROPOSAL.md`, `MOCEF_W2_ACCEPTANCE_PROPOSAL.md`, `MOCEF_W2_IMPLEMENTATION_PLAN.md`, `MOCEF_W2_READINESS_REPORT.md` erhalten aktuelle Status-/Owner-Approval-Hinweise; die ursprünglichen Entwürfe/Statuswerte bleiben nachvollziehbar.
- `HR_OWNER_DECISIONS.json` erhält `mocefW2OwnerApprovalDecision`; `HR_ROADMAP.json`, `HR_OWNER_DECISION_MATRIX.md`, `HR_PRODUCT_ROADMAP_EXECUTIVE_SUMMARY.md` und `HR_GAP_ANALYSIS.md` werden auf den aktuellen Stand abgeglichen.

## 8. Validierung und Checkpoint

- Validierung: Report-Index driftfrei; bestehende Dokumentationsvalidatoren PASS; Secret-Scan PASS; `git diff --check` PASS; keine Produktdateien geändert; keine Tests/Browser/Build ausgeführt. Details im Commander-Abschlussbericht.
- Nächster Schritt: **`M-HR-MOCEF-W2-IMPLEMENTATION-01 — SEPARATE_EXECUTION_AUTHORIZATION`** — keine automatische W2-Codeimplementierung.
