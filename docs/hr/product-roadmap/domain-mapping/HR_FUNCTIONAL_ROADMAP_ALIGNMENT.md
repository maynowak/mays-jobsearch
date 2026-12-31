# HR-Functional Roadmap Alignment

| Feld | Wert |
| --- | --- |
| Task ID | `HR-FUNCTIONAL-DOMAIN-MAPPING-01` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `docs/m-hr-product-roadmap-01` @ `50eea6ba745d68e52cc36d117f0230c040a3eeb5` |
| Produktziel | `A_LOCAL_HR_ASSISTANT` — unverändert; `PRODUCT_TARGET_CHANGE: FORBIDDEN` |
| Daten-/AI-Modell | `IN_MEMORY_ONLY` / `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` (OD-HR-05/12 APPROVED) |
| Maschinenlesbar | [`HR_FUNCTIONAL_DOMAIN_MAPPING.json`](HR_FUNCTIONAL_DOMAIN_MAPPING.json) |

## 1. Verifizierter Roadmap-/Governance-Stand im Repository

| Bereich | Repo-Baseline-Stand bei `50eea6ba…` | Behandlung in dieser Discovery |
| --- | --- | --- |
| **Wave A** | `PRODUCT_DEFINITION_COMPLETE / PENDING_VALIDATION`; Acceptance Report/Matrix erstellt (18/18 PASS); **`OWNER_ACCEPTANCE: PENDING_OWNER`**; kein formaler lokaler Abnahme-Commit über `50eea6ba…` hinaus | **Unverändert**; diese Discovery verändert weder Wave-A-Acceptance noch deren Dokumente (`WAVE_A_ACCEPTANCE_UNCHANGED: REQUIRED`) |
| **Wave B** | `PLANNED_NOT_AUTHORIZED` | Unverändert nicht autorisiert; F05/Back-to-Top/Demo-Reset/manueller Screenreader bleiben offene Residuals/OD-HR-06/07 |
| **Wave C** | `PLANNED_NOT_AUTHORIZED` | Unverändert nicht autorisiert; R05 bleibt `WAITING_FOR_OWNER`; kein Merge/Release/Deployment |
| **Wave D** | `PLANNED_NOT_AUTHORIZED` | Optionales Team Workspace bleibt Planungsvariante; OD-HR-02 `PENDING_OWNER`; keine Persistenz/Rollen in Target A |
| **Wave E** | `PLANNED_NOT_AUTHORIZED` | Optionale Integrationen/MOCEF-Export bleiben unautorisiert; OD-HR-08 `PENDING_OWNER` |
| **Wave F** | `PLANNED_NOT_AUTHORIZED` | Optionale ATS-Expansion bleibt unautorisiert; OD-HR-03 `PENDING_OWNER` |

> **Wave-A-Klarstellung:** Die neue Owner-Direktive zu `HR-FUNCTIONAL-DOMAIN-MAPPING-01` nennt `OD-HR-WAVE-A-ACCEPTANCE-01` unter den Owner-approved decisions und sieht `WAVE_A_STATUS: OWNER_ACCEPTED_IF_VERIFIED` vor. Im Repository-Baseline `50eea6ba…` ist jedoch **keine formale lokale Wave-A-Abnahme** dokumentiert: sämtliche vorhandenen Artefakte führen weiterhin `OWNER_ACCEPTANCE: PENDING_OWNER`. Gemäß `WAVE_A_ACCEPTANCE_UNCHANGED: REQUIRED` wird dieser Status hier **nicht verändert**; verifizierter Repo-Status bleibt `PENDING_OWNER`. Eine spätere formale lokale Dokumentation würde einen separaten signierten Nachfolge-Commit erfordern.

## 2. Zuordnungsprinzip: bestehende Grenzen statt neuer Roadmap-Arbeit

- **Wave A** bleibt die Produktdefinition/Bestandsgrenze: Alle 50 Mapping-Zeilen bestehender Features tragen `ROADMAP_RELATION: REFERENCE_ONLY`; sie fügen keine neue Entwicklungsarbeit hinzu.
- **Wave B** bleibt Verständlichkeit/UX/Accessibility: Empfehlungen mit Bezug zu Terminologie, Klarstellungen oder offenen UX-/A11y-Residuals sind **keine** Wave-B-Beauftragung; Wave B bleibt `PLANNED_NOT_AUTHORIZED`.
- **Wave C** bleibt Release Readiness: Keine Empfehlung ändert R05, Main, Release, Version oder Deployment.
- **Wave D/E/F** bleiben optionale Planungs-/Discovery-Räume: Neue Domänen werden **nicht automatisch** aufgenommen; Kandidaten tragen ausschließlich `ROADMAP_RELATION: DISCOVERY_CANDIDATE` und sind ausdrücklich nicht autorisiert.

## 3. Domänen-zu-Roadmap-Abgleich

| HR-Domäne | Bestehende Target-A-Beziehung | Roadmap-Beziehung | Möglicher Discovery-Kandidat (nicht autorisiert) |
| --- | --- | --- | --- |
| `HRD-01` Recruitment and Selection | Vorbereitungsfunktionen vorhanden (direkt/indirekt), keine Bewerberverwaltung/Auswahl | `REFERENCE_ONLY` | Operative ATS-/Recruiting-Erweiterung nur Wave F/OD-HR-03 (nicht autorisiert) |
| `HRD-02` Performance Management | Nur indirekte Prozess-/Organisations-/Arbeitsrahmendiagnose | `REFERENCE_ONLY` | Kein Performance-Management-Kandidat in Target A; explizit außerhalb |
| `HRD-03` Career Counseling | Keine HR-Funktion; Career Workspace getrennt | `REFERENCE_ONLY` | Keine Übertragung; explizit außerhalb |
| `HRD-04` Employee Relations | Indirekte Kommunikations-/Prozess-/Approval-/Suchhilfen; kein Fallmanagement/Versand | `REFERENCE_ONLY` | Optionales Team Workspace/Audit nur Wave D/OD-HR-02 (nicht autorisiert) |
| `HRD-05` Employment Law Compliance | Indirekte Safety-/Requirements-Hinweise; keine Rechtsprüfung | `REFERENCE_ONLY` | Keine Rechtsberatung/Compliance-Engine in Target A; explizit außerhalb |
| `HRD-06` Compensation and Benefits | Indirekte Benefits-/Arbeitsbedingungen-Dokumentation; keine Compensation-Administration | `REFERENCE_ONLY` | Keine Compensation-/Payroll-Erweiterung in Target A; explizit außerhalb |
| `HRD-07` Administration, Payroll and HR Systems | Indirekte lokale Analyse-/Daten-/MOCEF-Draft-Hilfen; keine HRIS-/Payroll-Administration | `REFERENCE_ONLY`; optionale Kandidaten `DISCOVERY_CANDIDATE` | Optionale Team-/Doku-/Export-/Integrationskandidaten nur Wave D/E/F nach separater Freigabe |

## 4. Governance-Grenzen (unverändert)

- **Produktziel A:** `A_LOCAL_HR_ASSISTANT`; `PRODUCT_TARGET_CHANGE: FORBIDDEN`.
- **Owner-Entscheidungen:** OD-HR-01/05/12 `APPROVED`; OD-HR-02/03/04/06/07/08/09/10/11 `PENDING_OWNER`; keine Entscheidung geändert/getroffen.
- **Persistence/Backend/AI:** `IN_MEMORY_ONLY`; `NEW_BACKEND: FORBIDDEN`; `NEW_PERSISTENCE: FORBIDDEN`; `EXTERNAL_AI_CALLS: FORBIDDEN`.
- **RIS/AWS/Terraform:** unverändert verboten; keine Operation.
- **Produkt-/Browser-Tests/Build:** verboten/nicht erforderlich; in dieser Mission nicht ausgeführt.
- **R05:** `WAITING_FOR_OWNER`, 0/42, Reviewer `UNASSIGNED`, Ziel `368672c941757c622619c4a97632d0237239af7d`; `R05_TARGET_CHANGE: FORBIDDEN`.
- **Main/Release:** Main `5ad627ea…` (2.17.5) unverändert; Integration `9a72dab7…` unverändert; kein Push/PR/Merge/Release/Tag/Deployment.

## 5. Nächster Schritt

Diese Domain-Mapping-Discovery liefert **Referenz- und Entscheidungsgrundlagen**, keine neue Roadmap-Freigabe. Der nächste Schritt ist `OWNER_REVIEW_OF_HR_FUNCTIONAL_DOMAIN_MAPPING`; jede potenzielle Erweiterung (einschließlich Wave-B-Qualitätsprüfung oder Wave-D/E/F-Discovery) benötigt eine separate Owner-Entscheidung und ein eigenes Verfahren.
