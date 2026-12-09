# JM-SEO-PRODUCT-PAGES-03 — Orchestra B03

**Status:** `ORCHESTRA B03 — PRODUCT PAGES CONSOLIDATED — READY FOR FINAL ACCEPTANCE B04`  
**Datum:** 2026-12-09  
**Repository:** `maynowak/mays-jobsearch`  
**Branch:** `feature/jm-seo-product-pages-01`  
**Baseline:** `32986b26e301de5c3265359939337b66d913c9ac` (B02)  
**Main:** `bf2da3e696b3b502690b3f229833e25d78217db0` (unverändert)  
**Production:** `2.11.0` (unverändert)

Kein Main-Merge, kein Production-Deployment, keine Live-IndexNow-Übermittlung,
keine Versionsänderung, keine zusätzliche Abrechnung, keine RIS-/AWS-/Terraform-/
Cognito-/Allowlist-Änderung.

---

## 1. DID

- Den isolierten B02-Worktree und HEAD `32986b26` verifiziert.
- Alle fünf öffentlichen Produktseiten gemeinsam sprachlich konsolidiert.
- Ein statisches, ausdrücklich fiktives Matching-Beispiel auf `/job-matching`
  ergänzt.
- Navigation, aktive Zustände, CTAs, Footer und mobile Kompaktheit geprüft und
  gezielt verbessert.
- Sitemap/IndexNow/Validator/URL-Mapping auf neun öffentliche URLs verifiziert;
  keine Live-Übermittlung ausgelöst.
- Fokussierte Tests, vollständige Regression und Produktions-Build vorbereitet.
- Privacy-, Frontend/Test-, Content- und Independent Review durchgeführt.
- Screenshots und Responsive-Messmatrix für den B03-Stand erzeugt.
- Report, Auditlog und Report-Index synchronisiert.

## 2. DONE

| Element | Ergebnis |
|---|---|
| Sprachkonsolidierung | Einwilligung, Vorlagen, Arbeitsbereich, Sitzung, Passungsbewertung, verständliche Seitenaufteilung |
| Matching-Beispiel | Fiktive Stelle, fiktive Fähigkeiten, 78/100, Begründung, Übereinstimmungen, offene Anforderungen, Vorbereitungsfrage |
| Navigation | Fünf Produktseiten in Header/Footer; eine aktive Seite pro Seite; CTAs `/search`, `/profil`, `/cv-builder/workspace` |
| Mobile Navigation | Kompakte, horizontal scrollbare Produktzeile; Header 112 px bei 320–768 px statt 223 px in B02 |
| Skip-Link | `<main id="main" tabindex="-1">`; Fokus landet nach Skip-Link auf `main` |
| SEO | Exakt 9 öffentliche URLs; individuelle Titel/Descriptions/Canonicals; OG/Twitter konsistent |
| IndexNow | Allowlist 9, Mapping der fünf Produktseiten und gemeinsamen CSS; private Routen ausgeschlossen |
| Automatisierung | Simulierte Änderungsmapping-Fälle: nur geänderte Seite, CSS-Fan-out, private Dateien ohne URL |
| Tests | Fokussiert 107 PASS; Gesamtsuite und `release:verify` nach Report-Index |
| Build | PASS; keine Versionsänderung |
| Screenshots | 5 Seiten × 1440/390/320 sowie vollständige Matching-Beispielansichten 1440/390 |

## 3. CONTENT

### `/ki-jobsuche`

- Nutzen: Stellen finden, Suchprofil definieren, Passung optional einordnen.
- Grenzen: maximal zehn bewertete Stellenangebote; fünf mit Begründung und
  Vorbereitungsfrage; keine Erfolgsgarantie.
- „Score“ wurde kontextbezogen zu „Passungsbewertung“; die seitenweise
  Ergebnisliste ist verständlich beschrieben.

### `/job-matching`

- Neues fiktives Beispiel mit:
  - Beispiel-Stellenangebot „Junior Data Analyst (fiktiv)“,
  - fiktiven Fähigkeiten,
  - Passungsbewertung `78 / 100`,
  - Begründung,
  - Übereinstimmungen und offenen Anforderungen,
  - Vorbereitungsfrage.
- Das Beispiel ist als `FIKTIVES BEISPIEL` markiert, enthält keine echte Stelle,
  keine reale Person, kein Unternehmen mit Realbezug und keinen Live-KI-Aufruf.
- Der Beispielwert ist ausdrücklich nicht repräsentativ und keine Garantie.
- Übereinstimmungen und offene Anforderungen sind als aus der Begründung
  abgeleitet gekennzeichnet; die App zeigt Passungsbewertung, Begründung und
  Vorbereitungsfrage.

### `/bewerbungsverwaltung`

- Bewerbungen, Statusverlauf, Wiedervorlagen und Anschreiben an einem Ort.
- Ohne Anmeldung im Sitzungsmodus nutzbar; dauerhafte Speicherung nur mit Login,
  Freigabe und Einwilligung im begrenzten Pilotbetrieb.
- KI-Anschreiben werden nur durch Nutzeraktion erzeugt; die dafür benötigten
  Angaben können an einen KI-Anbieter übermittelt werden.
- Löschung wird als Löschvermerk festgehalten; keine sofortige physische
  Löschung aller Backups oder externen Kopien zugesichert.
- Kein automatisches Bewerben oder Versenden.

### `/lebenslauf-analyse`

- PDF-Import wird lokal im Browser gelesen und nicht als Datei hochgeladen.
- Vier getrennte Datenflüsse werden erklärt:
  1. lokales Lesen der PDF,
  2. separate KI-Profilanalyse mit Einwilligung,
  3. dauerhafte CV-Speicherung mit eigener CV-Einwilligung,
  4. dauerhafte Suchprofil-Speicherung mit eigener Einwilligung.
- Acht Abschnitte, drei Vorlagen, PDF-Export; keine allgemeine
  KI-Lebenslaufoptimierung und keine OCR-Garantie.
- Art.-9-Hinweis und Begrenzung auf erforderliche sensible Angaben.

### `/ats-analyse`

- ATS verständlich erklärt; kein Parser-Wert, keine Arbeitgeberbewertung und
  keine Simulation eines konkreten ATS.
- Stellenbezogener Anforderungsabgleich, getrennter Rollenabgleich.
- Optionale KI-Formulierungen maximal fünf und mit Einwilligung.
- Keine Erfolgs- oder Zertifizierungsgarantie.

## 4. TERMINOLOGY

| Vorher | Nachher | Kontext |
|---|---|---|
| Consent | Einwilligung | ATS-Seite und KI-Formulierungen |
| Templates | Vorlagen | CV-Arbeitsbereich |
| Workspace | Arbeitsbereich | CV und öffentliche Positionierung |
| paginiert / Paginierung | in Seiten aufgeteilt / seitenweise | Ergebnislisten |
| Score | Passungsbewertung | Suche und Matching |
| Session | Sitzung | Bewerbungsverwaltung und Positionierung |
| Löschmarker | Löschvermerk | Bewerbungsverwaltung |
| RIS-Konto (öffentlich) | dauerhaftes Konto | verständlichere Speichergrenze |

Keine pauschalen Ersetzungen: interne URLs (`/cv-builder/workspace`),
Komponenten- und Datenmodellbezeichnungen bleiben unverändert. Die öffentliche
Positionierung wurde nach dem Independent Review ebenfalls angeglichen.

## 5. NAVIGATION

- Alle fünf Produktseiten sind von Header, Footer und Landing-Shell erreichbar.
- Pro Seite existiert genau ein `aria-current="page"` im Produktnav.
- Hero-CTAs: `/search` (KI, Matching, ATS), `/profil` (Bewerbungen),
  `/cv-builder/workspace` (Lebenslauf).
- Keine Sackgassen; jede Seite verlinkt die übrigen Produktseiten und
  Datenschutz.
- Mobile: Produktnav als kompakte, horizontal scrollbare Zeile; Startseite
  bleibt über die Marke erreichbar; CTA bleibt über den Hero erreichbar.
- Gemessene Header-Höhe: 112 px bei 320–768 px, 71 px ab 1024 px.
- Skip-Link setzt den Fokus auf `main` (in Chromium verifiziert).

**Restpunkt (nicht blockierend):** Auf schmalen Viewports kann der aktive
Navigationspunkt außerhalb des sichtbaren Scrollbereichs liegen; die Seite
bleibt über Marke, Breadcrumb, Hero und Footer vollständig erreichbar. Eine
automatische Scroll-positionierung wäre eine spätere UX-Härtung.

## 6. SEO

- `public/sitemap.xml`: exakt neun öffentliche URLs.
- `scripts/seo/indexnow.mjs`: exakt neun Allowlist-Routen.
- Mapping: fünf Produktseiten plus gemeinsame CSS; private/technische Dateien
  erzeugen keine URL.
- Canonicals, Titel und Meta-Descriptions pro Seite individuell und eindeutig.
- OG- und Twitter-Metadaten vorhanden, konsistent und getestet.
- Öffentliche Inhalte sind ohne JavaScript lesbar; keine `<script>`-Tags auf den
  fünf Seiten.
- Private App-Routen bleiben `noindex`; keine öffentliche Route trägt `noindex`.
- Production-Validator unterstützt alle neun öffentlichen URLs.
- `INDEXNOW_ENABLED` unverändert; keine künstliche Übermittlung.

## 7. INDEXNOW / AUTOMATISIERUNG

Mit lokalen Tests simuliert, nicht live übermittelt:

- Eine Änderung an `public/job-matching/index.html` erzeugt nur
  `/job-matching`; private/technische Dateien erzeugen keine URL.
- Eine Änderung an `public/product-pages.css` erzeugt alle fünf Produkt-URLs.
- Der initiale Lauf berücksichtigt alle neun öffentlichen Routen.
- Bereits unveränderte Seiten werden durch das geänderte-Datei-Mapping nicht
  erneut übermittelt.
- Wiederholte Workflow-Events werden über den bestehenden Cache kontrolliert;
  HTTP 200/202 bleiben von tatsächlicher Indexierung getrennt.
- Erste automatische Live-Übermittlung bleibt Bestandteil der späteren
  Production-Abnahme.

## 8. PRIVACY

- Bewerbungen: anonyme Sitzung möglich; dauerhafte Speicherung nur Login,
  Pilotfreigabe und Einwilligung; Löschvermerk statt physischer Löschgarantie.
- CV: lokales PDF-Lesen, separate KI-Übermittlung, separate CV- und
  Suchprofil-Einwilligungen, Art.-9-Hinweis.
- ATS: deterministische Basis, optionale KI-Formulierungen max. 5, kein
  Parser-Score, kein Ranking, keine Garantie.
- KI-Anschreiben: Übermittlung der benötigten Angaben an einen KI-Anbieter
  transparent; nur durch Nutzeraktion ausgelöst.
- Keine echten Bewerber-, Stellen- oder Unternehmensdaten im Beispiel.
- Keine Tracking-, RIS-, AWS- oder Cognito-Änderung.

## 9. AGENTS / MODELS

| Rolle | Tatsächliches Modell | Session-ID | Ergebnis |
|---|---|---|---|
| Commander | `opencode-go/deepseek-v4.1-flash` | native Commander-Session | B03 koordiniert |
| Content Review | `opencode-go/deepseek-v4.1-flash` | `ses_da69938c2ffex72R9u3H3ixGyg` | PASS WITH FIXES |
| Frontend/Test Review | `opencode-go/deepseek-v4.1-flash` | `ses_da69938bdffexTKoit8ZTvwAD8` | PASS WITH FIXES |
| Privacy Review | `opencode-go/claude-haiku-5-5` | `ses_da69938b6ffe3kgUUVPV41KCWv` | PASS WITH FIXES |
| Independent Review | `opencode-go/claude-haiku-5-5` | `ses_da68fbbddffe4V32D2lo5eFx2u` | PASS WITH FIXES |

Der Managed Controller war im Workspace nicht vorhanden. Es wurden native
OpenCode-Subagent-Sessions verwendet; keine Managed Task-/Mission-Ausführung
wird behauptet.

## 10. BILLING

- `PROFILE=MAYS-OPENCODE-GO`
- `SUBSCRIPTION=OpenCode Go Plus`
- `ALLOW_PAID=true`, ausschließlich im enthaltenen Abonnement
- `ALLOW_EXTRA_BILLING=false`
- Keine zusätzlichen Modellkosten, keine neue Infrastruktur, keine
  kostenpflichtige Live-Übermittlung.

## 11. TESTS

- Fokussiert: `107/107 PASS` (Produktseiten, SEO-Mapping/Metadaten).
- Vollständige Regression: `2836 PASS / 5 skipped` in 258 Testdateien.
- Build: `PASS`.
- `release:verify`: `5/5 PASS` (Version, Build-Metadaten, Release-Readiness,
  Report-Index, Referenzintegrität).
- Report-Index: neu gebaut, `validation: PASS`, keine Regressionen.
- Responsive-Messung: 5 Seiten × 320/390/430/768/1024/1440, 0 horizontale
  Überläufe, je genau eine `h1` und ein aktiver Navigationspunkt.
- Screenshots: alle fünf Seiten 1440/390/320 sowie Beispiel 1440/390 vollständig.

## 12. REVIEW

- Content Review: Terminologie, Wiederholungen, Nutzen, Beispiel; Grammar- und
  Declension-Fehler korrigiert.
- Frontend/Test Review: mobile Navigation, Skip-Fokus, Metadaten-/CTA-Tests,
  Beispielstruktur, Alt-Text und Meta-Länge korrigiert.
- Privacy Review: KI-Anschreiben-Transparenz, vier CV-Datenflüsse,
  Marketing-Terminologie und Löschformulierung korrigiert.
- Independent Review: verbleibende Marketing-Begriffe beseitigt; mobiler
  Scroll-Restpunkt dokumentiert.
- Alle Reviews: **PASS WITH FIXES**; keine offenen Blocker.

## 13. SCREENSHOTS / RESPONSIVE MATRIX

Responsive-Matrix: [responsive-matrix.txt](assets/JM-SEO-PRODUCT-PAGES-03/responsive-matrix.txt)

Alle fünf Seiten, Desktop/Mobile/320:

![KI-Jobsuche 1440](assets/JM-SEO-PRODUCT-PAGES-03/ki-jobsuche-1440.png)
![KI-Jobsuche 390](assets/JM-SEO-PRODUCT-PAGES-03/ki-jobsuche-390.png)
![KI-Jobsuche 320](assets/JM-SEO-PRODUCT-PAGES-03/ki-jobsuche-320.png)
![Job-Matching 1440](assets/JM-SEO-PRODUCT-PAGES-03/job-matching-1440.png)
![Job-Matching 390](assets/JM-SEO-PRODUCT-PAGES-03/job-matching-390.png)
![Job-Matching 320](assets/JM-SEO-PRODUCT-PAGES-03/job-matching-320.png)
![Bewerbungsverwaltung 1440](assets/JM-SEO-PRODUCT-PAGES-03/bewerbungsverwaltung-1440.png)
![Bewerbungsverwaltung 390](assets/JM-SEO-PRODUCT-PAGES-03/bewerbungsverwaltung-390.png)
![Bewerbungsverwaltung 320](assets/JM-SEO-PRODUCT-PAGES-03/bewerbungsverwaltung-320.png)
![Lebenslauf 1440](assets/JM-SEO-PRODUCT-PAGES-03/lebenslauf-analyse-1440.png)
![Lebenslauf 390](assets/JM-SEO-PRODUCT-PAGES-03/lebenslauf-analyse-390.png)
![Lebenslauf 320](assets/JM-SEO-PRODUCT-PAGES-03/lebenslauf-analyse-320.png)
![ATS 1440](assets/JM-SEO-PRODUCT-PAGES-03/ats-analyse-1440.png)
![ATS 390](assets/JM-SEO-PRODUCT-PAGES-03/ats-analyse-390.png)
![ATS 320](assets/JM-SEO-PRODUCT-PAGES-03/ats-analyse-320.png)

Vollständige Darstellung des fiktiven Matching-Beispiels:

![Matching-Beispiel 1440](assets/JM-SEO-PRODUCT-PAGES-03/job-matching-full-1440.png)
![Matching-Beispiel 390](assets/JM-SEO-PRODUCT-PAGES-03/job-matching-full-390.png)

Dateien:

- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/ki-jobsuche-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/ki-jobsuche-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/ki-jobsuche-320.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/job-matching-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/job-matching-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/job-matching-320.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/bewerbungsverwaltung-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/bewerbungsverwaltung-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/bewerbungsverwaltung-320.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/lebenslauf-analyse-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/lebenslauf-analyse-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/lebenslauf-analyse-320.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/ats-analyse-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/ats-analyse-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/ats-analyse-320.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/job-matching-full-1440.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/job-matching-full-390.png`
- `docs/reports/assets/JM-SEO-PRODUCT-PAGES-03/responsive-matrix.txt`

## 14. OPEN

- Owner-visuelle Abnahme aller fünf Produktseiten.
- B03-Report/Audit/Index sind abgeschlossen; der tatsächliche Commit-SHA wird
  in der Abschlussmeldung genannt.
- B04 (Final Acceptance) ist separat freizugeben.
- Production-Abnahme inklusive erster automatischer IndexNow-Übermittlung
  bleibt ein späterer, separat autorisierter Schritt.
- Mobile Scroll-Navigation: aktiver späterer Punkt kann außerhalb des
  initialen Scrollbereichs liegen (UX-Härtung, kein Blocker).

## 15. NEXT

1. B03-Report-Index synchronisieren und vollständige Regression ausführen.
2. Signierte Commits erstellen und Feature-Branch pushen.
3. Owner-Visual-Abnahme präsentieren.
4. Erst nach separater Freigabe B04 und später Production-Abnahme planen; kein
   Main-Merge und kein Deployment aus B03.

**FINAL STOP — ORCHESTRA B03 — PRODUCT PAGES CONSOLIDATED — READY FOR FINAL ACCEPTANCE B04**
