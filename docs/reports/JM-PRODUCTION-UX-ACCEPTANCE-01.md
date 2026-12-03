# JM-PRODUCTION-UX-ACCEPTANCE-01 — JM-UX-01…04

- **Status:** READY FOR OWNER VISUAL REVIEW
- **Basis:** `main` @ `2c05a2819c308a7194861366e5b5dc72b912ad6f` (Production-Stand)
- **Branch:** `feature/jm-production-ux-01`
- **Worktree:** separater Managed Worktree; PR #96 enthält keinen Produktcode (`src/`/`api/` leer) und wurde nicht verändert.
- **Version:** 2.2.0 unverändert; kein Main-Merge, kein Deployment, keine AWS-/RIS-/Cognito-Mutation, keine zusätzliche Abrechnung.

## Änderungen

### JM-UX-01 — Bewerbungen Loading UX

- Zustände getrennt: initiales Laden (Skeleton + Status), Refreshing (Daten bleiben sichtbar), Success, bestätigter Empty State, Fehler mit Retry.
- Empty State erst nach erfolgreichem vollständigem `list()`; bei Ladefehler erscheint kein irreführender Empty State. Ein fehlgeschlagener Refresh einer zuvor bestätigten leeren Liste nutzt die Refresh-Meldung, nicht die Initialfehlermeldung.
- Bei Repository-/Owner-Wechsel werden alte Bewerbungen nicht weiter angezeigt; verspätete Antworten werden über den bestehenden Abort-/Active-Guard ignoriert. Ein Refresh behält die bereits geladenen Daten.
- DE/EN-Statusmeldungen ergänzt; keine künstlichen Verzögerungen.
- Regressionstests: `src/components/ApplicationsLoadingUx.test.tsx` (6 Fälle, inkl. Refresh-Fehler mit Daten und mit bestätigter leerer Liste).

### JM-UX-02 — Responsive Statusübersicht

- Statusübersicht nutzt als eigenständige Zeile die gesamte Dashboard-Breite statt einer Hälfte der Zwei-Spalten-Hauptfläche.
- Desktop: fünf kompakte Statuskarten nebeneinander; <1280px drei, <900px zwei, <620px eine Spalte.
- Karten sind horizontale Icon-/Text-Karten; Labels und Detailtexte bleiben erhalten; Statusfarben bleiben immer mit Text kombiniert.
- Status-Labels und Icons verwenden dunklere State-Farben (`--green-strong`, `--amber-strong`, `--red-strong`) auf den hellen Tinten; die Labels erreichen damit rechnerisch ≥4,65:1 Kontrast (WCAG AA) über dem dunklen Profil-Hintergrund.

### JM-UX-03 — Navigation und May-Hilfe

- Fokus/Öffnen scrollt den Hilfebereich mit `scroll-margin-top` unter die Navigation; `prefers-reduced-motion` wird berücksichtigt.
- Solange die May-Hilfe geöffnet ist, nimmt die Hauptnavigation am normalen Dokumentfluss statt an der sticky Ebene teil (`body.may-help-open`). Dadurch kann sie den Hilfebereich weder beim Scrollen noch beim Wiederanzeigen überdecken; beim Schließen gilt wieder das sticky Verhalten. Das mobile Mini-Menü wird in diesem Zustand ausgeblendet.
- Reproduktion: Scrollen nach unten und Wiederanzeigen der Navigation überlappte den Hilfebereich (Before-Screenshot). Nachher ist die Navigation in diesem Zustand nicht mehr als Overlay über dem Hilfebereich.

### JM-UX-04 — Profile Background Optimization

- Die beiden unveränderten Derivate `jm-profile-dual-left.webp` / `jm-profile-dual-right.webp` liegen jetzt in einer **viewport-orientierten, fixierten** Hintergrundebene (`position: fixed`, `100dvh`, Fallback `100vh`).
- `background-size: contain` erhält das natürliche Seitenverhältnis (868×1569) und die ursprüngliche Komposition; kein `cover`-Zuschnitt mehr, keine Wiederholung.
- Die Bildfläche hängt nicht mehr an der Dokumenthöhe; der Profilinhalt scrollt darüber.
- Responsive Breiten: Desktop bis 620px je Seite, Tablet/Mobile reduziert; Mobile zusätzlich reduzierte Opazität für Kartenkontrast. Die horizontale Statusübersicht wurde mit der Hintergrundebene visuell abgestimmt.
- Das im Auftrag genannte Original `Ki-Hintergrund-Profil-duble.webp` ist im Repository nicht vorhanden; die vorhandenen, nicht neu generierten Derivate wurden unverändert verwendet.

## Vorher/Nachher-Evidenz

Assets unter `docs/reports/assets/JM-PRODUCTION-UX-ACCEPTANCE-01/` (WebP, 34 Dateien).

| Bereich | Before | After |
|---|---|---|
| Applications initial loading 1440 | [before-applications-loading-1440.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-applications-loading-1440.webp) | [after-applications-loading-1440.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-applications-loading-1440.webp) |
| Applications initial loading 390 | [before-applications-loading-390.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-applications-loading-390.webp) | [after-applications-loading-390.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-applications-loading-390.webp) |
| Applications empty/success 1440 | [before-applications-loaded-1440.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-applications-loaded-1440.webp) | [after-applications-loaded-1440.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-applications-loaded-1440.webp) |
| Applications empty/success 390 | [before-applications-loaded-390.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-applications-loaded-390.webp) | [after-applications-loaded-390.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-applications-loaded-390.webp) |
| Statusübersicht 1440 | [before-status-1440.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-status-1440.webp) | [after-status-1440.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-status-1440.webp) |
| Statusübersicht 390 | [before-status-390.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-status-390.webp) | [after-status-390.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-status-390.webp) |
| May-Hilfe offen 1440 | [before-may-help-1440.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-may-help-1440.webp) | [after-may-help-1440.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-may-help-1440.webp) |
| May-Hilfe offen 390 | [before-may-help-390.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-may-help-390.webp) | [after-may-help-390.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-may-help-390.webp) |
| May-Hilfe/Nav-Overlap 1440 | [before-may-help-nav-overlap-1440.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-may-help-nav-overlap-1440.webp) | [after-may-help-nav-overlap-1440.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-may-help-nav-overlap-1440.webp) |
| Hintergrund 1440 oben | [before-background-1440-top.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-background-1440-top.webp) | [after-background-1440-top.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-background-1440-top.webp) |
| Hintergrund 1440 gescrollt | [before-background-1440-scrolled.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-background-1440-scrolled.webp) | [after-background-1440-scrolled.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-background-1440-scrolled.webp) |
| Hintergrund 1280 oben | [before-background-1280-top.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-background-1280-top.webp) | [after-background-1280-top.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-background-1280-top.webp) |
| Hintergrund 1280 gescrollt | [before-background-1280-scrolled.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-background-1280-scrolled.webp) | [after-background-1280-scrolled.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-background-1280-scrolled.webp) |
| Hintergrund 768 oben | [before-background-768-top.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-background-768-top.webp) | [after-background-768-top.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-background-768-top.webp) |
| Hintergrund 768 gescrollt | [before-background-768-scrolled.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-background-768-scrolled.webp) | [after-background-768-scrolled.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-background-768-scrolled.webp) |
| Hintergrund 390 oben | [before-background-390-top.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-background-390-top.webp) | [after-background-390-top.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-background-390-top.webp) |
| Hintergrund 390 gescrollt | [before-background-390-scrolled.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/before/before-background-390-scrolled.webp) | [after-background-390-scrolled.webp](assets/JM-PRODUCTION-UX-ACCEPTANCE-01/after/after-background-390-scrolled.webp) |

## Verifikation

- `npm run build` PASS.
- Fokussierte Komponententests: Applications (inkl. neuer Loading-UX), DashboardV2, ProfileStatusOverview, MayHelp, ProfileParticles, ProfileCommandCenter PASS.
- Responsive Chromium-QA: 1440, 1280, 768, 390; kein horizontaler Overflow; Statusübersicht 5/3/2/1 Spalten; Hintergrund `fixed`/`contain` in allen Viewports; Hintergrund unverändert beim Scrollen.
- Cross-Browser: Firefox 1280 PASS (`fixed`, `contain`, kein Overflow). WebKit konnte auf dem Host nicht gestartet werden (fehlende Systembibliothek `libavif16`); iOS-Safari-Verhalten daher nicht automatisiert bestätigt, aber `100dvh` mit `100vh`-Fallback, `-webkit-mask-image` und kein `background-attachment: fixed` sind berücksichtigt.
- `jm-cv-ux-08-dual-ai-profile-background.mjs` auf viewport-orientierte Erwartung aktualisiert.
- Authentifizierte Production-/Owner-Abnahme bleibt separat erforderlich.

## Unabhängiges Review

- **Verdict: PASS** (keine HIGH/BLOCKER). Findings: M-1 (Navbar-Wiederanzeige ohne Scroll-Event), M-2 (visueller Offset/Überdeckung), M-3 (Label-Kontrast), M-4 (Pixel-Stabilität), L-1…L-5.
- Remediation: M-1/M-2 durch Fluss-Navigation bei offener May-Hilfe ersetzt; M-3 durch dunklere State-Farben; M-4 durch Pixel-Stabilitätsvergleich der Gesichterkanten; L-1/L-2 durch Refresh-Fehlerlogik + Tests; L-4 durch CSS-Breakpoint-Test; L-5 hier dokumentiert.
- Verbleibend (LOW, dokumentiert): Statusübersicht liegt als eigenständige Region außerhalb des `<main>`-Landmarks; iOS-Safari-WebKit konnte auf dem Host nicht gestartet werden.

## Execution Log

- Branch `feature/jm-production-ux-01`, Basis `2c05a28`; Worktree `.../worktrees/mays-jobsearch/production-ux-01`.
- Commits: `75e0d32` (UX-01), `48a5772` (UX-02/03), `8e0f317` (UX-04/Styles), `c0ed91e` (Evidence/Index), `f049eda` (Review-Remediation); alle `G`.
- `npm run build` → PASS.
- `npm ci` im Worktree (kein Symlink-`node_modules`) → 139 Pakete.
- `npm test` → **2555 passed / 5 skipped** nach Remediation; der einzige Zwischenfehler war der erwartete Report-Index-Drift vor der finalen Regeneration, danach separat grün.
- `npm run release:verify` → **5/5 PASS**.
- `node tests/e2e/jm-cv-ux-08-dual-ai-profile-background.mjs` → PASS für 1920/1440/768/390; `fixed`, `contain`, kein Overflow, Pixel-Stabilität für 1920/1440.
- `npm run test:e2e:profile-loading-ux-01` → PASS (5 Szenarien).
- `npm run test:e2e:profile-applications-responsive-fix-01` → PASS (Navigation/Accessibility).
- Chromium responsive QA 1440/1280/768/390; Firefox 1280 PASS; WebKit Start blockiert durch fehlende Host-Bibliothek `libavif16`.

## AI-/Privacy-/Data-Flow

- Keine neuen Datenflüsse, APIs, Credentials, Speicherorte oder externen Systeme.
- Keine AWS-/RIS-/Cognito-Mutation; keine neue Abrechnung; keine Bildgenerierung; Bilddateien unverändert.
- Die Änderungen sind rein clientseitige Darstellung/Status- und Scrolllogik.

## Grenzen

- Kein Main-Merge, kein Deployment, kein Force-Push, kein Bypass.
- Keine Änderung an PR #96 oder anderen PRs.
- Keine Bildgenerierung; Bilddateien unverändert.
- Keine AWS-/RIS-/Cognito-Mutation.
