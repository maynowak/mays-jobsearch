# JM-SEO-FOUNDATION-CONSOLIDATION-01 — Befund, initiales Rendering und dauerhafte Gates

**Status:** IMPLEMENTIERT — Gates grün, Negativtests belegt
**Branch:** `feature/jm-seo-foundation-consolidation-01` · **Basis:** `86e91a04` (main, 2.12.4) · **Version:** 2.12.4 unverändert
**Grenzen:** kein Merge, kein Release, kein Deployment, kein IndexNow.

## C00-A — Konsolidierung

| Befund | Klassifikation | Evidenz |
|---|---|---|
| OpenGraph-Encoding | **NO_PRODUCT_DEFECT** | Rohbytes valides UTF-8, `charset=utf-8` auf allen vier Hosts; `&amp;` ist die korrekte Entität; Latin-1-Sicht reproduziert Bings `Ã¼` zeichengenau |
| Fehlende H1 auf `/` | **EXISTING_RENDERING_GAP** | initiales HTML 3 190 B ohne `<h1>`, H1 nur nach JS; `git log -S"<h1" -- index.html` leer |
| JSON-LD | **EXISTING_CAPABILITY_GAP** | 0 Blöcke auf allen neun Routen, `git log -S"application/ld+json"` leer |
| Merge-Historie | **unauffällig** | `7f333a8d`/`86e91a04` berühren keine SEO-Datei; Head-Metadaten über F00 → Re-Test → HEAD identisch |

**Abweichende Bing-Re-Tests:** Bing zeigt weiterhin `KI-gestÃ¼tzte` und `May&#39;s`, obwohl die Auslieferung unverändert korrekt ist. Das ist eine **Anzeige-/Dekodierabweichung des Crawlers**, kein Regressionssignal. Die historische F00-Baseline (09.12.2026) bleibt unverändert.

## C00-B — Crawler-Rendering

Die Startseite liefert jetzt im **initialen HTML** den sichtbaren Hauptinhalt inklusive H1:

| Prüfung | Initial | Nach Mount |
|---|---|---|
| H1-Anzahl | 1 | 1 |
| H1-Text | `Finde Jobs, die wirklich zu dir passen.` | **identisch** |
| Prerender-Knoten | vorhanden | vom Mount entfernt |
| Page-Errors | — | keine |

Kein Cloaking (derselbe Text, derselbe Platz), keine doppelte Überschrift, keine UX-Änderung. Die React-Seite erhielt dafür ein Leerzeichen vor dem `<br>`, damit die Texte exakt übereinstimmen.

## C00-C — Dauerhafte Gates

| Ebene | Erweiterung |
|---|---|
| PR / MAIN | neues `scripts/seo/validate-build-artifacts.mjs` prüft **die Build-Artefakte** aller neun Sitemap-Routen: genau eine H1, Titel, Beschreibung, Self-Canonical, dekodierte OG-Werte (kein `&amp;amp;`), UTF-8, Robots; erkennt zusätzlich **veraltete Builds** (Bundle ohne aktuelle Version) |
| PR / MAIN | 10 Positiv-/Negativtests in `tests/seo/build-artifacts.test.mjs` |
| RELEASE | `release:verify` hat jetzt einen sechsten Schritt `seo build artifacts` — fehlende oder veraltete Build-Evidenz blockiert die Acceptance |
| PRODUCTION | `validate-production.mjs` prüft zusätzlich H1 je öffentlicher Route, UTF-8, Mojibake und OG-Werte; `--also <url>` prüft das zweite Production-Projekt mit demselben Vertrag |

Ergebnis: `release:verify` **6/6 PASS**, SEO-Gate **9 Routen PASS**, 22 SEO-Tests grün.

## C00-D — Structured Data (Vorschlag, keine Umsetzung)

| Typ | Ort | Begründung |
|---|---|---|
| `Organization` | `/` | Name, URL, Logo — aus vorhandenen, belegten Angaben |
| `WebSite` + `SearchAction` | `/` | die Site hat eine echte Suchfunktion (`/search`) |
| `WebApplication` | `/` | Browser-Anwendung ohne Preisangabe |
| `FAQPage` | Produktseiten | nur wenn die FAQ-Inhalte bereits sichtbar sind |

**Nicht vorgeschlagen:** `AggregateRating`, `Review`, `Offer`/`price` — dafür fehlen belegte Daten. Einführung nur nach separater Owner-Entscheidung.

## Acceptance

| Kriterium | Ergebnis |
|---|---|
| Initiales HTML aller öffentlichen Routen | geprüft, 9/9 |
| Gerendertes DOM | geprüft, 1 H1, identischer Text |
| UTF-8 und OpenGraph | PASS |
| SEO-Gates positiv/negativ | 10 Tests, PASS |
| Regressionssuite | ausstehend im Abschlusslauf |
