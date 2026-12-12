# 27-01 · OC-NATIVE-CONFIG-02 · TASK COMMANDER INTEGRATION (Variante 2)

Task-ID: `OC-NATIVE-CONFIG-02` · Branch `feature/agent-jm-audit-governance-quality-gate-01`

### 1. current status

`PARTIAL` — Agent, Tiefe, Commands und Skill sind implementiert und geprüft.
Die **native Aktivierung** (Task Commander aus der regulären TUI) steht aus, weil
Agentendefinitionen beim Sessionstart gelesen werden. Commands laden live,
Agents nicht. Kein Push, kein Merge.

### 2. audit date/time

2026-12-11, 14:30–15:10 lokal (Europe/Berlin).

### 3. current Git branch and HEAD

`feature/agent-jm-audit-governance-quality-gate-01`, Basis `33670088`.
Arbeitsbaum vor der Änderung clean.

### 4. audit scope

Variante 2: `task-commander` im Jobsearch-Governance-Branch, `subagent_depth: 2`,
Commands und Skill, Audit-Vertrag. Kein Produktcode, keine globale Konfiguration.

### 5. completed audit sections

A (Agent + Tiefe) · B (Commands + Skill) · C (Audit-Vertrag) · D (native Infrastruktur)
· E (teilweise).

### 6. actual findings

**A — Agent**
`.opencode/agents/task-commander.md` neu. Delegation ausschließlich auf die **in diesem
Projekt tatsächlich vorhandenen** Rollen: `explorer`, `architect`, `implementer`,
`security`, `test-author`, `tester`, `reviewer`, `second-reviewer`, `task-observer`.
Nicht freigegeben: `commander` (primary) und `task-commander` (keine Selbstkette).
Modell `opencode-go/deepseek-v4.1-flash` (GO_PLUS_FIRST, GO_SUBSCRIPTION_INCLUDED).
`git push` steht auf `ask` — Anfrage möglich, Ausführung nur nach Freigabe.
Agentenzahl im Worktree: **10 → 11**.

**Tiefe**
`.opencode/opencode.jsonc`: `experimental.subagent_depth` 1 → **2**.
Der Kommentar im File behauptete noch „gilt 1" und wurde mitkorrigiert — ein
Kommentar, der dem Wert widerspricht, ist selbst ein Governance-Fehler.

**Primary Commander**
`sha256 7e8d581c3da9c5cf5d10d238999ef53e45e18224116e0c48ad253a4cecc10641` —
byte-identisch vor und nach der Änderung. Keine Permissions, kein Modell, kein Text.

**B — Commands und Skill**
Vorher existierten **keine** Commands und **keine** Skills (weder projektweit noch global).

| Datei | Zweck | Felder |
|---|---|---|
| `.opencode/commands/task-start.md` | Task als nativer Background-Task-Commander starten | `agent: task-commander`, `subagent: true` |
| `.opencode/commands/task-report.md` | 16-Punkte-Log, Audit-Log, Audit-Index nachziehen | — |
| `.opencode/commands/review-independent.md` | unabhängiges Review in Background-Session | `agent: reviewer`, `subagent: true` |
| `.opencode/commands/mission-plan.md` | Mission in Tasks zerlegen | — |
| `.opencode/skills/mays-task-lifecycle/SKILL.md` | 11 Verfahren: Mission Planning, Task Lifecycle, Git, Testing, Review, Security, Integration, Quality Gates, Release, Audit, Checkpoint | `description` für Discovery |

**Abbildung der 11 geforderten Verfahren**

| Verfahren | Ort |
|---|---|
| Mission Planning | `/mission-plan` + Skill §1 |
| Task Lifecycle | `/task-start` + Skill §2 |
| Git Lifecycle | Skill §3 |
| Testing | Skill §4 |
| Independent Review | `/review-independent` + Skill §5 |
| Security Review | Skill §6 |
| Integration | Skill §7 |
| Quality Gates | Skill §8 |
| Release | Skill §9 |
| Audit Documentation | `/task-report` + Skill §10 |
| Checkpoint & Resume | Skill §11 |

Die Prompt-Vorlage v3 bleibt der **fachliche Auftragsvertrag**; in Commands und Skill
wurden nur die operativen Teile überführt. Keine konkurrierende Governance-Definition:
Skill und Commands verweisen auf `AGENTS.md`, `docs/AI_AUDITLOG.md` und die Templates.

**C — Audit-Vertrag**
Agent, Commands und Skill nennen die Report-Pflicht explizit; der Task Commander
verantwortet Branch, Execution Log, Audit-Log, Index, Subagent-Reports, Tests, Reviews,
Commits und Handover. Der Primary Commander prüft und konsolidiert.

**D — Native Infrastruktur**
Genutzt: Agentendatei, `subagent_depth`, `subagent`-Permissions, `background`
(`subagent: true` in zwei Commands), Skills, Commands, TUI-Session.
Nicht genutzt/erhalten: Controller, Workflow, Mission (nicht gelöscht, keine parallele
Ausführung gestartet), Guard-Caps unverändert.

**Aktivierungsverhalten (dokumentationspflichtig)**
- **Commands** werden laut Doku **live nachgeladen** („Saving this file updates `/review`
  without restarting OpenCode").
- **Skills** werden pro Modellschritt aus `.opencode/skills` entdeckt.
- **Agenten und `experimental`** werden beim **Sessionstart** gelesen.
  → Für den Task Commander und `subagent_depth: 2` ist **eine neue Session** nötig.
  Einmalig, danach keine manuelle Startprozedur pro Task.

### 7. evidence / file references

`.opencode/agents/task-commander.md` · `.opencode/opencode.jsonc` ·
`.opencode/commands/{task-start,task-report,review-independent,mission-plan}.md` ·
`.opencode/skills/mays-task-lifecycle/SKILL.md` · `docs/templates/` ·
`docs/AI_AUDITLOG.md` · `docs/AI_AUDITINDEX.md` · Commander-Hash oben.

### 8. GREEN / YELLOW / ORANGE / RED / GRAY

**YELLOW** — Umsetzung vollständig und geprüft; Aktivierung und damit der native
Nachweis stehen aus.

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE`.

### 10. Git status

Nur die deklarierten Dateien geändert/angelegt. Kein Push, kein Merge.

### 11. files changed, if any

Neu: `task-commander.md`, 4 Commands, 1 Skill.
Geändert: `.opencode/opencode.jsonc` (Tiefe + korrigierter Kommentar),
`docs/AI_AUDITLOG.md`, `docs/AI_AUDITINDEX.md`, dieser Log.
Unverändert: `commander.md`, die 10 Bestandsagenten, `docs/templates/`, `AGENTS.md`.

### 12. explicit confirmation when no files were changed

Nicht zutreffend — es wurden Dateien geändert. **Kein Produktcode** (`src/`, `api/`).

### 13. open questions

1. Ist `subagent_depth: 2` im Projekt-Overlay wirksam gegenüber global 2? (beide 2,
   daher für die Aktivierung unkritisch; ein Test mit 1 im Overlay war blockierend)
2. Braucht der Reviewer für die Unabhängigkeit eine eigene Modellzeile? (hat sie:
   `claude-haiku-5-5` ≠ `implementer` `glm-5.3-flash` ≠ Task Commander `deepseek-v4.1-flash`)
3. Sollen die Commands auch im Agent-System-Repo bereitgestellt werden (derzeit nur
   Jobsearch-Branch)?

### 14. risks

- Bis zum Neustart existiert der Task Commander nur als Datei, nicht als Werkzeug.
- `git push ... ask` kann im unbeaufsichtigten Background-Child hängen bleiben; für
  Push bleibt der Owner der Auslöser.
- Zwei Ablagen für Rollen (Zentrum 20, Jobsearch 11) bleiben eine Drift-Quelle.
- Skills mit irreführender Beschreibung würden falsch geladen; die Beschreibung ist
  bewusst eng gefasst.

### 15. recommended next actions

1. Neue TUI-Session im Jobsearch-Worktree starten (einmalig).
2. Acceptance: `/task-start` ausführen und prüfen, ob eine Child-Session mit
   `agent=task-commander` entsteht; danach Delegation an `explorer` und
   `/api/session`-Prüfung der `parentID`-Kette.
3. Erst danach Caps dimensionieren.
4. Variante 1 (global) separat vorbereiten, nicht installieren.

### 16. current resume point

A, B, C, D abgeschlossen. Resume bei **Acceptance** nach einmaligem Sessionstart.
