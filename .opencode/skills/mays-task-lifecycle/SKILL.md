---
name: MAYS Task Lifecycle
description: Verbindliches Verfahren für Missionen und Tasks in Mays-Jobsearch — Planung, Lifecycle, Git, Tests, Review, Security, Integration, Gates, Release, Audit, Checkpoint
---

# MAYS Task Lifecycle

Ein fachlicher Auftragsvertrag als Skill. Er ergänzt die Agentendefinitionen; er
ersetzt sie nicht. Verbindlich bleiben `AGENTS.md`, `docs/AI_AUDITLOG.md` und die
16-Punkte-Templates.

## 1. Mission Planning

- Ein Owner-Auftrag hat genau einen Primary Commander. Keine zweite Orchestra.
- Zerlege die Mission in Tasks, die jeweils einen eigenen Task Commander, eigenen
  Branch und eigenen Worktree haben können.
- Notiere pro Task: Scope, Non-Goals, Acceptance-Kriterien, Abhängigkeiten,
  benötigte Spezialisten, geschätzte Risikoklasse.
- Reihenfolge und Parallelisierbarkeit festlegen; unabhängige Tasks parallel,
  abhängige seriell.
- Vor Beginn: Baseline prüfen (Branch, HEAD, Arbeitsbaum sauber, Rollback benannt).

## 2. Task Lifecycle

```
PLAN → EXPLORE → ANALYSE → DECISION → IMPLEMENT → TEST → REVIEW
     → CORRECT → TEST → REVIEW → ACCEPTANCE → DOCUMENT → CHECKPOINT → HANDOVER
```

- CORRECT/TEST/REVIEW höchstens **zweimal**. Danach mit offenen Findings übergeben.
- Jede Phase endet mit einem belegten Ergebnis, nicht mit einer Behauptung.
- Specks: keine Phase überspringen, weil sie „offensichtlich" nicht nötig ist —
  entweder ausführen oder mit Grund als `SKIPPED` dokumentieren.

## 3. Git Lifecycle

- Feature-Arbeit auf eigenem Branch, nicht auf `main`.
- `git status`/`diff`/`log` vor jedem Commit; kein Commit über fremde Änderungen.
- Signierte Commits, kleine Einheiten, klare Nachrichten.
- Kein Force-Push, kein Rebase, kein History-Rewrite.
- `git push` nur nach ausdrücklicher Freigabe (im Task Commander auf `ask` gesetzt).
- Branch- und Worktree-Löschung nur mit Owner-Freigabe; Worktree erst nach
  nachgewiesener Sauberkeit und Merge.

## 4. Testing

- Gezielte Tests pro Änderung; eine finale Gesamtsuite, nicht „bis grün".
- `npm test` schließt `api/**` aus — API-Tests explizit starten.
- `npm run build` und `node --check api/**/*.mjs` sind eigene Gates.
- Nicht gelaufene Tests: `NOT_RUN` mit Grund, niemals PASS.
- Testzahlen nur nennen, wenn tatsächlich beobachtet.

## 5. Independent Review

- Reviewer-Modell muss sich von Implementer **und** Task Commander unterscheiden.
- Read-only: keine Änderungen, keine Shell.
- Prüft den echten Diff, die Tests und die Audit-Vollständigkeit.
- Negative Verdikte bleiben erhalten. Kein PASS ohne Beleg.

## 6. Security Review

- Pflicht bei Auth, Sessions, Consent, RIS-BFF-Grenze, Datenschutz, Secrets.
- Mays-RIS bleibt extern: nur dokumentierte HTTP-Verträge, keine Interna.
- Keine Credentials in Code, Logs oder Reports; `.env*` nie committen.
- Findings mit Schweregrad und `Datei:Zeile`.

## 7. Integration

- Der Primary Commander führt Task-Ergebnisse zusammen.
- Abhängigkeiten und Konfliktfreiheit vor dem Merge prüfen.
- Integrations- und Regressionstests auf dem Integrationsstand.
- Übergreifendes Security- und Quality-Review.
- Audit-Dokumentation der Tasks konsolidieren, nicht überschreiben.

## 8. Quality Gates

Pflicht vor Abnahme:
1. Scope eingehalten, keine fremden Änderungen.
2. Tests belegt oder `NOT_RUN` mit Grund.
3. Build/Type-Check belegt.
4. Unabhängiges Review mit Beleg.
5. Audit-Log und Index aktuell, Referenzen auflösbar.
6. Keine Secrets, keine neue Dependency ohne Freigabe.
7. Rollback benannt.

## 9. Release

- Nur über reviewed PR nach ausdrücklicher Owner-Freigabe.
- `main` deployt automatisch (Vercel); kein manuelles `vercel --prod` ohne Freigabe.
- Deployed Build SHA gegen den Commit prüfen.
- Release-Evidenz unter `docs/reports/` ablegen.

## 10. Audit Documentation

- Execution Log mit allen **16 Pflichtpunkten** pro Task.
- `docs/AI_AUDITLOG.md` fortschreiben; `docs/AI_AUDITINDEX.md` nur auf existierende
  Dateien zeigen lassen.
- Subagent-Reports übernimmt und konsolidiert der Task Commander.
- Dokumentation nach jedem Meilenstein, nicht am Ende.
- Chatverlauf ist keine Recovery-Quelle.

## 11. Checkpoint & Resume

- Checkpoint = Branch, HEAD, Arbeitsbaum-Status, offene Punkte, nächste Aktion.
- Bei Abbruch: letzten verifizierten Zustand sichern, nicht neu starten.
- Resume-Prompt aus dem Execution Log ableiten, nicht aus dem Chat.
- Vor dem Fortsetzen: Baseline erneut prüfen (HEAD unverändert? Restore nötig?).

## Aufruf

- Task starten: `/task-start <TASK-ID> "<Scope>"`
- Audit nachziehen: `/task-report <TASK-ID>`
- Review anfordern: `/review-independent "<Diff oder Pfad>"`
- Mission planen: `/mission-plan "<Ziel>"`
