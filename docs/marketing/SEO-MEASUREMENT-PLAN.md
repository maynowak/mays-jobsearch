# SEO Measurement Plan — Baseline 2026-12-09

**Status:** proposed, read-only documentation. No automated monitoring enabled.

## Baseline

- Baseline-Datum: **2026-12-09**
- Production: **2.12.1**
- Erste belastbare externe Suchdaten erst nach GSC-/Bing-Zugriff.
- Fehlende Werte bleiben `NO_DATA`/`ACCESS_BLOCKED`, niemals 0.
- **Keine Vorher/Nachher-Messung vorhanden:** Ohne GSC-/Bing-Werte ist D+28
  kein Vergleich mit einem belastbaren Ausgangswert. Das erste verfügbare
  vergleichbare Fenster wird zur neuen Baseline; Wirkung einer Änderung ist
  daraus allein nicht kausal ableitbar.

## Production re-test 2026-12-12

- Bing Webmaster Tools Owner-Screenshot: Live-Re-Test 2.12.3 **PASS**, live indexierbar
  **TRUE**, SEO-/GEO-Probleme **0**, Meta-Description-Warnung **RESOLVED**, OpenGraph
  **DETECTED**.
- Regulärer Crawl und Indexierung bleiben **NOT_VERIFIED**; Performance-/Keyword-Daten
  bleiben `ACCESS_BLOCKED`/`NO_DATA`.
- Der Re-Test ersetzt die Baseline vom 09.12.2026 nicht und ist keine Performance-Messung.

## Beobachtungspunkte

| Zeitpunkt | Schwerpunkt | Quellen | Akzeptanz |
|---|---|---|---|
| D+7 | Indexierung, Crawl-/Serverfehler, Sitemap, Canonical | GSC, BWT, Production-Validator | Neun-URL-Matrix aktualisiert |
| D+14 | Erste Suchanfragen und Impressionen | GSC, BWT | Vergleichbare Zeiträume, Status transparent |
| D+28 | Suchperformance und Baseline-Vergleich | GSC, BWT, GitHub Traffic | Impressionen, Klicks, CTR, Position; keine Kausalitätsbehauptung |
| D+60 | Wirkung zusätzlicher Marketingmaßnahmen | GSC, BWT, ggf. Owner-Daten | Nur bei tatsächlich verfügbaren Daten |
| D+90 | Bewertung der Content-Strategie | GSC, BWT, technische Signale | Entscheidungsvorlage für Orchestra C–E |

## Vergleichsregeln

- Gleiche Property, Suchmaschine, Filter und Zeitfenster verwenden.
- Kleine Datenmengen absolut und als Prozentwert nennen.
- Datenverzögerungen und Attribution-Lücken kennzeichnen.
- Keine Kausalität zwischen SEO-Änderung und Reichweite ohne ausreichende Evidenz.
- GitHub Clones/Views nicht als menschliche Nutzer oder Kunden interpretieren.
- IndexNow-Annahme und tatsächliche Indexierung getrennt führen.

## Nicht implementiert

- Keine neue Analytics-Integration.
- Keine Cookies, Pixel, Session-Reidentifikation oder PII.
- Keine automatische Überwachung/Scheduler.
- Keine erneute IndexNow-Übermittlung.
- Keine kostenpflichtigen SEO-/Keyword-Dienste.

Eine spätere Monitoring-Freigabe und eine separate Tracking-/Privacy-Entscheidung
bleiben erforderlich.
