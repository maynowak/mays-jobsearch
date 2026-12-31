# HR Competency Source Register

| Feld | Wert |
| --- | --- |
| Task ID | `HR-COMPETENCY-MAPPING-01` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Quelle | Alana Fallis, „30 wichtige HR-Fähigkeiten für 2026 und darüber hinaus“, 2026-05-07 (PDF: 19 S., SHA-256 `34f6ad974202c93f588a69815d2ac42edaa677e0f2641046ecfb4a165998e130`) |
| Quelle im Arbeitskontext | `/home/dci-student/Downloads/30 wichtige HR-Fähigkeiten für 2026 und darüber hinaus.pdf` |
| PDF-Seiten | 19 |
| PDF SHA-256 | `34f6ad974202c93f588a69815d2ac42edaa677e0f2641046ecfb4a165998e130` |
| Quellenstatus | `SOURCE_STATUS: AVAILABLE_LOCAL_PDF` / `VERIFIED_LOCAL_PDF` |
| URL-Hinweis | Im PDF-Kopf sichtbar: `https://peoplemanagingpeople.com/de/karriere/personal...` (Extrakt abgeschnitten; keine Ergänzung geraten) |
| Charakter | Fachartikel / externes Orientierungsmodell; kein verbindlicher Compliance-Standard |
| Kompetenz-Mapping | `COMPETENCY_MAPPING_STATUS: COMPLETE_VERIFIED` |

> **Quellenwahrheit:** Der vollständige Artikel liegt als lokales PDF im Arbeitskontext (`/home/dci-student/Downloads/...`) und wurde für diese Discovery per Textextraktion geprüft. Es werden keine zusätzlichen Artikelaussagen erfunden. Die 30 Kompetenzen wurden aus der Quelle erfasst; normalisierte Owner-Labels weichen nur dort ab, wo in der Taxonomie ausdrücklich vermerkt. Das PDF wird nicht in das Repository kopiert (keine großen Binärdateien).

## Quellenprüfung

- **Titel:** 30 wichtige HR-Fähigkeiten für 2026 und darüber hinaus
- **Autorin:** Alana Fallis
- **Veröffentlichung:** 7. Mai 2026
- **Vollständigkeit:** 24 allgemeine HR-Kompetenzen (Artikelseiten 3–10) + 6 KI-bezogene HR-Kompetenzen (Seiten 11–14); insgesamt 30.
- **Extrahierte Struktur:** Alle 30 Überschriften wurden aus dem PDF-Text erfasst; die sieben abweichenden normalisierten Labels (HC-01, HC-03, HC-14, HC-15, HC-25, HC-28, HC-30) sind in `HR_COMPETENCY_TAXONOMY.json` als `labelNormalized: true` gekennzeichnet; Originalbegriffe bleiben führend.
- **Grenzen:** Artikel ist ein externes Orientierungsmodell; die Kompetenzen sind menschliche berufliche Fähigkeiten. Keine Kompetenz wird als Softwareeigenschaft oder automatische Feature-Anforderung interpretiert.

## Verwandte Artefakte

- [`HR_COMPETENCY_TAXONOMY.md`](HR_COMPETENCY_TAXONOMY.md) · [`HR_COMPETENCY_TAXONOMY.json`](HR_COMPETENCY_TAXONOMY.json)
- [`HR_COMPETENCY_DOMAIN_MAPPING.md`](HR_COMPETENCY_DOMAIN_MAPPING.md) · [`HR_COMPETENCY_DOMAIN_MAPPING.json`](HR_COMPETENCY_DOMAIN_MAPPING.json)
- [`HR_COMPETENCY_FEATURE_MAPPING.md`](HR_COMPETENCY_FEATURE_MAPPING.md) · [`HR_COMPETENCY_FEATURE_MAPPING.json`](HR_COMPETENCY_FEATURE_MAPPING.json)
- [`HR_COMPETENCY_COVERAGE_MATRIX.md`](HR_COMPETENCY_COVERAGE_MATRIX.md)
- [`HR_COMPETENCY_GAP_REGISTER.md`](HR_COMPETENCY_GAP_REGISTER.md)
- [`HR_AI_COMPETENCY_BOUNDARIES.md`](HR_AI_COMPETENCY_BOUNDARIES.md)
- [`HR_COMPETENCY_MAPPING_REPORT.md`](HR_COMPETENCY_MAPPING_REPORT.md)
