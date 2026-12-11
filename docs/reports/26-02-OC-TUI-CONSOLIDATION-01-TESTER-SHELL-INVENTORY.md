# 26-02 · OC-TUI-CONSOLIDATION-01 · Tester-Shell-Inventar (READ-ONLY)

Task-ID: `OC-TUI-CONSOLIDATION-01` · Paket **D**
Status: **READ-ONLY INVENTAR** — `tester.md` wurde **nicht** verändert.
Erstellt 2026-12-11.

## Zweck

Bestandsaufnahme der tatsächlich benötigten Testbefehle, bevor über eine
Shell-Begrenzung des `tester`-Agenten entschieden wird. Die Härtung ist **nicht
freigegeben**; dieses Dokument ist die Entscheidungsgrundlage.

## 1. Ausgangslage

`tester.md` (unverändert):

```yaml
permissions:
  - action: edit
    resource: "*"
    effect: deny
```

Konsequenz: `edit` ist gesperrt, **`shell` ist offen**. Der Agent kann damit
grundsätzlich jeden Shell-Befehl ausführen, inklusive schreibender Operationen
über Umleitungen. Eine echte Grenze existiert derzeit nicht.

## 2. Script-Inventar (`package.json`, 72 Einträge)

| Familie | Anzahl | Bedeutung |
|---|---|---|
| `test:e2e:*` | **53** | Browser-/E2E-Läufe, jeder ein eigenes Script |
| `test` | 1 | `vitest run` (jsdom, ohne `api/**`) |
| `test:budget:redis`, `test:ip-quota:redis`, `test:lock:redis`, `test:cv-purge:redis` | 4 | Redis-/Lua-Verifikation |
| `test:ip-quota:rest` | 1 | `npx vitest run tests/integration/ip-quota-parallel.test.mjs` |
| `build` | 1 | `tsc -b && vite build` |
| `release:*` | 7 | `verify`, `check`, `readiness`, `prepare`, `index`, `references`, `metadata` |
| restliche | 4 | `dev`, `preview`, `generate:cv-parser`, `seo:indexnow` |

## 3. Tatsächlich benötigte Testbefehle (abgeleitet aus Repo-Konventionen)

Belegt durch `docs/DEVELOPMENT_WORKFLOW.md`, `docs/reports/24-01-…-EXECUTION_LOG.md`,
`.opencode/agents/tester.md` und `.github/workflows/`:

| # | Befehl | Häufigkeit in Doku | Zweck |
|---|---|---|---|
| 1 | `npm test` | 7× | Standard-Suite (Vitest, jsdom) |
| 2 | `npm test -- --run` | CI | CI-Variante |
| 3 | `npx vitest run <pfad>` | mehrfach | gezielter Einzeltest |
| 4 | `npx vitest run --maxWorkers=1` | 1× | serielle Vollsuite (Flake-Vermeidung) |
| 5 | `npm run build` | 5× | TypeScript + Vite Build-Gate |
| 6 | `node --check api/**/*.mjs` | mehrfach | API-Syntax (75 Dateien unter `api/`) |
| 7 | `npm run release:verify` | CI | Release-Integrität |
| 8 | `npm run test:e2e:<name>` | 53 Varianten | Browser-/E2E-Nachweise |

## 4. Risikoanalyse einer naiven Allowlist

| Denkfehler | Folge |
|---|---|
| `npx *` pauschal sperren | **#3 und #4 brechen** — gezielte Vitest-Läufe sind unmöglich |
| `node *` pauschal sperren | **#6 bricht** — `node --check` ist ein Kern-Gate |
| `npm *` pauschal sperren | **#1, #2, #5, #7, #8 brechen** — praktisch alle Gates |
| nur `npm test` erlauben | E2E (53 Scripts) und Release-Gates fallen weg |
| Glob `api/**/*.mjs` als Shell-Argument | Bash expandiert je nach `globstar`; ohne die Option bleibt das Muster literal → `node --check` prüft nichts |

## 5. Vorschlag für die spätere Härtung (NICHT umgesetzt)

Erlaubt (Allowlist, exakte Präfixe):

```
npm test
npm test -- --run
npm run build
npm run release:verify
npm run test:e2e:
npx vitest run
node --check
```

Verboten (explizit, zusätzlich zum Default-Deny):

```
node *            (alles außer node --check)
npx *             (alles außer npx vitest run)
git push *
git commit *
rm *
mv *
sed -i *
tee *
> *               (Umleitung in Dateien)
curl * | sh
```

Zusätzlich nötig, weil `edit` allein nicht genügt: Ausgabe nur nach
`docs/reports/assets/**`; Schreiben in `src/`, `api/`, `package.json` bleibt verboten.

**Offene Frage vor Umsetzung:** ob die Permission-Engine der installierten
OpenCode-Version Shell-Präfixe *innerhalb* eines Befehls auswertet (z. B.
`npm test && rm -rf x`). Ist das nicht der Fall, ist die Allowlist umgehbar und
die Härtung wäre nur kosmetisch — dann muss die Begrenzung über ein Plugin
erfolgen, nicht über `tester.md`.

## 6. Ergebnis

- `tester.md`: **unverändert** (Hash vor/nach identisch, Paket D nicht freigegeben).
- Benötigte Befehle: 8 Familien, davon 53 E2E-Varianten.
- Eine naive Allowlist würde mindestens vier Kern-Gates brechen.
- Die technische Durchsetzbarkeit von Shell-Präfixen ist **ungeprüft** und muss
  vor jeder Umsetzung verifiziert werden.
