# RELEASE-01G — Ledger-Abstimmung und Index-Konsolidierung

| Feld | Wert |
|---|---|
| Task | MAYS-AUDIT-REPORTING-RELEASE-01G |
| Arbeit-Branch | `release/audit-reporting-01` |
| Worktree | `worktrees/release-jobsearch-01` |
| Basis | `main` = `d520435f`; vorheriger Release-Commit `56c2a7da` |
| Datum | 2026-12-11 |

## 1. Ausgangslage

`release:verify` stand bei 4/5. Der Report-Index meldete **22 Regressionen** (18 Reports ohne
Accounting, 4 nicht aufgelöste SHA-Token) und **342 Drift-Einträge** — jeder Report, dessen
Bezug sich durch die Log-Konsolidierung geändert hatte, galt als „changed report not updated".
Der Referenz-Validator war grün.

## 2. Einzelabstimmung der 18 Reports

Jeder Report wurde **einzeln** mit Herkunft und Zweck in `ACCOUNTED_REPORTS_POST_01A`
eingetragen — keine pauschale Freigabe, kein Muster.

| Gruppe | Reports | Beleg |
|---|---|---|
| Konsolidierung der Audit-Governance | `24-01`, `26-01`, `26-02`, `26-03` | Ausführungs-/Integrationslog und Tester-Inventar von `JM-AUDIT-GOVERNANCE-QUALITY-GATE-01` und `OC-TUI-CONSOLIDATION-01` |
| Native Konfiguration | `27-01`, `27-02`, `27-03`, `28-01` … `28-05` | Konfigurations-, Review-, Independence-Gate- und Root-Cause-Nachweise |
| Template-Wiederherstellung | `29-01` | Ausführungslog `JM-AUDITLOG-TEMPLATE-RESTORE-01` |
| Release-Nachweise | `MAYS-AUDIT-REPORTING-RELEASE-01`, `RELEASE-01B`, `01C`, `01D`, `01F` | In diesem Branch erzeugt; Zweck jeweils benannt |

Die Liste liegt **getrennt** von `ACCOUNTED_REPORTS`, damit die bestehende Zuordnung unverändert
bleibt und die neue Herkunft sichtbar ist.

## 3. Die vier SHA-Token — anhand tatsächlicher Evidenz

Geprüft mit `git cat-file -t` in **beiden** Repositories:

| Token | Klasse | Befund |
|---|---|---|
| `3276e65` | `crossRepoMaysAgents` | Commit im Agenten-Repo, 2026-12-10, „docs: OC-TUI-CONSOLIDATION-01 phase A reconciliation log" |
| `4b570f2` | `crossRepoMaysAgents` | Commit im Agenten-Repo, 2026-12-11, „fix(guard): a missing policy no longer blocks the primary turn" |
| `9f00388` | `crossRepoMaysAgents` | Commit im Agenten-Repo, 2026-12-11, „refactor(guard): rename guardRootProject to codingGuard2026Project" |
| `f5235ca` | `historicalExampleToken` | **Kein Objekt** in beiden Repositories. Im Log als „veraltetes Beispiel" eines entfernten zweiten Index-Abschnitts zitiert, nicht als Commit-Referenz |

Drei Token sind damit keine offenen Fragen mehr, sondern belegte Fremd-Repository-Verweise. Der
vierte ist als Beispiel-Token klassifiziert, nicht als Commit. Die Liste `POST_01A_SHA_TOKENS`
steht **neben** `BASELINE_01A`; die eingefrorene 01A-Liste bleibt unverändert.

## 4. Zwei Indizes, zwei Verantwortlichkeiten

| | `docs/release-management/REPORT_INDEX.json` | `docs/AI_AUDITINDEX.md` |
|---|---|---|
| Zweck | Release-Inventar: welche Reports existieren, welcher PR, welche Version | Audit-Übersicht: welcher Eintrag verweist auf welchen Report |
| Quelle | Verzeichnisbaum + Release-Ledger | `docs/AI_AUDITLOG.md` |
| Pflege | Generator `build-report-index.mjs` | Generator `audit-index.mjs` |
| Charakter | eingefrorene 01A-Baseline + explizites Accounting | abgeleitete Sicht, deterministisch |

Die Systeme wurden **nicht** zusammengelegt. Sie wurden in Übereinstimmung gebracht: der
Release-Index wurde neu erzeugt, der Audit-Index blieb unverändert in seiner Rolle.

## 5. Drift-Behebung

`build-report-index.mjs --write` neu ausgeführt: **342 Drift-Einträge → 0**. Der Vorgang ist
deterministisch — zwei Läufe ergeben byte-identische Ausgabe
(`sha256 e3d9abbd…`). `REPORT_INDEX.md` wurde mitgeschrieben.

## 6. Eine belegte Referenz-Ausnahme

Nach der Regeneration meldete der Referenz-Validator einen Befund, der zuvor von der
Index-Baseline verdeckt war: `docs/reports/27-11-JM-DEMO-EXIT-01-EXECUTION_LOG.md`, genannt im
01A-Ausführungslog, das den Befund selbst dokumentiert.

Geprüft: `git log --all --full-history` → **0 Refs**. Die Datei hat nie existiert. Die Ausnahme
wurde **einzeln** und mit Evidenz in `REFERENCE_EXCEPTIONS` eingetragen, nicht automatisch
erzeugt. Ein erster Einfügeversuch landete in der falschen Liste (`FOREIGN_REPOSITORIES`) und
wurde korrigiert.

## 7. Zukünftige Reports ohne doppelte Pflege — geprüft, nicht umgesetzt

Das Problem: ein neuer Report muss heute in **zwei** Systemen erscheinen — als Log-Eintrag
(Audit) und als Accounting-Eintrag (Release-Governance).

| Option | Wirkung | Bewertung |
|---|---|---|
| A — ein Befehl `governance:sync` | führt `audit-index`, `build-report-index --write` und beide Validatoren nacheinander aus | **empfohlen**: ein Einstiegspunkt, keine neue Abhängigkeit, beide Systeme behalten ihre Quelle |
| B — Audit-Generator schreibt das Accounting | `audit-index.mjs` erzeugt die Accounting-Einträge mit | verlockend, aber der Audit-Generator würde damit die Release-Baseline verändern; Vermischung der Verantwortlichkeiten |
| C — Pre-Commit-Hook korrigiert automatisch | Hook schreibt den Index neu | abgelehnt: Schreiben im Hook verdeckt Fehler und erzeugt Commits mit unbeabsichtigten Änderungen |

**Nicht umgesetzt.** Empfehlung: Option A als eigener, freigabepflichtiger Schritt; der Hook
soll bei fehlendem Accounting die auszuführende Zeile nennen, statt zu schreiben.

## 8. Ergebnis

| Prüfung | Vorher | Nachher |
|---|---|---|
| `release:verify` | 4/5 | **5/5 PASS** |
| Report-Index-Regressionen | 22 | **0** |
| Index-Drift | 342 | **0** |
| Referenz-Integrität | PASS | **PASS** |
| `audit:check` | PASS | **PASS** |
| Determinismus | — | **PASS** (`e3d9abbd…`) |
| Version | `2.12.3` | `2.12.3` |
| `package-lock.json`, `CHANGELOG.md`, `RELEASES.json` | unverändert | **unverändert** |
| Neuer Tag | keiner | **keiner** |

## 9. Grenzen

- Die Accounting-Liste wächst mit jedem neuen Report. Sie ist explizit und damit absichtlich
  pflegeintensiv; Option A (§ 7) verringert den Aufwand, beseitigt ihn nicht.
- `unclassified reports: 27` bleibt bestehen. Das ist eine Aussage über Reports ohne
  Klassifikation, nicht über fehlende Zuordnung; sie zu ändern wäre eine inhaltliche Bewertung
  und nicht Teil dieses Auftrags.
- Der Referenz-Validator liest Arbeitsdateien, nicht den Index. Eine ungestagte Änderung kann
  das Ergebnis beeinflussen.
- Das Audit-Gate bleibt lokal und umgehbar (keine serverseitige Durchsetzung).

## 10. Ursache der Ledger-Nachwirkung (geklärt)

Der Report-Index speichert je Report das Feld `lastCommit` — den letzten Commit, der die
Datei berührt hat. Daraus folgt zwingend:

- Wird der Index im **selben** Commit wie die Reports committet, verweist er auf den Commit
  davor. Nach dem Commit meldet der Validator „serialized index differs from regenerated index".
- Wird der Content-Commit per `--amend` neu geschrieben, verschieben sich die `lastCommit`-Werte
  erneut — der Index ist wieder veraltet. Genau das ist beim ersten Abschluss passiert.

**Verbindliches Verfahren:**

1. Alle inhaltlichen Änderungen committen (Reports, Log).
2. **Danach** `build-report-index.mjs --write` ausführen.
3. Der Index wird in einem **eigenen Commit** committet, der keinen Report anfasst. Dadurch
   bleiben die aufgezeichneten `lastCommit`-Werte gültig.
4. `release:verify` nach diesem Commit prüfen: 5/5.

Nachweis: mit diesem Verfahren `release:verify` **5/5 PASS** bei sauberem Worktree. Der
Index-Commit berührt ausschließlich `REPORT_INDEX.json` und `REPORT_INDEX.md` und damit keinen
Report — nur so bleiben die aufgezeichneten `lastCommit`-Werte gültig.

Bewusst ohne Commit-Kennung: der Nachweis wird bei jeder Report-Änderung neu erbracht und eine
eingetragene Kennung wäre sofort wieder veraltet. Maßgeblich ist der jeweils letzte Commit der
Release-Branch, nicht eine hier zitierte Kennung.

## 11. Nicht ausgeführt

Keine Versionsänderung, kein neuer Tag, keine pauschale Baseline-Erweiterung, keine erfundene
Zuordnung, keine Änderung an `RELEASES.json`, keine Orchestra-Änderung, kein Push, kein Merge.
