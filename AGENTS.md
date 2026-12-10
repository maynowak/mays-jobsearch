# AGENTS.md — May's Job Matcher

Compact, repo-specific guidance for OpenCode sessions. Only keep what changes behavior.

**AI Audit Rule:** Bitte die AI_AUDITLOG.md befolgen. Bei jedem Implementation-/Execution-Gate AI_AUDITLOG.md prüfen, AI-/Privacy-/Data-Flow-Auswirkung bewerten, Execution Log dokumentieren. AI_AUDITLOG.md nur bei tatsächlich erforderlicher Ergänzung ändern.

## Quick commands
- Install: `npm install`
- Frontend dev: `npm run dev` — Vite on http://localhost:5173 (port from `PORT` env)
- Full local stack: `npm i -g vercel && vercel login && vercel dev` — http://localhost:3000, React + serverless functions
- Type-check + build: `npm run build` → `tsc -b && vite build`
- Tests: `npm test` → `vitest run` (jsdom, excludes `api/**`)
- API syntax check: `node --check api/**/*.mjs`
- Production deploy: automatic Git/Vercel main deployment is enabled (`vercel.json`); use manual `vercel --prod --scope maymilly` only after explicit approval and verify the deployed Build SHA.

## Repo structure & boundaries
- Frontend: `src/` React + TypeScript + Vite, entry `src/main.tsx`, root state `src/App.tsx`, API client `src/api.ts`, types `src/types.ts`
- Serverless: `api/**/*.mjs` ESM, `api/_lib/` shared helpers
- Functions maxDuration 60s: `vercel.json:3-5`
- Cron: `/api/cron/digest` daily `0 7 * * *` → `vercel.json:7-12`
- Build identity injected via `buildInfo.ts` into Vite/vitest (`__APP_VERSION__`, `__APP_ENV__`, `__APP_COMMIT_SHA__`, `__APP_BRANCH__`)

## External system boundary — Mays-RIS
- Mays-RIS is a separately operated external service. This repository consumes it only through the documented HTTP contract.
- Never inspect, read, clone, or modify the Mays-RIS repository, AWS account, DynamoDB, Lambda, API Gateway, Cognito, CloudFront/DNS, or its credentials. Never run AWS CLI/SDK calls against RIS.
- The only RIS egress is the server-side BFF under `api/ris/`. No RIS code imports, no RIS database access, no token translation, no shared Cognito mutation.
- `RIS_PARTNER_CREDENTIAL` / `X-Api-Credential` is server-only; never in `VITE_*`, browser bundles, logs, or reports.
- Integration evidence must come from this repository (code, tests, mock server) and the publicly agreed contract. RIS-internal observations are out of scope and must not be used as proof.
- RIS test access requires a server-side issuer+sub allowlist (`RIS_TEST_USER_ALLOWLIST`); empty/missing denies. It is an additional test gate, not a substitute for RIS partner authorization.
- If a task appears to require RIS internals: **STOP** and request a separate, explicit mandate. Do not cross the boundary.

## Architecture quirks
- Provider router: `api/_lib/providers/index.mjs` aggregates free models from OpenRouter (primary) and EdenAI (optional). Provider-level fallback on quota exhaustion only; model-level errors propagate.
- Model selection is locked while search/scoring runs (`ModelSelector` disables during phase).
- CV upload: PDF processed in-browser with `pdfjs-dist`. PDF never uploaded. Text is normalized and hashed via `crypto.subtle` for browser-session profile lists only. There is no server-side CV profile cache; `POST /api/profile` runs the AI profile extraction on every request. The old `cv-profile:` Redis namespace is retired.
- Job sources: modular registry `api/_lib/sources/`. Enabled via `JOB_SOURCE_*_ENABLED`. Default sources: Arbeitnow, Arbeitsagentur via Apify Actor `blackfalcondata~arbeitsagentur-jobs-feed`.
- Apify cache: L1 Redis `job-source:<sourceId>:<query>|<location>` TTL 600s. L2 dataset reuse metadata with time-of-day window: peak 08:00-18:00 Europe/Berlin → reuse `APIFY_DATASET_REFRESH_PEAK_HOURS` default 6h, off-peak default 12h. Refresh only on dataset 404/410.
- Matching pipeline: `/api/jobs` → keyword preselection → max 10 candidates → `/api/match` AI scores. Frontend shows all evaluated candidates paginated; the five best additionally carry why/prepare text; no second request.
- Search parameters `Umkreis` / `Arbeitsmodell` / `Arbeitszeit` filtered server-side best-effort; `radiusKm` geocoded via Nominatim.

## Config & env
All keys server-side only. Key vars:
- AI: `OPENROUTER_API_KEY`, optional `EDENAI_API_KEY`/`EDENAI_DEV_API_KEY`, `EDENAI_ENV`
- Jobs: `APIFY_API_TOKEN`, optional Adzuna/JobsPipe/Theirstack keys
- Cache/alerts: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- Email: `RESEND_API_KEY`, `DIGEST_FROM`, `CRON_SECRET`
- Guards: `OPENROUTER_MONTHLY_MAX_REQUESTS` default 1000, `EDENAI_MONTHLY_MAX_REQUESTS` 200, `APIFY_MONTHLY_MAX_RUNS` 100, `MODEL_FALLBACK_MAX_ATTEMPTS` 3
- Diagnostics: `USAGE_DIAGNOSTICS_TOKEN` protects `GET /api/usage` via `x-usage-token` or `Authorization: Bearer`
`.env` and `.vercel/` are gitignored. Never commit secrets.

## Coding rules
- Frontend: functional components, hooks only, strict TS, no `any`, interfaces for props, single quotes, semicolons. Arrow functions.
- API: ESM `.mjs`, `export default async function handler(req, res)`, friendly errors `{ error, code }`. No new npm deps without approval; prefer global `fetch`.
- Reuse `api/_lib/` helpers. Do not duplicate logic. Follow naming in `src/types.ts`.

## Testing quirks
- Vitest config excludes `api/**`. API tests are not run by `npm test`.
- Setup `vitest.setup.ts` polyfills `DOMMatrix` for `pdfjs-dist`.
- Run single test file: `npx vitest run src/components/Foo.test.tsx`
- CI runs `npm ci`, `npm run build`, `node --check` on all `api/**/*.mjs`, then `npm test -- --run`.

## Development workflow
- Work directly on `main` unless explicitly asked to use a branch.
- Never delete local or remote branches — including already merged ones — without explicit user approval.
- Remove a worktree only after verifying it is clean and fully merged; when in doubt, keep it. A worktree is a second checkout, not a separate copy of the work.
- Keep commits small and clear.
- **Commit each completed step; push once per work package or acceptance phase.** Every push creates one deployment per Vercel project (2 total) and Hobby allows 100 deployments/day — do not push per single commit. History stays complete; intermediate previews are intentionally skipped.
- **Documentation-only branches (`docs/**`, `release-notes/**`) have automatic Vercel deployments disabled** (`vercel.json` → `git.deploymentEnabled`). They must never contain product changes (`src/`, `api/`, config, package files); product work belongs on a feature branch so previews stay available.
- Production deploy is `vercel --prod` from `main` only. Automatic Production deployments on `main` remain enabled for both projects.
- Deployment identity must match: Vercel deployment commit == footer Build SHA. Do not assume Git HEAD equals deployed artifact (batched pushes deploy the pushed head commit).
- Do not add an Ignored Build Step as a quota workaround: it still counts toward deployment limits.

## Error handling & UX specifics
- Job source down → friendly message, no crash.
- Missing/invalid keys → clear "not configured yet" messages.
- OpenRouter daily free quota exhausted → specific message, provider may fallback to EdenAI transparently.
- Model selector shows provider name + model name, accessible listbox with keyboard navigation, flips upward when needed.

## Important files
- `docs/AI_AUDITLOG.md` — mandatory step tamplate auditlog workflow
- `docs/DEVELOPMENT_WORKFLOW.md` — mandatory step workflow
- `docs/templates/` — report templates (SUBAGENT_REPORT_TEMPLATE.md, EXECUTION_LOG_TEMPLATE.md)
- `docs/ARCHITECTURE.md` — system wiring
- `docs/DEPLOYMENT.md` — env vars
- `README.md` — up-to-date feature status and env table

## Report obligation (binding)
- Every agent (commander, all subagents, native and managed runs) returns a structured report: subagents follow `docs/templates/SUBAGENT_REPORT_TEMPLATE.md`, the commander/execution logs follow `docs/templates/EXECUTION_LOG_TEMPLATE.md`.
- Read-only agents must also deliver a structured report, but gain NO additional write permission; the commander persists the returned text.
- Before each relevant follow-up step: update the report, capture actual evidence, secure a recovery point, check the report gate (see `docs/DEVELOPMENT_WORKFLOW.md`).
- Chat history is not a recovery source.
- Subagents must not edit `docs/AI_AUDITLOG.md` (or `docs/AI_AUDITINDEX.md` if present) concurrently; the commander consolidates.
- Terraform checks are NOT_APPLICABLE unless the project contains Terraform.
