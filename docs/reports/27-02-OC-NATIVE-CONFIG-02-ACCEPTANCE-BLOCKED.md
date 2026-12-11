# 27-02 · OC-NATIVE-CONFIG-02 · ACCEPTANCE — BLOCKED (Struktur, nicht Technik)

Task-ID: `OC-NATIVE-CONFIG-02` · Branch `feature/agent-jm-audit-governance-quality-gate-01`
Erstellt 2026-12-11. **Kein Subagent gestartet, kein Modellaufruf.**

### 1. current status

`BLOCKED` — die Acceptance ist **nicht** durchführbar, und der Grund ist strukturell:
Variante 2 liegt im Governance-Worktree, der Owner arbeitet im Haupt-Checkout.
Dort existiert der Task Commander **nicht** — auch nach einem Neustart nicht.
Zusätzlich ist während der Prüfung ein **ernster Fehler** im Guard-Adapter gefunden
und behoben worden (Punkt 6, F4).

### 2. audit date/time

2026-12-11, 15:10–15:50 lokal.

### 3. current Git branch and HEAD

Session: `/home/dci-student/projects/Mays-Jobsearch` @ `cccfea05` (tour-Branch).
Worktree: `feature/agent-jm-audit-governance-quality-gate-01` @ `9415f42d`.
Agent-System: `feature/oc-tui-consolidation-01` @ `9c099ad`.

### 4. audit scope

Native Acceptance der Variante 2: Verfügbarkeit, Delegation, Background, Parent/Child,
Lifecycle, Audit-Prüfung, Git-Lifecycle, Commander-Freeze.

### 5. completed audit sections

Verfügbarkeitsprüfung (3 Orte), Guard-Adapter-Verhalten, Server-Umgebung,
Session-Inventur, Fehlerbehebung, Commander-Hash.

### 6. actual findings

**F1 — Variante 2 erreicht den Regulärbetrieb nicht**

| Ort | Agenten | `task-commander` | Plugin | Sessions |
|---|---|---|---|---|
| Owner-Regulärbetrieb `/home/dci-student/projects/Mays-Jobsearch` | 7 | **nein** | **nein** | 12 |
| Governance-Worktree | 11 | **ja** | ja | 6 |
| Agent-System | 20 | ja | ja | 12 |

Der Owner arbeitet im **Haupt-Checkout**. Dort gibt es weder den Task Commander noch
das Guard-Plugin noch ein Depth-Overlay (dort gilt global `2`).
**Variante 2 macht den Task Commander also nur im Worktree verfügbar.** Die
Acceptance-Anforderung „Task Commander aus der regulären Projekt-TUI verfügbar" ist
damit **nicht erfüllt** — unabhängig von einem Neustart.

**F2 — im Haupt-Checkout ist Delegation ungeschützt**
Ohne `.opencode/plugin/` gibt es dort keine Admission. Würde man den Task Commander
dort ergänzen, könnten beliebig viele Child-Sessions ohne Guard-Prüfung entstehen.

**F3 — im Worktree blockiert der Guard jede Delegation**
`chat.params`/Delegation benötigen die zentrale Guard-Implementierung über
`MAYS_GUARD_ROOT`. Der Server-Prozess (`opencode serve --service`, PID 3660132, läuft
seit 2 Tagen, `cwd=/home/dci-student`) hat die Variable **nicht gesetzt**, und das
Produkt-Repo enthält **kein** `scripts/lib/guard.mjs`.
Lokaler Nachweis: Delegation → `GUARD_CONFIG_INVALID: guard module not found`.
Eine Acceptance im Worktree wäre also **ohne Server-Neustart mit gesetzter Variable
nicht möglich**.

**F4 — behoben: der Adapter hätte den Worktree unbrauchbar gemacht**
Ursprünglich blockierte `chat.params` bei fehlender Policy **jeden Modell-Turn**
(`GUARD_CONFIG_INVALID: allowlist unavailable`). Das hätte jede Session im
Jobsearch-Worktree lahmgelegt — ohne Sicherheitsgewinn, weil ohne Guard ohnehin keine
Child-Session starten kann.
Behoben: fehlt die Policy vollständig, wird der Primär-Turn **nicht** blockiert;
Delegation bleibt fail-closed.
Nachweis: `chat.params: OK (Session bleibt nutzbar)` · `Delegation: BLOCKED → GUARD_CONFIG_INVALID`.
Harness danach **29/29**.

**F5 — der Ort ist serverseitig geladen**
6 Sessions existieren bereits im Worktree, die Konfiguration wird dort also aufgelöst.
Das Problem ist nicht die Auflösung, sondern die fehlende Guard-Quelle im Server-Env.

**F6 — Bestandsschutz**
`commander.md` im Worktree: `7e8d581c3da9c5cf5d10d238999ef53e45e18224116e0c48ad253a4cecc10641` — unverändert.

### 7. evidence / file references

`/proc/3660132/environ` (kein `MAYS_GUARD_ROOT`, 53 Variablen) ·
`/proc/3660132/cwd` → `/home/dci-student` · `GET /api/session` (Orte und Anzahl) ·
`mays-jobsearch/jm-audit-governance-quality-gate-01/.opencode/{agents,plugin}` ·
`Mays-Jobsearch/.opencode/agents` (7 Rollen) · lokaler Adapter-Probe ·
`scripts/guard-plugin-selftest.mjs` (29/29).

### 8. GREEN / YELLOW / ORANGE / RED / GRAY

**ORANGE** — Implementierung intakt, ein Folgefehler behoben; die Acceptance scheitert
an der Ortswahl, nicht an der Technik.

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE`.

### 10. Git status

Worktree: neue Änderung am Plugin (Adapter-Fix) noch uncommittet.
Haupt-Repo: nur Audit-Dokumentation.

### 11. files changed, if any

`.opencode/plugin/mays-guard.js` (Worktree + Agent-System, Fix F4),
`scripts/guard-plugin-selftest.mjs` (Test angepasst), Audit-Dateien, dieser Log.

### 12. explicit confirmation when no files were changed

Konfiguration der Rollen unverändert; `commander.md`, Templates, Depth und Caps
unverändert. Keine Modellaufrufe.

### 13. open questions

1. Soll der Task Commander im **Haupt-Checkout** verfügbar sein (dort arbeitet der Owner)
   oder im Worktree (dort liegt Variante 2)?

### 14. risks

- Solange der Guard-Root im Server fehlt, ist jede Delegation im Worktree blockiert —
  das wirkt wie ein Defekt, ist aber fail-closed.
- Ohne Plugin im Haupt-Checkout ist Delegation dort ungeschützt.
- Zwei Ablagen (Zentrum/Worktree/Haupt-Checkout) erzeugen drei Wahrheiten.

### 15. recommended next actions

Eine der drei Optionen wählen (Punkt 16), dann Acceptance.

### 16. current resume point

`BLOCKED` bei F1. Resume nach Ortsentscheidung.

---

## Entscheidungsvorlage

| Option | Was passiert | Aufwand | Folge |
|---|---|---|---|
| **A — Global (Variante 1)** | `~/.config/opencode/agents/task-commander.md` | 1 Datei | in **allen** Projekten verfügbar; rechnweit |
| **B — Worktree-Neustart** | TUI im Worktree mit `MAYS_GUARD_ROOT` starten | 1 Neustart | volle Hierarchie + Guard, aber nicht der Regulärbetrieb |
| **C — Haupt-Checkout ergänzen** | `task-commander.md` + `.opencode/plugin/` dort | 2 Dateien + Guard-Root | Regulärbetrieb, aber ohne Guard-Quelle blockiert die Delegation |

**Empfehlung:** **A + C kombinieren** — global bereitstellen (wirkt im Regulärbetrieb
ohne Produktänderung) und im Haupt-Checkout zusätzlich den Guard-Adapter mit
gesetzter `MAYS_GUARD_ROOT` aktivieren, sonst ist die Delegation dort ungeschützt.
Reihenfolge: A (Verfügbarkeit) → Guard-Quelle für den Haupt-Checkout → Neustart →
Acceptance.

**Was die Acceptance danach zeigen muss**
1. `/task-start` erzeugt ein Background-Child mit `agent=task-commander`.
2. Dieses startet `explorer` (Delegation erlaubt).
3. `opencode api GET /api/session` → `parentID`-Kette dreistufig.
4. `explorer` versucht Delegation → Depth-Limit.
5. Task Commander → `commander` → `cannot run as a subagent`.
6. Audit-Datei und Execution Log aus dem Task Commander vorhanden.
7. `commander.md` unverändert.
