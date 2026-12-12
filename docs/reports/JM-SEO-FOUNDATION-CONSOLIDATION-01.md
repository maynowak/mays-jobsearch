# JM-SEO-FOUNDATION-CONSOLIDATION-01 — Befund, initiales Rendering und dauerhafte Gates

**Status:** FINAL ACCEPTANCE PASS — DRAFT PR READY FOR OWNER APPROVAL  
**Basis:** `4f5a26cd9d2356a21d7b6070df9f5fd8a46b93da` (main, 2.12.5)  
**Branch:** `feature/jm-seo-foundation-consolidation-01`  
**Implementation commits:** `20c21084bfae3479d50b6720803b670c54f8063b` (merge/gates), `efa4a71ae605372bbef48a64d9a8c58aeecb8ff1` (19-route test isolation)  
**Version:** 2.12.5 unverändert  
**Release-Impact:** PATCH-Kandidat (keine Versionsänderung)  
**Zielversion (nur Kandidat):** 2.12.6  
**Grenzen:** kein Merge, kein Release, kein Deployment, kein IndexNow.

## C00-A — Konsolidierung

| Befund | Klassifikation | Evidenz |
|---|---|---|
| OpenGraph-Encoding | **NO_PRODUCT_DEFECT** | Rohbytes valides UTF-8, `charset=utf-8` auf allen Hosts; `&amp;` ist die korrekte Entität; Latin-1-Sicht reproduziert Bings `Ã¼` zeichengenau |
| Fehlende H1 auf `/` | **EXISTING_RENDERING_GAP** | initiales Production-HTML 3 190 B ohne `<h1>`, H1 nur nach JS; in der Git-Historie nie vorhanden |
| JSON-LD | **EXISTING_CAPABILITY_GAP** | 0 Blöcke auf allen 19 Routen; `git log -S"application/ld+json"` leer |
| Merge-Historie | **unauffällig** | `7f333a8d..86e91a04` berührt keine SEO-/Sitemap-/Metadata-Datei; F00 → Re-Test → HEAD unverändert |
| F00-Baseline | **unverändert** | keine Überschneidung mit diesem Branch; keine Encoding-Transformation |

Die abweichende Bing-Anzeige (`KI-gestÃ¼tzte`, `May&#39;s`) bleibt eine **Crawler-Anzeige-/Dekodierabweichung**, kein Produktdefekt.

## C00-B — Crawler-Rendering

Die Startseite liefert im initialen HTML sichtbaren Hauptinhalt inklusive H1:

| Prüfung | Initial | Nach Mount |
|---|---|---|
| H1-Anzahl | 1 | 1 |
| H1-Text (DE) | `Finde Jobs, die wirklich zu dir passen.` | **identisch** |
| H1-Text (EN, `en-US`) | statisch Deutsch | `Find jobs that really fit you.` |
| Prerender-Knoten | vorhanden | vom Mount entfernt |
| Page-Errors | — | keine |

Das Leerzeichen vor `<br>` wurde sowohl im statischen H1 als auch in `LandingPage2.tsx` konsistent gemacht. Für die deutsche Ausgangssprache sind initiales HTML und React-DOM exakt textgleich. Bei `en-US` bleibt das statische HTML deutsch und React wechselt nach dem Mount bewusst auf Englisch (ein H1, kein Cloaking); ein englischer Prerender ist eine separate Owner-Entscheidung.

## C00-C — Dauerhafte Gates

| Ebene | Umsetzung |
|---|---|
| **Build-Artefakte** | `scripts/seo/validate-build-artifacts.mjs` liest die **tatsächlich gebaute `dist/sitemap.xml`** und validiert jede dort beworbene Route: genau eine H1, Titel, eine Description, Self-Canonical, dekodierte OG-Werte, UTF-8, Robots; Stale-Build-Erkennung über die Bundle-Version. Keine hartkodierte 9-Routen-Liste mehr. |
| **19-URL-Kompatibilität** | Auf diesem Branch werden 9 Sitemap-Routen geprüft; sobald PR #142 seine 19-URL-Sitemap mitbringt, prüft derselbe Gate automatisch alle 19. Ein Fixture-Test mit 19 Routen belegt die Kompatibilität, ohne PR-#142-Dateien vorzeitig zu übernehmen. |
| **PR** | `release-classification.yml` führt jetzt `npm ci` und `npm run build` vor `npm run release:verify` aus; der sechste Release-Schritt `seo build artifacts` hat damit echte Build-Artefakte. |
| **Main** | Neue Workflow-Datei `.github/workflows/seo-gates.yml` läuft bei Push auf `main`, baut die App und führt `npm run seo:build` aus. |
| **Release** | `release:verify` enthält den sechsten Schritt `seo build artifacts`; ohne `dist` schlägt er fail-closed fehl. Release-Prozess: `npm ci && npm run build && npm run release:verify`. |
| **Production** | `validate-production.mjs` prüft Charset, Mojibake, genau eine H1, OG-Werte und Doppelkodierung sowie H1/Canonical/Robots je öffentlicher Route. Die Routen sind injizierbar (`routes=`) und folgen standardmäßig `PUBLIC_INDEXABLE_ROUTES`; PR #142 erweitert diesen Vertrag automatisch auf 19. `--also <url>` prüft das zweite Production-Projekt. |

### 19-URL-Vertrag

- Aktueller Branch: **9** Sitemap-Routen (Produkt-, Rechts- und Startseite).
- PR #142: **19** Sitemap-Routen (zusätzlich 6 Berufsfelder und 4 Regionen).
- Der Build-Gate ist sitemap-dynamisch; ein 19-Routen-Fixture-Test und ein injectable Production-Routen-Test sichern die Kompatibilität.
- Es werden **keine** PR-#142-Seiten, Sitemap-Einträge oder IndexNow-Änderungen in diesen Branch übernommen.

## C00-D — Structured Data

Vorschlag dokumentiert: `Organization`, `WebSite` + `SearchAction`, `WebApplication`, optional `FAQPage` auf Produktseiten. Keine `AggregateRating`, `Review`, `Offer`/`price` — dafür fehlen belegte Daten. **Keine Implementierung; separate Owner-Entscheidung.**

## Acceptance

| Kriterium | Ergebnis |
|---|---|
| Initiales HTML `/` | H1 vorhanden, sichtbarer Hauptinhalt, exakt textgleich nach Mount |
| SEO-Build-Gate | **9/9** aktuelle Sitemap-Routen PASS; 19-Routen-Kompatibilitätstest PASS |
| SEO-Tests | **85/85 PASS** (plus EN-Landing-Sprachtest) |
| `release:verify` mit Build | **6/6 PASS** |
| Vollsuite serial | **2937 PASS / 5 skipped** (nach EN-Test) |
| Clean-Checkout ohne `dist` | Gate fail-closed; PR-Workflow baut jetzt vor der Verifikation |
| Audit | **PASS**, 0 neue Findings |
| CodeQL | High-Finding `js/double-escaping` durch Single-Pass-Entity-Decoder behoben und mit verschachteltem Negativtest abgesichert |
| Production-Validator | Landing: Charset/Mojibake/H1/OG; je Route: H1/Canonical/Robots; 19-Routen-Vertrag injizierbar. Live noch nicht erfolgreich, weil Foundation + PR #142 nicht deployt sind |
| Version/Lockfile | 2.12.5 / 2.12.5, unverändert |
| F00-Baseline | unverändert |
| 19-Routen-Integration (temporär mit PR #142) | **19/19 Sitemap-Routen PASS**, **19/19 H1 exakt**, `release:verify` 6/6, ohne PR-#142-Dateien in diesem Branch |

## Evidenz

[acceptance.txt](assets/JM-SEO-FOUNDATION-CONSOLIDATION-01/acceptance.txt).

## Open

1. **Independent Review: PASS für den Draft-PR** (Claude Haiku 5.5); Residual: EN-Prerender, Stale-Build-Heuristik, Production-Live-Lauf.
2. Production-Validierung gegen die echte Seite ist erst nach einem separat freigegebenen Deployment möglich; aktuelles Production liefert initial noch keine H1.
3. JSON-LD bleibt bewusst unimplementiert und benötigt eine Owner-Entscheidung; ebenso ein englischer Prerender (aktuell DE-Prerender + EN nach Mount).
4. PR #142 ist separat zu mergen; dieser Branch nimmt dessen 19 Seiten nicht vorweg.

## Independent Review

**PASS für den Draft-PR.** Zwei Must-fix-Findings wurden behoben: der getrackte `node_modules`-Symlink und die EN-H1-Dokumentation/Testabdeckung. Verbleibende Residuals sind dokumentiert: EN-Prerender als Owner-Entscheidung, die bewusst schwache Stale-Build-Heuristik und die noch ausstehende Production-Live-Validierung.

## Governance

- Keine Encoding-Transformation, keine F00-Änderung, keine Versionsänderung.
- Kein Main-Merge, kein Tag, kein Deployment, kein IndexNow.
- AI_AUDITLOG, AI_AUDITINDEX und REPORT_INDEX werden nach dem finalen Lauf regeneriert.
