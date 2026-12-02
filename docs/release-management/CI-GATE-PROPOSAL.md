# CI-Gate-Proposal — PR Release-Classification

**Status: INSTALLIERT als read-only Workflow (JM-REL-03A, 2026-12-01).**
Datei: `.github/workflows/release-classification.yml` — exakt der unten dokumentierte Entwurf.
**Nicht** aktiviert: Required-Check, Ruleset, Branch-Protection. Diese bleiben einer separaten
Freigabe vorbehalten. Die Installation erfolgt auf dem Feature-Branch; für andere Branches greift
das Gate erst nach einem Merge von `main` (bzw. wenn der Workflow dort vorhanden ist).

## Zweck

Read-only-Gate, das bei jedem Pull Request prüft:

1. Der PR-Body enthält einen vollständigen Klassifikationsblock (siehe
   [`PR-CLASSIFICATION-TEMPLATE.md`](PR-CLASSIFICATION-TEMPLATE.md)).
2. Die Klassifikation ist eindeutig (keine fehlenden/unbekannten/konfliktären Werte,
   `UNCLASSIFIED` blockiert).
3. Die referenzierte Dokumentation existiert (`Report reference`).
4. Die Changelog-Pflicht ist erfüllt (`#<PR>` in `docs/CHANGELOG.md`), sofern `required`.
5. Die repositoryweite Read-only-Verifikation (`npm run release:verify`) ist grün.

Fehlende oder konfliktäre Klassifikationen blockieren den PR-Status (required check, sobald aktiviert).

## Vorgeschlagenes Workflow-File (nur Entwurf)

Zielpfad (nach Freigabe): `.github/workflows/release-classification.yml`

```yaml
name: "Release classification"

on:
  pull_request:
    branches: [main]
    types: [opened, synchronize, reopened, edited]

permissions:
  contents: read
  pull-requests: read

jobs:
  classification:
    name: "PR release classification"
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v4
        with:
          # Validate the PR head, not the synthetic merge commit (see "Checkout-Semantik").
          ref: refs/pull/${{ github.event.pull_request.number }}/head
          # Complete history is required by the index/reference/SHA reconciliation.
          fetch-depth: 0

      - name: "Fetch all branch and tag refs"
        # SHA-token reconciliation verifies commit tokens against all refs; a
        # single-ref checkout would report legitimate evidence as unresolved.
        run: |
          git fetch --prune origin "+refs/heads/*:refs/remotes/origin/*" "+refs/tags/*:refs/tags/*"

      - uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: "Extract PR body"
        env:
          GH_TOKEN: ${{ github.token }}
        run: gh pr view "${{ github.event.pull_request.number }}" --json body --jq .body > pr-body.md

      - name: "Validate classification and documentation"
        run: node scripts/release-management/check-pr-classification.mjs --body-file pr-body.md --pr "${{ github.event.pull_request.number }}"

      - name: "Read-only release verification"
        run: npm run release:verify
```

## Gemessene Checkout-Kompatibilität

Drei frische Klone des Branch-Stands, jeweils `node scripts/release-management/verify-release.mjs`:

| Checkout | Ergebnis | Ursache |
| --- | --- | --- |
| `git clone --depth 1` (entspricht `fetch-depth: 1`) | **FAIL** (report index) | SHA-Token-Reconciliation braucht die Commit-Historie; ohne sie werden ~90 legitime Tokens als unresolved gemeldet |
| `git clone` (volle Historie, nur der Branch) | **FAIL** (report index, 1 Regression) | Tokens auf anderen Branch-Refs (z. B. ungemergte Security-Branch-Evidenz) sind nicht erreichbar |
| volle Historie **+ `+refs/heads/*`/`+refs/tags/*`** | **PASS (5/5)** | alle Ref-Objekte vorhanden |

Zusätzlich (Akzeptanz-Fix JM-REL-02): Commit-Tokens gelten nur dann als aufgelöst, wenn sie von einem
Ref **erreichbar** sind. Dangling-Objekte (nur lokal vorhanden) werden wie fehlende Tokens
klassifiziert — sonst driftet der Index zwischen Worktree und frischem Checkout zwangsläufig.

## Checkout-Semantik (gemessen in 03C)

`actions/checkout` prüft bei `pull_request` standardmäßig den **Merge-Commit**
(`refs/pull/N/merge`), nicht den PR-Head. Der erste Installationsversuch mit dieser Semantik ist
**reproduzierbar rot** geworden:

- Der Report-Index enthält historische Metadaten (`lastCommit` je Report, PR-Fakten aus
  `git log --merges`). Im Merge-Checkout ist der Merge-Commit der letzte Commit für alle im PR
  eingeführten Reports, und der PR selbst erscheint als Merge-Commit → `jsonEqual=false`
  (falscher Drift), obwohl der Branch-Index korrekt ist.
- **Korrektur:** Checkout des **PR-Head** (`ref: refs/pull/N/head`). Damit ist `HEAD` exakt der
  geprüfte Branch-Commit, und `release:verify` vergleicht denselben Zustand, den die
  Branch-Commits abbilden.

Weitere Konsequenzen:

- **Klassifikations-Gate:** unabhängig davon (liest PR-Body + PR-Nummer).
- **Release-Vorbereitung gehört nicht in dieses Gate:** Sie ist ein menschlicher Schritt auf dem
  Branch; REL-F17 verlangt `--source-commit == HEAD`.

## Begründung der Randbedingungen

| Entscheidung | Grund |
| --- | --- |
| `permissions: contents: read`, `pull-requests: read` | Gate ist rein lesend; keine Schreibrechte, kein Kommentar-/Label-Bot |
| Kein `npm ci` | Die Release-Management-Module nutzen ausschließlich Node-Built-ins; keine Abhängigkeiten |
| `gh pr view` statt Event-Payload-Parsing | Body-Formatierung bleibt exakt erhalten; `GH_TOKEN` ist der Standard-Token |
| `--pr <number>` | Changelog-Abdeckung (`#<PR>`) ist nur mit PR-Nummer prüfbar |
| `npm run release:verify` | Einheitliche, nicht duplizierte Verifikation (Index, Referenzen, Version, Metadaten, Readiness) |
| Kein `paths:`-Filter | Klassifikation/Doku-Pflicht gilt für jeden PR, auch reine Docs-PRs (`NONE`) |

## Aktivierungs-Checkliste (separate Freigabe nötig)

1. Freigabe für die Änderung unter `.github/workflows/` einholen.
2. Workflow-File anlegen (Inhalt oben) und als **required status check** für `main` konfigurieren.
3. Optional: `docs/release-management/PR-CLASSIFICATION-TEMPLATE.md` als
   `.github/PULL_REQUEST_TEMPLATE.md` installieren (oder als zusätzliche Template-Variante).
4. Trockenlauf auf einem Draft-PR: gültiger Block → grün; fehlender/kollidierender Block → rot.
5. Erst danach Branch-Protection/Ruleset anpassen.

## Was dieses Proposal **nicht** tut

- Keine Rulesets, Required Checks oder Branch-Protection verändert.
- Keine Secrets, keine Schreibrechte, keine automatischen Labels/Kommentare.
- Keine Release-Ausführung (Bump/Tag/Deploy) — das bleibt ein menschliches Gate.

## Installationsstand

| Element | Status |
| --- | --- |
| Workflow `.github/workflows/release-classification.yml` | installiert (03A), read-only |
| Default-PR-Template `.github/PULL_REQUEST_TEMPLATE.md` | installiert (03B) |
| Required-Check / Ruleset / Branch-Protection | **nicht** aktiviert |
| CI-Abnahme (positiv/negativ) | siehe `docs/reports/JM-RELEASE-MANAGEMENT-03-EXECUTION-LOG.md` |
