# 27-03 · OC-NATIVE-CONFIG-03 · REGULAR TUI INTEGRATION (Variante C)

Task-ID: `OC-NATIVE-CONFIG-03` · Branch `feature/agent-jm-audit-governance-quality-gate-01`

### 1. current status

`PARTIAL` — Integration ist **vorbereitet und verifiziert**, aber noch nicht im
Regulärbetrieb aktiv, weil der Haupt-Checkout auf dem Tour-Branch steht.
Die Guard-Auflösung funktioniert jetzt **ohne Environment-Variable** in beiden
Layouts (Verzeichnis-`.git` und Worktree-Datei), nachgewiesen.

### 2. audit date/time

2026-12-11, 15:50–16:40 lokal (Europe/Berlin).

### 3. current Git branch and HEAD

Governance-Branch `feature/agent-jm-audit-governance-quality-gate-01`, 8 Commits vor
`origin/main`. Haupt-Checkout: `feature/jm-tour-01a-global-demo-banner` @ `cccfea05`,
clean, **unangetastet**. Agent-System `feature/oc-tui-consolidation-01`.

### 4. audit scope

Variante C: Guard-Auflösung ohne Env, nativer Provider-Schutz, Integrationspaket,
Git-Lifecycle-Vorbereitung. Kein Push, kein Merge, kein Service-Neustart.

### 5. completed audit sections

Commit-Zuordnung · Guard-Auflösung · Provider-Policies · Tests beider Layouts ·
Audit.

### 6. actual findings

**Commit-Zuordnung (Aufgabe 1)**

| Commit | Repository | Inhalt |
|---|---|---|
| `9415f42d` | **Mays-Jobsearch** | Task Commander, Commands, Skill (Variante 2) |
| `1fae4857` | **Mays-Jobsearch** | Adapter blockiert den Primär-Turn nicht mehr |
| `4b570f2` | **mays-opencode-agents** | derselbe Fix zentral + Harness |

Der Governance-Branch liegt **8 Commits vor `origin/main`**. Kein Merge, kein Push.

**Guard-Auflösung ohne Environment-Variable (Aufgabe 3)**
Neue Auflösungsreihenfolge im Adapter:
1. Plugin-Option `guardRoot`
2. `MAYS_GUARD_ROOT` (optionaler Override, **nicht mehr erforderlich**)
3. **`guardRootProject`** — Geschwisterprojekt **per Namen**, abgeleitet aus dem
   kanonischen Checkout des eigenen Repositories
4. Arbeitsverzeichnis (Fallback, führt ohne Guard zur fail-closed-Ablehnung)

Die kanonische Wurzel wird aus dem eigenen `.git` gelesen:
- `.git` ist ein **Verzeichnis** → das Arbeitsverzeichnis ist der kanonische Checkout
  (Regulärbetrieb),
- `.git` ist eine **Datei** → `gitdir: …/.git/worktrees/<name>` → kanonisch ist der
  Teil vor `/.git/` (Worktree).

**Keine unkontrollierte Suche:** es wird genau ein deklarierter Pfad gelesen. Der
Projektname wird gegen `^[A-Za-z0-9._-]+$` geprüft; `..` und Pfadtrenner sind
ausgeschlossen. Zusätzlich muss die gefundene Datei den **gepinnten SHA-256** haben.

Nachgewiesen in beiden Layouts, ohne `MAYS_GUARD_ROOT`:

```
Fixture  (.git als VERZEICHNIS): Delegation ERLAUBT -> Guard-Quelle gefunden
Worktree (.git als DATEI)      : Delegation ERLAUBT -> Guard-Quelle ohne Env gefunden
```

**Modell-, Provider- und Billing-Schutz ohne Guard-Quelle (Aufgabe 4)**
Nativ im Projekt-Overlay, unabhängig vom Plugin:

```jsonc
"policies": [
  { "action": "provider.use", "resource": "*", "effect": "deny" },
  { "action": "provider.use", "resource": "opencode", "effect": "allow" },
  { "action": "provider.use", "resource": "opencode-go", "effect": "allow" }
]
```

Damit sind openrouter und jeder Pay-per-Use-Provider **nativ** gesperrt, auch wenn das
Guard-Plugin gar nicht lädt. Der Adapter prüft zusätzlich Modell-ID, Route, Verfügbarkeit
und Billing-Klasse, sobald die Policy auflösbar ist.

**Bestandsschutz (Aufgabe 6)**
`commander.md`: `7e8d581c3da9c5cf5d10d238999ef53e45e18224116e0c48ad253a4cecc10641` —
byte-identisch. Tour-Branch-HEAD `cccfea05` unverändert, Arbeitsbaum clean.

**Aktivierung**
Der Haupt-Checkout steht auf dem Tour-Branch und enthält diese Dateien nicht. Sie liegen
auf dem Governance-Branch. Aktivierung = **Branchwechsel oder Merge nach Freigabe**,
danach **ein** Sessionstart. Kein Service-Neustart nötig, kein Env-Export, keine
zusätzliche Konsole.

### 7. evidence / file references

`.opencode/plugin/mays-guard.js` (beide Repos, byte-identisch `c3b0b1d3…`) ·
`.opencode/mays-guard.json` (`guardRootProject`, Pin `35e4ba2c…`) ·
`.opencode/opencode.jsonc` (`subagent_depth: 2` + `policies`) ·
`scripts/guard-plugin-selftest.mjs` (30/30) · Commit-Zuordnung oben.

### 8. GREEN / YELLOW / ORANGE / RED / GRAY

**YELLOW** — technisch verifiziert; die Aktivierung hängt an der Branch-Entscheidung
des Owners.

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE`.

### 10. Git status

Governance-Branch: Änderungen werden committet (signiert). Haupt-Checkout und
Tour-Branch unverändert. Kein Push.

### 11. files changed, if any

Jobsearch: `.opencode/mays-guard.json`, `.opencode/opencode.jsonc`,
`.opencode/plugin/mays-guard.js` (Kopie), Audit-Dokumentation.
Agent-System: `.opencode/plugin/mays-guard.js`, `scripts/guard-plugin-selftest.mjs`.

### 12. explicit confirmation when no files were changed

Rollen, Commander, Templates und Guard-Caps unverändert. Tour-Branch unverändert.

### 13. open questions

1. Branchwechsel im Haupt-Checkout oder Merge nach `main`? Beides ist ein Owner-Schritt.
2. Soll die Acceptance vor oder nach dem Merge laufen?

### 14. risks

- Ein Branchwechsel im Haupt-Checkout verändert den Arbeitsstand des Owners — nur mit
  seiner Freigabe und nur bei sauberem Baum.
- Der gepinnte Guard-Hash muss bei jeder `guard.mjs`-Änderung mitgezogen werden, sonst
  blockiert der Adapter die Delegation (fail-closed, gewollt).
- Der Guard-State liegt im Agent-System-Repo; ein fremder Checkout schreibt dort hinein.

### 15. recommended next actions

1. Owner: entscheiden, ob der Haupt-Checkout auf den Governance-Branch wechselt oder ein
   Merge nach `main` erfolgt.
2. Danach **eine** neue Session → Acceptance (6 Nachweise).
3. Erst dann Caps dimensionieren.

### 16. current resume point

Integration vorbereitet, `BLOCKED` nur durch die Branch-Entscheidung.
Resume bei Aktivierung.

---

## Nachtrag 2026-12-11 · Namenskorrektur (Owner)

Der Schlüssel hieß zunächst `guardRootProject`. Der Name war **meine Erfindung** und
entsprach nicht der Owner-Konvention. Er heißt jetzt **`codingGuard2026Project`**.

Geändert: Plugin (beide Repos, byte-identisch), `.opencode/mays-guard.json`
(Policy-Version 1.1.1), Harness-Fixture. Verhalten unverändert: Geschwisterprojekt per
Namen, keine Suche, `^[A-Za-z0-9._-]+$`, Integritäts-Pin `35e4ba2c…`.

Verifikation nach der Umbenennung: Delegation im Worktree **ohne** `MAYS_GUARD_ROOT`
erlaubt, Slots danach 0, Harness **30/30**, `commander.md` unverändert `7e8d581c…0641`.
