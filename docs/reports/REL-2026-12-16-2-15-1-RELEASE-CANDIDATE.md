# REL-2026-12-16-2-15-1 — Product Experience, Mobile Usability & Visual Quality Finetuning (PATCH)

- **Status:** `RELEASED` (PR #165 regulär gemergt, Merge-Commit `50ba7518`, Tag `v2.15.1` verified, GitHub Release veröffentlicht, Production auf beiden Hosts verifiziert)
- **Version:** `2.15.1` · **Base:** `2.15.0` · **Impact:** `PATCH`
- **Release-ID:** `rel-2026-12-16-2-15-1` · **Datum:** `2026-12-16`
- **Branch:** `release/2.15.1` (isoliert über Workspace-Manager, Worktree `worktrees/mays-jobsearch/2.15.1`)
- **Release-PR:** [#165](https://github.com/maynowak/mays-jobsearch/pull/165) (regulär als Merge-Commit gemergt; Basis `main` `35a4a27a`; Klassifikation PATCH; Owner-Freigabe `approved`)
- **Basis / Source-Commit:** `a90d31427a3f60acb5e5b79ab20f145b13a2064a` (Integrations-/Reconciliation-HEAD; Basis `origin/main` `35a4a27a`)
- **Abgenommener Produktcode (unverändert):** `8750052c` — seit `8750052c` ausschließlich `docs/**`-Änderungen; `src/`, `api/`, `tests/`, Config/Dependencies/scripts unverändert
- **Owner Visual Acceptance:** `OWNER_VISUAL_ACCEPTANCE=APPROVED` · `CHATGPT_VISUAL_REVIEW=PASS` (Abnahmekatalog `JM-PRODUCT-UX-FINETUNING-01-VISUAL-ACCEPTANCE-2.15.1.pdf`, 17 Seiten A4 quer, SHA-256 `fcd714f1a3313a4e409a2ddad25c9db6a77bb19e539fa887ea8a289a3f439543` siehe Abnahme-Datensatz; keine weitere UX-Korrekturrunde)

## 1. Release-Inhalt (2.15.0 → 2.15.1)

UX-Finetuning der abgeschlossenen Mission `JM-PRODUCT-UX-FINETUNING-01` (UX-01…UX-19, OBS-01) auf Basis des abgenommenen Produktcodes `8750052c`; keine neue Funktionalität, keine neue Architektur, keine `api/**`-Änderung, keine neue Abhängigkeit, keine neue Persistenz, keine Schema-/Vertragsänderung, keine RIS-/AWS-Änderung:

- Kompakte, standardmäßig einklappbare Merkliste (Zähler sichtbar, kompakte neutrale Karten, Türkis nur Akzent, alle Aktionen erhalten).
- Klarere mobile Profilnavigation („Profilnavigation“, „Aktueller Bereich“, „Profilbereich wechseln“, aktive Markierung nicht nur per Farbe, Position nach dem Profilbanner).
- Übersichtlicherer MOCEF-Arbeitsbereich (eigener Bereichskopf, Bereichsnavigation, zweispaltiger Desktop-Export, gestapelte mobile Ansicht, einklappbare Privacy-Details mit sichtbaren Kernhinweisen, Auswahlzähler/Sammelauswahl, gruppierte Exportaktionen mit eindeutigen Labels, einheitliche Rückkehr).
- Kompakteres Career Dashboard (gruppierte KPI, alle Kennzahlen und Infografik-Steuerung erhalten).
- Komfortablerer Markdown-Editor für den Karriere-Kontext (größere responsive Textarea, Resize, sichtbarer Fokus, Aktionen ≥44 px; Format/Logik unverändert).
- Verbesserte Benutzerhilfen (Einleitung exakt einmal in DE/EN, Dialoge am Inhalt, Schritte/Workflow-Diagramm/FAQ erhalten).
- Korrekturen am Scroll-Verhalten (Sticky-Navigation, Back-to-Top und mobile Overlays verdecken keine Überschriften-/Aktionszentren; LOW-Randtangierungen dokumentiert).
- Verbesserte Textkontraste (Fokus-/Zustands-/Bedienelement-Grenzen ≥3:1; zwei rein dekorative KPI-Kartenränder als `NOT_APPLICABLE` klassifiziert).
- Präzisere Begrenzung des MOCEF-Kompaktexports (Datenschutz): `summaryOnly` ist strikt auf Kernfelder begrenzt; Kontakt, Notizen, Anschreiben, Statusverlauf, CV-Referenz und Gehalt werden auch bei gesetzten optionalen Flags nicht exportiert; Defaults schließen optionale Daten weiterhin aus, Gehalt nur auf ausdrückliche Auswahl. Kein Datenvorfall behauptet; keine Schema-/Formatänderung.

## 2. Release Notes (Deutsch)

Diese Version verbessert die Bedienbarkeit und visuelle Qualität von May’s Job Matcher, ohne neue Anwendungsfunktionen oder Datenverträge einzuführen.

- **Kompakte, einklappbare Merkliste:** Die Merkliste startet standardmäßig eingeklappt, zeigt die Anzahl gemerkter Stellen und lässt sich per Klick oder Tastatur öffnen. Gemerkte Stellen erscheinen kompakt auf neutralen Karten mit Türkis als Akzent; Status, Details und alle bisherigen Aktionen bleiben erhalten.
- **Verbesserte mobile Profilnavigation:** Ein klar beschriftetes Panel „Profilnavigation“ zeigt den aktuellen Bereich und bietet „Profilbereich wechseln“; der aktive Bereich ist nicht nur farblich markiert. Die Navigation steht direkt nach dem Profilbanner; die Desktop-Navigation bleibt unverändert.
- **Übersichtlicher MOCEF-Arbeitsbereich:** Eigener Bereichskopf und Bereichsnavigation; Bewerbungsauswahl und optionale Daten stehen auf dem Desktop nebeneinander und mobil kompakt untereinander. Datenschutzhinweise bleiben vor dem Export sichtbar, ausführliche Details sind einklappbar; Exportaktionen sind klarer gruppiert und eindeutig benannt, die Rückkehr zu den Bewerbungen ist vereinheitlicht.
- **Kompakteres Career Dashboard:** Kennzahlen sind kompakter und in logischen Gruppen angeordnet; alle Kennzahlen und die Infografik-Steuerung bleiben erhalten.
- **Komfortablerer Markdown-Editor:** Der Karriere-Kontext bietet ein größeres, responsives Eingabefeld mit Resize und sichtbarerem Fokus; Import/Export, Format und Logik bleiben unverändert.
- **Verbesserte Benutzerhilfen:** Allgemeine Hilfe und Workflow-Hilfe zeigen die Einleitung nur noch einmal; Dialoge sind stärker am Inhalt ausgerichtet, Schritte, Workflow-Diagramm und FAQ bleiben erhalten.
- **Korrekturen am Scroll-Verhalten:** Sticky-Navigation, „Nach oben“-Schaltfläche und mobile Overlays verdecken keine Überschriften- oder Aktionszentren mehr; „Nach oben“ bleibt erhalten. Vereinzelte LOW-Randtangierungen sind dokumentiert und beeinträchtigen keine Aktion.
- **Verbesserte Textkontraste:** Fokus-, Zustands- und Bedienelement-Grenzen erreichen mindestens 3:1; Textkontraste erfüllen die Qualitätsziele. Zwei rein dekorative KPI-Kartenränder sind als nicht anwendbar dokumentiert.
- **Präzisere Begrenzung des MOCEF-Kompaktexports (Datenschutz):** Die kompakte Überblick-Funktion ist jetzt strikt auf Kernfelder begrenzt. Optionale Datenkategorien (u. a. Kontakt, Notizen, Anschreiben, Statusverlauf, CV-Referenz und Gehalt) werden auch dann nicht exportiert, wenn optionale Schalter gesetzt sind. Standardmäßig bleiben optionale Daten ausgeschlossen; Gehaltsinformationen werden nur auf ausdrückliche Auswahl exportiert. Exportformat und Schema bleiben unverändert.
- **Bekannte Grenzen:** Die Sitzungswiederherstellung bleibt auf maximal 12 Stunden tab-lokal begrenzt und ist nicht unter allen Browserbedingungen garantiert; das Anhängen von Anschreiben an bestehende Bewerbungen bleibt im Remote-Adapter eingeschränkt. Die Prüfung erfolgte lokal mit synthetischen Daten und gemockten APIs (Chromium-Emulation, keine physischen Geräte).

## 3. Release Notes (English)

This release improves the usability and visual quality of May’s Job Matcher without introducing new application features or data contracts.

- **Compact, collapsible watchlist:** The watchlist now starts collapsed, shows the number of saved jobs, and opens by click or keyboard. Saved jobs use compact neutral cards with turquoise as an accent; status, details, and all existing actions are preserved.
- **Improved mobile profile navigation:** A clearly labelled “Profile navigation” panel shows the current area and offers “Switch profile area”; the active area is marked by more than colour alone. Navigation now sits directly below the profile banner; desktop navigation is unchanged.
- **Clearer MOCEF workspace:** Dedicated area heading and area navigation; application selection and optional data sit side by side on desktop and stack compactly on mobile. Privacy notes stay visible before export, detailed information is collapsible; export actions are grouped clearly and labelled unambiguously, and returning to applications is unified.
- **More compact Career Dashboard:** KPIs are denser and grouped logically; all metrics and the infographic controls are preserved.
- **More comfortable Markdown editor:** The career context editor offers a larger responsive input area with resize and a clearer focus ring; import/export, format, and logic are unchanged.
- **Improved help dialogs:** General help and workflow help now show the introduction exactly once; dialogs fit their content better while preserving steps, workflow diagram, and FAQ.
- **Scroll behaviour fixes:** Sticky navigation, the back-to-top control, and mobile overlays no longer cover heading or action centres; back-to-top is preserved. A few documented LOW edge tangencies do not affect any action.
- **Improved text contrast:** Focus, state, and control boundaries reach at least 3:1; text contrast meets the quality targets. Two purely decorative KPI card borders are documented as not applicable.
- **Tighter MOCEF compact export boundary (privacy):** The compact overview is now strictly limited to core fields. Optional data categories (including contact details, notes, cover letters, status history, CV reference, and salary) are not exported even when optional flags are set. Optional data remains excluded by default; salary is exported only on explicit selection. Export format and schema are unchanged.
- **Known limits:** Session recovery remains limited to at most 12 hours per tab and is not guaranteed under all browser conditions; attaching cover letters to existing applications remains restricted in the remote adapter. Verification was local using synthetic data and mocked APIs (Chromium emulation, no physical devices).

## 4. Release-Artefakte & Lifecycle

- `package.json`: **2.15.1**; `package-lock.json`: `version` **2.15.1** und `packages[""].version` **2.15.1**.
- `docs/CHANGELOG.md`: neuer 2.15.1-PATCH-Kandidat (2026-12-16) oberhalb von 2.15.0; Release Notes auf Deutsch; vollständige DE/EN-Release-Notes in diesem Report.
- Release-Report: dieser Report (`docs/reports/REL-2026-12-16-2-15-1-RELEASE-CANDIDATE.md`); AI-Auditlog-Eintrag ohne rohe Commit-Token; Report-/Audit-Indizes regeneriert.
- **Release-Ledger `docs/release-management/RELEASES.json`:** Record `rel-2026-12-16-2-15-1` nach bestätigtem Production-Release abgeschlossen: `status: released`, `releaseApproval: approved`, `releaseCommit: 50ba751823e80b5ff5a78b29e392d397e89afa94`, `tag: v2.15.1`, `githubRelease: v2.15.1`, `prs: [{pr: 165, impact: PATCH}]`, `sourceCommit` gebunden (`a90d3142…`). Ledger-Integrität/Report-/Audit-Index regeneriert und verifiziert.
- **Push/PR:** Release-Branch `release/2.15.1` kontrolliert gepusht (2 geplante Pushes: Vorbereitungs-Commit + PR-/Ledger-Referenz-Commit); **Draft-PR #165** erstellt. **Kein Main-Merge, kein Tag, kein GitHub Release, kein Deployment.**

### Release Ledger Record (persisted in RELEASES.json)

```json
{
  "releaseId": "rel-2026-12-16-2-15-1",
  "title": "Product Experience, Mobile Usability & Visual Quality Finetuning 2.15.1",
  "date": "2026-12-16",
  "baseVersion": "2.15.0",
  "version": "2.15.1",
  "impact": "PATCH",
  "sourceCommit": "a90d31427a3f60acb5e5b79ab20f145b13a2064a",
  "prs": [
    {
      "pr": 165,
      "impact": "PATCH",
      "note": "Draft release PR for 2.15.1; owner release approval and merge gates pending."
    }
  ],
  "status": "prepared",
  "releaseApproval": "pending",
  "trace": {
    "report": "docs/reports/REL-2026-12-16-2-15-1-RELEASE-CANDIDATE.md",
    "auditlog": "2026-12-16 · rel-2026-12-16-2-15-1 — RELEASE-PR #165 + LEDGER-KANDIDAT VERVOLLSTÄNDIGT (LOKAL)"
  }
}
```

Der Record ist mit der realen PR **#165** in `docs/release-management/RELEASES.json` eingetragen (`status: prepared`, `releaseApproval: pending`). `releaseApproval` wird erst nach Owner-Freigabe auf `approved` gesetzt; `/released` erst nach Merge, Tag, GitHub Release und Production gemäß Lebenszyklus. Keine Freigabe wird vorweggenommen.

## 5. Acceptance-Referenz & Evidenz

- **Owner-Abnahme:** `OWNER_VISUAL_ACCEPTANCE=APPROVED` · `CHATGPT_VISUAL_REVIEW=PASS`; 17-seitiger visueller Abnahmekatalog `JM-PRODUCT-UX-FINETUNING-01-VISUAL-ACCEPTANCE-2.15.1.pdf` (Downloads der Ownerin), 19.869.173 Bytes, SHA-256 `fcd714f1a3313a4e409a2ddad25c9db6a77bb19e539fa887ea8a289a3f439543`; keine visuellen Release-Blocker; keine weitere UX-Korrekturrunde; LOW-Restbefunde dokumentiert erhalten.
- **Abnahmedatensatz:** Werkstatt-Repository (`mays-opencode-agents`, Branch `feature/oc-tui-consolidation-01` @ `03b7e25`): bestehendes Discovery-Register (§10/§11) und Programmbericht (Nachtrag 2); vorherige Mission-Reports `docs/reports/JM-PRODUCT-UX-FINETUNING-01-FINAL-REPORT.md`, `-RESUME-QUALITY-REPORT.md`, `-MAIN-RECONCILIATION.md`, `-ACCEPTANCE.md`, `-CONTRAST.md`, `-DISCOVERY.md`, `-INTEGRATION.md`.
- **BEFORE-/AFTER-Evidenz erhalten:** 18 BEFORE + 22 AFTER = 40 WebP unter `docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/{before,after}/` und Dokumentationskandidat auf `docs/visual-documentation-01` (Remote `76e5b21b`; lokaler Linkfix `a54ef5ed`, nicht gepusht); keine neuen Screenshots, keine ungeprüfte Wiki-Übernahme.
- **Visual Documentation Contract / DOC-02:** für diese Mission angewendet; dauerhafte Governance-Übernahme bleibt separate Owner-Freigabe (nicht Teil dieses Release).
- **Abgenommener Produktcode:** `8750052c`; Diff seit `8750052c` ausschließlich `docs/**` (Report-/Audit-/Indexdateien); Release-Branch ändert zusätzlich nur die notwendigen Release-Metadaten (`package.json`, `package-lock.json`, `docs/CHANGELOG.md`).

## 6. Finale Qualität am Release-Stand (Branch `release/2.15.1`)

Alle Läufe erfolgten seriell am Release-Branch (Basis `a90d3142`; Versionsstand `2.15.1`) mit synthetischen Daten/gemockten APIs; keine Live-Systeme, kein Push, kein Deployment.

| Gate | Ergebnis |
|---|---|
| Vollständige Vitest-Suite (`npx vitest run --maxWorkers=1`) | **308 Dateien PASS / 0 FAIL / 3 skipped (311)**; **3596 Tests PASS / 0 FAIL / 5 skipped (3601)**; 654,49 s; Exit 0 (Skips = 3 LIVE-opt-in-Dateien/5 Tests: sources-live, apify-live, theirstack-live) |
| TypeScript (`npx tsc -b --pretty false`) | PASS (Exit 0) |
| Production Build (`npm run build`) | PASS (Exit 0; Vite-Build mit bekannter Chunk-Size-Warnung) |
| SEO-Build-Gate (`npm run seo:build`) | PASS — 19 Sitemap-Routen, Version **2.15.1** |
| Audit (`npm run audit:check`) | PASS (0 neue Findings; 0 known findings) |
| Report-Index (`npm run release:index`) | `drift: none (index in sync)`; Validierung PASS, 0 Regressionen |
| Release-Konsistenz (`npm run release:check`) | PASS — package.json und beide Lockfile-Felder **2.15.1**; Footer-Reihenfolge korrekt; 40 Changelog-Einträge newest-first; 14 Auditlog-PRs, 10 covered, 4 excepted, 0 unresolved |
| Release-Readiness (`npm run release:readiness`) | PASS — Ledger-Integrität PASS; 0 Consistency-Findings; Impact-Ableitung ohne offenen Unreleased-Abschnitt |
| Referenz-Integrität (`npm run release:references`) | PASS — keine neuen Link-/Referenzregressionen |
| Build-Metadaten (`npm run release:metadata`) | PASS — dynamische buildInfo Version **2.15.1**, env development, sha `a90d314` |
| Release-Verifikation (`npm run release:verify`) | **PASS — 6/6 Steps grün** (version consistency, build metadata, release readiness, report index, reference integrity, seo build artifacts) |
| Scope / Security | Änderungen gegenüber `a90d3142` ausschließlich Release-Metadaten (`package.json`, `package-lock.json`, `docs/CHANGELOG.md`, Release-Report, Audit-/Report-Index); Produktcode-Pfade `src/`, `api/`, `tests/`, `scripts/` seit abgenommenem Code `8750052c` unverändert; `git diff --check` OK; Secret-Scan 0 Treffer |

Die vollständige Regression lief vor dem Eintragen dieser Ergebnisse in diesen Report; nach dem Report-Update wurden Audit-/Report-Index regeneriert und die Meta-/Release-Gates (`report-index.test.mjs`, `index-lifecycle.test.mjs`, `audit:check`, `release:verify`) erneut ausgeführt (Ergebnis: PASS; siehe Auditlog). Der Produktcode (`src/`, `api/`, `tests/`, `scripts/`, Config) ist unverändert `8750052c`.

## 7. Bekannte Grenzen (Known Limitations)

- **Browser-/Geräteprüfung:** Nur Chromium-Viewport-Emulation mit gemockten `/api/**` und synthetischen Daten; physische Geräte `NOT_RUN`; `env(safe-area-inset-*)=0` in der Emulation.
- **Akzeptanzabdeckung:** 126/126 ausgeführte Einzelresultate PASS; 30 NOT_RUN der 31×5-Matrix (15 außerhalb WG-C-Scope, 15 optional) einzeln klassifiziert — kein 5-Breiten-PASS für 10 funktionale Szenarien.
- **Übersprungene Tests:** 3 LIVE-opt-in-Dateien / 5 Tests (`sources-live`, `apify-live`, `theirstack-live`); keine Live-Provider-/RIS-/Cognito-/AWS-Aufrufe.
- **Kontrast:** 245 Messungen, 243 PASS, 2 dekorative Career-KPI-Kartenränder (1,24:1) als `NOT_APPLICABLE` klassifiziert; separates automatisiertes Kontrast-Audit `NOT_RUN`.
- **Bestehende Vertragsgrenzen unverändert:** Session-Recovery max. 12 h tab-lokal (nicht unter allen Browserbedingungen garantiert); Remote-Anschreiben-Anhang an bestehende Bewerbung eingeschränkt/`not_supported`; RIS-Mapping-Grenzen; serverseitige Idempotenz `UNKNOWN`; Stellenbeschreibung nicht als separates Bewerbungsfeld gespeichert.
- **Dokumentation:** Doku-Kandidat auf separatem Branch `docs/visual-documentation-01` (Remote `76e5b21b`, lokaler Linkfix `a54ef5ed` ungepusht); keine Übernahme des gesamten Wiki-Branches in diesen Release, keine Wiki-Aktivierung.

## 8. Freigabe und Ausführung

| Schritt | Ergebnis |
|---|---|
| Owner Visual Acceptance | **APPROVED** / ChatGPT PASS |
| Owner Release-Freigabe 2.15.1 | **approved** (Owner-Freigabe erteilt) |
| Push / PR-Erstellung | Release-Branch `release/2.15.1` gepusht (2 Pushes); **PR #165** erstellt und regulär als Merge-Commit gemergt |
| Release-PR-Referenz im Ledger | **PR #165 eingetragen** (`prs: [{pr: 165, impact: PATCH}]`, `status: released`, `releaseApproval: approved`) |
| Merge / Tag / GitHub Release / Deployment | Merge-Commit `50ba7518`; Tag `v2.15.1`; GitHub Release veröffentlicht; 2 Production-Deployments; beide Hosts verifiziert |
| Lifecycle-Closure | **abgeschlossen** (Docs-Closure-PR, Impact NONE) |

## 9. Scope-Grenzen

Release 2.15.1 wurde über PR #165 regulär als Merge-Commit auf `main` gemergt; Tag `v2.15.1` und GitHub Release sind veröffentlicht; zwei automatische Production-Deployments wurden verifiziert. Keine Produkt-/API-/Infrastruktur-/Dependency-Änderung; ausschließlich notwendige Release-Metadaten (Version 2.15.1, Lockfile-Felder, Changelog, Release-Report, Ledger, Audit-/Report-Index). Release-Klassifikation: **PATCH**, Zielversion **2.15.1**.

## Release Closure

| Schritt | Ergebnis |
|---|---|
| PR #165 | regulär gemergt (`merge`, kein Squash/Rebase), Required Checks (`CodeQL`, `CodeQL Analysis`, `PR release classification`) grün, Draft vor Merge regulär entfernt |
| Merge-Commit | `50ba751823e80b5ff5a78b29e392d397e89afa94` — Merge-Signatur verified/valid, Parents `main` `35a4a27a210079f841d23ce6ba8adc209aa21e2c` + PR-Head `34518d068bfeb2a5bd459778a0c644c4e407f9f5`; Tree identisch mit freigegebenem PR-Head; abgenommener Produktcode `8750052c` unverändert |
| Tag `v2.15.1` | annotiert/signiert (SSH ED25519), GitHub verified/valid, zeigt auf Merge-Commit `50ba7518` |
| GitHub Release | veröffentlicht (nicht Draft/Pre-Release), deutsche und englische Release Notes aus diesem Report, https://github.com/maynowak/mays-jobsearch/releases/tag/v2.15.1 |
| Production | 2 automatische Production-Deployments: mays-jobsearch `8600974225` (success), mays-job-matcher `8601001392` (success) |
| Production-Hosts | `www.mays-job-matcher.app` und `mays-jobsearch.vercel.app`: HTTP 200; Build-Info `version 2.15.1 · env production · branch main · commitSha 50ba751`; JS/CSS-Assets 200; robots.txt 200; sitemap.xml 200 (19 URLs); öffentliche Routen `/search`, `/profil`, `/cv-builder/workspace`, `/registrieren`, `/anmelden` 200; bestehende API-Validierungsverträge `POST /api/cover-letter` und `POST /api/match` mit leerem Body liefern HTTP 400 mit freundlicher Fehlermeldung ohne Provider-/KI-Aufruf |
| Ledger | `status: released`, `releaseApproval: approved`, `releaseCommit`/`tag`/`githubRelease` gesetzt; Release-ID `rel-2026-12-16-2-15-1` |
| Preview-Accounting | 2 Release-Branch-Pushes → 4 Vercel-Preview-Deployments (Budget 4 eingehalten): `8599919335`/`8599919758` (Push 1, `b34478bf`) und `8599980350`/`8600002697` (Push 2, `34518d06`), alle Status success; Docs-/Closure-Branch `docs/**` löst keine automatischen Vercel-Deployments aus; keine Vercel-Konfigurationsänderung |
| Scope | keine weitere Produkt-/UX-Änderung; Version 2.15.1 bleibt unverändert |

