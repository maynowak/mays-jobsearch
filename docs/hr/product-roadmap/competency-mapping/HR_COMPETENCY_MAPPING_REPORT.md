# HR Competency Mapping Report

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` / Workpackage `HR-COMPETENCY-MAPPING-01` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `docs/m-hr-product-roadmap-01` @ `c7a44cdcd532e65c47dfade66eeb41479341244e` |
| Quelle | Alana Fallis, „30 wichtige HR-Fähigkeiten für 2026 und darüber hinaus“, 2026-05-07 (PDF: 19 S., SHA-256 `34f6ad974202c93f588a69815d2ac42edaa677e0f2641046ecfb4a165998e130`) |
| Quellenstatus | `SOURCE_STATUS: AVAILABLE_LOCAL_PDF` / `VERIFIED_LOCAL_PDF` |
| Mapping-Status | `COMPETENCY_MAPPING_STATUS: COMPLETE_VERIFIED` |
| Produktziel | `A_LOCAL_HR_ASSISTANT`; `IN_MEMORY_ONLY`; `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` |

## Ergebnis

- **30 Kompetenzen** (24 allgemein, 6 KI-bezogen) aus lokalem Quell-PDF erfasst; Originalbegriffe dokumentiert; 7 normalisierte Labels als Abweichung markiert.
- **Domain-Mapping:** 115 Zeilen; {'PRIMARY_RELEVANCE': 48, 'SECONDARY_RELEVANCE': 47, 'CONTEXTUAL_RELEVANCE': 20}; alle 30 Kompetenzen mindestens einer der 7 Domänen zugeordnet; bestehendes Domänen-Mapping (50 Zeilen) unverändert.
- **Feature-Mapping:** 69 Feature-Zuordnungszeilen + 30 Kompetenz-Summaries; Verteilungen: {'competenciesTotal': 30, 'mappingRows': 69, 'DIRECT_WORKFLOW_SUPPORT': 2, 'INDIRECT_WORKFLOW_SUPPORT': 42, 'CONCEPTUAL_OVERLAP': 17, 'NO_CURRENT_SUPPORT': 8, 'NOT_VERIFIED': 0, 'competencyOverall_DIRECT_WORKFLOW_SUPPORT': 2, 'competencyOverall_INDIRECT_WORKFLOW_SUPPORT': 14, 'competencyOverall_CONCEPTUAL_OVERLAP': 9, 'competencyOverall_NO_CURRENT_SUPPORT': 5, 'competencyOverall_NOT_VERIFIED': 0}
- **Kompetenz-Gaps:** 35 Einträge; Klassen: {'A_EXISTING_PRODUCT_GAP': 1, 'B_FUTURE_DISCOVERY_CANDIDATE': 1, 'C_OUT_OF_SCOPE_HR_CAPABILITY': 3, 'D_DOCUMENTATION_CLARIFICATION': 7, 'E_HUMAN_COMPETENCY_NOT_SOFTWARE_CAPABILITY': 23}
- **Bestehende Feature-Klassifikation:** 24 Einträge unverändert (14/2/1/1/3/3/0).
- **Bestehende Domain-Mapping-Werte:** 7 Domänen / 24 Features / 50 Mappings / 17 Gaps / 15 Empfehlungen unverändert und separat.
- **Keine automatische Feature-Autorisierung, keine externe AI, keine Produktcode-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung.**

## Wichtige Kompetenz-Erkenntnisse

- **Human-only:** Aktives Zuhören, Coaching, Geschäftssinn, Emotionale Intelligenz, Empathie, Netzwerken, Führung, Einflussnahme, Lernen/Entwicklung u. a. sind menschliche Kompetenzen; keine Softwareeigenschaft und keine automatische Feature-Lücke.
- **Indirekte/direkte Arbeitsunterstützung:** Kommunikationsvorlagen unterstützen Entwurf/Validierung; Interview-/Prozess-/Anforderungs-/Dashboard-Funktionen unterstützen Vorbereitung und Reflexion; sie ersetzen keine Kommunikations-, Entscheidungs-, Konflikt- oder Führungskompetenz.
- **KI-Kompetenzen:** HC-25/28/30 haben keine Produktunterstützung; HC-26/27/29 nur indirekt/konzeptionell (Safety-/Transparenz-/Daten-/Nutzerkontrollfunktionen). Keine externe AI, kein Prompting, kein People Analytics, keine automatisierte Bewertung.
- **Grenzen:** HRIS-/Payroll-/Administrations- und generative AI-Prompting-Kompetenzen sind außerhalb Target A; keine HRIS- oder AI-Funktion wird abgeleitet.
- **Menschliche Letztentscheidung:** Alle bestehenden Analysen sind deterministisch, heuristisch/erklärbar und erfordern menschliche Prüfung; keine automatischen Personenentscheidungen.

## Dateien

- [`HR_COMPETENCY_SOURCE_REGISTER.md`](HR_COMPETENCY_SOURCE_REGISTER.md)
- [`HR_COMPETENCY_TAXONOMY.md`](HR_COMPETENCY_TAXONOMY.md) · [`HR_COMPETENCY_TAXONOMY.json`](HR_COMPETENCY_TAXONOMY.json)
- [`HR_COMPETENCY_DOMAIN_MAPPING.md`](HR_COMPETENCY_DOMAIN_MAPPING.md) · [`HR_COMPETENCY_DOMAIN_MAPPING.json`](HR_COMPETENCY_DOMAIN_MAPPING.json)
- [`HR_COMPETENCY_FEATURE_MAPPING.md`](HR_COMPETENCY_FEATURE_MAPPING.md) · [`HR_COMPETENCY_FEATURE_MAPPING.json`](HR_COMPETENCY_FEATURE_MAPPING.json)
- [`HR_COMPETENCY_COVERAGE_MATRIX.md`](HR_COMPETENCY_COVERAGE_MATRIX.md)
- [`HR_COMPETENCY_GAP_REGISTER.md`](HR_COMPETENCY_GAP_REGISTER.md)
- [`HR_AI_COMPETENCY_BOUNDARIES.md`](HR_AI_COMPETENCY_BOUNDARIES.md)

## Acceptance & Entry Gate Wave B

- `COMPETENCIES_TOTAL: 30`, `GENERAL_COMPETENCIES: 24`, `AI_COMPETENCIES: 6`
- `ALL_COMPETENCIES_SOURCE_REFERENCED: true`, `ALL_COMPETENCIES_CLASSIFIED: true`
- `SEVEN_DOMAINS_PRESERVED: true`, `TWENTY_FOUR_FEATURES_PRESERVED: true`
- `EXISTING_DOMAIN_MAPPING_UNCHANGED: true`, `EXISTING_GAP_REGISTER_UNCHANGED: true`
- `NO_AUTOMATIC_FEATURE_AUTHORIZATION: true`, `NO_EXTERNAL_AI: true`, `NO_PRODUCT_CODE_CHANGES: true`
- `COMPETENCY_MAPPING_STATUS: COMPLETE_VERIFIED`; `WAVE_A: OWNER_ACCEPTED`; `DOCUMENTATION_INTEGRITY: PASS`; `PRODUCT_CODE_CHANGED: false`; `OWNER_AUTHORIZATION_DISCOVERY_ONLY: true` → **Wave-B-Discovery entry gate PASS**
- **Wave B implementation remains NOT_AUTHORIZED; Wave B acceptance NOT_STARTED.**
