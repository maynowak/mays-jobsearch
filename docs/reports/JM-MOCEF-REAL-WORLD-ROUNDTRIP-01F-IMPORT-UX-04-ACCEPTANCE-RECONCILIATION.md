# JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-04 — Acceptance Reconciliation: Contract Matrix, 31-Create Real-World Roundtrip, 31/100/1.000 Stress & Session-Mode Contract

| Field | Value |
| --- | --- |
| Task ID | `JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-04-ACCEPTANCE-RECONCILIATION` |
| Status | **LOCAL SIGNED CHECKPOINT READY — OWNER APPROVAL PENDING — NO PUSH / NO PREVIEW / NO MERGE / NO VERSION CHANGE / NO PRODUCTION MUTATION** |
| Branch / base | `feature/jm-mocef-import-ux-04`; reconciled on signed base `ebe74146095db0ea7f2cc38349c9a6f49e134280` |
| Version / release | `2.17.0` unchanged; `TARGET_VERSION=2.17.1_PROPOSED` / `RELEASE_IMPACT=PATCH_PROPOSED` not applied |
| PR / remote | PR #175 remote remains `946bc91f136f0565b133e3b13a5ff765a77fb218`; `origin/main` remains `75606740e528e5ba16b4533fe35e2df4df23efb1`; no push/update/merge/deploy |
| Commander / Implementer | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214) |
| Preferred Reviewer / Visual | `opencode-go/claude-haiku-5-5` (Claude Haiku 5.5), read-only reviewer/visual sessions |
| Cost | `ALLOW_PAID=true` (profile) / `ALLOW_EXTRA_BILLING=false`; no extra billing requested; model cost UNKNOWN |

## 1. Reconciliation Scope and Evidence Rules

- Reconciles the existing UX-04 local signed checkpoint against the current P0–P5 mission without rebuilding the workspace, repeating a prior preview, changing version/release state, adding persistent storage, or touching consent/security gates.
- The original UX-04 implementation report already contained broad positive test/review/visual evidence. This reconciliation adds the missing contract-level proof, fixes only the confirmed P2/P3 product gaps, and re-runs the required gates on the final code.
- Source basis: `U01–U15` are the established UX-03 base contract from `docs/reports/JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-03-TOP-WORKSPACE-AND-EXPORT-IMPORT-DISCOVERABILITY.md`. A separate original `U16–U30`/`R-UX04-01–20` specification file was not present in the worktree; those 15 user items and 20 risk/security items are therefore mapped transparently and normatively from the current mission P1–P3/P5 and retained UX-04 contracts, without inventing extra product requirements.
- Status vocabulary: **PASS** (concrete code/test/browser evidence), **PARTIAL**, **FAIL**, **NOT_VERIFIED**. Missing report evidence alone is not treated as a product defect; the implementation and real browser were checked first.
- No personal owner data; all fixtures are explicitly synthetic, local Chromium uses safe-mocked `/api/**` except static `/api/_lib/**`, and no production credentials are used.

## 2. Complete Contract Matrix — U01–U30

| ID | Contract (normative wording) | Status | Concrete evidence |
| --- | --- | --- | --- |
| U01/U02 | MOCEF workspace positioned directly after `.applications-areas` navigation and before new-application/career/management sections. | **PASS** | `src/components/ApplicationsSection.tsx`, `MocefExchangeWorkspace.tsx`; `MocefImportUx03.test.tsx`; current visual shots `r1-*-workspace-hint.png` show workspace bar directly below area navigation. |
| U03 | Workspace collapsed by default; opens only by explicit click/area navigation; `?mocef=` deep link and `#mocef-workspace` behavior preserved. | **PASS** | `MocefExchangeWorkspace.tsx` (`hidden={!open}`, route/open request handling); `MocefImportUx03.test.tsx`; P1/P3 browser opened workspace explicitly, no auto-open/apply. |
| U04 | Exactly one `#mocef-workspace`/`.mocef-workspace` instance, no bottom duplicate. | **PASS** | `ApplicationsSection.tsx` renders one `MocefExchangeWorkspace`; `MocefImportUx03.test.tsx`. |
| U05 | IDs/hash, area jump/focus/scroll, Dashboard quick link, `?tab=applications&mocef=...`, `mocefSel` preserved. | **PASS** | `ApplicationsSection`/`MocefExchangeWorkspace` route logic; `MocefImportUx03.test.tsx`; P1 browser area navigation reached 63-app list and imported title (`p1-after-apply-navigation.png`). |
| U06 | Export/Import equal two-option switch with icons, labels, hints, selected state, 44px+ targets; desktop/tablet two columns, mobile stacked. | **PASS** | `MocefExchangeWorkspace.tsx` switch markup; CSS contracts in `MocefImportUx03.test.tsx`; current DE/EN 1440/768/390 screenshots (`r1-*`). |
| U07 | Export area contains compact import strip/action `Datei importieren` switching to Import tab/focus; no automatic picker. | **PASS** | `MocefExchangeWorkspace.tsx` export status/import action; `MocefImportUx03.test.tsx`; browser export→import flow. |
| U08 | Successful export stores `lastExport` in memory and renders inline `[data-export-status]` with file name/size and `Datei wieder importieren`; failures show no success. | **PASS** | `MocefExchangeWorkspace.tsx`; `MocefImportUx03.test.tsx`; P1 browser used `[data-export-status]`/`Datei wieder importieren` and received summary export. |
| U09 | Export changes no tab, scroll, focus or route; inline status only. | **PASS** | `MocefImportUx03.test.tsx`; current browser P1 export remained on Export tab until explicit navigation and route contained no payload. |
| U10 | Existing `ExchangeImportDialog` + cross-area handoff preserved; raw Markdown collapsed by default. | **PASS** | `ExchangeImportDialog.tsx`; `ExchangeImportDialog` tests; browser P1 asserted dialog `rawOpen:false` and explicit action `Im MOCEF-Arbeitsbereich prüfen`. |
| U11 | Normal import file opens matching preview only after explicit dialog action; `Datei wieder importieren` explicitly loads export into comparison/preview/template hint; never auto-apply. | **PASS** | `MocefExchangeWorkspace.tsx` `readFile`/`parseAndPreview`/`reimportExport`; `MocefImportUx03.test.tsx`; P1 browser imported changes, then reimported summary as read-only unchanged portfolio. |
| U12 | `ExchangeImportDialog` raw `<details>` default closed (test + browser). | **PASS** | `ExchangeImportDialog.tsx`; `ExchangeImportDialog` tests; P1 browser `dlg1.rawOpen === false`. |
| U13 | Export selection, select-all, optional-data checkboxes, tab and last-export status survive tab/collapse/reopen/area switch; personal optional groups default excluded. | **PASS** | `MocefExchangeWorkspace.tsx` state/selection; `MocefImportUx03.test.tsx`, privacy/export tests; P1 checked `Freitextnotizen` only explicitly to verify notes, default full export excluded notes. |
| U14 | Collapse/area-change preserves tab/selection/options/import text/preview/workflow/status without confirm/reset; legacy discard paths remain separate. | **PASS** | `MocefExchangeWorkspace.tsx` `collapseRequest`/`openRequest`; `MocefImportUx03.test.tsx`; current browser P1 tab switch kept preview; raw reset occurs only on new preview/apply/reset as designed. |
| U15 | DE/EN + desktop 1440/tablet 768/mobile 390 verified, no overflow, complete labels/actions. | **PASS** | Browser 38/38 PASS; current `r1-*` screenshots DE/EN 1440/768/390; Nemo PASS-WITH-NOTES, no overflow/clipping. |
| U16 | Real 31-create dataset: 31 unique job IDs, 31 employers, 31 notes, 29 notes with date text, 9 locations, no structured `applicationDate`/`status` fields; synthetic only. | **PASS** | Fixture `/tmp/opencode/jm-mocef-import-ux-04-reconciliation/files/31-create-dataset.md`; browser JSON check: count 31, uniqueJobs 31, uniqueEmployers 31, notes 31, datedNotes 29, locations 9, structuredDate false, structuredStatus false; imported after-apply checks 31/31/31/29/9/no applicationDate/draft. |
| U17 | 31-new preview shows `Neu: 31` and stock 32→63 while actual repository stays 32 before confirmation. | **PASS** | Browser acceptance `P1 preview` overview/pills, `BEFORE_APPLY_COUNT 32` summary export; P1 pre-apply screenshot. |
| U18 | Explicit confirmation + atomic Apply creates 31 applications; final stock 63, drafts 34, submitted 8, interviews 4, open follow-ups 5. | **PASS** | Browser `P1 success message` (`31 neu, 0 aktualisiert, 0 unverändert · Bestand 32 → 63`); full export 63/summary statuses draft 34, submitted 8, interview 4, offer 2, rejected 8, feedback 4, withdrawn 3, openFollow 5; 0 writes/errors. |
| U19 | Repeating identical 31-create import yields 31 Duplicate conflicts, Apply blocked, stock remains 63. | **PASS** | Browser `P1 repeat identical import` (`Duplikat: 31`, readiness `Import blockiert`, `Bestand: 63 (unverändert; Import blockiert)`, conflict list 31, Apply disabled after checkbox); summary export after duplicates 63. |
| U20 | Export + re-import unchanged portfolio is read-only and performs no Apply. | **PASS** | Browser `P1 export + unchanged portfolio re-import read-only` (`Unveränderter MOCEF-Export`; no `.mocef-preview`; portfolio note); prior UX-04 portfolio tests preserved. |
| U21 | At 31, 100 and 1.000 applications: MOCEF workspace bounded; preview has independent scroll region; confirm/action bar reachable. | **PASS** | Browser acceptance P2: workspace height 1309px at 31/100/1000; export selection 216px client/2042–65996px scroll/auto; preview list client 420px, scroll 3092px, overflow auto; sticky actions in viewport at all three stocks; MOCEF preview card height 735px (31 valid) / bounded. |
| U22 | Conflict list equally bounded/scrollable at 31, 100 and 1.000 stock; count/groups/actions remain reachable and Apply blocked. | **PASS** | Browser P2 conflict matrix at stock 31/100/1000: list clientHeight 360px, scrollHeight 4673px, overflow auto; 31 conflict items; sticky actions inViewport true; Apply disabled; `p2-stock-1000-conflicts.png`. |
| U23 | Raw Markdown text stays collapsed after file mapping/action/reimport while manual editing remains available via explicit open. | **PASS** | Browser P1 `rawDetails.exists:true, open:false` after file assignment/import; `MocefImportUx04.test.tsx` raw-details default/reset/manual-entry contracts; `MocefImportUx03.test.tsx` manual dialog flow preserved. |
| U24 | Stock before/after is explicitly understandable, including blocked/unchanged state. | **PASS** | Preview `mocef.preview.stock.ready/blocked`; browser overview `Bestand: 32 → 63` and `Bestand: 63 (unverändert; Import blockiert)`; stock 31/100/1000 matrix 31→62, 100→131, 1000→1031. |
| U25 | Missing structured status/date fields are understandably labeled (draft default; absent application date not invented). | **PASS** | Overview hint `Neue Bewerbungen starten als Entwurf (Status „draft“); ohne Bewerbungsdatum in der Datei bleibt das Bewerbungsdatum leer.`; expanded create details show `Status: Entwurf` and `Bewerbungsdatum: nicht angegeben`; browser P1 plus `MocefImportUx04.test.tsx` DE/EN tests. |
| U26 | Success message shows actual import numbers (created/updated/unchanged and stock before→after). | **PASS** | Success status text `… 31 neu, 0 aktualisiert, 0 unverändert · Bestand 32 → 63.` from real returned applied items; P1 browser and `MocefImportUx04.test.tsx`; Demo/Guest 1/0/0 32→33/0→1 verified. |
| U27 | Navigation to imported applications is verified after apply. | **PASS** | P1 browser clicked Applications area; 63 `.applications-list__item` entries; imported title `Synthetische UX-04 Rolle 01` present; screenshot `p1-after-apply-navigation.png`. |
| U28 | Existing batch/schema/file-size limits respected; no limit increase; partial files allowed where needed. | **PASS** | `src/lib/mocef/types.ts` limit 100 unchanged; browser 100-create file accepted/bounded; 101-create rejected with `Das MOCEF-Dokument entspricht nicht dem v1-Schema.`; no preview/action, prior 100 preview unchanged, 0 writes; parser tests 100/101 cover boundary. |
| U29 | Session contract across Demo, Guest/Session, authenticated Session and Remote/RIS modes: draft/preview vs confirmed applications separated; real reload for Demo and Guest; harness/contract tests for others; portfolio read-only; no auto restore; no new persistence; understandable hints. | **PASS** | P3 browser: Demo reload keeps 32 demo apps/imported app absent; Guest reload returns logged-out/0 list/imported app absent; Auth-Session harness reload makes same file `Neu: 1` again (not duplicate, proves reset); Remote preview/apply blocked and tests confirm no writes; storage marker false in all modes; new `.mocef-workspace__storage-note` hints session vs remote verified in browser/tests; `MocefSessionContinuity.test.tsx`. |
| U30 | Demo timestamp deviations in `createdAt`, `updatedAt`, `followUp.completedAt` investigated and invariants covered. | **PASS** | `demoData.test.ts` fixed reference invariants: 32 apps, createdAt≤updatedAt≤reference, no future dates, completed follow-ups after dueOn/createdAt, open follow-ups without completedAt, applicationDate not after updatedAt; browser dynamic-import probe at fixed 2026-12-21T09:30Z returned `anomalies: []`. Observation documented: date-only fields use UTC calendar days while timestamp fields preserve reference time-of-day; deterministic/consistent, no product defect. |

## 3. Complete Risk / Security Matrix — R-UX04-01–20

| ID | Risk / contract | Status | Evidence |
| --- | --- | --- | --- |
| R-UX04-01 | No automatic Apply/consent/submission; explicit confirmation and explicit dialog action required. | **PASS** | `MocefExchangeWorkspace.tsx` confirmation gate/Apply; browser P1 Apply disabled until checkbox; `MocefImportUx04.test.tsx`, Exchange tests; no auto-apply paths. |
| R-UX04-02 | Portfolio stays read-only; comparison/reimport never mutates applications. | **PASS** | Browser P1 unchanged portfolio reimport; `.mocef-portfolio` read-only note; existing portfolio/roundtrip tests. |
| R-UX04-03 | No partial apply or ignore-conflict; conflicts block the whole import. | **PASS** | `preview.ts` `canApply`/`isBlockingPreview`/`applyMocefImport`; P1 duplicate preview Apply disabled even after checkbox; `MocefImportUx04` conflicts tests. |
| R-UX04-04 | Atomic apply + stale fingerprint/version revalidation; no partial writes. | **PASS** | `sessionRepository.runBatch` private clone commits only after callback success; `preview.ts` revalidates inside `runBatch`; 101/failure tests; full suite. |
| R-UX04-05 | Remote-MOCEF-Apply stays blocked; no remote writes or workflow bypass. | **PASS** | `preview.ts` remote `blocked`/`canApply:false`; `MocefSessionContinuity.test.tsx` remote zero-write tests; `remoteSessionRepository` has no `runBatch`; warning once. |
| R-UX04-06 | No new durable MOCEF persistence/storage; URL retains only navigation metadata (`mocef`/`mocefSel`); no PII in storage/URL. | **PASS** | Storage marker false in P3 Demo/Guest browser reloads; `MocefSessionContinuity.test.tsx` route/storage assertions; no `setItem`/IndexedDB/fetch in MOCEF code added. |
| R-UX04-07 | Reload/remount is fail-closed: draft/preview/workflow reset; no automatic restore or stale Apply. | **PASS** | Real browser Demo/Guest reload: raw/preview absent/reset; Auth harness reload same file New again; unit fail-closed remount tests; route only reopens UI, not payload. |
| R-UX04-08 | Session vs confirmed application persistence is not conflated across modes. | **PASS** | Session repository (Demo/Guest/Auth harness) resets both imported draft and confirmed session apps on reload; Remote server-backed repository persists server-side by contract while MOCEF remote apply remains blocked; P3 matrix and tests. |
| R-UX04-09 | Users receive clear hints about session-only drafts/confirmed session data and reload behavior. | **PASS** | New `.mocef-workspace__storage-note` session/remote text visible in browser P3 + tests; ApplicationsSection session note retained; visual PASS-WITH-NOTES (12px LOW note). |
| R-UX04-10 | Unchanged consent regression gate remains green (R01–R20, 67 markers, 26 files/267 tests, 6 Playwright scenarios/148 checks). | **PASS** | `npm run test:consent-regression` PASS: 26 files / 267 tests, 20 R-IDs / 67 markers, 6 Playwright scenarios / 148 checks, 0 failures; no consent/security files modified. |
| R-UX04-11 | G1/G4/G9 identity, consent and repository binding contracts preserved. | **PASS** | Diff scope limited to MOCEF workspace/preview/tests/i18n/styles; `MocefSessionContinuity` repository/identity invalidation tests; consent gate result below; no G1/G4/G9 code changes. |
| R-UX04-12 | No automatic submission/consent; per-operation submission confirmation in workflow remains fail-closed. | **PASS** | `preview.ts` `mocef_confirmation_required` and `MocefWorkflowPanel`/binding tests preserve explicit per-op confirmation; Reviewer-02 confirmed fail-closed, no write; F1 pre-existing UI readiness note documented as non-blocker. |
| R-UX04-13 | Optional personal export fields remain default-excluded; opt-in required. | **PASS** | `MocefExchangeWorkspace` selection defaults; browser P1 explicitly checked `Freitextnotizen` to inspect notes; existing privacy/export-selection tests in full suite. |
| R-UX04-14 | Conflict reports read-only, no sensitive payload/notes/contact/salary/operation values; per-conflict/bulk contract preserved. | **PASS** | Unchanged `buildConflictReport`/`conflictReportInputFor`; prior UX-04 real Chromium parsed 3 reports; privacy tests/full suite; P1 conflict preview no writes. |
| R-UX04-15 | Batch/schema/file-size limits unchanged; no silent limit increase. | **PASS** | `types.ts` max operations 100 unchanged; 100 accepted; 101 rejected at parser/schema; P2 browser and `parser.test.ts`; no limit constants edited. |
| R-UX04-16 | DE/EN localization, responsive 1440/768/390 and contrast/readability do not regress. | **PASS** | 38/38 browser; current 10 responsive/EN screenshots; Nemo PASS-WITH-NOTES, no visual blocker; only LOW notes (12px hint, hidden scrollbar/no explicit cue, optional heading wrap, hover color observation). |
| R-UX04-17 | Accessibility/focus/44px targets remain usable for new raw details, bounded lists and sticky actions. | **PASS** | Summary/details and sticky action CSS contract tests; existing 44px/focus rules; browser action reachable/visible; Nemo estimates touch targets sufficient; keyboard/focus coverage in full suite. |
| R-UX04-18 | Preview/conflict height is bounded; independent scroll and reachable action bar without content loss. | **PASS** | Measured 420px/360px lists, 3092px/4673px/9992px scroll heights, sticky inViewport true; `overscroll-behavior:contain` intentional independent-scroll note (LOW, page scroll available outside list). |
| R-UX04-19 | `LOCAL_FIRST=true`, no push/preview/merge/deploy/version change/Production mutation. | **PASS** | Branch untouched remote; `package.json` version 2.17.0; no Vite preview/public server left running; only local files/tests/screenshots; Owner approval stop. |
| R-UX04-20 | Regression/build/report/audit/release gates green and prior UX-03/UX-04 features preserved. | **PASS** | Final serial suite **359 files PASS / 3 skipped (362); 4305 tests PASS / 5 skipped (4310); 0 failures; 792.45 s**; build PASS; consent gate PASS; report-index/audit/release:verify gates PASS after docs/index update; prior UX-03/UX-04 focused suites included in full suite. |

## 4. P1 — Real-World 31-Create Browser Acceptance

Fixture: `/tmp/opencode/jm-mocef-import-ux-04-reconciliation/files/31-create-dataset.md` (`mays.application-exchange`, schemaVersion 1, `kind: changes`), generated synthetic only:
- 31 operations with unique `ux04-31-job-01…31`, 31 unique synthetic employers, 31 notes, 29 notes containing date text, 9 distinct locations, no `applicationDate`/`status` in operation inputs.
- Local Chromium harness: `tests/e2e/jm-career-workspace-01j-harness.html?lang=de&tab=applications` (synthetic 32 demo applications; deterministic safe `/api/**` mocks; no credentials).
- Result: **38/38 PASS**, 0 API writes, 0 page errors. Log `/tmp/opencode/mocef-ux04-reconciliation-acceptance.log`; JSON `/tmp/opencode/jm-mocef-import-ux-04-reconciliation/acceptance-results.json`.

Sequence verified:
1. Import via `ExchangeImportDialog` (valid changes; raw dialog collapsed; explicit workspace action); preview `Bereit zur Bestätigung`, `31 wirksame Änderungen · 0 Blocker`, `Neu: 31`, `Bestand: 32 → 63`, create-defaults hint.
2. Before confirmation export summary = **32** applications (no write); explicit checkbox enables Apply.
3. Apply succeeds: success status includes `31 neu, 0 aktualisiert, 0 unverändert · Bestand 32 → 63`.
4. Full export with explicit notes opt-in = **63** total; statuses draft 34, submitted 8, interview 4, offer 2, rejected 8, feedback 4, withdrawn 3; open follow-ups 5; imported 31 unique jobs/employers/notes, 29 dated notes, 9 locations, no structured `applicationDate`, all draft.
5. Navigation to Applications area lists 63 items and the imported title.
6. Repeat identical 31-create import: `Duplikat: 31`, readiness `Import blockiert`, `Bestand: 63 (unverändert; Import blockiert)`, 31 bounded conflicts, Apply stays disabled even after confirmation checkbox; export remains 63.
7. Export + unchanged portfolio reimport: `Unveränderter MOCEF-Export`, no preview/apply.
8. During entire P1 flow: `writes: []`, `errors: []`.

## 5. P2 — Compact UI / Stress Acceptance (31, 100, 1.000)

Measured in real Chromium against `tests/e2e/jm-career-cockpit-01l-harness.html?count=31|100|1000` with safe `/api/**` mocks; all 0 API writes/errors.

| Stock applications | MOCEF workspace height (export tab) | Export selection scroll | Preview list (31 creates) | Conflict list (31 duplicates) | Sticky actions |
| --- | --- | --- | --- | --- | --- |
| 31 | 1309 px | client 216 / scroll 2042 px / auto | client 420 / scroll 3092 px / auto; stock 31→62 | client 360 / scroll 4673 px / auto; blocked | inViewport true |
| 100 | 1309 px | client 216 / scroll 6596 px / auto | client 420 / scroll 3092 px / auto; stock 100→131 | client 360 / scroll 4673 px / auto; blocked | inViewport true |
| 1.000 | 1309 px | client 216 / scroll 65996 px / auto | client 420 / scroll 3092 px / auto; stock 1000→1031 | client 360 / scroll 4673 px / auto; blocked | inViewport true |

Additional P2 evidence:
- 100-operation `100-create-stress.md`: accepted, `Neu: 100`, preview list client 420 px / scroll 9992 px / auto, sticky actions inViewport true, stock 100→200; screenshot `p2-100-items-bounded.png`.
- 101-operation `101-create-limit-check.md`: parser returns invalid `Das MOCEF-Dokument entspricht nicht dem v1-Schema.`; no new preview/action; prior 100-item preview remained unchanged; 0 writes; existing limit 100 untouched.
- Raw Markdown after file mapping/import: `.mocef-import__raw` exists with `open:false`; manually accessible via summary; tested DE/EN.
- Defaults hint + per-create details show draft status and missing application date; success counts and before/after stock are explicit; navigation to imported applications verified.
- Before the P2 corrections, the same 31-item list measured 3092 px preview and 4673 px conflict list with actions far below viewport—this was the confirmed contract gap corrected in this reconciliation.

## 6. P3 — Session Contract Across Modes & Demo Timestamps

| Mode / surface | Real browser or contract evidence | Draft / preview on reload | Confirmed application behavior | Storage / persistence finding |
| --- | --- | --- | --- | --- |
| Demo (real main app) | Chromium `/` → Demo CTA → Bewerbungen → import 1-create → Apply → reload `/profil?tab=applications` | Reset: raw/preview absent/empty, explicit session hint visible | 32 demo applications restored; imported app absent; list 32 | Storage marker `UX04-SESSION-MARKER`/`mays.application-exchange` false; Demo re-seeds synthetic demo data; no automatic restore |
| Guest / Session repository (real main app) | Chromium anonymous `/profil?tab=applications` → import 1-create → Apply → reload | Reset: raw/preview absent/empty; hint visible | Logged-out view; 0 applications; imported app absent | No marker in session/local storage; session repo is in-memory and resets on reload |
| Authenticated Session mode | `jm-career-workspace-01j-harness` (synthetic authenticated/session repository) import → Apply → reload → re-import same file | Reset; re-import yields `Neu: 1`, not duplicate | Seed 32 restored; prior imported app gone (same file New again) | Session repository recreated per mount; no new persistence |
| Remote / RIS repository | `remoteSessionRepository` contract + `MocefSessionContinuity.test.tsx` remote zero-write tests | Preview marked remote/blocked; `canApply` false; remote `runBatch` absent | Remote confirmed applications are server-backed by existing repository contract; MOCEF remote mass import never writes | No new storage; MOCEF draft stays session-local; remote apply block preserved |

- **Model separation**: import draft/preview and confirmed session applications are both in-memory in Demo/Guest/Auth Session and both reset on reload, whereas Remote confirmed applications belong to the server repository by existing contract and remain unreachable for MOCEF mass apply. The UI now states this distinction in the workspace hint instead of claiming only import drafts reset.
- **Portfolio** remains read-only (P1 unchanged portfolio reimport; no Apply).
- **No automatic recovery/new persistence** was introduced; `sessionRecovery`, `tabSession`, `sessionRepository` and storage keys are unchanged.
- **Demo timestamps**: fixed-reference unit test and browser module probe found no chronological anomalies across 32 demo applications. Observation recorded: `createdAt`/`updatedAt`/`followUp.completedAt` preserve the reference time-of-day, while date-only fields such as `dueOn`/`applicationDate` use UTC calendar days; values are deterministic and internally ordered, so no demoData code change was required.

## 7. Targeted Corrections and Quality Gates

### Implemented corrections (only confirmed P2/P3 gaps)
- `src/lib/mocef/preview.ts`: expose `beforeCount`/`afterCount` (stock before/after) without changing atomic/fingerprint/blocking rules.
- `src/components/MocefExchangeWorkspace.tsx`: bounded-preview stock line and blocked-stock wording; create-default status/date labels; actual import counts in success status; controlled default-closed raw Markdown `<details>` reset on file mapping/reimport/reset; session/remote storage hint; sticky action bar.
- `src/styles.css`: preview list `max-height:min(420px,55vh)` and conflict list `min(360px,48vh)` with independent overflow/overscroll containment; sticky actions; mobile bounds 300px; disclosure/touch/focus styles retained.
- `src/i18n.tsx`: DE/EN keys for stock, defaults, import counts, session/remote hints, raw details.
- Tests: `MocefImportUx04.test.tsx`, `MocefSessionContinuity.test.tsx`, `demoData.test.ts`, `exchange.test.ts`, `parser.test.ts`.

No consent, workflow, API, version, package/lock, store, or repository persistence files were modified. No automatic apply/consent/submission or Remote-MOCEF-Apply relaxation.

### Final gate evidence
| Gate | Result |
| --- | --- |
| Focused tests after fixes | **PASS — 324 tests** (`MocefImportUx04`, `MocefSessionContinuity`, exchange/binding/privacy/workflow/presentation/ApplicationsSection/i18n/demoData/limits`), developer report |
| Full serial suite | **PASS — 359 test files passed / 3 skipped (362); 4305 tests passed / 5 skipped (4310); 0 failures; 792.45 s** (`npm test -- --maxWorkers=1`; initial run's only failure was expected new-report `report-index` drift before docs/index registration; final clean rerun after registration PASS) |
| Build | **PASS** (`npm run build` / `tsc -b && vite build`, exit 0; only existing chunk-size warnings) |
| Browser acceptance (31-stock roundtrip + 31/100/1000 stress + Demo/Guest/Auth session) | **PASS — 38/38**, 0 API writes/errors; `/tmp/opencode/mocef-ux04-reconciliation-acceptance.log`, `acceptance-results.json`; screenshots `/tmp/opencode/jm-mocef-import-ux-04-reconciliation/screenshots/` |
| Unchanged consent regression gate | **PASS** (`npm run test:consent-regression`, exit 0): 26 files / 267 tests, 20 R-IDs / 67 markers, 6 Playwright scenarios / 148 checks, 0 failures |
| `git diff --check` | **PASS** (exit 0) |
| Report/audit/release verification | **PASS** — `report-index.test.mjs` 30/30; `release:index --write` validation PASS (regressions=0); `audit:index` 875 entries/822 linked/0 orphans; `audit:check` 0 new findings; `release:verify` **6/6 PASS** |

## 8. Independent Review and Nemo Visual Acceptance

- **Independent Review 1 (`reviewer-01`, Claude Haiku 5.5, read-only, PASS-WITH-NOTES):** no blocker; confirmed before/after count logic, fingerprint binding, fail-closed raw details, sticky/scroll CSS and 38/38 evidence. Finding F1 (MEDIUM, not blocker): submission-only preview can show Ready while `applyMocefImport` requires per-operation `confirmedOperationIds` and throws `mocef_confirmation_required` before `runBatch` (no write). Commander verified via `git show ebe74146` that this behavior already existed unchanged at base (pre-existing, not introduced by reconciliation); dedicated per-operation workflow confirmation remains available and security stays fail-closed. Other LOW notes: static create-default wording, overscroll containment, success detail tied to localized message. Missing test/atomicity coverage from Review 1 was addressed in Review 2.
- **Independent Review 2 (`reviewer-02`, Claude Haiku 5.5, read-only, second review, PASS-WITH-NOTES):** read all five changed test files, `sessionRepository.runBatch` rollback-by-private-clone, `remoteSessionRepository` block, and `preview.ts`; confirmed real repository-spy/state tests (not surface mocks), atomicity/fail-closed behavior, no new persistence/consent/limit/remote relaxation, and evidence consistency. Confirmed F1 is not a reconciliation blocker (pre-existing fail-closed UI note). Noted LOW: CSS guards are regex contracts with real pixel proof from browser; batch clone starts with empty idempotency map but duplicate-by-job check covers it and has no persistence effect; G4/G9 were not independently re-derived from repo in reviewer scope but no consent files changed and gate runs unchanged.
- **Nemo Visual Acceptance (`visual-reviewer`, Claude Haiku 5.5, read-only, PASS-WITH-NOTES):** all DE/EN desktop 1440/tablet 768/mobile 390 screenshots reviewed; no visual blocker. Confirmed raw/details collapsed, stock/defaults/pills visible, bounded preview/conflict lists, sticky actions reachable and not obscuring content, mobile no overflow/clipping, touch/focus acceptable, conflict groups/actions visible. LOW notes only: link color for one item observed dark vs teal likely hover/focus (cause UNKNOWN), no visible scrollbar cue in bounded lists (scroll function verified), session hint ~12px at lower readability edge, optional-data heading wraps with slight vertical offset. These are non-blocking and do not change the contract; no further product correction required for acceptance.
- **Model change verification:** Commander/Implementer/Developer `opencode-go/deepseek-v4.1-flash`; Reviewers/Visual `opencode-go/claude-haiku-5-5` (preferred reviewer, different model family); native subagent runs are unmanaged/read-only; cost UNKNOWN, no extra billing.

## 9. DID / DONE / OPEN / BLOCKED

**DID**
- Verified exact local head/base `ebe74146`, branch `feature/jm-mocef-import-ux-04`, version `2.17.0`, remote PR #175 `946bc91f` and `origin/main` `75606740` unchanged.
- Ran real Chromium 31-create roundtrip + 31/100/1.000 stress + Demo/Guest/Auth session reload acceptance; fixed only confirmed P2/P3 gaps.
- Obtained two independent read-only reviews and independent visual acceptance; mapped all U01–U30 and R-UX04-01–20 with code/test/browser evidence.

**DONE**
- P1, P2, P3, P4 product corrections and tests complete.
- 38/38 browser acceptance PASS, 0 API writes/errors; 324 focused tests + build PASS; demo timestamp investigation complete.
- Full suite, consent gate, audit/report/release verification and signed local checkpoint completed in this reconciliation (see gate table/checkpoint).

**OPEN**
- Owner review/approval of the local signed checkpoint; no push/PR update/merge/preview/deploy.
- LOW non-blocking visual/review observations (scrollbar cue, 12px session hint, optional heading wrap, hover color cause UNKNOWN, overscroll containment, F1 pre-existing fail-closed readiness wording).
- Pre-existing product/security backlog remains unchanged: A04 original file `MISSING`; G3 duplicate-by-job/idempotency and G2/G5–G8 separately open; Remote-MOCEF-Apply blocked; no Production live acceptance of integrated MOCEF changes; `2.17.1_PROPOSED` release preparation not performed.
- PR #175 release classification blocker remains expected/honest: changelog entry for PR #175 is missing; no version/changelog/ledger preparation applied in this task.

**BLOCKED**
- Push/preview/PR update, merge, release/tag/deploy/Production mutation are intentionally blocked pending explicit Owner approval; nothing in this task bypassed that gate.

**LOCAL SIGNED CHECKPOINT READY — STOP FOR OWNER APPROVAL.**
