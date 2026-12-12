# 28-01 · OC-NATIVE-CONFIG-03 · INTEGRATION PREPARATION

Task-ID: `OC-NATIVE-CONFIG-03` · erstellt 2026-12-11
**Kein Push, kein Merge, kein Testlauf, keine Cap-Änderung.**

### 1. current status

`READY FOR INTEGRATION REVIEW` — Diffs, Abhängigkeiten, Reihenfolge, Plugin- und
Guard-Integrität, Provider-vs-Billing-Trennung und Commander-Freeze sind belegt.
Review und Regressionstests sind **vorbereitet, nicht ausgeführt**.

### 2. audit date/time

2026-12-11, 16:40–17:25 lokal (Europe/Berlin).

### 3. current Git branch and HEAD

| Repository | Branch | HEAD | main |
|---|---|---|---|
| Mays-Jobsearch | `feature/agent-jm-audit-governance-quality-gate-01` | `e4f46fbf` | `origin/main` = `d520435f` (**+10 Commits**) |
| mays-opencode-agents | `feature/oc-tui-consolidation-01` | `9f00388` | `main` = `3276e65` (**+17 Commits**) |
| Mays-Jobsearch (Tour) | `feature/jm-tour-01a-global-demo-banner` | `cccfea05` | **unverändert, clean** |

### 4. audit scope

Integrationsvorbereitung beider Branches: Diff, Abhängigkeiten, Reihenfolge,
Integrität, Kostenschutz, Review-/Testplan, PR-Texte, Release-Impact.

### 5. completed audit sections

Branch-Vergleich · Diff-Erfassung · Abhängigkeiten · Plugin-/Guard-Integrität ·
Provider-vs-Billing · Commander-Freeze · PR- und Testvorbereitung.

### 6. actual findings

**Diff-Umfang**

| Repo | Dateien | ±Zeilen | Charakter |
|---|---|---|---|
| Mays-Jobsearch | 32 | +2440 / −1 | `.opencode/` (Agenten, Commands, Skill, Plugin, Config), `AGENTS.md`, `docs/` |
| mays-opencode-agents | 32 | +3836 / −46 | `.opencode/`, `config/`, `scripts/`, `reports/`, Audit |

**Kein Produktcode** in beiden Branches: kein `src/`, kein `api/`, keine
`package.json`, keine Dependencies.

**Abhängigkeiten zwischen den Branches**

1. Der Jobsearch-Adapter pinnt `scripts/lib/guard.mjs` auf
   `sha256 35e4ba2ca5b69e20b1a3bc2a99c72d57fdf00d8e514d0a887c163be4db659d52`.
   Dieser Stand existiert **nur** im Agent-System-Branch (`inherited:false`-Zeile).
   → **Agent-System muss zuerst integriert werden.**
2. Der Policy-Schlüssel `codingGuard2026Project` muss in beiden Repos identisch heißen
   (ist er).
3. Die Jobsearch-Agenten referenzieren Modelle, die in der **zentralen** Allowlist
   stehen (Agent-System). Ändert sich dort eine Billing-Klasse, wirkt das auf Jobsearch.

**Integrationsreihenfolge**

1. Agent-System-Branch → Review → Merge nach `main` (17 Commits).
2. Guard-Hash nach dem Merge erneut prüfen (Pin gegen `scripts/lib/guard.mjs`).
3. Jobsearch-Branch → Review → Merge (10 Commits).
4. Checkout des Zielbranches im Haupt-Checkout, **ein** Sessionstart.
5. Erst danach Acceptance und Cap-Dimensionierung.

**Plugin-Konsistenz**
Beide Kopien byte-identisch: `c461bbf00bcd04e862ab549bf6b2ae652996c3e2e11d7bb4684ef88bd8544b99`.

**Guard-Integrität**
Pin `35e4ba2c…9d52` = Ist `35e4ba2c…9d52` → **MATCH**.
Schlüssel `codingGuard2026Project` = `mays-opencode-agents`.

**Punkt 5 — Provider-Freigabe ≠ inkludiertes Kontingent (getrennt geprüft)**

Die native Policy erlaubt **Provider**, nicht **Modelle**:

```jsonc
{ "action": "provider.use", "resource": "*", "effect": "deny" },
{ "action": "provider.use", "resource": "opencode", "effect": "allow" },
{ "action": "provider.use", "resource": "opencode-go", "effect": "allow" }
```

Das garantiert **nicht**, dass ein Modell dieses Providers im Abo enthalten ist — die
Billing-Klasse steht pro Modell in `config/allowlist.json`.

Tatsächlich referenzierte Modelle (alle Jobsearch-Agenten):

| Modell | Provider | Billing | verfügbar |
|---|---|---|---|
| `opencode-go/deepseek-v4.1-flash` | opencode-go | GO_SUBSCRIPTION_INCLUDED | ja |
| `opencode-go/glm-5.3-flash` | opencode-go | GO_SUBSCRIPTION_INCLUDED | ja |
| `opencode-go/gpt-6-luna` | opencode-go | GO_SUBSCRIPTION_INCLUDED | ja |
| `opencode-go/claude-haiku-5-5` | opencode-go | GO_SUBSCRIPTION_INCLUDED | ja |

Zusatzbefund: **kein** Modell auf `opencode-go` ist derzeit nicht-inkludiert; die
EXTRA_BILLING-Modelle (`gpt-5-nano`, `muse-ember-1.0`) sind zusätzlich `available: false`
und haben **keinen** Provider. Die Trennung ist also heute zufriedenstellend, aber
strukturell nur durch **zwei** Schichten gesichert:

| Schicht | Wirkung | Greift auch ohne Guard? |
|---|---|---|
| native `policies` | blockt fremde Provider (openrouter, paid) | **ja** |
| Adapter `evaluateModel` | prüft Modell-ID, Route, `available`, Billing-Klasse | nein (Policy nötig) |

**Residualrisiko, ausdrücklich:** Fällt die Guard-Quelle aus, bleibt nur die
Provider-Freigabe. Ein künftig auf `opencode-go` gelegtes, aber nicht inkludiertes
Modell würde dann **nicht** blockiert. Das ist kein aktueller Defekt, sondern eine
strukturelle Lücke, die beim Hinzufügen neuer Modelle beachtet werden muss.

**Commander-Freeze**
Mays-Jobsearch `commander.md`: `7e8d581c3da9c5cf5d10d238999ef53e45e18224116e0c48ad253a4cecc10641` — unverändert.
(Abweichung nur im **Agent-System-Repo**: dessen Commander-Modell wurde im Rahmen des
freigegebenen CONFIG-ALIGN angepasst.)

### 7. evidence / file references

Diffstat beider Branches · `sha256sum` beider Plugin-Kopien · `.opencode/mays-guard.json` ·
`config/allowlist.json` · `config/loop-guard.json` (Caps unverändert: 4/min · 20/h ·
120/Tag · maxConcurrent 2) · `commander.md`-Hash.

### 8. GREEN / YELLOW / ORANGE / RED / GRAY

**YELLOW** — integrierbar; offen sind Review, Regressionstests und die
Owner-Freigabe zum Merge.

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE` — kein Terraform in beiden Repositories.

### 10. Git status

Beide Branches clean, Tour-Branch clean und unverändert. Kein Push.

### 11. files changed, if any

Nur dieser Report und die Audit-Dateien.

### 12. explicit confirmation when no files were changed

Keine Code-, Config- oder Rollenänderung in diesem Schritt. Keine Caps, kein Commander.

### 13. open questions

1. Merge-Reihenfolge bestätigt? (Agent-System zuerst, wegen Guard-Pin.)
2. Soll der Haupt-Checkout nach Merge auf `main` oder auf den Governance-Branch?
3. Wird der Guard-Pin bei jeder künftigen `guard.mjs`-Änderung mitgezogen?

### 14. risks

- **Pin-Bruch:** ändert sich `guard.mjs` nach dem Merge, blockiert der Adapter jede
  Delegation (fail-closed). Das ist gewollt, aber überraschend, wenn es niemand weiß.
- **Provider-vs-Billing:** siehe Punkt 6 — bei fehlender Guard-Quelle schützt nur der
  Provider-Filter, nicht die Billing-Klasse.
- **Zwei Rollenablagen** (20 zentral / 11 Jobsearch) bleiben Drift-anfällig.
- Der Guard-State liegt im Agent-System-Repo; fremde Checkouts schreiben dorthin.

### 15. recommended next actions

Siehe Review- und Testplan unten. Nach Freigabe: Merge in der genannten Reihenfolge.

### 16. current resume point

`READY FOR INTEGRATION REVIEW`. Resume bei Review-Ergebnis.

---

## A. Review-Plan (vorbereitet, nicht ausgeführt)

| Punkt | Prüfauftrag |
|---|---|
| Umfang | nur die 32 + 32 Dateien; kein Produktcode |
| Commander | Hash `7e8d581c…0641` unverändert |
| Rollen | 11 Jobsearch-Agenten, Delegation nur auf vorhandene Rollen |
| Guard | Pin, Schlüsselname, fail-closed-Verhalten, kein Primär-Turn-Block |
| Policies | Provider-Deny für alles außer `opencode`/`opencode-go` |
| Audit | 16 Punkte, Index-Referenzen auflösbar |
| Secrets | keine `.env`, keine Credentials, keine RIS-/AWS-Identifier |
| Independence | Reviewer-Modell (`claude-haiku-5-5`) ≠ Implementer (`glm-5.3-flash`) ≠ Task Commander (`deepseek-v4.1-flash`) |

**Einschränkung:** Ein unabhängiges Review durch einen Subagenten kann in dieser
Session nicht mit Runtime-Modellnachweis belegt werden (`Model unverified`). Es ist
**vorbereitet**, nicht durchgeführt. Der `/review-independent`-Command steht dafür
bereit.

## B. Regressionstest-Plan (vorbereitet, nicht ausgeführt)

| Test | Erwartung | Status |
|---|---|---|
| `git diff --check` (beide Branches) | 0 Whitespace-Fehler | NOT_RUN |
| `npm test` | PASS (Vitest, ohne `api/**`) | NOT_RUN |
| `npm run build` | PASS (`tsc -b && vite build`) | NOT_RUN |
| `node --check api/**/*.mjs` | PASS | NOT_RUN |
| Plugin-Harness (Agent-System) | 30/30 | zuletzt belegt 30/30, erneut auszuführen |
| Adapter-Probe ohne `MAYS_GUARD_ROOT` | Delegation erlaubt | belegt 2026-12-11 |
| Guard-Pin-Prüfung | MATCH | belegt |

**Warum NOT_RUN:** dieser Auftrag ist Integrationsvorbereitung; Produktcode ist nicht
berührt. Die Tests gehören zum Merge-Gate, nicht zur Vorbereitung.

## C. PR-Texte

**PR 1 — mays-opencode-agents**

> **feat(orchestra): native task commander, audit correctness and a loop guard**
>
> Adds the native `task-commander` and `task-observer` roles, an event-driven native
> guard plugin with per-model billing checks, corrected parallel-execution evidence in
> reports, a reachable second-review gate, and the 16-point audit templates.
> `guardRootProject` resolves the central guard by sibling project name without any
> environment variable.
>
> - No product code. Config, agents, scripts and documentation only.
> - Guard caps unchanged (4/min · 20/h · 120/day · maxConcurrent 2).
> - 17 commits, 32 files, +3836/−46.
> - **Release impact: NONE.**

**PR 2 — Mays-Jobsearch**

> **feat(orchestra): native task commander and audit gate for the regular TUI**
>
> Adds the task-commander agent scoped to the roles that exist in this repository, four
> native commands (`/task-start`, `/task-report`, `/review-independent`, `/mission-plan`),
> a lifecycle skill, `subagent_depth: 2`, and a native provider policy that blocks every
> paid provider. The guard adapter pins the central implementation by sha256 and
> resolves it without environment variables.
>
> - Primary commander unchanged (`7e8d581c…0641`).
> - No product code, no dependency, no `src/` or `api/` change.
> - 10 commits, 32 files, +2440/−1.
> - **Release impact: NONE** (no version bump, no deployment change).

## D. Release-Impact

| Repo | Version | Impact | Deployment |
|---|---|---|---|
| Mays-Jobsearch | unverändert | **NONE** — nur Agenten/Config/Docs | keine Änderung; `main` deployt weiter automatisch |
| mays-opencode-agents | unversioniert (Governance-Repo) | **NONE** | kein Deployment |

Kein Tag, kein Release, keine `release:verify`-Änderung nötig.
