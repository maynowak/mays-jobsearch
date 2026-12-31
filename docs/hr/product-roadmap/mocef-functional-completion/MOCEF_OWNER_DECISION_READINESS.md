# MOCEF Owner Decision Readiness

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-08` is **`APPROVED`** (`APPROVED_SCOPE_REFINEMENT`; contract remains `DRAFT_UNPUBLISHED`); `OD-HR-MOCEF-FC-01` Option A is **`APPROVED`** as the phased in-memory development strategy; `OD-HR-MOCEF-W1-01` remains **`PENDING_OWNER`** and W1 implementation is **`NOT_AUTHORIZED`**; W2–W5 implementation is **`NOT_AUTHORIZED`**; W6 is `FUTURE_DISCOVERY_ONLY`. Historical discovery/proposal content below remains preserved as a snapshot. Current record: [MOCEF_SCOPE_APPROVAL_RECONCILIATION.md](MOCEF_SCOPE_APPROVAL_RECONCILIATION.md).

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-MOCEF-FC-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `OWNER_DECISION_AND_W1_READINESS` |
| Execution Mode | `DOCS_ONLY` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `7046a8d40b5dabed607afc5978771a2f1d675c8a` · Tree `631f54c5e32c1dd4d4b4262471fbaebe8cdb874f` (erwartet, sauber) |
| Remote Docs | `c7a44cdcd532e65c47dfade66eeb41479341244e` (unverändert, kein Push) |
| Analysierte Produktquelle | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` · `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` · Tree `a1faad6cd06c2a2cb8806877165638c141660cae` — ausschließlich lesend |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` · `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` — unverändert |
| Produktziel | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| Governance | `MOCEF_DISCOVERY: COMPLETE` · `MOCEF_PRODUCT_EXCHANGE: NOT_OPERATIONAL` · `OD-HR-08: PENDING_OWNER` · `OD-HR-MOCEF-FC-01: PENDING_OWNER` · `W1_IMPLEMENTATION: NOT_AUTHORIZED` · `W2–W5: NOT_AUTHORIZED` · `W6: FUTURE_DISCOVERY_ONLY` · `HR_PERSISTENCE: NOT_AUTHORIZED` · `R05: WAITING_FOR_OWNER` |
| Grenzen | Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-/AI-Änderung; keine Tests/Browser-/AI-Ausführung; keine automatische Owner-Genehmigung; kein Push/PR/Merge/Release/Deployment. |

## 1. Auftrag und Ergebnis

Diese Owner-Entscheidungsvorbereitung prüft die Governance-Ausgangslage (insbesondere `OD-HR-08`), bewahrt die MOCEF-Baseline und bereitet die spätere W1-Implementierung (HR-Export-Builder/Selection-Projektion) vor. Sie ist **Dokumentation und Readiness-Vorbereitung**, keine Implementierung, keine Testausführung und keine automatische Owner-Genehmigung.

**Ergebnis:**
- `MOCEF_DISCOVERY: COMPLETE`; `MOCEF_PRODUCT_EXCHANGE: NOT_OPERATIONAL`.
- `OD-HR-08` bleibt `PENDING_OWNER`; vollständiger Inhalt und Abhängigkeiten sind in [MOCEF_OD_HR_08_DEPENDENCY_REVIEW.md](MOCEF_OD_HR_08_DEPENDENCY_REVIEW.md) dokumentiert.
- `OD-HR-MOCEF-FC-01` bleibt `PENDING_OWNER`; empfohlene Option **A** (`AUTHORIZE_PHASED_IN_MEMORY_MOCEF_FUNCTIONAL_COMPLETION`), Alternativen B/C/D unverändert.
- W1 ist fachlich/technisch spezifiziert und akzeptanzvorbereitet, aber **`W1_IMPLEMENTATION: NOT_AUTHORIZED`**; die separate Vorlage `OD-HR-MOCEF-W1-01` ist ebenfalls `PENDING_OWNER`.
- `W2–W5: NOT_AUTHORIZED`; `W6_CAREER_STORAGE_REUSE: FUTURE_DISCOVERY_ONLY`; `HR_PERSISTENCE: NOT_AUTHORIZED`.
- Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-/AI-Änderung, keine neuen Tests, kein Push/Merge/Release/Deployment.

## 2. Preflight

| Prüfung | Ergebnis |
| --- | --- |
| Docs-Branch | `docs/m-hr-product-roadmap-01` — PASS |
| Docs-HEAD | `7046a8d40b5dabed607afc5978771a2f1d675c8a` — PASS |
| Docs-Tree | `631f54c5e32c1dd4d4b4262471fbaebe8cdb874f` — PASS |
| Worktree zu Beginn | clean — PASS |
| SSH-Signatur | gültig verifiziert (`git verify-commit`, ED25519 Signer bestätigt) — PASS |
| Remote Docs | `c7a44cdcd532e65c47dfade66eeb41479341244e` — erwartet, unverändert |
| Produktquelle (nur lesend) | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef`, Tree `a1faad6cd06c2a2cb8806877165638c141660cae`, clean |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` / `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` — unverändert |
| Bestehende Owner-Register | 12 Produktentscheidungen: 3 `APPROVED` / 9 `PENDING_OWNER`; `OD-HR-05`/`OD-HR-12` APPROVED; `OD-HR-08` PENDING_OWNER; `OD-HR-WAVE-B-SCOPE-01` APPROVED mit 0 Implementierungsautorisierungen |
| Neue Tests/Ausführungen | keine — PASS |

## 3. Governance-Prüfung — Kurzfassung

Vollständige Prüfung: [MOCEF_OD_HR_08_DEPENDENCY_REVIEW.md](MOCEF_OD_HR_08_DEPENDENCY_REVIEW.md).

- **OD-HR-08 exakte Entscheidungsfrage:** Soll der HR-MOCEF-Vertrag v1 Alpha unpubliziert/Draft bleiben und erst in einer späteren, separat freigegebenen Wave über Veröffentlichung, Export-/Import-UI, Feldauswahl/Redaktion, Konfliktlösung und Dokument-/Visualisierungsadapter entschieden werden?
- **Bestehende Optionen:** (1) Draft/unpubliziert belassen, kein Export/Import in Target A, spätere Entscheidung anhand MOCEF-OD-01…OD-06; (2) Planung für einen lesenden Export in einer späteren Wave beauftragen (ohne Implementierung); (3) Vertrag/Export/Import jetzt freigeben (nicht empfohlen; Konflikt-, Redaktions- und Datenschutzregeln fehlen).
- **Bestehende Empfehlung:** Draft/unpubliziert belassen; keine Export-/Import-Funktion in Target A; spätere Freigabe nur mit Redaktions-/Feldautorisierung, Konfliktregeln und Datenschutzprüfung. **Status bleibt `PENDING_OWNER`.**
- **Abhängigkeit:** `OD-HR-MOCEF-FC-01` (empfohlene Option A) setzt eine Klärung/Anpassung von `OD-HR-08` voraus; die bestehende `OD-HR-08`-Empfehlung steht sonst einer Export-/Import-Funktion in Target A entgegen. Keine automatische Ersetzung/Änderung des Registers.
- **Vor W1 erforderliche Owner-Freigaben:** (1) ausdrückliche `OD-HR-08`-Klärung/Entscheidung; (2) Entscheidung zu `OD-HR-MOCEF-FC-01`; (3) separate W1-Autorisierung `OD-HR-MOCEF-W1-01`; (4) Bestätigung der W1-Privacy-Defaults (explizite Feldauswahl, HR-COM-Platzhalter nur explizit, keine W1-Redaktions-/UI-Behauptung). `OD-HR-05`/`OD-HR-12` bleiben bindend; `OD-HR-11` bleibt unverändert.

## 4. MOCEF-Baseline (geschützt)

| Baseline | Wert | Quelle / Status |
| --- | --- | --- |
| HR-MOCEF-Kategorien | **9** (`HR-JOB`, `HR-REQ`, `HR-NW`, `HR-INT`, `HR-PROC`, `HR-DEAD`, `HR-COM`, `HR-APP`, `HR-REP`) | `src/lib/mocef/hr/types.ts`; unverändert |
| Kategorien mit operationalem Austausch | **0** | Discovery-Befund; Export/Import/Roundtrip `NOT_IMPLEMENTED` |
| Kategorien partial (Vertrag/Read-Model/Preview) | **9** | Discovery-Befund; unverändert |
| Produkt-Export | `NOT_IMPLEMENTED` | kein Builder/Download/UI |
| Produkt-Import | `NOT_IMPLEMENTED` | keine Detection/Preview/Apply-Strecke |
| Produkt-Roundtrip | `NOT_IMPLEMENTED` | nur synthetischer Contract-Fixture-Roundtrip-Test, kein Produkt-Roundtrip |
| Funktionale Gaps | **8** — `P0: 2`, `P1: 2`, `P2: 3`, `P3: 1` | [MOCEF_FUNCTIONAL_GAP_REGISTER.md](MOCEF_FUNCTIONAL_GAP_REGISTER.md); unverändert |
| Akzeptanzfälle | **18** (`MC-01`–`MC-18`), **`notRun: 18`** | [MOCEF_ACCEPTANCE_PROPOSAL.md](MOCEF_ACCEPTANCE_PROPOSAL.md); alle `NOT_RUN` |
| Vorhandene Contract-Tests | statisch vorhanden; **nicht neu ausgeführt** | 7 Fälle `src/lib/mocef/hr/validator.test.ts`; keine vollständigen Produkt-Roundtrips |

## 5. Owner Decision Proposal — `OD-HR-MOCEF-FC-01`

Status: **`PENDING_OWNER`**; `implementationAuthorized: false`; `ownerApprovalRequired: true`. Die Vorlage ist im bestehenden [MOCEF_OWNER_DECISION_PROPOSAL.md](MOCEF_OWNER_DECISION_PROPOSAL.md) enthalten und wird hier mit dem Readiness-Stand präzisiert. **Keine Genehmigung durch diesen Auftrag.**

### Empfohlene Option A und Architekturrahmen

```yaml
decisionId: OD-HR-MOCEF-FC-01
relatedFinding: M-HR-MOCEF-FUNCTIONAL-COMPLETION-01 / HR-DATA-01 / HR-MOCEF-01 / OD-HR-08
currentStatus: PENDING_OWNER
decisionQuestion: Soll der HR-MOCEF-Datenaustausch in Target A (lokal, in-memory) in einer begrenzten, separat freizugebenden Wellenfolge funktional
  vervollständigt werden — mit Export-Builder/UI, Import-Detection/Preview und explizitem In-Memory-Apply/Roundtrip für die neun bestehenden HR-Kategorien,
  ohne neue Persistenz, Backend-, RIS- oder externe AI-Integration?
options:
- optionId: A
  label: AUTHORIZE_PHASED_IN_MEMORY_MOCEF_FUNCTIONAL_COMPLETION
  description: Wellen W1–W5 gemäß MOCEF_IMPLEMENTATION_WAVES.md nur nach Klarstellung von OD-HR-08 und Privacy-/Konfliktregeln vorbereiten und
    später einzeln autorisieren; alle neun Kategorien selektierbar; JSON+Markdown; explizite Bestätigung; abgeleitete Kategorien recomputen; keine
    Persistenz/Requests/RIS/AI.
  consequences: Ermöglicht funktionalen In-Memory-Datenaustausch und schließt die P0/P1-Lücken; keine Implementierung durch diese Option selbst;
    Wellen-/Budget-Gates bleiben.
- optionId: B
  label: APPROVE_NARROW_SINGLE_CATEGORY_PILOT_FIRST
  description: Zuerst nur eine eng begrenzte Kategorie (Owner wählt z. B. HR-JOB oder HR-PROC) export-/import-/roundtrip-fähig machen; weitere
    Kategorien später.
  consequences: Geringerer Anfangs-Scope und schnellerer Nachweis; Combined/Full bleiben zunächst offen; erfordert dennoch Export-/Import-Adapter
    und Privacy-/Apply-Entscheidungen.
- optionId: C
  label: KEEP_CONTRACT_AND_PREVIEW_ONLY
  description: HR-MOCEF bleibt beim vorhandenen Vertrag, Read-Model und der read-only Auswahlvorschau; keine Export-/Import-/Apply-Implementierung.
  consequences: Keine neuen Änderungen; funktionaler Datenaustausch bleibt `NOT_IMPLEMENTED`; P0/P1-Lücken bleiben dokumentiert.
- optionId: D
  label: REQUEST_ADDITIONAL_CONTRACT_PRIVACY_REVIEW
  description: Vor jeder Implementierungswelle zusätzliche Contract-Härtung (IDs/Querverweise) sowie Privacy-/Platzhalter-/Konflikt-/Stale-Review
    anfordern.
  consequences: Verzögert Implementierung; kann Qualität/Datenschutz erhöhen; keine Änderung/Implementierung jetzt.
recommendedOption: A
rationale: Der bestehende HR-Vertrag, Validator, Serializer, Read-Model und die lokale Auswahlvorschau sind eine tragfähige, weitgehend wiederverwendbare
  Basis. Ein funktionaler Datenaustausch ist ohne Export-Builder und Import-/Apply-Strecke derzeit nicht möglich. A priorisiert die kleinste zusammenhängende
  Completion-Strecke in klar getrennten, separat zu autorisierenden Wellen, ohne neue Austauscharchitektur, Persistenz, Backend, RIS oder externe
  AI. Voraussetzung bleiben die unveränderte Klärung von OD-HR-08 sowie die Privacy-/Apply-/Konfliktregeln; Empfehlung ist keine Genehmigung.
targetArchitecture:
  existingHrMocefV1: REUSE
  existingValidators: REUSE
  existingSerializers: REUSE
  existingReadModel: REUSE
  existingDataWorkspace: REUSE
implementation:
  wave1: REQUIRES_SEPARATE_OWNER_AUTHORIZATION
  wave2: REQUIRES_SEPARATE_OWNER_AUTHORIZATION
  wave3: REQUIRES_SEPARATE_OWNER_AUTHORIZATION
  wave4: REQUIRES_SEPARATE_OWNER_AUTHORIZATION
  wave5: REQUIRES_SEPARATE_OWNER_AUTHORIZATION
storage:
  persistence: NOT_AUTHORIZED
  careerCvReuse: AFTER_FUNCTIONAL_COMPLETION
implementationAuthorized: false
ownerApprovalRequired: true
```

### Alternativen B, C, D — unverändert aus der bestehenden Vorlage

| Option | Label | Beschreibung (unverändert) | Konsequenz (unverändert) |
| --- | --- | --- | --- |
| **B** | `APPROVE_NARROW_SINGLE_CATEGORY_PILOT_FIRST` | Zuerst nur eine eng begrenzte Kategorie (Owner wählt z. B. HR-JOB oder HR-PROC) export-/import-/roundtrip-fähig machen; weitere Kategorien später. | Geringerer Anfangs-Scope und schnellerer Nachweis; Combined/Full bleiben zunächst offen; erfordert dennoch Export-/Import-Adapter und Privacy-/Apply-Entscheidungen. |
| **C** | `KEEP_CONTRACT_AND_PREVIEW_ONLY` | HR-MOCEF bleibt beim vorhandenen Vertrag, Read-Model und der read-only Auswahlvorschau; keine Export-/Import-/Apply-Implementierung. | Keine neuen Änderungen; funktionaler Datenaustausch bleibt `NOT_IMPLEMENTED`; P0/P1-Lücken bleiben dokumentiert. |
| **D** | `REQUEST_ADDITIONAL_CONTRACT_PRIVACY_REVIEW` | Vor jeder Implementierungswelle zusätzliche Contract-Härtung (IDs/Querverweise) sowie Privacy-/Platzhalter-/Konflikt-/Stale-Review anfordern. | Verzögert Implementierung; kann Qualität/Datenschutz erhöhen; keine Änderung/Implementierung jetzt. |

## 6. W1 Readiness — Kurzfassung (nicht autorisiert)

**W1 – HR Export Builder / Selection Projection** ist eine **reine In-Memory-Bibliotheksfunktion**: explizite Auswahl von Datasets/Feldern aus dem vorhandenen `HrWorkspaceReadModel`, Projektion auf `HrMocefExchangeV1`, Filterung von Top-Level-Referenzen/Relationships auf ausgewählte Endpunkte, kanonische Reihenfolge und zwingende Validierung durch `validateHrMocefExchange`. Kein UI-Download, kein Import, kein Apply, keine Persistenz, kein Backend, kein RIS, keine externe AI, keine Career-/CV-Speicherung.

- Spezifikation: [MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md](MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md)
- Akzeptanz: [MOCEF_W1_ACCEPTANCE_PROPOSAL.md](MOCEF_W1_ACCEPTANCE_PROPOSAL.md) — W1-AC-01 bis W1-AC-12 alle `PROPOSED_NOT_EXECUTED`.
- Separate Autorisierung: [MOCEF_W1_OWNER_AUTHORIZATION_PROPOSAL.md](MOCEF_W1_OWNER_AUTHORIZATION_PROPOSAL.md) — `OD-HR-MOCEF-W1-01`, `PENDING_OWNER`, `implementationAuthorized: false`.
- **W1_IMPLEMENTATION: NOT_AUTHORIZED**; W2–W5: `NOT_AUTHORIZED`; W6: `FUTURE_DISCOVERY_ONLY`.

## 7. Deliverables und Bezug

Neue Readiness-Dokumente:
- [MOCEF_OWNER_DECISION_READINESS.md](MOCEF_OWNER_DECISION_READINESS.md)
- [MOCEF_OD_HR_08_DEPENDENCY_REVIEW.md](MOCEF_OD_HR_08_DEPENDENCY_REVIEW.md)
- [MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md](MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md)
- [MOCEF_W1_ACCEPTANCE_PROPOSAL.md](MOCEF_W1_ACCEPTANCE_PROPOSAL.md)
- [MOCEF_W1_OWNER_AUTHORIZATION_PROPOSAL.md](MOCEF_W1_OWNER_AUTHORIZATION_PROPOSAL.md)

Wiederverwendete bestehende MOCEF-Dokumente:
- [MOCEF_DISCOVERY_EXECUTIVE_REPORT.md](MOCEF_DISCOVERY_EXECUTIVE_REPORT.md)
- [MOCEF_OWNER_DECISION_PROPOSAL.md](MOCEF_OWNER_DECISION_PROPOSAL.md)
- [MOCEF_IMPLEMENTATION_WAVES.md](MOCEF_IMPLEMENTATION_WAVES.md)
- [MOCEF_FUNCTIONAL_GAP_REGISTER.md](MOCEF_FUNCTIONAL_GAP_REGISTER.md)
- [MOCEF_ACCEPTANCE_PROPOSAL.md](MOCEF_ACCEPTANCE_PROPOSAL.md)
- [MOCEF_CATEGORY_CAPABILITY_MATRIX.md](MOCEF_CATEGORY_CAPABILITY_MATRIX.md)

## 8. Geschützte Governance-Baseline

- Wave A: `OWNER_ACCEPTED` (18/18) — unverändert.
- Wave B: Planung `APPROVED`; Implementierung `NOT_AUTHORIZED`; formale Abnahme `NOT_STARTED` (12 / 0 PASS / 0 FAIL / 12 NOT_STARTED); bestehendes F05-/Accessibility-Review unverändert.
- R05: `WAITING_FOR_OWNER`; 0/42; Reviewer `UNASSIGNED`.
- Produktentscheidungen: 3 `APPROVED` / 9 `PENDING_OWNER`; `OD-HR-08` bleibt `PENDING_OWNER`; `OD-HR-06`/`OD-HR-07`/`OD-HR-11` unverändert.
- `OD-HR-05`: `IN_MEMORY_ONLY_FOR_TARGET_A`; `OD-HR-12`: `EXISTING_DETERMINISTIC_ANALYSIS_ONLY`, keine externe AI.
- `CAREER_CV_STORAGE_REUSE`: `FUTURE_DISCOVERY_ONLY` — nach funktionaler MOCEF-Completion, nicht Teil von W1/W2–W5.
- Keine Entscheidung wurde in `HR_OWNER_DECISIONS.json` geändert; neue Vorlagen sind separate Dokumente (`OD-HR-MOCEF-FC-01`, `OD-HR-MOCEF-W1-01`) mit Status `PENDING_OWNER`.

## 9. Nächster Schritt

**`OWNER_DECISION_ON_OD_HR_08_AND_MOCEF_PHASED_COMPLETION`** — Owner entscheidet über `OD-HR-08`, `OD-HR-MOCEF-FC-01` und danach separat über `OD-HR-MOCEF-W1-01`. Keine automatische Implementierung; kein Push/Merge/Release/Deployment.
