# MOCEF Owner Decision Proposal

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-08` is **`APPROVED`** (`APPROVED_SCOPE_REFINEMENT`; contract remains `DRAFT_UNPUBLISHED`); `OD-HR-MOCEF-FC-01` Option A is **`APPROVED`** as the phased in-memory development strategy; `OD-HR-MOCEF-W1-01` remains **`PENDING_OWNER`** and W1 implementation is **`NOT_AUTHORIZED`**; W2–W5 implementation is **`NOT_AUTHORIZED`**; W6 is `FUTURE_DISCOVERY_ONLY`. Historical discovery/proposal content below remains preserved as a snapshot. Current record: [MOCEF_SCOPE_APPROVAL_RECONCILIATION.md](MOCEF_SCOPE_APPROVAL_RECONCILIATION.md).

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `FUNCTIONAL_DISCOVERY_AND_COMPLETION_PLANNING` |
| Execution Mode | `DISCOVERY_ONLY` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `2b6a5d76d405ec791820fed174ffe622a5c48b6f` · Tree `e1c6506e2ac6562aa2378827763d5257f9a104ff` (erwartet, sauber) |
| Remote Docs | `c7a44cdcd532e65c47dfade66eeb41479341244e` (unverändert, kein Push) |
| Analysierte Produktquelle | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` · `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` — ausschließlich lesend |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` · `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` — unverändert |
| Produktziel | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| Governance | `WAVE_A: OWNER_ACCEPTED` · `WAVE_B planning: APPROVED` · `WAVE_B implementation: NOT_AUTHORIZED` · `WAVE_B acceptance: NOT_STARTED` · `MOCEF_IMPLEMENTATION: authorized=false` · `HR_PERSISTENCE: authorized=false` · `R05: WAITING_FOR_OWNER` |
| Grenzen | Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine neuen Produkt-/Browser-/Testausführungen; keine externe AI; kein Push/PR/Merge/Release/Deployment. |
## 1. Governance-Rahmen

Diese Vorlage bereitet eine **neue, separate Owner-Entscheidung** vor. Sie überschreibt keine bestehende Entscheidung, insbesondere nicht `OD-HR-08`, und autorisiert keine Implementierung. Bestehende Entscheidungen bleiben unverändert:

| Entscheidung | Status | Bezug |
| --- | --- | --- |
| `OD-HR-01` | `APPROVED` | Zielbild A (Local HR Assistant) |
| `OD-HR-05` | `APPROVED` | Target A `IN_MEMORY_ONLY`; keine HR-Persistenz |
| `OD-HR-08` | `PENDING_OWNER` | MOCEF-/Export-/Import-/Dokument-/Visualisierungs-Scope — **unverändert; Voraussetzung** |
| `OD-HR-12` | `APPROVED` | deterministisch lokal, keine externen AI-Dienste |
| `OD-HR-11` | `PENDING_OWNER` | Integration, main-Merge, Production-Deployment — unverändert |
| `OD-HR-06`, `OD-HR-07` | `PENDING_OWNER` | bestehende F05-/Back-to-Top-Fragen — unverändert |
| `OD-HR-WAVE-B-SCOPE-01` | `APPROVED` | Wave-B-Planung; 0 Implementierungsautorisierungen; unverändert |

Die neue Vorlage ist ausdrücklich **kein Ersatz** für `OD-HR-08`. Ein späterer Implementierungsbeginn setzt eine ausdrückliche Owner-Entscheidung zu Scope/Reihenfolge voraus (z. B. Aktualisierung von `OD-HR-08` oder separater Beschluss auf diese Vorlage).

## 2. Formale Entscheidungsvorlage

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
evidence:
- MOCEF_COMPONENT_INVENTORY.md
- MOCEF_CATEGORY_CAPABILITY_MATRIX.md
- MOCEF_IMPORT_EXPORT_GAP_ANALYSIS.md
- MOCEF_SINGLE_COMBINED_ROUNDTRIP_MATRIX.md
- MOCEF_FUNCTIONAL_GAP_REGISTER.md
- src/lib/mocef/hr/types.ts / validator.ts / serializer.ts; src/lib/hrWorkspaceData.ts; src/components/HrDataWorkspace.tsx
- 'vorhandene Tests: validator.test.ts (7), hrWorkspaceData.test.ts (3), HrWorkspaceNavigation.test.tsx; historischer 16-Datei-Bericht 144 PASS
  — nicht neu ausgeführt'
scopeBoundaries:
- Nur Target A, lokaler In-Memory-Datenaustausch; keine HR-Persistenz, kein Backend/API, kein HR-Repository, kein RIS, kein AWS/Terraform, keine
  externe AI.
- Keine Änderung der Career-/Application-MOCEF-Verträge oder von CV-Storage; keine neue Austauscharchitektur; bestehende HR-Verträge als Basis.
- Keine automatische Implementierung/Abnahme/Freigabe; jede Welle separat durch Owner-Beschluss; `OD-HR-08` bleibt bis zur ausdrücklichen Entscheidung
  `PENDING_OWNER`.
- Keine Dokument-/Visualisierungs-/AI-Adapter in der ersten Funktionsvervollständigung; diese bleiben P3/Future.
- Keine Änderung von Wave-B-, R05-, Wave-A- oder ursprünglichen Produktentscheidungen; kein Push/Merge/Release/Deployment ohne separate Freigabe.
affectedFiles:
- 'Potenzielle spätere Implementierung: src/lib/mocef/hr (Builder/Import-/Apply-Adapter), src/lib/hrWorkspaceData.ts, src/components/HrDataWorkspace.tsx,
  src/components/HrWorkspaceShell.tsx, src/lib/import/exchangeImportDetection.ts, src/components/ExchangeImportDialog.tsx, i18n, HR-Module; in
  diesem Auftrag keine Änderung.'
- 'Dokumentation jetzt: docs/hr/product-roadmap/mocef-functional-completion/*'
testRequirements:
- 'Erst nach separater Freigabe: Builder-/Selection-/Export-/Import-/Apply-/Roundtrip-/Privacy-/Isolation-/Fehler-/DE-EN-Tests gemäß MOCEF_ACCEPTANCE_PROPOSAL.md
  (MC-01 bis MC-18); synthetische Daten; keine HR-Persistenz/Requests/externe AI.'
- 'Vor Apply: OD-03-Konflikt-/Stale-Semantik und Privacy-Defaults (`HR-COM`-Platzhalter) klären; Validator-Lücken bewerten/härten (Gap 05).'
- Keine Tests in diesem Discovery-Auftrag ausgeführt.
dependencies:
- OD-HR-08 bleibt PENDING_OWNER (Originalentscheidung; nicht ersetzt)
- OD-HR-05 APPROVED (In-Memory-Grenze)
- OD-HR-12 APPROVED (deterministisch lokal, keine externe AI)
- OD-HR-11 PENDING_OWNER (Integration/main/Deployment; unverändert)
- Vertragsdoku OD-01..OD-06 offene Detailfragen; CAREER_CV_STORAGE_REUSE nur FUTURE_DISCOVERY_ONLY nach MOCEF-Completion
risks:
- Datenschutzrisiko bei HR-COM-Platzhaltern/Freitext ohne Default-Redaktion/Opt-in
- Datenverlust/Konflikte/Stale-Apply ohne explizite Apply-/Roundtrip-Semantik
- Scope Creep zu Persistenz/Backend/RIS/externer AI oder Dokumentgeneratoren
- Validator-Semantiklücken bei Querverweisen/IDs
- Vermischung mit Career-/Application-MOCEF oder Übertragung von Application-Repository-Verhalten
- Unbelegte WCAG-/Abnahme-/Sicherheitsbehauptungen
implementationAuthorized: false
ownerApprovalRequired: true
```

## 3. Unterentscheidungen / Empfehlungen im Rahmen einer Option A

Falls der Owner Option A oder B wählt, sollten folgende Detailpunkte ausdrücklich bestätigt oder geändert werden; sie sind hier nur als Empfehlung vorbereitet:

| Thema | Empfohlene Planungsposition | Offener Bezug |
| --- | --- | --- |
| Kategorien-/Feldauswahl | Alle neun bestehenden Kategorien selektierbar, keine Vorauswahl von Datasets; Felder explizit opt-in; abgeleitete Kategorien klar als read-only/recompute kennzeichnen | `OD-HR-08`, Vertragsdoku OD-02 |
| Exportformate | JSON und MOCEF-Markdown über vorhandene Serializer; kein PDF/DOCX/Diagramm/AI in der ersten Completion | Vertragsdoku OD-04/05/06; `OD-HR-12` |
| Import-Apply | Explizite Vorschau + Bestätigung; Quell-Drafts gezielt setzen; abgeleitete Kategorien nicht autoritativ übernehmen, sondern recomputen; Original erhalten, wo vorgesehen | Vertragsdoku OD-03; Gap 03 |
| Konflikt/Stale/IDs | Fail-closed bei ungültigen Referenzen/Versionen/Konflikten; deterministische Quellbindung/ContentHash/SourceRevision vor Apply; keine automatische Reparatur | Gap 03/05 |
| Platzhalter/Privacy | `HR-COM`-Platzhalterwerte standardmäßig ausgeschlossen/redigiert oder ausdrückliches Opt-in; Warnung/Umfang vor Export; keine Sendung | Vertragsdoku Abschnitt 7; Gap 06 |
| Persistenz/Storage | Keine HR-Persistenz in Target A; Career-CV-Storage-Wiederverwendung erst nach MOCEF-Completion als eigene `FUTURE_DISCOVERY_ONLY`-Discovery; keine Änderung an CV-Routinen | `OD-HR-05`; Mission G; `CAREER_CV_STORAGE_REUSE` |
| Optionale Adapter | Dokument-/Visualisierungs-/AI-Adapter nicht Teil der ersten Wellen; AI in Target A ausgeschlossen | `HR-DOC-01`/`HR-VIZ-01`/`HR-AI-01`; `OD-HR-12` |

## 4. Empfohlener nächster Schritt

`OWNER_REVIEW_OF_MOCEF_FUNCTIONAL_COMPLETION_PLAN`: Owner prüft diesen Vorschlag, entscheidet über `OD-HR-MOCEF-FC-01` und den Umgang mit dem weiterhin offenen `OD-HR-08`. **Keine Implementierung, keine Testausführung, keine Abnahme, kein Push/Merge/Release/Deployment** ohne anschließenden separaten Beschluss und Wellenfreigabe.
