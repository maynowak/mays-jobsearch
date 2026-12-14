# JM-UX-JOB-DETAIL-POLISH-04 — QA-Matrix (vor Implementierung festgelegt)

Basis `9dfdaca2` (2.14.2) · Branch `feature/jm-ux-job-detail-polish-04` · Impact PATCH · Zielversion 2.14.3 **nicht** gesetzt.

## T — Prüfthemen

| ID | Thema | Erwartung | Nachweis |
|---|---|---|---|
| T01 | Quality-Contract | B01–B12 als Unit-Tests grün; vier Zustände unterscheidbar | `src/lib/jobDescriptionReview.test.ts` |
| T02 | Provider-Routing | Adzuna löst **keinen** neuen Request aus; BA leer lädt nach; 1 Request pro Öffnen | `JobDetailDialog.*.test.tsx` |
| T03 | Responsive Matrix | 1440/768/390 × DE/EN × Grid/Liste, Overflow 0 px | Browser-Harness + Screenshots |
| T04 | Dialog-Accessibility | Escape schließt, Fokus kehrt zurück, Hintergrund blockiert, Tastaturbedienbar, Kontrast | Harness + Review |
| T05 | Handoff | ATS, Übersetzung und Anschreiben erhalten den besten verfügbaren Text | Unit-Tests |
| T06 | Build/TypeScript | `tsc -b` exit 0, `npm run build` exit 0 | CI-lokal |
| T07 | Security/Privacy | Keine neuen Provider, keine Live-Calls, keine Secrets, keine API-Vertragsänderung | Review |
| T08 | Doku/Audit | Execution Log, QA-Plan, Review, Backlog, Auditlog, Indizes | `audit:check` |

## Provider-Fälle (gemockt, keine Live-Aufrufe)

| Fall | Erwartung |
|---|---|
| BA mit Beschreibung | kein Nachladen, Qualitätsstatus aus Heuristik |
| BA leer | genau ein automatisches Nachladen |
| BA nachgeladen | Text ersetzt Anzeige/ATS/Brief, erneut bewertet |
| BA Ladefehler | Fehlerstatus, kein erfundener Text, kein Retry-Loop |
| Adzuna gekürzt | kein Request, kompakter Indikator |
| Adzuna ohne Detailzugriff | Original-Link, kein Ladeangebot |
| Lange vollständige Beschreibung | keine Kürzungswarnung |
| Unbekannter Providerzustand | neutraler Status, keine Vollständigkeitsbehauptung |

## Quality-Regressionen (Bindend)

B01 Postanschrift · B02 Kontaktdaten · B03 vollständige Aufzählung · B04 Ellipse im Text · B05 Ellipse nach vollständiger Aussage · B06 Abbruch mitten im Satz · B07 Provider-Explizitheit hat Vorrang · B08 leere BA lädt nach · B09 Adzuna ohne Request · B10 nachgeladener Text neu bewertet · B11 kein Einzelmerkmal entscheidet · B12 Handoff erhält besten Text.

## Korrekturrahmen

Befunde werden gesammelt; maximal zwei Korrekturrunden. Keine Live-Provider-Aufrufe. Kein Push (kein Vercel-Preview-Freigabe für diese Mission).
