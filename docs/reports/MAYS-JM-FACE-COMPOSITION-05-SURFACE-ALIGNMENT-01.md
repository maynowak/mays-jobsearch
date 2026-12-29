# MAYS-JM-FACE-COMPOSITION-05 — Career/HR Surface Alignment

## Result

Aligned the desktop HR-compact functional panel with the Career panel’s `rgba(255,255,255,0.86)` glass fill and `blur(14px) saturate(1.08)` backdrop. This corrects the previous HR compact value of 0.82. The value applies at 1650px and above, where the compact/Career foreground face effect is active. Below 1650px compact remains opaque/masked; HR wide remains opaque and behind-mask at every width.

## Evidence

- Base: `feature/agent-jm-hr-workspace-settings-01 @ cb94d418e7ee7d1c5ad4158d23c2d7ebb164b13c`.
- Updated visual captures: `docs/evidence/MAYS-JM-FACE-COMPOSITION-05/hr-compact/process-{1650,1651,1920}.png`.
- Existing Career references: `docs/evidence/MAYS-JM-FACE-COMPOSITION-05/career/career-{1650,1651,1920}.png`.
- Compact dual-layout browser matrix: PASS, 11 widths including Career mode and HR compact; face composition, form, navigation, keyboard, isolation, no persistence/network.
- Existing HR/Career browser acceptance: PASS, 320/390/430/768/1024/1440, DE/EN, keyboard, no extra API requests.
- `npm run build`: PASS (pre-existing Vite config and large-chunk warnings).

## Scope and status

Only HR compact desktop main-surface styling changed; no Career behavior, navigation, forms, storage, permissions, API, backend or HR wide styling changed. No owner acceptance, merge, release or manual deployment is claimed. Owner visual acceptance remains pending.

## Git

This report and the surface update are prepared on `feature/agent-jm-hr-workspace-settings-01`; the final commit/remote SHA is recorded in the handoff after push verification.
