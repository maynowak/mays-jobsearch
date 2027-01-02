# MAYS-HR-DATA-WORKSPACE-02-ACCEPTANCE-RECOVERY-01

## Ergebnis

**MISSION:** `MAYS-HR-DATA-WORKSPACE-02-ACCEPTANCE-RECOVERY-01`
**STATUS:** `READY_FOR_OWNER_DECISION`
**BASELINE:** `feature/agent-jm-hr-workspace-settings-01 @ 9764ff423bb1807519837b3d3be97de515f96d6f`
**WORKTREE:** Lokale Änderungen erhalten; nichts verworfen. Branch-HEAD und `origin/feature/agent-jm-hr-workspace-settings-01` entsprechen weiterhin der Baseline. Kein Commit/Push.
**SCOPE:** Nur Testklassifikation, Baselinevergleich und Kommunikations-Privacy-Analyse. Keine Produktänderung.

Der gezielte Vergleich weist **keine neue Workspace-Regression** nach. Mehrere bestehende Fehler reproduzieren sich auf dem unveränderten Baseline-SHA. Der vollständige Lauf wurde nicht abgeschlossen; deshalb gibt es keinen Suite-PASS und die Ursache des gesamten Suite-Timeouts bleibt `UNKNOWN`. Die Kommunikationsvorschau zeigt ausgewählte Template-Inhalte und Platzhalter derzeit direkt; ihre Privacy-by-default-Regel braucht eine Owner-Entscheidung.

## 1. Ausgangszustand und Schutz

- `git status --short --branch`, `git rev-parse HEAD`, `git branch --show-current` und der Remote-Ref wurden vor den Prüfungen abgefragt.
- Branch: `feature/agent-jm-hr-workspace-settings-01`; lokaler HEAD und Remote-Ref: `9764ff423bb1807519837b3d3be97de515f96d6f`.
- Vorhandene Änderungen blieben unangetastet: Auditindex/-log, HR-MOCEF-Schema/Typen/Validator, HR-Komponenten, Workspace-Tests, E2E-Test und die bestehende DEV-02-Ausführungsdatei. Keine Änderungen wurden zurückgesetzt oder überschrieben.
- Baselinevergleich: separater, detached Git-Clone unter `/tmp/opencode/mays-hr-acceptance-git-baseline-9764`, exakt auf `9764ff4…`; dieselbe installierte `node_modules`-Installation wurde schreibgeschützt im Sinn der Testnutzung referenziert. Der aktive Worktree wurde nicht für den Baselinecheckout verwendet.
- Mehrere ältere Vite-Prozesse liefen schon vor der Recovery im HR-Worktree. Sie wurden nicht beendet. Das ist Kontext, aber kein Beweis für die Ursache eines Testfehlers.

## 2. Testinventar

| Prüfart | Tatsächlich beobachtet |
|---|---|
| Paketbefehl | `npm test` ist `vitest run`; die zuvor verwendete Form `npm test -- --run` ergibt `vitest run --run`. |
| Framework | Vitest `4.1.12` (aus CLI-Ausgabe). |
| Statische Testinventur current | `npx vitest list --staticParse --staticParseConcurrency=2 --json=/tmp/opencode/mays-hr-acceptance-test-inventory-static.json`: 4.306 gelistete Tests in 396 Testdateien. |
| Statische Baselineinventur | Derselbe `vitest list`-Befehl im Baseline-Clone: 4.302 gelistete Tests in 395 Testdateien. Die Differenz von 4 Fällen liegt in den uncommitted Workspace-Teständerungen (3 Adaptertests plus 1 Navigationstest). Das ist eine Inventur, kein ausgeführter Testlauf. |
| Voller Paketlauf | `npm test -- --run` erreichte beim 300-s-Toollimit keine Endzusammenfassung. Daher sind für diesen Lauf Gesamtzahl, endgültige Pass-/Fail-/Skip-Zahlen und vollständige Fehlerliste **nicht verfügbar**. Timeout ist kein PASS. |
| Längerer serieller Lauf | `npx vitest run --maxWorkers=1 --reporter=default --reporter=json --outputFile=/tmp/opencode/mays-hr-acceptance-current-full.json` endete ebenfalls am 600-s-Toollimit. Bis dahin hatten 64 Testdateien eine Zusammenfassungszeile mit insgesamt 1.142 Testfällen: 1.130 PASS, 6 FAIL, 6 SKIPPED. Das ist nur der beobachtete Zwischenstand; mindestens ein weiterer Testdateilauf war noch offen, es gab keine Gesamtsuite-Zusammenfassung und die Datei für JSON-Output wurde wegen des Abbruchs nicht geschrieben. |
| Gezielt betroffene Dateien | Gleicher 12-Dateien-Befehl lief auf Baseline in 129,77 s und current in 136,68 s. Baseline: 108 Fälle, 103 PASS/5 FAIL. Current: 108 Fälle, 102 PASS/6 FAIL. Der eine Unterschied wurde anschließend isoliert auf Baseline und current reproduziert und ist deshalb kein neuer Fehler. |

**Gezielter Vergleichsbefehl (beide Trees, gleicher Befehl):**

```text
npx vitest run --maxWorkers=1 tests/release-management/report-index.test.mjs src/components/DashboardV2.careerSummaryEndToEnd.test.tsx src/components/ApplicationsSection.stress.test.tsx src/components/MocefCockpitContract.test.tsx src/components/MocefSessionContinuity.test.tsx src/jobApplicationHandoff.test.tsx src/components/ApplicationsSelectionConsistency.acceptance.test.tsx src/components/MocefCockpitNavigation.test.tsx src/components/MocefWorkspacePresentationContract.test.tsx src/ManualSearchProfiles.authRace.test.tsx src/ManualSearchProfiles.integration.test.tsx src/App.mocefNavigation.test.tsx
```

## 3. Fehlerklassifikation und Baselinevergleich

| Fehler/Test | Baseline | Current | Klassifikation | Beobachtung |
|---|---:|---:|---|---|
| `tests/release-management/report-index.test.mjs` — committed index sync | FAIL | FAIL | `BASELINE_FAILURE` | In beiden Trees identischer `SHA EVIDENCE: FAIL — evidence hash mismatch`; der Test scheitert vor dem erwarteten `drift: none`. Kein Workspace-Code beteiligt. |
| `DashboardV2.careerSummaryEndToEnd.test.tsx` — Statusübergabe erwartet `rejected`, erhält `all` | FAIL | FAIL | `BASELINE_FAILURE` | Gleiche Assertion und gleicher tatsächlicher Filterwert in beiden Trees. |
| `MocefCockpitContract.test.tsx` — Heading `Contract Engineer` fehlt | FAIL | FAIL | `BASELINE_FAILURE` | Gleiche fehlende Heading-Assertion im Career/MOCEF-Test. |
| `MocefCockpitNavigation.test.tsx` — History-Restore erwartet `First Job` | FAIL | FAIL | `BASELINE_FAILURE` | Gleiches fehlendes Heading im Career/MOCEF-Navigationstest. |
| `ManualSearchProfiles.integration.test.tsx` — `restores manual profiles…` | FAIL, 5-s-Testtimeout | FAIL, 5-s-Testtimeout | `BASELINE_FAILURE` | Im 12-Dateien-Lauf auf beiden Trees reproduziert. |
| `ManualSearchProfiles.integration.test.tsx` — `hands the profile to the existing search path…` | FAIL, 5-s-Testtimeout bei isoliertem Lauf | FAIL, 5-s-Testtimeout bei isoliertem Lauf | `BASELINE_FAILURE` | Isoliert derselbe `-t`-Befehl auf Baseline und current; Laufdauer 6,95 s bzw. 7,50 s, einschließlich Vitest-Start/Shutdown. Im aggregierten Baseline-Lauf war dieser Fall nicht fehlgeschlagen; isolierter Vergleich klärt die Klassifikation. |
| Weitere Fehler aus dem früheren parallelen 300-s-Lauf (`ApplicationsSection.stress`, `MocefSessionContinuity`, `jobApplicationHandoff`, `ApplicationsSelectionConsistency`, `MocefWorkspacePresentationContract`, `ManualSearchProfiles.authRace`, `App.mocefNavigation`) | In gezieltem seriellen Baseline-Lauf PASS | In gezieltem seriellen current-Lauf PASS | `UNKNOWN` für den früheren parallelen Fehler; keine Regression nachgewiesen | Der frühere Lauf und der serielle Lauf sind unterschiedliche Ausführungsprofile. Ohne gleich konfigurierte Wiederholung wird das nicht als `FLAKY` oder `ENVIRONMENT` behauptet. |
| Vollsuite-Timeout am Toollimit | Kein kompletter Baseline-Vollsuite-Lauf | Wiederholter Tooltimeout bei 300 s und 600 s | `UNKNOWN` | Keine Endzusammenfassung, keine isolierte Ursache. Die statische Inventur umfasst 4.306 current-Fälle; der 600-s-Lauf meldete bis zum Abbruch 1.142 Fälle aus 64 Dateien. |

**Regression Assessment:** In der exakt verglichenen 12-Dateien-Auswahl gibt es keine `NEW_REGRESSION`. Die gezielten roten Fälle sind in der Baseline nachgewiesen. Die HR-Änderungen betreffen Shell-Snapshots und HR-Daten; die reproduzierten roten Tests liegen in Release-Index-, Career-Dashboard-, MOCEF- und ManualSearch-Bereichen. Der Baselinevergleich belegt, dass die konkreten Fehler schon auf dem Baseline-SHA vorkommen; er beweist nicht, dass die Änderungen unter allen Parallel-/Gesamtsuite-Bedingungen wirkungsfrei sind.

**Reproduktionsnachweise:**

- Baseline und current: identische 12-Dateien-Auswahl, `--maxWorkers=1`; Laufzeiten und Resultate siehe oben.
- Baseline und current, isolierter ManualSearch-Fall: `npx vitest run --maxWorkers=1 src/ManualSearchProfiles.integration.test.tsx -t 'hands the profile to the existing search path with exactly one /api/jobs request'`; beide scheitern mit Vitests Default-Testtimeout 5.000 ms.
- `vitest list --staticParse` lief erfolgreich, klassifiziert aber keine Testergebnisse und ersetzt keinen Testlauf.
- Kein Remediation-Patch erstellt. Die bestehende Freigaberegel wird eingehalten: keine Reparatur fremder Tests ohne separaten Auftrag.

## 4. Kommunikationsvorschau — Datenfluss und Klassifikation

### Datenfluss

1. `HrCommunicationWorkspace` erzeugt lokalisierte statische Templates und synthetische Demo-Werte. Die auswählbaren Vorlagen umfassen Applicant- und Internal-Kommunikation; alle Entwürfe werden lokal in `draftsByTemplate` im React-State gehalten.
2. Betreff, Nachrichtentext und Platzhalterwerte sind editierbar. Der Kommunikationssnapshot sendet über `onSnapshotChange` alle sieben Vorlagen mit ihren Inhalten und Werten an `HrWorkspaceShell`, nicht nur die gerade ausgewählte Vorlage.
3. `HrWorkspaceShell` hält diesen Snapshot im React-State und erstellt daraus `HR-COM`-Datasets. Wenn Werte oder Inhalte editiert wurden oder Platzhalter befüllt sind, wird die Sensitivität auf `personal` gesetzt; das ist ein Hinweislabel, keine Zugriffssperre oder Redaktion.
4. Im Data Workspace ist die Dataset-Auswahl eine bewusste UI-Aktion. Danach sind standardmäßig alle `includedFields` des Datensatzes ausgewählt; die Preview rendert den jeweiligen Inhalt direkt. Ein Einblenden-/Freigabe-Gate für Kommunikationstext oder Platzhalter existiert nicht.
5. Es wurde in den betrachteten Komponenten kein Logger, API-Aufruf oder Speicherpfad gefunden. Die Kommunikationskomponente besitzt jedoch separat eine explizite Clipboard-Kopieraktion; dies ist keine Data-Workspace-Übertragung.
6. Beim Wechsel zu Career wird der HR-Bereich im DOM versteckt und inert gesetzt, aber die Shell bleibt gemountet. React-State und Auswahl bleiben bis zum Verlassen/Unmount bestehen und sind beim Zurückwechseln wieder verfügbar. Ein Reload baut die React-State-Instanz neu auf; es gibt für diese HR-Snapshots keinen localStorage-/sessionStorage-Schreibpfad.

### Feldklassifikation

| Felder / Inhalte | Klasse | Begründung |
|---|---|---|
| Template-ID, Applicant/Internal-Kategorie, sprach-/templatebasierte Herkunft | `PUBLIC_TEMPLATE` oder `INTERNAL_CONTENT` | Struktur/Labels sind generisch; die interne Vorlage bleibt als HR-Inhalt nicht automatisch öffentlich. |
| Unveränderte Betreff-/Body-Vorlagen mit `{{placeholder}}`-Tokens | `INTERNAL_CONTENT` | Generische Vorlage, aber Applicant-/HR-Prozessdetails und interne Kommunikation; keine Freigabe als public angenommen. |
| Editierter Betreff/Body, freie `missingItems`, `status`, `nextStep`, `deadline` | `UNKNOWN` bis geprüft; häufig `INTERNAL_CONTENT`, ggf. `PERSONAL_DATA`/`SENSITIVE_CONTENT` | Freitext kann Kandidatenbezug, Auswahlstatus, Fristen, Dokumentanforderungen oder vertrauliche HR-Information enthalten. Keine zuverlässige automatische Erkennung. |
| `candidateName`, `contactName` | `PERSONAL_DATA` | Direkte Namensangaben. |
| `interviewDate`, `interviewTime`, `status`, `nextStep`, `missingItems`, `deadline` | `PERSONAL_DATA` oder `SENSITIVE_CONTENT`, kontextabhängig | In einem Kandidaten-/Recruiting-Datensatz verknüpfbar; Status, angeforderte Unterlagen und Fristen können besonders vertrauliche Prozessinformationen enthalten. |
| `roleTitle`, `companyName` | `INTERNAL_CONTENT`; kontextabhängig `PERSONAL_DATA` | Für sich genommen oft keine personenbezogene Angabe, mit Kandidat/Interview verknüpft aber Teil eines personenbezogenen Kommunikationsdatensatzes. |
| Nicht zuverlässig klassifizierbarer freier Text | `UNKNOWN` | Ohne redaktionelle Prüfung nicht als unbedenklich einzuordnen. |

### Vorschlag: Privacy-by-default

**Empfehlung: Option B — Inhalte zunächst maskieren und je Datensatz/konkretem Inhalt lokal freigeben.**

- Standardansicht zeigt Kategorie, Herkunft, Sensitivitätslabel und Feldnamen; Betreff, Body und Platzhalterwerte sind maskiert.
- Pro konkretem Kommunikationsdatensatz gibt es eine ausdrückliche lokale „Inhalt anzeigen“-Aktion. Die Aktion öffnet keine Exportfreigabe und löst keine externe Weitergabe aus.
- Offenlegung nach Möglichkeit an die konkret gewählten Felder binden, nicht pauschal alle HR-COM-Templates im Snapshot zeigen.
- Offenlegung beim Deselect/Clear, Wechsel des Datensatzes, Wechsel HR↔Career und Reload wieder schließen; State bleibt flüchtig und in-memory.
- Keine Nutzerinhalte in Logs, Telemetrie, Testausgaben oder Screenshots. Tests verwenden synthetische Marker.
- Späterer MOCEF-Export benötigt weiterhin eine getrennte, ausdrückliche Policy/Bestätigung. Ein lokales Anzeigen darf keine Exportfreigabe bedeuten.

| Option | Datenschutz | Bedienbarkeit | Implementierungsaufwand | Testbarkeit | Späterer MOCEF-Export |
|---|---|---|---|---|---|
| **A — alle Kommunikationsinhalte maskieren** | Höchster Schutz gegen versehentliche Offenlegung; auch harmlose Inhalte bleiben verborgen. | Niedrig; Inhalt kann in dieser Vorschau nicht kontrolliert werden. | Niedrig. | Einfach, klarer Default: kein Betreff/Body/Wert im Preview-DOM. | Keine implizite Wirkung; Export müsste separat gestaltet werden. |
| **B — zunächst maskieren, einzeln lokal freigeben** | Hoch; explizite Sichtbarkeit, aber weiterhin Risiko, wenn jemand Inhalte bewusst am Bildschirm offenlegt. | Hoch; gezielte Prüfung möglich. | Mittel; Offenlegungszustand und Reset-Lebenszyklus nötig. | Gut; DOM-/Maskierungs-, Reveal-, Clear-, Navigation- und Reload-Tests sind deterministisch. | Reveal bleibt strikt getrennt von Export und darf keinen Export-Boolean setzen. |
| **C — nur geprüfte, nicht personenbezogene Inhalte direkt anzeigen** | Potenziell gut, aber nur mit definiertem Prüf-/Klassifikationsverfahren; freie Texte und Statusfelder sind nicht automatisch sicher. | Mittel; sichere Basistexte sofort sichtbar, sonst eingeschränkt. | Hoch, wenn Edits neu geprüft/klassifiziert werden müssen. | Schwieriger; Grenzfälle und Review-Provenienz brauchen klare Regeln. | Könnte eine Allowlist/Review-Provenienz informieren, ersetzt aber keine Exportfreigabe. |

Option B passt zur bestehenden lokalen React-State-Architektur und benötigt weder Backend noch Persistenz. **Nicht implementiert**; Owner/Privacy muss entscheiden.

### Privacy-Testdesign (synthetische Daten, noch nicht implementiert)

1. Unveränderte Applicant-Vorlage: Metadaten sichtbar, Inhalt nach gewählter Policy maskiert; Reveal nur nach Aktion.
2. Editierter Betreff und Body mit synthetischem Marker: beim Deselect/Reselect nicht versehentlich als freigegebene Sichtbarkeit erhalten.
3. Platzhalter `candidateName` mit synthetischem Marker: kein Marker in maskiertem DOM; nach Reveal nur im ausgewählten Datensatz.
4. Befüllte personenbezogene Platzhalter `candidateName` und `contactName`: Sensitivität `personal`; beide Inhalte nicht default-visible.
5. Leere/fehlende Inhalte: keine leere Offenlegungsaktion bzw. korrekter leerer Zustand, keine `undefined`-Werte.
6. Wechsel zwischen zwei Kommunikationsdatensätzen: Reveal-Zustand von A wird nicht auf B übertragen.
7. Wechsel Kommunikation → Data Workspace → Kommunikation: gemäß Policy bleibt der Entwurf in-memory; Reveal-Zustand ist zurückgesetzt oder bleibt nach expliziter Ownerregel geschlossen.
8. Wechsel HR → Career → HR: Career zeigt keinen HR-Text; bei Rückkehr gelten explizite Re-Disclosure-Regeln. Im aktuellen Code ist HR versteckt/inert, aber weiterhin gemountet.
9. Clear selection: Dataset-Inhalte und Offenlegung verschwinden aus dem sichtbaren Preview.
10. Reload: Kommunikationsentwürfe, Auswahl und Offenlegung werden nicht aus Browser Storage rekonstruiert; keine lokalen Inhalte in URL, Logs oder Netzwerkanfragen.
11. Keine `/api`-/externen Requests und keine Storage-Schreibvorgänge durch Reveal/Hide/Clear.
12. Screenshots/Testlogs enthalten ausschließlich synthetische Marker oder maskierte Kommunikation.

## 5. Screenshots und Evidence

- Screenshots liegen weiterhin nur unter `/tmp/opencode/jm-hr-workspace-isolation-acceptance-01/`; sie wurden nicht in Git übernommen.
- Visuell überprüfte Beispiele: `data-workspace-en-1440.png`, `data-workspace-selected-process-en-1440.png` und `communication-validation-en-1440.png`.
- Die geprüften Bilder enthalten synthetische Werte, darunter „Synthetic Data Analyst“, „Synthetic Candidate“, „Example Studio Demo Ltd.“ und „Jordan Sample (Synthetic)“. Keine Echtdaten sind darin erkennbar.
- Die Screenshots belegen den damaligen lokalen Stand (Footer mit Branch und kurzer SHA `9764ff4`), sind aber temporäre Testartefakte und kein dauerhafter Git-Abnahmenachweis. Nicht veröffentlicht/committet.

## 6. Qualitätsgates und Abnahmestatus

- Der vorherige DEV-02-Stand meldete 138 fokussierte HR/MOCEF-Tests PASS, Build PASS, Responsive Browser-E2E PASS, Audit-Check PASS und Diff-Check PASS. Diese Recovery hat keine Produktdatei geändert; die 138 wurden daher nicht erneut ausgeführt.
- In dieser Recovery liefen die statische Inventur, der gezielte Baselinevergleich und die isolierten Reproduktionen. Kein voller Suite-PASS.
- Nach Bericht-/Index-/Auditlog-Eintrag: `npm run audit:check` PASS (934 Indexeinträge, 886 mit Report, 0 Orphan Reports, 0 neue Findings); `git diff --check` PASS.
- Nach der Recovery weiterhin: Branch `feature/agent-jm-hr-workspace-settings-01`, HEAD und Remote-Ref unverändert bei `9764ff423bb1807519837b3d3be97de515f96d6f`. Die bereits vorhandenen Produktänderungen bleiben uncommitted; in dieser Recovery wurde keine Produktdatei editiert.
- **Abnahme:** `READY_FOR_OWNER_DECISION`, nicht `READY_FOR_OWNER_ACCEPTANCE`: Vollsuite weiterhin ohne vollständigen Abschluss; Privacy-Default für Kommunikationsinhalte offen.

## 7. Empfohlener nächster Schritt

Owner/Privacy entscheidet zwischen A/B/C; Empfehlung ist B mit default-maskierten Inhalten und expliziter, flüchtiger lokaler Offenlegung. Danach nur bei Freigabe einen separaten, minimalen UI-/Test-Task erstellen. Testverantwortliche können die Vollsuite separat reproduzierbar untersuchen; die sechs konkret verglichenen Fehler benötigen keine HR-Workspace-Reparatur, da sie auf der Baseline ebenfalls scheitern. Keine fremden Tests, MOCEF/Career-Flows oder Workspace-Funktionen im Rahmen dieses Recovery-Auftrags ändern.
