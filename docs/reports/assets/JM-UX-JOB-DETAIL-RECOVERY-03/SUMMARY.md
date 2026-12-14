# JM-UX-JOB-DETAIL-RECOVERY-03 — Acceptance-Nachweis (P01/P02)

Gemessen mit `tests/e2e/jm-ux-job-description-01-acceptance.mjs` (Playwright, vollständig gemockte API) auf dem Branch `feature/jm-ux-job-detail-recovery-03`.
Ergebnis: **exit 0, 0 Befunde**, DE und EN vollständig.

## Kartenvertrag (neu)

| Prüfung | Ergebnis |
|---|---|
| `<details>` beim Laden | **geschlossen** (Body 0 Zeichen, `checkVisibility()=false`) |
| Summary | ein reiner Textknoten, keine Markup-Kinder |
| Lange Beschreibung | Vorschau **187 Zeichen**, endet auf `…`, Startmarker vorhanden, Endmarker **nicht** |
| Aufklappen | Volltext 2 126–2 200+ Zeichen, Start/Mitte/Ende vorhanden |
| Gekürzte Quelle | Vorschau = Quelltext (141 Zeichen), Hinweis **genau 1** |
| Leere Quelle | Hinweis **genau 1**, kein zweiter Warntext |
| Ausreichend | Hinweis **0** |
| Ungeladene BA-Karte | Hinweis **0** (kein falscher Alarm) |

## Horizontaler Overflow (Toleranz +2 px)

| Ansicht | 1440 | 768 | 390 |
|---|---:|---:|---:|
| Grid (DE/EN) | 0 | 0 | 0 |
| Liste (DE/EN) | 0 | 0 | 0 |

Geprüft jeweils geschlossen und mit jeder von fünf Karten einzeln aufgeklappt.

## Detaildialog

| Fall | Ergebnis |
|---|---|
| Ausreichende Beschreibung | 0 Requests, kein Ladeangebot, kein Hinweis |
| Arbeitsagentur, leer | **genau 1** automatischer Request, nachgeladener Text (> 200 Zeichen) angezeigt |
| Adzuna, gekürzt | **0** Requests, kein Ladeangebot, **genau 1** Hinweis, Original-Link |
| Öffnen | ausschließlich über `button[aria-haspopup="dialog"]`, 0 Dialoge vor Klick |

## Einschränkung

Gemockte API, keine Live-Aufrufe (Mission: keine Live-Kosten). Reale Provider-Payloads außerhalb der Fixtures: **nicht verifiziert**.
