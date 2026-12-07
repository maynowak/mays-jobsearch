# JM-MOCEF-UX-HOTFIX-01 — Checkbox Runtime Regression

- **Impact:** PATCH (2.9.1 candidate)
- **Base main:** `fd3436213d9bacf7d6de9e932ed00ba5ec35a387`
- **Branch:** `feature/jm-mocef-ux-hotfix-01`
- **Fix commit:** `22015634fee217c6f0b2343e5cc15507069e9ed9`
- **Release-tooling commit:** `77fe64aa38f571c0b40a62271c22fb891d3844d1`
- **Draft PR:** #113 — https://github.com/maynowak/mays-jobsearch/pull/113
- **Status:** PATCH candidate; all local gates green; owner merge/deployment/tag gate pending.

> **Historical basis:** This report documents the 2.9.1 candidate on base `fd34362`. It was superseded by 2.10.0 before merge; the fix continues in the 2.10.1 candidate. The 2.9.1 release-tooling suite was 64/64; the integrated 2.10.1 suite is 69/69.

## 1. Root cause

The five optional MOCEF export checkboxes read `event.currentTarget.checked` inside the functional `setSelection` updater. React invokes that updater after the event handler; `currentTarget` is then `null`.

Captured historical runtime stack trace (2.9.1 report; no separate red-before-green run):

```
TypeError: Cannot read properties of null (reading 'checked')
  at src/components/MocefExchangeWorkspace.tsx:329
```

The global ErrorBoundary then replaced the page. Initial state and export defaults were not the cause.

## 2. Fix

- Capture `const checked = event.currentTarget.checked` synchronously in the event handler.
- Pass that captured boolean into `setSelection`.
- No state-shape, default, export-scope or design changes.
- Audited the remaining MOCEF event handlers: textarea value is already captured synchronously; direct `setConfirmed` is not inside a deferred updater; file/drop/help handlers read their event synchronously.

## 3. Regression coverage

`src/components/MocefExchangeWorkspace.privacy.test.tsx`:

- all five optional fields start unchecked;
- fast consecutive selection of all five remains checked;
- fast consecutive deselection returns all five to unchecked;
- selecting one field leaves the other four unchanged;
- selection survives a repository/applications rerender;
- synthetic remote mode shows the 2.9.0 remote-write block and the same checkbox behavior.

Existing MOCEF workspace and preview-invalidation tests remain green.

Final full suite: **2748 passed / 5 skipped**. Build, TypeScript, API syntax and `release:verify` (5/5) pass. Release-tooling regression suite: **64/64** in `prepare-release.test.mjs`.

## 4. Browser and UX acceptance

Local demo build, no production data:

- Chromium and Firefox;
- Desktop 1440×900 and Mobile 390×844;
- rapid selection/deselection of all five checkboxes;
- empty repository state rendered;
- selection preserved while the parent rerendered;
- no page errors;
- no horizontal overflow (`scrollWidth === clientWidth`);
- navbar and workspace rectangles do not overlap at scroll position 0;
- a full-page screenshot with a fixed navbar can visually suggest an overlap; this was verified as a screenshot artifact, not a DOM regression.

Evidence:

| Browser | Viewport | Evidence |
|---|---|---|
| Chromium | Desktop | [viewport](assets/JM-MOCEF-UX-HOTFIX-01/chromium-desktop-viewport.png) · [full page](assets/JM-MOCEF-UX-HOTFIX-01/chromium-desktop-full.png) |
| Chromium | Mobile | [viewport](assets/JM-MOCEF-UX-HOTFIX-01/chromium-mobile-viewport.png) · [full page](assets/JM-MOCEF-UX-HOTFIX-01/chromium-mobile-full.png) |
| Firefox | Desktop | [viewport](assets/JM-MOCEF-UX-HOTFIX-01/firefox-desktop-viewport.png) · [full page](assets/JM-MOCEF-UX-HOTFIX-01/firefox-desktop-full.png) |
| Firefox | Mobile | [viewport](assets/JM-MOCEF-UX-HOTFIX-01/firefox-mobile-viewport.png) · [full page](assets/JM-MOCEF-UX-HOTFIX-01/firefox-mobile-full.png) |


## 5. Privacy

- All optional export fields remain initially disabled.
- No checkbox enables another field automatically.
- No automatic export-scope expansion or data transfer is introduced.
- The fix only carries the already-user-selected boolean into state.

## 6. Release tooling compatibility

`release:prepare` was blocked by historical ledger data rather than MOCEF code:

- historical release IDs use numeric version points such as `rel-2026-12-03-2.4.0`;
- historical lifecycle statuses include `owner-approved` and superseded labels.

Minimal read-compatibility fix:

- new `--release` IDs remain strict `a-z0-9-` slugs;
- ledger reads accept only the historical numeric `x.y.z` suffix shape and the known historical status labels;
- duplicate, identity, source-commit, trace and integrity checks remain;
- no historical ledger entry is rewritten;
- unsafe dotted/traversal-shaped identifiers remain rejected;
- regression tests cover historical IDs, new dotted CLI rejection, traversal rejection and historical statuses.

`release:prepare --release rel-2026-12-07-2-9-1 --pr 113:PATCH --source-commit 77fe64a...` proposes `2.9.0 → 2.9.1`.

## 7. Backlog — not implemented here

Added P1: `JM-APPLICATION-RESILIENCE-AND-RECOVERY-01`.

Scope for a separate architecture/implementation task: modular error handling, safe navigation context, workspace recovery, draft protection and auth return-to. This hotfix does not implement general ErrorBoundary or recovery behavior.

## 8. Coordination and boundaries

- PR #112 (Privacy Consent Center) is not modified or merged by this hotfix.
- Shared docs (`AI_AUDITLOG.md`, changelog, report index) must be reconciled when integrating both branches.
- No RIS/AWS/Terraform/Cognito mutation, no provider call, no extra billing, no extra MOCEF feature.
