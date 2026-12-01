# JM-RELEASE-MANAGEMENT-01G — Execution Log (Release Policy & Version Automation)

**Status: `READY FOR RELEASE AUTOMATION REVIEW`** — Policy, Version-Automation und Build-Metadata-
Einstiegspunkt sind implementiert, getestet und dokumentiert. **Kein** tatsächlicher Version-Bump,
**kein** Tag, **kein** Main-Merge, **kein** Deployment, **kein** CI-Eingriff, **keine** neuen
Dependencies, **kein** Produktcode.

- **Datum:** 2026-12-01
- **Repository:** `maynowak/mays-jobsearch`
- **Branch:** `feature/jm-release-management-01`
- **EXPECTED_HEAD bestätigt:** `ba2eb6c5ff07dfa2d09d4b40554290558744d2a7` (= `origin`, Working Tree clean)
- **Prüfumgebung:** reales projektlokales `node_modules` (kein Symlink), Node `v22.23.1`, npm `12.2.2`

---

## 1. Preflight

- Repository-Root, Branch, Remote-HEAD und Working Tree geprüft (`ba2eb6c` = `origin`, clean).
- `node_modules` ist eine echte lokale Installation innerhalb des Projekt-Roots (kein externer Symlink).
- Konsolidierter 01E-QA/01F-Bericht und `docs/release-management/IMPLEMENTATION_PLAN.md` gelesen.
- Abgeschlossene Tasks wurden **nicht** wiederholt: keine erneute Validator-Entwicklung, keine erneute
  Changelog-Reconciliation, keine Änderung an `docs/CHANGELOG.md`, `package.json` oder `package-lock.json`.

## 2. Verbleibende Review-Findings

### REL-F13 — keine hardcodierten Versions-Erwartungen in wiederverwendbaren Tests

| Vorher | Nachher |
| --- | --- |
| `expect(pkg.version).toBe("2.2.0")` in `build-metadata.test.mjs` (pinnt die Repo-Version) | Ersatz durch „keine zweite Versionsquelle“: `buildInfo.ts` enthält kein SemVer-Literal; der dynamische Lauf vergleicht weiterhin mit `pkg.version` |
| Fixture-Default `"2.2.0"` und Assertions auf `2.2.0`/`2.2.1` in drei Suiten | Symbolische Fixture-Version `FIXTURE_VERSION = "1.0.0"` / `FIXTURE_NEXT_PATCH = "1.0.1"`, in allen Assertions interpoliert |
| Footer-Test mit `version: "2.2.0"` | Synthetische Identität `1.2.3`; Erwartung wird aus der Identität gebildet |
| Kommentare/Fehlertexte mit „e.g. 2.2.0“ | neutrale Formulierungen (`X.Y.Z`) |

Verifikation: `grep -rn "2\.2\.0" tests/ …` → **keine Treffer** in den Testdateien.

### REL-F14 — unbekannter Impact ist `UNCLASSIFIED` und blockiert

| Vorher | Nachher |
| --- | --- |
| `classifyPendingImpact` fiel bei ausstehenden Änderungen ohne Schlüsselwort auf `NONE` zurück | Rückgabe `UNCLASSIFIED` mit Begründung |
| Readiness hätte `NONE` als „kein Release nötig“ gewertet | `check-release-readiness.mjs` ergänzt ein blockierendes Finding und gibt **keinen** Versionsvorschlag aus (`proposed next version: none (impact UNCLASSIFIED …)`), Exit 1 |

Tests: `UNCLASSIFIED` blockiert (kein PASS), `BREAKING CHANGE` klassifiziert als `MAJOR` und schlägt
`2.0.0` vor; bestehende PATCH-/NONE-Pfade unverändert.

### REL-F15 — wiederverwendbarer Build-Metadata-Einstiegspunkt

Neu: `scripts/release-management/lib/build-metadata.mjs` (gemeinsame Primitiven) und
`scripts/release-management/check-build-metadata.mjs` (read-only CLI).

| Prüfung | Inhalt |
| --- | --- |
| Versionsquelle | `package.json` strikt SemVer; `buildInfo.ts` darf kein SemVer-Literal enthalten |
| Lockfile | `version` **und** `packages[""].version` unabhängig gegen `package.json` |
| Footer | gerenderte Reihenfolge `version · env · branch · commitSha` inkl. Trenner |
| `buildInfo.ts` statisch | vier Defines, `VERCEL_ENV ?? "development"`, `.slice(0, 7)`, Vercel-Präzedenz, sichtbarer `"dev"`-Fallback, Version aus `./package.json` |
| `buildInfo.ts` dynamisch | echter `buildInfo()`-Lauf im Kindprozess (Type-Stripping, ohne `VERCEL_*`): Version = `package.json`, Env = `development`, SHA = 7 Hex oder `dev` |
| Hypothetisches Release | `--version X.Y.Z [--env --branch --sha]` rendert `Version X · env · branch · sha` und validiert es gegen denselben Vertrag |

Die Tests nutzen denselben Einstiegspunkt (kein zweiter Prüfpfad); Fixtures ohne `buildInfo.ts`
melden die statischen/dynamischen Checks explizit als übersprungen statt als Fehler.

## 3. Release-Policy (`docs/release-management/RELEASES.md`)

Enthält verbindlich: die fünf Impact-Klassen (`NONE`, `PATCH`, `MINOR`, `MAJOR`, `UNCLASSIFIED`),
explizite PR-Klassifikation, Highest-Impact-Aggregation (mit Tabelle), Pflicht-Traceability
(Changelog `#N`, Report, Auditlog, Ledger), `package.json` als einzige Versionsquelle, Synchronität
beider Lockfile-Felder, forward-only Tags (`vX.Y.Z`, keine Retro-/Umsetz-Tags), Verbot rückwirkender
Versionszuordnungen, getrennte Vorbereitungs-/Freigabe-/Ausführungs-Gates sowie Idempotenz- und
Duplikatschutzregeln.

## 4. Version-Automation (`prepare-release.mjs`)

| Eigenschaft | Umsetzung |
| --- | --- |
| Read-only Dry-Run | Default; Ausgabe von aktueller/next Version, Lock-, Changelog-, Footer- und Trace-Vorschlag |
| Explizite PR-Impacts | `--pr <N>:<IMPACT>` (wiederholbar), unbekannter Token → Exit 2 |
| Deterministische Version | `bumpVersion` aus der gemeinsamen Lib (PATCH/MINOR/MAJOR), `NONE` = kein Release |
| Vorschläge | `package.json`-Version, beide `package-lock`-Felder, Changelog-Eintrag (Datum/Titel/PR-Bullets) |
| Traceability | Ledger `docs/release-management/RELEASES.json` mit Report-Pfad und Auditlog-Zeile |
| Write-Modus | nur mit `--write`, **verweigert Git-Checkouts** (Exit 2) — Ausführung bleibt menschlich |
| Idempotenz | gleiche Release-ID + gleiche Eingaben → No-op (Exit 0), keine Dateiänderung |
| Duplikatschutz | PR bereits in anderer Kandidatur, gleiche ID mit anderem Inhalt, gleiche Zielversion aus derselben Basis → blockiert |
| Forward-only | Datum älter als der neueste Changelog-Eintrag → blockiert |
| Weitere Guards | Lock-Drift, ungültige Version, gebrochener Footer-Vertrag → blockiert |

**Testmatrix (`tests/release-management/prepare-release.test.mjs`, 34 Tests):** NONE, PATCH, MINOR,
MAJOR, UNCLASSIFIED, Aggregation (4 Kombinationen), Dry-Run-Read-only (Datei-Snapshot), Write-Modus
(package/lock/changelog/ledger), Idempotenz, ID-Konflikt, PR-Duplikat, parallele Kandidaten,
rückwirkendes Datum, Lock-Drift, Footer-Bruch, 11 Malformed-Fälle (Exit 2), `--help`.

## 5. Footer-Vertrag

`Version {version} · {environment} · {branch} · {shortCommitSha}` bleibt unverändert — `Footer.tsx`
wurde nicht angefasst. Die hypothetische Prüfung läuft über denselben Vertrag:

```
hypothetical footer: "Version 9.9.9 · preview · feature/x · abc1234"
```

Damit ist belegt, dass eine künftige Version im Footer exakt im geforderten Format erscheinen würde,
ohne Produktcode zu ändern.

## 6. Final Gate

| Gate | Ergebnis |
| --- | --- |
| Release-Management-Suiten | **148/148 PASS** (version-consistency 39, prepare-release 34, build-metadata 25, report-index 19, readiness 14, Footer 10, appInfo 7) |
| Vollsuite vor Index-Regeneration | 2333 PASS / 1 FAIL / 5 SKIP (2339) — einziger Fehlschlag: erwarteter Index-Drift durch die neue Markdown-Datei `RELEASES.md` |
| Vollsuite nach Index-Regeneration (gemessen) | **2334 PASS / 0 FAIL / 5 SKIP** (2339 Tests, 209 Dateien + 3 übersprungen), Exit 0 |
| TypeScript | `npx tsc -b` **PASS** |
| Build | `npx vite build` **PASS** (nur bekannte Chunk-Größen-Warnung) |
| `check-version-consistency.mjs` | **PASS**, Exit 0 |
| `check-release-readiness.mjs` | **PASS**, Exit 0 |
| `check-build-metadata.mjs` | **PASS**, Exit 0 (dynamischer `buildInfo()`-Lauf) |
| `validate-report-index.mjs` | **PASS** (Drift 0, Regressionen 0, historical 7, unclassified 0) |
| `check-reference-integrity.mjs` | **PASS**, 0 neue Regressionen |
| `git diff --check` / Secret-Scan | PASS / clean |

## 7. Grenzen

- **Kein** tatsächlicher Version-Bump: `package.json`/`package-lock.json` bleiben auf `2.2.0`.
- **Kein** Tag, kein Main-Merge, kein Deployment, keine CI-Aktivierung, keine parallele Branch-Änderung.
- „Vorbereitet“ ≠ „freigegeben“ ≠ „veröffentlicht“: Freigabe und Ausführung sind menschliche Gates.
- `--write` ist ausschließlich für Fixtures implementiert und getestet; in einem Git-Checkout wird es
  mit Exit 2 verweigert.
- Release-*Ausführung* (Version anwenden, committen, taggen, deployen) ist bewusst **nicht** implementiert.
- Keine Live-/Preview-/Production-Prüfung in dieser Task.

## 8. Commits

| Commit | Inhalt |
| --- | --- |
| `db2d823` | REL-F13/F14/F15: Versions-Pins entfernt, UNCLASSIFIED blockiert, Build-Metadata-Lib + CLI + Tests |
| `d6c4eda` | Release-Vorbereitungsmodul + 34 Tests |
| `ac0cec9` | RELEASES.md + Moduldokumentation |
| folgt | 01G-Bericht, Auditlog, Accounting |
| folgt | Report-Index-Regeneration |

**STOP — READY FOR RELEASE AUTOMATION REVIEW.**
