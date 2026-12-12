# MAYS-AUDIT-REPORTING-RELEASE-01 — Audit-, Reporting- und Quality-Gate-System

| Feld | Wert |
|---|---|
| Release-ID | `MAYS-AUDIT-REPORTING-RELEASE-01` |
| Release-Branch | `release/audit-reporting-01` (beide Repositories) |
| Basis | Mays-Jobsearch `main` = `d520435f`; mays-opencode-agents `main` = `3276e65` |
| Stand | Mays-Jobsearch `e4059e7c`; mays-opencode-agents `806f4de` (vor dem Abschluss dieses Reports) |
| Datum | 2026-12-11 |
| Status | Vorbereitet, lokal geprüft, **nicht veröffentlicht** |

---

## 1. Executive Summary

Das Release führt ein repositoryübergreifendes Audit-, Reporting- und Quality-Gate-System ein,
das aus drei ineinandergreifenden Teilen besteht: einem **Log** als Aufzeichnung, einem daraus
**generierten Index** als Übersicht und einem **Gate**, das neue Arbeit ohne Eintrag und Report
abweist. Beide Repositories erhalten denselben Vertrag und dieselben Vorlagen; die Ausprägung
unterscheidet sich dort, wo die Repositories unterschiedlich sind.

Der Reporting-Anteil wurde **isoliert** aus den bestehenden Governance-Branches übernommen. Die
Orchestra-Entwicklung — Task Commander, Guard V2, Plugin-Installation, Permissions,
Modellrouting, Cap-Dimensionierung und `subagent_depth` — ist **nicht** Teil dieses Releases und
in beiden Branches unverändert.

Ergebnis der Vorbereitung: alle Pflicht-Gates lokal bestanden, ein im Review gefundener
Datenschutz-Blocker geschlossen, drei Findings als dokumentierte Einschränkung offen. Der
Release ist bereit für die Eigentümerfreigabe; Push, PR, Merge und Tag sind nicht erfolgt.

**Kernaussage, die nicht abgeschwächt werden darf:** Die Gates sind lokal ausgeführt und belegt,
**nicht** serverseitig erzwungen. Ein lokaler Hook ist kein nicht umgehbares Quality Gate.

---

## 2. Ausgangssituation

Vor dem Release bestanden in Mays-Jobsearch 702 Reports und ein Audit-Log, dessen Einträge nicht
vollständig mit den Reports verknüpft waren. Der Index war manuell gepflegt, wodurch Verweise
drifteten. Ein Pre-Commit-Gate existierte nicht. Im Agenten-Repository existierten Vertrag und
Validator bereits, aber ohne Vorlagen-Spiegelung und ohne durchsetzbares Gate.

Zusätzlich war ein in einer früheren Sitzung eingebrachter Hook strukturell defekt (`{` … `fi`),
sodass Commits im Release-Worktree gescheitert wären.

---

## 3. Architektur des Audit-Systems

| Komponente | Mays-Jobsearch | mays-opencode-agents |
|---|---|---|
| Aufzeichnung | `docs/AI_AUDITLOG.md` | `AI_AUDITLOG.md` |
| Übersicht | `docs/AI_AUDITINDEX.md` (generiert) | `AI_AUDITINDEX.md` (gepflegt) |
| Generator | `scripts/audit-index.mjs` | — |
| Validator | `scripts/audit-index.mjs --check` | `scripts/check-audit.mjs` |
| Baseline | `docs/audit-baseline.json` (leer) | — (keine Ausnahmen) |
| Vorlagen | `docs/templates/` | `docs/templates/` (Quelle) |
| Gate | `scripts/git-hooks/pre-commit` | `scripts/git-hooks/pre-commit` |
| Vertrag | `AGENTS.md`, `docs/DEVELOPMENT_WORKFLOW.md` | `docs/AUDIT_CONTRACT.md` (als Instruction geladen) |
| Scaffolding | — | `scripts/new-report.mjs` |

Die Vorlagen sind zwischen beiden Repositories **byte-identisch**; der Agenten-Validator prüft
die Hashes der Produktkopien gegen die Quelle.

---

## 4. Audit-Dreieck: Log — Index — Gate

1. **Log** ist die primäre Aufzeichnung. Es ist handgeschrieben und enthält Aussagen, Ergebnisse
   und Verweise. Es wird nicht generiert.
2. **Index** ist ausschließlich abgeleitet. Er wird deterministisch aus Log und Reportverzeichnis
   erzeugt; zwei Läufe ergeben byte-identische Ausgabe.
3. **Gate** verweigert einen Commit, wenn neue Arbeit ohne Eintrag oder ohne neuen Report
   entsteht, wenn der Index neue Befunde meldet, oder wenn die Baseline ohne ausdrückliche
   Freigabe erweitert wird.

Die drei Teile sind so entkoppelt, dass ein Fehler in einem den anderen nicht stillschweigend
aushebelt: der Generator liest das Log, das Gate ruft den Generator, und der Validator prüft die
Vorlagen gegen die Quelle.

---

## 5. Historische Konsolidierung

Die Konsolidierung hatte drei Aufgaben: Duplikate zusammenführen, Verweise eindeutig zuordnen,
Lücken transparent erklären.

- **Duplikate:** 6 Titel-Gruppen mit Mehrfachblöcken wurden zusammengeführt (737 → 730 Blöcke).
  Identische Zeilen wurden dedupliziert, unterschiedliche vollständig behalten.
- **Verweise:** Zuordnung ausschließlich über exakte Namensgleichheit oder belegte
  Eltern-/Unteraufgaben-Beziehung. Namensähnlichkeit wurde **verworfen**, weil sie nachweislich
  falsche Tasks verknüpft hätte.
- **Lücken:** 50 Einträge ohne Report wurden als `- Log: NOT_LINKED` mit Pflichtbegründung
  erklärt, nicht stillschweigend übergangen.

**Integritätsnachweis:** Die Zusammenführung wurde gegen eine Sicherung vor dem Merge geprüft.
Ergebnis: 6 von 6 Gruppen enthalten die vollständige Vereinigung ihrer Vorgänger; 0 vollständig
verlorene Zeileninhalte; 0 unvollständige Einzelblöcke; 38 entfernte Zeilen sind ausschließlich
identische Dubletten. Verfahren und Grenzen: `docs/AUDIT_LOG_INTEGRITY-01.md`. Die Sicherung liegt
außerhalb beider Repositories (`~/backups/audit-evidence/`, `0400`, SHA-256 `fdfb3f42…`) und wird
nicht veröffentlicht.

---

## 6. Vorher-/Nachher-Kennzahlen

| Kennzahl | Vorher | Nachher |
|---|---:|---:|
| Log-Blöcke (Mays-Jobsearch) | 737 | 735 (730 nach Zusammenführung + 5 Release-Einträge) |
| Einträge mit Report | 685 | 687 |
| Verknüpfte Reports | 702 | 707 |
| Verwaiste Reports | 0 | 0 |
| `NOT_LINKED` erklärt | 48 | 50 (alle mit Begründung) |
| Baseline-Befunde | 0 | 0 |
| Index-Generierung | manuell | deterministisch, `--check` im Gate |
| Log-Blöcke (Agenten) | 20 | 24 |
| Indizierte Reports (Agenten) | 14 | 17 |

Hinweis zur Zählweise: Log-Blöcke werden über die Eintragsüberschriften gezählt; die frühere
Angabe „729" stammt aus einem anderen Parser und ist mit dieser Zahl nicht direkt vergleichbar.

---

## 7. Reporting-Vertrag

Der Vertrag ist in beiden Repositories gleich aufgebaut und in `docs/templates/` verankert:

- **16 Pflichtpunkte** je Report, unabhängig davon, ob es sich um einen Subagenten-Report oder
  einen Ausführungs-Log handelt.
- **Read-only-Agenten** liefern ebenfalls einen strukturierten Report, erhalten aber **keine**
  zusätzliche Schreibberechtigung; der Commander persistiert den Text.
- **Ablage:** Reports unter `docs/reports/` beziehungsweise `reports/`, Index-Zeile verpflichtend.
- **Zugriff:** Subagenten editieren Log und Index nicht parallel; der Commander konsolidiert.
- **Wiederherstellung:** Chatverlauf ist keine Wiederherstellungsquelle; nur ein committeter
  Checkpoint zählt.

Im Agenten-Repository ist der Vertrag als `instructions`-Eintrag geladen und damit in jeder
Sitzung wirksam. In Mays-Jobsearch ist er als verbindlicher Abschnitt in `AGENTS.md` und
`docs/DEVELOPMENT_WORKFLOW.md` verankert.

---

## 8. Repository-Integration

**Mays-Jobsearch** (23 Dateien im Release-Diff, keine Produktdatei):

- `scripts/audit-index.mjs` — Generator, `--check`, `--update-baseline`
- `scripts/git-hooks/pre-commit` — Gate
- `docs/templates/` — beide Vorlagen
- `docs/AI_AUDITLOG.md`, `docs/AI_AUDITINDEX.md`, `docs/audit-baseline.json`
- `AGENTS.md`, `docs/DEVELOPMENT_WORKFLOW.md` — verbindliche Abschnitte
- `package.json` — `audit:index`, `audit:check`
- Dokumentation: `AUDIT_REDACTION-01`, `AUDIT_ENFORCEMENT-01`, `AUDIT_LOG_INTEGRITY-01`

**mays-opencode-agents** (24 Dateien, keine `.opencode`-Änderung außer der `instructions`-Zeile):

- `docs/AUDIT_CONTRACT.md` — als Instruction geladen
- `docs/templates/` — Quelle der Vorlagen
- `scripts/check-audit.mjs`, `scripts/new-report.mjs`, `scripts/git-hooks/pre-commit`
- `AI_AUDITLOG.md`, `AI_AUDITINDEX.md`, `reports/`
- `package.json` — `audit:check`, `check`, `report:new`

Nicht enthalten: Guard-Plugin, Task Commander, Permissions, Modellrouting, Cap-Werte,
`subagent_depth` (bleibt 1), Produktcode.

---

## 9. Quality Gates

| Gate | Ergebnis |
|---|---|
| Audit-Index-Generierung | PASS |
| Deterministische Re-Generierung | PASS — zwei Läufe, identischer SHA-256 |
| Referenzintegrität | PASS — 707 verknüpfte Reports, 0 tote Verweise |
| Duplikaterkennung | PASS — 0 doppelte Titel |
| Orphan-Erkennung | PASS — 0 verwaiste Reports |
| Baseline-Prüfung | PASS — 0 bekannte, 0 neue Befunde |
| Template-Konsistenz | PASS — byte-identisch zwischen den Release-Branches |
| Pre-Commit-Gate (beide) | PASS — `sh -n` und Laufzeit |
| `git diff --check` | PASS — beide Repositories |
| Agenten-Validator / Drift | PASS — 18 Agenten, Definitionen deckungsgleich |
| PR-Klassifikations-Gate | PASS — Block validiert mit dem Gate des Repositories |
| `npm run release:verify` (Repository-Validator) | **4/5** — Report-Index rot: 22 offene Zuordnungen (18 Reports, 4 SHA-Token); auf `main` ebenfalls rot (Drift, 0 Regressionen) — siehe `RELEASE-01F-GOVERNANCE-INTEGRATION.md` |
| Regressionstests, Produkt-Build | **nicht ausgeführt** — keine Produktdatei geändert; Begründung in § 13 |

---

## 10. Positive und negative Acceptance

Tatsächlich ausgeführt, mit beobachteten Exit-Codes:

| Fall | Erwartung | Mays-Jobsearch | Agenten-Repo |
|---|---|---|---|
| Code ohne Audit-Eintrag | blockiert | `exit=1` | `exit=1` |
| Skript unter `scripts/` ohne Report | blockiert | `exit=1` | `exit=1` |
| Report ohne Log-Eintrag | blockiert | `exit=1` | Befund |
| Ungültiger Report-Verweis | blockiert | Befund `dead-ref` | Befund |
| `NOT_LINKED` ohne Begründung | blockiert | Befund | n. a. |
| Verwaister Report | blockiert | Befund `orphan` | Befund |
| Baseline ohne Freigabe | blockiert | `exit=1` | n. a. |
| Baseline mit Freigabe | erlaubt | `exit=0` | n. a. |
| Fehlender Prüfer | blockiert | `exit=1` | `exit=1` |
| **Geänderter** (nicht neuer) Report + Code | blockiert | `exit=1` | — |
| Neuer Report + Code | erlaubt | `exit=0` | — |
| Zwei tote Pfade auf einer Zeile | 2 Befunde | `dead-ref` ×2 | — |
| Positiver vollständiger Lifecycle | PASS | `exit=0` | `exit=0` |

Nachträglich gehärtet: ein **geänderter** Report erfüllte das Gate zuvor; jetzt zählt nur ein neu
hinzugefügter. Die Pfadabdeckung wurde auf `.github/workflows/`, `index.html`, `vite.config.ts`,
`tsconfig*`, `opencode.json` sowie `bin/`, `state/`, `tests/`, `package.json` erweitert.

---

## 11. Independent Review

| Feld | Wert |
|---|---|
| Rolle / Modell | `reviewer-01` / `claude-haiku-5-5`, Provider `opencode-go` |
| Session | `ses_d9addeaedffeGxSnZzwnf6YFnP` |
| Commander | `deepseek-v4.1-flash`, Provider `opencode-go` |
| Nachweis | Runtime-Metadaten der Session |

Zwei Runden. Die erste Runde (`ses_d9b4f5500ffedhGruMT7d3PoXf`) fand sechs HIGH-Findings; die
zweite prüfte die Korrekturen und meldete einen **Blocker**: eine zweite AWS-Konto-ID, die die
erste Redaktionsrunde als Zeitstempel fehlklassifiziert hatte, sowie fünf weitere übersehene
Identifikator-Kategorien. Alle sind ersetzt; die Nachsuche über das Log ergibt 0 Treffer.

Abschluss je Finding: H1, H2, H4, H5, A, C, D **geschlossen**; H3, H6, B **teilweise geschlossen
und dokumentiert** (§ 13).

---

## 12. Release-Impact

Grundlage: `docs/release-management/RELEASES.md` (Impact-Klassen, Aggregation).

| Repository | Impact | Begründung |
|---|---|---|
| Mays-Jobsearch | **NONE** | siehe unten |
| mays-opencode-agents | **NONE** | keine Release-Governance, kein auslieferbares Artefakt |

**Mays-Jobsearch — warum NONE und nicht PATCH:**

1. **Kein Artefakt ändert sich.** Keine Datei unter `src/`, `api/`, `vercel.json`, keine
   Build-Konfiguration, keine Abhängigkeit. Das erzeugte Bundle und die Functions sind
   unverändert gegenüber 2.12.3.
2. **Kein Laufzeitverhalten, keine Schnittstelle, kein Datenfluss.** Keine Route, kein Vertrag,
   keine Privacy-Oberfläche.
3. **Die neuen npm-Skripte werden nicht gebaut und nicht ausgeliefert.** `npm run build` bleibt
   `tsc -b && vite build`; die Audit-Skripte sind Entwicklerwerkzeug.
4. **Die behobenen Defekte betrafen nie ausgelieferten Code.** Behoben wurden interner Generator,
   interner Hook und die Dokumentation — Werkzeuge, die kein Nutzer erreicht.
5. **Keine Klasse passt besser.** PATCH verlangt eine Fehlerbehebung am Produkt; MINOR eine neue
   nutzerseitige Funktion; MAJOR einen Vertragsbruch. Nichts davon trifft zu.
6. **Die Policy koppelt `NONE` an „Changelog nicht erforderlich".** Eine Changelog-Zeile würde
   eine Produktversion behaupten, deren Artefakt mit der Vorgängerversion identisch ist — das
   widerspräche der Versions-/Changelog-Konsistenzprüfung des Repositories.

**Konsequenz:** keine neue Versionsnummer, kein Tag, Version bleibt `2.12.3`. Die PR-Klassifikation
lautet `NONE` mit `Changelog requirement: not required`. Es wurde **keine** Versionsnummer
erfunden.

Zum Agenten-Repository: Es besitzt keine Release-Governance (kein `CHANGELOG.md`, kein Tag, keine
`release-management`-Skripte) und keine auslieferbare Schnittstelle. Eine Version wird nicht
vergeben; `1.0.0` bleibt unverändert.

---

## 13. Bekannte Einschränkungen

**Nicht behoben, bewusst dokumentiert:**

1. **Keine serverseitige Durchsetzung.** Kein CI-Job und kein Pflicht-Status-Check führt den
   Audit-Check aus. Im Agenten-Repository ist Branch-Protection im Tarif nicht verfügbar (`403`).
   `--no-verify` umgeht den Hook; `core.hooksPath` ist nur lokal gesetzt, ein frischer Klon hat
   keinen aktiven Hook. Details: `docs/AUDIT_ENFORCEMENT-01.md`.
2. **Merge-Ausnahme.** Bei laufendem Merge überspringt der Jobsearch-Hook die Prüfung.
3. **`NOT_LINKED` ist selbstausgestellt.** Die Begründung ist Pflicht, aber frei formulierbar.
4. **`feature/agent-*` ohne Inhaltsprüfung.** Der Pfad akzeptiert jeden neuen Report ohne
   Task-ID- oder Inhaltsprüfung.
5. **Index-Check liest den Arbeitsbaum**, nicht den gestagten Blob.
6. **Rebase-Verhalten unbelegt.** Es ist nicht nachgewiesen, dass jeder Rebase-Commit den Hook
   durchläuft.
7. **Identifikatoren außerhalb des Release-Diffs.** `docs/BRANDING.md` und mehrere Reports
   enthalten dieselben Kategorien; sie sind nicht angefasst. Die Liste in
   `docs/AUDIT_REDACTION-01.md` ist eine Stichprobe, keine Vollinventur.
8. **`subagent_depth: 2`** in Mays-Jobsearch `opencode.json` — Bestand auf `main`
   (`04a5d9a5`), nicht Teil dieses Releases, aber Konfigurationsdrift.
9. **Orchestra-Findings bleiben offen** (aus dem ursprünglichen Auftrag, nicht als behoben
   klassifiziert): H-b Permission-Grenzen delegierter Spezialagenten, H-c Guard-Bereitstellung für
   linked Worktrees, M-c Integrität von Allowlist und Modellkatalog, M-d Schutz sensibler Dateien
   über alternative Tools, M-e Shell-Verkettung, fehlender echter Runtime-Ablehnungsnachweis,
   Cap-Dimensionierung, `AGENTS.md`-Konfigurationsdrift, Free-Tier-Modellzuordnungen, vollständige
   native Task-Loop-Acceptance.
10. **Keine Produkt-Regressionstests ausgeführt.** Begründung: keine Datei unter `src/`, `api/`
    oder in der Build-Konfiguration wurde geändert; ein Build hätte dieselbe Eingabe wie `main`.
    Das ist eine begründete Nichtausführung, kein bestandener Test.

11. **Ledger-Abstimmung offen.** Der Report-Index des Release-Managements kennt 689 Reports,
    das Audit-System 706. Die 17 in diesem Branch hinzugefügten Reports und 4 Commit-Kennungen
    sind dort nicht verbucht (`regressions=22`). Eine Ledger-Aktualisierung löst alle 22; sie ist
    bewusst nicht Teil dieses Branches, weil der Ledger unverändert bleiben soll.

**Release-Relevanz:** Keine der Einschränkungen blockiert dieses Release. Keine Release-Komponente
hängt von den Orchestra-Findings ab. Die fehlende serverseitige Durchsetzung ist eine
Eigenschaft des gelieferten Systems, keine Auslassung — sie ist im Report und in der Dokumentation
ausdrücklich benannt und darf nicht als „nicht umgehbar" dargestellt werden.

---

## 14. Rollback

**Vor dem Merge:** Es genügt, die lokalen Branches zu verwerfen. `main` ist unberührt; es wurde
nichts gepusht.

```
git branch -D release/audit-reporting-01        # je Repository
git worktree remove <worktree>                  # optional
```

**Nach einem Merge (falls freigegeben):**

1. `git revert -m 1 <merge-commit>` auf `main` — der Release bringt keine Produktdatei mit, der
   Revert ist konfliktfrei zu erwarten.
2. Lokal `git config --unset core.hooksPath`, um das Gate zu deaktivieren.
3. **Deployment beachten:** jeder Push auf `main` erzeugt eine Vercel-Deployment. Ein Revert löst
   ebenfalls eine aus. Die Deployment-Identität (Build-SHA im Footer) muss zur erwarteten Version
   passen.
4. **Kein** Force-Push, **keine** History-Umschreibung, **kein** Branch-Löschen ohne Freigabe.

**Daten:** Es werden keine Daten migriert und keine Daten gelöscht. Rollback ist rein
repository-seitig.

---

## 15. Offene Folgeaufgaben

| # | Aufgabe | Bezug |
|---|---|---|
| 1 | CI-Job `audit` mit `npm run audit:check`, als Pflicht-Check im Ruleset | § 13.1 |
| 2 | `required_approving_review_count` ≥ 1, falls unabhängiges Review erzwungen werden soll | § 13.1 |
| 3 | Server-Gate für das Agenten-Repository (Tarif-/Sichtbarkeitsentscheidung) | § 13.1 |
| 4 | Rückintegration der Reporting-Fixes in die Governance-Branches | § 8 |
| 5 | Redaktion der übrigen Dateien mit denselben Identifikator-Kategorien | § 13.7 |
| 6 | `subagent_depth: 2` in Mays-Jobsearch prüfen | § 13.8 |
| 7 | `feature/agent-*`-Pfad um Task-ID-Prüfung ergänzen | § 13.4 |
| 8 | Orchestra-Findings H-b, H-c, M-c, M-d, M-e und die übrigen aus § 13.9 | separater Auftrag |

**Rückintegration — Plan, nicht ausgeführt.** Die Release-Branches werden **nicht** in die
Governance-Branches gemerged; das würde deren Orchestra-Stand überschreiben. Stattdessen werden die
Reporting-Pfade einzeln übernommen und dort committet:

```
# Mays-Jobsearch, in feature/agent-jm-audit-governance-quality-gate-01
git checkout release/audit-reporting-01 -- \
  scripts/audit-index.mjs scripts/git-hooks/ docs/templates/ \
  docs/AI_AUDITINDEX.md docs/audit-baseline.json \
  docs/AUDIT_REDACTION-01.md docs/AUDIT_ENFORCEMENT-01.md docs/AUDIT_LOG_INTEGRITY-01.md

# mays-opencode-agents, in feature/oc-tui-consolidation-01
git checkout release/audit-reporting-01 -- \
  scripts/check-audit.mjs scripts/new-report.mjs scripts/git-hooks/ \
  docs/AUDIT_CONTRACT.md docs/templates/
```

Ausgenommen bleiben bewusst: `opencode.jsonc` (dort `subagent_depth: 2` erhalten),
`.opencode/agents/`, Guard-Plugin, Permissions. Log und Index werden dort **nicht** überschrieben,
sondern um je einen Eintrag ergänzt.

---

## 16. Finaler Release-Status

**MAYS AUDIT & REPORTING SYSTEM — READY FOR CONTROLLED GOVERNANCE INTEGRATION**

Alle Pflicht-Gates wurden tatsächlich ausgeführt und sind bestanden; der im Review gefundene
Blocker ist geschlossen; die verbleibenden Findings sind klassifiziert und dokumentiert; der
Release-Impact ist je Repository bestimmt; PR-Texte, Changelog-Entscheidung, Rollback und
Integrationsreihenfolge liegen vor.

**Nicht released.** Push, PR-Erstellung, Merge, Tag und Deployment sind ausdrücklich nicht
erfolgt und bleiben Eigentümerentscheidung.

**Bedingung der Freigabe:** Der Eigentümer muss zur Kenntnis nehmen, dass das Audit-Gate lokal und
umgehbar ist (§ 13.1) — das ist die einzige Einschränkung, die den Charakter des gelieferten
Systems betrifft, und sie ist nicht durch Code, sondern nur durch Server-Infrastruktur zu beheben.

**Zwei Bedingungen der Integration:**

1. **Ledger-Abstimmung** (§ 13.11). `release:verify` bleibt bis dahin bei 4/5; der Report-Index
   ist auch auf `main` rot. Die Aktualisierung ist ein eigener, freigabepflichtiger Schritt.
2. **Kenntnisnahme der lokalen Durchsetzung** (§ 13.1). Das Audit-Gate ist nicht serverseitig
   erzwungen; das ist nur durch Server-Infrastruktur behebbar, die nicht beauftragt war.

Der Branch ist damit **integrationsfähig unter Kontrolle**, aber **nicht merge-fertig ohne die
Ledger-Abstimmung**.
