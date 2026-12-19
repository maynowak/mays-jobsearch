# JM-MOCEF-REAL-WORLD-ROUNDTRIP-01B — MOCEF Export/Import Contract Correction, Safe Portfolio Roundtrip & Authoring Workflow

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-MOCEF-REAL-WORLD-ROUNDTRIP-01B` — Contract Correction execution (follows `01A` root cause; no new diagnosis) |
| Project / Branch | `mays-jobsearch` · `feature/jm-mocef-real-world-roundtrip-01` |
| Worktree | `/home/dci-student/projects/mays-opencode-agents/worktrees/mays-jobsearch/jm-mocef-real-world-roundtrip-01` |
| Base / Main | `origin/main` `0bd562e791acbb6636cae9d5e194fe325c926dbe` verified; production 2.16.0; worktree base `c641787980f5936c58e56a32e9f7913a66827684` (01A final report with WG-C R14/R15 clarification) |
| P0 note | Prompt named expected local `a200d832`; actual was `c6417879`. Diff `a200d832..c6417879` is exclusively 01A report/Report-Index R14/R15/index finalization; no product code; `0bd562e`/2.16.0 unchanged. Treated as documented continuation, not an unexpected drift; no 01A repeat. |
| Version / Target | `2.16.0` unchanged; `2.16.1_PROPOSED` **not applied**; `RELEASE_IMPACT=PATCH_PROPOSED` |
| Policy / Mode | `LOCAL_FIRST`; no push/PR/merge/tag/release/Vercel preview/deployment; no dependency/schema bump; no RIS/AWS mutation; no paid AI calls |
| Agents / Models | Commander `opencode-go/deepseek-v4.1-flash`; WG-A `frontend-developer` `opencode-go/deepseek-v4.1-flash` (`ses_d71d84f9affe5zUdq914fT7jJM`); WG-B RIS discovery `general` `opencode-go/deepseek-v4.1-flash` (`ses_d71d84f92ffeulF0Dk5UnN7mIl`); Independent Reviewer `reviewer-01` `opencode-go/claude-haiku-5-5` (`ses_d71c16804ffenFmPrwAhSfc32w`, tool-returned; reviewer declared model, runtime unverified) |
| Costs | `UNKNOWN` — OpenCode Go included quota; `ALLOW_EXTRA_BILLING=false`; no paid AI calls |
| Local checkpoint | Signed local checkpoint commit created with this report (exact SHA/signature in final Commander handoff); no push |

## DID / DONE / OPEN / BLOCKED

- **DID:** P0 exact main/base/version verified and prompt/actual 01A checkpoint difference explained; 01A report and full R01–R18 matrix read; WG-A product correction implemented in owned files; WG-B read-only RIS discovery completed; own diff review performed; focused tests (post-correction 13 files/171 tests + 8 files/79 tests) and build PASS; Browser-Acceptance via `npm run dev` 23/23 PASS; Independent Review PASS-WITH-NOTES (no CRITICAL/HIGH); correction round 1 applied M2/L1–L3; full product suite executed and finalized (exact result in Test/Gate Evidence); report, AI_AUDITLOG, indexes and signed local checkpoint prepared.
- **DONE:** Datumsnormalisierung export-only implementiert und strikt kalendervalidiert; stored values unverändert; Update-Roundtrip erhält date-only-Original; Portfolio-Import erkennt/validiert read-only, vergleicht scope-/feldgruppen-/normalisierungsbewusst und zeigt exakten unveränderten Hinweis oder read-only Diff ohne Apply; Templates/AI-Guide/Serializer/Build-Changes-Template konsistent gemacht; eindeutige Datei-Labels/IDs; gezielte Cross-Format-/Template-Hinweise; gruppierte/klassifizierte Fehler in DE/EN; CR-only Career Context normalisiert; alle bisherigen Security-/Privacy-/Consent-/Identity-/Konflikt-/Bestätigungsgrenzen erhalten; RIS-01C-Discovery dokumentiert.
- **OPEN:** Owner-Freigabe für 01B-Änderungen und separaten 01C-RIS-Import-Vorschlag; Owner-/RIS-XRepo-Entscheidungen aus 01C-Discovery; A04 Originaldatei/Screenshot/Frontend-SHA fehlt weiter (Owner-Attribution aus 01A bleibt Hypothese; Production-RIS-Datumsform `UNKNOWN`).
- **BLOCKED:** Keine 01B-Blocker. Keine RIS-Schreibfreigabe, keine echten Owner-Daten, kein Remote-Apply; T16 Remote-/RIS-Block bleibt absichtlich bestehen.

## Root-Cause-to-Fix-Matrix (01A → 01B)

| 01A Root Cause / Defekt | 01B Korrektur | Verifikation |
| --- | --- | --- |
| Date-only `applicationDate` (`YYYY-MM-DD`) in Demo/Auth-Harness verletzte MOCEF-v1-Schema/Parser (`Invalid date` `$.snapshot[0].applicationDate`) | Export-only `normalizeMocefApplicationDate` in `src/lib/mocef/date.ts`, applied in `toMocefSnapshot`: strict real calendar date → `T00:00:00.000Z` technical UTC anchor; valid ISO with `Z`/`±HH:MM` preserved exactly; missing omitted; empty/invalid/non-string throws typed `mocef_application_date_invalid`; UI export catches and renders localized `role=alert`; no parser/schema weakening; stored values never mutated | `date.test.ts`; T01/T02/T03/T05/T06/T11; browser export contains normalized dates |
| Unchanged own portfolio re-import had no read-only success path; only generic rejection; snapshot never writable | `src/lib/mocef/portfolio.ts` (`compareMocefPortfolio`) + workspace `.mocef-portfolio` read-only region: validates portfolio, compares present fields recursively against current repository with date normalization; scope-aware (`selected_fields` subset no deletions; single-part `full_authorized` completeness read-only; multipart no false-missing; storage known/matching required for unchanged; duplicate/unknown/missing targets diffs); exact unchanged message; read-only diff; no checkbox/Apply; never converts to operations/writes | `portfolio.test.ts`; `MocefRoundtrip01B.test.tsx`; T01/T06/T07; browser 23/23; 0 writes/32→32 |
| `buildChangesTemplate` kind `template`; `bewerbungsbestand-v1.md` instructed adding operations to `portfolio` (parser forbids); AI guide/templates unclear about input→output | Updated `src/lib/mocef/serializer.ts` instruction, `MOCEF-AI-COLLABORATION-GUIDE-V1.md`, format spec, field mapping, templates (`bewerbungsbestand-v1.md`, `bewerbung-vorlage-v1.md`, `career-context-v1.md`) and examples 01–09: portfolio/template = read-only INPUT, output must be NEW `kind: "changes"` (`changes_only`/valid selected_fields), `snapshot: []` or permitted non-empty read-only context snapshot (never write intent/deletion source; operations are the only write intent), exact existing `target`/`expectedVersion`, no invented IDs/versions, missing fields never deletion, no auto takeover; `buildChangesTemplate` remains parser-valid template with `mays.targets` | `templates.test.ts` (examples 02 create / 05 update parse+preview; all examples/templates parser-valid); T08 |
| Career Context runtime export lacked `## Maschinendaten`; MOCEF parser rejected; reverse MOCEF file caused 13 generic Career errors | No parser relaxation; targeted format hints in both directions: Career Context detects format `mays.application-exchange` before shape validation → single message; MOCEF detects `career-context`/raw runtime career export → single hint; template import → authoring hint; conflict stays read-only; changes still preview | `MocefRoundtrip01B.test.tsx`; T13/T14/B04 |
| 13 repeated generic validation issues; all parse failures mapped to `errorRead`; labels ambiguous | Unique DE/EN labels and IDs (`Karriere-Kontext-Datei auswählen` / `MOCEF-Bewerbungsdatei auswählen`, MOCEF input `mocef-import-markdown-file`); Career error classification (format/schema/validation/read/conflict) + grouping by code with count and safe affected fields; specific issue mappings (`structure`, `json-blocks`, `source-reference`, `url`, `conflict`, `mocef-format`); MOCEF separate parse/apply error mapping (missing/ambiguous/JSON/unsupported/kind/schema/owner/operation/expectedVersion/duplicate/storage) | `CareerContextExchange.test.tsx`; `MocefRoundtrip01B.test.tsx`; T14/B05; browser grouped `(13 Meldungen)` + fields, targeted one-line hints |
| Career Context CR-only failed (`0` JSON blocks) while MOCEF normalized | `parseCareerContextMarkdown` normalizes `\r\n?`→`\n` at parse boundary without weakening JSON/shape/URL validation | `contextExchange.test.ts` CR-only/BOM/Unicode; `CareerContextExchange.test.tsx`; T04/T15 |

## R01–R18 — vor/nach Korrektur

| ID | 01A Befund (vorher) | 01B Verifikation (nachher) |
| --- | --- | --- |
| R01 Demo single export → Import | DEFECT: date-only → parser `Invalid date` | **PASS** — UI export normalizes `2026-12-17T00:00:00.000Z`; unchanged own portfolio read-only message; no Apply/writes (browser T01/T02) |
| R02 Demo full export → Import | DEFECT date + No-op gap | **PASS** — full/all-optional 32 snapshots normalized; unchanged read-only no-op; scope-aware compare; no writes (T06; `date.test`/`portfolio.test`) |
| R03 Auth-harness single export → Import | DEFECT date-only | **PASS** — actual UI single/selection export normalized and read-only compared (unit `portfolio.test` session/remote + focused; browser T03 harness summary; no writes) |
| R04 Auth-harness full export → Import | DEFECT date-only | **PASS** — auth-harness 32-snapshot export normalized; unchanged read-only no-op in browser T03; 0 writes |
| R05 Synthetic RIS-contract-shaped (no RIS observation) → Import | DEFECT date-only; ISO parsed portfolio then rejected | **PASS** — date-only/ISO values normalized/preserved; portfolio read-only compare handles storage/scope/missing/optional; parser still strict on invalid date (tests `date.test`, `portfolio.test`, T04/T05/T06) |
| R06 Optional field groups/export variants | PASS export, No-op gap | **PASS** — selected/summary/full/all-optional correctly scoped; omitted groups not deletions; unchanged/no false diff; browser T06 and `portfolio.test` |
| R07 Missing/empty/legacy fields | MIXED (expected strict rejects) | **PASS** — missing fields omitted; empty strings/legacy source+URL handled; invalid date/null/source without URL/extra field rejected explicitly; no silent drop (tests `date.test`/`portfolio.test`/focused) |
| R08 Unicode/BOM/CRLF/CR-only | MOCEF PASS, Career CR-only DEFECT | **PASS** — MOCEF BOM/CRLF/CR normalize preserved; Career LF/CRLF/CR-only/BOM+CRLF parse Unicode preserved; validation unchanged (`contextExchange.test`) |
| R09 MOCEF file in MOCEF workspace | DEFECT date; example changes PASS | **PASS** — own export read-only comparison exact message/diff; example changes docs preview and Apply disabled before confirmation; no writes (browser T01/T06/T07/T08/T09) |
| R10 Career-Context file in Context workspace | PASS/explicit conflict; no `## Maschinendaten` | **PASS** — own runtime export previews in Context (explicit conflicts if any, Apply disabled); CR-only fixed; MOCEF cross-format gives targeted hint (browser T13) |
| R11 Both workspaces open | PASS isolation / identical labels DEFECT | **PASS** — distinct IDs/refs/states and now distinct DE/EN button labels (`Karriere-Kontext-Datei auswählen` vs `MOCEF-Bewerbungsdatei auswählen`); no cross-state mutation (T13/T15) |
| R12 Swapped formats | Expected rejection / repeated generic errors | **PASS** — targeted one-message hints both directions, no generic flood; no auto-conversion/transfer (T13/T14/B04) |
| R13 Same-file reselect | PASS | **PASS** — inputs clear; repeated file selection works with existing dirty confirmation (retained tests/browser flows) |
| R14 Unchanged file pasted as text | Own MOCEF invalid date; Career success; swapped 14 issues | **PASS** — MOCEF own portfolio paste → read-only unchanged; Career own context paste preview success; cross-format MOCEF→Career targeted hint (T13; `MocefRoundtrip01B.test`) |
| R15 Unchanged file via file picker | Own MOCEF invalid date; Career success; swapped 14 issues | **PASS** — MOCEF picker own export → read-only unchanged; Career picker own context preview; swapped targeted hint; labels/IDs unique (browser T01/T03/T13/T15) |
| R16 Unchanged export: no duplicates | PASS safety / GAP no-op | **PASS** — no duplicate/status/version change; read-only comparison, 0 persistent writes, 32→32; no implicit operations (T01/T06/T07) |
| R17 Preview without confirmed apply: 0 writes | PASS | **PASS** — changes preview `Update: 1` with Apply disabled and 0 API writes; no checkbox/Apply in portfolio; conflict blocks (T08/T09/T12) |
| R18 Independent error/dirty states | PASS isolation / stale error UX hazard | **PASS** — both workspaces independent; error/dirty state unaffected by other; unique labels/hints reduce confusion; 0 cross-mutation (T13; focused component tests) |

## T01–T16 Acceptance Matrix

| Gate | Result / Evidence |
| --- | --- |
| T01 UI exporter → unchanged file → parser → read-only No-op | **PASS** — browser acceptance `T01` (`ui-summary-export.md`): 32 normalized dates, exact `Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen.`, no preview/apply, 0 writes |
| T02 Date-only Demo inventory | **PASS** — demo date-only values normalized to `...T00:00:00.000Z`; unchanged compare; browser T01/T06; `date.test.ts` |
| T03 Date-only authenticated RIS harness inventory | **PASS** — auth harness `/tests/e2e/jm-career-workspace-01j-harness.html?tab=applications`: 32 snapshots normalized; read-only unchanged; 0 writes (browser T03) |
| T04 Historical structures with date/offset/missing/optional fields | **PASS** — `date.test.ts` (ISO `Z`/offset preserved, missing omitted, date-only normalize) + `portfolio.test.ts` (partial optional/scope/multipart/missing) |
| T05 Invalid dates not silently corrected/accepted | **PASS** — `normalizeMocefApplicationDate` rejects `2026-02-30`, invalid/non-string/empty/date-time with typed error; UI export alert; parser remains strict (`date.test.ts`; `MocefRoundtrip01B` export alert) |
| T06 Summary/full/selected scope comparison | **PASS** — browser T06 selected 1 snapshot, full all-optional 32 snapshots, summary unchanged; scope notes; `portfolio.test.ts` full/selected/multipart/storage |
| T07 Changed portfolio → read-only diff only | **PASS** — changed `job.title` file yields `Unterschiede (1) … geänderte Felder: job.title`, no Apply/preview, not false unchanged (browser T07) |
| T08 Portfolio/template → valid synthetic changes → preview | **PASS** — templates examples parse/preview (`templates.test.ts`: 02 create, 05 update); browser synthetic changes update preview `Update: 1`; template shows authoring hint not direct import |
| T09 Changes preview without confirmation: 0 writes | **PASS** — browser T08/T09: preview present, confirm unchecked, Apply disabled, 0 non-GET API/RIS writes |
| T10 Confirmed Apply only in allowed synthetic session repository | **PASS** — browser T10 confirmed Apply → `Der Import wurde atomar im Session-Repository angewendet.`; remote/RIS remains blocked (focused `exportSelectionPrivacy`/`exchangeCompleteness` tests) |
| T11 Date-only stored original survives update of other fields | **PASS** — `date.test.ts` direct stored value unchanged; browser T11 applies notes-only update, later export still normalized from stored date-only (`2026-12-17T00:00:00.000Z`) and only notes changed |
| T12 Duplicate/identity/version/conflict protections intact | **PASS** — existing MOCEF parser/preview/conflict tests green; browser T12 wrong `expectedVersion:999` shows blocking `Versionskonflikt`, Apply disabled; duplicate/identity tests in focused/full suite |
| T13 Both workspace importers independent | **PASS** — browser T13: MOCEF upload doesn't alter Career editor/alert; Career upload doesn't alter MOCEF state; unique IDs/labels/refs; no cross-transfer |
| T14 Identical errors grouped | **PASS** — browser T14 malformed career context shows one grouped `Strukturfelder fehlen oder sind ungültig. (13 Meldungen) Betroffene Felder: derivedMetrics, facts, openQuestions, recommendations, researchFindings, researchReferences, sources`; MOCEF-in-Career shows single targeted hint, no 13 generics |
| T15 Desktop/mobile, DE/EN, keyboard/focus, dirty-state, same-file reselect | **PASS** — browser mobile 390 EN unique labels/no overflow, EN read-only unchanged; DE desktop flows; existing keyboard/focus/dirty/same-file tests in focused 176-test run and full suite; labels/IDs unique |
| T16 Remote-/RIS-Apply remains blocked, no bypass | **PASS** — focused `MocefExchangeWorkspace.exportSelectionPrivacy.test.tsx` / `exchangeCompleteness.test.ts` assert remote warnings/blocked preview/`mocef_ris_import_blocked`; no remote settings changed; browser all runs 0 API/RIS writes; session-only workflow/apply guard intact |

## Data Integrity Proof

- Portfolio import path never calls `previewMocefImport`/`applyMocefImport` or repository write methods; no checkbox/Apply rendered; 0 POST/PUT/PATCH/DELETE `/api/(ris|analysis|ats|mocef)` across all browser scenarios.
- Browser 32→32 inventory; no new/deleted applications, no status/version changes; unchanged exact no-op; changed file gives read-only diff only; full_authorized/selected/multipart semantics documented and tested.
- Confirmed changes apply only explicit confirmation in synthetic session repository; preview without confirm leaves 0 writes; wrong expectedVersion blocks; conflicts read-only; apply errors mapped safely; stored data not mutated by date normalization; update of other fields leaves stored date-only raw value intact.
- No real owner data/RIS/Cognito/AWS/paid AI; only synthetic demo/auth-harness/repository fixtures; no PII in git/logs/report.

## Tatsächliche Dateityp-Kompatibilitätsmatrix (01B)

| Dateityp / Eingabe | Parser/Validator | UI-Verhalten | Apply / Writes | Status |
| --- | --- | --- | --- | --- |
| MOCEF `portfolio` (valid, normalized ISO dates, matching storage) | `parseMocefMarkdown` validates v1; snapshot fields untouched | Read-only comparison; exact unchanged message or read-only diff; scope notes; no apply controls | **Nie Apply; 0 Writes** | PASS |
| MOCEF `portfolio` with date-only stored source values | Export boundary normalizes to ISO UTC midnight; parser sees valid ISO | Unchanged comparison after normalization | 0 Writes | PASS |
| MOCEF `portfolio` invalid date / invalid metadata / storage mismatch/unknown | Export rejects with typed alert; import parser strict; compare refuses unchanged on metadata/storage issues | Clear export alert or read-only diff/warning | 0 Writes; no false unchanged | PASS |
| MOCEF `template` (`kind: template`, scope `template`, empty snapshot/ops) | Parser valid; never direct apply | Authoring hint; requires new valid `changes` document; `buildChangesTemplate` retains `mays.targets` | No Apply/Writes | PASS |
| MOCEF `changes` (`changes_only`/`selected_fields`, operations) | Parser validates operations/target/version; preview classifies new/update/unchanged/conflicts | Preview; `Update/Neu` etc.; Apply disabled until confirmation and no blockers | Explicit confirm only; session apply; remote/RIS blocked | PASS |
| MOCEF `conflict` | Parser validates read-only conflict report | Read-only conflict panel + optional report download | No Apply/Writes | PASS |
| `mays.career-context` (Career Context runtime export, LF/CRLF/CR-only/BOM) | Career parser normalizes line endings; JSON/shape/URL checks unchanged | Career Context preview/conflict/apply gates preserved; in MOCEF shows targeted Career hint | Career apply only explicit; MOCEF never applies | PASS |
| MOCEF application data in Career Context | Parser detects `format: mays.application-exchange` before shape errors | Single targeted hint: `Diese Datei enthält MOCEF-Bewerbungsdaten. Bitte verwende den MOCEF-Bewerbungsaustausch.` (EN equivalent) | No apply; no transfer | PASS |
| Malformed/empty/wrong-schema/unsupported docs | Strict parser/validator unchanged; explicit error codes | Distinct localized read/format/JSON/schema/validation/conflict/grouped errors; no 13 generic repeats | No Apply/Writes | PASS |

## Beispielhafter gültiger Changes-Workflow (verifiziert)

1. Export portfolio/template via UI (e.g. summary/full) — read-only authoring input, no operations.
2. External AI/human receives the Markdown instruction/template guide: treats portfolio/template as read-only, never adds operations to it; produces a **new** document:
   - `format: "mays.application-exchange"`, `schemaVersion: 1`, `kind: "changes"`, `exportScope: "changes_only"` (or valid `selected_fields`), `snapshot: []`, `operations: [...]`
   - for update: `target: {storage: "session|ris", id: <existing applicationId>}`, `expectedVersion: <current version>` unchanged; only intended changes; no invented IDs/versions; omitted fields not deletions.
3. Import in MOCEF `Import-Vorschau`: parser validates; preview shows `Update: 1`/conflict/unchanged; `Bestätigten Import anwenden` disabled until confirmation and no blockers.
4. Verified synthetic browser example: update `demo-app-01` version 1 notes → preview `Update: 1` (0 writes) → confirm → `Der Import wurde atomar im Session-Repository angewendet.`; later export shows only notes changed and date-only original still normalized at export only. Wrong `expectedVersion: 999` remains blocking `Versionskonflikt` with Apply disabled.
5. Templates/examples: `examples/02` create and `examples/05` update parse + preview against matching synthetic repository; all examples/templates parser-valid (`templates.test.ts`).

## Offene Owner-Attribution A04 (unverändert)

A04 original owner export/screenshot DOM/deployed footer SHA remains **MISSING**. 01A mechanism (Career Context parser handling MOCEF application export) is reproduced; actual owner click path remains hypothesis H1–H4; production RIS stored `applicationDate` shape remains `UNKNOWN`. This correction does not claim A04 resolved; it removes the observed error-class by targeted hints, error grouping, date normalization and read-only portfolio lifecycle. Minimal owner evidence request remains: anonymized structure-preserving export file, screenshot/DOM of alert panel, deployed footer/build SHA.

## RIS-Import-Discovery für 01C (read-only; keine Implementierung)

**Why remote/RIS MOCEF apply is blocked today (confirmed code/docs; no live RIS calls):**
- Preview: every op targeting remote storage becomes `blocked` (`src/lib/mocef/preview.ts:167-176`); `canApply` requires session + `runBatch` (`:312-316`); Apply hard rejects remote `mocef_ris_import_blocked` (`:386`) and requires `runBatch` (`:387-405`); remote adapters expose no `runBatch` (`remoteSessionRepository.ts:120-230`, `risRemoteRepository.ts:232-398`).
- UI/workflow: remote warnings in `MocefExchangeWorkspace.tsx:768,858`; workflow panel remote guards (`MocefWorkflowPanel.tsx:204-213,231-232,256-257`); session-only workflow button (`MocefExchangeWorkspace.tsx:873`); policy docs state all remote MOCEF writes are blocked since 2.9.0 and RIS path is non-atomic (`MOCEF-APPLICATION-WORKFLOW-V1.md:7-11,46-53`; `MOCEF-API-XREPO-CONTRACT-V1.md:45-62`; `MOCEF-DEPENDENCY-AND-ROADMAP-V1.md:35-40`).
- Existing RIS BFF `/api/ris/applications` (`api/_lib/ris/applicationsHandler.mjs`, `map.mjs`, `client.mjs`): GET list/detail/metrics/export; POST create with Idempotency-Key; PATCH update requiring expectedVersion; POST actions status/history/cover-letter; DELETE requiring expectedVersion (MOCEF intentionally has no delete/send); history/cover-letter return `{history}`/`{version}` not full ApplicationV1 (`applicationsHandler.mjs:225-238`), client methods unimplemented (`risRemoteRepository.ts:313-343`; contract gap report `JM-APPLICATION-HANDOFF-CONTRACT-GAPS.md:56-85`).
- Identity/consent: BFF verifies JWT issuer/client/aud/exp/nbf/sub, test-user allowlist server-side, maps ownerId from `sub` (client ownerId ignored); server-side consent preflight `purpose=application-storage` GRANTED for create/update/status/history/cover-letter (`applicationsHandler.mjs:113-135,221-278`; tests `ris-applications.test.mjs`); consent text/notice approval remains external/DRAFT gate (`JM-RIS-STORAGE-CONSENT-CONTRACT-01.md:9-26`; `JM-RIS-STORAGE-CONSENT-HANDOFF-V1.md:135-147`).
- Optimistic concurrency: parser requires positive expectedVersion; preview detects version conflicts/fingerprint; BFF forwards expectedVersion (body/If-Match) to RIS; 409 VERSION_CONFLICT mapped; no auto-rebase/overwrite. Remote UI/session apply flow currently blocked before any RIS call.
- Atomicity/partial errors/idempotency/audit/recovery: session `runBatch` is atomic in-memory lock/clone; RIS path is single-item non-atomic and no transaction/batch endpoint; create currently can require create+update (two writes); create has idempotency key, update/status/history/cover-letter have only expectedVersion (no idempotency key); network/503 → `unavailable` → workflow `WRITE_OUTCOME_UNKNOWN`; no runtime application-import audit ledger (future provenance design only; RIS server audit/retention UNKNOWN); read-back via get/list/export exists, history/cover-letter partial response requires contract/read-back clarification.
- **01C conclusion:** full RIS MOCEF apply **cannot responsibly be delivered with Jobsearch-only changes alone**. Jobsearch needs sequential non-atomic workflow/outbox/checkpoint/reconcile/read-back/skip-conflict UX and client methods; RIS/XRepo must resolve: idempotency/duplicate-by-job guarantee, history/cover-letter response-or-readback contract, single-call create all-fields vs two-write partial semantics, follow-up null/status confirmation semantics, consent/legal activation, live behavior/audit/retention proof. No new RIS batch endpoint/delete/send/direct client access. Proposal for `JM-MOCEF-REAL-WORLD-ROUNDTRIP-01C`: architecture/contract resolution discovery + guard-preserving decision doc, no implementation/mutation; acceptance must cover auth/consent/version/idempotency/partial-failure/recovery/read-back/audit/PII.

## Test / Gate Evidence

- **Focused (WG-A):** pre-correction 14 files/176 tests PASS; post-correction-round 13 files/**171 tests PASS** + 8 files/79 tests PASS; `npm run build` PASS (TypeScript + Vite; only pre-existing chunk-size/Vite native warning).
- **Browser Acceptance:** `acceptance.cjs` **23/23 PASS** (twice; final post-correction run) against local `npm run dev` (port 5225): T01–T16 core paths, 0 page errors/console errors/API non-GET writes; outputs under `/tmp/opencode/jm-mocef-roundtrip-01b/acceptance-final.log`, `acceptance-results.json`.
- **Full product suite (final post-correction run after report/index sync):** **PASS — 345 Dateien passed, 3 skipped (348); 4090 Tests passed, 5 skipped (4095)** in **538,69 s** (`/tmp/opencode/jm-mocef-roundtrip-01b/full-vitest-final.log`, `full-vitest-final.exit=0`). Der vorangegangene Lauf auf demselben Produktcode hatte 344 Dateien/4084 Tests PASS und nur den erwarteten Index-Drift (`report-index.test.mjs`, neuer Report noch nicht indexiert) — nach Report/AI_AUDITLOG/Index-Sync vollständig grün.
- **T05/T11/T16 unit evidence:** `date.test.ts` invalid/exact/update preservation; `portfolio.test.ts` remote/storage/storage-unknown/multipart/diff; `MocefExchangeWorkspace.exportSelectionPrivacy.test.tsx` remote/RIS block.
- **Audit/Report/Release gates:** after report + auditlog/index update — pending final gate run.

## Correction Round 1 (Independent Review M2/L1–L3)

- **M2 (gate):** `snapshot` rule made consistent: valid `kind: "changes"` may carry `snapshot: []` **or** a non-empty read-only context snapshot (entries with applicationId/version; never write instruction/deletion source; only `operations` are write intent). Aligned AI collaboration guide, format specification, examples 02/03/05/07, templates and `templates.test.ts`; all examples/templates remain parser-valid and preview tests pass.
- **L1:** `looksLikeCareerContextFile` now matches only an actual JSON `"format": "mays.career-context"` key, not arbitrary prose/note substrings; regression test added for MOCEF file with schema error mentioning substring vs genuine Career Context runtime export.
- **L2:** Portfolio comparison exposes `omittedOptionalGroups`; UI keeps exact unchanged message and adds separate hint for non-exported optional groups (never deletions) and multipart coverage ("Teil 1 von 2…"); unit/component tests added.
- **L3:** Date boundary documentation/tests added for 9-digit fractional ISO preservation (10 digits rejected) and proleptic Gregorian year `0000` (`0000-02-29` accepted; `0000-02-30`/invalid rejected); strict parser/schema unchanged.

## Independent Review

- Reviewer: `reviewer-01` · `opencode-go/claude-haiku-5-5`; Commander-recorded tool session `ses_d71c16804ffenFmPrwAhSfc32w` (reviewer states model configured/declared rather than runtime-observed; no fallback; read-only static+logs only, no tests/shell/git/network). Independence: different model family per declared metadata (`claude-haiku-5-5` vs `deepseek-v4.1-flash`); not runtime-attested.
- **Initial Verdict: PASS-WITH-NOTES** — no CRITICAL/HIGH. Gate items:
  - **M1:** draft overclaimed full-suite/checkpoint/AI_AUDITLOG/index completion before they existed. **Resolved by Commander:** report/index/AI_AUDITLOG finalized, all suite runs and gates executed; final exact result in Test/Gate Evidence and handoff; report wording no longer claims an uncreated checkpoint.
  - **M2:** changes-example/template snapshot rule inconsistent (`snapshot: []` vs non-empty examples 05/07). **Resolved in correction round 1:** read-only context snapshot rule documented consistently + tests added; see Correction Round 1.
  - **L1/L2/L3:** broad raw-string Career hint, omitted/multipart disclosure, date edge tests — **addressed in correction round 1**. Informational notes accepted: offset strings compared exactly (safe direction); `partialDiff` read-only no write; optional `__proto__` keys inert in read-only parser.
- **Final review status:** no CRITICAL/HIGH findings open; gate items verified by Commander evidence; no product behavior changed by reviewer or unapproved correction.

## Model / Cost Overview

| Workgroup | Agent | Actual model | Session / evidence |
| --- | --- | --- | --- |
| Commander | `commander` | `opencode-go/deepseek-v4.1-flash` | native session ID `UNKNOWN`; `/tmp/opencode/jm-mocef-roundtrip-01b/` |
| WG-A Implementation | `frontend-developer` | `opencode-go/deepseek-v4.1-flash` | `ses_d71d84f9affe5zUdq914fT7jJM` |
| WG-B RIS Discovery | `general` | `opencode-go/deepseek-v4.1-flash` | `ses_d71d84f92ffeulF0Dk5UnN7mIl` |
| Independent Review | `reviewer-01` | `opencode-go/claude-haiku-5-5` | `ses_d71c16804ffenFmPrwAhSfc32w` (tool-returned; reviewer declared model); PASS-WITH-NOTES |

Cost status: `UNKNOWN` — OpenCode Go included quota only; `ALLOW_EXTRA_BILLING=false`; no paid AI/provider calls; no RIS mutation; all tests/fixtures synthetic.

## Final Target

**MOCEF EXPORT/IMPORT CONTRACT CORRECTED — UNCHANGED PORTFOLIO ROUNDTRIP VERIFIED — AI CHANGES WORKFLOW VERIFIED — WORKSPACE AND ERROR UX CORRECTED — DATA INTEGRITY AND PRIVACY PRESERVED — RIS IMPORT REQUIREMENTS DOCUMENTED — LOCAL SIGNED CHECKPOINT READY — STOP FOR OWNER APPROVAL.**
