# RELEASE-01I — CodeQL-Befunde im Audit-Generator behoben

| Feld | Wert |
|---|---|
| Task | MAYS-AUDIT-REPORTING-RELEASE-01I |
| Arbeit-Branch | `release/audit-reporting-01` |
| Worktree | `worktrees/mays-jobsearch/release-audit-01` (Klon `repos/mays-jobsearch`) |
| Basis | Merge-Stand `025b0347` |
| Datum | 2026-12-12 |

## 1. Auslöser

Der Preflight vor dem Merge ergab einen **roten Pflicht-Check**: `CodeQL` (nicht der Workflow,
sondern der Code-Scanning-Check) meldete für `025b0347`:

> 2 new alerts including 1 high severity security vulnerability

Beide Alerts liegen in `scripts/audit-index.mjs` — also in Code, den dieser Release selbst
einführt. Der Befund ist damit berechtigt und nicht auf die PR-Größe zurückzuführen.

| Severity | Stelle | Regel |
|---|---|---|
| **failure / high** | `scripts/audit-index.mjs:127` | `js/file-system-race` — „Potential file system race condition" |
| notice | `scripts/audit-index.mjs:96` | unbenutzte Variable `deadLinks` |

## 2. Ursache

- **TOCTOU:** Die Baseline wurde mit `existsSync(BASELINE)` geprüft und danach gelesen. Da
  dieselbe Datei im `--update-baseline`-Zweig geschrieben wird, ist das ein klassisches
  check-then-use auf einem später mutierten Pfad.
- **Restcode:** `deadLinks` war eine Deklaration aus der ersten Fassung. Die Dead-Ref-Erkennung
  arbeitet inzwischen über `entry.dead`; die Variable blieb ungenutzt stehen.

## 3. Korrektur

- Die Deklaration `deadLinks` ist entfernt.
- Die Baseline wird ohne vorgelagerte Existenzprüfung gelesen; ein `ENOENT` wird gezielt
  behandelt, jeder andere Fehler propagiert. Das entspricht dem Muster, das
  `build-report-index.mjs` bereits verwendet (dort mit derselben Begründung im Kommentar).

Die übrigen `existsSync`-Stellen (`LOG`, `REPORTS`) sind reine Lesepfade ohne anschließenden
Schreibzugriff und damit nicht Gegenstand der Regel.

## 4. Verifikation

| Prüfung | Ergebnis |
|---|---|
| `node --check scripts/audit-index.mjs` | OK |
| `node scripts/audit-index.mjs --check` | PASS, 0 neue Befunde |
| `npm run release:verify` | **5/5 PASS** |
| `npm run audit:check` | PASS |

Verhalten unverändert: die Baseline wird weiterhin gelesen, fehlende Baseline weiterhin als
„keine bekannten Befunde" behandelt. Keine Änderung an Version, Tag oder Produktcode.

## 5. Offen

Der `CodeQL`-Check muss nach diesem Commit neu laufen. Erst wenn er grün ist, darf PR #135
gemergt werden.
