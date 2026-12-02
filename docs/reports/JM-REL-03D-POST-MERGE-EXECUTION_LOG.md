# JM-REL-03D-POST-MERGE — Execution Log (G05-B, FIX_AND_VERIFY)

- **Task:** JM-REL-03D-POST-MERGE · Branch `feature/jm-release-index-reconciliation-01`
- **BASE_MAIN:** `22d49ef7b44e9c2f01cf21f4a7d888f3f6bd50d6` (Post-Merge-State von PR #94)
- **Umfang:** Merge-abhängiger Index-Lebenszyklus, Schema v3, Regressionstests, Index-Regeneration
- **Grenzen eingehalten:** kein Direct-Main-Push, kein Merge, keine Versionsänderung, kein Tag, keine Ruleset-Änderung, kein manuelles Deployment; #95/#96 und parallele PRs unberührt

## 1. Reproduktion (rot, vor dem Fix)

- **Main-CI:** Push-CodeQL-Lauf `46867386401` nach dem Merge von #94 → **failure**, ausschließlich
  `tests/release-management/report-index.test.mjs` („committed index is in sync", `drift: none` erwartet);
  alle übrigen Tests grün. `release:verify` auf main: **4/5** (nur „report index" FAIL).
- **Feldnachweis (live gegen den gespeicherten Index):**

  | Feld | gespeichert (Branch, vor Merge) | berechnet auf main (nach Merge) |
  |---|---|---|
  | `reconciliation.auditlog.mergeCommitPrs` | ohne `94` | **mit `94`** |
  | `reconciliation.auditlog.prsUnverified` | `[89, 94, 95]` | **`[89, 95]`** |

  Drift-Detail: `section differs: reconciliation (fields: auditlog)`; Inhalt sonst gesund (`regressions=0`).
- **Ursache (Lebenszyklus, nicht Snapshot):** der Index speicherte git-abgeleitete Merge-Fakten
  (`prFacts()` liest `git log --merges`/`%B` des HEAD) als Bestandsartefakt. Jeder Merge veränderte
  diese Werte → der „index in sync"-Gate wurde auch ohne Inhaltsänderung rot; dasselbe Muster hätte
  jeden späteren Merge erneut getroffen.

## 2. Korrektur (Architektur erhalten, keine zweite Index-Architektur)

1. **Schema v3** (`SCHEMA_VERSION = 3`): die beiden merge-abhängigen Snapshots werden nicht mehr
   serialisiert — weder JSON (`stripMergeDependent()` im Schreibpfad) noch Vergleichsbasis
   (`compareIndex` strippt beide Seiten) noch Mensch-Diff (`diffIndex`).
2. **v2→v3-Migration** in `normalizeExisting` (v2-Indizes werden beim Einlesen bereinigt statt
   malformed); `check-reference-integrity` nutzt statt der hartkodierten `v2` die geteilte
   `SCHEMA_VERSION` (vorher eigener, jetzt veralteter Konstantenwert).
3. **Live-Diagnose statt Snapshot:** `validate-report-index` meldet `unverified: N (live)` aus der
   frischen Berechnung; die MD-Tabelle rendert die volatile Zeile „Auditlog PRs unverified" nicht
   mehr (kein checkout-abhängiger Artefakt-Inhalt).
4. **Zusatzfix (Konsistenz):** ein vorhandenes, aber leeres Assets-Array zählt künftig als
   Vorzustand (set-diff wie bei `prevUnref`) statt in die 01A-Baseline-Zählung zurückzufallen —
   betraf asset-lose Wurzeln (auch die Test-Fixture) mit einem immergrünen Falsch-Fund.
5. **Strengigkeit unverändert:** `validation.regressions` hängt an keiner der beiden Felder
   (Inventar, Content-Hashes, Auditlog-Referenzen, SHA-Tokens, Baseline-Regeln, Doppelungen,
   kaputte Links) — alle bleiben hart geprüft; `regressions=0` nach dem Fix.

## 3. Regressionstests für nachfolgende PR-Merges

Neu: `tests/release-management/index-lifecycle.test.mjs` (3 Fälle, echtes git-Repository-Fixture
gemäß `fixture-root`-Muster):

1. **Merge ohne Inhaltsänderung** (Merge-Commit mit `PR #7`-Nachweis): Live-Diagnose folgt dem
   Merge (`prsUnverified` 7 nicht mehr enthält, `mergeCommitPrs` enthält 7), gespeicherter Index bleibt
   kompatibel (`drift: none`, exit 0), Artefakt enthält **keine** volatile Felder, MD ohne die
   volatile Zeile.
2. **Strengigkeit nach Merge:** Report-Inhaltsänderung → `changed report` (exit 1); neuer Report
   ohne Accounting → `REGRESSION: new report without explicit accounting` (exit 1).
3. **v2→v3-Migration:** historischer v2-Stand mit den Feldern wird zu v3 ohne Felder migriert,
   Inhaltsfelder bleiben erhalten, `stripMergeDependent` idempotent.

## 4. Index-Regeneration

- `node scripts/release-management/build-report-index.mjs --write` → `REPORT_INDEX.json`/`.md`
  auf **schema v3** (ohne `mergeCommitPrs`/`prsUnverified`), `validate` **PASS — index in sync,
  no regressions**; Drift-Check `drift: none (index in sync)`.

## 5. Verifikation (Branch)

| Prüfung | Ergebnis |
|---|---|
| Release-Management-Suite | **209/209 grün** (9 Dateien; 3 neue Lifecycle-Tests) |
| `release:verify` | **5/5** |
| `validate-report-index` | **PASS** (regressions=0, `unverified: 2 (live)`) |
| Drift-Check | **drift: none** |
| `release:check` / `release:references` | RC0 / PASS |
| `npx tsc -b` · `npm run build` | PASS · PASS |
| Vollsuite seriell `npx vitest run --maxWorkers=1` | **213 Dateien grün / 3 skip · 2412 Tests grün / 5 skip · RC=0** |

## 6. Commits (lokal, gebündelt gepusht)

| Commit | Inhalt |
|---|---|
| `e085c9c` | Fix: merge-invarianter Index (Schema v3, Strip, Migration, Live-Anzeige) |
| `3893df2` | Index auf v3 regeneriert |
| `e4fb881` | Fix: leeres Assets-Array als Vorzustand |
| `7cddac6` | Lifecycle-Regressionssuite (3 Fälle) |
| `83b42b2` | Bericht, Auditlog, `ACCOUNTED_REPORTS` |
| `30f9aa5` | Regeneration nach der Doku (Fixed-Point-Reihenfolge) |

## 7. Auswirkungen auf nachfolgende Releases

- Nachfolgende PR-Merges erzeugen **keinen Index-Drift** mehr (solange sich kein Report-Inhalt,
  keine Auditlog-Referenz und keine SHA-Token-Lage ändert) — der Gate bleibt ausschließlich
  inhaltlich streng.
- Ein künftiger Release-Kandidat nutzt `release:verify` unverändert (5/5 erwartet); die
  Ledger-/Versionsschritte bleiben separat (human gate, `package.json` unverändert 2.2.0).
- Empfehlung: dieser Fix sollte **vor** dem nächsten Main-Merge eines weiteren PRs integriert
  werden, damit der CodeQL-Push-Check auf main wieder grün läuft.
