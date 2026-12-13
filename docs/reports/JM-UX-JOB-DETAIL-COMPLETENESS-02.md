# JM-UX-JOB-DETAIL-COMPLETENESS-02 — Vollständige Stellendetails

**Status:** IMPLEMENTIERT — Tests grün, Build OK
**Branch:** `feature/jm-ux-job-detail-completeness-02` · **Basis:** `39b1335a` (main, 2.14.0) · **Impact:** PATCH (2.14.1 vorgeschlagen)

## Befunde der Datenkette

| Stelle | Befund |
|---|---|
| Provider → Mapping | `jobspipe`/`theirstack` kürzen auf 200 Zeichen — **nur Fehlerauszüge für Server-Logs**, keine Stellenbeschreibung |
| Job-Modell | `description` und `descriptionPlain` ungekürzt vorhanden |
| Ergebnisliste | `jobMeta.previewDescription` kürzt nur die Listen-Vorschau (gewollt) |
| Detaildialog | zeigte ausschließlich die Listen-Payload; **kein Nachladen für die Anzeige** |
| ATS-Pfad | `loadJobDescriptionForAts` lud bereits nach — aber nur für ATS, nicht für die Anzeige |

**Unterschied:** Quellenbedingte Unvollständigkeit (Quelle liefert wenig) und UI-Kürzung (Vorschau in der Liste) sind getrennt; der Dialog kürzt selbst nichts, lud aber auch nicht nach.

## Änderung

- **Ladeaktion im Dialog:** bei unvollständiger Beschreibung erscheint „Vollständige Stellenbeschreibung laden"; genutzt wird der bestehende `loadJobDescriptionForAts` (kein neuer Endpoint).
- **Ein effektiver Job** (`detailedJob ?? job`) für Anzeige, ATS und Anschreiben — nachgeladene Beschreibung wird konsistent verwendet.
- **Unvollständig bleibt gekennzeichnet:** Notiz bleibt, solange die Beschreibung unzureichend ist; nach erfolglosem Laden erscheint der Hinweis auf die Originalanzeige statt erfundener Inhalte.
- **Keine Metadaten erfunden**, kein Scraping, keine API-Erweiterung.

## Prüfthemen (vor der Umsetzung festgelegt)

1. Vollständige Quelldaten → ganzer Text sichtbar.
2. Unvollständige Quelldaten → Notiz + Ladeaktion.
3. Nachladen erfolgreich → Anfang, Mitte, Ende sichtbar, Notiz/Ladeaktion weg.
4. Nachladen ohne Mehrdaten → Hinweis + Original-Link, kein erfundener Text.
5. Fehlerfall → derselbe Hinweis, Teaser bleibt.
6. ATS und Anschreiben nutzen den nachgeladenen Stand.
7. Desktop/Tablet/Mobile (bestehendes responsives Dialog-Layout, unverändert).

## Verifikation

`JobDetailDialog.completeness.test.tsx` **3/3** · Dialog-/Results-Bestand grün · Build OK.

## Nicht geändert

Version 2.14.0, MOCEF-Release, SEO, Provider-Adapter.
