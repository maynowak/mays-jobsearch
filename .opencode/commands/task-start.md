---
description: Start einem delegierten Task als nativer Background-Task-Commander
agent: task-commander
subagent: true
---

Du übernimmst den Task **$1** im Scope `$2`.

Vorgehen nach Skill `mays-task-lifecycle`:

1. **PLAN** — Scope, Non-Goals, Acceptance-Kriterien und die tatsächlich benötigten
   Spezialisten benennen. Nicht alle Rollen, nur die nötigen.
2. **Kontext** — Branch, Worktree, Basis-Commit und offene Punkte aus dem
   Execution Log übernehmen. Keine erneute Discovery ohne Bedarf.
3. **EXPLORE/ANALYSE** — `explorer` und bei Architekturfragen `architect`;
   unabhängige Analysen parallel, abhängige in Reihenfolge.
4. **IMPLEMENT** — `implementer`, ausschließlich im freigegebenen Scope.
5. **TEST** — `test-author` für fehlende Tests, `tester` für den Lauf.
6. **REVIEW** — `reviewer` (Modell ≠ `implementer` und ≠ dein eigenes); bei Risiko
   `second-reviewer`. Security-relevante Änderungen zusätzlich `security`.
7. **CORRECT** — bestätigte Findings beheben, dann erneut TEST und REVIEW.
   Höchstens zwei Runden, danach mit offenen Findings übergeben.
8. **ACCEPTANCE** — Kriterien einzeln belegen; nichts als PASS melden, was nicht lief.
9. **DOCUMENT** — Execution Log `docs/reports/<NO>-<TASK-ID>-EXECUTION_LOG.md`
   mit allen 16 Punkten; `docs/AI_AUDITLOG.md` und `docs/AI_AUDITINDEX.md` fortschreiben.
10. **HANDOVER** — Gesamtstand an den Primary Commander: Evidenz, Commit-Stand,
    offene Punkte, Acceptance-Status, Parent-/Child-Session-IDs.

Grenzen: kein Merge, kein Tag, kein Release, kein Deployment. `git push` nur nach
Freigabe. Keine Delegation an eine andere delegierende Rolle.
