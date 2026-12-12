# RELEASE-01F — Anwendung der bestehenden Release-Governance

| Feld | Wert |
|---|---|
| Task | MAYS-AUDIT-REPORTING-RELEASE-01F |
| Arbeit-Branch | `release/audit-reporting-01` |
| Worktree | `worktrees/release-jobsearch-01` |
| Basis | `main` = `d520435f`; vorheriger Release-Commit `e07561d6` |
| Modus | `RELEASE_IMPACT=NONE`, `GOVERNANCE_INTEGRATION_ONLY=true` |
| Datum | 2026-12-11 |

## 1. Angewendete Governance

Grundlage ist `docs/release-management/RELEASES.md`: Impact-Klassen, Aggregation und die
Kopplung „Impact `NONE` ⇒ Changelog nicht erforderlich". Der PR-Text wurde mit dem Gate
`check-pr-classification.mjs` geprüft und besteht es (§ 7). Es wurde **kein** paralleles
Release-System eingeführt, keine Version geändert und kein Release-Kandidat erzeugt.

## 2. Überschneidung der beiden Governance-Systeme

Beide Systeme verwalten dasselbe Verzeichnis `docs/reports/`, mit unterschiedlichem Modell:

| | Release-Management (`docs/release-management/`) | Audit-/Reporting-System (dieses Release) |
|---|---|---|
| Bezugspunkt | eingefrorene 01A-Baseline, `REPORT_INDEX.json` (Schema v3) | Log und Reportverzeichnis, live |
| Reports bekannt | 689 | 707 (inkl. dieses Reports) |
| Log-Einträge | 312 | 734 |
| Erwartung an neue Reports | ausdrückliches Accounting in `lib/baseline-01a.mjs` | Eintrag im Log mit Verweis |

Die Überschneidung ist **gewollt**, aber nicht synchronisiert: das Release-Management ist auf dem
Stand der 01A-Baseline eingefroren, das Audit-System arbeitet auf dem konsolidierten Log. Jeder
neue Report erzeugt damit im Release-Management einen Befund „new report without explicit
accounting", bis er dort eingetragen ist.

## 3. Kompatibilität und Index-Drift — gemessen

Verglichen wurde derselbe Validator gegen den Release-Branch und gegen `origin/main`
(`/tmp/opencode/main-check`, `d520435f`):

| Prüfung | `origin/main` | Release-Branch |
|---|---|---|
| version consistency | PASS | PASS |
| build metadata | PASS | PASS |
| release readiness | PASS | PASS |
| report index | **FAIL** — `index drift`, `regressions=0`, `unclassified=22` | **FAIL** — `index drift`, **`regressions=22`**, `unclassified=27` |
| reference integrity | PASS | PASS (nach Korrektur, § 4) |
| Gesamt | 4/5 | 4/5 |

**Der Report-Index ist bereits auf `main` rot** (Drift zwischen eingefrorenem Ledger und Baum).
Der Release-Branch verschärft denselben Fehler um 22 Regressionen:

| Klasse | Anzahl | Ursache |
|---|---:|---|
| `new report without explicit accounting` | 18 | 13 Reports aus der Konsolidierung + 5 Release-Reports (inkl. dieses Reports) |
| `unresolved auditlog SHA token not in 01A baseline` | 4 | Commit-Kennungen aus der Konsolidierung, außerhalb der 01A-Baseline |

Damit ist die Aussage präzise: **kein neuer Fehlertyp**, sondern dieselbe Klasse wie auf `main`,
mit 22 zusätzlichen offenen Zuordnungen. Die Behebung ist **eine** Ledger-Aktualisierung
(`build-report-index.mjs --write` plus Accounting-Einträge). Sie wurde **nicht** ausgeführt, weil
der Auftrag den Release-Ledger ausdrücklich unverändert verlangt.

## 4. Reparatur zweier selbst verursachter toter Verweise

Der erste Lauf von `release:verify` meldete Reference-Integrity als Fehler mit zwei Befunden, die
dieser Branch selbst eingebracht hatte:

| Befund | Quelle | Korrektur |
|---|---|---|
| Testfixture `GIBT-ES-NICHT.md` (kein Pfad) | eigener Report 01B: der Testfixture-Name war als Pfad geschrieben | als Testfixture gekennzeichnet, kein Pfad mehr |
| `OC-TUI-CONSOLIDATION-01-D06-ACTIVATION-HANDOVER.md` (Agenten-Repository) | Report 26-03 verwies auf einen Report des **Agenten-Repositories** mit `reports/`-Präfix | als Fremd-Repository-Referenz gekennzeichnet |

Nach der Korrektur: `reference integrity — PASS — no newly introduced reference or link
regressions`. Die 24 historischen defekten Links bleiben als anerkannte Ausnahmen bestehen; sie
sind nicht durch dieses Release entstanden.

## 5. Audit-Gates

| Gate | Ergebnis |
|---|---|
| `npm run audit:check` (Mays-Jobsearch) | PASS — 734 Einträge, 696 Referenzen, 0 neue Befunde |
| `node scripts/check-audit.mjs` (Agenten) | PASS — 18/18 Reports indiziert |
| `sh -n` beide Hooks | OK |
| Zweiter Lauf `release:verify` | 4/5 — nur Report-Index rot (§ 3) |

## 6. Unverändert verifiziert

| Artefakt | Stand | Ergebnis |
|---|---|---|
| `package.json` Version | `2.12.3` | unverändert; geändert sind **nur** die Skripte `audit:index`, `audit:check` |
| `package-lock.json` | Version `2.12.3` (Wurzel `2.12.3`) | unverändert |
| `docs/CHANGELOG.md` | — | unverändert |
| `docs/release-management/REPORT_INDEX.json` | — | unverändert |
| `docs/release-management/REPORT_INDEX.md` | — | unverändert |
| `docs/release-management/RELEASES.json` | 19 Einträge | unverändert |
| Tag | `v2.12.3` | **kein neuer Tag** |

## 7. PR-Klassifikation

Vorbereitet nach `docs/release-management/PR-CLASSIFICATION-TEMPLATE.md` und mit dem Gate des
Repositories validiert:

```
PR classification: PASS
  impact: NONE · task: MAYS-AUDIT-REPORTING-RELEASE-01
  report: docs/reports/MAYS-AUDIT-REPORTING-RELEASE-01.md
  changelog: not required · approval: pending
```

`changelog: not required` ist nach `RELEASES.md` ausschließlich bei Impact `NONE` zulässig und
wurde vom Gate akzeptiert.

## 8. Final Acceptance

| Kriterium | Mays-Jobsearch | Agenten-Repo |
|---|---|---|
| Audit-Gate | PASS | PASS |
| Referenzintegrität | PASS | PASS |
| Determinismus | PASS | n. a. |
| Baseline / Orphans / Duplikate | 0 / 0 / 0 | keine Baseline / 0 / 0 |
| Templates byte-identisch | ja | ja |
| Gate-Syntax | OK | OK |
| Release-Isolation | keine Fremddatei | `.opencode`-Diff = 1 Zeile |
| Version / Lockfile / Ledger / Changelog | unverändert | unverändert |
| `release:verify` | 4/5 — Report-Index rot (22 offene Zuordnungen) | kein Validator vorhanden |
| Signierte Commits | ja | ja |
| Worktrees clean | ja | ja |

## 9. Offen — Voraussetzung der Integration

1. **Ledger-Abstimmung** (`REPORT_INDEX.json` + Accounting der 17 Reports + 4 SHA-Token) — eine
   Aktualisierung, bewusst nicht in diesem Branch.
2. `release:verify` ist damit erst nach dieser Aktualisierung vollständig grün; auf `main` ist der
   Report-Index ebenfalls rot. **Erledigt in 01G:** Ledger neu erzeugt, 22 Regressionen einzeln
   abgestimmt, `release:verify` 5/5 — siehe `RELEASE-01G-LEDGER-RECONCILIATION.md`.
3. Die übrigen Einschränkungen stehen im Release-Report, Abschnitt 13 (u. a. keine serverseitige
   Durchsetzung des Audit-Gates).

## 10. Nicht ausgeführt

Kein Push, kein PR, kein Merge, kein Tag, keine Versionsänderung, keine neue Infrastruktur, keine
Änderung an `docs/release-management/`, keine Orchestra-Änderung.
