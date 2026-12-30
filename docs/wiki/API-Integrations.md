# API Integrations

> **Stand 2026-12-29 (R-311):** Abgeglichen mit `main` `5ad627ea` / `v2.17.5` und dem Code-Stand; kanonische vollständige Inventur ist [`docs/API_INVENTORY.md`](https://github.com/maynowak/mays-jobsearch/blob/main/docs/API_INVENTORY.md). Keine Vertrags-/Runtime-Änderung durch diese Wiki-Korrektur.

## Öffentliche BFF-Endpunkte (Auswahl)

| Bereich | Endpunkt |
| --- | --- |
| Jobs | `GET /api/jobs` |
| Matching | `POST /api/match` |
| Profil extrahieren | `POST /api/profile` |
| Anschreiben | `POST /api/cover-letter` |
| Modelle | `GET /api/models` |
| ATS/Analyse | `POST /api/ats-analysis` |
| CV-Verbesserung | `POST /api/cv-improvement` |
| Job-Details | `POST /api/job-details` (inkl. Translation-Aktion) |
| Usage | `GET /api/usage` (Token) |
| Alerts/Digest | `GET/POST/DELETE /api/alerts`, `GET/POST /api/cron/digest` (nur Bearer `CRON_SECRET`, fail-closed) |

### Analysis API v1 (Service-to-Service, Rewrites)

- `POST /api/analysis/v1/cv/parse`
- `POST /api/analysis/v1/ats/requirements`
- `POST /api/analysis/v1/ats/analyze`
- `POST /api/analysis/v1/match`

Diese Routen benötigen Service-/Consent-Token und sind nicht für den Browser-UI-Aufruf gedacht; siehe `docs/API_INVENTORY.md`.

## RIS-BFF

`/api/ris/applications`, `/api/ris/consents`, `/api/ris/cvs`,
`/api/ris/cv-consents`, `/api/ris/search-profiles`,
`/api/ris/search-profile-consents`, `/api/ris/erasure`.

Die RIS-Routen sind **default-off** und require serverseitige `*_ENABLED=true`-Flags sowie Allowlist/Consent-Gates; Präsenz in der Tabelle ist keine Aktivierungsfreigabe. Verifikation: [API-Inventar](https://github.com/maynowak/mays-jobsearch/blob/main/docs/API_INVENTORY.md).

Alle RIS-Routen laufen über einen serverseitigen Router; der Browser erhält
kein Partner-Credential. Der RIS-Dienst selbst liegt im separaten Repository
`maynowak/Mays-Recruiting-Intelligence-System`; hier dokumentiert ist nur die
Jobsearch-Seite der BFF und ihre Verträge. Änderungen an RIS-API, Datenmodell,
AWS/Terraform oder Consent benötigen ein separates Mandat.

Kanonisch: [API-Vertrag](https://github.com/maynowak/mays-jobsearch/blob/main/docs/API_CONTRACT.md) ·
[API-Inventar](https://github.com/maynowak/mays-jobsearch/blob/main/docs/API_INVENTORY.md) ·
[Routen-Standard](https://github.com/maynowak/mays-jobsearch/blob/main/docs/API_VERSIONING_STANDARD.md)
