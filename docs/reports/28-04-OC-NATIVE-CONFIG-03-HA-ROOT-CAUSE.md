# 28-04 · OC-NATIVE-CONFIG-03 · H-a ROOT CAUSE CONFIRMED

Task-ID: `OC-NATIVE-CONFIG-03` · erstellt 2026-12-11
**Kein Push, kein Merge, keine Konfigurationsänderung, kein neues Paket.**

### 1. current status

`ROOT CAUSE CONFIRMED` — H-a ist **kein** Verzeichnisproblem (meine frühere Aussage war
falsch), sondern eine **V1/V2-Plugin-Inkompatibilität**. Die Behebung ist durch die
installierte Plugin-SDK blockiert.

### 2. audit date/time

2026-12-11, 18:55–19:30 lokal (Europe/Berlin).

### 3. current Git branch and HEAD

Agent-System `feature/oc-tui-consolidation-01` @ `280f53d`.
Jobsearch `feature/agent-jm-audit-governance-quality-gate-01` @ `4f80c21e`.
Tour-Branch `cccfea05`, clean.

### 4. audit scope

Ursachenbestätigung H-a: Discovery, Exportformat, V1/V2-Hooks, SDK-Version, Logs.

### 5. completed audit sections

Quellenabgleich Discovery · `opencode plugin list` · SDK-Typen · Logauswertung.

### 6. actual findings

**Discovery ist in Ordnung — meine H-a-Behauptung war falsch**
`packages/core/src/plugin/source-directory.ts` in v2.0.24:

```ts
export const names = ["plugin", "plugins"] as const
```

Beide Verzeichnisnamen werden gelesen. Bestätigt durch `opencode plugin list`:

```
ID  VERSION  SOURCE
-   local    ~/projects/mays-opencode-agents/.opencode/plugin/mays-guard.js
```

Das Plugin **wird entdeckt**. Meine Aussage „falsches Verzeichnis, wird nicht geladen"
war unzutreffend und ist hiermit korrigiert.

**Die echte Ursache: V1-Format wird in V2 nicht ausgeführt**
Die offizielle Migration schreibt wörtlich:

> „V1 plugin implementations do not run in V2. Moving a file or renaming its config
> entry is not enough."

Unser Plugin exportiert eine V1-Funktion:

```js
export default async function maysGuard(input, options) {
  return { "chat.params": …, "tool.execute.before": …, event: …, dispose: … }
}
```

V2 verlangt:

```js
export default Plugin.define({ id: "…", async setup(ctx) { await ctx.tool.hook("execute.before", …) } })
```

Folgen, die exakt zum beobachteten Verhalten passen:

| Beobachtung | Erklärung |
|---|---|
| `plugin list` zeigt die Datei, aber `ID: -` | V2 registriert keine ID aus einem V1-Export |
| keine Guard-Entscheidung aus echten Sessions | Hooks werden nie registriert |
| alle bisherigen „Nachweise" waren `import()`-Proben | Modul lädt, wird aber nicht als V2-Plugin ausgeführt |

**Die Behebung ist durch die installierte SDK blockiert**

| Prüfpunkt | Befund |
|---|---|
| `@opencode/plugin` (Paket aus der Doku) | **nicht installiert** |
| `@opencode-ai/plugin` | installiert, **Version 1.18.3** vs. OpenCode **2.0.24** |
| V2-Kontext in 1.18.3 | nur `options, agent, aisdk, catalog, command, integration, plugin, reference, skill` |
| benötigt für den Guard | `tool.hook`, `session.hook`, `event.subscribe`, `permission` |

Der V2-Kontext der installierten SDK enthält **kein `tool`-, `session`-, `event`- oder
`permission`-Domain**. Ein Port des Adapters auf V2 ist damit **mit den vorhandenen
Mitteln nicht möglich**.

**Logauswertung**
`~/.local/share/opencode/log/opencode.log` zeigt `plugin reconciliation … plugins=12`
und keine Fehlermeldung zu `mays-guard`. Das passt: die Datei wird als Quelle geführt,
der V1-Export wird aber nicht als V2-Plugin instanziiert.

**Was nicht betroffen ist**
`config/loop-guard.json` und `scripts/lib/guard.mjs` sind unverändert und korrekt —
die Logik ist wiederverwendbar. Es fehlt ausschließlich der V2-Adapter.

### 7. evidence / file references

`packages/core/src/plugin/source-directory.ts` (v2.0.24, `names = ["plugin","plugins"]`) ·
`https://opencode.ai/docs/build/plugins/migrate-v1` (Zitat oben) ·
`opencode plugin list` · `~/.local/share/opencode/log/opencode.log` ·
`~/.config/opencode/node_modules/@opencode-ai/plugin/package.json` (1.18.3) ·
`dist/v2/promise/context.d.ts` (Domainliste).

### 8. GREEN / YELLOW / ORANGE / RED / GRAY

**RED** — die Sicherheitskomponente ist nachweislich inaktiv, und die Behebung braucht
eine Entscheidung, die ich nicht selbst treffen darf.

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE`.

### 10. Git status

Nur Dokumentation in diesem Schritt.

### 11. files changed, if any

Dieser Report, Audit-Log, Audit-Index.

### 12. explicit confirmation when no files were changed

Plugin, Policy, Caps, Commander, Rollen und Tour-Branch unverändert.

### 13. open questions

1. Wird `@opencode/plugin` (passend zu 2.0.24) als Abhängigkeit zugelassen?
2. Oder bleibt der Guard vorerst wirkungslos und wird als solcher dokumentiert?

### 14. risks

- Ein V1-Adapter, der still nicht läuft, ist schlimmer als kein Guard: er erzeugt
  Sicherheitsvertrauen ohne Wirkung.
- Ein SDK-Update kann weitere Plugins/Hooks betreffen.

### 15. recommended next actions

1. Owner-Entscheidung zur SDK-Abhängigkeit.
2. Danach: Adapter auf `Plugin.define` + `ctx.tool.hook("execute.before")` portieren,
   Guard-Logik unverändert übernehmen.
3. Runtime-Nachweis: `plugin list` mit echter ID + eine protokollierte Ablehnung aus
   einer Session.

### 16. current resume point

`BLOCKED` an der SDK-Verfügbarkeit. Resume nach Entscheidung aus Punkt 13.

---

## H-b / M-c / M-d / M-e — Vorprüfung (native Permissions)

| Punkt | Befund | Nächster Schritt |
|---|---|---|
| H-b | `implementer` hat `edit *` + `shell *`; TC darf dorthin delegieren → Umgehung der TC-Grenzen | `permissions`-Korrektur am `implementer` vorbereiten (eigener Auftrag) |
| M-c | nur `guard.mjs` gepinnt; `allowlist.json`/`model-catalog.json` nicht | Hash-Pin ergänzen oder als Risiko dokumentieren |
| M-d | `grep`/`glob` nicht vom `.env`-Leseverbot erfasst | `read`-Verbot um `grep`/`glob`-Regeln ergänzen |
| M-e | Shell-Präfix-Verkettung evtl. umgehbar | erst nach aktivem Guard sinnvoll prüfbar |

Alle vier setzen voraus, dass der Guard **tatsächlich läuft** — deshalb bleiben sie
bis zur SDK-Entscheidung zurückgestellt.
