# CI-Gate-Proposal — PR Release-Classification (NICHT AKTIV)

**Status: VORSCHLAG — nicht aktiviert.** Es wurden **keine** Dateien unter `.github/workflows/`
angelegt oder geändert. Aktivierung erfordert eine separate, ausdrückliche Freigabe.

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

- Keine Workflow-Datei angelegt oder geändert.
- Keine Rulesets, Required Checks oder Branch-Protection verändert.
- Keine Secrets, keine Schreibrechte, keine automatischen Labels/Kommentare.
- Keine Release-Ausführung (Bump/Tag/Deploy) — das bleibt ein menschliches Gate.
