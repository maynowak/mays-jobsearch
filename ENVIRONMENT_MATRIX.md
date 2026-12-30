# Vercel Development/Preview Test-Environment Matrix
# ==================================================
# Environment Variable and API Dependencies Matrix
# Historical basis: codebase analysis of mays-job-matcher v2.0.0
# Reconciled status: 2026-12-29 against main 5ad627ea / v2.17.5
# ==================================================
#
# Status note (R-001): This file is a historical environment overview, not an
# exhaustive/current environment-variable inventory or deployment verification.
# Canonical deployment/environment guidance is docs/DEPLOYMENT.md; current
# API/RIS environment requirements are listed in docs/API_INVENTORY.md and
# docs/AUTH_COGNITO.md. No production environment values were read or verified
# in this documentation correction. Secret names below are names only; never
# commit secret values. Section headings duplicated from the original are kept
# as historical structure where harmless; stale endpoint claims are corrected
# in section 7.

# Legend:
# - : Required for basic function
# - : Optional / conditional
# - : Not used in this environment
# - : Secret / sensitive (do not commit)

# Environment: Development (local vim run)
# Environment: Preview (Vercel Preview Deployment)
# Environment: Production (Production Deployment)

## 1. Frontend Environment Variables (Vite/dev server)
- Port configuration: PORT (default 5173)
- NODE_ENV: development | production
- VERCEL_ENV: development | preview | production
- VERCEL_URL: auto-assigned by Vercel
- VERCEL_COMMIT_REF: git ref (branch name)
- VERCEL_COMMIT_SHA: git commit SHA

## 2. Backend/API Variables (server-side only)
- EDENAI_ENV: production | development | (empty for auto-detect)
- EDENAI_API_KEY / EDENAI_DEV_API_KEY: : (secret - Vercel dashboard)
- EDENAI_MODEL : (optional model selection)
- OPENROUTER_API_KEY: : (secret - Vercel dashboard)
- OPENROUTER_ENV : production | development | (empty)
- UPSTASH_REDIS_REST_URL : (optional - Redis for alerts)
- UPSTASH_REDIS_REST_TOKEN : : (secret - Vercel dashboard)
- RESEND_API_KEY : : (secret - email provider)
- DIGEST_FROM : email address format
- CRON_SECRET : : (secret - cron endpoint protection)
- MODEL_FALLBACK_MAX_ATTEMPTS : number (default 3)
- JOB_SOURCE_ARBEITNOW_ENABLED : true/false
- JOB_SOURCE_ARBEITSAGENTUR_ENABLED : true/false
- JOB_SOURCE_GREENHOUSE_ENABLED : true/false
- JOB_SOURCE_GREENHOUSE_BOARDS : comma-separated board tokens (empty = no jobs)
- JOB_SOURCE_ADZUNA_ENABLED : true/false
- ADZUNA_APP_ID / ADZUNA_APP_KEY : (secrets - Vercel dashboard)
- ADZUNA_COUNTRIES : comma-separated country codes (default de)
- JOB_SOURCE_JOOBLE_ENABLED : true/false
- JOOBLE_API_KEY : (secret - Vercel dashboard)
- JOB_SOURCE_THEIRSTACK_ENABLED : true/false
- THEIRSTACK_API_KEY : (secret - Vercel dashboard)
- THEIRSTACK_MONTHLY_MAX_CREDITS : number (default 200)
- THEIRSTACK_MAX_CREDITS_PER_USER : number (default 20)
- PUBLIC_ATS_SOURCES : JSON array (default [])

## 3. Feature Flags / Conditional Variables
- OPENROUTER_ENABLED : true/false
- EDENAI_ENABLED : true/false
- JOB_SOURCE_ARBEITNOW_ENABLED : true/false
- JOB_SOURCE_ARBEITSAGENTUR_ENABLED : true/false
- JOB_SOURCE_GREENHOUSE_ENABLED : true/false
- JOB_SOURCE_ADZUNA_ENABLED : true/false
- JOB_SOURCE_JOOBLE_ENABLED : true/false
- JOB_SOURCE_THEIRSTACK_ENABLED : true/false

## 4. Cost/Usage Guards (optional)
- OPENROUTER_MONTHLY_SOFT_LIMIT_USD : number (USD)
- APIFY_MONTHLY_SOFT_LIMIT_USD : number (USD) (default: 4.0)
- EDENAI_MONTHLY_MAX_REQUESTS : number (default 200)
- APIFY_MONTHLY_MAX_RUNS : number (default 100)
- EDENAI_MONTHLY_MAX_REQUESTS : number (default 200)
- APIFY_MONTHLY_MAX_RUNS : number (default 100)
- EDENAI_MONTHLY_SOFT_LIMIT_USD : number (USD) (default 1.0)
- APIFY_MONTHLY_MAX_RUNS : number (default 100)
- APIFY_DATASET_REFRESH_PEAK_HOURS : number (hours) (default 6)
- APIFY_DATASET_REFRESH_OFFPEAK_HOURS : number (hours) (default 12)
- APIFY_DATASET_REFRESH_TIMEZONE : timezone (default Europe/Berlin)
- APIFY_DATASET_REFRESH_PEAK_START : time (default 08:00)
- APIFY_DATASET_REFRESH_PEAK_END : time (default 18:00)
- OPENROUTER_MONTHLY_MAX_REQUESTS : number (default 1000)
- EDENAI_MONTHLY_MAX_REQUESTS : number (default 200)
- APIFY_MONTHLY_MAX_RUNS : number (default 100)

## 5. Application Configuration
- MODEL_FALLBACK_MAX_ATTEMPTS : number (default 3)
- OPENROUTER_MONTHLY_MAX_REQUESTS : number (default 1000)

## 5. Secrets (NEVER commit these - use Vercel Dashboard)
- OPENROUTER_API_KEY: : : :: : (secret - set via Vercel Dashboard)
- RESEND_API_KEY: : : :: : (secret - set via Vercel Dashboard)
- DIGEST_FROM: : : :: : (secret - set via Vercel Dashboard)
## 6. Optional / Feature Flags
- UPSTASH_REDIS_REST_URL: : : :: : (feature flag - toggle in Vercel or code)
- UPSTASH_REDIS_REST_TOKEN: : : :: : (feature flag - toggle in Vercel or code)
## 7. Development Workflow Notes
- Local development: use .env.local or set vars in terminal
- Vercel Preview: vars set via Vercel Dashboard or vercel CLI
- Production: vars set via Vercel Dashboard (never in code)
- Never commit .env files to git (already gitignored)
- Use .env.example to document required vars for new contributors

## 7. API Endpoints Overview (historisch; korrigiert 2026-12-29)

Die frühere Liste war unvollständig/teilweise falsch. Kanonisch ist
`docs/API_INVENTORY.md`; aktuelle Übersicht:

- `GET /api/jobs` — Jobquellen; benötigt keinen `OPENROUTER_API_KEY` für das Abrufen (optionale KI-Funktionen sind getrennt).
- `POST /api/match`, `POST /api/cover-letter`, `POST /api/profile` — AI/Provider-Router; benötigen konfigurierte Provider-Keys (z. B. `OPENROUTER_API_KEY`/`EDENAI_API_KEY`), aber keine Produktionswerte in dieser Matrix.
- `GET /api/models` — Modellkatalog; der frühere Pfad `/api/model` existiert nicht mehr.
- `POST /api/job-details`, `POST /api/ats-analysis`, `POST /api/cv-improvement` — Jobdetails/Übersetzung und ATS/CV-Analyse.
- `GET /api/alerts`, `POST /api/alerts`, `DELETE /api/alerts` — Alerts; `GET /api/cron/digest`/`POST /api/cron/digest` — Cron-Digest, **nur** Bearer `CRON_SECRET` (fehlend → `503 missing_config`, fail-closed; `x-vercel-cron` keine Vertrauensgrenze, pausiert ohne `ALERTS_DIGEST_ENABLED=true`).
- `GET /api/usage` — Token-geschützt (`USAGE_DIAGNOSTICS_TOKEN`).
- `POST /api/analysis/v1/{cv/parse,ats/requirements,ats/analyze,match}` — Analysis-v1 mit Service-/Consent-Token.
- `GET/POST/PATCH/DELETE/PUT` unter `/api/ris/*` — RIS-BFF (Applications, CVs, Search-Profiles, Consents, Erasure), **default-off** je `*_ENABLED=true` und serverseitige Allowlist; RIS ist externes Repository.
- SPA-Rewrites (`/search`, `/cv-builder/workspace`, `/profil`, `/anmelden`, `/registrieren`, `/auth/callback`, `/email-bestaetigen`, `/landingspage2`) sind keine API-Endpunkte.

Keine Runtime- oder Env-Änderung durch diese Doku-Korrektur.

