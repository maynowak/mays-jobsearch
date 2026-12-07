# MOCEF UX Hotfix — Browser Evidence

Synthetic demo session only; no real applications, contacts, CV data or secrets.

| Browser | Viewport | File |
|---|---|---|
| Chromium | Desktop 1440 | [chromium-desktop-viewport.png](chromium-desktop-viewport.png) · [full page](chromium-desktop-full.png) |
| Chromium | Mobile 390 | [chromium-mobile-viewport.png](chromium-mobile-viewport.png) · [full page](chromium-mobile-full.png) |
| Firefox | Desktop 1440 | [firefox-desktop-viewport.png](firefox-desktop-viewport.png) · [full page](firefox-desktop-full.png) |
| Firefox | Mobile 390 | [firefox-mobile-viewport.png](firefox-mobile-viewport.png) · [full page](firefox-mobile-full.png) |

Observed: rapid check/uncheck of all five optional export fields, empty repository state, preserved selection after repository rerender, no page errors, no horizontal overflow, and no navbar/workspace overlap after scroll-to-top. A full-page screenshot with a fixed navbar can look like an overlap; element-rectangle checks at the top confirmed no overlap.
