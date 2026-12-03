# JM-MOBILE-RESPONSIVE-01 — Smartphone-/Desktop-Abnahme G04 (Responsive/UX)

- **Task-ID:** JM-MOBILE-RESPONSIVE-01 (Gruppe **G04**)
- **Branch:** `feature/jm-responsive-ux-01` · **Basis:** `origin/main` `9c5b3b8`
- **Datum:** 01.12.2026
- **Zielstatus:** `G04 — READY FOR VISUAL AND DEVICE REVIEW`
- **Abschluss:** STOP am Release-Gate — **kein Merge, kein Deployment**

## 1. Scope und Grenzen

Bearbeitung der fünf Smartphone-/Desktop-Abnahme-Befunde vom 30.11.2026 auf
einem gemeinsamen Gruppenbranch, je Schritt: reproduzieren → fixen → Tests →
Commit → Push → Auditlog.

**Nicht berührt:** RIS-/AWS-/Terraform-/Cognito-Code, Consent-Verträge,
Sicherheitsprüfungen, PR #1, blockierte DSGVO-Aufgaben, Main-Merge,
Production-Deployment, bestehende PRs #89/#90/#91/#92 (keine Integration,
keine Veränderung). Keine neuen Produktfunktionen, kein Redesign.

**Methodik:** Jeder Fehler wurde vor der Korrektur reproduziert und ist als
Vorher-Screenshot belegt. Grundlage ist der eigene Audit-E2E
`tests/e2e/jm-mobile-responsive-01.mjs` (`npm run test:e2e:mobile-responsive-01`,
Port 5270), der zugleich als Regression dient.

> **Hinweis zur Verifikationslage:** Alle Browserprüfungen sind
> **simulierte Browserläufe (Playwright/Chromium, Firefox)**. Sie sind ausdrücklich
> **keine echte Geräteabnahme** (kein Android-Gerät, kein iOS-Gerät). Die
> finale Sicht- und Gerätefreigabe ist Teil des nachfolgenden Reviews
> (Zielstatus: *ready for visual and device review*).

## 2. Teilaufgaben im Überblick

| Task | Reproduzierter Fehler (rot) | Korrektur | Commit | Testergebnis | Status |
|---|---|---|---|---|---|
| **JM-24** Mobiler Header | Mini-Hamburger nach Scrollen außerhalb des Viewports (`top=-52px` bzw. `-71px` trotz `position: fixed`); kein globales `scroll-padding-top` (computiert `auto`) | Burger als ein Portal-Knoten im Viewport; `--navbar-height` auf `documentElement` + globale `html { scroll-padding-top }`; seitenweite Einzel-`scroll-margin`-Regeln konsolidiert | `4065763` | Audit-E2E `JM-24-mini-menu`/`JM-24-scroll-padding`/`JM-24-anchor` grün; `tsc` PASS | **PASS** |
| **JM-25** „Nach oben" | Label-Pille 116×44px bei 390px; Button hinter offenem CV-Dialog sichtbar (`scrollY=1200`) | `@media ≤430px` Icon-only 44×44 (Name über `aria-label`); `body:has(...)`-Ausblendung bei Dialogen/Overlays; Menü-Schutz bestand bereits per State | `a5ddc0d` | `JM-25-compact`/`JM-25-dialog-guard`/`JM-25-overlap`/`JM-25-menu-guard` grün; `nav-scroll`/`mobile-nav` grün | **PASS** |
| **JM-29** Responsive | **Kein Fehler reproduziert** — 40 Breakpoint-/Routen-Kombinationen ohne horizontalen Overflow | Kein Code-Change (nur Verifikation) | — (Dokumentation, siehe `4065763`–`a5ddc0d`) | `JM-29-responsive`: 40/40 ohne Overflow; `mobile-visual` 82 Screenshots/0 Failures; `search-results` PASS | **PASS** |
| **JM-30** Demo/Eintritt | Banner (fixiert `top:0, z:9999`) überdeckte Header-Elemente („Menü öffnen", Brand) und fing Klicks ab (`main { isolation: isolate }`); Buttons 15/21px; Exit-Timeout; Banner auch für angemeldete Konten (toter `mj-auth-token`-Check) | Banner im Fluss nach dem Header + `sticky` darunter (`z:3`); Renderposition an den Seitenanfang; `useAuth()` statt totem Schlüssel; Buttons 44px; `role="region"` | `0b216e5` | `JM-30-banner-header/touch/exit/reload/authed/no-writes` grün; Demo-E2E „ALL CHECKS PASSED"; `App.test` 100/100 | **PASS** |
| **JM-40** Benutzerführung | **Keine rohen i18n-Schlüssel, keine Buttons <40px** auf Mobil; einziger reproduzierter Teiler (15/21px Demo-Buttons) in JM-30 behoben | Siehe JM-30 (Demo-Buttons ≥44px) | `0b216e5` | `JM-40-ux` grün (DE und EN geprüft) | **PASS** |

## 3. Vorher/Nachher — korrigierte Darstellungsprobleme

Alle Belege in `docs/reports/assets/JM-MOBILE-RESPONSIVE-01/`:

| Problem | Vorher | Nachher |
|---|---|---|
| JM-24 Mini-Hamburger unerreichbar | `before-header-mini-menu.png` | `after-header-mini-menu.png` |
| JM-25 Rückkehr-Button zu groß | `before-back-to-top-wide.png` | `after-back-to-top-compact.png` |
| JM-25 Button hinter Dialog | `before-back-to-top-behind-dialog.png` | `after-back-to-top-dialog-guard.png` |
| JM-30 Banner überdeckt Header | `before-demo-banner-header-overlap.png` | `after-demo-banner-no-header-overlap.png` |
| JM-30 Touch-Flächen 15/21px | `before-demo-banner-touch.png` | `after-demo-banner-touch.png` |
| JM-30 Banner bei angemeldetem Konto | `before-authed-demo-banner.png` | `after-authed-no-demo-banner.png` |

Zusätzliche Nachweise (Details/Messwerte) liefert der Audit-E2E-Output je
Szenario (u. a. `scroll-padding-top=80px`, `kompakte Fläche 44×44px`,
`Buttons ≥44px: 44/44px`, `Menü im Viewport und bedienbar (top=10px)`).

## 4. Phase D — Verifikationsmatrix (Gruppenabschluss)

### 4.1 Breakpoints/Routen (Chromium, simulierte Browser)

- **320 px:** kein horizontaler Overflow ✓
- **360/390/430 px:** alle Bedienelemente vollständig erreichbar ✓
- **768 px (Tablet):** ✓ (inkl. Navbar-Hide und Menübedienung)
- **1024/1440/1920 px (Desktop):** ✓
- Umfang: 40 Breakpoint-/Routen-Kombinationen ohne Overflow
  (`JM-29-responsive`), dazu `mobile-visual-review` (82 Screenshots, 0
  Failures) und `search-results-mobile-ux` PASS.

### 4.2 Browser

| Browser | Ergebnis |
|---|---|
| Chromium (Desktop/Mobil, `PW_BROWSER`-Standard) | Audit-E2E **15/15 grün** |
| Firefox (`PW_BROWSER=firefox`) | Audit-E2E **15/15 grün** |
| WebKit/iOS (`PW_BROWSER=webkit`) | **nicht ausführbar in dieser Umgebung**: Playwright meldet fehlende System-Dependency `libavif16` (`sudo npx playwright install-deps`); sudo ohne Passwort nicht verfügbar → Umgebungsgrenze, kein Ergebnis |

Header, „Nach oben", Demo, Demo-Datentrennung, Barrierefreiheit (Rollen,
Namen, Touch-Flächen) und DE/EN sind über die Szenarien `JM-24-*`,
`JM-25-*`, `JM-30-*`, `JM-40-ux` geprüft (Chromium + Firefox).

### 4.3 Vollsuite, TypeScript, Build

- `npm run test` (Vitest-Vollsuite): **2197 bestanden, 5 übersprungen**
  (204 Dateien bestanden, 3 übersprungen), Exit 0.
- `npm run build` (`tsc -b && vite build`): **erfolgreich**, Exit 0
  (Chunk-Size-Warnungen bestehen unverändert auf main).

### 4.4 Relevante E2E (Regressionssatz)

| E2E | Ergebnis |
|---|---|
| `jm-mobile-responsive-01` (Audit, Chromium/Firefox) | 15/15 PASS |
| `jm-demo-e2e-test` (TOUR-01A) | ALL CHECKS PASSED |
| `nav-scroll-ux` (1440/1024/390 + reduced-motion) | PASS |
| `mobile-nav` | PASS |
| `mobile-visual-review` | PASS (82 Screenshots, 0 Failures) |
| `search-nav-ux-finalization` | PASS |
| `search-results-mobile-ux` | PASS |
| `jm-profile-applications-responsive-fix-01` | PASS |
| `profile-storage-consent` | PASS |
| `profile-navbar-glass-01` | **PARTIAL — vorbestehend, nicht durch G04 verursacht** (siehe 5.1) |

### 4.5 CI und CodeQL

- CodeQL-Workflow (`codeql.yml`) per `workflow_dispatch` auf
  `feature/jm-responsive-ux-01` gestartet — Status siehe PR-Kommentar
  zu diesem PR.
- CI (Lint/Test/Build) läuft mit der PR-Erstellung; Ergebnisse und
  lokaler Verifikationssatz werden als PR-Kommentar dokumentiert.

## 5. Vorbestände, Umgebungsgrenzen und Test-Infra-Befund

### 5.1 `profile-navbar-glass-01` — rot aus Vorbestand

Der Test endet mit `applications navbar position sticky, expected relative`
(`tests/e2e/profile-navbar-glass-01.mjs:291`). Beleg, dass das **nicht** von
G04 verursacht ist: Vergleichslauf desselben Tests mit **`origin/main`-Navbar**
(`git checkout origin/main -- src/components/Navbar.tsx`) ergibt exakt diesen
Fehler; der Width-Loop (1920/1440/**768**/390) inklusive Navbar-Hide ist dort
und in allen G04-Läufen nach dem `_lib`-Bypass grün. Die Erwartung „relative"
stammt aus einer älteren Testfassung, die `.navbar` ist auf main seit den
Nav-Scroll-Tasks `position: sticky`. Korrektur wäre eine Entscheidung über die
fremde Akzeptanz/JM-PROFILE-NAVBAR-GLASS-01 — außerhalb dieses Auftrags.

Ein einmaliger, nicht reproduzierbarer 768-Hide-Fehler trat unter Extremlast
(Load Average > 20) auf; in Isolationsprobe (mit/ohne Menü), Debug-Lauf und
zwei Folgeläufen war der Hide durchgehend grün.

### 5.2 Test-Infra: tote `/api/**`-Mocks (auf `origin/main` reproduzierbar)

Sechs bestehende E2E mocken `/api/**` blind mit 404 und fingen damit den
App-Modul-Import `/api/_lib/htmlText.mjs` ab (`src/lib/jobMeta.ts`,
`safeHtml.tsx`, `jobDescriptionReview.ts`, eingeführt über PR #71) → leere
Seite, Timeout auf `#skills`/`.navbar`. Belege: `git diff origin/main -- <Tests>`
leer, `git show origin/main:src/lib/jobMeta.ts` enthält den Import,
Probe-Output `HTTP 404 …/api/_lib/htmlText.mjs` bei leerem Seiteninhalt.

Betroffen und jeweils nur testseitig korrigiert (Bypass
`route.continue()` gemäß etabliertem Muster aus `jm-cv-mobile-upload-01` u. a.):
`nav-scroll-ux.mjs`, `mobile-nav.mjs`, `search-nav-ux-finalization.mjs`
(zusätzlich `_lib` aus der „unerwartete API-Requests"-Prüfung ausgenommen),
`profile-navbar-glass-01.mjs`, `jm-profile-applications-responsive-fix-01.mjs`,
`profile-storage-consent.mjs`. **Keine Produktcode-Änderung.**

### 5.3 Echte Geräte / WebKit

- Keine echte Android- oder iOS-Geräteabnahme möglich (Umgebung).
- WebKit-Binaries vorhanden, Start scheitert an `libavif16` ohne sudo →
  als nicht verfügbar dokumentiert, nicht als Durchlauf gewertet.

## 6. Konfliktdoku zu offenen PRs (Konsolidierung via JM-44)

Mein Branch verändert bestehende PRs nicht und integriert sie nicht.
Gemeinsame Dateien (Änderungsreihenfolge beim Merge zu beachten):

| Dateie | PR #89 | PR #90 | PR #91 (auf #90) | PR #92 | G04 |
|---|---|---|---|---|---|
| `docs/AI_AUDITLOG.md` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `package.json` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `src/App.tsx` | ✓ | ✓ | ✓ | — | ✓ |
| `src/styles.css` | — | ✓ | ✓ | ✓ | ✓ |
| `tests/e2e/profile-storage-consent.mjs` | — | ✓ | — | ✓ | ✓ |

Merge-Reihenfolge der bestehenden PRs unverändert: **#90 → #91**; #89/#92
unabhängig. Die Merge-Konflikte (v. a. Auditlog-Kopfzeilen und benachbarte
`package.json`-Scriptzeilen) sind bei der späteren Konsolidierung **JM-44**
aufzulösen. Nicht betroffen von G04: Navbar-Dateien der anderen PRs,
`DemoBanner.tsx`, `Navbar.tsx`.

## 7. Gruppenabschluss

- **Alle fünf Teilaufgaben auf einem Branch**, je Schritt getestet, committet
  und gepusht (`4065763` → `0b216e5` → `a5ddc0d` → Dokumentations-Commit).
- **Status: `G04 — READY FOR VISUAL AND DEVICE REVIEW`**
- Offene Schritte außerhalb dieser Ausführung: echte Geräte-/WebKit-Abnahme,
  visuelle Review-Freigabe, Merge-Freigabe (nicht Teil dieses Auftrags).
