# mays-jobsearch — AI Audit Index

Current workspace: `https://github.com/maynowak/mays-jobsearch.git` (branch `feature/agent-jm-audit-governance-quality-gate-01`)
Remote: `origin` — letzter Push-Stand: `git log -1 --format=%h origin/feature/agent-jm-audit-governance-quality-gate-01`
Reports: `docs/reports/` · Evidenz: `docs/reports/assets/<TASK-ID>/` · Vorlagen: `docs/templates/`
Last updated: 2026-12-11

Diese Datei ist der **Index**, nicht das Log. Die Pflicht, die 16 Punkte und die
Report-Pflicht stehen in `AI_AUDITLOG.md`.

## Konvention

```
docs/reports/<NO.>-<SUBWORKING>-<TASK-ID>-EXECUTION_LOG.md
```

- Zwei Stellen vor dem Task-ID: laufende Task-Nummer und Subworking-Nummer.
- Pro Task ein Report, nicht pro Sitzung.
- Jeder Report folgt `docs/templates/EXECUTION_LOG_TEMPLATE.md` (16 Pflichtpunkte,
  unverändert in Reihenfolge und Wortlaut) und nennt Work branch, Worktree und Base commit.
- Status: `DONE` · `PARTIAL` · `BLOCKED` · `PLAN` · `READ-ONLY` · `HISTORICAL`

## Reports dieser Arbeitsreihe

| Task ID | Report | Status |
| --- | --- | --- |
| JM-AUDIT-GOVERNANCE-QUALITY-GATE-01 | `docs/reports/24-01-JM-AUDIT-GOVERNANCE-QUALITY-GATE-01-EXECUTION_LOG.md` | DONE |
| OC-TUI-CONSOLIDATION-01 | `docs/reports/26-01-JM-AUDIT-GOVERNANCE-QUALITY-GATE-01-INTEGRATION-EXECUTION_LOG.md` | PARTIAL |
| OC-TUI-CONSOLIDATION-01 | `docs/reports/26-02-OC-TUI-CONSOLIDATION-01-TESTER-SHELL-INVENTORY.md` | READ-ONLY |
| OC-TUI-CONSOLIDATION-01 | `docs/reports/26-03-OC-TUI-CONSOLIDATION-01-NATIVE-ACCEPTANCE-BLOCKED.md` | BLOCKED |
| OC-NATIVE-CONFIG-02 | `docs/reports/27-01-OC-NATIVE-CONFIG-02-TASK-COMMANDER-INTEGRATION.md` | PARTIAL |
| OC-NATIVE-CONFIG-02 | `docs/reports/27-02-OC-NATIVE-CONFIG-02-ACCEPTANCE-BLOCKED.md` | BLOCKED |
| OC-NATIVE-CONFIG-03 | `docs/reports/27-03-OC-NATIVE-CONFIG-03-REGULAR-TUI-INTEGRATION.md` | PARTIAL |
| OC-NATIVE-CONFIG-03 | `docs/reports/28-01-OC-NATIVE-CONFIG-03-INTEGRATION-PREPARATION.md` | DONE |
| OC-NATIVE-CONFIG-03 | `docs/reports/28-02-OC-NATIVE-CONFIG-03-INTEGRATION-REVIEW.md` | PARTIAL |
| OC-NATIVE-CONFIG-03 | `docs/reports/28-03-OC-NATIVE-CONFIG-03-INDEPENDENCE-GATE.md` | PARTIAL |
| OC-NATIVE-CONFIG-03 | `docs/reports/28-04-OC-NATIVE-CONFIG-03-HA-ROOT-CAUSE.md` | DONE |
| OC-NATIVE-CONFIG-03 | `docs/reports/28-05-OC-NATIVE-CONFIG-03-V2-GUARD-COMPATIBILITY.md` | PARTIAL |
| JM-AUDITLOG-TEMPLATE-RESTORE-01 | `docs/reports/29-01-JM-AUDITLOG-TEMPLATE-RESTORE-01-EXECUTION_LOG.md` | DONE |

## Historische Reports

`docs/reports/` enthält **702** Dateien. 689 davon stammen aus der Entwicklung vor dieser
Arbeitsreihe und sind **nicht einzeln nachindiziert**; sie bleiben unverändert erhalten.
Eine vollständige Nachindizierung wäre ein eigener Task.

## Pflege

Ein neuer Report wird hier eingetragen, sobald er committet ist. Jede Referenz muss auf
eine existierende Datei zeigen; ein toter Link ist ein Fehler, keine Formalie.
