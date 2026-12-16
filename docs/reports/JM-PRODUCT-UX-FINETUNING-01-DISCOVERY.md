# JM-PRODUCT-UX-FINETUNING-01 — UI Discovery (BEFORE captures + UX-13)

- **Task ID:** `JM-PRODUCT-UX-FINETUNING-01` (Wave 1, Slot 2 — targeted UI discovery)
- **Worktree / branch:** `worktrees/mays-jobsearch/jm-ux-help-navigation-polish-01`, `feature/jm-ux-help-navigation-polish-01`
- **Base:** `6c57b204` (release 2.15.0)
- **Phase:** `before` (no product code changed; documentation/harness only)
- **Mode:** LOCAL only — local Vite dev server on isolated fail-closed port `5341` (`--strictPort`, port pre-check), worktree marker `mocef.help.releasedDashboard` verified on `/src/i18n.tsx`, all `/api/**` mocked, external requests aborted. No deploy, no push, no live provider/RIS/Cognito calls.
- **Capture harness:** `tests/e2e/jm-product-ux-finetuning-captures.mjs` (`--phase=before|after`, default `before`; relative to worktree root, writes `docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/<phase>/`)
- **Harness run (final, clean):** `node tests/e2e/jm-product-ux-finetuning-captures.mjs --phase=before` → exit `0`
  - `GLOBAL_STATS apiCalls=34 external=0 consoleErrors=0 pageErrors=0 warnings=0`
  - All /api requests mocked (jobs, match, models, profile, ris/consents, ris/cv-consents, ris/search-profile-consents, ris/cvs, ris/search-profiles, ris/applications, ris/router); `/api/_lib/*` module imports passed through as source, not API.
  - Synthetic data only: 3 synthetic jobs (`uf-frontend-react`, `uf-platform-engineer`, `uf-ux-designer`), synthetic OIDC session user (`ux-finetuning-user`), synthetic draft application created through the real "Als beworben eintragen" handoff flow for the Applications/MOCEF/Career screenshots.

---

## 1. BEFORE screenshots (all 10 captured, none skipped)

Directory: `docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/`

| File | Dimensions | State shown |
|---|---|---|
| `b-watchlist-1440.png` | 1440×1000 | `/search` (guest, DE) after React search with 3 bookmarked jobs; always-open `JobWatchlist` ("Merkliste", "3 gemerkt") above the results list, 2-column watchlist card grid. |
| `b-watchlist-390.png` | 390×844 | Same `/search` state at 390px; watchlist cards single column, sticky navbar + floating back-to-top visible. |
| `b-profile-switcher-390.png` | 390×844 | `/profil` (synthetic auth, DE) mobile; shows header card "Profil", MOCEF link, Hilfe button, then `DashboardSectionSwitcher` label "DASHBOARD-BEREICH WÄHLEN" + select "Übersicht", then status overview. |
| `b-mobile-drawer-390.png` | 390×844 | `/profil` 390 with the mobile menu drawer open (`#mobile-navigation`); Suche / Benachrichtigungen / Hilfe, language toggle, Profil, Logout. |
| `b-mocef-workspace-1440.png` | 1440×1000 | `/profil?tab=applications` (synthetic auth, 1 synthetic draft application); `MocefExchangeWorkspace` open, **Export** tab selected ("Export" / "Import-Vorschau"), selection checkbox "Frontend Engineer (React)", optional-data fieldset. |
| `b-mocef-workspace-390.png` | 390×844 | Same MOCEF workspace open / Export tab at 390px (single-column, cards scroll). |
| `b-career-context-1440.png` | 1440×1000 | `/profil?tab=applications`, Career & context section; `CareerContextExchange` heading "Karriere-Kontext austauschen", intro/session note, Markdown import textarea and buttons. |
| `b-career-dashboard-1440.png` | 1440×1000 | Same applications view; Career & context section with `CareerDashboard` ("Career Intelligence") KPI groups Bestand / Ergebnisse / Fristen / Quellenverteilung and CareerPlanningPanel partially below. |
| `b-help-general-1440.png` | 1440×1000 | `/search` 1440, general help dialog opened from navbar "Hilfe" (`UserHelpDialog variant="general"`); shows title "Ihr Weg zur Bewerbung" and the repeated intro. |
| `b-help-workflow-1440.png` | 1440×1000 | `/search` 1440 with results, workflow help opened from "Ablaufhilfe: Von der Stelle zur Bewerbung" (`.results-help-entry__button`); shows title "Von der Stelle zur Bewerbung" and the repeated intro + 3-lane flow. |

No view had to be skipped; all requested routes/states were reachable with mocked `/api/**` and synthetic data.

---

## 2. UX-13 sticky/scroll reproduction (real Chromium via Playwright)

**Method:** real browser, `reducedMotion: reduce`, DE, synthetic auth where needed. Page sample points: downward at 15/30/50/70/85/100 % of the scrollable height, then scroll up to 50 % and back to top. At each position every visible heading (`h1–h4`, `[role=heading]`) and action (`button`, `a[href]`, `select`, `input`, `textarea`, `summary`, tabs, `[role=button]`) was hit-tested at 5 points (center + 4 inset corners) via `document.elementsFromPoint`; a hit was recorded when a `position: sticky|fixed` overlay (or its child) not related to the target appeared above it in the hit stack. Dialogs were probed with the same logic scoped to the dialog, plus geometry/focus/scroll checks.

### Verdict: **REPRODUCED** (narrow but real: fixed floating controls overlap action/heading edges at viewport edges, and the sticky navbar covers heading centers on scroll-up; no center occlusion during downward scroll)

#### Exact measured overlaps

1. **`/profil` desktop 1440×1000** (`docHeight 1937`, auth):
   - down 15/30/50/70/85/100 % and top 0: **0 overlaps**.
   - **up-50 (scrollY 469): 5 overlaps / 1 center** — sticky `.navbar.navbar-glass` (`div#root > header.navbar.navbar-glass`, `position: sticky`, `z-index: 40`, rect `{x:0,y:0,w:1440,h:74}`) covers heading `h2#profile-status-title` "Statusübersicht" (rect `{x:163,y:6,w:143,h:27}`); center point `(234,20)` hits the navbar.
   - `.back-to-top` visible from down-70 (scrollY 656, >480 threshold): fixed `z-index: 30`, rect `{x:1302,y:938,w:120,h:44}`, computed `right:18px`, `bottom:18px` ("Nach oben" label visible on desktop).

2. **`/profil` mobile 390×844** (`docHeight 2763`, auth):
   - down 15/30/50/70/85/100 %, up-50, top 0: **0 center overlaps**.
   - **down-85 (scrollY 1631): 1 overlap / 0 center** — fixed `.back-to-top` (`html > body > button.back-to-top`, `position: fixed`, `z-index: 30`, rect `{x:334,y:788,w:44,h:44}`, `right:12px`, `bottom:12px`) covers the bottom-right point `(353,817)` of footer link "Datenschutzprinzipien" (rect `{x:208,y:775,w:148,h:44}`).
   - Back-to-top present from down-30 (scrollY 576) through down-100; hidden at top-0.

3. **MOCEF workspace / applications tab desktop 1440×1000** (`docHeight 5284`, auth, MOCEF workspace open on Export tab):
   - **down-70 (scrollY 2999): 2 overlaps / 0 center** — fixed `.back-to-top` (rect `{x:1302,y:938,w:120,h:44}`, `z-index: 30`, `right:18px`, `bottom:18px`) covers the right side of the sort `<select>` in `.applications-controls` (target rect `{x:933,y:938,w:461,h:39}`) at top-right `(1392,940)` and bottom-right `(1392,975)`; actual rect intersection ≈ 92×39 px (`x 1302..1394`, `y 938..977`), i.e. includes the select's right/dropdown area. Center `(1163,957)` not covered.
   - **up-50 (scrollY 2142): 5 overlaps / 1 center** — sticky `.navbar.navbar-glass` (`{0,0,1440,74}`, z 40) covers `h3#applications-career-title` "Karriere & Kontext" (rect `{x:590,y:32,w:174,h:28}`); center `(677,46)` hits the navbar.
   - Other down samples (15/30/50/85/100 %) and top-0: 0 overlaps. Back-to-top present at all sampled positions except top-0.

4. **MOCEF workspace / applications tab mobile 390×844** (`docHeight 8427`, auth, MOCEF workspace open):
   - **down-70 (scrollY 5308): 1 overlap / 0 center** — `.back-to-top` (`{x:334,y:788,w:44,h:44}`, z 30) covers `h4.jm-cockpit-group-title` "Wiedervorlagen" (rect `{x:34,y:821,w:322,h:21}`) at bottom-right `(354,823)`.
   - **down-85 (scrollY 6446): 2 overlaps / 0 center** — fixed `.navbar-mini-menu.navbar-mini-menu--tucked` (`z-index: 41`, burger rect `{x:334,y:10,w:44,h:44}`) covers the quick-filter button "Überfällig" (`button.applications-quick-filter`, rect `{x:34,y:1,w:322,h:44}`) at bottom-right `(354,43)`; and `.back-to-top` covers the link "Originalanzeige öffnen" (rect `{x:51,y:794,w:288,h:21}`) at `(337,813)`.
   - **down-100 (scrollY 7583): 1 overlap / 0 center** — `.navbar-mini-menu--tucked` covers heading "Gehalt" (`h4`, rect `{x:51,y:-6,w:288,h:21}`) at top-right `(337,13)`.
   - **up-50 (scrollY 3792): 5 overlaps / 1 center** — sticky `.navbar.navbar-glass` (`{0,0,390,72}`, z 40) covers `h4#career-dashboard-title` "Career Intelligence" (rect `{x:47,y:13,w:249,h:24}`); center `(171,25)` hits the navbar.
   - No overlaps at down-15/30/50 or top-0; `.back-to-top` present at all down samples (44×44 at `right:12px`, `bottom:12px`).

#### UX-13 unknown answer
**Does a sticky/fixed element ever cover a heading/action? YES — measured.**
- Sticky `.navbar.navbar-glass` (z 40) covers heading centers on scroll-up (`#profile-status-title` at 1440, `#career-dashboard-title` at 390) and `#applications-career-title` at 1440 while scrolling up.
- Fixed `.back-to-top` (z 30) and `.navbar-mini-menu--tucked` (z 41) overlap edges of actions/headings on mobile/desktop (sort select 92×39 px overlap; quick filter "Überfällig"; footer link; "Gehalt"/"Wiedervorlagen").
- The sticky dashboard sidebar (`.dashboard-v2__navigation-card`) and sticky results header did not produce any measured overlap in these samples.

#### Dialog positions (help dialog, job detail)
- **Job detail from watchlist, 1440:** overlay `.job-detail-overlay`, dialog `.job-detail` rect `{x:240,y:101,w:960,h:798}` inside 1440×1000; close 44×44; focus inside dialog; 0 overlaps after scrolling dialog/body to bottom; no `.back-to-top` while open.
- **Job detail from watchlist, 390:** rect `{x:12,y:12,w:366,h:820}` inside 390×844; close 44×44; focus inside; inner `.job-detail__body` scrollable (scrollHeight 937 vs clientHeight 507); 0 overlaps at bottom after inner scroll.
- **Help dialog general, 1440:** `.help-dialog.user-help-dialog` rect `{x:200,y:40,w:1040,h:920}` inside 1440×1000; backdrop `.help-dialog-backdrop` fixed covers viewport, `z-index: 92`; close 44×44; focus inside; dialog overflow-y auto (`scrollHeight 1528` vs `clientHeight 918`); 0 overlaps after scrolling to bottom.
- **Help dialog workflow, 1440:** same shell rect `{200,40,1040,920}`; `scrollHeight 1894` vs `clientHeight 918`; 0 overlaps after bottom scroll.
- **BackToTop vs open dialogs:** on scrolled `/profil` (BackToTop `.back-to-top` present before open, rect `{1302,938,120,44}`) and scrolled `/search` results (`.back-to-top.back-to-top--results` present before open), opening the help dialog results in **zero `.back-to-top` nodes in the DOM** during the dialog (scroll lock sets `body position:fixed; top:-scrollY`, restores after close; `BackToTopButton` unmounts on `aria-modal="true"`). Same for job detail. No visible back-to-top behind a dialog.

#### Safe-area notes (emulation limitation)
- Headless Chromium reports `env(safe-area-inset-*) = 0px`; computed offsets observed are the CSS fallbacks: `.back-to-top` `right/bottom` = 18px desktop, 12px at ≤430px; `z-index: 30`; results variant `.back-to-top--results` 16px / 12px with safe-area calc.
- CSS uses `env(safe-area-inset-*)` in `.back-to-top`, `.job-detail-overlay`, `.application-apply-overlay`/`.application-handoff-overlay`, `.navbar-mini-menu`, `.demo-banner`, `--results` BackToTop, CV builder overlays.
- Safe-area env is **not** used in `.help-dialog-backdrop` (`padding: 12px`), `.mocef-help-backdrop` (`padding: 16px`) or `.mobile-menu` (`padding: 80px 32px 32px`) — relevant for WG-B/WG-D if notched devices matter.

---

## 3. Design contract notes (actual tokens/classes and BEFORE values)

### Global tokens (`src/styles.css :root`)
`--bg: #0EA5A6`; `--page-bg: #f8fafc`; `--surface: #ffffff`; `--text: #1b2333`; `--muted: #6b6255`; `--brand: #0d9488`; `--brand-dark: #0f766e`; `--brand-light: #a7f3d3`; `--accent: #22d3ee`; `--border: #e5e7eb`; `--border-primary: #5afff0`; `--radius: 14px`; `--radius-sm: 4px`; `--radius-md: 8px`; `--radius-lg: 10px`; `--radius-2xl: 30px`; `--surface-form: #fffdf9`; `--badge-bg: #eeece3`; `--badge-text: #5a5140`; `--btn-gradient-primary` / `--btn-gradient-secondary` (teal/blue linear gradients); `--shadow`, `--shadow-md`, `--shadow-lg`; spacing/type scales (`--space-*`, `--text-*`).

### Watchlist cards / Merkliste (`JobWatchlist.tsx`, `.job-watchlist*`)
- Container `.job-watchlist`: `background: var(--surface)` (#fff), `border: 1px solid var(--border)`, `border-radius: var(--radius-md)` = 8px, `padding: 14px 16px`, `margin: 0 0 18px`. List `.job-watchlist__list`: single column below 760px, `grid-template-columns: repeat(auto-fit, minmax(min(100%,320px), 1fr))` at ≥760px (2 columns at 1440).
- Header `.job-watchlist__header h2` 1.15rem; count `.watchlist-count`: `background: var(--badge-bg)` #eeece3, text #5a5140, `border: 1px solid var(--border-primary)` #5afff0, radius 999px, min-height 28px, 13.12px bold.
- Card `.watchlist-card`: **`background: var(--bg)` → computed `rgb(14, 165, 166)` (#0EA5A6 teal)**, `border: 1px solid var(--border)`, `border-radius: var(--radius-sm)` = 4px, padding 12×14px (12px mobile), text `var(--text)` #1b2333; `.watchlist-card .meta` color `var(--muted)` #6b6255; company `.company` uses muted color/600 weight; description `.watchlist-card__description` 0.88rem.
- Actions: `.job-actions` buttons 44px min-height; `.watchlist-remove` white bg, `border: 1px solid var(--border-primary)` #5afff0, radius 4px, 8×14 padding, 44px; `.watchlist-toggle` same geometry, active `.is-active`: `background: color-mix(in srgb, var(--accent) 18%, var(--surface))`, `border-color: var(--accent)`; `.job-action--primary` uses primary gradient/teal border from `.letter-btn`/job-action rules; `.job-action--secondary` uses secondary button tokens (`--btn-gradient-secondary`, `--border-primary`).
- Before look: teal cards with dark text and muted/brown-ish meta, white secondary buttons with bright cyan `#5afff0` borders, 4px radius; touch targets ≥44px (measured 44px).

### Profile section switcher, dashboard nav, mobile drawer (`DashboardNavigation.tsx`, `Navbar.tsx`)
- `.dashboard-section-switcher` display grid gap 4px; label `.dashboard-section-switcher__label` inside `.layout-profile-command` is `#dffbff` with text-shadow, 12px uppercase/letter-spacing; `#dashboard-section-select` (id) width 100%, min-height 48px, padding 10×12px, radius 8px, `border: 1px solid rgba(14,165,233,0.38)`, `background: rgba(255,255,255,0.92)`, text #1b2333, 16px/700; focus outline 3px `var(--accent)` (or profile override rgba cyan). Mobile `.dashboard-v2__mobile-nav` displayed below 768px; sidebar card hidden below 768px.
- Desktop sidebar `.dashboard-v2__navigation-card.aurora-card`: `position: sticky`, `top: calc(var(--navbar-height, 61px) + 16px)`, radius 14px, border `1px solid rgba(34,211,238,0.38)`, glass gradient + `backdrop-filter: blur(16px)`, `padding: 32px`, z-index auto (no explicit z-index); heading color #083344. Active item `.aurora-sidebar-item.aurora-sidebar-active` / `.ui-dashboard-navigation__button`: min-height 44px, radius 8px, `border: 1px solid color-mix(in srgb, var(--accent) 44%, var(--border))` (profile override computed `rgba(14,165,233,0.72)`), `background: color-mix(in srgb, var(--accent) 16%, var(--surface))` (profile computed `rgba(255,255,255,0.48)` + cyan gradient), `box-shadow: inset 3px 0 0 var(--accent)`, font-weight 700; text computed `rgb(7,89,133)`.
- Navbar `.navbar` sticky top 0 z 40, glass variant `.navbar-glass`; `.navbar.scrolled` slides out via `top: calc(0px - var(--navbar-height))`.
- Mobile nav: `.navbar-mini-menu` fixed z 41, `right: max(12px, env(safe-area-inset-right))`, top centered on navbar; `.navbar-mini-menu--tucked` `top: max(10px, env(safe-area-inset-top))`; `.burger` 44×44 (`z-index 52`); `.mobile-overlay` + `.mobile-menu` (portal, fixed drawer, width ~80vw = 312px at 390, full height, white bg, padding `80px 32px 32px`, active link `.mobile-link.nav-link-active` color `#0f766e` = brand-dark, links 18.4px / min-height 44px / padding 12px 0).
- Before look: full-width native-looking 48px select with cyan-tinted border; mobile drawer slides from right covering ~80% width; mobile hamburger floats top-right at 44×44.

### MOCEF Exchange workspace (`MocefExchangeWorkspace.tsx`, `.mocef-*`)
- `.mocef-workspace`: margin `18px 0 22px`, padding 16px (12px ≤700px), `border: 1px solid var(--border)`, radius `var(--radius)` = 14px, background `color-mix(in srgb, var(--surface) 92%, transparent)` (computed `srgb 1 1 1 / 0.92`). Header `.mocef-workspace__bar` flex wrap space-between with h3 + subtitle; buttons use `.btn-ghost` ("Hilfe", "MOCEF-Arbeitsbereich öffnen/schließen").
- Panel `.mocef-workspace__panel` top border `1px solid var(--border)`; tabs `.mocef-tabs` border-bottom `1px solid var(--border)`, buttons border 0 transparent, min-height 44px, padding 10×12px, muted colour; active tab `[aria-selected="true"]` color `var(--text)` + `border-bottom: 2px solid var(--accent)` + bold. Note computed tab font-size 13.33px (tabs do not inherit `font: inherit`, default UA button font).
- Content: `.mocef-selection ul` max-height 180px overflow auto; `.mocef-privacy` fieldset border `1px solid var(--border)` radius 4px padding 10px; `.mocef-export__actions` flex/gap/wrap with `.btn-ghost` secondary buttons (white bg, border `var(--border)`, radius 4px, padding 8×16, min-height 44px, color `rgb(55,80,110)`) and primary `.letter-btn` ("Alles exportieren", `--btn-gradient-primary`, border `1px solid rgba(13,148,136,0.4)`, radius 4px, min-height 44px, 14px).
- Before look: workspace sits as a white translucent card inside the applications tab; tabs are plain text with a 2px cyan underline; primary export button is the only gradient/teal-bordered button; mobile single column with workspace card at top of applications content.

### Career Dashboard KPI + Career Context editor (`CareerDashboard.tsx`, `CareerContextExchange.tsx`, `ApplicationsSection.tsx`)
- `.applications-cockpit`: flex column gap 14px; inside `.layout-profile-command` background `rgba(241,251,255,0.72)`, radius `--radius-lg` 10px. Section heads `.jm-cockpit-section-head` with position pill `.jm-cockpit-section-position` (white bg, #1b2333 text, border `var(--border)`, radius 999px, `--text-xs`), group title `.jm-cockpit-group-title` (`--text-sm`, #1b2333).
- `.applications-career` section, `.career-dashboard`: white bg, border `1px solid var(--border)`, radius `var(--radius)` 14px, padding 16px (12px ≤640px); head h3 18px? (component h3); metric card `.career-dashboard__card`: background `var(--surface-form)` = #fffdf9, border `1px solid var(--border)`, radius 4px, padding 12px, grid gap 4px; label/scope `var(--muted)` 12px; value `.career-dashboard__value` `1.5rem` (24px). `.applications-metric-card`: white bg, border `var(--border)`, radius 4px, padding 12px, value clamp 1.35–1.9rem. `.career-planning` white card border/radius 14px padding 16px.
- **CareerContextExchange BEFORE has no scoped layout/card styling**: the component renders a bare `<section>` with plain heading/paragraph/label, no `.career-*` card/border/padding class (only `.career-context-exchange__session-note` class without matching layout; computed 16px text, no border/bg). Textarea `#career-context-markdown.jm-cockpit-markdown-editor` has only `min-height: 220px; resize: vertical` from CSS — computed browser UA defaults: `border: 1px solid rgb(118,118,118)`, radius 0, font-size 13.33px monospace?, background #fff, width ~182px (default cols=20) at 1440. Action buttons `.career-context-exchange__actions button` have **no CSS at all**: computed UA defaults `background rgb(239,239,239)`, `border 2px outset`, `border-radius 0`, `font-size 13.33px`, height ~21px (no 44px touch target, no focus-visible styling). This is the concrete before gap for WG-C.

### Help dialogs + duplicated intro (`UserHelpDialog.tsx`, `HelpDialogFrame.tsx`, `MocefHelpDialog.tsx`)
- Shared shell: `.help-dialog-backdrop` fixed inset 0, z-index 92, grid place-items center, padding 12px, background `rgba(2,12,24,0.72)`, no safe-area env. `.help-dialog` width `min(1100px, calc(100vw - 24px))` (`.user-help-dialog` min 1040px), max-height 92vh, overflow auto, overscroll-behavior contain, padding 18px (12px ≤767px, width calc(100vw-16px) ≤420px), background `var(--surface)`, color `var(--text)`, border `1px solid var(--border)`, radius `var(--radius)` 14px, `box-shadow: var(--shadow)`. `.help-dialog__head` flex space-between; `.help-dialog__title` clamp(1.35rem, 3vw, 1.75rem) line-height 1.2; `.help-dialog__intro` color `var(--muted)`; `.help-dialog__close` 44×44 transparent no border, focus outline 3px `var(--accent)`.
- General content: `.user-help-dialog__body` margin-top 10px; `.user-help-brand` brand eyebrow; `.user-help-lede` muted; `.user-help-section-title` 21.12px; step cards `.user-help-step` (rounded 4px border etc.), `.user-help-tag`; documents panel `.user-help-panel`; `.user-help-doc`; FAQ `<details>`; footer `.user-help-footer` 12.48px muted with 1px top border. Before screenshot shows **duplicated intro text**: head shows `help.general.title` "Ihr Weg zur Bewerbung" + `help.general.intro` "Passende Stellen finden, Ihre Unterlagen vorbereiten und den Überblick über Ihre Bewerbungen behalten."; body immediately repeats brand "MAYS JOB MATCHER · HILFE" + `user-help-lede` with the identical sentence "Passende Stellen finden, Ihre Unterlagen vorbereiten und den Überblick über Ihre Bewerbungen behalten.".
- Workflow content: head title "Von der Stelle zur Bewerbung" + `help.workflow.intro` "Merken Sie interessante Angebote, bereiten Sie Ihre Unterlagen vor oder erfassen Sie eine bereits abgeschickte Bewerbung – direkt aus Ihrer Stellensuche."; body repeats brand "MAYS JOB MATCHER · HILFE ZUR STELLENSUCHE" + same sentence again. `.user-help-flow` / `.user-help-flow__lane` white bg, border `var(--border)`, radius 12px, padding 12px; arrow color `var(--brand-dark)` #0f766e; 3 lanes at 1440, single column ≤767px.
- MOCEF help dialog shell (`.mocef-help-backdrop` z 90, padding 16px, background rgba(2,12,24,0.72); `.mocef-help-dialog` min(1100px, 96vw), max-height 92vh, overflow auto, padding 18px, radius 14px, white bg, border) shares `.help-dialog__close` 44px rule; it is not captured as a before screenshot (not requested; mode mocked/harness verified in earlier acceptance).
- Primary/secondary buttons overall: `.letter-btn` = primary gradient/border/teal-tinted (also reused for MOCEF primary export and application actions); `.btn-ghost` = white/transparent ghost secondary with 1px border, used for MOCEF helpers, help controls; `.job-action--primary` / `--secondary` modulate hierarchy on result/watchlist cards (exactly one primary action per action bar per prior contract).

### Accessibility / responsive observations
- Measured touch targets: watchlist toggle/remove 44px min-height; `#dashboard-section-select` 48px; dashboard nav buttons min-height 44px; mobile links 53px; help close 44×44; job detail close 44×44; MOCEF tabs min-height 44px; MOCEF buttons min-height 44px. Exception: CareerContextExchange native buttons ~21px high (no CSS) — likely needs WG-C remediation.
- Focus management verified: help dialog and job detail focus is inside dialog (`focusInside=true`), Escape closes, background scroll lock preserves position (body fixed top -scrollY, restored), BackToTop removed while modal open.
- Responsive: no horizontal overflow in captured states; mobile drawer occupies 312px of 390px; 1440 watchlist switches to 2-column auto-fit; MOCEF workspace works at 390 single column; profile switcher visible at 390.

---

## 4. Limitations / notes
- Captures use mocked `/api/**` + synthetic data and synthetic seeded OIDC session (no live backend, no Cognito metadata call, no real RIS).
- Chromium emulation (Playwright desktop/mobile viewport), not physical devices; `env(safe-area-inset-*)` is 0 in emulation, so safe-area behavior is verified from CSS rules + fallback computed values only. No touch/screen-reader device test.
- German (`de`) only, as requested.
- Harness is rerunnable with `--phase=after` (writes `docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/` and runs the same scroll/dialog probes); no product code was modified in this step.
- Per assignment, only `tests/e2e/jm-product-ux-finetuning-captures.mjs`, the 10 PNGs under `docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/` and this report were added. No wiki/docs page edits, no commits/push/deploy.
