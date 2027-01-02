# MAYS-JM-FACE-COMPOSITION-05 — HR Navigation Glass Alignment

## Result

The Career navigation card uses a translucent Aurora background (white/cyan gradients), a 16px backdrop blur and translucent navigation items. The HR compact navigation card was still opaque, obscuring the left-face treatment. HR compact now reuses the Career card’s background, blur, border/shadow character and item/active states. HR wide remains unchanged and opaque behind the face layer.

The HR compact main content continues to use the matched Career fill `rgba(255,255,255,0.86)` and 14px blur from Surface Alignment 01. The left face is visible through compact navigation; the right face remains softly visible through the main work surface at 1650px and above. Below 1650px the faces remain behind/side of the outer mask.

## Evidence

- Updated screenshots: `docs/evidence/MAYS-JM-FACE-COMPOSITION-05/hr-compact/process-{1440,1649,1650,1651,1920}.png`.
- Compact matrix `node tests/e2e/mays-hr-dual-layout-design-04.mjs`: PASS at 11 widths; asserts Career-matching navigation blur/gradient, responsive face layer, forms, keyboard, navigation and no new storage/API requests.
- Existing `node tests/e2e/jm-hr-workspace-isolation-acceptance-01.mjs`: PASS at 320/390/430/768/1024/1440, keyboard, DE/EN, functional HR modules and no additional API requests.
- `npm run build`: PASS (existing Vite config/large-chunk warnings remain).
- `npm run audit:check`: PASS, no new findings.

## Scope and status

Only HR compact navigation surface styling and its visual assertion/screenshots changed. HR wide, layout widths, Career behavior, navigation/form logic, persistence, API, permissions and consent logic are unchanged. Owner visual acceptance remains pending; no merge, release or manual deployment.
