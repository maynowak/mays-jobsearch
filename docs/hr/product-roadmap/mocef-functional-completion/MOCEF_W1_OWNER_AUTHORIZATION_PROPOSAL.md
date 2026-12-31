# MOCEF W1 Owner Authorization Proposal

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

## 1. Status und Governance

Diese Vorlage bereitet die **separate** W1-Autorisierung vor. **Kein Owner hat W1 durch diesen Auftrag genehmigt.** `OWNER_APPROVAL_GRANTED_BY_THIS_PROMPT: false`; `W1_IMPLEMENTATION: NOT_AUTHORIZED`; `W2–W5: NOT_AUTHORIZED`; `W6: FUTURE_DISCOVERY_ONLY`.

Bestehende Entscheidungen und Vorlagen bleiben unverändert:
- `OD-HR-08`: `PENDING_OWNER` — bestehende Empfehlung begrenzt Target A derzeit auf Draft/Preview; vollständige Prüfung in [MOCEF_OD_HR_08_DEPENDENCY_REVIEW.md](MOCEF_OD_HR_08_DEPENDENCY_REVIEW.md).
- `OD-HR-MOCEF-FC-01`: `PENDING_OWNER` — Empfehlung A; Alternativen B/C/D unverändert ([MOCEF_OWNER_DECISION_PROPOSAL.md](MOCEF_OWNER_DECISION_PROPOSAL.md), [MOCEF_OWNER_DECISION_READINESS.md](MOCEF_OWNER_DECISION_READINESS.md)).
- `OD-HR-05`: `APPROVED` (`IN_MEMORY_ONLY_FOR_TARGET_A`); `OD-HR-12`: `APPROVED` (`EXISTING_DETERMINISTIC_ANALYSIS_ONLY`, keine externe AI); `OD-HR-11`: `PENDING_OWNER` (Integration/main/Deployment unverändert); `OD-HR-06`/`OD-HR-07`: `PENDING_OWNER`.
- `HR_OWNER_DECISIONS.json` wird nicht geändert; neue Vorlage ist ein separates Dokument.

## 2. Formale W1-Autorisierungsvorlage

```yaml
decisionId: OD-HR-MOCEF-W1-01
parentDecision: OD-HR-MOCEF-FC-01
relatedFinding: M-HR-MOCEF-FUNCTIONAL-COMPLETION-01 / MOCEF-W1-EXPORT-BUILDER-01 / OD-HR-08
currentStatus: PENDING_OWNER
decisionQuestion: Soll die reine W1-Implementierung (HR-Export-Builder/Selection-Projektion, ohne UI, Download, Import, Apply, Persistenz, Backend,
  RIS oder externe AI) nach ausdrücklicher Klärung von OD-HR-08 und OD-HR-MOCEF-FC-01 separat autorisiert werden?
options:
- optionId: A
  label: AUTHORIZE_W1_EXPORT_BUILDER_AFTER_PREREQUISITES
  description: W1 gemäß MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md nach ausdrücklicher Owner-Klärung von OD-HR-08 und FC-01 sowie Bestätigung der
    Privacy-Defaults autorisieren; nur reine Bibliothek/Tests, kein UI/Download/Import/Apply/Storage/Backend/RIS/AI.
  consequences: Ermöglicht den ersten kleinen, umkehrbaren Schritt zur Schließung von MOCEF-GAP-01/04/07; W2–W5 bleiben separat unautorisiert;
    Tests erst nach Freigabe.
- optionId: B
  label: REQUEST_W1_SPEC_CHANGES_BEFORE_AUTHORIZATION
  description: W1-Spezifikation vor Autorisierung ändern (z. B. Datenvertrag, Referenzregeln, Privacy-Defaults, Dateisten); keine Implementierung
    bis zur überarbeiteten Vorlage.
  consequences: Keine Implementierung jetzt; W1 bleibt blockiert; Änderungen müssen erneut geprüft/validiert werden.
- optionId: C
  label: DEFER_W1_AND_KEEP_BUILDER_NOT_IMPLEMENTED
  description: W1 nicht autorisieren; aktueller Vertrag/Read-Model/Preview-Stand bleibt unverändert; funktionaler Export bleibt NOT_IMPLEMENTED.
  consequences: Keine Produktänderung; P0-Gap Export-Builder bleibt offen; spätere erneute Vorlage möglich.
recommendedOption: A
rationale: W1 ist bewusst auf eine reine, in-memory Bibliotheksfunktion mit expliziter Auswahl und bestehender Validierung begrenzt. Sie ist die
  kleinste Voraussetzung für einen funktionalen HR-MOCEF-Export und lässt sich ohne UI, Persistenz oder Backend testen. Eine Empfehlung ist keine
  Genehmigung; Voraussetzungen OD-HR-08, FC-01 und Privacy-Defaults müssen zuerst ausdrücklich durch den Owner geklärt werden.
prerequisites:
- OD-HR-08 ist ausdrücklich durch den Owner geklärt/aktualisiert (aktuell PENDING_OWNER; bestehende Empfehlung begrenzt Target A auf Draft/Preview).
- OD-HR-MOCEF-FC-01 ist durch den Owner entschieden (A empfohlen; B/C/D unverändert; aktuell PENDING_OWNER).
- 'Privacy-Defaults für W1 bestätigt: keine implizite Dataset-/Feldauswahl; HR-COM placeholderValues nur explizit; keine Redaktions-/UI-Behauptung
  in W1.'
- Diese separate W1-Autorisierung OD-HR-MOCEF-W1-01 ist ausdrücklich erteilt; kein automatischer Übergang aus FC-01.
- Bestehende OD-HR-05 (In-Memory) und OD-HR-12 (keine externe AI) bleiben bindend; OD-HR-11 (Integration/main/Deployment) bleibt unverändert PENDING_OWNER.
scopeBoundaries:
- 'Erlaubt (nur nach Freigabe): neue reine Library-Dateien exportSelection.ts/exportBuilder.ts + Testdatei; Wiederverwendung vorhandener Typen/Validator/Serializer;
  synthetische Unit-Tests.'
- 'Verboten: UI/Download, Import, Import-Apply, Persistenz, Career-/CV-Storage, neue Backend-/API-/RIS-/AWS-/Terraform-/AI-Änderungen, Deployment.'
- Keine Änderung von HR_MOCEF_FORMAT/SCHEMA_VERSION, bestehenden Vertrags-/Validator-/Serializer-Dateien oder Existing-UI-Verhalten ohne separate
  Spezifikationsänderung/Freigabe.
- Kein Push/PR/Merge/Release/Deployment; technische Tests/Abnahme separat; formale MC-01–MC-18 bleiben NOT_RUN.
filesExpected:
- 'NEW: src/lib/mocef/hr/exportSelection.ts — selection types/helpers/validation (pure, no React/storage)'
- 'NEW: src/lib/mocef/hr/exportBuilder.ts — pure read-model/selection projection + document builder'
- 'NEW: src/lib/mocef/hr/exportBuilder.test.ts — proposed unit tests (synthetic fixtures only)'
- 'UNCHANGED-REUSE: src/lib/mocef/hr/types.ts, validator.ts, serializer.ts, fixtures.ts'
- 'UNCHANGED-REUSE: src/lib/hrWorkspaceData.ts (input shape only; no behavior change expected)'
- 'UNCHANGED-REUSE: src/components/HrDataWorkspace.tsx (no UI/state change in W1)'
- 'FORBIDDEN: UI/download/import/apply/persistence/backend/RIS/AWS/Terraform/external-AI/CV-storage files'
testRequirements:
- 'Erst nach Freigabe: W1-UT-01 bis W1-UT-12 gemäß MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md / MOCEF_W1_ACCEPTANCE_PROPOSAL.md mit synthetischen
  Daten; keine HR-Persistenz/Netzwerk/AI/Console-Daten.'
- Alle W1-AC-01 bis W1-AC-12 nach Ausführung mit Evidenz dokumentieren; zunächst PROPOSED_NOT_EXECUTED.
- MC-01 bis MC-18 bleiben NOT_RUN; W1 liefert keinen Produkt-Export/Download und keine UI-Abnahme.
dependencies:
- OD-HR-08
- OD-HR-MOCEF-FC-01
- OD-HR-05
- OD-HR-12
- Privacy-Default-Bestätigung
- OD-HR-11 unverändert
risks:
- Ungeklärter OD-HR-08-Widerspruch
- Privacy-Erwartung an Redaktion/UI
- Scope Creep zu W2/W3
- Referenzfilterung/Gap-05-Semantik
- Unbelegte Abnahmeaussage durch Unit-Tests
implementationAuthorized: false
ownerApprovalRequired: true
```

## 3. Voraussetzungen vor einer W1-Freigabe

| Prüfpunkt | Status | Erforderlich? | Nachweis |
| --- | --- | --- | --- |
| `OD-HR-08` Scope-Klärung/-Entscheidung | `PENDING_OWNER` | **Ja** | Ausdrückliche Owner-Antwort/Registeraktualisierung; bestehende Empfehlung erlaubt derzeit keinen Target-A-Export/Import |
| `OD-HR-MOCEF-FC-01` Entscheidung | `PENDING_OWNER` | **Ja** | Owner wählt A/B/C/D; Empfehlung A; keine automatische Ableitung |
| `OD-HR-MOCEF-W1-01` separate W1-Autorisierung | `PENDING_OWNER` (diese Vorlage) | **Ja** | Owner-Freigabe mit Scope-Bestätigung |
| W1-Privacy-Defaults | offen | **Ja** | Keine implizite Auswahl; HR-COM-Platzhalter nur explizit; keine Redaktions-/UI-Behauptung in W1 |
| `OD-HR-05` In-Memory | `APPROVED` | bindend | Keine Persistenz/Storage in W1 |
| `OD-HR-12` keine externe AI | `APPROVED` | bindend | Keine AI/Provider-Aufrufe in W1 |
| `OD-HR-11` Integration/main/Deployment | `PENDING_OWNER` | Nein für W1 | W1 bleibt lokal/docs/Code ohne Deployment; Gate unverändert |
| Wave B / R05 / formale Abnahme | unverändert | Nein für W1 | Werden nicht berührt; MC-01–18 bleiben `NOT_RUN` |

## 4. Scope-Bestätigung für W1

**Erlaubt nach ausdrücklicher Freigabe:** ausschließlich reine Library-Dateien `src/lib/mocef/hr/exportSelection.ts` und `exportBuilder.ts` sowie Testdatei `exportBuilder.test.ts`; Wiederverwendung vorhandener HR-Typen/Validator/Serializer/Read-Model; synthetische Unit-Tests gemäß W1-UT-01..12; ggf. Dokumentationsaktualisierung des technischen W1-Nachweises (separat).

**Ausdrücklich nicht autorisiert:** UI-Download, Import, Import-Apply, Persistenz, Career-/CV-Speicherung, neue Backend-APIs, RIS-Erweiterungen, AWS/Terraform, externe KI, Deployment, Push/PR/Merge/Release, Schema-/Registry-Publikation, Dokument-/Visualisierungs-/AI-Adapter, Änderung bestehender Vertrags-/Validator-/Serializer-/UI-Dateien.

## 5. Was eine W1-Freigabe bedeuten würde — und was nicht

- **Würde bedeuten:** Implementierung und spätere Ausführung der in [MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md](MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md) beschriebenen reinen Builder-/Selection-Funktion und der vorgeschlagenen W1-UT-Tests nach den dann geltenden Governance-Regeln; anschließende Dokumentation tatsächlicher W1-Evidenz.
- **Würde nicht bedeuten:** Produkt-Export/Download (W2), Import/Preview (W3), Apply/Roundtrip (W4), Vollabnahme (W5), Career-CV-Storage-Reuse (W6), Produkt-/MC-Abnahme, Wave-B-/R05-Änderung, Merge/Deployment.
- **Aktueller Status:** nichts davon ist freigegeben; `implementationAuthorized: false`, `W1_IMPLEMENTATION: NOT_AUTHORIZED`.

## 6. Bezug zu den W1-Akzeptanzkriterien

- Alle W1-Kriterien `W1-AC-01`–`W1-AC-12` sind in [MOCEF_W1_ACCEPTANCE_PROPOSAL.md](MOCEF_W1_ACCEPTANCE_PROPOSAL.md) als `PROPOSED_NOT_EXECUTED` dokumentiert.
- Die übergreifenden MC-01–MC-18 bleiben `NOT_RUN`; W1 ist nur ein möglicher erster Baustein und kein Produktabnahmelauf.
- Erst nach gesonderter Autorisierung dürfen W1-Tests geschrieben/ausgeführt und Evidenzen dokumentiert werden.

## 7. Empfohlener nächster Schritt

**`OWNER_DECISION_ON_OD_HR_08_AND_MOCEF_PHASED_COMPLETION`** — zuerst `OD-HR-08` klären und `OD-HR-MOCEF-FC-01` entscheiden; danach separat `OD-HR-MOCEF-W1-01` prüfen. Keine automatische Implementierung, keine Tests, kein Push/Merge/Release/Deployment.
