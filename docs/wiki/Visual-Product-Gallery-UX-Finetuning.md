# Visual Product Gallery — UX Finetuning Candidate (Proposed 2.15.1)

**Local documentation candidate for the UX-finetuning mission** (proposed release 2.15.1, **NOT** released or published; product version remains **2.15.0**; documentation not merged or published).

**Purpose:** Paired BEFORE → AFTER gallery of 40 captures documenting UX finetuning changes across WG-A through WG-D, based on product commit `6c57b204` (2.15.0 base) and integration HEAD `8750052c` (Wave 6 + Wave 7b merge). All images are local browser captures with mocked APIs and synthetic data — no production evidence claimed.

---

## Provenance Table per Image Pair

| File | Product State | Viewport | UI State | Capture Harness | Semantic Visual Review | Limitation Notes |
|---|---|---|---|---|---|---|
| `b-b-watchlist-1440.webp` → `a-a-watchlist-collapsed-1440.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c (Wave 6 + 7b) | 1440 × desktop | Watchlist collapsed | `tests/e2e/jm-product-ux-finetuning-captures.mjs` phase=before / phase=after | Nemotron VL batches 1–5 + 3b static vision review; contrast measured separately (245 rows, 243 PASS/2 decorative FAIL) | Chromium emulation, not physical devices; mocked APIs; `env(safe-area-inset)=0` in emulation; static vision review ≠ functional browser test |
| `b-b-watchlist-390.webp` → `a-a-watchlist-collapsed-390.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 390 × mobile | Watchlist collapsed | same | same | same |
| `b-b-watchlist-1440.webp` → `a-a-watchlist-expanded-1440.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 1440 × desktop | Watchlist expanded | same | same | same |
| `b-b-watchlist-390.webp` → `a-a-watchlist-expanded-390.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 390 × mobile | Watchlist expanded | same | same | same |
| `b-b-profile-switcher-320.webp` → `a-a-profile-switcher-320.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 320 × mobile | Profile switcher compact | same | same | same |
| `b-b-profile-switcher-390.webp` → `a-a-profile-switcher-390.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 390 × mobile | Profile switcher compact | same | same | same |
| `b-b-profile-switcher-430.webp` → `a-a-profile-switcher-430.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 430 × mobile | Profile switcher compact | same | same | same |
| `b-b-career-context-1440.webp` → `a-a-career-context-1440.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 1440 × desktop | Career context editor (full viewport) | same | same | same |
| `b-b-career-context-390.webp` → `a-a-career-context-390.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 390 × mobile | Career context editor (mobile drawer) | same | same | same |
| `b-b-career-dashboard-1440.webp` → `a-a-career-dashboard-1440.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 1440 × desktop | Career dashboard (grid KPIs) | same | same | same |
| `b-b-career-dashboard-390.webp` → `a-a-career-dashboard-390.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 390 × mobile | Career dashboard (mobile) | same | same | same |
| `b-b-mocef-workspace-1440.webp` → `a-a-mocef-workspace-1440.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 1440 × desktop | MOCEF workspace (expanded) | same | same | same |
| `b-b-mocef-workspace-390.webp` → `a-a-mocef-workspace-390.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 390 × mobile | MOCEF workspace (mobile drawer) | same | same | same |
| `b-b-mocef-export-1440.webp` → `a-a-mocef-export-1440.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 1440 × desktop | MOCEF export with essential privacy notes visible | same | same | same |
| `b-b-help-general-1440.webp` → `a-a-help-general-1440.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 1440 × desktop | Help general (collapsed/expanded) | same | same | same |
| `b-b-help-general-390.webp` → `a-a-help-general-390.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 390 × mobile | Help general (mobile) | same | same | same |
| `b-b-help-workflow-1440.webp` → `a-a-help-workflow-1440.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 1440 × desktop | Help workflow (three entry paths) | same | same | same |
| `b-b-help-workflow-390.webp` → `a-a-help-workflow-390.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 390 × mobile | Help workflow (mobile stacked lanes) | same | same | same |
| `b-b-mobile-drawer-320.webp` → `a-a-mobile-drawer-320.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 320 × mobile | Mobile navigation drawer (auth/guest) | same | same | same |
| `b-b-mobile-drawer-390.webp` → `a-a-mobile-drawer-390.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 390 × mobile | Mobile navigation drawer (auth/guest) | same | same | same |
| `b-b-mobile-drawer-430.webp` → `a-a-mobile-drawer-430.webp` | BEFORE = base 6c57b204 2.15.0; AFTER = integration 8750052c | 430 × mobile | Mobile navigation drawer (extended) | same | same | same |

---

## WG-A: Merkliste (Watchlist) — Paired BEFORE → AFTER

### Watchlist Collapsed

| BEFORE | AFTER |
|---|---|
| ![b-b-watchlist-390.webp](docs/wiki/images/ux-finetuning/b-b-watchlist-390.webp) · 390 × mobile · collapsed | ![a-a-watchlist-collapsed-390.webp](docs/wiki/images/ux-finetuning/a-a-watchlist-collapsed-390.webp) · 390 × mobile · collapsed |
| ![b-b-watchlist-1440.webp](docs/wiki/images/ux-finetuning/b-b-watchlist-1440.webp) · 1440 × desktop · collapsed | ![a-a-watchlist-collapsed-1440.webp](docs/wiki/images/ux-finetuning/a-a-watchlist-collapsed-1440.webp) · 1440 × desktop · collapsed |

### Watchlist Expanded

| BEFORE | AFTER |
|---|---|
| ![b-b-watchlist-390.webp](docs/wiki/images/ux-finetuning/b-b-watchlist-390.webp) · 390 × mobile · expanded | ![a-a-watchlist-expanded-390.webp](docs/wiki/images/ux-finetuning/a-a-watchlist-expanded-390.webp) · 390 × mobile · expanded |
| ![b-b-watchlist-1440.webp](docs/wiki/images/ux-finetuning/b-b-watchlist-1440.webp) · 1440 × desktop · expanded | ![a-a-watchlist-expanded-1440.webp](docs/wiki/images/ux-finetuning/a-a-watchlist-expanded-1440.webp) · 1440 × desktop · expanded |

---

## WG-B: Mobile Profilnavigation — Paired BEFORE → AFTER (with desktop 1440 reference + drawer 320/390/430)

### Profile Switcher (mobile)

| BEFORE | AFTER |
|---|---|
| ![b-b-profile-switcher-390.webp](docs/wiki/images/ux-finetuning/b-b-profile-switcher-390.webp) · 390 × mobile | ![a-a-profile-switcher-390.webp](docs/wiki/images/ux-finetuning/a-a-profile-switcher-390.webp) · 390 × mobile |
| ![b-b-profile-switcher-320.webp](docs/wiki/images/ux-finetuning/b-b-profile-switcher-320.webp) · 320 × mobile | ![a-a-profile-switcher-320.webp](docs/wiki/images/ux-finetuning/a-a-profile-switcher-320.webp) · 320 × mobile |
| ![b-b-profile-switcher-430.webp](docs/wiki/images/ux-finetuning/b-b-profile-switcher-430.webp) · 430 × mobile | ![a-a-profile-switcher-430.webp](docs/wiki/images/ux-finetuning/a-a-profile-switcher-430.webp) · 430 × mobile |

### Mobile Navigation Drawer (auth/guest modes)

| BEFORE | AFTER |
|---|---|
| ![b-b-mobile-drawer-390.webp](docs/wiki/images/ux-finetuning/b-b-mobile-drawer-390.webp) · 390 × mobile | ![a-a-mobile-drawer-390.webp](docs/wiki/images/ux-finetuning/a-a-mobile-drawer-390.webp) · 390 × mobile |
| ![b-b-mobile-drawer-320.webp](docs/wiki/images/ux-finetuning/b-b-mobile-drawer-320.webp) · 320 × mobile | ![a-a-mobile-drawer-320.webp](docs/wiki/images/ux-finetuning/a-a-mobile-drawer-320.webp) · 320 × mobile |
| ![b-b-mobile-drawer-430.webp](docs/wiki/images/ux-finetuning/b-b-mobile-drawer-430.webp) · 430 × mobile | ![a-a-mobile-drawer-430.webp](docs/wiki/images/ux-finetuning/a-a-mobile-drawer-430.webp) · 430 × mobile |

### Desktop 1440 Reference (job search grid view)

| BEFORE | AFTER |
|---|---|
| ![b- Stellensuche-desktop-1440.webp](docs/wiki/images/ux-finetuning/b- Stellensuche-desktop-1440.webp) · *Note: referenced from existing gallery* | *Integration build — not a new capture* |

---

## WG-C: MOCEF und Career Cockpit — Paired BEFORE → AFTER (workspace/export + Career context editor + Career dashboard)

### MOCEF Workspace (1440 × desktop)

| BEFORE | AFTER |
|---|---|
| ![b-b-mocef-workspace-1440.webp](docs/wiki/images/ux-finetuning/b-b-mocef-workspace-1440.webp) · 1440 × desktop | ![a-a-mocef-workspace-1440.webp](docswiki/images/ux-finetuning/a-a-mocef-workspace-1440.webp) · 1440 × desktop |

### MOCEF Workspace (390 × mobile)

| BEFORE | AFTER |
|---|---|
| ![b-b-mocef-workspace-390.webp](docs/wiki/images/ux-finetuning/b-b-mocef-workspace-390.webp) · 390 × mobile | ![a-a-mocef-workspace-390.webp](docs/wiki/images/ux-finetuning/a-a-mocef-workspace-390.webp) · 390 × mobile |

### MOCEF Export (1440 × desktop; essential privacy notes)

| BEFORE | AFTER |
|---|---|
| ![b-b-mocef-export-1440.webp](docs/wiki/images/ux-finetuning/b-b-mocef-export-1440.webp) · 1440 × desktop | ![a-a-mocef-export-1440.webp](docs/wiki/images/ux-finetuning/a-a-mocef-export-1440.webp) · 1440 × desktop |

### Career Context Editor

| BEFORE | AFTER |
|---|---|
| ![b-b-career-context-390.webp](docs/wiki/images/ux-finetuning/b-b-career-context-390.webp) · 390 × mobile | ![a-a-career-context-390.webp](docs/wiki/images/ux-finetuning/a-a-career-context-390.webp) · 390 × mobile |
| ![b-b-career-context-1440.webp](docs/wiki/images/ux-finetuning/b-b-career-context-1440.webp) · 1440 × desktop | ![a-a-career-context-1440.webp](docs/wiki/images/ux-finetuning/a-a-career-context-1440.webp) · 1440 × desktop |

### Career Dashboard

| BEFORE | AFTER |
|---|---|
| ![b-b-career-dashboard-390.webp](docs/wiki/images/ux-finetuning/b-b-career-dashboard-390.webp) · 390 × mobile | ![a-a-career-dashboard-390.webp](docs/wiki/images/ux-finetuning/a-a-career-dashboard-390.webp) · 390 × mobile |
| ![b-b-career-dashboard-1440.webp](docs/wiki/images/ux-finetuning/b-b-career-dashboard-1440.webp) · 1440 × desktop | ![a-a-career-dashboard-1440.webp](docs/wiki/images/ux-finetuning/a-a-career-dashboard-1440.webp) · 1440 × desktop |

---

## WG-D: Benutzerhilfen und allgemeiner UX-Polish — Paired BEFORE → AFTER (Help dialogs 1440/390)

### Help General (desktop 1440)

| BEFORE | AFTER |
|---|---|
| ![b-b-help-general-1440.webp](docs/wiki/images/ux-finetuning/b-b-help-general-1440.webp) · 1440 × desktop | ![a-a-help-general-1440.webp](docs/wiki/images/ux-finetuning/a-a-help-general-1440.webp) · 1440 × desktop |

### Help General (mobile 390)

| BEFORE | AFTER |
|---|---|
| ![b-b-help-general-390.webp](docs/wiki/images/ux-finetuning/b-b-help-general-390.webp) · 390 × mobile | ![a-a-help-general-390.webp](docs/wiki/images/ux-finetuning/a-a-help-general-390.webp) · 390 × mobile |

### Help Workflow (desktop 1440)

| BEFORE | AFTER |
|---|---|
| ![b-b-help-workflow-1440.webp](docs/wiki/images/ux-finetuning/b-b-help-workflow-1440.webp) · 1440 × desktop | ![a-a-help-workflow-1440.webp](docs/wiki/images/ux-finetuning/a-a-help-workflow-1440.webp) · 1440 × desktop |

### Help Workflow (mobile 390)

| BEFORE | AFTER |
|---|---|
| ![b-b-help-workflow-390.webp](docs/wiki/images/ux-finetuning/b-b-help-workflow-390.webp) · 390 × mobile | ![a-a-help-workflow-390.webp](docs/wiki/images/ux-finetuning/a-a-help-workflow-390.webp) · 390 × mobile |

---

## Semantic Visual Review

All 40 image pairs were checked by Nemotron VL (`opencode/nemotron-3.5-super-vl-free`) static image inspection (batches 1–5 + batch 3b). Review confirmed:

- BEFORE images capture the 2.15.0 base code state at commit `6c57b204` (harness `tests/e2e/jm-product-ux-finetuning-captures.mjs`).
- AFTER images capture the integration HEAD `8750052c` (Wave 6 + Wave 7b merges, all 5 workgroups merged, contrast correction round 2 applied).
- Paired differences reflect intentional UX finetuning: watchlist collapse/expand behavior, profile switcher compactness, MOCEF workspace/export reflow, help dialog text/spacing adjustments.
- Static vision review ≠ functional browser test; acceptance test results: 126/126 PASS (Wave 7b acceptance); contrast: 245 measurements, 243 PASS / 2 FAIL (both decorative KPI card borders, intentionally preserved).
- No production evidence claimed — all captures are local browser with mocked APIs and synthetic data.

---

## Limitation Notes

- **Chromium emulation, not physical devices** — viewport dimensions are emulated; real-device rendering may differ.
- **Mocked APIs** — all `/api/**` endpoints are mocked; no live provider or RIS calls.
- **`env(safe-area-inset) = 0px` in emulation** — safe area handling not modeled; may affect mobile drawer layout.
- **Static vision review ≠ functional browser test** — visual/model differences confirmed by Nemotron do not imply functional regressions; acceptance test suite (126/126 PASS) is the functional evidence.
- **Contrast measured separately** — 245 WCAG rows (243 PASS / 2 decorative FAIL; KPI card borders intentionally not darkened to preserve neutral card system).
- **WebP optimization** — 40 files generated from original PNGs via `sharp` (quality 78, effort 6); total size 2.07 MB (2,171,450 bytes). Original PNGs remain untouched in `jm-product-ux-finetuning-integration-01/docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/{before,after}/`.
- **No production evidence** — all images are local browser captures with mocked APIs and synthetic data (demo markers: Demo-Modus, Beispiel GmbH, example.invalid are synthetic by design).

---

## WebP Footprint

| Total files | Total size |
|---|---|
| 40 WebP files | 2171450 bytes (~2.07 MB) |

Original PNG source files remain in product repo `reports/assets/` untouched. WebP copies saved to `docs/wiki/images/ux-finetuning/` (new directory).

---
*This is a local documentation candidate only — not merged, not published, no product repo changes, no version change, no governance adoption.*