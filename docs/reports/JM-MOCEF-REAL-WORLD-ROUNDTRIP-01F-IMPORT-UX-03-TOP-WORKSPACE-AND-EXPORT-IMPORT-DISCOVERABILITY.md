# JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-03 — MOCEF Top-Level Collapsible Workspace & Export-to-Import Discoverability

| Field | Value |
| --- | --- |
| Task ID | `JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-03` |
| Title | MOCEF Top-Level Collapsible Workspace and Export-to-Import Discoverability |
| Status | **LOCAL SIGNED CHECKPOINT READY — OWNER APPROVAL PENDING — NO PUSH / NO MERGE / NO PRODUCTION DEPLOY** |
| Branch / base | `feature/jm-mocef-import-ux-03` @ base `946bc91f136f0565b133e3b13a5ff765a77fb218` (signed checkpoint above base; no remote branch/push) |
| Version / PR | `2.17.0` unchanged; PR #175 head remains remote `946bc91f`; no new PR |
| Commander / Implementer | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214) |
| Independent Review / Visual | `opencode-go/claude-haiku-5-5` (Claude Haiku 5.5), preferred reviewer model / different model family from implementer; read-only sessions |
| Cost | `ALLOW_EXTRA_BILLING=false`; no extra billing requested; cost UNKNOWN |

## Owner Findings & Requirements

Owner findings: MOCEF workspace at page end impractical; import not visible enough in export area; follow-up action after export missing.

| Req | Implementation / Evidence |
| --- | --- |
| U01/U02 | MOCEF workspace moved from page end to **directly after** `.applications-areas` navigation, before new-application form/career/management. |
| U03 | Collapsed by default (`open=false`, panel `hidden` until first click); open only via explicit open button/area navigation; existing `?mocef=` deep link still restores open state/tab/selection. |
| U04 | Exactly one `#mocef-workspace` / `.mocef-workspace` instance; bottom duplicate removed. |
| U05 | IDs/hash `#mocef-workspace`, area jump/focus/scroll, DashboardV2 summary link, `?tab=applications&mocef=...`, `mocefSel` route state preserved; area jumps to top. |
| U06 | Export/Import redesigned as equal two-option switch with icons, labels, hints, selected state, focus-visible, 44px+ height; desktop/tablet 2 equal columns; mobile ≤640 equal-height stacked options (76px). Accessible names remain exact (`Export`, `Import-Vorschau` / `Import preview`). |
| U07 | Export area contains compact import strip + `Datei importieren` / `Import file` action: switches to Import tab and focuses it; no automatic file picker/popup. |
| U08 | Successful export stores `lastExport` (`fileName`, `markdown`, byte `size`) for all exported parts and renders compact inline `[data-export-status]` with check icon, title, file name/size, and button exactly `Datei wieder importieren` / `Import file again`. Failures never show success; status persists per workspace state. |
| U09 | Export changes no tab, scroll, focus, or route; inline status only. Browser E2E confirms Export tab stays selected/URL unchanged. |
| U10 | Existing `ExchangeImportDialog` + cross-area handoff preserved; raw Markdown remains collapsed by default. |
| U11 | Normal new import file still opens matching preview after explicit dialog action; `Datei wieder importieren` also explicitly loads the exported file into Import tab and calls existing `parseAndPreview` → portfolio comparison, changes preview, or template hint; no auto-apply. |
| U12 | `ExchangeImportDialog` raw `<details>` default closed (test + browser evidence). |
| U13 | Export selection, select-all, optional-data checkboxes, tab, last-export status survive tab switch/collapse/reopen/area switch. Defaults keep all optional personal export categories excluded. |
| U14 | New `collapseWorkspace()`/`collapseRequest` path only hides panel and restores open-button focus: no confirm, no `resetImportInput`, no workflow/import/status reset. Panel stays mounted after first open (`hidden={!open}`), preserving workflow form state. Area navigation collapses without discard then jumps; reopening restores tab/draft/preview/options. Legacy `closeRequest` discard path (K16/application selection/openRequest) remains separately intact and tested. |
| U15 | DE/EN + desktop 1440/tablet 768/mobile 390 browser-verified; no overflow; labels/hints/actions complete. |

Design: existing Mays tokens/components reused; no new dashboard; compact inline strip/status rather than extra cards or overlays; consistent section numbering updated to MOCEF 1/3, Career 2/3, Applications 3/3.

Security: no automatic apply/consent/submission; optional personal export fields stay default-off; Remote-MOCEF-Apply stays blocked; consent/gate/workflow/security files untouched (`git status` none). `lastExport` Markdown exists only in component React memory (not web storage) and is cleared on repository/storage/identity-context change; documented as low data-minimization note (N4).

## Files Changed

Modified:
- `src/components/ApplicationsSection.tsx`
- `src/components/MocefExchangeWorkspace.tsx`
- `src/i18n.tsx`
- `src/styles.css`
- Tests: `src/App.mocefNavigation.test.tsx`, `src/components/ApplicationsSection.openRequest.test.tsx`, `src/components/ApplicationsSection.test.tsx`, `MarkdownExchange01L.test.tsx`, `MocefCockpitContract.test.tsx`, `MocefCockpitNavigation.test.tsx`, `MocefExchangeWorkspace.exportSelectionPrivacy.test.tsx`, `MocefExchangeWorkspace.test.tsx`, `MocefRoundtrip01B.test.tsx`, `MocefWorkspacePresentationContract.test.tsx`, `tests/e2e/jm-product-acceptance-2-15-0.mjs` (label expectation only)
- **New:** `src/components/MocefImportUx03.test.tsx`

No changes to package/version, consent/security scripts/workflows, API/backend/infra.

## QA Evidence (final code)

| Check | Result |
| --- | --- |
| Focused UX-03 + existing MOCEF/import/application tests after remediation | **248 tests passed** across 24 files (incl. MocefImportUx03 17, MocefCockpitContract 15, MocefWorkspacePresentationContract 10, MocefRoundtrip01B 11, ApplicationsSection 63, openRequest 6, ExchangeImportFlow 14, etc.); separate initial UX-03 coverage 15 + post-fix 17 in same file |
| Full serial suite on final code | **PASS — 357 test files passed / 3 skipped (360); 4279 tests passed / 5 skipped (4284); 0 failures; 694.77 s** (`npm test -- --maxWorkers=1`) |
| Production build | **PASS** (`npm run build`, tsc + vite; only existing chunk-size/config-loader warnings) |
| Consent regression gate (unchanged) | **PASS** — 26 Vitest files / 267 tests, 20 R-IDs / 67 markers, 6 Playwright scenarios / 148 checks, 0 failures |
| Browser E2E (real Chromium, local Vite harness, synthetic) | **35/35 PASS**, 0 API writes, 0 page errors: top placement/single instance/1-3 numbering; default collapsed/open; equal switches; import-from-export action/focus; export status/button without navigation; reimport portfolio/template/changes; existing dialog collapsed raw; collapse/area-switch state preservation (tab/selection/options/import/preview/status); reimport dirty cancel/accept; desktop 1440 DE/EN, tablet 768 DE/EN, mobile 390 DE/EN no overflow; mobile tabs equal 76px; DE “Einklappen”/EN “Collapse” with `aria-expanded`/`aria-controls` |
| Visual Nemo acceptance | Initial **PASS-WITH-NOTES** (no blocker; evidence gaps F1/F2, duplicate message F3, mobile DE unequal tab heights F4, collapse label clarity F5) → fixes + extra screenshots → re-acceptance **PASS-WITH-NOTES**, F1–F5/N3 closed; remaining LOW-only notes (unmeasured hint contrast → measured ~5.55:1 #6b6255 on pale tab; status lifetime export tab; CSS regex contracts) |
| Independent code review | Initial **PASS-WITH-NOTES** (N1 hash jump to collapsed = preserved behavior/owner decision; N2 openRequest discard vs collapse consciously retained; N3 live-region buttons fixed; N4 lastExport in memory documented; N5/N6 low) → follow-up **PASS-WITH-NOTES**, no new blockers; low note: no dedicated remote-mode reimport test (existing remote-apply block tests remain green) |

Evidence paths (local temp): `/tmp/opencode/mocef-import-ux-03-browser-e2e.log`, `/tmp/opencode/jm-mocef-import-ux-03/browser-e2e-results.json`, `/tmp/opencode/jm-mocef-import-ux-03/screenshots/` (27 screenshots, incl. collapsed-visible and mode-switch for 1440/768/390 DE/EN), `/tmp/opencode/mocef-import-ux-03-full-suite.log`, `/tmp/opencode/mocef-import-ux-03-consent-gate.log`.

### Orchestration Trace

- `frontend-developer` `ses_d68df9139ffe6jAaOOjTx6sE0G` (implementation + tests/build; model `opencode-go/deepseek-v4.1-flash`)
- `reviewer-01` `ses_d68c83221ffeh5S5nw7QuZxW37` (independent review PASS-WITH-NOTES; `opencode-go/claude-haiku-5-5`)
- `visual-reviewer` `ses_d68c67e00ffeF1Dzbn1BF01KFd` (Nemo PASS-WITH-NOTES; `opencode-go/claude-haiku-5-5`)
- `frontend-developer` `ses_d68c42cfeffeKsvhjL9Ko3Fw90` (review/visual notes + tests; `opencode-go/deepseek-v4.1-flash`)
- `visual-reviewer` `ses_d68b9b23dffeAbfOCl2HcyiVdw` (Nemo re-acceptance PASS-WITH-NOTES; `opencode-go/claude-haiku-5-5`)
- `reviewer-01` `ses_d68b61609ffeFRj0cvw7WR0mGp` (review follow-up PASS-WITH-NOTES; `opencode-go/claude-haiku-5-5`)

## Open / Non-Blocking Notes

- N1: `#mocef-workspace` hash/summary jump focuses/scrolls to the now top-positioned workspace while it stays collapsed by default; opening remains an explicit click (U03). Deep link `?mocef=` still opens directly.
- N2: Application-selection/openRequest dirty path still uses the existing discard-close prompt (K16 contract); area switch and workspace collapse use the new state-preserving collapse path. Both are intentionally separate and tested.
- N4: `lastExport` holds Markdown (including any explicitly opted-in fields) only in React memory for re-import status; cleared on repository/storage/identity change; never persisted to web storage.
- LOW test gaps: dedicated remote-mode reimport test not added (existing remote-apply block tests stay green); CSS contracts regex + browser screenshots cover responsive; status visible only in Export tab but state survives tab switches.
- Unchanged prior open items: A04 original file `MISSING`; G3 duplicate-by-job/idempotency and G2/G5–G8 separately open; Remote-MOCEF-Apply blocked; no live Production acceptance of this UX; no Version bump/release prep.
- Full suite/consent/build ran before docs-only report/auditlog/index update; release:verify and audit-index rerun after docs update.

**LOCAL SIGNED CHECKPOINT READY — STOP FOR OWNER APPROVAL.**
