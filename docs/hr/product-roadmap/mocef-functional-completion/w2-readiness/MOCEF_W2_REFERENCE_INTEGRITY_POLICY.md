# MOCEF W2 Reference Integrity Policy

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

## 1. W1-Befund (`MOCEF-W1-RES-01` / `MOCEF-GAP-05`)

W1 filtert **Top-Level**-Referenzen und Relationships auf ausgewählte Datasets:
- `origin.sourceDatasetIds` wird auf ausgewählte IDs gefiltert (leer -> ausgelassen).
- `relationships` werden nur übernommen, wenn beide Endpunkte ausgewählt sind.
- `validateHrMocefExchange` wird aufgerufen.

**Content-interne Referenzen bleiben unverändert.** Beispiel: `HR-REP.metrics[].sourceDatasetIds` kann auf `dataset-process-01` (oder andere nicht ausgewählte Datasets) verweisen. Der v1-Validator prüft diese Inhalts-IDs nicht und akzeptiert das Dokument. W1-UT-06 belegt dies ausdrücklich. `W1-AC-09` ist deshalb **`PARTIAL`** (Top-Level belegt, Content-Ebene deferred). Weitere semantische IDs innerhalb von Content (z. B. Interview-/Requirement-/Approval-Referenzen) sind ebenfalls nicht durchgehend validiert.

## 2. Auswirkungen auf W2-Downloads

| Fall | Erwartetes Verhalten / Problem |
| --- | --- |
| Einzelkategorie `HR-REP` | Kann `HR-REP` mit `metrics[].sourceDatasetIds` auf nicht enthaltene `HR-PROC`/`HR-DEAD`-IDs exportieren; Validator akzeptiert; späterer Import kann verwaiste Referenzen sehen. |
| Einzelkategorie `HR-REQ` | `origin.sourceDatasetIds` wird gefiltert; `affectedRequirementIds` sind content-intern und können ebenfalls nicht vollständig geprüft sein. |
| Teilselektion (z. B. `HR-REP` ohne `HR-PROC`) | Top-Level-Referenzen/Relationships sind sauber; Content-Referenzen können auf fehlende Datasets zeigen. |
| Kombinierte Auswahl | Nur wenn referenzierte Datasets ebenfalls ausgewählt sind, bleiben Content-Referenzen auflösbar; bloße Auswahl der Kategorie ohne referenziertes Dataset reicht nicht. |
| Alle neun Kategorien / Vollpaket | Bei Auswahl aller vorhandenen Datasets sind die bekannten Content-Referenzen typischerweise auflösbar; nicht ausgewählte optionale Datasets können dennoch Lücken erzeugen. |
| Validator-Verhalten | `validateHrMocefExchange` akzeptiert content-interne verwaiste Referenzen; ein erfolgreicher Validatorlauf ist **kein** Nachweis vollständiger semantischer Referenzintegrität. |
| Späterer Import/Roundtrip | W3/W4 müssen verwaiste Content-Referenzen erkennen/blockieren oder für Recompute behandeln; W2 darf sie nicht als „vollständig gültig“ darstellen. |

## 3. W2-Entscheidungsvorlage (verbindlich vor W2-Implementierung)

### OPTION_A — Warnung und transparente Anzeige möglicher Content-Referenzlücken

- W2 exportiert weiterhin valide v1-Dokumente nach W1/Validator, zeigt aber in der Exportvorschau eine klare Warnung, wenn bekannte content-interne Referenzen auf nicht ausgewählte Datasets zeigen.
- Liste der betroffenen Kategorien/Datasets/Referenzfelder (ohne vertrauliche Werte; z. B. „HR-REP verweist auf nicht ausgewählte Prozessdaten“).
- Nutzer muss die Warnung wahrnehmen; Download bleibt durch explizite Benutzeraktion möglich (optional zusätzlich Bestätigungshaken, im UX-Detail festzulegen).
- Keine Änderung an Builder/Validator/Vertrag; W3/W4-Gate bleibt bestehen.

### OPTION_B — Export betroffener Selektionen bis zur Klärung blockieren

- W2 blockiert Downloads, sobald ein bekannter content-interner Verweis auf ein nicht ausgewähltes Dataset zeigt; Download-Button deaktiviert, verständliche Erklärung mit Handlungsvorschlag (referenziertes Dataset auswählen oder abwarten).
- Sicherer für Integrität, aber schränkt z. B. `HR-REP`-Einzelexporte ein.
- Keine automatische Builder-/Validatoränderung.

### OPTION_C — Separat autorisierte semantische Referenzprüfung vor Download

- Zusätzlicher, separat zu autorisierender Prüfadapter vor Download (nicht W1-Änderung, nicht automatische v1-Vertragsänderung); erkennt content-interne Referenzen systematisch und liefert strukturierte Diagnose/Warnung/Block.
- Größerer Scope; benötigt eigene Spezifikation/Tests/Freigabe.

### OPTION_D — Weitere technische Analyse vor W2-Implementierung

- W2 pausiert; zuerst vollständige Referenz-Taxonomie aller neun Kategorien und Entscheidung über Vertrag/Validator-Härtung (v1/v2); W2 erst danach.

## 4. Empfehlung und Grenzen

**Empfohlene Option: `OPTION_A`** — transparente Warnung/Anzeige potenzieller Content-Referenzlücken, ohne W1/Validator/Vertrag zu ändern; W3/W4-Abhängigkeit bleibt ausdrücklich bestehen und wird vor W3/W4 separat geklärt. OPTION_A verhindert keine scheinbar gültige Downloaddatei, macht die Einschränkung aber sichtbar; falls der Owner strengere Integrität vorzieht, ist OPTION_B die konservative Alternative.

**Unverändert:** Keine automatische Änderung des Validators, Builders oder MOCEF-v1-Vertrags in W2-Readiness oder ohne separate Freigabe. `MOCEF-GAP-05` bleibt als **`DOCUMENTED_DEFERRED_LIMITATION`** geführt; W2-Akzeptanzkriterium `W2-AC-19` hängt von der gewählten Option ab.

## 5. Aktuelle Owner-Entscheidung (2026-12-31)

**`OD-HR-MOCEF-W2-01` — Reference Integrity `OPTION_A — WARN_AND_DISCLOSE` genehmigt.**

- Vor dem Download müssen mögliche content-interne Referenzlücken verständlich angezeigt werden (betroffene Kategorie/Dataset/Referenzfeld, ohne sensible Inhalte).
- Keine Behauptung vollständiger semantischer Referenzintegrität; keine automatische Vertrags-/Validatoränderung; keine stille Ergänzung ausgeschlossener Datasets; keine automatische Schließung von `MOCEF-GAP-05`.
- Gesonderte Klärung/Härtung vor W3/W4 bleibt erforderlich.
- W2-Implementierung bleibt `REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`; `W2-AC-19` bleibt `PROPOSED_NOT_EXECUTED`.
