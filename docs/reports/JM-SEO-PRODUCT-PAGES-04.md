# JM-SEO-PRODUCT-PAGES-04 — Orchestra B04

**Status:** `ORCHESTRA B04 — ALL FIVE PUBLIC PRODUCT PAGES VERIFIED — READY FOR OWNER RELEASE APPROVAL`  
**Datum:** 2026-12-09  
**Repository:** `maynowak/mays-jobsearch`  
**Branch:** `feature/jm-seo-product-pages-01`  
**Baseline:** `778e818286802be2b36a7243389ea0f31871cd79` (B03)  
**Origin/Main:** `bf2da3e696b3b502690b3f229833e25d78217db0`  
**Production-Deployment:** `bf2da3e696b3b502690b3f229833e25d78217db0` / Version `2.11.0`

Kein Main-Merge, kein Production-Deployment, kein Release-Tag, kein GitHub
Release, keine Versionsänderung, keine Live-IndexNow-Übermittlung, keine
zusätzliche Abrechnung, keine Ruleset-/RIS-/AWS-/Terraform-/Cognito-Änderung.

---

## ORCHESTRA STATUS

| Phase | Ergebnis | Evidenz |
|---|---|---|
| Orchestra A | SEO-/Marketing-Strategie und Guardrails abgeschlossen | `docs/reports/JM-SEO-MARKETING-STRATEGY-01.md` |
| B01 | `/ki-jobsuche` und `/job-matching` implementiert | `docs/reports/JM-SEO-PRODUCT-PAGES-01.md` |
| B02 | drei weitere Produktseiten und fünf-Seiten-Navigation implementiert | `docs/reports/JM-SEO-PRODUCT-PAGES-02.md` |
| B03 | fünf Seiten sprachlich und navigatorisch konsolidiert | `docs/reports/JM-SEO-PRODUCT-PAGES-03.md` |
| B04 | finale Abnahme, Dry-Run und Release-Readiness | dieser Bericht |

B01–B04 sind Implementierungs-/Abnahmephasen, keine Production-Freigabe.
Die gemeinsame Öffentlichkeitsfläche besteht aus neun indexierbaren URLs.

## 1. DID

- Baseline, Branch und Production-Deployment verifiziert.
- Vier minimale B04-Restkorrekturen umgesetzt:
  - Ableitung aller Beispiel-Übereinstimmungen und offenen Anforderungen aus
    der Beispielbegründung,
  - sichtbarer horizontaler Scrollbalken,
  - aktiver Navigationspunkt zuerst sichtbar,
  - sichere Fokus-/Anker-CSS-Parameter.
- Finale visuelle Abnahme aller fünf Seiten auf 320–1440 px durchgeführt.
- IndexNow-Dry-Run mit dem tatsächlichen Production-Diff vorbereitet.
- Release Impact als `MINOR` klassifiziert; keine Version angewendet.
- Screenshots, Dry-Run-Evidenz und Responsive-Matrix erstellt.
- Privacy-, Frontend/Test- und Independent Review eingeplant/durchgeführt.

## 2. DONE

| Element | Ergebnis |
|---|---|
| Beispiel | Alle Matches und offenen Anforderungen stehen ausdrücklich in der Begründung |
| Mobile Navigation | Sichtbarer Scrollbalken, Scroll-Snap, aktiver Punkt als erster sichtbarer Punkt |
| Anker/Fokus | `scroll-padding-top: 132px` bei 125 px gemessener Header-Höhe; Skip-Link fokussiert `main` |
| Visuelle Abnahme | 5 Seiten × 6 Breiten, 30/30 ohne Überlauf; aktiver Punkt sichtbar; CTA und Marken-Rückweg korrekt |
| SEO | 9 Sitemap-/Allowlist-URLs; individuelle Metadaten; private Routen noindex |
| IndexNow | Dry-Run 6 URLs für Production-Diff; 0 Netzwerkaufrufe; keine Live-Übermittlung |
| Release | `MINOR`-Kandidat; Version 2.11.0 unverändert; Owner-Entscheidung pending |
| Tests | Fokussiert 107 PASS; vollständige Regression nach Review eingetragen |
| Build | PASS |

## 3. VISUAL ACCEPTANCE

Gemeinsam abgenommen:

- `/ki-jobsuche`
- `/job-matching`
- `/bewerbungsverwaltung`
- `/lebenslauf-analyse`
- `/ats-analyse`

Ergebnis:

- Desktop 1440 und Mobile 390 sowie 320 visuell geprüft.
- 60 Messungen (5 Seiten × 320/390/430/600/768/821/860/960/1000/1023/1024/1440):
  - 0 horizontale Überläufe,
  - genau eine `h1`,
  - genau ein aktiver Navigationspunkt,
  - aktiver Navigationspunkt im sichtbaren Nav-Bereich,
  - korrekte Hero-CTA (`/search`, `/profil`, `/cv-builder/workspace`),
  - Marken-Link zurück zu `/`.
- Header-Höhe: 125 px bei 320–430 px, 115 px bei 600–1023 px, 71 px ab 1024 px; `scroll-padding-top` 132 px bzw. 96 px Desktop.
- Skip-Link-Fokus in Chromium auf `MAIN#main` verifiziert.
- Keine neue Komponentenbibliothek, keine grundlegende Designänderung.

Responsive-Matrix: [responsive-matrix.txt](assets/JM-SEO-PRODUCT-PAGES-04/responsive-matrix.txt)

**Restpunkt, nicht blockierend:** Die mobile Produktzeile bleibt horizontal
scrollbar. Bei ≤500 px wird der aktive Punkt für die Sichtbarkeit zuerst
angezeigt; die DOM-/Tab-Reihenfolge bleibt die feste Produktreihenfolge. Das
ist ein bewusster, dokumentierter UX-Trade-off; alle Links bleiben per
Tastatur und Scrollbalken erreichbar. Übrige Produktseiten sind zusätzlich über
Landing- und Footer-Navigation erreichbar.

## 4. CONTENT

Das fiktive Beispiel auf `/job-matching` ist konsistent:

- Fähigkeiten: SQL, Python, Excel, Datenvisualisierung, Analytisches Denken.
- Begründung nennt genau diese fünf Fähigkeiten.
- Übereinstimmungen: SQL und Python, Excel, Datenvisualisierung, Analytisches
  Denken.
- Offene Anforderungen: Cloud-Datenplattform, dbt.
- Begründung nennt genau diese beiden offenen Anforderungen.
- Passungsbewertung `78 / 100`, Vorbereitungsfrage, fiktive Stelle und
  Beispielunternehmen.
- Keine echte Stelle, keine reale Person, kein Live-KI-Aufruf, keine Garantie.
- Übereinstimmungen/offene Anforderungen sind als aus der Begründung abgeleitet
  gekennzeichnet.

## 5. PRIVACY

- Nutzung ohne Anmeldung wird nicht als garantierte Anonymität bezeichnet.
- Bewerbungen: Sitzungsmodus ohne Login; dauerhafte Speicherung nur mit Login,
  Pilotfreigabe und Einwilligung.
- CV: lokales PDF-Lesen, separate KI-Übermittlung, separate CV- und
  Suchprofil-Einwilligungen; Art.-9-Hinweis.
- KI-Passungsbewertung: keine gesonderte Einwilligung im Code-Gate; wird nur
  durch Nutzeraktion ausgelöst und transparent beschrieben.
- ATS: deterministische Basis, keine Parser-Bewertung, kein Arbeitgeber-Ranking,
  optionale KI-Formulierungen max. 5 mit Einwilligung.
- Keine Tracking-Infrastruktur, keine echten personenbezogenen Daten im
  Beispiel.
- B03-Privacy-Review für unveränderte Aussagen wiederverwendet; B04-Änderungen
  separat geprüft.

## 6. SEO

- `public/sitemap.xml`: exakt neun öffentliche URLs; `lastmod` für `/` und die fünf Produktseiten auf `2026-12-09` aktualisiert, Legal-Seiten bleiben `2026-11-27`.
- `PUBLIC_INDEXABLE_ROUTES`: exakt dieselben neun Routen.
- Individuelle Titel, Meta-Descriptions, Canonicals, OG- und Twitter-Metadaten.
- Crawlbare statische HTML-Inhalte ohne JavaScript-Abhängigkeit.
- Private/sitzungsbasierte Routen bleiben `noindex`.
- Production-Validator prüft alle neun öffentlichen URLs, Canonical, `index`,
  Sitemap-Vollständigkeit und private Ausschlüsse.
- `robots.txt` und Datenschutzgrenzen unverändert.
- `INDEXNOW_ENABLED=true` bleibt unverändert.

## 7. INDEXNOW DRY-RUN

Ausgangspunkt ist der tatsächliche Production-Diff:

`bf2da3e696b3b502690b3f229833e25d78217db0` → B04-Kandidat

Dry-Run mit
`node scripts/seo/indexnow.mjs --changed-file docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/changed.txt`
(vitestfreie lokale Ausführung, kein Netzwerk):

```text
IndexNow dry-run: 6 URL(s); no network request.
- https://www.mays-job-matcher.app/
- https://www.mays-job-matcher.app/ats-analyse
- https://www.mays-job-matcher.app/bewerbungsverwaltung
- https://www.mays-job-matcher.app/job-matching
- https://www.mays-job-matcher.app/ki-jobsuche
- https://www.mays-job-matcher.app/lebenslauf-analyse
Submission: skipped (dry-run). Indexing status: not verified.
```

Einordnung:

| Kategorie | URLs |
|---|---|
| Neue öffentliche URLs | fünf Produktseiten |
| Durch Änderungen betroffen | `/` (Landing/Shell/Footer/i18n/styles) |
| Unverändert ausgeschlossen | `/datenschutz`, `/impressum`, `/datenschutzprinzipien` |
| Privat/technisch ausgeschlossen | `/search`, `/profil`, `/cv-builder/workspace`, Auth-/App-Shell-Routen |
| Initialfall ohne Vorgänger-Evidenz | alle neun öffentlichen URLs (`--all-public`) |

Verhalten bei Wiederholung und Fehlern:

- Automatischer Lauf nur bei erfolgreichem `deployment_status` der
  Production-Umgebung und `INDEXNOW_ENABLED=true`.
- Pro Deployment-SHA-Cache verhindert erneute Übermittlung desselben SHA.
- Concurrency-Gruppe `indexnow-<DEPLOY_SHA>` verhindert parallele
  Doppel-Übermittlung.
- Manual Dispatch nutzt keinen automatischen Cache und bleibt ohne
  `submit=true` ein Dry-Run.
- Vorgänger-SHA wird aus erfolgreichen Production-Deployments gelesen; fehlt
  er oder ist er nicht im Checkout, wird der Initialfall mit allen neun URLs
  verwendet.
- Deployment-/SHA-Validierung schlägt fail-closed fehl; Preview-/alternative
  Vercel-Hosts werden nie übermittelt.
- HTTP 200/202 bedeuten nur Annahme bzw. Annahme zur Verarbeitung, nicht
  Indexierung; der Indexstatus wird separat geprüft.
- Bekannte Grenzen: Cache ist nicht unbegrenzt haltbar; die Deployment-API
  liefert nur die letzten 50 Deployments; manuelle Wiederholungen können
  erneut senden; keine Garantie auf Crawl/Indexierung.

Evidenz: [indexnow-dry-run.txt](assets/JM-SEO-PRODUCT-PAGES-04/indexnow-dry-run.txt)
und [changed.txt](assets/JM-SEO-PRODUCT-PAGES-04/changed.txt).

Keine Live-Übermittlung und keine künstlichen Deployments.

## 8. TESTS

- Fokussiert:
  `npx vitest run src/productPages.test.ts tests/seo src/seoMetadata.test.ts`
  → **107/107 PASS** in 6 Dateien. Die kleinere Kombination
  `src/productPages.test.ts tests/seo` sind **63/63 PASS** in 5 Dateien.
  `tests/seo` ist eine Vitest-Suite und wird nicht mit `node --test` ausgeführt.
- Vollständige Regression: **2836 PASS / 5 skipped** in 258 Testdateien.
- Build: `PASS`.
- `release:verify`: **5/5 PASS**.
- `release:readiness`: `MINOR`, mechanischer Vorschlag `2.12.0`
  (nur Vorschlag, nie freigegeben).
- Report-Index: nach Bericht/PR-Aktualisierung ohne Drift.
- Responsive: **60/60 PASS**.
- Screenshots: alle fünf Seiten 1440/390/320 plus vollständiges Beispiel
  1440/390; finaler Stand nach Privacy-/CSS-Korrekturen.

## 9. REVIEW

| Review | Modell | Session | Ergebnis |
|---|---|---|---|
| Privacy/Legal B04 | Claude Haiku 5.5 | `ses_da6798a39fferoV6MkFuoll1NG` | PASS WITH FIXES |
| Frontend/Test B04 | DeepSeek V4.1 Flash | `ses_da6795fe7ffeoR0Q3RxbY2pdOz` | PASS WITH FIXES |
| Independent B04 | Claude Haiku 5.5 | `ses_da673d51effePcAbx58cdEUrVE` | PASS WITH FIXES |

Eingearbeitet:

- KI-Passungsbewertung: fehlendes separates Consent-Gate ausdrücklich
  transparent gemacht; Privacy-Bestätigung: **PASS**, Code-Gate geprüft.
- Zusätzlicher Art.-9-Hinweis für gespeicherte CV-Profile auf beiden
  Matching-Seiten.
- Beispiel-Ableitbarkeit: Begründung und Match-/Gap-Listen vollständig
  synchronisiert.
- Mobile Navigation: sichtbarer Scrollbalken, Scroll-Snap, aktiver Punkt zuerst;
  Umsortierung auf ≤500 px begrenzt.
- Header-/Anker-Offset auf 132 px bei 125 px gemessener Höhe; 1023-px-
  Zwischenbereich geprüft.
- Sitemap-`lastmod` für geänderte öffentliche Seiten aktualisiert.
- Fokussierte Tests für Beispiel-Ableitbarkeit, Navigation und
  Consent-Transparenz ergänzt.

## 10. AGENTS

| Rolle | Modell | Session-ID | Ausführung |
|---|---|---|---|
| Commander | `opencode-go/deepseek-v4.1-flash` | native Commander-Session | B04 koordiniert |
| Privacy/Legal Reviewer | `opencode-go/claude-haiku-5-5` | `ses_da6798a39fferoV6MkFuoll1NG` | read-only |
| Frontend/Test Reviewer | `opencode-go/deepseek-v4.1-flash` | `ses_da6795fe7ffeoR0Q3RxbY2pdOz` | read-only |
| Independent Reviewer | `opencode-go/claude-haiku-5-5` | `ses_da673d51effePcAbx58cdEUrVE` | read-only |

Managed Controller war im Workspace nicht vorhanden. Native
OpenCode-Subagent-Sessions wurden verwendet; keine Managed
Task-/Mission-Ausführung wird behauptet.

## 11. MODELS

- Commander/Content/Frontend/Test: **DeepSeek V4.1 Flash**
- Privacy/Independent: **Claude Haiku 5.5**
- Alle tatsächlich verwendeten Modelle und Session-IDs werden dokumentiert.

## 12. BILLING

- `PROFILE=MAYS-OPENCODE-GO`
- `SUBSCRIPTION=OpenCode Go Plus`
- `ALLOW_PAID=true`, ausschließlich im enthaltenen Abonnement
- `ALLOW_EXTRA_BILLING=false`
- Keine zusätzlichen Modellkosten oder Provider-Aufrufe.

## 13. GIT

- Baseline: `778e818286802be2b36a7243389ea0f31871cd79`
- Branch: `feature/jm-seo-product-pages-01`
- `origin/main`: `bf2da3e696b3b502690b3f229833e25d78217db0`
- Main-Kompatibilität: `origin/main` ist Ancestor; Branch 0 hinter `main`.
- B04-Commit: `69582cbbd03d8343ee65b90b2539cecf9763fde6` (signiert und
  gepusht); Report-Index-Folgecommit in der Abschlussmeldung.
- Draft PR: [#124](https://github.com/maynowak/mays-jobsearch/pull/124),
  Ziel `main`, Draft, Release Approval pending.
- Keine Main-Änderung, kein Merge, kein Tag, kein GitHub Release.

## 14. RELEASE CLASSIFICATION

- **Impact:** `MINOR`
- Begründung: neue öffentliche, rückwärtskompatible Produktseiten und
  SEO-Flächen; keine API-/Vertragsbrüche, keine entfernten Routen.
- **Policy-Vorschlag:** `2.12.0` (mechanischer nächster MINOR-Schritt).
- **Roadmap-sicherer Vorschlag zur Owner-Entscheidung:** `2.15.0`, weil
  `2.12.0` Sequential Application Workflow, `2.13.0` Career Dashboard und
  `2.14.0` Personal Career Knowledge reserviert sind.
- Keine eigenmächtige Versionszuweisung; `package.json` bleibt `2.11.0`.
- Draft PR [#124](https://github.com/maynowak/mays-jobsearch/pull/124) ist
  vorbereitet; Release Approval bleibt pending. Die Version ist nicht
  zugewiesen.
- Nach einem Merge muss der Report-Index wegen des neuen Last-Commit-Stands
  erneut gebaut werden.

## 15. SCREENSHOTS

![KI-Jobsuche 1440](assets/JM-SEO-PRODUCT-PAGES-04/ki-jobsuche-1440.png)
![KI-Jobsuche 390](assets/JM-SEO-PRODUCT-PAGES-04/ki-jobsuche-390.png)
![KI-Jobsuche 320](assets/JM-SEO-PRODUCT-PAGES-04/ki-jobsuche-320.png)
![Job-Matching 1440](assets/JM-SEO-PRODUCT-PAGES-04/job-matching-1440.png)
![Job-Matching 390](assets/JM-SEO-PRODUCT-PAGES-04/job-matching-390.png)
![Job-Matching 320](assets/JM-SEO-PRODUCT-PAGES-04/job-matching-320.png)
![Bewerbungsverwaltung 1440](assets/JM-SEO-PRODUCT-PAGES-04/bewerbungsverwaltung-1440.png)
![Bewerbungsverwaltung 390](assets/JM-SEO-PRODUCT-PAGES-04/bewerbungsverwaltung-390.png)
![Bewerbungsverwaltung 320](assets/JM-SEO-PRODUCT-PAGES-04/bewerbungsverwaltung-320.png)
![Lebenslauf 1440](assets/JM-SEO-PRODUCT-PAGES-04/lebenslauf-analyse-1440.png)
![Lebenslauf 390](assets/JM-SEO-PRODUCT-PAGES-04/lebenslauf-analyse-390.png)
![Lebenslauf 320](assets/JM-SEO-PRODUCT-PAGES-04/lebenslauf-analyse-320.png)
![ATS 1440](assets/JM-SEO-PRODUCT-PAGES-04/ats-analyse-1440.png)
![ATS 390](assets/JM-SEO-PRODUCT-PAGES-04/ats-analyse-390.png)
![ATS 320](assets/JM-SEO-PRODUCT-PAGES-04/ats-analyse-320.png)
![Matching-Beispiel 1440](assets/JM-SEO-PRODUCT-PAGES-04/job-matching-full-1440.png)
![Matching-Beispiel 390](assets/JM-SEO-PRODUCT-PAGES-04/job-matching-full-390.png)

Dateien:

- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/ki-jobsuche-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/ki-jobsuche-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/ki-jobsuche-320.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/job-matching-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/job-matching-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/job-matching-320.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/bewerbungsverwaltung-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/bewerbungsverwaltung-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/bewerbungsverwaltung-320.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/lebenslauf-analyse-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/lebenslauf-analyse-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/lebenslauf-analyse-320.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/ats-analyse-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/ats-analyse-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/ats-analyse-320.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/job-matching-full-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/job-matching-full-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/responsive-matrix.txt`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/indexnow-dry-run.txt`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-04/changed.txt`

## 16. OPEN

- Owner-Entscheidung zu Version und Release-Freigabe.
- Vollständige Regression ist **2836 PASS / 5 skipped**; der Independent
  Review ist PASS WITH FIXES und die Fixes sind eingearbeitet.
- Bei ≤500 px ist der aktive Navigationspunkt visuell zuerst, die DOM-/Tab-
  Reihenfolge bleibt unverändert (dokumentierter UX-Trade-off).
- Draft PR [#124](https://github.com/maynowak/mays-jobsearch/pull/124) ist
  erstellt; keine Freigabe/Merge.
- Erste automatische Live-IndexNow-Übermittlung erst nach dem separat
  freigegebenen Production-Release beobachten und verifizieren.
- Report-Index nach einem möglichen Main-Merge erneut bauen.

## 17. NEXT

1. Independent Review und finale Gesamtsuite abschließen.
2. Report/Index/Audit finalisieren, signiert committen und Branch pushen.
3. Draft PR mit MINOR-Klassifikation vorbereiten; Release Approval pending.
4. Owner entscheidet Version (Policy 2.12.0 vs. roadmap-sicher 2.15.0) und
   Release-Freigabe.
5. Erst danach Main-Merge/Production/Live-IndexNow als separate Schritte.

**FINAL STOP — ORCHESTRA B04 — ALL FIVE PUBLIC PRODUCT PAGES VERIFIED — READY FOR OWNER RELEASE APPROVAL**
