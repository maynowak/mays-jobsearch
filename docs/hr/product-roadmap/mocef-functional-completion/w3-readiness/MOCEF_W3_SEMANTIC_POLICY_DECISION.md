# MOCEF W3 Semantic Reference Policy Decision

> **Owner Review (2026-12-31):** `M-HR-MOCEF-W3-OWNER-REVIEW-01` — `DOCS_ONLY_REVIEW`; Empfehlung für `OD-HR-MOCEF-W3-02`: **`OPTION_C_LIMITED_IMPORT_POLICY`**; Status **`PENDING_OWNER`**; **keine Genehmigung**; `MOCEF-GAP-05: OPEN`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `W4_IMPLEMENTATION: NOT_AUTHORIZED`. Keine Produkt-/Test-/Browser-/Build-Ausführung; keine automatische Vertrags-/Validator-/Builder-Änderung.

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W3-OWNER-REVIEW-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `OWNER_REVIEW_OF_W3_READINESS_AND_SEMANTIC_REFERENCE_POLICY` |
| Execution Mode | `DOCS_ONLY_REVIEW` |
| Datum | 2026-12-31 |
| Docs-Branch / Baseline | `docs/m-hr-product-roadmap-01` @ `66d82de0b1bbd6b838461f5e0941969d8e625c16` / Tree `25cc39e88109887c949f6d02af31363b3d8fe4b7` |
| Read-only W2 Source | `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da65955e36356b20ee01fe07950bc672fd` / Tree `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91`; Parent `ad16e8c9…` |
| Contract | `mays.hr-workspace-exchange` v1 Alpha — `DRAFT_UNPUBLISHED` |
| Reviewer | `openai/gpt-6-luna` |
| Review Independence | `NON_INDEPENDENT_REVIEW`; no independent external reviewer |
| Decision | `OD-HR-MOCEF-W3-02` — **`PENDING_OWNER`** |
| Recommendation | **`OPTION_C_LIMITED_IMPORT_POLICY`** für reine W3-Read-only-Vorschau |
| Gap | `MOCEF-GAP-05: OPEN`; `W4_SEMANTIC_HARDENING: REQUIRED_BEFORE_APPLY`; `implementationAuthorized: false` |

## 1. Technischer Befund (read-only verifiziert)

Die bestehende W3-Readiness-Referenzmatrix (`MOCEF_W3_SEMANTIC_REFERENCE_MATRIX.md`) wurde gegen die tatsächliche W2-Quelle geprüft (`src/lib/mocef/hr/types.ts`, `src/lib/mocef/hr/validator.ts`, `src/lib/mocef/hr/exportReferenceWarnings.ts`, Fixtures). Keine zusätzlichen Referenzfelder wurden erfunden.

- **V3-Vertragsvalidator `validateHrMocefExchange` prüft tatsächlich:** `origin.sourceDatasetIds` (Existenz in `datasets`), Relationship-Endpunkte `fromDatasetId`/`toDatasetId`, `visualizationContext`-Dataset-/Node-Referenzen, `HR-PROC.steps[].id`/`dependsOn`, `HR-DEAD.activities[].id`/`dependsOnActivityIds`.
- **Nur partiell/als Warnung:** `collectHrMocefReferenceWarnings` prüft ausschließlich `HR-REP.metrics[].sourceDatasetIds`; der Vertragsvalidator akzeptiert fehlende Dataset-IDs in diesem Feld weiterhin (W2 `OPTION_A_WARN_AND_DISCLOSE`).
- **Nicht abgedeckt:** Content-IDs/Querverweise in `HR-REQ` (`requirements[].id`, `issues[].id`, `affectedRequirementIds`, `reviewedIssueIds`, `reviewedSafetyRequirementIds`), `HR-INT` (`agendaItems[].id`, `questionIds`, `questions[].id`/`requirementId`, `safetyWarnings[].id`/`requirementId`), `HR-DEAD.stepId`, `HR-APP` (`stages[].id`, `dependsOnStageIds`, `sourceStepId`), `HR-COM.templateId` (Eindeutigkeit/Allowlist), `HR-REP.metrics[].id`; `origin.sourceRevision`/`contentHash` werden nicht verifiziert.
- **Bedeutung:** Ein erfolgreicher `validateHrMocefExchange`-Lauf ist **keine** vollständige semantische Integritätsbestätigung. W2 `OPTION_A` (Export) ist keine Importfreigabe; `MOCEF-GAP-05` bleibt offen.

## 2. Vorgeschlagenes W3-Verhalten (Option C)

Die Importvorschau führt getrennte technische Ergebnisse:

```text
VALID
WARNING
INVALID
NOT_FULLY_VERIFIED
```

| Ergebnis | Bedeutung im begrenzten W3-Prüfumfang | Beispiele |
| --- | --- | --- |
| `VALID` | Referenz wurde innerhalb eines ausdrücklich unterstützten und tatsächlich geprüften Referenztyps erfolgreich geprüft. | V3-geprüfte `origin.sourceDatasetIds`, Relationship-Endpunkte, Visualization-Referenzen, `HR-PROC`-Steps/`dependsOn`, `HR-DEAD`-Activities/`dependsOnActivityIds` |
| `WARNING` | Bekannte, nicht vollständig erfüllte, aber aktuell nicht bindende Referenzbedingung wurde erkannt. | `HR-REP.metrics[].sourceDatasetIds` mit fehlender Dataset-ID (`collectHrMocefReferenceWarnings`) |
| `INVALID` | Innerhalb des tatsächlich geprüften Regelumfangs eindeutig verletzte verbindliche Bedingung. | V3-Vertragsfehler (V3 `INVALID_CONTRACT`); V4-`INVALID` nur für künftig ausdrücklich als bindend beschlossene semantische Regeln |
| `NOT_FULLY_VERIFIED` | Vorhandene Prüfmechanismen reichen für die betreffende Referenzklasse nicht aus. | Alle oben als nicht abgedeckt dokumentierten Content-IDs/Querverweise, Provenienz-Hashes, nicht explizit geprüfte Klassen |

**Aggregationsregel (Vorschlag):** Pro Dokument gilt die höchste Aussage `INVALID` > `NOT_FULLY_VERIFIED` > `WARNING` > `VALID`; Einzelbefunde bleiben sichtbar. Bei mehreren Klassen darf eine Klasse nicht durch eine andere als „vollständig geprüft“ überdeckt werden.

**W3-Grenze:** Die Vorschau darf ein sicher eingelesenes und vertraglich gültiges Dokument schreibgeschützt anzeigen. Bei `WARNING`/`NOT_FULLY_VERIFIED` darf die Oberfläche **keine** uneingeschränkte Integritätsbestätigung anzeigen; es erfolgt keine Datenübernahme. `INVALID_CONTRACT`/`INVALID_FORMAT`/`INVALID_FILE` folgen `MOCEF_W3_INVALID_DOCUMENT_POLICY.md`.

## 3. Abgleich mit den dokumentierten Bereichen

| Bereich | Aktuelle Prüfung | W3-Einstufung (Option C) |
| --- | --- | --- |
| `origin.sourceDatasetIds` | V3 Existenz in `datasets` | `VALID` (wenn V3 erfolgreich) |
| Relationship-Endpunkte | V3 Existenz beider Dataset-IDs | `VALID` |
| Visualisierungsreferenzen | V3 Dataset-/Node-Existenz | `VALID` |
| `HR-PROC` Steps/Abhängigkeiten | V3 Step-ID-Eindeutigkeit + `dependsOn` | `VALID` |
| `HR-DEAD` Activities | V3 Activity-ID-Eindeutigkeit + `dependsOnActivityIds` | `VALID`; `stepId` bleibt `NOT_FULLY_VERIFIED` |
| `HR-DEAD.activities[].stepId` | nur nichtleerer String; kein Cross-Check zu HR-PROC | `NOT_FULLY_VERIFIED` |
| `HR-REP.metrics[].sourceDatasetIds` | W2-Helper warnt nur; V3 akzeptiert Lücken | `WARNING` bei fehlender Referenz; zusätzlich `NOT_FULLY_VERIFIED`, soweit andere Klassen ungeprüft sind |
| `HR-REQ` | Content-IDs/Referenzen nur Typ/String-Arrays | `NOT_FULLY_VERIFIED` |
| `HR-INT` | Question-/Requirement-Referenzen nur Typ/String-Arrays | `NOT_FULLY_VERIFIED` |
| `HR-APP` | Stage-/Step-Referenzen nur Typ/String-Arrays | `NOT_FULLY_VERIFIED` |
| `HR-COM.templateId` | String; keine Eindeutigkeits-/Allowlist-Prüfung | `NOT_FULLY_VERIFIED` |
| Weitere Content-IDs/Provenienz | nicht/eingeschränkt geprüft | `NOT_FULLY_VERIFIED`; keine erfundenen Referenzklassen |

## 4. W4-Gate und erforderliche semantische Härtung

```yaml
MOCEF_GAP_05:
  status: OPEN

W4_SEMANTIC_HARDENING:
  status: REQUIRED_BEFORE_APPLY
  implementationAuthorized: false
```

Vor jedem W4-Apply ist eine separate, ausdrücklich autorisierte semantische Härtung erforderlich:

1. **Verbindliche Taxonomie festlegen:** exakte Zieltypen/Regeln für `HR-REQ`, `HR-INT`, `HR-DEAD.stepId`, `HR-APP`, `HR-COM`, `HR-REP`-IDs und Provenienz; keine impliziten Annahmen aus Namen.
2. **Bindende vs. warnende Regeln entscheiden:** mindestens `HR-REP.metrics[].sourceDatasetIds`, doppelte IDs, Template-Allowlist und Cross-Dataset-Referenzen für Apply verbindlich festlegen.
3. **Umsetzung nur nach separater Genehmigung:** W4 darf nicht auf dem begrenzten W3-Status `VALID`/`WARNING`/`NOT_FULLY_VERIFIED` als vollständiger Integritätsnachweis aufbauen; Vertrags-/Validatoränderungen sind nur in einem gesondert autorisierten Workpackage zulässig.
4. **Tests:** W2-Vollexporte (Einzel-/Mehrkategorie/alle 9), Teilpakete mit Lücken, ungültige Referenzen, doppelte IDs, fehlende Datasets, Cross-Category-Fälle; Nachweise vor W4-Apply.
5. **W4-Freigabe:** separate Owner-Entscheidung; diese Review autorisiert weder W4 noch eine Vertrags-/Validatoränderung.

## 5. Risiken / Alternativen

- **Option A (Warning only):** kompatibel, aber zu schwach für klare Integritätsaussagen; W4 müsste zusätzlich prüfen.
- **Option B (Strict import-preview validation):** hohe Sicherheit, erfordert vollständige Taxonomie und kann W2-Teilpakete als ungültig einstufen; ohne Taxonomie droht Scheinpräzision.
- **Option C (Limited import policy, empfohlen):** transparente Trennung geprüfter/ungeprüfter Klassen; W4 bleibt blockiert; gut mit W3-Read-only-Preview vereinbar.
- **Option D (Separate reference-hardening wave):** maximale Sicherheit vor W3, verzögert aber die reine Lesevorschau; kann mit Option C kombiniert werden, indem W4-Härtung separat vor Apply bleibt.
- **Risiko „falsche Sicherheit“:** Ein `VALID` auf V3-Ebene darf nie als vollständige semantische Freigabe erscheinen; UI/Status müssen `NOT_FULLY_VERIFIED` und `WARNING` unmissverständlich anzeigen.
- **Kompatibilität:** W2-Dateien mit Content-Lücken bleiben lesbar; keine automatische Ergänzung fehlender Datasets/IDs.

## 6. Empfehlung an den Owner

**Option C (`OPTION_C_LIMITED_IMPORT_POLICY`)** für die reine W3-Read-only-Vorschau; `OD-HR-MOCEF-W3-02` bleibt **`PENDING_OWNER`**. Die finale Entscheidung muss mindestens bestätigen: (a) Statusmodell/Precedence, (b) Behandlung von `HR-REP`-Lücken als `WARNING`, (c) `NOT_FULLY_VERIFIED` für alle nicht abgedeckten Klassen, (d) W4-Gate `REQUIRED_BEFORE_APPLY` und keine automatische Vertrags-/Validatoränderung. Keine Genehmigung durch diese Review.

**Status:** `REVIEW_COMPLETE_RECOMMENDATION_ONLY`; `OD-HR-MOCEF-W3-02: PENDING_OWNER`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `W4_SEMANTIC_HARDENING: REQUIRED_BEFORE_APPLY`; `MOCEF-GAP-05: OPEN`.
