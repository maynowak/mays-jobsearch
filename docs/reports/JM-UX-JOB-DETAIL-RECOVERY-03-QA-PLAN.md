# JM-UX-JOB-DETAIL-RECOVERY-03 — QA-Plan (vor Umsetzung festgelegt)

Mission: kompakte Stellenübersicht + automatisches Nachladen vollständiger Stellendetails.
Basis: `0ba4abf9` · Branch: `feature/jm-ux-job-detail-recovery-03` · Impact: PATCH (2.14.2 vorgeschlagen, **nicht** gesetzt).

## Prüfthemen (verbindlich, alle vor dem Merge zu belegen)

| ID | Prüfthema | Erwartung | Nachweis |
|---|---|---|---|
| QA-01 | Kompakte Grid-Ansicht | Karte zeigt Kurzvorschau; Volltext erst nach Klick; Kartenhöhe bleibt kompakt | Test + Sichtprüfung |
| QA-02 | Kompakte Listenansicht | gleiches Verhalten wie QA-01, ohne Layoutsprung | Test + Sichtprüfung |
| QA-03 | Vollständige Beschreibung | Vorschau vorhanden, aufklappbar, kein „unvollständig"-Hinweis | Test |
| QA-04 | Gekürzte Beschreibung | genau **ein** Hinweis (unvollständige Quelle), kein doppelter Warntext | Test |
| QA-05 | Leere Beschreibung | Detaildialog löst automatisch den bestehenden Detailzugriff aus; Ladezustand sichtbar | Test |
| QA-06 | Apify-Nachladen | genau **ein** Request beim Öffnen (Single-Flight, keine Doppelauslösung) | Test |
| QA-07 | Cache-Treffer | gecachte Detailantwort wird verwendet, kein zweiter Call | Test (Mock) |
| QA-08 | Fehler vs. Quotenlimit vs. nicht verfügbar | drei unterscheidbare Meldungen, keine erfundene Beschreibung | Test |
| QA-09 | ATS-Übergabe | nachgeladener Text ist der übergebene Text (Herkunft „reloaded") | Test |
| QA-10 | Anschreiben | nutzt denselben nachgeladenen Text wie Anzeige/ATS | Test/Review |
| QA-11 | Übersetzung | nachgeladener Text ist die Übersetzungsquelle; Reset bei neuem Text | Test |
| QA-12 | Adzuna-AWS-Regressionsfall | kein Ladeangebot, transparenter Original-Link, ein Hinweis | Test |
| QA-13 | Arbeitsagentur-Bäcker-Regressionsfall | Nachladen greift, kein Abbruch an der leeren Beschreibung | Test |
| QA-14 | Desktop / Tablet / Mobile | 1440 / 768 / 390 px: Vorschau + Aufklappen + Dialog ohne Overflow | Sichtprüfung |
| QA-15 | DE / EN | alle neuen Zustände in beiden Sprachen, keine fehlenden Keys | Test |
| QA-16 | Überblick-Zustand | Suche, Filter, Pagination und Scrollposition überleben Öffnen/Schließen | Test |

## Kosten- und Sicherheitsauflagen (bindend)

- Nachladen ausschließlich bedarfsgesteuert beim Öffnen, nie für Suchergebnisse in Summe.
- Keine neue Fetch-Architektur: `api/job-details.mjs` → `detailEnrich.mjs` → `fetchJobDetails` bleibt der einzige Weg.
- Cache, Single-Flight und Tagesquota bleiben unverändert wirksam.
- Keine neuen Provider, keine kostenpflichtigen Erweiterungen, keine Deployments.

## Korrekturrahmen

Maximal zwei Korrekturrunden pro Befund. Befunde werden gesammelt, nicht einzeln nachgeschoben.
