# JM-SEO-MULTI-ENGINE-INDEXING-01

**Status:** `MULTI-ENGINE SEO — READY FOR CONTROLLED INDEXING`
**Baseline:** Production 2.10.0 (`60af2a47`)
**Branch:** `feature/jm-seo-multi-engine-indexing-01`
**Datum:** 2026-12-07

Keine RIS-/AWS-/Terraform-/Cognito-Änderung, keine Live-Übermittlung, kein
Main-Merge, kein Production-Deployment.

---

## 1. DID

- Bestehende SEO-Implementierung, Berichte und Live-Konfiguration geprüft.
- Search-Console-Redirect-Befund eingeordnet.
- Bing-Webmaster-Verifikation vorbereitet.
- IndexNow-Schlüssel, Dry-Run-Skript, Tests und gegateten Deployment-Workflow
  vorbereitet.
- Robots-/Sitemap-/Canonical-/Noindex-/Redirect-Prüfung durchgeführt.
- Crawlability für Suchmaschinen und KI-Suchdienste bewertet.
- Öffentliche SEO-Produktseiten als separate Roadmap-Aufgaben dokumentiert.

## 2. DONE

- `public/robots.txt` auf `Disallow: /api/` begrenzt; private Routen bleiben
  crawlbar und werden über `X-Robots-Tag: noindex` + Authentifizierung
  geschützt (Google-Empfehlung: noindex muss sichtbar sein).
- Bing-Verifikation: `VITE_BING_SITE_VERIFICATION` wird nur in `index.html`
  injiziert; kein Token committet, `app.html` bleibt unverändert.
- IndexNow: öffentlicher Schlüssel `public/1763ff5bceb2ddf0969580a2624113c5.txt`,
  Dry-Run-Skript `scripts/seo/indexnow.mjs`, Tests und
  `.github/workflows/indexnow-submit.yml`.
- Automatischer Workflow ist **gegatet**: erfolgreicher Production-Deployment-
  Status, Umgebung `Production – mays-job-matcher`, exakter kanonischer Host,
  Build-SHA-Abgleich und Repository-Variable `INDEXNOW_ENABLED=true`.
- Nur öffentliche, kanonische URLs werden akzeptiert; Preview- und alternative
  Vercel-Hosts werden vor jedem Netzwerkaufruf abgelehnt.
- Betriebsdokumentation: `docs/seo/MULTI-ENGINE-INDEXING.md`.

## 3. SEO — Live-Befund (read-only, Production 2.10.0)

| Prüfung | Befund |
|---|---|
| `/` | 200; `index,follow,max-image-preview:large`; Canonical `https://www.mays-job-matcher.app/` |
| `/datenschutz`, `/impressum`, `/datenschutzprinzipien` | 200; `index,follow`; Self-Canonical |
| `/profil`, `/search`, `/cv-builder/workspace`, `/anmelden`, `/registrieren`, `/auth/callback` | 200; `X-Robots-Tag: noindex, nofollow` |
| Unbekannte Pfade | echte 404 |
| `robots.txt` | `Allow: /`, nur `Disallow: /api/`, Sitemap-Referenz; private Routen nicht per robots.txt blockiert |
| `sitemap.xml` | 4 öffentliche URLs; keine privaten Routen |
| HTTP → HTTPS | 308, beabsichtigt |
| Non-www → www | 308, beabsichtigt |
| Alternative Hosts | 200; HTML-Canonical zeigt auf `www.mays-job-matcher.app` |
| Trailing Slash | `/datenschutz/` wird aktuell mit 200 bedient; Canonical bleibt ohne Slash |

**Search-Console-Befund:** Die gemeldete „Seite mit Weiterleitung“ betrifft die
beabsichtigten HTTP→HTTPS- und Non-www→www-Redirects. Es wurden keine
unbeabsichtigten Redirects gefunden. Die frühere Rechtsseiten-`noindex`-
Blockade ist im aktuellen Stand bereits behoben; Rechtsseiten sind indexierbar
und in der Sitemap enthalten.

## 4. INDEXNOW — Vorbereitung

- **Key-Datei:** `public/1763ff5bceb2ddf0969580a2624113c5.txt`
  (öffentlich, Inhalt = Dateiname).
- **Erlaubte URLs:** `/`, `/datenschutz`, `/impressum`,
  `/datenschutzprinzipien` auf `www.mays-job-matcher.app`.
- **Ablehnung:** andere Hosts (`*.vercel.app`, Preview), private Routen,
  Query/Hash, Trailing Slash, unbekannte Pfade.
- **Änderungszuordnung:** `index.html`, Landing-/Shell-Dateien → `/`;
  `public/datenschutz/**` → `/datenschutz`; analog Impressum/Prinzipien;
  technische Dateien und private `src`-Komponenten → keine Übermittlung.
- **Dry-Run ist Default.** `--submit` ist explizit erforderlich.
- **Exakte Production-Validierung:** Hostname exakt `www.mays-job-matcher.app`
  (kein Prefix/Subdomain-Match), HTTPS, Port 443/leer, Pfad `/`, keine Query/
  Fragment/Zugangsdaten; zusätzlich Build-SHA im ausgelieferten Bundle,
  Canonical-Tag, Key-Datei und Sitemap.
- **Tatsächliche Vercel-Events:** Umgebung `Production – mays-job-matcher`;
  `environment_url` ist die Deployment-URL, nicht die Canonical-URL. Der
  Workflow nutzt die Umgebung als Gate und validiert die Canonical-Site separat.
- **Vorheriger Production-Stand:** GitHub-Deployments-API ermittelt den letzten
  erfolgreichen matcher-Production-SHA; `git diff` liefert die geänderten
  Dateien seit diesem Stand. Beim ersten Lauf werden die vier öffentlichen
  Sitemap-URLs vorbereitet.
- **Doppelte Übermittlung:** Per-SHA-Cache (`indexnow-submitted-<sha>`) und
  Concurrency-Gruppe verhindern wiederholte Submissions desselben Stands.
- **Key-Datei:** Erreichbarkeit (HTTP 200) und Inhalt werden vor jeder
  Live-Übermittlung geprüft.
- **Keine Live-Übermittlung in diesem Auftrag.**

### Submission vs. Indexing

| Begriff | Bedeutung |
|---|---|
| HTTP 200 | `accepted` — IndexNow hat die URL angenommen. |
| HTTP 202 | `accepted for processing` — IndexNow hat die URL zur Verarbeitung angenommen. |
| Indexing status | Suchmaschine entscheidet über Aufnahme; separat in Bing Webmaster / Search Console prüfen. |

Die beiden Zustände werden im Skript und in diesem Bericht getrennt ausgewiesen.

## 5. Bing Webmaster

- Verifikation über `<meta name="msvalidate.01">` in `index.html`.
- Token ausschließlich über `VITE_BING_SITE_VERIFICATION` in der
  Production-Build-Umgebung; kein Platzhalter, kein Token im Repository.
- Alternative: Import der Site aus der Google Search Console.
- Kein kostenpflichtiger Dienst.

## 6. KI-Suchdienste / Crawlability

- `User-agent: *` erlaubt öffentliche Seiten; nur `/api/` ist disallowed.
  Private Routen bleiben crawlbar und tragen `X-Robots-Tag: noindex` (Google:
  noindex muss für Crawler sichtbar sein).
- Keine AI-spezifische Blockade; öffentliche Inhalte dürfen von Such- und
  KI-Suchdiensten gecrawlt werden.
- Keine privaten Profil-, CV- oder Bewerbungsdaten werden übermittelt oder
  indexiert.

## 7. Roadmap — separate Aufgaben (nicht implementiert)

- Rollen-/Stadt-Job-Landingpages (`/jobs/<role>`),
- CV-Vorlagen und Bewerbungsratgeber,
- ATS-Check-/Bewerbungs-FAQ,
- Gehalts-/Rollenvergleichsseiten.

Jede Seite benötigt eigene Inhalte, Legal-/Privacy-Review, Canonical,
Sitemap-Eintrag und einen separaten Indexing-Gate. Keine Thin- oder
Auto-Generated-Content-Seiten aus privaten Daten.

## 8. Tests / GIT

- Fokussiert: 39 PASS (Bing-Injection, IndexNow-Policy/Workflow,
  Production-Validator, Previous-Deployment, SEO-HTTP-Delivery).
- Volle Vitest-Serie: **PASS** (finaler Quality-Gate-Lauf); Build PASS;
  `release:verify` 5/5.
- Build: PASS (mit und ohne Bing-Token; Token nur in `index.html`).
- Dry-Run: 2 öffentliche URLs aus `index.html` + `public/datenschutz/**`;
  technische/private Änderungen erzeugen keine URL.
- Ablehnungstests: `mays-job-matcher.vercel.app` und `/profil` → Exit 1,
  kein Netzwerkaufruf.
- Kein Main-Merge, kein Deployment, keine Live-Übermittlung.

## 9. Release-Vorbereitung

- Release-Klassifikation: **MINOR** (neue Multi-Engine-Indexing-Fähigkeit).
- Nächste Version: **2.11.0** (Basis 2.10.0); keine Kollision mit dem parallelen
  MOCEF-Hotfix (offener PR #113, `2.9.1`/2.10.1-Kandidat, DIRTY — nicht berührt).
- Draft-PR **#116** mit Klassifikation, Report-Referenz und Changelog-Eintrag;
  kein Merge/Deployment.
- `INDEXNOW_ENABLED` bleibt deaktiviert; keine Live-Übermittlung.

## 10. NEXT

1. Owner-Freigabe für das kontrollierte Deployment der SEO-Vorbereitung.
2. Bing-Webmaster-Token in der Production-Umgebung setzen und Verifikation
   durchführen.
3. `INDEXNOW_ENABLED=true` erst nach kontrollierter Prüfung setzen; danach
   automatische Production-Übermittlung beobachten.
4. Indexierungsstatus separat in Bing Webmaster / Search Console dokumentieren.
5. SEO-Produktseiten als eigene Roadmap-Tasks starten.
