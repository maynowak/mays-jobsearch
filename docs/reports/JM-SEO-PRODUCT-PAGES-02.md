# JM-SEO-PRODUCT-PAGES-02 — Orchestra B02

**Status:** `ORCHESTRA B02 — ALL FIVE PUBLIC PRODUCT PAGES READY FOR VISUAL ACCEPTANCE`  
**Datum:** 2026-12-08  
**Repository:** `maynowak/mays-jobsearch`  
**Basis:** `9374ffc5b9546e6a2657e2602b09b2215df9080f` (B01)  
**Branch:** `feature/jm-seo-product-pages-01`  
**Worktree:** `worktrees/jobsearch-seo-product-pages-01`

Keine Main-Integration, kein Production-Deployment, keine Live-IndexNow-
Übermittlung, keine Versionsänderung, keine RIS-/AWS-/Terraform-/Cognito-/
Allowlist-Änderung, keine zusätzliche Abrechnung.

---

## 1. DID

- B01-HEAD `9374ffc5` und unveränderten Worktree verifiziert.
- Nutzerseitige B01-Bezeichnung „Kandidaten“ durch „Stellenangebote“/„Stellen“
  ersetzt; keine technischen Datenmodelle verändert.
- Drei weitere statische, crawlbereite Produktseiten implementiert:
  - `/bewerbungsverwaltung`
  - `/lebenslauf-analyse`
  - `/ats-analyse`
- Gemeinsame Navigation, Footer und Landing-Links auf alle fünf Produktseiten
  erweitert.
- Sitemap, IndexNow-Allowlist, URL-Mapping und Validator auf neun öffentliche
  URLs erweitert.
- Fokussierte Tests und Build ausgeführt; Desktop-/Mobile-Screenshots erzeugt.
- Privacy-, Frontend/Test- und Independent Review eingeplant/durchgeführt.

## 2. DONE

| Element | Ergebnis |
|---|---|
| B01-Sprachkorrektur | „Kandidaten“ nutzerseitig entfernt; „Stellenangebote“/„Stellen“ |
| `/bewerbungsverwaltung` | Statische Seite, Login-/Session-/Pilotgrenzen, CTA `/profil` |
| `/lebenslauf-analyse` | Statische Seite, CV-Import/-Editor, Grenzen, CTA `/cv-builder/workspace` |
| `/ats-analyse` | Statische Seite, stellenbezogener ATS-Abgleich, CTA `/search` |
| Navigation | Fünf Produktseiten in Header, Footer, Landing-Shell |
| Sitemap | 9 öffentliche URLs |
| IndexNow-Allowlist | 9 öffentliche Routen |
| Mapping | Alle fünf Produktseiten + gemeinsame CSS |
| Validator | Fetch/HTTP-200/Canonical-Prüfung für alle 9 öffentlichen Routen |
| Private Routen | `/search`, `/profil`, `/cv-builder/workspace` bleiben noindex |
| Screenshots | 3 neue Seiten × 1440/390, zusätzlich 320 |

## 3. CONTENT

### `/bewerbungsverwaltung`

- Organisation laufender Bewerbungen: Entwürfe, Übersicht, Filter,
  Statusverlauf, Wiedervorlagen, Anschreiben.
- Im Konto-Bereich auch ohne Login session-basiert nutzbar; dauerhafte
  RIS-Speicherung nur nach Login im begrenzten Pilotbetrieb mit Einwilligung.
- Export; Löschung setzt Löschmarker, keine sofortige physische Löschung.
- Kein automatisches Bewerben/Versenden.
- CTA `/profil`; Links zu Jobsuche, Matching, CV, ATS und Datenschutz.

### `/lebenslauf-analyse`

- PDF-Textextraktion im Browser; Importprüfung statt automatischer Übernahme.
- Strukturierter Editor: acht Abschnitte, drei Templates, PDF-Export.
- Keine allgemeine KI-Lebenslaufoptimierung, keine OCR-Garantie.
- CV-Speicherung nur mit Login, Freigabe und Einwilligung im begrenzten Pilotbetrieb;
  CV-Speicher-Einwilligung ist von der KI-Übermittlung getrennt.
- Art.-9-Hinweis und sensitive Daten: nur erforderliche Angaben.
- CTA `/cv-builder/workspace`; Links zu ATS, Bewerbungen, Matching, Datenschutz.

### `/ats-analyse`

- ATS verständlich erklärt; kein Parser-Score, keine Arbeitgeberbewertung,
  keine Simulation eines konkreten ATS.
- Stellenbezogener Anforderungsabgleich; Rollenabgleich und
  Anforderungsabdeckung getrennt; „Nicht ausreichend bewertbar“ bei unklarer
  Basis.
- Optionale KI-Formulierungen max. 5 mit Consent; Output bleibt Vorschlag.
- CTA `/search`; Links zu CV, Matching, Bewerbungen, Datenschutz.

## 4. DESIGN

- Gemeinsame CSS `public/product-pages.css`; bestehende Marken-/Farbwelt,
  Header-/Footer-Muster, Karten, Steps und CTA-Band.
- Responsive Navigation mit allen fünf Produktseiten; mobile Navigation
  umbricht ohne horizontalen Überlauf.
- Skip-Link, semantische Überschriften, ARIA-Labels, Fokus-Stile,
  44px-Touchziele, `<details>`-FAQ.
- Screenshots 1440/390 für alle fünf Seiten, zusätzlich 320 für die drei neuen Seiten.
- Responsive-Messung: kein horizontaler Überlauf auf allen fünf Seiten bei 320/390/430/768/1024/1440 (`scrollWidth == innerWidth`).

Responsive-Messmatrix: [responsive-matrix.txt](assets/JM-SEO-PRODUCT-PAGES-02/responsive-matrix.txt) — 5 Seiten × 320/390/430/768/1024/1440, 0 Überläufe.

Screenshot-Referenzen (alle fünf Seiten, Desktop/Mobile):

![KI-Jobsuche 1440](assets/JM-SEO-PRODUCT-PAGES-02/ki-jobsuche-1440.png)
![KI-Jobsuche 390](assets/JM-SEO-PRODUCT-PAGES-02/ki-jobsuche-390.png)
![Job-Matching 1440](assets/JM-SEO-PRODUCT-PAGES-02/job-matching-1440.png)
![Job-Matching 390](assets/JM-SEO-PRODUCT-PAGES-02/job-matching-390.png)
![Bewerbungsverwaltung 1440](assets/JM-SEO-PRODUCT-PAGES-02/bewerbungsverwaltung-1440.png)
![Bewerbungsverwaltung 390](assets/JM-SEO-PRODUCT-PAGES-02/bewerbungsverwaltung-390.png)
![Bewerbungsverwaltung 320](assets/JM-SEO-PRODUCT-PAGES-02/bewerbungsverwaltung-320.png)
![Lebenslauf 1440](assets/JM-SEO-PRODUCT-PAGES-02/lebenslauf-analyse-1440.png)
![Lebenslauf 390](assets/JM-SEO-PRODUCT-PAGES-02/lebenslauf-analyse-390.png)
![Lebenslauf 320](assets/JM-SEO-PRODUCT-PAGES-02/lebenslauf-analyse-320.png)
![ATS 1440](assets/JM-SEO-PRODUCT-PAGES-02/ats-analyse-1440.png)
![ATS 390](assets/JM-SEO-PRODUCT-PAGES-02/ats-analyse-390.png)
![ATS 320](assets/JM-SEO-PRODUCT-PAGES-02/ats-analyse-320.png)

Dateien:

- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/ki-jobsuche-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/ki-jobsuche-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/job-matching-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/job-matching-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/bewerbungsverwaltung-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/bewerbungsverwaltung-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/bewerbungsverwaltung-320.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/lebenslauf-analyse-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/lebenslauf-analyse-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/lebenslauf-analyse-320.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/ats-analyse-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/ats-analyse-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-02/ats-analyse-320.png`

## 5. PRIVACY

- Keine echten Bewerbungen, CVs, Kontaktdaten, Tokens oder privaten URLs.
- Keine pauschale Anonymitäts-/DSGVO-/Erfolgsgarantie.
- Bewerbungen: ohne Login session-basiert; dauerhafte Speicherung nur nach
  Login im begrenzten Pilotbetrieb + Consent; Löschmarker.
- CV: PDF-Import lokal; extrahierter Text kann für ausgewählte Analyse
  verarbeitet werden; CV-Speicherung und KI-Übermittlung sind getrennte
  Einwilligungen; Art.-9-Hinweis.
- ATS: stellenbezogen; kein Parser-Score/Arbeitgeber-Ranking; KI nur optional
  mit Consent; maximal fünf Formulierungsvorschläge.
- Privacy Review: **PASS WITH FIXES**; P-01–P-08 eingearbeitet.

## 6. SEO

- Alle fünf Seiten: eigener Title, Meta-Description, Canonical,
  `index,follow,max-image-preview:large`, Open Graph/Twitter.
- Sitemap: 9 öffentliche URLs.
- `PUBLIC_INDEXABLE_ROUTES`: 9 Routen; private Routen ausgeschlossen.
- Mapping: fünf Produktseiten + gemeinsame CSS.
- Validator: HTTP 200, Canonical, `index` und exakt neun Sitemap-URLs für alle öffentlichen Routen.
- Keine Live-IndexNow-Übermittlung; `INDEXNOW_ENABLED` unverändert.
- `docs/seo/MULTI-ENGINE-INDEXING.md` auf neun URLs aktualisiert.

## 7. AGENTS

| Rolle | Session/Modell | Status |
|---|---|---|
| Commander | diese Session · DeepSeek V4.1 Flash | aktiv |
| Content Developer | `ses_da925cf38ffeza84q5TIzIAqvX` · DeepSeek V4.1 Flash | abgeschlossen |
| Frontend/Test Reviewer | `ses_da9188541ffe60vmWdaiQUuI4c` · DeepSeek V4.1 Flash | abgeschlossen; Fixes eingearbeitet |
| Privacy Reviewer | `ses_da9188547ffec3YPARDiQfJBUY` · Claude Haiku 5.5 | abgeschlossen; Fixes eingearbeitet |
| Independent Reviewer | `ses_da90d1c0bffeS714F0eMD6cjpE` · Claude Haiku 5.5 | abgeschlossen; Fixes eingearbeitet |

Native Subagent-Sessions; kein Managed Controller im Workspace. Keine
erfundenen Sessions; bevorzugter Reviewer Claude Haiku 5.5 wird verwendet.

## 8. MODELS

- Commander: `opencode-go/deepseek-v4.1-flash`
- Content Developer: `opencode-go/deepseek-v4.1-flash`
- Frontend/Test Reviewer: `opencode-go/deepseek-v4.1-flash`
- Privacy Reviewer: `opencode-go/claude-haiku-5-5` (Claude Haiku 5.5)
- Independent Reviewer: `opencode-go/claude-haiku-5-5` (Claude Haiku 5.5)

Keine Free-Modellversuche, keine unkontrollierten Fallbacks, keine zusätzliche
Abrechnung.

## 9. BILLING

- `PROFILE=MAYS-OPENCODE-GO`
- `SUBSCRIPTION=OpenCode Go Plus`
- `STRATEGY=GO_PLUS_FIRST`
- `ALLOW_PAID=true` (nur inklusive Subscription)
- `ALLOW_EXTRA_BILLING=false`
- Keine zusätzlichen Dienste, Infrastruktur- oder Modellkosten.

## 10. TESTS

- Fokussierte Seiten-/SEO-/Footer-Tests: **157/157 PASS**
- Build: **PASS**
- Vollständige Testserie: **2825 PASS / 5 skipped** (258 Dateien, 3 skipped)
- Screenshots: alle fünf Seiten × 1440/390; neue Seiten zusätzlich 320
- Statische Auslieferung: lokal vorgesehen; kein Production-Deployment

## 11. REVIEW

### Privacy Review — Claude Haiku 5.5

**PASS WITH FIXES.** P-01–P-08 eingearbeitet:

- **P-01:** PDF-Import bleibt lokal; dauerhafte CV-Speicherung ist ein
  separater, freigabepflichtiger Vorgang mit Login/Einwilligung; keine
  allgemeine Builder-PDF-RIS-Verfügbarkeit behauptet.
- **P-02:** Bewerbungsexport als lokaler Entwurfsexport bestätigt.
- **P-03:** ATS-Basisanalyse deterministisch; optionale KI-Formulierungen
  separat mit Consent/Provider-Übermittlung.
- **P-04:** Nutzerwortlaut „begrenzter Pilotbetrieb für freigegebene Konten“.
- **P-05:** „alle Jobs“ → „alle gefundenen Stellen“.
- **P-06:** Validator prüft öffentliche Seiten zusätzlich auf `index` und
  Sitemap auf exakt neun URLs; private Routen bleiben noindex.
- **P-07:** bestehende Header-/App-Route-Tests decken private Noindex-Routen.
- **P-08:** EN-Footerlabel „CV analysis“.

### Frontend/Test Review — DeepSeek V4.1 Flash

**PASS WITH FIXES.** F-01–F-12 eingearbeitet:

- F-01: B02-Audit-Eintrag ergänzt.
- F-02: Screenshots für alle fünf Seiten 1440/390; neue Seiten zusätzlich
  320; Responsive-Messmatrix 320–1440.
- F-03: Fokusring mit `--pp-brand-dark` und hellem Halo.
- F-04: „Zur Startseite“ auf allen fünf Related-Blöcken.
- F-05: App-Status „Kandidaten“ → „Stellenangebote“; i18n-Skillzähler →
  Fähigkeiten.
- F-06: doppelte Ergebnis-Erklärung im KI-Jobsuche-Step reduziert.
- F-07: statische Landing-Navigation „Produktübersicht“.
- F-08: Link-/Current-/44px-/Route-Tests erweitert.
- F-09: App-Footer-Links mit 44px-Ziel.
- F-10: Titel auf ≤60 Zeichen gekürzt.
- F-11/F-12: Apostroph-/optionale Testpunkte dokumentiert.

### Independent Review — Claude Haiku 5.5

**PASS WITH FIXES.** F-01–F-15 eingearbeitet:

- **F-01:** Bewerbungsverwaltung ist anonym session-basiert nutzbar; Login
  nur für dauerhafte Konto-Speicherung im begrenzten Pilot.
- **F-02:** i18n-Rest „Kandidaten“ (Skillzähler) → Fähigkeiten; Operatorlabel
  neutralisiert.
- **F-03:** Build und vollständige Testsuite werden final bestätigt.
- **F-04:** Responsive-Messmatrix als Report-Asset hinterlegt.
- **F-05:** Validator fordert exakt neun Sitemap-URLs und Gleichheit mit der
  Allowlist; Extra-/Private-URL-Fälle getestet.
- **F-06:** „Rollenabgleich“ statt „Rollenabdeckung“.
- **F-07:** Quellen als „je nach Konfiguration“ formuliert.
- **F-08:** CV-Speicherjargon durch verständliche Pilotformulierung ersetzt.
- **F-09:** positive Claim-Assertions (max. 10, fünf Details, max. fünf ATS-
  Formulierungen, 8 Abschnitte, 3 Templates) ergänzt.
- **F-10:** Titel ≤60 Zeichen.
- **F-11–F-14:** Report-/Doku-Konsistenz und bestehende Info-Punkte
  dokumentiert.
- **F-15:** signierte Commits/Push folgen nach finalem Testlauf.

Öffentliche Freigabe erst nach Owner-Visual-Abnahme.


## 12. GIT

- Worktree: `worktrees/jobsearch-seo-product-pages-01`
- Branch: `feature/jm-seo-product-pages-01`
- Basis: `9374ffc5`
- Signierte Commits/Push folgen nach finalem Index-Rebuild.
- Kein Main-Merge, kein Production-Deployment, keine Versionsänderung.

## 13. OPEN

1. Signierte Commits und Push.
2. Owner-Visual-Abnahme aller fünf Seiten.
3. B03/B04 erst nach separater Freigabe.

## 14. NEXT

1. Signiert committen und Feature-Branch pushen.
2. Owner-Entscheidung über visuelle Abnahme und B03/B04.

---

## Anhang — Produktseiten

- `https://www.mays-job-matcher.app/ki-jobsuche`
- `https://www.mays-job-matcher.app/job-matching`
- `https://www.mays-job-matcher.app/bewerbungsverwaltung`
- `https://www.mays-job-matcher.app/lebenslauf-analyse`
- `https://www.mays-job-matcher.app/ats-analyse`
