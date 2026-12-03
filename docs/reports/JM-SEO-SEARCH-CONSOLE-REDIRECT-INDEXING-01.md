# JM-SEO-SEARCH-CONSOLE-REDIRECT-INDEXING-01 — Redirect & Indexing Audit

- **Status:** READY FOR OWNER REVIEW (keine fehlerhaften Redirects gefunden; eine Indexierungsauszeichnung ergänzt)
- **Basis:** `main` @ `2c05a2819c308a7194861366e5b5dc72b912ad6f` (Production)
- **Branch:** `feature/jm-seo-search-console-redirect-01`
- **Production:** `https://www.mays-job-matcher.app`
- **Kein Merge/Deployment; PR #96 und UX-PR #99 unverändert.**

## 1. Search-Console-Evidenz

Für die Property `mays-job-matcher.app` liegt die Meldung „Seite mit Weiterleitung“ mit fehlgeschlagener Validierung vor. **Konkrete betroffene URLs und der Property-Typ (Domain/Präfix, www/non-www) wurden nicht übermittelt; ein Search-Console-Zugang ist nicht verfügbar.** Die Bewertung basiert daher auf der öffentlichen URL-Matrix und den vorhandenen SEO-Reports (`18-03`, `18-04`, `18-02`). Die fehlende Search-Console-Evidenz ist eine ausdrückliche Grenze dieses Audits.

## 2. Redirect-Matrix (Production, 2026-12-03)

`curl -L --max-redirs 5` gegen `https://www.mays-job-matcher.app` bzw. die Hosts:

| Ausgangs-URL | Redirects | Finale URL | Status | Bewertung |
|---|---:|---|---:|---|
| `http://mays-job-matcher.app/` | 2 | `https://www.mays-job-matcher.app/` | 200 | **PLATTFORMKETTE** (Vercel HTTPS-Upgrade vor Domain-Redirect; kein Loop) |
| `http://www.mays-job-matcher.app/` | 1 | `https://www.mays-job-matcher.app/` | 200 | INTENDED |
| `https://mays-job-matcher.app/` | 1 | `https://www.mays-job-matcher.app/` | 200 | INTENDED |
| `https://www.mays-job-matcher.app/` | 0 | dito | 200 | INTENDED |
| `http://mays-job-matcher.app/datenschutz` | 2 | `https://www.mays-job-matcher.app/datenschutz` | 200 | PLATTFORMKETTE |
| `http://www.mays-job-matcher.app/datenschutz` | 1 | `https://www.mays-job-matcher.app/datenschutz` | 200 | INTENDED |
| `https://mays-job-matcher.app/datenschutz` | 1 | `https://www.mays-job-matcher.app/datenschutz` | 200 | INTENDED |
| `https://www.mays-job-matcher.app/datenschutz` | 0 | dito | 200 | INTENDED |

- **Keine Schleifen**, kein Redirect auf eine niedrigere Sicherheitsstufe, keine Weiterleitung einer öffentlichen Zielseite auf eine andere öffentliche Seite.
- Die einzige Zwei-Schritt-Kette entsteht, weil Vercel HTTP→HTTPS **vor** dem beabsichtigten Non-www→www-Domainredirect ausführt. Das ist eine dokumentierte Vercel-Plattformreihenfolge und nicht durch `vercel.json` in einen Ein-Schritt-Redirect auflösbar (siehe Vercel-Community-Feature-Request zur Domain-/HTTPS-Reihenfolge). **Keine Redirect-Konfiguration geändert.**
- Trailing Slash: `/datenschutz/` und `/impressum/` liefern 200 aus den statischen Verzeichnissen; die Canonicals zeigen auf die Non-Slash-URL. Kein Redirect, keine Schleife.

## 3. Sitemap / robots / öffentliche Ziele

`https://www.mays-job-matcher.app/sitemap.xml` enthält vier **HTTPS-www-Non-Slash-URLs**:

| URL | Direkt erreichbar | Canonical | Indexierung |
|---|---|---|---|
| `/` | 200, 0 Redirects | `https://www.mays-job-matcher.app/` | `index,follow,max-image-preview:large` |
| `/datenschutz` | 200, 0 Redirects | `https://www.mays-job-matcher.app/datenschutz` | `index,follow` |
| `/impressum` | 200, 0 Redirects | `https://www.mays-job-matcher.app/impressum` | `index,follow` |
| `/datenschutzprinzipien` | 200, 0 Redirects | `https://www.mays-job-matcher.app/datenschutzprinzipien` | `index,follow` |

`robots.txt`:

```text
User-agent: *
Allow: /
Disallow: /api/

Sitemap: https://www.mays-job-matcher.app/sitemap.xml
```

Interne Links verwenden ausschließlich die kanonischen Non-Slash-Pfade; es wurden keine `http://`- oder Non-www-Ziele in `src/`, `public/`, `index.html` oder `app.html` gefunden.

## 4. Geschützte Bereiche

| Route | Status | X-Robots-Tag | HTML-Robots | Sitemap |
|---|---:|---|---|---|
| `/search` | 200 | `noindex, nofollow` | `noindex,nofollow` | nicht enthalten |
| `/profil` | 200 | `noindex, nofollow` | `noindex,nofollow` | nicht enthalten |
| `/anmelden` | 200 | `noindex, nofollow` | `noindex,nofollow` | nicht enthalten |
| `/registrieren` | 200 | `noindex, nofollow` | `noindex,nofollow` | nicht enthalten |
| `/auth/callback` | 200 | `noindex, nofollow` | `noindex,nofollow` | nicht enthalten |
| `/cv-builder/workspace` | 200 | `noindex, nofollow` | `noindex,nofollow` | nicht enthalten |

Unbekannte Pfade (`/foobar`, `/xxx`, `/searchxyz`, `/.well-known`) liefern echte **404**, keine Soft-404s.

## 5. Befund und Korrektur

- **Keine tatsächlich fehlerhafte Weiterleitung** identifiziert. Die Search-Console-Meldung ist mit den beabsichtigten HTTP/HTTPS- und www/non-www-Redirects vereinbar; bei einer Non-www-Property ist „Seite mit Weiterleitung“ für die www-Ziele erwartbar.
- Ein tatsächlicher Indexierungsmangel wurde gefunden: `public/datenschutz/index.html` hatte **kein** `meta robots` und **keinen** Canonical, obwohl die Seite in der Sitemap steht und als öffentliche Rechtsseite indexierbar sein soll. Ergänzt: `index,follow` + Self-Canonical `https://www.mays-job-matcher.app/datenschutz` (konsistent mit Impressum/Datenschutzprinzipien).
- Keine Redirect-Regel, keine Domain-/DNS-/Cognito-/AWS-/RIS-Konfiguration geändert.

## 6. Tests

- `npx vitest run src/seoMetadata.test.ts src/seoHttpDelivery.test.ts src/lib/seoHead.test.ts` → **71/71 PASS**.
- Neue Regression: alle drei statischen Rechtsseiten müssen `index,follow` und Self-Canonical liefern; `/datenschutz` wird zusätzlich über den lokalen HTTP-Delivery-Test geprüft.
- `npm run build` → PASS; `release:verify` → **5/5 PASS**.
- Vollsuite: **2552 passed / 5 skipped**; ein einzelner bekannter Flake in `src/components/CvBuilderEditorPdf.test.tsx` (unter Volllast, isoliert **4/4 PASS**, bereits in früheren Reports dokumentiert).
- Kein Deployment; Preview-/Production-Verifikation der Korrektur erst nach separater Freigabe.

## 7. Search-Console-Empfehlung

1. Property als **Domain-Property** (`mays-job-matcher.app`) oder als **https://www.mays-job-matcher.app** führen; die Non-www-Präfix-Property kann die beabsichtigten www-Redirects nicht als indexierbare Ziele validieren.
2. Sitemap `https://www.mays-job-matcher.app/sitemap.xml` erneut einreichen.
3. Die Redirect-Meldung für Non-www-Ziele als beabsichtigt dokumentieren; keine Validierung erzwingen, die der kanonischen www-Wahl widerspricht.
4. `/datenschutz` nach Deployment per URL Inspection prüfen (Canonical/Indexierung).

## 8. Grenzen

- Kein Search-Console-Zugang, keine betroffenen URLs, keine Property-Konfiguration einsehbar.
- Keine Änderung von Vercel-Domain-/DNS-Einstellungen; HTTP→HTTPS→www bleibt als Plattformkette bestehen.
- Keine Production-/Preview-Verifikation der Datenschutz-Korrektur ohne Deployment-Freigabe.
