# HR-Functional Domain Mapping

| Feld | Wert |
| --- | --- |
| Task ID | `HR-FUNCTIONAL-DOMAIN-MAPPING-01` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `docs/m-hr-product-roadmap-01` @ `50eea6ba745d68e52cc36d117f0230c040a3eeb5` |
| Referenzdomänen | 7 |
| Features inventarisiert / zugeordnet / nicht zugeordnet | 24 / 24 / 0 |
| Mapping-Zeilen | 50 (6 direkt, 31 indirekt, 5 konzeptionell, 8 `NO_CURRENT_SUPPORT`, 0 `NOT_VERIFIED`) |
| Feature-Klassifikation | **unverändert** — 24 = 14/2/1/1/3/3/0 |
| Maschinenlesbar | [`HR_FUNCTIONAL_DOMAIN_MAPPING.json`](HR_FUNCTIONAL_DOMAIN_MAPPING.json) |

> **Zweck:** Fachliche Referenzmatrix zwischen sieben externen HR-Orientierungsdomänen und dem bestehenden Mays-HR-Produktumfang. Keine Implementierung, keine neue Produktanforderung, keine Veränderung von Feature-Klassifikation, Owner-Entscheidungen, Wave-A-Acceptance, Wave B–F oder R05.

## 1. Ergebnis in Kürze

- **7 Domänen** aus der Owner-Referenz (LinkedIn-Screenshot-Überschriften; kein verbindlicher HR-Standard).
- **24/24 Features** aus [`HR_FEATURE_INVENTORY.json`](../HR_FEATURE_INVENTORY.json) zugeordnet; **0 unmapped**. Keine Feature-ID erfunden; alle Statuswerte unverändert.
- **6 direkte** und **31 indirekte** Funktionsunterstützungen; **5 konzeptionelle** Überschneidungen; **8 `NO_CURRENT_SUPPORT`**-Zuordnungen; **0 `NOT_VERIFIED`**.
- **Keine prozentualen Coverage-/Reifewerte:** Mapping-Zählungen sind Zeilen, keine Domänen-Fertigstellungsgrade. `DIRECT_FUNCTIONAL_SUPPORT` deckt nur eine Teilaufgabe ab, nie die ganze HR-Domäne.
- **Domänen mit direkter Funktionsunterstützung:** nur `HRD-01` (6 direkte Zuordnungen). `HRD-02`, `HRD-04`, `HRD-05`, `HRD-06`, `HRD-07` haben derzeit keine direkte Target-A-Funktion (nur indirekte/konzeptionelle/keine); `HRD-03` hat keine Funktionsunterstützung.

## 2. Feature-Übersicht (24 bestehende Features)

| FEATURE_ID | FEATURE_NAME (Inventar) | STATUS (unverändert) | Zugeordnete Domänen / Klassifikation |
| --- | --- | --- | --- |
| `HR-WM-01` | Arbeitsbereich / Workspace-Einstellungen | `IMPLEMENTED_AND_TESTED` | HRD-07 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-03 `NO_CURRENT_SUPPORT` |
| `HR-NAV-01` | HR-Workspace und Navigation | `IMPLEMENTED_AND_TESTED` | HRD-07 `INDIRECT_FUNCTIONAL_SUPPORT` |
| `HR-OVERVIEW-01` | HR Overview / Demo-Arbeitsfläche | `LOCAL_DEMO_ONLY` | HRD-07 `CONCEPTUAL_OVERLAP` |
| `HR-JOB-01` | Stellenbeschreibungs-Editor | `IMPLEMENTED_AND_TESTED` | HRD-01 `DIRECT_FUNCTIONAL_SUPPORT`; HRD-06 `INDIRECT_FUNCTIONAL_SUPPORT` |
| `HR-REQ-01` | Requirements Intelligence | `IMPLEMENTED_AND_TESTED` | HRD-01 `DIRECT_FUNCTIONAL_SUPPORT`; HRD-05 `INDIRECT_FUNCTIONAL_SUPPORT` |
| `HR-WORK-01` | New Work Intelligence | `IMPLEMENTED_AND_TESTED` | HRD-02 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-06 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-01 `INDIRECT_FUNCTIONAL_SUPPORT` |
| `HR-INT-01` | Interview Assistant / Agenda | `IMPLEMENTED_AND_TESTED` | HRD-01 `DIRECT_FUNCTIONAL_SUPPORT` |
| `HR-INT-SAFE-01` | Interview Safety / Eligibility-Grenze | `IMPLEMENTED_AND_TESTED` | HRD-01 `DIRECT_FUNCTIONAL_SUPPORT`; HRD-05 `INDIRECT_FUNCTIONAL_SUPPORT` |
| `HR-PROC-01` | Process Intelligence | `IMPLEMENTED_AND_TESTED` | HRD-01 `DIRECT_FUNCTIONAL_SUPPORT`; HRD-02 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-04 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-07 `INDIRECT_FUNCTIONAL_SUPPORT` |
| `HR-RED-01` | Redundanzanalyse | `IMPLEMENTED_AND_TESTED` | HRD-01 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-02 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-07 `INDIRECT_FUNCTIONAL_SUPPORT` |
| `HR-APPR-01` | Approval-Analyse | `IMPLEMENTED_AND_TESTED` | HRD-01 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-04 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-07 `INDIRECT_FUNCTIONAL_SUPPORT` |
| `HR-DEAD-01` | Deadline Intelligence | `IMPLEMENTED_AND_TESTED` | HRD-01 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-07 `INDIRECT_FUNCTIONAL_SUPPORT` |
| `HR-BUR-01` | Bürokratie-Dashboard | `IMPLEMENTED_AND_TESTED` | HRD-02 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-07 `INDIRECT_FUNCTIONAL_SUPPORT` |
| `HR-COMM-01` | HR-Kommunikationsvorlagen | `IMPLEMENTED_AND_TESTED` | HRD-01 `DIRECT_FUNCTIONAL_SUPPORT`; HRD-04 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-05 `CONCEPTUAL_OVERLAP` |
| `HR-SEARCH-01` | Zentrale HR-Suche | `IMPLEMENTED_AND_TESTED` | HRD-01 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-02 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-04 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-05 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-06 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-07 `INDIRECT_FUNCTIONAL_SUPPORT` |
| `HR-DATA-01` | Lokaler Datenarbeitsbereich / Data Exchange Preview | `IMPLEMENTED_PARTIAL` | HRD-01 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-04 `INDIRECT_FUNCTIONAL_SUPPORT`; HRD-07 `INDIRECT_FUNCTIONAL_SUPPORT` |
| `HR-MOCEF-01` | HR-MOCEF-Exchange-Contract v1 Alpha | `IMPLEMENTED_PARTIAL` | HRD-07 `CONCEPTUAL_OVERLAP` |
| `HR-SETTINGS-01` | HR-interne Einstellungen | `UI_PLACEHOLDER` | HRD-07 `NO_CURRENT_SUPPORT` |
| `HR-DOC-01` | HR-Dokumenterzeugung/Export | `DOCUMENTED_ONLY` | HRD-07 `CONCEPTUAL_OVERLAP` |
| `HR-VIZ-01` | HR-Visualisierung/Diagramme | `DOCUMENTED_ONLY` | HRD-07 `CONCEPTUAL_OVERLAP` |
| `HR-AI-01` | Externer HR-AI-Transport | `DOCUMENTED_ONLY` | HRD-07 `NO_CURRENT_SUPPORT` |
| `HR-BACKEND-01` | HR-Persistenz, API, Rollen und Mehrbenutzerbetrieb | `NOT_IMPLEMENTED` | HRD-07 `NO_CURRENT_SUPPORT` |
| `HR-COLLAB-01` | HR-Teamzusammenarbeit und Freigabeprozesse | `NOT_IMPLEMENTED` | HRD-04 `NO_CURRENT_SUPPORT`; HRD-07 `NO_CURRENT_SUPPORT` |
| `HR-ATS-01` | Recruiting-/ATS-Plattform und Integrationen | `NOT_IMPLEMENTED` | HRD-01 `NO_CURRENT_SUPPORT`; HRD-07 `NO_CURRENT_SUPPORT` |

## 3. Wichtigste fachliche Abgrenzungen

- **HRD-01 Recruitment and Selection:** Stellenbeschreibung, Requirements, Interviewvorbereitung, Safety, Recruiting-Prozess-/Kommunikationsvorbereitung und Suche unterstützen Vorbereitung; **keine** Bewerberverwaltung, Recruiting-Pipeline, Auswahlentscheidung, Kandidatenrangliste/Scoring, Kommunikationsversand oder Kalenderbuchung.
- **HRD-02 Performance Management:** New Work/Prozess-/Redundanz-/Dashboard- und Suche-Funktionen sind indirekte Organisations-/Prozessanalyse; **keine** Mitarbeiterleistungsbeurteilung, Zielvereinbarung, KPI-/Überwachungs- oder Performance-Review-Funktion.
- **HRD-03 Career Counseling:** Keine HR-Career-Counseling-Funktion; `HR-WM-01` trennt CAREER/HR, Career Workspace bleibt separates Produkt; keine automatische Übertragung von Career-Funktionen in HR.
- **HRD-04 Employee Relations:** Kommunikationsvorlagen, Prozess-/Approvalanalyse und Suche sind Vorbereitungshilfen; **kein** Employee-Relations-Fallmanagement, Konflikt-/Disziplinarverfahren oder Versand.
- **HRD-05 Employment Law Compliance:** Safety-/Requirements-Hinweise sind heuristische Vorbereitungshilfen; **keine** vollständige arbeitsrechtliche Prüfung, keine Rechtsberatung, keine Rechtskonformitätsbehauptung.
- **HRD-06 Compensation and Benefits:** Benefits/Arbeitsbedingungen können im Jobentwurf dokumentiert/geklärt werden; **keine** Compensation-Engine, kein Payroll, keine Benefits-Administration, keine Gehaltsbänder/Benchmarking.
- **HRD-07 Administration, Payroll and HR Systems:** Lokale Analyse, Navigation, Suche, Datenvorschau und MOCEF-Draft sind lokale Hilfen; **keine** HRIS-/ERP-/Payroll-/Zeit-/Abwesenheitsadministration, keine Persistenz/Backend/Rollen, keine Systemintegration.

## 4. Zählwerte und Nicht-Verifiziertes

| Kennzahl | Wert |
| --- | ---: |
| `DIRECT_FUNCTIONAL_MAPPINGS` | 6 |
| `INDIRECT_FUNCTIONAL_MAPPINGS` | 31 |
| `CONCEPTUAL_OVERLAPS` | 5 |
| `NO_CURRENT_SUPPORT` | 8 |
| `NOT_VERIFIED` | 0 |
| Mapping-Zeilen gesamt | 50 |

**Nicht zugeordnete Features:** keine (`UNMAPPED_FEATURE_IDS: []`). Alle 24 Feature-IDs sind auf das bestehende Inventar zurückführbar; der Abgleich ist in [`HR_FUNCTIONAL_COVERAGE_MATRIX.md`](HR_FUNCTIONAL_COVERAGE_MATRIX.md) und [`HR_FUNCTIONAL_DOMAIN_MAPPING.json`](HR_FUNCTIONAL_DOMAIN_MAPPING.json) vollständig dokumentiert.

**Keine Statusänderung:** Die Feature-Klassifikation bleibt gegenüber dem Baseline-Inventar unverändert; es wurden keine Feature-IDs oder Statuswerte verändert.
