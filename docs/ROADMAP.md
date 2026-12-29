# Roadmap & Sprint Backlog

This document defines the project phases and the sprint backlog aligned with the project's matching and UX goals. Treat this file as the official development roadmap; all work should align with `docs/AI_CONTEXT.md` and `docs/ARCHITECTURE.md`.

> **Definition of Done:** Seit dem App Version Footer Feature ist der professionelle
> Feature-/Release-Workflow etabliert (`docs/DEVELOPMENT_WORKFLOW.md`) und gilt künftig als
> Definition of Done für größere Features: Feature-Branch → Steps mit Checkpoints → Development
> Live Test → Preview-Abnahme → Merge nach `main` → Production → Branch schließen.

---

## Current release status (2026-12-29) — reconciled

- **Verified production baseline:** `Version 2.17.5 · production · main · 5ad627e`
- **Main:** `5ad627eaaf4287553759372afe8165bd567e2f36` (unchanged; merge PR #185)
- **Release:** signed tag `v2.17.5` → release commit `98e7c0791a98cb0b1207b56a063d57679e5816a2`; ledger entry `rel-2026-12-24-2-17-5` status `released`/`releaseApproval: approved`
- **Evidence boundary:** production identity is the Wave B verified `2.17.5` / `5ad627e` bundle on both production hosts (2026-12-27); no fresh production check or deployment was performed for this documentation reconciliation.

### Completed and production-verified

| Area | Status | Verified scope / boundary |
| --- | --- | --- |
| Job search, job details, matching display, responsive search & session watchlist | `PRODUCTION_VERIFIED` | Released line; live bundle identity `2.17.5` / `5ad627e`; no fresh runtime E2E in this docs pass. |
| ATS matching quality / requirements coverage | `PRODUCTION_VERIFIED` | PR #19 merged; current production bundle includes the ATS labels; historical report status remains dated evidence. |
| CV workspace — core CV builder/editor, PDF import/parser/mapping, PDF export, session save | `PRODUCTION_VERIFIED` | Released CV workflow; session-first browser processing and PDF export. |
| Application management — overview/filtering, MOCEF application import/export, Career summary | `PRODUCTION_VERIFIED` | Released application workflow and Career/MOCEF surfaces. |
| MOCEF Career Intelligence / Career Dashboard / Exchange Engine | `PRODUCTION_VERIFIED` | Released Career/MOCEF functionality; filled-production-data QA remains `NOT_VERIFIED` (see Career/MOCEF docs); local/preview boundaries remain documented separately. |
| Consent & privacy center, public legal pages, consent gates | `PRODUCTION_VERIFIED` | Released surfaces; fresh production grant/withdraw/regrant E2E remains `NOT_VERIFIED`. |
| SEO public contract, targeted keyword content (D02), public pages & legal pages | `PRODUCTION_VERIFIED` | 2.17.0 D02 content on existing public URLs; automated SEO phases B–G are not active. |

### Merged, awaiting production verification / boundaries

| Area | Status | Boundary |
| --- | --- | --- |
| CV builder generated PDF → RIS storage (`/api/ris/cvs`) | `MERGED_NOT_PRODUCTION_VERIFIED` | Merge labels are on main/production; real RIS live E2E and formal generated-PDF privacy confirmation remain open. |
| Application remote RIS writes / cover-letter attachment on remote applications | `MERGED_NOT_PRODUCTION_VERIFIED` | Remote/session repositories are on main; remote mutation boundaries and live verification limits apply. |
| Account management / "Mein Konto" self-service UI | `MERGED_NOT_PRODUCTION_VERIFIED` | UI exists on main/production; authenticated production password/account flows remain unverified. |
| Account erasure — opt-in UI + BFF `/api/ris/erasure` | `MERGED_NOT_PRODUCTION_VERIFIED` | Default-off/allowlist-gated; do not present as generally active or as complete physical erasure. |
| Tab-local session continuity / logout & identity reset | `MERGED_NOT_PRODUCTION_VERIFIED` | Code is on main; production identity flows remain subject to documented evidence boundaries. |

### Active implementation / review

| Area | Status | Evidence / next boundary |
| --- | --- | --- |
| HR workspace / HR Intelligence | `IMPLEMENTED_LOCAL` | Branch `feature/agent-jm-hr-workspace-settings-01` at `758b519c` (PR #186 Draft, not merged); local HR worktree/report state preserved; no HR runtime/API/storage activation or production claim. |
| Documentation Lifecycle Wave A–F resume | `IMPLEMENTED_LOCAL` / `REVIEW_BLOCKED` | PR #187 Draft at `cb8a32c9` plus local reconciliation edits; independent review remains blocked; publication and Owner acceptance pending. |
| Structured CV durable profiles (03C UI + BFF + RIS backend) | `PREVIEW_VERIFIED` | Preview release-gate branch evidence; not merged into `main`; production activation blocked by consent/legal gates. |
| Remote-MOCEF target contract | `PLANNED` | Target contract only; no remote endpoint enabled. |
| Marketing / SEO phases B–G | `PLANNED` | Planning/measurement documents only; no automated monitoring or indexing claims verified here. |
| Design-system living specification | `PARTIAL` / `NOT_VERIFIED` debt | 19/19 historical items reconciled in `MAYS-JM-DOC-DESIGN-SYSTEM-RECONCILIATION.md`; unresolved debt stays in `MAYS-JM-DOC-DESIGN-DEBT-REGISTER.md`; no CSS/runtime changes. |

### MOCEF Selective Apply — target scope (`PLANNED`)

**TARGET_SCOPE — `PLANNED`:** user-controlled selective data processing for
MOCEF: import analysis and preview, categorization and conflict identification,
individual change proposals, individual user acceptance/modification/rejection,
and authorized individual persistence of confirmed changes through existing
authorized data-processing and persistence functions; no automatic mass
persistence into RIS. This is a product target only; no implementation
commitment, version or delivery date is promised.

**CURRENT_IMPLEMENTATION_STATUS:** Remote MOCEF Apply `BLOCKED`; Remote MOCEF
Writes `BLOCKED`; selective MOCEF persistence into RIS `NOT_VERIFIED` /
`PLANNED`; existing authorized individual BFF/RIS operations unchanged; no
general RIS write restriction introduced. See `docs/ARCHITECTURE.md`
`MOCEF Selective Apply — target scope (PLANNED)`.

### Blocked / unresolved dependencies

| Area | Status | Blocker / decision |
| --- | --- | --- |
| Remote-MOCEF-Apply enablement | `BLOCKED` | Policy-blocked; remote mass-import/apply remains disabled by design. |
| Account erasure — full physical deletion / export / retention & server contract | `BLOCKED` | Server/contract/legal boundary open; no physical purge or universal deletion guarantee. |
| Fresh production consent mutation E2E | `NOT_VERIFIED` | No authenticated production test identity in existing evidence; access/owner decision required. |
| Independent combined review | `REVIEW_BLOCKED` | No qualified independent reviewer available without a separate Owner decision; see PR/mission report. |
| Licensing wording conflict (`README.md` / Legal review) | Owner + Legal decision | Prepared wording is non-binding and unapplied; AGPL-3.0-only rights and legal files preserved unchanged. |
| Security/privacy residuals | `UNKNOWN` / legal review | Remote at-rest encryption, deployed TLS and cross-user isolation remain `UNKNOWN`; Security-and-Privacy claims and legal decisions remain open. |

### Superseded / historical

The 2.17.5 and earlier release line is historical evidence; old release reports, design reports, screenshots, audit logs and governance-dependent artifacts stay at their existing paths as logical archive material. No historical report is rewritten, relocated or deleted. The 2.17.5 verified release supersedes the stale `2.12.5` and `2.2.0` "current" claims in this roadmap's historical sections.

### Documentation maintenance and design debt

- Canonical documentation governance: [`docs/DOCUMENTATION_LIFECYCLE.md`](DOCUMENTATION_LIFECYCLE.md).
- Logical archive navigation/register: [`docs/DOCUMENTATION_ARCHIVE_REGISTER.md`](DOCUMENTATION_ARCHIVE_REGISTER.md).
- Design-system living specification: [`docs/DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md); reconciliation and debt register: `MAYS-JM-DOC-DESIGN-SYSTEM-RECONCILIATION.md`, `MAYS-JM-DOC-DESIGN-DEBT-REGISTER.md`.
- Planned roadmap items remain planned; no release date or version number is promised beyond verified evidence.

## Historical release status (2026-12-09)

**Aktueller Release (damals):** `2.12.5` — Production, vollständig (vollständige Stellenbeschreibungen, Lifecycle geschlossen)
**Production-Basis (damals):** `Version 2.12.5 · production · main`
**Historische nächste Planung:** 2.13.0 SEO-Pilot, 2.14.0 Sequential
Application Workflow, 2.15.0 Career Dashboard Intelligence, 2.16.0 Personal
Career Knowledge; danach Career XRepo Intelligence ohne Versionsnummer.

## Historical release status (2026-11-25)

**Production-Basis:** `df1fe01983487b6badcc29653a3f8474f10a5938`
(`Version 2.2.0 · production · main`)

### Abgeschlossen und production-verifiziert

| Paket | Nachweis |
| --- | --- |
| Application Save UX | Speichermodusabhängige Erfolgsmeldung, Recovery-E2E |
| Application Edit + eigenes Anschreiben | Dirty-State-Dialog, Tab-/Bewerbungswechsel, eigener Text ohne KI, Versionen unverändert |
| Profile Layout Consistency | Stabile Profil-Shell, breitere Applications-Arbeitsfläche, 8 Viewports |
| CV Import Expanded View | Expand/Collapse mit Radar, unabhängiger Screenshot-Modus |
| CV Editor Expanded View | Acht Abschnitte, Radar + Turbo-Hände, Validierungsfokus, Screenshot-Modus |
| Consolidated UX Release | PR #66, Merge `df1fe01`; 2.113 Vitest PASS / 5 skipped; CodeQL/Build PASS; 42 Production-Smoke-Checks; beide Vercel-Projekte READY |

### Offene Arbeitspakete

1. **`JM-APPLICATION-RESILIENCE-AND-RECOVERY-01` — P1** — geplant; eigenständige Architektur für modulare Fehlerbehandlung, sicheren Navigationskontext, Workspace-Recovery, Draft Protection und Auth Return-To. Nicht Teil des MOCEF-Hotfixes.
2. **`JM-COVER-LETTER-MODEL-FAILURE-SESSION-UX-01`** — geplant; resiliente
   Session-UX bei Modellfehlern in der Anschreibenerstellung. Noch keine
   Implementierung in diesem Release.
3. **`JM-JOB-APPLICATION-MATCHING-01`** — geplant; Bewerbungen und
   Stellenangebote sinnvoll zusammenführen. Noch keine Implementierung.
4. **`JM-APPLICATION-LOADING-STATE-01`** — geplant; Ladezustand in der
   Bewerbungsverwaltung. Noch keine Implementierung.
5. **CV-Builder Legacy E2E Maintenance** — `cv-builder-workflow-02a` erwartet
   den alten Buttontext „Lebenslauf speichern“ statt „Entwurf übernehmen“ und
   schlägt bereits auf der vorherigen Main-Basis fehl. Minimale
   Testkorrektur; keine Produktänderung.

> Die folgenden Abschnitte sind der historisch gewachsene Backlog. Sie bleiben
> als Nachweis erhalten und werden nicht rückwirkend umgeschrieben.

---

## Project Phases (Stand 2026-10-02)

- **Version 1.0 — Core Matching**: live jobs, keyword/city filter, AI scoring, top-5 cards.
- **Version 1.1 — Model Transparency**: show the model in use under the search button.
- **Version 1.2 — Match to Application**: multi-city, AI cover-letter generator, daily digest alerts.
- **Version 1.3 — Polish**: bug fixes and refinement.
- **Version 2.0 — Release**: real email delivery active, accessibility audit, saved profiles.
- **Seit 2026-08-16 zusätzlich DONE** (Reports): Job-Source-Registry (Arbeitnow, Greenhouse, Adzuna, **JobsPipe** statt Jooble, Theirstack, Public-ATS, Apify-Arbeitsagentur), ehrliches `enabled()` + Quellengründe in UI, Credit-/Run-Guards + Usage, Nominatim-Geocoding + `deriveWorkMode`, Pool-Cap-50, CV-Workflows (Upload/UX-01–12, ATS-Analyse, CV-Improvement, Skill-Bestätigung), Provider-Router OpenRouter↔EdenAI + präzises Fallback, L1-Caches, Model-Lock während Suche.

---

## Current Sprint Status

## Sprint 1.0 Core Matching

✅ Completed

- ✅ Arbeitnow job fetch
- ✅ keyword + city filtering
- ✅ AI scoring (top 5 with why + prepare question)
- ✅ friendly error handling
- ✅ Vercel deployment

---

## Sprint 1.1 Model Transparency

✅ Completed

- ✅ `GET /api/model`
- ✅ model line under the search button

---

## Sprint 1.2 Match to Application

✅ Completed

- ✅ multi-city search (`Berlin, München, Hamburg`) + Umkreis/Arbeitsmodell/Arbeitszeit (`radiusKm`, `workMode`, `employmentType`)
- ✅ AI cover-letter generator (`/api/cover-letter` + modal + download)
- ✅ daily digest alerts (`/api/alerts`, `/api/cron/digest`)
- ✅ CV-Profil aus Upload (`/api/profile`), dynamischer Modellkatalog (`/api/models`) + Provider-Router OpenRouter↔EdenAI
- ✅ project documentation (`docs/`)

---

## Sprint 1.3 Polish

✅ Completed

- ✅ modal no longer opens on page load (`[hidden]` fix)

---

## Sprint 2.0 Release

🚧 In Progress

- Activate `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` on Vercel.
- Activate `RESEND_API_KEY` + `DIGEST_FROM` (verified Resend domain).
- Verify a real digest email delivery end-to-end.
- Final accessibility audit.
- Add candidate profile persistence.
- (Code-seitig implementiert, nur per Keys zu aktivieren: `/api/alerts` + `/api/cron/digest` + Redis/Resend-Cache.)

## Sprint 2.1 Automation & Tracking

🟡 Planned (CV-Teilpakete daraus bereits DONE: CV-Improvement, ATS-Analyse, `CvProfileResult`/`CvGoalSelection`/`CvAnonymizationChoice` — siehe Reports CV-IMPROVEMENT-02/03)

- Auto-drafted application packages (letter + CV placeholder + pre-filled checklist).
- Application tracker with follow-up reminders.
- Email verification on alert signup.

---

## Sprint 2.2 Model Availability / Health Check

🟡 Planned (Backlog-Hinweis aus Feature „AI Matching Timeout & Fallback“, Abschluss 2026-08-16)

Hintergrund: Der Production-AI-Live-Test (Step 9) zeigte, dass der Modellkatalog verfügbare
Modelle listet, ein Modell beim tatsächlichen Request aber temporär mit `model_unavailable`
antworten kann.

Idee:

- UI lädt sofort; Availability-Prüfung läuft im Hintergrund.
- Ergebnis wird gecacht; Model-Combobox zeigt danach den tatsächlichen Modellstatus.
- Nicht bei jedem Seitenaufruf alle Modelle einzeln anfragen.
- Free-Modelle bevorzugen bzw. Kosten kontrollieren; keine unnötigen Provider-Requests, keine
  künstliche Last.
- Während einer laufenden Matching-Suche ist die Model-Combobox deaktiviert
  (Seitenaufbau → UI sofort verfügbar → Background Availability Check → Modellstatus aktualisieren;
  Suche startet → Combobox deaktivieren → Matching läuft → fertig → Combobox wieder aktivieren).
  ✅ Combobox-Lock umgesetzt (Start-Button-Runner + Model-Lock, Commit `ec08f80`); Background-Check + Caching weiter offen.

Hinweis: Kein Bestandteil des abgeschlossenen Timeout-Features; separat von `main` als neuer
Feature-/Analyse-Branch umzusetzen.

---

## Notes

- Follow the rules in `docs/PROJECT_RULES.md` and `docs/AI_CONTEXT.md`.
- Keep serverless functions dependency-free.
- After each sprint update, summarize modified files in `docs/CHANGELOG.md` and verify endpoints.

---

## MAYS-UI-S5 — Dashboard-V2 work packages (planning complete)

Status: **PLANNED — documentation only; no feature logic or persistence added**.
Dashboard-V2 remains a DEV/preview foundation and `/profil` remains unchanged.

| ID | Work package | Priority | Gate |
|---|---|---:|---|
| S5.1 | Mein Profil: claims, editable application fields, validation/feedback | P1 | ownership/write contract; e-mail separate |
| S5.2 | Lebenslauf: reuse upload, browser processing, consent and status UI | P1 | privacy/retention and API contract |
| S5.3 | Bewerbungen: list/detail/filter/status tracker | P3 | new authenticated data model/API first |
| S5.4 | Job-Präferenzen: reuse `Profile`/SearchForm without duplicate storage | P2 | transient/CV/account precedence |
| S5.5 | Einstellungen: language first; unsupported account functions explicit | P2 | storage scope; API-key decision open |

### S5.2-A — CV dashboard integration

✅ **Implemented locally; DEV preview only**

- `DashboardV2CvSection` reuses the existing `CvDocumentList`,
  `CvProfilesOverlay`, parser `CvDocument.skills` and hash-scoped
  `cvProfileStore`.
- CV navigation is enabled in the supplied Dashboard-V2 previews; selection is
  exclusive and dependent search/ATS selectors are reset on CV change.
- No new parser, consent, model request, API, durable storage or `/profil`
  replacement was added.
- Two-hash isolation and no-analysis-on-selection tests are in
  `src/components/DashboardV2CvSection.test.tsx`; real Cognito E2E remains
  NOT VERIFIED.
- Report: `docs/reports/19-01-MAYS-UI-S5.2-A-CV-DASHBOARD.md`.

### S5.2-A-R1 — repeated CV upload

✅ **Implemented; Chromium verified; Firefox runtime unavailable**

- `CvDocumentList` now uses one stable hidden file input for empty and
  add-more states; invalid nested input/button markup was removed.
- Existing append, ten-CV limit, validation, cancellation and value-reset
  behavior remains intact.
- Regression coverage verifies first upload, second upload and same-input
  re-selection. Chromium covered add, switch, remove, cancel and re-add with
  synthetic PDFs. Firefox launch failed in the environment and remains
  NOT VERIFIED.
- Report: `docs/reports/20-01-MAYS-UI-S5.2-A-R1-WEITERER-CV-UPLOAD.md`.

### S5.2-A-R2 — Dashboard CV workflow dialog

✅ **Implemented; Chromium verified; Firefox NOT VERIFIED**

- Dashboard-V2 early returns now render the existing CV workflow portal, so
  consent/model/processing steps are visible instead of leaving only a scroll
  lock active.
- Existing focus management, portal stacking, internal dialog scrolling,
  consent boundary and scroll-lock cleanup are reused.
- Dashboard-only duplicate inline CV lists are suppressed while a dialog is
  active; `/search` behavior remains unchanged.
- Report: `docs/reports/21-01-MAYS-UI-S5.2-A-R2-CV-WORKFLOW-DIALOG.md`.

Recommended order: S5.1 → S5.4 → S5.5 → S5.2 → S5.3. Independent contract
investigations may run in parallel; one integrator owns the shared types,
i18n, states and privacy wording. Detailed scope, classifications, acceptance
criteria, tests, estimates and follow-up prompts are in
`docs/reports/18-01-MAYS-UI-S5-FACHBEREICHE-ARBEITSPAKETE.md`.
