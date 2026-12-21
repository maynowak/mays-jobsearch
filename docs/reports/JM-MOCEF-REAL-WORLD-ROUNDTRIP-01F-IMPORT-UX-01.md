# JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-01 — Shared Content-Detected Import Dialog

| Field | Value |
| --- | --- |
| Task ID | `JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-01` |
| Status | **LOCAL SIGNED CHECKPOINT READY — OWNER APPROVAL PENDING — NO PUSH / NO MERGE / NO PRODUCTION DEPLOY** |
| Worktree / branch | `worktrees/mays-jobsearch/jm-mocef-real-world-roundtrip-01` / `feature/jm-mocef-import-ux-01` |
| Base HEAD | `5739cb310d38ef9a4e432ec1240d776bf2a90407` (local branch base; PR #175 head; remote feature branch unchanged) |
| Version / release | `2.17.0` unchanged; `TARGET_VERSION=2.17.1_PROPOSED` not applied; no release metadata/ledger/changelog/version bump |
| Execution mode | `NATIVE_COMMANDER` (native unmanaged subagent sessions; controlled local verification only) |
| Commander model | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214) |
| Implementer/reviewer/visual models | `opencode-go/deepseek-v4.1-flash` (frontend-developer x4, visual-reviewer x2, reviewer-01 x2). Review/visual sessions were read-only/organizationally independent; different-model independence is **not verified** (same model family/provider) and is explicitly noted. |
| Cost | `ALLOW_EXTRA_BILLING=false`; no extra/paid billing requested; cost UNKNOWN |

## Objective & Binding Acceptance

Owner finding: assignment of MOCEF and Career Context files after file selection was not intuitively understandable. A shared compact import dialog now recognizes format and document kind **only from validated content** (never filename), shows filename/size, detected format/kind, target area, current area and next action, offers the correct target area for wrong-area selections, opens targets only on explicit click, scrolls/highlights the target, keeps raw Markdown collapsed by default and preserves manual text entry.

Binding owner acceptance:

> Jede vom eigenen System exportierte, unterstützte Markdown-Datei muss wieder erkannt und dem richtigen Importverfahren zugeordnet werden können.
> - Unverändertes Bewerbungsportfolio → Vergleich, keine Datenänderung.
> - Geänderte MOCEF-Datei → passende Vorschau und kontrollierte Übernahme.
> - Career Context → Kontextvorschau.

Verified with real production exporters via unit + UI + browser E2E:

| Self-export (real source) | Detected | Target/procedure |
| --- | --- | --- |
| `buildPortfolioFiles` selected_fields, full_authorized, summaryOnly, empty, all multipart parts | valid, `portfolio` | MOCEF, read-only comparison; unchanged export → no changes/apply; repository unchanged |
| `buildTemplate` DE/EN | valid, `template` | MOCEF, authoring-template hint; not imported/apply blocked |
| `buildChangesTemplate` | valid, `template` | MOCEF, template hint; never direct apply |
| `buildSyntheticExample` (downloadable synthetic example) | valid, `portfolio` | MOCEF, read-only comparison |
| `buildConflictReport` | valid, `conflict` | MOCEF, read-only conflict report; no apply |
| Valid changes document (synthetic update fixture validated by production parser; no production Changes exporter exists) | valid, `changes` | MOCEF, preview; apply only after explicit confirmation; conflict blocks |
| `exportCareerContextMarkdown` with/without locator | valid, `career-context` | Career context preview; apply only after explicit confirmation; no auto-apply |

## Implementation

- **Content-only detection:** `src/lib/import/exchangeImportDetection.ts` reuses unchanged `parseMocefMarkdown` and full `parseCareerContextMarkdown`; never sees filename/extension/MIME. Format/kind/target/status are content-identical; optional current-area target only selects an invalid-file error message. Filename/MIME prefilter removed from both file readers; size/empty/read errors remain. No parser/validator weakened.
- **Shared dialog:** `src/components/ExchangeImportDialog.tsx` — portal modal with `role="dialog"`, `aria-modal`, labelled/described; filename/size metadata, detected format/kind, target/current area, next action, error `role="alert"` for invalid files; primary target button only for valid detections; raw Markdown in `<details>` collapsed by default with contrast-safe summary (`--brand-dark`, ~5.47:1), chevron and show/hide label; X/Cancel/Escape/backdrop/close, Tab focus trap, focus restoration, body scroll lock. DE/EN i18n complete.
- **MOCEF/Career integration:** selection reads file and opens dialog without touching existing editor/workflow input. Same-target explicit click uses existing dirty discard confirmation, replaces state only after confirmation and creates preview (never auto-apply/submit). Wrong-target explicit click hands the file to the other area; source draft remains untouched. `incomingImport` opens target area, guards dirty input, prepares preview/read-only comparison, never applies automatically. `contextKey`/`baseContext`/repository switches discard pending dialogs; Career `readFile` has epoch/stale-read protection. Manual textareas, preview buttons, confirmations, G1/G4/G9 paths, remote-MOCEF-apply block and all existing parsers/security gates remain intact.
- **Cross-area navigation:** `ApplicationsSection` hands over pending import, validates target availability (MOCEF→Career with 0 applications returns unavailable message; no stale pending), opens target only after explicit click, and schedules focus/scroll/highlight only after target consumption/preview commit + dialog scroll-lock release (60 ms delay, 1800 ms highlight for import jumps; existing 1000 ms area jumps unchanged). `#mocef-workspace` / `#career-context-exchange` receive `applications-jump-target`; timers/refs cleared on unmount, repository/identity change and new jump.
- **CSS:** compact shared dialog responsive at 1440/768 (max 560px) /390; consistent grid facts, mobile single-column facts, DOM/visual-consistent stacked buttons, non-wrapping size, readable raw summary/chevron, wrong-target hint rule, focus-visible outline, reduced-motion hover/transition handling.
- **Exporter export:** `syntheticExample` moved to `src/lib/mocef/export.ts` as `buildSyntheticExample()` for real-exporter acceptance testing; behavior/file name/Markdown unchanged.

### Files

Modified:
- `src/components/ApplicationsSection.tsx`
- `src/components/CareerContextExchange.tsx` (+ `.test.tsx`)
- `src/components/MocefExchangeWorkspace.tsx` (+ `.exchange.test.tsx`)
- `src/components/MarkdownExchange01L.test.tsx`
- `src/i18n.tsx`
- `src/lib/mocef/export.ts`
- `src/styles.css`

New:
- `src/lib/import/exchangeImportDetection.ts` (+ `.test.ts`, `exchangeImportExportRoundtrip.test.ts`)
- `src/components/ExchangeImportDialog.tsx` (+ `.test.tsx`)
- `src/components/ExchangeImportFlow.test.tsx`
- `src/components/ExchangeImportExportAcceptance.test.tsx`

No changes to consent/security scripts/workflows/ruleset/API/infrastructure/package/version files.

## QA & Verification Evidence

| Check | Result |
| --- | --- |
| Focused new tests on final code | **58 passed**: detection 10, export roundtrip 11, dialog 15, flow 14, export acceptance 8 |
| Adapted/relevant component suites on final code | **PASS**: CareerContextExchange 23, MarkdownExchange01L 9, MocefExchangeWorkspace.exchange 8, ApplicationsSection 63, ApplicationsSection.identityContext 5, ApplicationsSection.remote 2, MocefRoundtrip01B 11, MocefWorkspacePresentationContract 10, ApplicationsCockpit01L 15, MocefCockpitContract 15, plus binding/privacy/inflight/other existing suites |
| Full serial suite on final code | **PASS — 356 test files passed / 3 skipped (359); 4261 tests passed / 5 skipped (4266); 0 failures; 799.38 s** (`npm test -- --maxWorkers=1`) |
| Production build | **PASS** (`npm run build`, tsc + vite; only existing chunk-size warning) |
| Consent regression gate (unchanged files) | **PASS** — 26 Vitest files / 267 tests, 20 R-IDs / 67 markers, 6 Playwright scenarios / 148 checks, Stage 2 status PASS, 0 failures. Initial run failed only because our own Vite harness held Vite's project command lock; stopping only our harness server resolved it, then full gate PASS. |
| Browser E2E (real Chromium, local Vite harness, synthetic data) | **49/49 PASS**, 0 API writes, 0 page errors. Own exports/roundtrips, wrong-area offers/handoff, scroll/highlight visibility, dirty/escape/cancel/confirm/accept, invalid alert/no action, raw collapse/expand, DE/EN, 1440/768/390 no overflow. |
| Visual acceptance (Nemo, independent read-only) | Initial **BLOCK** (F1 blank handoff screenshot/race, F2 raw-toggle contrast) → corrections (delayed post-handoff jump/1800 ms highlight; contrast/chevron/state; responsive/layout polish) → re-acceptance **PASS-WITH-NOTES**, no blocking findings. One LOW non-blocking note: expanded raw region on 390 has nested scroll without visible scroll cue. |
| Code/security review (independent read-only) | Initial **PASS-WITH-NOTES** with M1 (0-app/stale cross-import pending) and L1–L5; all fixed with tests. Follow-up review **PASS-WITH-NOTES**, no CRITICAL/HIGH/MEDIUM findings; two LOW test-wording notes only. Remote apply block, parser validation and consent gate unchanged. |
| `git diff --check` | PASS (clean) |
| Release verification / audit / report index | Verified after docs/index update (see final command evidence) |

Runtime/browser/visual evidence paths (local temp, not committed): `/tmp/opencode/jm-mocef-import-ux-01f/browser-e2e-results.json`, `/tmp/opencode/jm-mocef-import-ux-01f/screenshots/`, `/tmp/opencode/jm-mocef-import-ux-01f/downloads/`, `/tmp/opencode/mocef-import-ux-01f-browser-e2e.log`, `/tmp/opencode/mocef-import-ux-01f-consent-gate.log`, `/tmp/opencode/mocef-import-ux-01f-full-suite.log`.

### Subagent / Orchestration Trace

- `frontend-developer` `ses_d6bb3a966ffe27M0AKL7SZLCce` (initial implementation; hit step limit with 19 new tests green, 9 existing adaptations open)
- `frontend-developer` `ses_d6b6f58ffffe1Pwk5vWSfbRamE` (existing test adaptations, new flow/export acceptance tests, 82+62+17 focused pass, build)
- `visual-reviewer` `ses_d6b64e09dffeIsSbsOjVedYWTL` (Nemo initial BLOCK F1/F2)
- `frontend-developer` `ses_d6b5a6a73ffekTpMuR5lalpp1y` (F1–F7 remediation)
- `visual-reviewer` `ses_d6b53bde1ffeUbL442RH2nbvjf` (Nemo re-acceptance PASS-WITH-NOTES)
- `reviewer-01` `ses_d6b4f9243ffeyIfqXawfnwVVwb` (independent review PASS-WITH-NOTES M1/L1–L5)
- `frontend-developer` `ses_d6b4840f5ffeIHemVp2n8m762i` (M1/L1–L5 remediation + tests)
- `reviewer-01` `ses_d6b2e360fffeELVYKhTNwlNhyb` (review follow-up PASS-WITH-NOTES, no blocking findings)

## Open / Non-Blocking Notes

- LOW (visual re-acceptance): expanded raw Markdown on 390 is contained/scrollable but has no visible scroll cue/fade; optional follow-up polish.
- LOW (review follow-up): two test-title/wording notes (MOCEF repository-switch test title vs editor retention; one test name still says "invalid type" although no type prefilter exists). No functional/security defect.
- Unchanged open product/security items from prior tasks: A04 original file remains `MISSING`; G3 duplicate-by-job/idempotency and G2/G5–G8 remain separately open; Remote-MOCEF-Apply remains blocked; production 2.17.0 evidence is not live acceptance of this new UX.
- Full suite was run on the final code before this docs-only report/auditlog update; no code changed afterward. Docs/report indexes re-verified after update.
- No push, PR mutation, main merge, tag, release, Vercel/deploy, AWS/RIS/Cognito/allowlist mutation or production data access occurred. PR #175 remote branch remains at `5739cb31`.

**LOCAL SIGNED CHECKPOINT READY — STOP FOR OWNER APPROVAL.**
