# Referenzdomänen — Sieben grundlegende HR-Funktionsbereiche

| Feld | Wert |
| --- | --- |
| Task ID | `HR-FUNCTIONAL-DOMAIN-MAPPING-01` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `docs/m-hr-product-roadmap-01` @ `50eea6ba745d68e52cc36d117f0230c040a3eeb5` |
| Quelle | Vom Owner bereitgestellter LinkedIn-Screenshot eines Artikels mit dem Titel „7 Fundamental HR Functions You Must Know in 2023“ |
| Charakter | **Externes Orientierungsmodell** — kein verbindlicher HR-Standard, keine vollständige Taxonomie, keine rechtliche/Compliance-Aussage |

> **Quellenwahrheit:** Der Screenshot/Artikel liegt nicht im Repository. Es werden ausschließlich die sieben vom Owner bereitgestellten Überschriften als Referenz erfasst. Weitere Artikelinhalte, Aussagen oder Autoren werden nicht erfunden. Die Liste begründet keine neuen Produktanforderungen und keine Aussage zur rechtlichen Konformität.

## 1. Referenzdomänen

| DOMAIN_ID | HR-Domain (Owner-Referenz) | Verstandene Orientierung | Target-A-Abgrenzung |
| --- | --- | --- | --- |
| `HRD-01` | **Recruitment and Selection** | Stellenbeschreibungen, Anforderungen, Interviewvorbereitung, Recruiting-Prozess- und Kommunikationsvorbereitung | Recruiting-Vorbereitung unterstützt; **keine** Bewerberverwaltung, Auswahlentscheidung, Kandidatenrangliste/Scoring, Recruiting-Pipeline oder automatische Kommunikation |
| `HRD-02` | **Performance Management** | Organisatorische Prozess-/Arbeitsrahmendiagnose, nicht individuelle Mitarbeiterleistungsbeurteilung | Höchstens indirekte Prozess-/Arbeitsdimensionsanalyse; **keine** Zielvereinbarung, Leistungsbeurteilung, KPI-/Überwachungsfunktion oder individuelle Performance-Daten |
| `HRD-03` | **Career Counseling** | Karriereberatung, Laufbahnentwicklung, Coaching | **Kein Bestandteil des HR-Workspace**; Career Workspace bleibt separates Produkt; keine automatische Übertragung von Career-Funktionen in HR |
| `HRD-04` | **Employee Relations** | Kommunikations-/Prozess-/Freigabevorbereitung für HR-Abläufe | Vorlagen/Analysen als Denkhilfen; **kein** Employee-Relations-Fallmanagement, Konflikt-/Disziplinarverfahren, Betriebsrats-/Gewerkschaftsprozess oder echter Nachrichtenversand |
| `HRD-05` | **Employment Law Compliance** | Vorbereitende Safety-/Anforderungs-/Prozesshinweise | Safety-/Requirements-Hinweise sind Heuristiken; **keine** vollständige arbeitsrechtliche Prüfung, keine Rechtsberatung, keine Rechtskonformitätsbehauptung und keine verbindliche rechtliche Bewertung |
| `HRD-06` | **Compensation and Benefits** | Benefits-/Arbeitsbedingungen im Stellenentwurf dokumentieren und klären | **Keine** Compensation-Engine, kein Payroll, keine Benefits-Administration, keine Gehaltsbänder/Benchmarking |
| `HRD-07` | **Administration, Payroll and HR Systems** | Lokale Analyse-/Vorbereitungswerkzeuge, Navigation und Datenvorschau | **Keine** HRIS-/ERP-/Payroll-/Zeit-/Abwesenheitsadministration, keine Persistenz/Backend-Rollen, keine Systemintegration, kein Payroll |

## 2. Mapping-Klassifikation

```yaml
DIRECT_FUNCTIONAL_SUPPORT:
  description: >
    Das bestehende Feature unterstützt unmittelbar
    eine Teilaufgabe der HR-Domäne.
INDIRECT_FUNCTIONAL_SUPPORT:
  description: >
    Das Feature unterstützt angrenzende Aufgaben,
    deckt die Domäne jedoch nicht unmittelbar ab.
CONCEPTUAL_OVERLAP:
  description: >
    Es besteht eine thematische Überschneidung,
    aber keine nachgewiesene funktionale Unterstützung.
NO_CURRENT_SUPPORT:
  description: >
    Im bestehenden Target-A-Umfang ist keine
    entsprechende Funktion nachgewiesen.
NOT_VERIFIED:
  description: >
    Die Evidenz reicht für eine belastbare Zuordnung
    nicht aus.
```

**Verbindliche Regel:** `DIRECT_FUNCTIONAL_SUPPORT` bedeutet **nicht**, dass die gesamte HR-Domäne implementiert ist. Beispiel: Der Stellenbeschreibungs-Editor (`HR-JOB-01`) unterstützt **Recruitment and Selection** in der Teilaufgabe Stellenentwurf; er ist kein Bewerbermanagementsystem. Umgekehrt ist eine fehlende Payroll-Funktion kein Defekt des lokalen Recruiting-/HR-Assistenzprototyps.

## 3. Bewertungsgrundlagen

- **Feature-Inventar (unverändert):** `docs/hr/product-roadmap/HR_FEATURE_INVENTORY.json` und `HR_FEATURE_INVENTORY.md`; 24 Einträge, Klassifikation 14 `IMPLEMENTED_AND_TESTED`, 2 `IMPLEMENTED_PARTIAL`, 1 `LOCAL_DEMO_ONLY`, 1 `UI_PLACEHOLDER`, 3 `DOCUMENTED_ONLY`, 3 `NOT_IMPLEMENTED`, 0 `NOT_VERIFIED`.
- **Produktgrenzen:** `HR_WAVE_A_PRODUCT_SPECIFICATION.md`, `HR_PRODUCT_VISION.md`, Owner-Entscheidungen `OD-HR-01/05/12` (APPROVED) und die 9 offenen Entscheidungen (`PENDING_OWNER`).
- **Evidenz:** bestehende HR-Quellen/Tests/Preview-Evidenz; **keine** neuen Produkt-/Browser-Tests, kein Backend, keine externe AI, keine RIS-/AWS-/Terraform-Aktion.
- **Keine Fertigstellungsgrade:** Zählungen in der Coverage-Matrix sind Mapping-Zeilen; sie sind **keine** prozentualen Coverage-Werte, keine Produktreife und keine HR-Domänen-Zertifizierung.
- **Keine Erfindung von Feature-IDs:** Alle 24 verwendeten Feature-IDs stammen ausschließlich aus dem bestehenden Inventar; die Klassifikation bleibt unverändert.
- **Quellen- und Grenzen-Transparenz:** Begriffe wie „Workflow“, „Approval“, „Intelligence“ werden als lokale Analyse/Vorbereitung verstanden, nicht als operative Ausführung.

## 4. Verwandte Dokumente

- [`HR_FUNCTIONAL_DOMAIN_MAPPING.md`](HR_FUNCTIONAL_DOMAIN_MAPPING.md) — Zuordnung und Übersicht
- [`HR_FUNCTIONAL_DOMAIN_MAPPING.json`](HR_FUNCTIONAL_DOMAIN_MAPPING.json) — maschinenlesbare Matrix
- [`HR_FUNCTIONAL_COVERAGE_MATRIX.md`](HR_FUNCTIONAL_COVERAGE_MATRIX.md) — vollständige 50-Zeilen-Matrix und aggregierte Domänenübersicht
- [`HR_FUNCTIONAL_GAP_REGISTER.md`](HR_FUNCTIONAL_GAP_REGISTER.md) — klassifizierte Lücken
- [`HR_FUNCTIONAL_ROADMAP_ALIGNMENT.md`](HR_FUNCTIONAL_ROADMAP_ALIGNMENT.md) — Roadmap-/Wave-Abgleich
- [`HR_FUNCTIONAL_RECOMMENDATIONS.md`](HR_FUNCTIONAL_RECOMMENDATIONS.md) — drei Empfehlungsgruppen
- [`HR_FUNCTIONAL_DOMAIN_MAPPING_REPORT.md`](HR_FUNCTIONAL_DOMAIN_MAPPING_REPORT.md) — Abschlussbericht
