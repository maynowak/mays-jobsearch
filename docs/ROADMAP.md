# Roadmap & Sprint Backlog

This document defines the project phases and the sprint backlog aligned with the project's matching and UX goals. Treat this file as the official development roadmap; all work should align with `docs/AI_CONTEXT.md` and `docs/ARCHITECTURE.md`.

> **Definition of Done:** Seit dem App Version Footer Feature ist der professionelle
> Feature-/Release-Workflow etabliert (`docs/DEVELOPMENT_WORKFLOW.md`) und gilt künftig als
> Definition of Done für größere Features: Feature-Branch → Steps mit Checkpoints → Development
> Live Test → Preview-Abnahme → Merge nach `main` → Production → Branch schließen.

---

## Current release status (2026-12-09)

**Aktueller Release:** `2.12.5` — Production, vollständig (vollständige Stellenbeschreibungen, Lifecycle geschlossen)
**Production-Basis:** `Version 2.12.5 · production · main`
**Nächste Roadmap (unverbindliche Planung):** 2.13.0 SEO-Pilot, 2.14.0 Sequential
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
