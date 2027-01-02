# HR-Arbeitsbereich — Entwicklungsstatus

**Status:** `IMPLEMENTED_LOCAL` — Draft-PR #186 offen, nicht gemergt; keine HR-Funktion in Production; Preview-Build vorhanden, Preview-/Production-Funktionsakzeptanz `NOT_TESTED`; unabhängiges Review/Approval ausstehend
**Stand:** 2026-12-29 (UTC) — aktualisiert nach read-only PR-/Branch-Prüfung
**Production-Baseline:** `5ad627eaaf4287553759372afe8165bd567e2f36` (`main`, `v2.17.5`)
**HR-Branch:** `feature/agent-jm-hr-workspace-settings-01` → Remote `origin/feature/agent-jm-hr-workspace-settings-01` at `758b519c581d660a7d70dd8fffdf1ea690f388f5` (letzter Commit `release(hr): prepare 2.18.0 release metadata`; lokaler Arbeitsbranch `resume/jm-hr-workspace-isolation-acceptance-01` unverändert)
**Abstand zur Production-Baseline:** `5ad627e` ist Merge-Base; `0` behind / `64` ahead (`64` Commits, `150` Dateien, `+25,975 / −57`, `git rev-list --left-right --count`/`diff --stat` read-only)
**PR:** [#186](https://github.com/maynowak/mays-jobsearch/pull/186) — `OPEN`, `Draft`, `mergeable: MERGEABLE`, `mergeStateStatus: CLEAN`; 0 Reviews/Approve, keine Labels; aktualisiert `2026-12-29T14:17:31Z` (letzte read-only Sichtung)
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

## 2. Verifizierter Stand am aktuellen PR-Head `758b519c`

| Prüfung | Ergebnis (Evidenzstand 2026-12-29, read-only GitHub-/Git-Prüfung der Docs-Mission) |
| --- | --- |
| Fokussierte HR-/MOCEF-/Audit-/Komponenten-Ziele | Branch-Evidenz aus dem HR-Arbeitsstand bleibt referenziert; in dieser Docs-Mission **nicht neu ausgeführt** |
| Production-Build / lokale HR-Akzeptanz | Branch-Evidenz aus dem HR-Arbeitsstand bleibt referenziert; keine HR-Laufzeitprüfung in dieser Docs-Mission |
| GitHub `PR release classification` | **PASS** (sichtbarer aktueller Check, 44 s) |
| CodeQL Analysis (`javascript-typescript`) | **PASS** (sichtbarer Check, 8m50s) |
| CodeQL / Consent regression gate | **PASS** (sichtbare Checks) |
| Vercel Preview Deployments | **PASS** für Preview-Deployments; Preview-/Production-Funktionsakzeptanz bleibt `NOT_TESTED`; **kein** Production-Deployment durch diese Mission |
| Volle Repository-Suite | Kein neuer Vollsuite-Lauf in dieser Docs-Mission; frühere CI-/Branch-Evidenz bleibt historisch referenziert und wird nicht mit neuen Zahlen vermischt |
| Manueller Screenreader | `NOT_RUN` |
| Unabhängiges Review / Merge | **NOT_REVIEWED / REVIEW_BLOCKED** — 0 Reviews/Approvals am PR, kein unabhängiges Review abgeschlossen; **kein Merge, kein Release, kein Production-Deployment** |

**Historischer HR-CI-Stand `e482d049` (vor den Nachfolge-Commits `841a1840`, `65827e18`, `758b519c`):** Der damalige Lauf verzeichnete einen Report-Index-/SHA-Evidence-Fehler und eine offene Release-Klassifikation; diese Punkte sind keine aktuelle Aussage über `758b519c`, werden aber als datierte Evidenz nicht umgeschrieben. Die aktuelle PR-Head-Prüfung ist ausschließlich die read-only Sichtung oben; HR bleibt `IMPLEMENTED_LOCAL` und nicht production-verifiziert.

**Hinweis zur Abgrenzung:** Die HR-Evidenz liegt auf dem HR-Branch/Worktree; diese Docs-Mission hat den HR-Branch nicht verändert, nicht gemergt und keine HR-Implementierung geprüft. Es werden keine Testzahlen aus verschiedenen Läufen kombiniert.

## 3. Bewusste Grenzen und offene Punkte

- **Keine Production-Verfügbarkeit:** Der HR-Arbeitsbereich ist nicht gemergt und nicht in Production. Preview-Builds sind keine Production-Freigabe.
- **Kein Sicherheits-/Datenschutz-Review:** Der HR-Modus verwendet lokale, synthetische Daten; die Isolierung wurde browserbasiert geprüft, ist aber kein Server-Autorisierungs- oder Datenschutzvertrag. Es gibt keine Aussage zu echten HR-/Bewerberdaten, Aufbewahrung, Löschung oder Rechteprüfung.
- **Keine neuen Verträge:** Kein HR-MOCEF-Schema, keine HR-API, keine neue Persistenz und keine RIS-/AWS-/Cognito-/Terraform-Änderung wurden durch den HR-Branch freigegeben. Die MOCEF-Reuse-Untersuchung war Discovery-only.
- **Gate-Remediation Report-Index (historischer `e482d049`-Befund):** Der frühere Report-Index-/SHA-Evidence-Fehler und die damalige Gate-Empfehlung (`build-report-index.mjs --write --accept-evidence ...` nach Owner-/Review-Prüfung) sind datierte Evidenz des Vorstands `e482d049`; sie sind keine Aussage mehr über den aktuellen PR-Head `758b519c`. Die aktuelle read-only PR-Sichtung oben zeigt `PR release classification`, CodeQL/CodeQL Analysis, Consent und Vercel Preview PASS; eine eigene volle Suite wurde in dieser Dokumentationsrunde nicht ausgeführt und wird nicht als PASS behauptet.
- **Release-Klassifikation (historischer Kontext):** Am Stand `e482d049` waren Impact/Changelog offen; mit `758b519c` liegt der Release-Metadata-Commit vor und der sichtbare `PR release classification`-Check ist PASS. Die Owner-/Independent-Review-/Merge-Freigabe bleibt davon unberührt und ausstehend; keine automatische Freigabe.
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
