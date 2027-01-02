# Job Search

> **Stand 2026-12-29 (R-318):** Abgeglichen mit `main` `5ad627ea` / `v2.17.5`; Quelle ist `api/_lib/sources/index.mjs` (SOURCES-Registry). Keine Runtime-/Quellenänderung.

## Quellen

- **Arbeitnow** (öffentliche API)
- **Arbeitsagentur** über einen Apify Actor
- **Greenhouse** (konfigurierte Boards), **Adzuna** (Länder), **JobsPipe**, **TheirStack** und **Public-ATS**-Quellen (Public-ATS-Konfiguration)

Die Registry enthält diese Quellen; aktiv sind nur Quellen, die per Konfiguration/Feature-Flag aktiviert und für die Identität freigegeben sind (`sourcePolicy`, `JOB_SOURCE_*`/Provider-Konfiguration). Nicht konfigurierte Quellen liefern keine Jobs. Details: [`docs/JOB_SOURCES.md`](https://github.com/maynowak/mays-jobsearch/blob/main/docs/JOB_SOURCES.md) und [`docs/ATS_JOB_SOURCES.md`](https://github.com/maynowak/mays-jobsearch/blob/main/docs/ATS_JOB_SOURCES.md).

## Ablauf

1. Suchprofil (Fähigkeiten, Zielrolle, Ort, optional Umkreis/Arbeitsmodell/
   Arbeitszeit).
2. Kombinierter Job-Pool mit quellenübergreifender Deduplizierung.
3. Keyword-Vorauswahl, maximal zehn Kandidaten.
4. KI-Bewertung mit Score, Begründung und Vorbereitungsfrage.
5. Top 5 sofort, weitere Treffer lokal ohne zweiten Request.

## Grenzen

Scores sind Vorschläge. Prüfe die Originalanzeige. Bei dünner oder fehlender
Stellenbeschreibung ist die Bewertung eingeschränkt.

Kanonisch: [Architektur](https://github.com/maynowak/mays-jobsearch/blob/main/docs/ARCHITECTURE.md) ·
[Jobquellen](https://github.com/maynowak/mays-jobsearch/blob/main/docs/JOB_SOURCES.md)
