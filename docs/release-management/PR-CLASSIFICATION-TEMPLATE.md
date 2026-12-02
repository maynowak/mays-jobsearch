# PR Release-Classification Template

Verbindlicher Klassifikationsblock für Pull Requests. Wird vom Gate
`scripts/release-management/check-pr-classification.mjs` geprüft. Policy: [`RELEASES.md`](RELEASES.md).

> **Kompatibilität:** Dieses Template ist eine **Vorlage**, keine aktivierte CI. Die Installation als
> Standard-PR-Template (`.github/PULL_REQUEST_TEMPLATE.md`) und die Aktivierung des Gates
> (`.github/workflows/release-classification.yml`) benötigen eine separate Freigabe — siehe
> [`CI-GATE-PROPOSAL.md`](CI-GATE-PROPOSAL.md).

## Block (in den PR-Body kopieren)

```markdown
## Release classification

- Release impact: UNCLASSIFIED
- Task ID: <TASK-ID>
- Report reference: docs/reports/<TASK-ID>-EXECUTION-LOG.md
- Changelog requirement: required
- Test evidence: npx vitest run <pfad> — <ergebnis>
- Release approval status: pending
```

## Feldregeln

| Feld | Erlaubte Werte | Gate-Verhalten |
| --- | --- | --- |
| `Release impact` | `NONE`, `PATCH`, `MINOR`, `MAJOR`, `UNCLASSIFIED` | fehlend/unbekannt → **blockiert**; `UNCLASSIFIED` → **blockiert** (nicht klassifiziert) |
| `Task ID` | Task-Kennung, z. B. `JM-REL-01H` | fehlend/ungültig → **blockiert** |
| `Report reference` | existierender Pfad `docs/reports/*.md` | fehlend/ nicht existent → **blockiert** |
| `Changelog requirement` | `required` / `not required` | `not required` bei Impact ≠ `NONE` → **blockiert**; `required` ohne `#<PR>` im Changelog → **blockiert** |
| `Test evidence` | Kommando oder Testpfad + Ergebnis | fehlend/ohne Kommando- bzw. Pfadbezug → **blockiert** |
| `Release approval status` | `pending`, `approved`, `not required` | fehlend/unbekannt → **blockiert** |

## Konflikte

Mehrfach angegebene Felder mit **unterschiedlichen** Werten (z. B. zwei verschiedene
`Release impact`-Zeilen) gelten als Konflikt und blockieren das Gate. Gleiche Mehrfachnennungen sind
zulässig.

## Impact-Wahl (Kurzfassung)

| Impact | Wann |
| --- | --- |
| `NONE` | ausschließlich Dokumentation, Tests, interne Analyse; keine Produkt-/API-Wirkung |
| `PATCH` | Fehlerbehebung ohne neue Funktionalität |
| `MINOR` | neue, rückwärtskompatible Funktionalität |
| `MAJOR` | Breaking Change (API/Vertrag/Route entfernt oder inkompatibel) |
| `UNCLASSIFIED` | noch nicht entschieden — blockiert bewusst |

## Lokale Prüfung

```bash
# PR-Body als Datei ablegen (z. B. aus GitHub kopieren) und prüfen
node scripts/release-management/check-pr-classification.mjs --body-file pr-body.md --pr 123

# oder über das npm-Script
npm run release:verify   # unabhängige Read-only-Gesamtprüfung
```
