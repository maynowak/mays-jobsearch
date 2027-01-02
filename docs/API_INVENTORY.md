# API Inventory

**Stand**: 2026-12-29 (UTC) — abgeglichen gegen `main` @ `5ad627eaaf4287553759372afe8165bd567e2f36` (`v2.17.5`).

**Historie:** Die frühere Inventur (Stand 2026-10-02, `3cd58b8`) bleibt in der Git-Historie erhalten. Ihre Aussagen „keine RIS-/Analysis-Routen, keine OpenAPI-Datei“ sind für den aktuellen Stand überholt und werden durch dieses Dokument ersetzt. Historische Reports und Audit-Einträge werden nicht umgeschrieben.

## Source of Truth

Der Code ist die Quelle der Wahrheit. Diese Inventur wurde aus den tatsächlichen Dateien in `api/`, den Rewrites/Redirects in `vercel.json`, den Frontend-Clients (`src/api.ts`, `src/lib/`), den Tests unter `tests/api/` und `docs/api/openapi-analysis-v1.yaml` abgeleitet — nicht aus älteren Dokumenten. `docs/API_CONTRACT.md` bleibt ein **TARGET-Baseline**-Dokument; seine „Current State“-Kurzfassung ist nicht die aktuelle Inventur.

Aktueller Funktionsbestand: **12 Funktionseinstiege** (`10` direkt unter `api/`, zusätzlich `api/cron/digest.mjs` und `api/ris/router.mjs`) sowie **11 Rewrite-Routen** (`4` Analysis-v1-Routen, `7` RIS-BFF-Routen). Der interne RIS-Router selbst wird per Redirect auf `/404` umgeleitet.

---

## Implemented Interfaces — Legacy/UI und interne Funktionen

| Method | Endpoint | Auth | Version | Implementation | Tests |
|---|---|---|---|---|---|
| GET | `/api/jobs` | none (setzt `Set-Cookie: mj-session` für Per-User-Quotas) | keine (`/api/*`) | `api/jobs.mjs` → `api/_lib/sources/index.mjs: fetchAllJobs` | `tests/api/sources-registry.test.mjs`, `tests/api/apify-actor.test.mjs`, `tests/api/jobspipe-source.test.mjs`, `tests/api/theirstack-source.test.mjs`, `tests/api/greenhouse-source.test.mjs`, `tests/integration/20-skills-regression.test.mjs`, `tests/integration/cv-to-jobs-e2e.test.mjs` |
| POST | `/api/match` | Anonyme Session (`Set-Cookie: mj-session`) | keine | `api/match.mjs` → `api/_lib/matching.mjs: computeMatch` | `tests/api/match-cache.test.mjs`, `tests/api/match-enrich.test.mjs`, `src/App.test.tsx` |
| POST | `/api/job-details` | Anonyme Session (`Set-Cookie: mj-session`) | keine | `api/job-details.mjs` → `api/_lib/detailEnrich.mjs`; Translation über `action: "translate"` | `tests/api/job-details.test.mjs`, `tests/api/detail-enrich.test.mjs`, `tests/api/job-translation.test.js`, `tests/api/jm-ux-50b-translation-integration.test.mjs` |
| POST | `/api/profile` | none | keine | `api/profile.mjs` → `api/_lib/ai.mjs: chat` | `tests/api/profile-no-cache.test.mjs`, `src/App.test.tsx` |
| POST | `/api/cover-letter` | none | keine | `api/cover-letter.mjs` → `api/_lib/ai.mjs: chat` | `tests/api/cover-letter.test.mjs`, indirekt `src/api.test.ts`/Komponententests |
| GET | `/api/models` | none | keine | `api/models.mjs` → `api/_lib/models.mjs` | `tests/api/providers.test.mjs` (Provider-Ebene) |
| GET / POST / DELETE | `/api/alerts` | none | keine | `api/alerts.mjs` → `api/_lib/alerts.mjs` (Upstash) | — |
| POST | `/api/ats-analysis` | none (Legacy-UI-Endpoint) | keine URL-Version; flache Antwort | `api/ats-analysis.mjs` (Legacy-Dispatch) → `api/_lib/ats.mjs` / `api/_lib/analysis/service.mjs` | `tests/api/ats-analysis.test.js`, `tests/api/ats-extraction.test.js`, `tests/api/ats-model-selection.test.mjs` |
| POST | `/api/cv-improvement` und Sub-Dispatcher `/apply`, `/reanalyze`, `/match-impact` via `req.url` | none | Antwort-`meta.version = "v1"` (nicht URL) | `api/cv-improvement.mjs` | `tests/api/cv-improvement-api.test.mjs`, `tests/api/cv-improvement-module.test.mjs`, `tests/api/cv-improvement-match-impact.test.mjs` |
| GET | `/api/usage` | **Token**: Header `x-usage-token` oder `Authorization: Bearer` (gegen `USAGE_DIAGNOSTICS_TOKEN`) | keine | `api/usage.mjs` → `api/_lib/usage.mjs` | — |
| POST (auch GET erlaubt) | `/api/cron/digest` | **Nur** `Authorization: Bearer $CRON_SECRET` (konstante Zeit); `x-vercel-cron` ist keine Auth-Grenze; fehlender Secret → **503 `missing_config` (fail-closed)** | keine | `api/cron/digest.mjs` (Vercel Cron täglich 07:00 UTC; pausiert bei `ALERTS_DIGEST_ENABLED != "true"`) | `tests/api/cron-digest-security.test.mjs` |

Hinweis: `GET /api/alerts` liefert nur `{ count }` und wird vom Frontend nicht verwendet.

## Implemented Interfaces — Analysis API v1 (rewrites to `api/ats-analysis.mjs`)

| Method | Endpoint | Rewrite-Ziel | Scope | Auth/Consent | Implementation |
|---|---|---|---|---|---|
| POST | `/api/analysis/v1/cv/parse` | `/api/ats-analysis?__analysis=cv-parse` | `cv:parse` | `x-analysis-token` (signierter Service-Token) + `x-analysis-consent` (signierte Analyse-Einwilligung) | `api/ats-analysis.mjs` → `api/_lib/analysis/handlers/cvParse.mjs` → `api/_lib/analysis/service.mjs: parseCvBuffer` |
| POST | `/api/analysis/v1/ats/requirements` | `/api/ats-analysis?__analysis=ats-requirements` | `ats:requirements` | wie oben; JSON | `.../handlers/atsRequirements.mjs` → `service.mjs: extractAtsRequirements` |
| POST | `/api/analysis/v1/ats/analyze` | `/api/ats-analysis?__analysis=ats-analyze` | `ats:analyze` | wie oben; JSON | `.../handlers/atsAnalyze.mjs` → `service.mjs: analyzeAts` |
| POST | `/api/analysis/v1/match` | `/api/ats-analysis?__analysis=match` | `match:evaluate` | wie oben; JSON; max. 10 Jobs | `.../handlers/match.mjs` → `service.mjs: matchJobs` |

Diese versionierte Surface ersetzt keine Legacy-UI-Route. Der Legacy-Endpunkt `/api/ats-analysis` bleibt für die bestehende UI erhalten und teilt die Analyse-Bibliotheken. Verbindliche Details: `docs/API_CONTRACT.md` §18a und `docs/api/openapi-analysis-v1.yaml`; Tests: `tests/api/analysis-v1-foundation.test.mjs`, `tests/api/cv-parser-parity.test.mjs`, `tests/api/ats-*.test.*`.

## Implemented Interfaces — RIS BFF (`api/ris/router.mjs`)

| Method(en) | Endpoint | Flag (default off) | Upstream/Handler | Auth |
|---|---|---|---|---|
| GET, POST, PATCH, DELETE | `/api/ris/applications` | `RIS_APPLICATION_STORAGE_ENABLED=true` | `applicationsHandler` → RIS Partner API (`DEFAULT_PATH`) | Bearer Cognito Access Token + Server-Allowlist (`RIS_TEST_USER_ALLOWLIST`, optional additive `RIS_TEST_USER_ALLOWLIST_ADDITIONAL`) |
| GET, POST, PUT, DELETE | `/api/ris/search-profiles` | `RIS_SEARCH_PROFILE_STORAGE_ENABLED=true` | `searchProfilesHandler` → RIS manual/cv/ats search-profile paths | wie oben |
| GET, POST, PATCH, DELETE | `/api/ris/cvs` | `RIS_CV_STORAGE_ENABLED=true` | `cvsHandler` → RIS CV-Pfade | wie oben |
| GET, POST | `/api/ris/consents` | `RIS_CONSENT_SERVICE_ENABLED=true` | `consentsHandler` (Purpose über `?purpose=`; Default `application-storage`) → RIS Consent Service | wie oben |
| GET, POST | `/api/ris/cv-consents` | `RIS_CONSENT_SERVICE_ENABLED=true` | `consentsHandler` (Router setzt Purpose `cv-storage` fest) → RIS Consent Service | wie oben |
| GET, POST | `/api/ris/search-profile-consents` | `RIS_CONSENT_SERVICE_ENABLED=true` | `consentsHandler` (Router setzt Purpose `search-profile-storage` fest) → RIS Consent Service | wie oben |
| POST | `/api/ris/erasure` | `RIS_ACCOUNT_ERASURE_ENABLED=true` | `accountErasureHandler` → `POST /v1/partner/me/erasure` | wie oben |

Exakte RIS-Rewrites aus `vercel.json`:

| Öffentliche Quelle | Internes Rewrite-Ziel |
|---|---|
| `/api/ris/applications` | `/api/ris/router?__ris_applications=1` |
| `/api/ris/consents` | `/api/ris/router?__ris_consents=1` |
| `/api/ris/cvs` | `/api/ris/router?__ris_cvs=1` |
| `/api/ris/cv-consents` | `/api/ris/router?__ris_cv_consents=1` |
| `/api/ris/search-profile-consents` | `/api/ris/router?__ris_search_profile_consents=1` |
| `/api/ris/search-profiles` | `/api/ris/router?__ris_search_profiles=1` |
| `/api/ris/erasure` | `/api/ris/router?__ris_erasure=1` |

Gemeinsame RIS-BFF-Grenzen:

- `vercel.json` schreibt die sieben öffentlichen `/api/ris/*`-Pfade auf die obigen `/api/ris/router?__ris_*=1`-Ziele um und leitet den direkten Aufruf von `/api/ris/router` auf `/404` um. Konfliktende oder zum Pfad unpassende interne Flags werden vom Router mit `404` abgelehnt.
- Jeder Handler akzeptiert `OPTIONS` (`204`); ansonsten gelten die jeweiligen Methoden. Ohne Flag: `503` (z. B. `ris_disabled`, `cv_storage_disabled`, `search_profile_storage_disabled`, `consent_disabled`, `account_erasure_disabled`); fehlende RIS-/Auth-Konfiguration: `503 missing_config`; fehlender/ungültiger Token: `401`; nicht allowlisteter Testnutzer: `403 test_user_not_allowed`.
- Die RIS-Grenze bleibt serverseitig: `RIS_PARTNER_CREDENTIAL` / `X-Api-Credential` werden nur server-seitig verwendet; kein Browser-Secret, keine RIS-Datenbank-/AWS-/Cognito-Direktzugriffe.
- `applicationsHandler`: GET Liste/Detail, `action=export`, `action=metrics`; POST Create sowie `action=status|history|cover-letter`; PATCH mit Version; DELETE mit erwarteter Version. QSI-Consent-Abhängigkeit: Create/Update und POST-Aktionen verlangen aktivierten Consent-Service (`RIS_CONSENT_SERVICE_ENABLED=true`) und eine gültige `GRANTED`-`application-storage`-Einwilligung; GET/Export/DELETE bleiben nach `WITHDRAWN` verfügbar.
- `cvsHandler`: GET Liste/Detail/`action=document`; POST Create sowie `action=upload` (PDF) und `action=complete`; PATCH; DELETE. Upload akzeptiert nur PDF (`application/pdf`).
- `searchProfilesHandler`: verlangt `type=manual|cv|ats`; `cv` benötigt `cvId`, `ats` benötigt `searchProfileId`; GET Liste/Item, POST Create, PUT Item, DELETE Item. Eigentümer-, Consent-, Versions- und Kapazitätsprüfung bleiben beim RIS-Dienst.
- `consentsHandler`: GET Status (`?purpose=`; ohne Angabe `application-storage`) oder `action=history`; POST Grant oder `action=withdraw`. Auf der Basisroute `/api/ris/consents` wählt der Query-Purpose (`application-storage`, `cv-storage`, `search-profile-storage`) die passende Serverkonfiguration; der Router setzt dagegen auf den dedizierten Routen `/api/ris/cv-consents` und `/api/ris/search-profile-consents` den Purpose serverseitig fest. Beim POST muss der effektive Purpose zur geladenen Konfiguration passen (`cfg.purpose`). Für `application-storage` und `cv-storage` gilt die Art.-9-Kategorienpflicht; `search-profile-storage` ist gewöhnliches Profil-Metadaten (keine Art.-9-Pflicht). Notice-Version und Textmapping kommen serverseitig aus `RIS_CONSENT_NOTICE_VERSION`, `RIS_CV_CONSENT_NOTICE_VERSION` bzw. `RIS_SEARCH_PROFILE_CONSENT_NOTICE_VERSION` und den Consent-Textmodulen.
- `accountErasureHandler`: nur `POST`; kein lokaler Löschmotor, sondern Weiterleitung an die bestehende Partner-Erasure-Route; Account-Erasure-Flags und Allowlist bleiben fail-closed.

RIS-Tests: `tests/api/ris-applications.test.mjs`, `tests/api/ris-applications-security.test.mjs`, `tests/api/ris-consents.test.mjs`, `tests/api/ris-cvs.test.mjs`, `tests/api/ris-search-profiles.test.mjs`, `tests/api/ris-account-erasure.test.mjs`, `tests/api/ris-routing.test.mjs`, `tests/api/ris-boundary.test.mjs`, `tests/api/ris-config-separation.test.mjs`, `tests/api/ris-allowlist-additional.test.mjs`, `tests/api/consent-regression-gate.test.mjs`.

---

## Detail: Legacy Requests / Responses / Errors (aus dem Code)

### `GET /api/jobs`
- Query: `skills` (String; JSON-Array, Quoted-Phrasen, Space-/Komma-/Semikolon-getrennt via `/[\s,;]+/`), `targetRole` (wiederholbar, OR) / `targetRoles[]`, `city`, `radiusKm`, `workMode` (CSV), `employmentType` (CSV) — alle optional.
- 200 → `{ jobs: Job[], meta: { totalScanned, totalFiltered, city[], keywords[], sources, sourceCounts, sourceReasons, disabledSources, sourceDetails, jobsCombined, searchStrategy, geo, apify } }`.
- Quellen: `arbeitnow, greenhouse, adzuna, jobspipe, theirstack` + Public-ATS + Apify-Actor (Arbeitsagentur); Jooble ersatzlos entfernt. `enabled()` = Flag **und** Config (Key/Token/Boards) — sonst `disabledSources`, kein Request, keine Zählung.
- Errors: `HttpError`-kodiert (`network` 502, `rate_limited` 429, `upstream` 502 aus allen Key-Quellen), sonst 500 `{ error, code: "internal" }`.
- Guards: TheirStack `limit: 25`, JobsPipe `limit: 40`; Monthly-/User-Credit-Guards; L1-Cache 600 s; setzt `Set-Cookie` (anonyme Session für Per-User-Quotas).
- Geo-Semantik: `city` wird nur an die Quellen gereicht, wenn `radiusKm` numerisch > 0 ist.

### `POST /api/match`
- Body: `{ skills, targetRole, city, jobs[] (Pflicht, non-empty), model? }`; Header `x-mj-attempt` optional; max. 250 Jobs und 1 MB.
- 200 → `{ matches: Match[], meta }`; setzt `Set-Cookie`.
- Errors: 400 `bad_request`, 405 `method`, AI-Provider-Codes (u. a. 401 `key_invalid`, 402 `insufficient_credits`, 429 `free_quota_exceeded`), 500 `internal`.

### `POST /api/job-details`
- Body: `{ jobs: string[] }` (Slugs, Pflicht non-empty, max. 10, 128 KB) **oder** Translation: `{ action: "translate", description, sourceLanguage?, targetLanguage?, consent: true, model? }`; setzt Session-Cookie.
- 200 → `{ jobs: Record<string, Job>, meta: { enrichedCount } }` bzw. Translation-Antwort mit `translation`, `sourceLanguage`, `targetLanguage`, `translated`, optional `diagnostics`.
- Translation verlangt explizit `consent: true` (sonst 400 `consent_required`), begrenzt Eingabe/Ausgabe und nutzt denselben Provider-/Model-Fallback; keine Persistenz der übersetzten Beschreibung.
- Errors: 400 `bad_request`/`invalid_slug`/`consent_required`, 429 `quota_exceeded`/`apify_limit_reached`, 503 `quota_unavailable`/`missing_config`, 404 `source_not_found`, 502 Fallback, 500 `internal`.

### `POST /api/profile`
- Body: `{ text (Pflicht, ≤ 30000 Zeichen), model? }`; Header `x-mj-attempt` optional. Kein CV-Profil-Cache; jede Anfrage geht an die AI.
- 200 → `SuggestedProfile` flach: `{ skills[], experienceLevel, targetRoles[], location }`.
- Errors: 400 `missing_text` / `text_too_long`, 502 `bad_ai_response`, AI-Provider-Codes, 500 `internal`.

### `POST /api/cover-letter`
- Body: `{ skills, targetRole, city, job{title, company_name, ...} (Pflicht), language?, prepareQuestion?, model? }`; Header `x-mj-attempt` optional.
- 200 → `{ letter: string, meta: { job, language } }`.
- Errors: 400 `bad_request`, AI-Provider-Codes, 500 `internal`.

### `GET /api/models`
- 200 → `{ models: [{id,name,provider}], providers: [{id,name,enabled,configured}], defaultModel, fallbackModel, recommendedModel, fallbackMaxAttempts }`.
- Errors: 405 `method`, 502 `models_unavailable` (oder Provider-Status).

### `POST /api/alerts` / `DELETE /api/alerts` / `GET /api/alerts`
- `POST`: Body `{ email (Pflicht, E-Mail-Regex), skills|targetRole (mind. eins), city? }` → 200 `{ ok: true, message }`.
- `DELETE`: Body `{ email }` → 200 `{ ok: true, message }`.
- `GET`: → 200 `{ count }` (nur Server-Seite; Frontend nutzt GET nicht).
- Errors: 400 `bad_request`, 405 `method`, 503 `missing_config` (Upstash), 500 `internal`.

### `POST /api/ats-analysis` (Legacy)
- Body: `{ job (Pflicht), profile { skills }, ai?: { enabled?, consent?, model?, language? } }`; max. 64 KB, max. 5 KI-Formulierungen.
- 200 → `{ analysis { score, keywordCoverage, criticalGaps, requirements, matches }, recommendations[], ai { requested, executed, consentRequired, consentGiven, provider, model, externalProcessing, dataMinimized, privacyStatus, dataCategories, privacyPolicy, formulations[] } }`.
- Errors: 400 `bad_request`, 405 `method`, 500 `internal` (flaches Format).

### `POST /api/cv-improvement*` (Sub-Dispatch über `req.url`-Suffix)
- Standard (kein Suffix): Body `{ job, profile }` → 200 **flach**: `{ improvement { plan, summary, totalRequirements, generatedAt }, analysis { score, keywordCoverage, criticalGaps, summary }, meta: { version: "v1", generatedAt } }`.
- `/apply`: Body `{ profile, selectedRecommendationIds, allRecommendations }` → 200 **Envelope** `{ data: { improvedProfile, appliedCount, appliedRecommendations }, meta: { version: "v1", requestId, timestamp } }`.
- `/reanalyze`: Body `{ job, originalProfile, improvedProfile }` → 200 Envelope `{ data: { before, after, delta }, meta }`.
- `/match-impact`: gleiche Body-Struktur → 200 Envelope `{ data: { before, after, delta, changes }, meta }`.
- Errors überall: 400 `bad_request`, 405 `method`, 500 `internal` (flach `{ error, code }`).

### `GET /api/usage`
- Auth: `x-usage-token` Header oder `Authorization: Bearer` vs. `USAGE_DIAGNOSTICS_TOKEN` (Constant-Time-Compare).
- 200 → Usage-Snapshot (Zähler inkl. Credit-/Job-Source-Zähler). Errors: 401 `unauthorized`, 403 `forbidden` (Endpoint deaktiviert ohne Token-Env), 405 `method`, 500 `internal`.

### `POST /api/cron/digest` (GET ebenfalls erlaubt)
- Auth: **nur** `Authorization: Bearer $CRON_SECRET` im Constant-Time-Vergleich; `x-vercel-cron` wird nicht als Vertrauensgrenze akzeptiert (`api/cron/digest.mjs:56-62`). Fehlt `CRON_SECRET`, antwortet der Handler **503 `missing_config`** (fail-closed, `:125-131`); `tests/api/cron-digest-security.test.mjs` deckt 503 bei fehlendem Secret und 401 für Header-only ab.
- 200 → bei deaktiviertem Digest (`ALERTS_DIGEST_ENABLED !== "true"`) `{ ok: true, paused: true, checked: 0, sent: 0, skipped: 0, errors: 0 }`; sonst `{ ok: true, checked, sent, skipped, errors[] }`. Errors: 400 `bad_request`, 401 `unauthorized`, 405 `method`, 409 `busy`, 503 `missing_config`/`unavailable`, 500 `internal`.

### Analysis API v1 Vertrag (aus dem Code)
- `ANALYSIS_API_ENABLED=true` erforderlich; Secret `ANALYSIS_SERVICE_SECRET`, Consent-Secret `ANALYSIS_CONSENT_SECRET`, Consent-Notice-Version `ANALYSIS_CONSENT_NOTICE_VERSION`; optional Issuer/Audience/Clock-Skew für Service- und Consent-Token (Defaults `ris`, `mays-jobsearch-analysis`, 30 s). Fehlende Konfiguration → `503 analysis_disabled`/`analysis_not_configured`/`consent_not_configured`.
- Service-Token: Header `x-analysis-token` (signiert, Kind `service`, `tenantId`, `userId`, `scopes`); Consent-Token: Header `x-analysis-consent` (Kind `consent`, passende `tenantId`/`userId`, Purpose `analysis`, passende `noticeVersion`). Tenant-/User-Abweichungen im Body → 403 `tenant_mismatch`/`user_mismatch`; fehlender Scope → 403 `forbidden`; fehlende Einwilligung → 403 `consent_required`.
- `cv/parse`: `Content-Type: application/pdf`, Header `x-schema-version: 1`, optional `x-cv-include-personal: true`; max. 4 MiB PDF. `ats/requirements` und `ats/analyze`: JSON max. 64 KiB, Body `{ schemaVersion: 1, job, profile }`. `match`: JSON max. 64 KiB, Body `{ schemaVersion: 1, profile, jobs[] }` (max. 10 Jobs).
- Antworten: Erfolg `{ schemaVersion: 1, requestId, data, warnings }`; Fehler `{ schemaVersion: 1, requestId, error: { code, message } }`; `requestId` kommt aus `x-request-id`/Vercel-Header oder wird erzeugt und zurückgegeben. Analyse-v1 wird derzeit nicht aus dem Browser-Client aufgerufen (Service-to-Service).

### RIS BFF Vertrag (aus dem Code)
- Rewrites setzen genau ein internes Routing-Flag (`__ris_applications`, `__ris_consents`, `__ris_cvs`, `__ris_cv_consents`, `__ris_search_profile_consents`, `__ris_search_profiles`, `__ris_erasure`); direkte Router-Aufrufe werden per `vercel.json`-Redirect auf `/404` umgeleitet; widersprüchliche oder nicht zum Pfad passende Flags → `404` im Router.
- Auth für alle sieben Handler: `Authorization: Bearer <Cognito Access Token>`, JWKS-Verifikation, danach exakte Issuer/Subject-Allowlist (`RIS_TEST_USER_ALLOWLIST`, erweitert um `RIS_TEST_USER_ALLOWLIST_ADDITIONAL`; leere Liste = deny, keine Wildcards).
- Applications: `GET` (Liste/Detail, `action=export|metrics`), `POST` (Create oder `action=status|history|cover-letter`), `PATCH` (Update mit Version), `DELETE` (mit erwarteter Version). QSI-Consent: Create/Update/POST-Aktionen benötigen `RIS_CONSENT_SERVICE_ENABLED=true` und ein gültiges `GRANTED` für `application-storage`; GET/Export/DELETE bleiben nach `WITHDRAWN` verfügbar.
- CVs: `GET` (Liste/Detail, `action=document`), `POST` (Create, `action=upload` nur `application/pdf`, `action=complete`), `PATCH`, `DELETE`.
- Search Profiles: `type=manual|cv|ats`; `cv` braucht `cvId`, `ats` braucht `searchProfileId`; `GET` (Liste/Item), `POST` (Create), `PUT` (Update mit Version), `DELETE`. Die fachliche Consent-/Eigentums-/Versions-/Kapazitätsprüfung liegt beim RIS-Dienst.
- Consents: `GET` Status (`?purpose=`) oder `action=history`; `POST` Grant oder `action=withdraw`; der serverseitige Purpose (`application-storage`, `cv-storage`, `search-profile-storage`) muss mit dem Client-Purpose übereinstimmen. Notice-Version/Textmapping kommen aus den serverseitigen Environment-Variablen und Textmodulen; DRAFT-Texte werden nicht als freigegeben behandelt. `application-storage` und `cv-storage` verlangen Art.-9-Kategorien; `search-profile-storage` nicht.
- Account Erasure: ausschließlich `POST`, Weiterleitung an `POST /v1/partner/me/erasure` über die bestehende Partner-Grenze; kein zweiter Löschpfad und keine lokale Löschung.
- Fehler-/Statusformat der BFF: flaches `{ error, code }`; `503` bei deaktiviertem Flag/fehlender Konfiguration, `401` bei fehlendem/ungültigem Token, `403` bei nicht allowlistetem Nutzer, Upstream-Fehler werden weitergereicht/auf `502` abgebildet.

---

## Frontend Clients — tatsächliche Aufrufe

| Client/Funktion | URL | Methode |
|---|---|---|
| `src/api.ts: fetchJobs` | `/api/jobs` | GET |
| `src/api.ts: fetchMatches` | `/api/match` | POST (+ `x-mj-attempt`) |
| `src/api.ts: fetchJobDetails` | `/api/job-details` | POST |
| `src/api.ts: translateJobDescription` | `/api/job-details` (Body `action: "translate"`, `consent: true`) | POST |
| `src/api.ts: fetchModels` / `fetchModel` | `/api/models` | GET |
| `src/api.ts: createProfile` | `/api/profile` | POST (+ `x-mj-attempt`) |
| `src/api.ts: generateCoverLetter` | `/api/cover-letter` | POST (+ `x-mj-attempt`) |
| `src/api.ts: subscribeAlert` / `unsubscribeAlert` | `/api/alerts` | POST / DELETE |
| `src/api.ts: analyzeATS` | `/api/ats-analysis` | POST (`ai.model`/`ai.language` optional) |
| `src/api.ts: fetchCvImprovement` | **`/api/v1/cv-improvement`** | POST (Routing-Mismatch, siehe unten) |
| `src/api.ts: applyCvImprovement` | **`/api/v1/cv-improvement/apply`** | POST |
| `src/api.ts: reanalyzeCv` | **`/api/v1/cv-improvement/reanalyze`** | POST |
| `src/api.ts: computeMatchImpact` | **`/api/v1/cv-improvement/match-impact`** | POST |
| `src/lib/applications/risRemoteRepository.ts` | `/api/ris/applications` | GET/POST/PATCH/DELETE |
| `src/lib/cvStorageApi.ts` | `/api/ris/cvs` | GET/POST/PATCH/DELETE |
| `src/lib/searchProfilesApi.ts` | `/api/ris/search-profiles` | GET/POST/PUT/DELETE |
| `src/lib/risConsentApi.ts` | `/api/ris/consents`, `/api/ris/cv-consents`, `/api/ris/search-profile-consents` | GET/POST |
| `src/lib/accountErasureApi.ts` | `/api/ris/erasure` | POST |

Client-Fehlerhandling: `ApiError { message, status?, code? }`; Retries nur via `withModelFallback`/Model-Verfügbarkeit. Analyse-v1-Routen haben derzeit keinen Browser-Client.

---

## Documentation Mismatches

| Endpoint / Thema | Dokumentiert | Tatsächlicher Code | Klassifikation | Evidence |
|---|---|---|---|---|
| `/api/v1/cv-improvement*` vs. Routing | `docs/API_CV_IMPROVEMENT.md`: `/api/v1/cv-improvement` | Client ruft `/api/v1/cv-improvement*`; es gibt keine `api/v1/`-Datei und keinen Rewrite in `vercel.json` (Vercel würde 404 liefern); Handler liegt unter `api/cv-improvement.mjs` | DOCUMENTATION-MISMATCH + Vertragsrisiko; **offene Entscheidung** | `src/api.ts:455,485,566,621`; `api/cv-improvement.mjs`; `vercel.json` |
| CV-Improvement-Response | `docs/API_CV_IMPROVEMENT.md`: `{ data, meta }`-Envelope | Standard-Endpoint flach (`{ improvement, analysis, meta }`), nur Sub-Pfade nutzen Envelope | DOCUMENTATION-MISMATCH | `api/cv-improvement.mjs` |
| Legacy-Error-/Response-Format | `API_DOCUMENTATION_STANDARD.md`: `{ error: { code, message, details }, meta: { requestId } }` / `{ data, meta }` | Legacy-Handler flach `{ error: string, code: string }`, überwiegend flache Responses; cv-improvement-Subpfade nutzen Envelope | STANDARD ≠ IST | Legacy-Handler unter `api/` |
| Analysis-v1 existiert | frühere Inventur: „keine versionierten Analyse-Routen/keine OpenAPI-Datei“ | Vier implementierte `/api/analysis/v1/*`-Routen mit Rewrites, Service-Token, Consent-Token, Envelope und `docs/api/openapi-analysis-v1.yaml` | Historische Aussage überholt (dokumentiert) | `vercel.json`; `api/_lib/analysis/*`; `tests/api/analysis-v1-foundation.test.mjs`; OpenAPI-Datei |
| RIS-BFF existiert | frühere Inventur: keine RIS-Routen | Sieben `/api/ris/*`-Routen über `api/ris/router.mjs`, sieben Rewrites, Redirect `/api/ris/router → /404` | Historische Aussage überholt (dokumentiert) | `vercel.json`; `api/ris/router.mjs`; `tests/api/ris-*.test.mjs` |
| Auth pauschal „none“ | alte Inventory: „keine Authentifizierung“ | `/api/usage` Token, `/api/cron/digest` ausschließlich Bearer `CRON_SECRET` fail-closed, `/api/match`/`/api/job-details` Session-Cookie, RIS Bearer + Allowlist, Analysis Service-/Consent-Token | Dokumentation korrigiert | Handler + `api/_lib/ris/config.mjs`; `api/_lib/analysis/security.mjs` |
| OpenAPI / `request_schema.json` | früher: keine OpenAPI-Datei | `docs/api/openapi-analysis-v1.yaml` existiert für Analysis v1; eine vollständige OpenAPI für alle Legacy-/RIS-Routen fehlt weiterhin | Teilweise aufgelöst | Repository-Suche |
| `API_CONTRACT.md` „Current State“ | 12 Function-Dateien, 14 Schnittstellen, keine RIS-/Analysis-Erwähnung | 12 Funktionseinstiege plus 4 Analysis-v1- und 7 RIS-BFF-Rewrite-Routen; Abschnitt ist TARGET-Baseline und nicht aktuelle Inventur | DOKUMENTATIONS-DRIFT | diese Inventur; `git ls-tree`; `vercel.json` |
| Cron-Auth / fehlender Secret | frühere Doku beschrieb `x-vercel-cron`/optional Bearer | Handler prüft nur Bearer `CRON_SECRET`; ohne Secret `503 missing_config` (fail-closed), `x-vercel-cron` wird ignoriert | Dokumentation korrigiert; kein offener Befund | `api/cron/digest.mjs:56-62,125-131`; `tests/api/cron-digest-security.test.mjs:64,75-78` |

Weitere noch nicht implementierte Standardelemente: `X-API-Key`-Auth (nur Standard-Doku), `GET /api/versions` Discovery, `X-API-Version`/Deprecation-Header und einheitliche Envelope-/Fehlerstruktur für alle Legacy- und RIS-Routen. Diese sind **keine** Aussage über die bestehende Analysis-v1-Envelope.

---

## Implemented but documented separately (in dieser Inventur jetzt erfasst)

- `GET /api/alerts` (`{ count }`), `ai.model`/`ai.language` am Legacy-ATS-Endpunkt, Request-Limits (`/api/match` max. 250 Jobs/1 MB; `/api/job-details` max. 10 Slugs/128 KB; Legacy-ATS max. 64 KB/5 Formulierungen).
- Session-Cookie auf `/api/jobs`, `/api/match`, `/api/job-details`; Header `x-mj-attempt` auf `/api/match`, `/api/profile`, `/api/cover-letter`.
- Job-Quellen-Metadaten (`meta.sources`, `meta.sourceCounts`, `meta.sourceDetails`, `meta.sourceReasons`).
- `/api/job-details` Translation-Aktion (`action: "translate"`) mit explizitem Consent und Model-Fallback.
- Vier Analysis-v1-Routen (siehe oben) und sieben RIS-BFF-Routen (siehe oben) inklusive Flags, Auth-Grenzen und bestehender Vertragsdateien.

## Unresolved / Requires Decision

1. **`/api/v1/cv-improvement*` vs. tatsächlichem Routing:** Client ruft `v1`-URLs, Server hat keine `api/v1/`-Dateien und keinen Rewrite. Unit-Tests rufen den Handler direkt. Entscheidung nötig (Routing ergänzen oder Client auf unversioned umstellen) — nicht in dieser Dokumentationswelle behoben.
2. **Cron-Auth ist fail-closed dokumentiert (kein offener Befund):** `/api/cron/digest` akzeptiert nur Bearer `CRON_SECRET`; fehlendes Secret → 503 `missing_config`, `x-vercel-cron` ist keine Vertrauensgrenze; Digest pausiert ohne `ALERTS_DIGEST_ENABLED=true`.
3. **Mehrere Response-Formate koexistieren:** flache Legacy-Antworten, cv-improvement-Subpfad-Envelope, Analysis-v1-Envelope `{ schemaVersion, requestId, data, warnings }` und flache RIS-BFF-Antworten. Einheitlicher API-Standard bleibt offen.
4. **RIS-/Consent-Betriebsflags:** Alle RIS-Routen sind default-off (`..._ENABLED=true` nötig) und verlangen serverseitige Allowlist/Konfiguration. Dokumentierte Präsenz ist keine Aktivierungsfreigabe.
5. **Allgemeine Migration:** `docs/API_MIGRATION_PLAN.md` bleibt Draft; außerhalb dieser Inventur keine Änderungen an Runtime/Proxy/Verträgen.

---

## STANDARD vs. IST (Versioning, §8 des Auftrags)

**STANDARD (docs/API_VERSIONING_STANDARD.md v1.0.0):**
- URL-basierte Major-Versionierung Pflicht: `/api/v1/...`
- Response-Envelope mit `meta.version`, `meta.requestId`
- Header `X-API-Version`, Deprecation-Header/-Meta
- Version Discovery `GET /api/versions`

**IST (Code):**
- Legacy-/UI-Routen unter `/api/*` ohne URL-Version; RIS-BFF unter `/api/ris/*` ohne URL-Version.
- Einzige versionierte Surface ist `POST /api/analysis/v1/*` mit eigenem `schemaVersion`/`requestId`-Envelope, Service-Token, Consent-Token und OpenAPI-Datei; kein vollständiger Standard-Rollout.
- cv-improvement-Subpfade nutzen `{ data, meta }`-Envelope mit `meta.version: "v1"`, der Standard-Endpoint flach.
- Keine `GET /api/versions`-Discovery, keine `X-API-Version`-/Deprecation-Header und kein `X-API-Key`-Standard implementiert.

**DIFFERENZ:** Der allgemeine Standard ist für Legacy-/RIS-Routen nicht eingeführt; Analysis v1 ist eine implementierte, eng begrenzte versionierte Ausnahme. Widersprüche in `API_CV_IMPROVEMENT.md` (Envelope/v1-Pfad) bleiben offen.

---

## Git / History Nachweis

- Aktueller Evidenzstand: `main` / `origin/main` = `5ad627eaaf4287553759372afe8165bd567e2f36` (`v2.17.5`), verifiziert am 2026-12-29.
- Frühere Inventur (`3cd58b8`, 2026-10-02) und frühere `0abbd59`-Notizen (2026-09-25) bleiben in der Git-Historie; ihre Zählungen (z. B. 657 Tests, „keine RIS-/Analysis-Routen“, „keine OpenAPI-Datei“) sind historisch und nicht aktueller Vertragsstand.
- Die Bestätigung, dass RIS-/AWS-/Terraform-Ressourcen nicht Teil dieses Repositorys sind, bleibt unverändert.

---

## Test Coverage (code-basiert, ohne kombinierte Gesamtzahlen)

| Bereich | Dateien |
|---|---|
| Jobs/Sources/Strategie | `tests/api/sources-registry.test.mjs`, `tests/api/apify-actor.test.mjs`, `tests/api/apify-client.test.mjs`, `tests/api/jobspipe-source.test.mjs`, `tests/api/theirstack-source.test.mjs`, `tests/api/greenhouse-source.test.mjs`, `tests/api/adzuna-source.test.mjs`, `tests/api/filter.test.js`, `tests/integration/20-skills-regression.test.mjs`, `tests/integration/cv-to-jobs-e2e.test.mjs` |
| Live (Opt-in, skipped by default) | `tests/api/apify-live.test.mjs` (`APIFY_LIVE_TESTS=1`), `tests/api/sources-live.test.mjs` (`LIVE_API_TESTS=1`), `tests/api/theirstack-live.test.mjs` (`THEIRSTACK_LIVE_TESTS=1`) |
| Match/Profile/Cover-Letter | `tests/api/match-cache.test.mjs`, `tests/api/match-enrich.test.mjs`, `tests/api/profile-no-cache.test.mjs`, `tests/api/cover-letter.test.mjs`, `src/App.test.tsx`, `src/api.test.ts` |
| ATS/Analysis/Translation | `tests/api/ats-analysis.test.js`, `tests/api/ats-extraction.test.js`, `tests/api/ats-model-selection.test.mjs`, `tests/api/analysis-v1-foundation.test.mjs`, `tests/api/cv-parser-parity.test.mjs`, `tests/api/job-details.test.mjs`, `tests/api/detail-enrich.test.mjs`, `tests/api/job-translation.test.js`, `tests/api/jm-ux-50b-translation-integration.test.mjs` |
| CV Improvement | `tests/api/cv-improvement-api.test.mjs`, `tests/api/cv-improvement-module.test.mjs`, `tests/api/cv-improvement-match-impact.test.mjs` |
| RIS BFF/Consent/Erasure | `tests/api/ris-applications.test.mjs`, `tests/api/ris-applications-security.test.mjs`, `tests/api/ris-consents.test.mjs`, `tests/api/ris-cvs.test.mjs`, `tests/api/ris-search-profiles.test.mjs`, `tests/api/ris-account-erasure.test.mjs`, `tests/api/ris-routing.test.mjs`, `tests/api/ris-boundary.test.mjs`, `tests/api/ris-config-separation.test.mjs`, `tests/api/ris-allowlist-additional.test.mjs`, `tests/api/consent-regression-gate.test.mjs` |
| Provider/Quota | `tests/api/providers.test.mjs`, `tests/api/openrouter-provider.test.mjs`, `tests/api/edenai-provider.test.mjs`, `tests/api/quota-429.test.mjs`, `tests/api/budget-month.test.mjs` |
| Safety/Cron | `tests/api/safety-observer.test.mjs`, `tests/api/cron-digest-security.test.mjs`, `tests/api/alerts-containment.test.mjs` |
| Kein eigener API-Test | `/api/alerts` (allein), `/api/usage`, `/api/cover-letter` (nur indirekt), `/api/cron/digest` (Security-Test vorhanden) |

`npm test` (`vitest run`) schließt die Implementierungsdateien `api/**` aus (`vitest.config.ts`); die API-Tests liegen unter `tests/api/` und werden von `npm test` erfasst. Eine aktuelle Gesamtzahl wird hier bewusst nicht genannt: Laufzahlen hängen vom geprüften Commit/Workflow ab und werden nicht aus verschiedenen Läufen kombiniert; belastbare Release-Zahlen stehen im jeweiligen PR-/Release-Evidenznachweis.
