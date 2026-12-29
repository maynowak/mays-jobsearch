# HR-Arbeitsbereich — Entwicklungsstatus

**Status:** `IMPLEMENTED_LOCAL` — Draft-PR #186 offen und blockiert; nicht gemergt, keine HR-Funktion in Production; Preview-Build vorhanden, Preview-/Production-Funktionsakzeptanz `NOT_TESTED`
**Stand:** 2026-12-29 (UTC)
**Production-Baseline:** `5ad627eaaf4287553759372afe8165bd567e2f36` (`main`, `v2.17.5`)
**HR-Branch:** `feature/agent-jm-hr-workspace-settings-01` → Remote `origin/feature/agent-jm-hr-workspace-settings-01` at `e482d049c12dd5f622dafc66e2f53d157b989454` (lokaler Arbeitsbranch `resume/jm-hr-workspace-isolation-acceptance-01`)
**Abstand zur Production-Baseline:** `5ad627e` ist Merge-Base; `0` behind / `60` ahead (`60` Commits, `144` Dateien, `+24,876 / −30`)
**PR:** [#186](https://github.com/maynowak/mays-jobsearch/pull/186) — `OPEN`, `Draft`, `mergeable: MERGEABLE`, `mergeStateStatus: BLOCKED`; 0 Reviews/Approve, keine Labels; aktualisiert `2026-12-29T09:31:58Z`
**HR-Worktree:** `worktrees/jm-hr-workspace-isolation-acceptance-01` (nur referenziert; Dokumentationsänderung in Wave C verändert keine HR-Implementierung)
**Boundary:** Dieses Dokument beschreibt ausschließlich den Entwicklungsstand. Es ändert keine HR-Implementierung, keinen Runtime-Code, keine Arbeitsbereichs-/Consent-/RIS-Verträge und keine HR-Tests. Es ist keine Produkt-, Sicherheits- oder Release-Freigabe.

Der HR-Arbeitsbereich ist **keine Funktion des Production-Stands 2.17.5**. Er erscheint nicht als allgemein verfügbare Bedienfunktion im Benutzerhandbuch. Die HR-Arbeit ist ein ungemergter Entwicklungsstand mit lokaler synthetischer Browser-Akzeptanz; Preview-/Production-Funktionsakzeptanz und unabhängiges Review stehen aus.

## 1. Was lokal umgesetzt ist

Laut HR-Branch-Berichten umfasst der Entwicklungsstand einen separaten HR-Workspace-Modus mit isolierter Career-/HR-Umschaltung, lokalem In-Memory-Zustand und einer Reihe von HR-Arbeitsmodulen:

- Workspace-Umschalter `CAREER` / `HR` mit sicherem Fallback auf `CAREER`, Zurücksetzen bei Identitätswechsel und Schutz vor gleichzeitig sichtbaren Career-Overlays im HR-Modus.
- HR-Shell und kompakte Navigation für Jobbeschreibung/Anforderungen, Prozesskonsistenz/Redundanzprüfung, Genehmigungsabläufe, Fristenanalyse, Interview-Assistenz/Agenda, Kommunikationsvorlagen mit lokalem Entwurf und ein Bureaucracy Dashboard.
- Alle Arbeitsdaten bleiben nach den vorhandenen HR-Berichten lokal/im Speicher; es wurden keine HR-API, keine neue Speicherung und keine externen HR-Anfragen eingeführt.
- Lokale DE/EN-Beschriftungen, Tastatur-/Fokus- und Responsive-Akzeptanz wurden im synthetischen Browser-Test geprüft.

Die lokale UI-/Modus-Umschaltung ist **keine Autorisierungsgrenze**. Sie ersetzt keine serverseitige Rechte-, Consent- oder Datenschutzprüfung.

## 2. Verifizierter Stand am PR-Head `e482d049`

| Prüfung | Ergebnis (Evidenzstand 2026-12-29) |
| --- | --- |
| Fokussierte HR-/MOCEF-/Audit-/Komponenten-Ziele | **627 Tests PASS** in 4 gezielten Vitest-Läufen (`64` Dateiaufrufe, `58` eindeutige Dateien); kein Ersatz für die volle Repository-Suite |
| Production-Build | **PASS** |
| HR-Browser-Akzeptanz (synthetisch) | **PASS** bei 320/390/430/768/1024/1440 px, DE/EN, Tastatur/Fokus; lokaler synthetischer Lauf ohne echte HR-Daten |
| `npm run audit:check` | **PASS** |
| API-Syntaxprüfung `node --check api/**/*.mjs` | **PASS** (keine API-Änderung durch HR; Regressionsprüfung) |
| Volle Repository-Suite auf dem PR-Head | **FAIL** — CI-Workflowschritt `Run tests` (`npm test -- --run`): `399` Dateien = `395` passed + `1` failed + `3` skipped; `4,634` Tests = `4,628` passed + `1` failed + `5` skipped; Dauer `308.46 s`; einziger Fehler: `tests/release-management/report-index.test.mjs` → `real repository integration` → `committed index is in sync with the repository and validates PASS` (`SHA EVIDENCE: FAIL — evidence hash mismatch (generated index is not trusted)`; actual `bba8…` vs trusted `39df…` im CI-Log) |
| CodeQL Analysis (`javascript-typescript`) | **FAIL / BLOCKED** — Job `52490626378` / `162387584772` scheiterte im vorgelagerten Schritt `Run tests`; `Perform CodeQL Analysis` wurde übersprungen. Kein CodeQL-Sicherheitsbefund und kein Sicherheitsurteil; der Fehler ist kein bestätigter Code-Security-Fund |
| Consent regression gate | **PASS** — Run `52490626291`, Job `162387583977` (`1m44s`) |
| PR release classification | **FAIL** — `release impact UNCLASSIFIED — classification unresolved (blocks the gate)` und `changelog entry for PR #186 is missing (required by the classification)`; Klassifikation/Changelog/Version sind eine menschliche Review-/Owner-Entscheidung und wurden nicht selbst vergeben |
| Vercel Preview Deployments | **PASS** (Vercel-Checks für Preview; kein Production-Deployment). Preview-/Production-Funktionsakzeptanz bleibt `NOT_TESTED` |
| Manueller Screenreader | `NOT_RUN` |
| Unabhängiges Review / Merge | **NOT_REVIEWED / REVIEW_BLOCKED** — keine Approvals am PR, kein unabhängiges Review abgeschlossen; **kein Merge, kein Release, kein Production-Deployment** |

**Hinweis zur Abgrenzung:** `FULL_SUITE_PASS` wird für `e482d049` ausdrücklich **nicht** behauptet: Der CI-Lauf hat die volle Suite ausgeführt und ist an genau einem Report-Index-Test gescheitert. Die fokussierten HR-Tests (627 PASS) belegen die HR-Funktionsakzeptanz, ersetzen aber nicht die volle Suite. Es werden keine Testzahlen aus verschiedenen Läufen kombiniert.

## 3. Bewusste Grenzen und offene Punkte

- **Keine Production-Verfügbarkeit:** Der HR-Arbeitsbereich ist nicht gemergt und nicht in Production. Preview-Builds sind keine Production-Freigabe.
- **Kein Sicherheits-/Datenschutz-Review:** Der HR-Modus verwendet lokale, synthetische Daten; die Isolierung wurde browserbasiert geprüft, ist aber kein Server-Autorisierungs- oder Datenschutzvertrag. Es gibt keine Aussage zu echten HR-/Bewerberdaten, Aufbewahrung, Löschung oder Rechteprüfung.
- **Keine neuen Verträge:** Kein HR-MOCEF-Schema, keine HR-API, keine neue Persistenz und keine RIS-/AWS-/Cognito-/Terraform-Änderung wurden durch den HR-Branch freigegeben. Die MOCEF-Reuse-Untersuchung war Discovery-only.
- **Gate-Remediation Report-Index:** Die minimale technische Korrektur ist nicht das Ändern einer Testerwartung, sondern das kontrollierte Neugenerieren von `REPORT_INDEX` und der zugehörigen SHA-Evidenz mit explizit dokumentierter Accept-Entscheidung (z. B. `node scripts/release-management/build-report-index.mjs --write --accept-evidence "<Reason>"`) nach Owner-/Review-Prüfung; anschließend müssen volle Suite und CodeQL erneut laufen. Das ist ein separater Gate-Schritt und nicht in dieser Dokumentationswelle umgesetzt.
- **Release-Klassifikation:** `UNCLASSIFIED` sowie fehlender Changelog-Eintrag bleiben offen, bis ein menschlicher Reviewer/Owner die Impact-/Changelog-/Version-Entscheidung trifft. Keine automatische Einstufung aus Dateinamen oder Commit-Text.
- **Keine stillschweigende Veröffentlichung:** Jede Integration in `main`, Preview-/Production-Veröffentlichung oder Ableitung von Benutzeranleitungen benötigt eine separate Owner-/Review-/Release-Entscheidung.

## 4. Quellen und Referenzen

Die HR-Evidenz liegt auf dem HR-Branch/Worktree und ist nicht Teil des Production-Repository-Stands `5ad627e`. Die folgenden Berichtsnamen sind daher ausschließlich branch-lokale Quellen des HR-Branches (dort unter dessen Berichtsverzeichnis) und keine Pfade dieses Docs-Branches:

- `JM-HR-WORKSPACE-SETTINGS-01-FINAL-ACCEPTANCE.md`
- `JM-HR-WORKSPACE-ISOLATION-ACCEPTANCE-01-EXECUTION_LOG.md`
- `MAYS-HR-INTELLIGENCE-CONSOLIDATION-ORCHESTRA-03-FINAL-REPORT.md`
- `MAYS-HR-INTELLIGENCE-UX-POLISH-01-P5-P6-ACCEPTANCE-REGRESSION-EXECUTION-LOG.md`
- `MAYS-JOBSEARCH-MAIN-CONSOLIDATION-02.md` (lokaler MVC-02-Bericht im HR-Worktree)
- weitere HR-Berichte im HR-Branch.

Aktueller, für dieses Dokument maßgeblicher Produktions- und Dokumentationsstand: siehe [README](../README.md), [Benutzerhandbuch](USER_GUIDE.md) und [MOCEF-/Career-Architektur](architecture/career-intelligence/README.md).
