# 28-03 · OC-NATIVE-CONFIG-03 · INDEPENDENCE GATE — ERGEBNIS

Task-ID: `OC-NATIVE-CONFIG-03` · erstellt 2026-12-11
**Kein Push, kein Merge, keine Konfigurationsänderung.**

### 1. current status

`BLOCKED` — **nicht** am Independence-Gate (das ist bestanden), sondern an einem
neuen, schwerwiegenden Befund aus dem Review: **das Guard-Plugin liegt im falschen
Verzeichnis und wird von OpenCode nicht geladen.**

### 2. audit date/time

2026-12-11, 18:10–18:55 lokal (Europe/Berlin).

### 3. current Git branch and HEAD

Agent-System `feature/oc-tui-consolidation-01` @ `620117e`.
Jobsearch `feature/agent-jm-audit-governance-quality-gate-01` @ `5bf15c93`.
Tour-Branch `cccfea05`, clean.

### 4. audit scope

Independence-Gate mit expliziter Modellzuordnung, Review der korrigierten Branches,
M4-Bereinigung.

### 5. completed audit sections

Modellverifikation · natives Review mit `model`-Parameter · Runtime-Modellnachweis ·
M4-Bereinigung · Plugin-Pfad-Prüfung.

### 6. actual findings

**Independence-Gate — BESTANDEN**

Der Reviewer wurde mit expliziter Modellzuordnung gestartet (`model: opencode-go/claude-haiku-5-5`).
Runtime-Metadaten aus `/api/session`:

```
Session : ses_d9be2247affeeUF9J4dr2UXjr1
agent   : reviewer
model   : claude-haiku-5-5
provider: opencode-go
parent  : ses_da0d07f8fffeKsq73ndgwbA23j   (= diese Commander-Session)
Commander: deepseek-v4.1-flash
```

Reviewer-Modell ≠ Commander-Modell → **unabhängig**, per Laufzeitdaten belegt, nicht
per Selbstauskunft. Billing `GO_SUBSCRIPTION_INCLUDED`, Route im Katalog und im
Live-Katalog bestätigt.

**H-a — BLOCKER: das Plugin wird nicht geladen**

Die offizielle Doku ist eindeutig:

> „OpenCode also loads direct `.ts` and `.js` files … from every discovered
> **`.opencode/plugins/`** directory." — `docs/plugins`, Abschnitt *Discover*

Unser Plugin liegt in **`.opencode/plugin/`** (Singular) — in beiden Repositories.
Es wird damit **nicht automatisch entdeckt**, und in keiner `opencode.jsonc` steht ein
`plugins`-Eintrag.

Beleg, dass der Guard nie aktiv war: `reports/guard/` enthält genau **eine** Entscheidung,
vom 2026-12-10 (CLI-Denial-Test). Aus keiner echten Session stammt eine
Guard-Entscheidung. Alle bisherigen „Nachweise“ waren lokale `import()`-Proben des
Moduls, keine Laufzeitaktivierung.

**Konsequenz:** ohne geladenes Plugin gibt es weder Admission noch Billing-Prüfung bei
Delegation. Der gesamte Guard ist derzeit **dekorativ**. H1, M3 und die
Concurrency-Kontrolle greifen nicht.

**H-b — Task-Commander-Schutz ist über `implementer` umgehbar**
`.opencode/agents/implementer.md` erlaubt `edit *` und `shell *`. Der Task Commander
darf an `implementer` delegieren. Damit sind dessen `git push`-`ask`, sein
`.env`-Leseverbot und das Verbot von Merge/Release/Deploy **für die delegierte Kette
unwirksam**. Die Rolle ist vorbestehend; die neue Delegation macht sie erreichbar.

**M-a — Audit-Aussage war falsch**
Die Prosa-Liste in `mays-opencode-agents/.opencode/agents/task-commander.md` nennt
weiterhin **13** Kinder, die Permissions erlauben **16** (`analysis-01..03` fehlen im
Text). Mein früherer Log-Eintrag „Rollenliste vervollständigt“ war unzutreffend —
hier korrigiert. Die Datei selbst wurde **nicht** geändert (Konfigurationsänderung
nicht freigegeben).

**M-b–M-f — dokumentiert, nicht behoben**
`commander.md` ohne `permissions`-Block (eingefroren), Allowlist/Katalog nicht
gepinnt, `grep`/`glob` nicht vom `.env`-Verbot erfasst, Shell-Präfix-Verkettung
(`git status && git push`) möglicherweise umgehbar (UNVERIFIED), `tester`-Shell offen.

**M4 — bereinigt**
Absolute Pfade aus allen von mir erstellten Dokumenten entfernt (`/home/dci-student` →
`~`): 4 Dateien im Jobsearch-Branch, 5 im Agent-System-Repo.
Verbleibend: `.opencode/agents/commander.md` (2) und `config/permissions.json` (2) im
Agent-System-Repo — **vorbestehend** (0 neue Zeilen im Diff), nicht von mir eingeführt,
und beide Konfigurationsdateien sind in diesem Auftrag nicht freigegeben.

### 7. evidence / file references

`/api/session` (Reviewer `claude-haiku-5-5`, parent = Commander-Session) ·
`https://opencode.ai/docs/plugins/` (*Discover*: `.opencode/plugins/`) ·
`ls .opencode/plugin` in beiden Repos · `reports/guard/decisions-2026-12-10.ndjson`
(1 Zeile) · `implementer.md:6-11` · `task-commander.md` (Prosa vs. Permissions).

### 8. GREEN / YELLOW / ORANGE / RED / GRAY

**RED** — nicht wegen des Codes, sondern weil eine Sicherheitskomponente nicht
geladen wird und wir das bisher nicht gemerkt haben.

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE`.

### 10. Git status

Änderungen aus M4 und dieser Report werden committet. Kein Push, kein Merge.

### 11. files changed, if any

9 Dokumentationsdateien (M4), Audit-Log/Index, dieser Report. **Keine** Agenten-,
Plugin- oder Config-Datei geändert.

### 12. explicit confirmation when no files were changed

Plugin-Pfad, `codingGuard2026Project`, Caps, Commander, `implementer`-Rechte: unverändert.

### 13. open questions

1. Wird der Plugin-Ordner auf `.opencode/plugins/` umbenannt? (3 Stellen: Jobsearch-Worktree, Agent-System, Test-Worktree.)
2. Sollen die `implementer`-Rechte eingeschränkt werden (H-b)?
3. Wird der gepinnte Guard durch Katalog-/Allowlist-Hash ergänzt (M-c)?

### 14. risks

- **Solange H-a offen ist, ist jede Aussage „Guard schützt“ falsch.** Das ist der
  wichtigste Punkt dieses Reports.
- H-b hebelt die Task-Commander-Leitplanken über die Implementer-Rolle aus.
- Zwei Ablagen und ein nicht geladenes Plugin erzeugen falsche Sicherheit.

### 15. recommended next actions

1. `git mv .opencode/plugin .opencode/plugins` in beiden Repos (+ Test-Worktree).
2. Neue Session: eine Delegation muss mit `GUARD_*` scheitern → erst dann ist der Guard
   belegt.
3. `implementer`-Rechte auf das Nötige begrenzen (eigener Auftrag).
4. Danach Merge-Reihenfolge wie in 28-02.

### 16. current resume point

`BLOCKED` an H-a. Resume nach der Verzeichniskorrektur und einem Runtime-Nachweis.

---

## Was das für den PR bedeutet

Der PR wäre **funktional** korrekt, aber die **Sicherheitszusage** wäre falsch. Deshalb
kein „READY FOR PR INTEGRATION“ in diesem Zustand — unabhängig davon, dass das
Independence-Gate bestanden ist.

Die Korrektur ist klein (eine Umbenennung an drei Stellen), aber sie braucht danach
einen echten Laufzeitnachweis in einer neuen Session. Beides ist in diesem Auftrag
nicht freigegeben.
