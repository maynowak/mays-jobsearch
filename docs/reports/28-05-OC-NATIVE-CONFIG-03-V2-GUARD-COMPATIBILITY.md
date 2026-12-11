# 28-05 · OC-NATIVE-CONFIG-03 · V2 GUARD COMPATIBILITY

Task-ID: `OC-NATIVE-CONFIG-03` · erstellt 2026-12-11
**Kein Push, kein Merge, keine Cap-Änderung, kein neues Paket.**

### 1. current status

`PARTIAL` — H-a ist **behoben**: das Plugin ist auf V2 portiert und im kanonischen
Checkout **nachweislich aktiv**. Zwei neue Befunde: ein zerstörerischer
Model-Transform (behoben) und **verlinkte Worktrees laden keine Projekt-Plugins**
(offen, strukturell).

### 2. audit date/time

2026-12-11, 19:30–20:20 lokal (Europe/Berlin).

### 3. current Git branch and HEAD

Agent-System `feature/oc-tui-consolidation-01` @ `280f53d` (Basis der Änderung).
Jobsearch `4f80c21e`. Tour-Branch `cccfea05`, clean.

### 4. audit scope

V2-Port, Runtime-Aktivierung, Hooks, Model-Transform, H-b/M-c/M-d/M-e.

### 5. completed audit sections

Quellenabgleich · V2-Port · Runtime-Nachweis · destruktiver Transform · Worktree-Discovery.

### 6. actual findings

**Quellenbefund bestätigt: kein SDK-Import nötig**
`packages/plugin/src/promise/plugin.ts` (v2.0.24): `define()` ist eine
Identitätsfunktion; der Context enthält `tool, session, permission, event, shell,
storage, worktree, model, …`. Unser Plugin ist pures JS — die Objektform genügt.

**H-a behoben — V2-Einstiegspunkt**
```js
export default {
  id: "mays.guard",
  async setup(ctx) { await ctx.tool.hook("execute.before", …); … return cleanup; },
};
```
`opencode plugin list` zeigt jetzt:

```
ID          VERSION  SOURCE
mays.guard  local    ~/projects/mays-opencode-agents/.opencode/plugin/mays-guard.js
```

vorher `-`. Der Server loggt `loading plugin … entrypoint=file://…` ohne Fehler.

**Runtime-Nachweis (nicht Harness)**
Ein erster Versuch registrierte zusätzlich `ctx.model.transform` und entfernte jedes
nicht freigegebene Modell. Wirkung messbar über `/api/model`:

| Ort | Modelle vorher | nach Transform |
|---|---|---|
| kanonischer Agent-Repo (Plugin aktiv) | 464 | **0** |
| Mays-Jobsearch (kein Plugin) | 463 | 463 |

Damit ist belegt: `setup()` läuft, die Registrierung greift wirklich. **Aber der
Transform war zerstörerisch** — er entfernte auch die erlaubten Modelle, weil die
`Model.Info`-Form zur Laufzeit nicht der Annahme entspricht. Er wurde entfernt; der
Ort hat wieder 464 Modelle.

**Konsequenz für Modell/Billing**
Die Durchsetzung bleibt bei dem, was belegbar ist: native `policies` (Provider-Ebene)
plus Admission-Prüfung in `execute.before`, die ohne ladbare Allowlist **jede**
Delegation abweist. Ein Modell-Transform wird erst wieder aktiviert, wenn die exakte
`providerID`/`id`-Form an einem Scratch-Ort bewiesen ist.

**H-c (neu, strukturell): verlinkte Worktrees laden keine Projekt-Plugins**

| Verzeichnis | `.opencode/plugin/mays-guard.js` | `opencode plugin list` |
|---|---|---|
| Agent-System (kanonisch) | ja | **mays.guard** |
| `worktrees/arch03-depth-01` (linked) | ja | **No plugins found** |
| Jobsearch-Worktree (linked) | ja | **No plugins found** |

Der Plugin-Loader arbeitet am kanonischen Checkout. **In einem verlinkten Worktree ist
der Guard nicht aktivierbar.** Das erklärt rückwirkend, warum der Jobsearch-Adapter nie
geladen wurde — unabhängig von V1/V2.

**H-b (offen)** — `implementer` hat `edit *` + `shell *`; der Task Commander darf
dorthin delegieren. TC-Grenzen (`push` ask, `.env`-Verbot, Deploy-Verbot) gelten für
die Kette nicht. Korrektur ist eine Rechteänderung → eigener Auftrag.

**M-c (offen)** — nur `guard.mjs` ist gepinnt; `allowlist.json`/`model-catalog.json`
nicht. Ein veränderter Nachbar-Checkout könnte Billing-Klassen erweitern.
**M-d (offen)** — `grep`/`glob` sind nicht vom `.env`-Leseverbot erfasst.
**M-e (offen)** — Shell-Präfix-Verkettung ist erst prüfbar, wenn der Guard läuft.

**Harness ersetzt**
Der alte V1-Harness (30 Checks) war nach dem Port obsolet. Neu: 9 strukturierte Checks
gegen den V2-Vertrag (Shape, registrierte Hooks, Rollen-Ablehnungen, fail-closed ohne
Guard/Allowlist, Cleanup). Ergebnis **9/9** — ausdrücklich als Harness gekennzeichnet,
nicht als Laufzeitabnahme.

### 7. evidence / file references

`packages/plugin/src/promise/plugin.ts` · `promise/tool.ts` (Hook-Shape mit `agent`) ·
`promise/model.ts` (`editor.list/remove`) · `opencode plugin list` (3 Orte) ·
`GET /api/model` (0 vs 464) · `~/.local/share/opencode/log/opencode.log`
(`loading plugin … entrypoint=file://…`) · `scripts/guard-plugin-selftest.mjs` (9/9).

### 8. GREEN / YELLOW / ORANGE / RED / GRAY

**YELLOW** — Guard läuft im kanonischen Checkout; im Worktree strukturell nicht, und
H-b bleibt offen.

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE`.

### 10. Git status

Plugin und Harness geändert, werden committet. Kein Push, kein Merge.

### 11. files changed, if any

Agent-System: `.opencode/plugin/mays-guard.js` (V2-Port), `scripts/guard-plugin-selftest.mjs`.
Jobsearch: `.opencode/plugin/mays-guard.js` (Kopie), Audit.

### 12. explicit confirmation when no files were changed

`commander.md`, `codingGuard2026Project`, Caps, Rollen, Tour-Branch: unverändert.

### 13. open questions

1. Wie soll der Guard im Jobsearch-Worktree wirken, wenn Worktrees keine Plugins laden?
   (Optionen: im kanonischen Checkout arbeiten, Guard in den Canonical legen, oder
   Worktree-Workflow aufgeben.)
2. `implementer`-Rechte einschränken (H-b)?
3. Pin auf Allowlist/Katalog erweitern (M-c)?

### 14. risks

- **Ein destruktiver Transform hätte den Ort unbrauchbar gemacht** — nur durch die
  Messung aufgefallen. Weitere Hooks ohne Messung zu aktivieren ist riskant.
- Worktree-Sessions sind **ohne** Guard; das muss überall dort stehen, wo „geschützt"
  behauptet wird.
- `event.agent`/`event.input`-Form ist für die Tool-Hooks belegt, für andere Hooks nicht.

### 15. recommended next actions

1. Owner-Entscheidung zu H-c (Worktree vs. kanonischer Checkout).
2. H-b: `implementer`-Rechte gezielt begrenzen.
3. Runtime-Nachweis einer echten Ablehnung: eine Delegation aus `task-observer` in einem
   kanonischen Checkout mit Plugin.

### 16. current resume point

H-a gelöst, H-c offen. Resume bei der Worktree-Entscheidung.
