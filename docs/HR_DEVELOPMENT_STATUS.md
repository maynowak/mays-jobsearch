# HR-Arbeitsbereich — Entwicklungsstatus

**Status:** `IMPLEMENTED_LOCAL` — nicht gemergt, nicht in Production, Preview/Production `NOT_TESTED`  
**Stand:** 2026-12-27  
**Production-Baseline:** `5ad627eaaf4287553759372afe8165bd567e2f36` (`v2.17.5`)  
**HR-Branch:** `resume/jm-hr-workspace-isolation-acceptance-01` → Remote `feature/agent-jm-hr-workspace-settings-01` at `f2ebccf7b85d58b1ddbdf439a22e2862c18aee63`  
**Abstand zur Production-Baseline:** `5ad627e` ist Merge-Base; HR ist `0` behind / `44` ahead. Frühere HR-Arbeitsbasis: `87efaad58150e737ddde74d75df2c23e55bc6fe9`.  
**HR-Worktree:** `worktrees/jm-hr-workspace-isolation-acceptance-01` (read-only referenziert; für diese Wave-B-Dokumentation nicht verändert).  
**Boundary:** Dieses Dokument beschreibt ausschließlich den Entwicklungsstand. Es ändert keine HR-Implementierung, keinen Runtime-Code, keine Arbeitsbereichs-/Consent-/RIS-Verträge und keine HR-Tests. Es ist keine Produkt- oder Sicherheitsfreigabe.

Der HR-Arbeitsbereich ist **keine Funktion des Production-Stands 2.17.5**. Er erscheint nicht als allgemein verfügbare Bedienfunktion im Benutzerhandbuch. Die HR-Arbeit ist ein ungemergter, lokaler Entwicklungsstand mit synthetischer Browser-Akzeptanz; sie ist weder Preview- noch Production-verifiziert und nicht unabhängig freigegeben.

## 1. Was lokal umgesetzt ist

Laut HR-Branch-Berichten umfasst der lokale Entwicklungsstand einen separaten HR-Workspace-Modus mit isolierter Career-/HR-Umschaltung, lokalem In-Memory-Zustand und einer Reihe von HR-Arbeitsmodulen:

- Workspace-Umschalter `CAREER` / `HR` mit sicherem Fallback auf `CAREER`, Zurücksetzen bei Identitätswechsel und Schutz vor gleichzeitig sichtbaren Career-Overlays im HR-Modus.
- HR-Shell und kompakte Navigation für Jobbeschreibung/Anforderungen, Prozesskonsistenz/Redundanzprüfung, Genehmigungsabläufe, Fristenanalyse, Interview-Assistenz/Agenda, Kommunikationsvorlagen mit lokalem Entwurf und ein Bureaucracy Dashboard.
- Alle Arbeitsdaten bleiben nach den vorhandenen HR-Berichten lokal/im Speicher; es wurden keine HR-API, keine neue Speicherung und keine externen HR-Anfragen eingeführt.
- Lokale DE/EN-Beschriftungen, Tastatur-/Fokus- und Responsive-Akzeptanz wurden im synthetischen Browser-Test geprüft.

Die lokale UI-/Modus-Umschaltung ist **keine Autorisierungsgrenze**. Sie ersetzt keine serverseitige Rechte-, Consent- oder Datenschutzprüfung.

## 2. Verifizierter lokaler Nachweis (aus HR-Berichten)

| Prüfung | Ergebnis laut aktuellem HR-Branchstand |
| --- | --- |
| Fokussierte HR-Tests | 25 Dateien / 189 Tests PASS (letzter HR-Bericht; Feature-Reconciliation) |
| Production-Build | PASS |
| Lokale Chromium-Akzeptanz | PASS bei 320/390/430/768/1024/1440 px, DE/EN, Tastatur/Fokus/Kontrast; keine zusätzlichen API-/Storage-/externen Anfragen |
| Frühere HR-Konsolidierung | 29 Dateien / 222 Tests PASS im damaligen Zwischenstand; die Zahlen sind kein Nachweis für einen Production-Stand |
| Dashboard-V2-Suite | 87/88 PASS; ein Timing-Fehler bleibt offen |
| Report-Index-Test | 29/30 PASS; ein geschützter Evidence-Hash-Mismatch bleibt offen und wurde nicht überschrieben |
| Manueller Screenreader | `NOT_RUN` |
| Volle serielle Repository-Suite | `NOT_VERIFIED` (Timeout/offene Abweichung; kein PASS behauptet) |
| Unabhängiges Review | `REVIEW_BLOCKED` — freie Modellkapazität ausgeschöpft, kein bezahlter Fallback; `REVIEW_UNVERIFIED` / `NOT_REVIEWED` |
| Preview-/Production-Test | `NOT_TESTED`; automatischer Preview-Status `UNKNOWN` |
| Merge/Release/Deployment | Nicht erfolgt; Branch nicht gemergt, nicht deployed |

**Frühere Ausführungsangaben:** Commander-Modell `openai/gpt-6-luna`, Ausführung `NATIVE_UNMANAGED` (keine MAYS-Managed-Task/Workflow/Mission-Ausführung); `ALLOW_EXTRA_BILLING=false`, kein bezahlter Fallback. Modelle einzelner nativer Subagents waren teilweise `MODEL_UNVERIFIED`/`UNKNOWN`. Diese Angaben dokumentieren die Herkunft der HR-Evidenz und sind kein Beleg für eine Freigabe.

## 3. Bewusste Grenzen und offene Punkte

- **Keine Production-Verfügbarkeit:** Der Live-Production-Bundle-Nachweis enthält keinen HR-Arbeitsbereich; der Branch ist nicht gemergt. Eine HR-Bedienungsanleitung oder Production-Screenshots werden hier nicht behauptet.
- **Kein Sicherheits-/Datenschutz-Review:** Der HR-Modus verwendet lokale, synthetische Daten; die Isolierung wurde browserbasiert geprüft, ist aber kein Server-Autorisierungs- oder Datenschutzvertrag. Es gibt keine Aussage zu echten HR-/Bewerberdaten, Aufbewahrung, Löschung oder Rechteprüfung.
- **Keine neuen Verträge:** Kein HR-MOCEF-Schema, kein HR-API, keine neue Persistenz und keine RIS-/AWS-/Cognito-/Terraform-Änderung wurden durch den HR-Branch freigegeben. Die MOCEF-Reuse-Untersuchung war Discovery-only.
- **Offene Qualitätstüren:** Der Timing-Fehler in Dashboard V2, der Evidence-Hash-Mismatch, die nicht verifizierte volle Suite, der fehlende manuelle Screenreader-Lauf und das blockierte unabhängige Review bleiben vor einer etwaigen Integration zu schließen.
- **Keine stillschweigende Veröffentlichung:** Jede Integration in `main`, Preview-/Production-Veröffentlichung oder Ableitung von Benutzeranleitungen benötigt eine separate Owner-/Review-/Release-Entscheidung.

## 4. Quellen und Referenzen

Die HR-Evidenz liegt ausschließlich auf dem HR-Branch/Worktree und ist nicht Teil des Production-Repository-Stands `5ad627e`:

- `docs/reports/JM-HR-WORKSPACE-SETTINGS-01-FINAL-ACCEPTANCE.md`
- `docs/reports/JM-HR-WORKSPACE-ISOLATION-ACCEPTANCE-01-EXECUTION_LOG.md`
- `docs/reports/MAYS-HR-INTELLIGENCE-CONSOLIDATION-ORCHESTRA-03-FINAL-REPORT.md`
- `docs/reports/MAYS-HR-INTELLIGENCE-UX-POLISH-01-P5-P6-ACCEPTANCE-REGRESSION-EXECUTION-LOG.md`
- weitere HR-Berichte unter `docs/reports/` des HR-Branches.

Aktueller, für dieses Dokument maßgeblicher Produktions- und Dokumentationsstand: siehe [README](../README.md), [Benutzerhandbuch](USER_GUIDE.md) und [MOCEF-/Career-Architektur](architecture/career-intelligence/README.md).
