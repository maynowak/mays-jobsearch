# MOCEF W2 Owner Decision Proposal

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

## 0. Aktueller Entscheidungsstatus (Owner Approval 2026-12-31)

| Entscheidung | Aktueller Status | Entscheidung |
| --- | --- | --- |
| `OD-HR-MOCEF-W2-PRIVACY-01` | **`APPROVED`** | `APPROVE_OPTION_P1` — Checkbox + Bestätigungsdialog; finale Labels festgelegt in [`MOCEF_W2_PRIVACY_AND_OPT_IN.md`](MOCEF_W2_PRIVACY_AND_OPT_IN.md) und [`MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md`](../MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md) |
| `OD-HR-MOCEF-W2-01` | **`APPROVED`** | `APPROVE_PHASED_W2_IMPLEMENTATION_STRATEGY`; Reference Integrity **`OPTION_A — WARN_AND_DISCLOSE`** |
| `W2_IMPLEMENTATION` | **`REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`** | Keine automatische Codeimplementierung; nächste Aktion `M-HR-MOCEF-W2-IMPLEMENTATION-01 — SEPARATE_EXECUTION_AUTHORIZATION` |

Die ursprünglichen Vorlagen/Statuswerte in Abschnitt 1 bleiben als historischer Readiness-Snapshot erhalten.

## 1. Owner-Entscheidungsvorlagen (nicht genehmigt)

Diese Vorlagen bereiten die erforderlichen W2-Entscheidungen vor. Sie sind **separate Vorschläge**; `HR_OWNER_DECISIONS.json` wird nicht automatisch geändert und keine Entscheidung wird durch diesen Auftrag genehmigt. `W2_IMPLEMENTATION: NOT_AUTHORIZED`.

### 1.1 W2-Implementierung und Reference-Integrity-Policy

```yaml
decisionId: OD-HR-MOCEF-W2-01
parentTask: M-HR-MOCEF-FUNCTIONAL-COMPLETION-01
relatedReadinessTask: M-HR-MOCEF-W2-READINESS-01
currentStatus: PENDING_OWNER
decisionType: W2_EXPORT_UI_IMPLEMENTATION_AUTHORIZATION_AND_REFERENCE_POLICY
decisionQuestion: Soll die W2-HR-MOCEF-Export-UI (bestehende HrDataWorkspace-Auswahl, W1-Builder, Vorschau, Privacy-Opt-in, JSON-/Markdown-Download,
  Fehler/Stale) gemäß MOCEF_W2_IMPLEMENTATION_PLAN.md implementiert werden, und welche Reference-Integrity-Policy gilt für content-interne Referenzen?
options:
- optionId: OPTION_A
  label: AUTHORIZE_W2_IMPLEMENTATION_WITH_REFERENCE_WARNING
  description: W2 gemäß Implementierungsplan implementieren; W1 bleibt unverändert; content-interne Referenzlücken werden in der Vorschau transparent
    gewarnt (Option A), Download bleibt nach bewusster Aktion möglich; FIND-01-Doku-Korrektur vor Implementierung; Privacy-Bestätigung gemäß Privacy-Entscheidung.
  consequences: Beste Benutzerfreundlichkeit/Transparenz; W2 kann ohne Vertrags-/Validatoränderung starten; W3/W4-Gate bleibt ausdrücklich offen.
- optionId: OPTION_B
  label: AUTHORIZE_W2_IMPLEMENTATION_WITH_REFERENCE_BLOCKING
  description: W2 implementieren, aber Selektionen mit bekannten content-internen Referenzlücken bis zur Klärung blockieren (Option B).
  consequences: Konservativere Integrität; schränkt Einzel-/Teilselektionen (z. B. HR-REP ohne Prozess) ein.
- optionId: OPTION_C
  label: AUTHORIZE_W2_IMPLEMENTATION_WITH_SEPARATE_SEMANTIC_REFERENCE_CHECK
  description: W2 implementieren und vor Download eine separat autorisierte semantische Referenzprüfung ergänzen (Option C); erfordert zusätzliche
    Spezifikation/Tests/Freigabe.
  consequences: Höhere semantische Sicherheit; größerer Scope und zusätzliche Abstimmung.
- optionId: OPTION_D
  label: DEFER_W2_FOR_ADDITIONAL_ANALYSIS
  description: W2 nicht implementieren; zunächst weitere technische Analyse/Vertrags-/Validator-Entscheidung zu Content-Referenzen.
  consequences: Keine UI-Änderung; GAP-05 bleibt offen; W2 bleibt blockiert.
recommendedOption: OPTION_A
rationale: W2 ist als kontrollierte Erweiterung der bestehenden HR-Datenbereichs-UI und des W1-Builders geplant. Option A liefert Transparenz
  über bekannte Content-Referenzlücken ohne Vertrags-/Validatoränderung und hält die W3/W4-Abhängigkeit sichtbar; Privacy-Opt-in bleibt default
  false und bestätigungspflichtig. W2-Implementierung autorisiert dieser Vorschlag nicht automatisch; erforderlich sind ausdrückliche Owner-Entscheidung,
  FIND-01-Doku-Abgleich, Privacy-Entscheidung und separate Freigabe.
prerequisites:
- W1_OWNER_ACCEPTANCE bleibt APPROVED_WITH_RESIDUALS (11 SUPPORTED / 1 PARTIAL W1-AC-09 / 0 UNSUPPORTED)
- 'MOCEF-W1-FIND-01: W1-Spezifikation/Abnahme vor W2 an includeSensitiveValues angleichen; historische Inhalte erhalten'
- 'OD-HR-MOCEF-W2-PRIVACY-01: Privacy-Bestätigung und finale DE/EN-Beschriftung bestätigen'
- 'MOCEF-W1-RES-01/GAP-05: Reference-Integrity-Policy wählen; W3/W4-Semantikklärung bleibt separat'
- W1-Feature-Commit 40e77d77… nur nach separater Freigabe in W2-Branch übernehmen; kein Merge in Docs-Branch/Main
- W2-Implementierung und Tests nur nach separater Freigabe; keine Browser-/Build-Ausführung in dieser Readiness
scopeBoundaries:
- Nur W2-Export-UI im bestehenden HR-Datenbereich, W1-Bibliothek, vorhandene Serializer/Validator, lokale Downloads; keine zweite MOCEF-Architektur/Vertragsänderung.
- Keine Persistenz, kein Backend/API, kein RIS, keine externe AI, keine Career-/CV-Storage-Änderung.
- Keine W3/W4/W5-Implementierung; W6 bleibt FUTURE_DISCOVERY_ONLY.
- Keine automatische Vertrags-/Validatoränderung; keine automatische W2-Abnahme; jeder Schritt separat autorisieren.
affectedFiles:
- 'Potenzielle spätere W2-Implementierung: HrDataWorkspace.tsx, HrWorkspaceShell.tsx (Anbindung), i18n.tsx, styles.css, ggf. kleiner Download-Helfer,
  W1-Feature-Dateien im W2-Branch, W2-Tests/Evidenz; in diesem Auftrag keine Änderung.'
testRequirements:
- W2-Tests gemäß MOCEF_W2_ACCEPTANCE_PROPOSAL.md (W2-AC-01..20) erst nach separater Implementierungs-/Testfreigabe; W1-Tests/HR-Regression bleiben
  grün.
- Privacy-Opt-in/Default/Reset/Bestätigung, Immutabilität, Fehler/Stale, JSON/Markdown, Reference-Policy, DE/EN/responsive/A11y.
- Keine Testausführung in dieser Readiness; MC-01..18 bleiben NOT_RUN.
dependencies:
- W1 acceptance
- W1 FIND-01 documentation reconciliation
- OD-HR-MOCEF-W2-PRIVACY-01
- Reference Policy option
- W2 separate implementation authorization
- W3/W4 remain not authorized
risks:
- Privacy-Opt-in docs drift/FIND-01
- Content reference gaps/GAP-05
- Immutability aliasing/FIND-03
- Scope creep to import/apply/persistence/backend
- A11y/regression risk
implementationAuthorized: false
ownerApprovalRequired: true
```

### 1.2 Privacy-Opt-in und finale DE/EN-Beschriftung

```yaml
decisionId: OD-HR-MOCEF-W2-PRIVACY-01
relatedDecision: OD-HR-MOCEF-W2-01
currentStatus: PENDING_OWNER
decisionType: W2_PRIVACY_OPT_IN_UX_AND_LABELS
decisionQuestion: Welche UX-/Bestätigungslogik und welche finalen DE/EN-Beschriftungen gelten für den Export sensibler HR-COM-Platzhalterwerte
  in W2?
options:
- optionId: P1
  label: EXPLICIT_CHECKBOX_PLUS_CONFIRMATION_DIALOG
  description: Checkbox „Sensible HR-COM-Platzhalterwerte in den Export einschließen“ (default aus) plus separater Bestätigungsdialog vor Download;
    Reset bei Auswahl-/Reset-/Identitätsänderung.
  consequences: Maximale Sichtbarkeit/ausdrückliche Bestätigung; empfohlen; zusätzlicher Dialogschritt.
- optionId: P2
  label: CONFIRMATION_DIALOG_ONLY
  description: Nur Bestätigungsdialog beim Download; kein dauerhaft sichtbarer Opt-in-Hinweis.
  consequences: Einfacherer Ablauf, aber weniger sichtbarer Default-Hinweis.
- optionId: P3
  label: BLOCK_SENSITIVE_PLACEHOLDER_EXPORT_IN_W2
  description: Sensible HR-COM-Platzhalterwerte in W2 nicht exportierbar lassen; Opt-in erst später.
  consequences: Maximal restriktiv; HR-COM-Export bleibt auf Werte ohne Platzhalter beschränkt.
recommendedOption: P1
rationale: Die Kombination aus default-off Checkbox und Bestätigungsdialog macht den Standard und die bewusste Freigabe transparent; sie ist mit
  W1 `includeSensitiveValues` kompatibel und benötigt keine W1-Änderung. Finale Beschriftungen bleiben Owner-Entscheidung; keine globale Datenschutz-/DSGVO-Behauptung.
proposedLabels:
  defaultHint:
    de: Sensible Platzhalterwerte werden standardmäßig nicht exportiert.
    en: Sensitive placeholder values are not exported by default.
  checkbox:
    de: Sensible HR-COM-Platzhalterwerte in den Export einschließen
    en: Include sensitive HR-COM placeholder values in the export
  dialogTitle:
    de: Sensible Platzhalterwerte exportieren?
    en: Export sensitive placeholder values?
  dialogBody:
    de: Der Export enthält ausgewählte Platzhalterwerte aus HR-COM. Bitte bestätigen Sie, dass Sie diese Werte einschließen dürfen.
    en: The export contains selected placeholder values from HR-COM. Confirm that you are allowed to include these values.
  confirm:
    de: Ja, Platzhalterwerte exportieren
    en: Yes, export placeholder values
  cancel:
    de: Abbrechen
    en: Cancel
privacyPolicy:
  defaultIncludeSensitiveValues: false
  explicitUserOptInRequired: true
  downloadWithoutOptIn:
    placeholderValues: EXCLUDED
  downloadWithOptIn:
    placeholderValues: INCLUDED_ONLY_IF_SELECTED
    userConfirmation: REQUIRED
scopeBoundaries:
- Nur W2-Privacy-Opt-in/UI-Wortwahl; keine W1-API-/Vertragsänderung; keine automatische Redaktion aller Freitexte; keine DSGVO-/Anonymisierungsbehauptung;
  W2-Implementierung bleibt separat zu autorisieren.
implementationAuthorized: false
ownerApprovalRequired: true
```

## 2. Abhängigkeiten und Reihenfolge

1. **W1 FIND-01-Korrektur:** Dokumentation der W1-Spezifikation/Abnahme an `includeSensitiveValues` angleichen (keine Code-/API-Änderung; historische Inhalte erhalten). Vorbereiteter Text in `MOCEF_W2_PRIVACY_AND_OPT_IN.md`.
2. **`OD-HR-MOCEF-W2-01`:** Owner wählt W2-Implementierung/Reference-Policy (Empfehlung `OPTION_A`; Alternativen B/C/D unverändert dargestellt).
3. **`OD-HR-MOCEF-W2-PRIVACY-01`:** Owner bestätigt Privacy-Opt-in/Bestätigung und finale DE/EN-Labels (Empfehlung P1; Alternativen P2/P3).
4. **Erst danach:** separate W2-Implementierungsfreigabe; W1-Übernahme in W2-Branch; W2-Tests/Evidenz; separate W2-Abnahme. W3–W5 bleiben unautorisiert; `MOCEF-W1-RES-01`/`MOCEF-GAP-05` vor W3/W4 klären.

## 3. Abgrenzung

Keine automatische W2-Freigabe, keine automatische W3-/W4-Freigabe, keine automatische Vertrags-/Validatoränderung, keine Datenschutz-Gesamtfreigabe. Die Einhaltung der bestehenden `OD-HR-05`-, `OD-HR-12`- und `W1_OWNER_ACCEPTANCE`-Grenzen bleibt bindend.
