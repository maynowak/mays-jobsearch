# JM-REL-03D-SEC — Security Remediation & Legacy CodeQL Investigation

**Status: `SECURITY REMEDIATED — READY FOR FINAL MERGE PREFLIGHT`**

- **Datum:** 2026-12-01
- **Repository:** `maynowak/mays-jobsearch` · **Branch:** `feature/jm-release-management-01`
- **Basis-HEAD:** `c2dbb7c` (= EXPECTED_HEAD, `origin`, clean) · **`origin/main`:** `9c5b3b8`
- **PR:** Draft #94 (nicht gemergt) · **Version:** 2.2.0 unverändert
- **Ergebnis:** 7/7 neue CodeQL-Alerts an der Wurzel behoben (keine Dismissals), CodeQL am korrigierten
  Remote-Commit verifiziert (0 offene PR-Alerts), Legacy-Konfigurationen evidenzbasiert erklärt.

## Phase A — Preflight

| Prüfung | Ergebnis |
| --- | --- |
| Repository/Branch/HEAD | `feature/jm-release-management-01`, `c2dbb7c` = `origin` |
| Working Tree | clean · reales projektlokales `node_modules` |
| Basis | `origin/main` `9c5b3b8` ist Vorfahre (0 Rückstand, kein Merge-Konflikt) |
| Gelesen | 03-Execution-Log, `JM-SEC-CODEQL-MAIN-REMEDIATION-01`, Security-Reports, `AI_AUDITLOG.md`, `codeql.yml` |
| Ruleset (read-only) | `main-production-protection` verlangt **strict**: `CodeQL` + `CodeQL Analysis (javascript-typescript, none)` |

## Phase B — Neue CodeQL-Findings (7/7 behoben, ohne Unterdrückung)

| Alert | Regel | Sev. | Ort | Ursache | Korrektur |
| --- | --- | --- | --- | --- | --- |
| #117, #118 | `js/overly-large-range` | medium | `lib/index-core.mjs:76` | `ENTRY_RE`-Klasse mit doppelten/überlappenden Bereichen (`0-9`, `A-Z` mehrfach) | disjunkte Ranges `[A-Za-z0-9_–—-]`; Semantik identisch (Bindestrich, Unterstrich, en/em dash) |
| #119 | `js/file-system-race` | high | `build-report-index.mjs:97` | `existsSync` → späteres `writeFileSync` (TOCTOU) | Lesen in try/catch (ENOENT → definiert); kein Existenz-Check mehr |
| #120 | `js/file-system-race` | high | `prepare-release.mjs:574` | `existsSync`/`readJson` → späteres Schreiben (package, lock, Ledger, CHANGELOG) | `readJson` und Changelog-Lesen ohne `existsSync`, ENOENT-basiert |
| #121 | `js/unused-local-variable` | note | `build-report-index.mjs:12` | ungenutzter Import `validateIndexObject` | entfernt |
| #122 | `js/unused-local-variable` | note | `lib/build-metadata.mjs:10` | ungenutzter Import `readFileSync` | entfernt |
| #123 | `js/unused-local-variable` | note | `tests/…/report-index.test.mjs:12` | ungenutzter Import `parseIndexJson` | entfernt |

**Erhaltene Garantien:** kanonische Pfad-Containment-/Symlink-Prüfung (`lib/safe-path.mjs`), Read-only-
Betrieb der CLIs, Fixture-Isolation (Write nur ohne `.git`), unveränderte Fehlersemantik (Exit 2 bei
malformed). **Keine** Alert-Dismissals, keine Regel-Deaktivierung, keine SARIF-Manipulation.

**Regressionstests:** Auditlog-Entry-Parsing mit `-`/`_`/`–`/`—` sowie Ablehnung von Leerzeichen im
Task-ID; fehlende `package.json` → Exit 2 (try/catch-Pfad). Release-Management-Suiten **205/205**.

**CodeQL-Verifikation am korrigierten Remote-Commit `7fc9dec`:**

| Nachweis | Ergebnis |
| --- | --- |
| CodeQL-Runs (PR + Dispatch) | `46654064442` **success**, `46654069984` **success** |
| Offene Alerts für PR #94 | **0** (vorher 7) |
| `CodeQL Analysis (javascript-typescript, none)` | **success** |
| Aggregat-Check `CodeQL` | **neutral/skipping** (vorher failure) — nur noch Config-Warnung |
| PR-Checks / Merge-State | alle pass, `mergeStateStatus: CLEAN`, Vercel-Previews wieder erfolgreich |

## Phase C — Legacy-CodeQL-Konfigurationen (nicht geändert)

**Beobachtung:** Der Required-Check `CodeQL` meldete „2 configurations not found":
`/language:javascript`, `/language:typescript`.

**Analyse-Historie auf `main` (API, 366 Analysen):**

| Kategorie | Analysen | Letzte Analyse | Commit |
| --- | ---: | --- | --- |
| `/language:javascript` | 10 | 2026-11-29T17:54:52Z | `66cf5b3` |
| `/language:typescript` | 10 | 2026-11-29T18:02:50Z | `66cf5b3` |
| `/language:javascript-typescript` (aktiv) | 346 | 2026-11-30T18:39:49Z | `9c5b3b8` |

Am PR-Merge-Ref liegt ausschließlich `/language:javascript-typescript`.

**Warum die retired Konfigurationen erneut erwartet werden:** Die frühere Remediation
(`JM-SEC-CODEQL-MAIN-REMEDIATION-01`) hat die 21 Legacy-Alerts regulär geschlossen, indem sie am
2026-11-29 zwei **leere SARIF-Uploads** unter den retired Kategorien `/language:javascript` und
`/language:typescript` auf `main` einspielte. Damit existieren für diese Kategorien wieder aktuelle
Analysen auf dem Basis-Branch — Code Scanning erwartet seither, dass jeder PR-Merge-Ref dieselben
Konfigurationen hochlädt. Es ist **keine neue Analyse-Konfiguration** und **kein neues Code-Finding**.

**Abgrenzung:**

| Ursache | Bewertung |
| --- | --- |
| Tatsächliche Code-Findings | 7 neue Alerts — **behoben**, 0 offen |
| Fehlende Analyse-Konfigurationen im PR | Warnung (neutral), **nicht merge-blockierend** (Merge-State CLEAN) |
| Historische Analyse-Metadaten | 10+10 Legacy-Analysen auf `main`, nicht gelöscht |
| Ruleset-Anforderung | `CodeQL` + `CodeQL Analysis` strict; neutral/skipping erfüllt die Anforderung |

**Evidenz für „Warnung ≠ Failure":** Vor der Korrektur: `CodeQL` = **failure** (7 neue Alerts,
2 failure-Annotationen). Nach der Korrektur bei identischer Config-Warnung: `CodeQL` = **neutral**,
`mergeStateStatus` = **CLEAN**. Die fehlenden Konfigurationen allein blockieren also nicht.

**Empfehlung (nicht ausgeführt, separate Freigabe nötig):**

1. **Kein Sofortbedarf** für den Merge; die Warnung bleibt sichtbar, der Required-Check ist erfüllt.
2. **Dauerhaft (empfohlen):** retired Kategorien explizit stilllegen — entweder ein dedizierter
   No-op-SARIF-Upload (`--sarif-category=/language:javascript` bzw. `/language:typescript`) im
   PR-Workflow, oder ein einmaliger, freigegebener Abschluss-Lauf auf dem Merge-Ref.
3. **Nicht empfohlen / nicht freigegeben:** Löschen historischer Analysen, Abschwächen des Rulesets,
   Entfernen des `CodeQL`-Required-Checks.

## Phase D — Finale Verifikation (Commit `7fc9dec`)

| Gate | Ergebnis |
| --- | --- |
| Fokussierte Security-Regressionen | **205/205 PASS** (Release-Management) |
| Vollsuite | **2408 PASS / 0 FAIL / 5 SKIP** (2413 Tests), Exit 0 |
| `npm run release:verify` | **5/5 PASS** |
| `tsc -b` / `vite build` | PASS |
| Report-Index / Referenzen | PASS (Drift 0, 0 Regressionen) |
| Secret-Scan / `git diff --check` | clean / PASS |
| Version / Footer | 2.2.0; `Version {version} · {environment} · {branch} · {shortCommitSha}` unverändert |

## Grenzen und ausdrücklich **nicht** durchgeführt

- Kein Main-Merge, keine Alert-Dismissals, keine Risikoakzeptanz, keine Regel-/Gate-Abschwächung.
- Keine Ruleset-/Required-Check-Änderung, keine Löschung historischer Analysen, kein SARIF-Eingriff,
  keine Änderung der aktiven CodeQL-Konfiguration.
- Kein Vercel-Retry, kein Paid-Upgrade, kein Deployment, kein Version-Bump, keine neuen Dependencies,
  keine Parallel-Branch-Änderung.

**FINAL STATUS: `SECURITY REMEDIATED — READY FOR FINAL MERGE PREFLIGHT`**
