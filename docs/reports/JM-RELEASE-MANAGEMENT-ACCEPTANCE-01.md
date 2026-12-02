# JM-RELEASE-MANAGEMENT-ACCEPTANCE-01 — JM-47 (G05-D)

- **Task:** JM-47 · Modus `EXISTING_FEATURE_ACCEPTANCE` · Branch **`feature/jm-release-management-01`** (PR **#94**)
- **Quell-HEAD erwartet/bestätigt:** `9bb2b04` → Acceptance-Abschluss **`40f14f2`** (Commits: `ed1e2ff` JM-47-Fix, `3617117` Acceptance-Doku, `d6a4da9`/`184afbd`/`40f14f2` Index-/Doku-Fixed-Points; s. §7/§9)
- **Basis:** `origin/main` `9c5b3b8` · Version **2.2.0 unverändert** · kein Tag, kein Main-Merge, kein Deployment
- **Grundlage:** Release-Preflight JM-CONTROLLED-RELEASE-PREFLIGHT-01 (G05-C); PR #89–#96 nur lesend berücksichtigt
- **Status: `G05-D — RELEASE MANAGEMENT VERIFIED — READY FOR OWNER APPROVAL`**

## 1. Phase A — Preflight

| Prüfung | Ergebnis |
|---|---|
| `origin/main` | `9c5b3b8` unverändert ✓ |
| PR #94 HEAD | **`9bb2b04` = EXPECTED_HEAD** ✓, Draft, MERGEABLE; keine unerwarteten zwischenzeitlichen Änderungen (letzter Push `51a74c9..9bb2b04` = erwarteter Stand) |
| CI vor Acceptance | CodeQL **pass**, **„PR release classification" pass**, Vercel beider Projekte rate-limited (01.12.) |
| Worktrees/untracked | 18 bestehende Worktrees + fremde Clones unberührt; eigene Worktrees `relmgt-01` (Branch) und `relmgt-triple` (temporär, lokal) |
| Objektbasis | Ausgangs-Repo war **shallow/partial** (110/187 Heads) → `--unshallow` + vollständiger Head-Fetch; anschließend alle Validator-Läufe reproduzierbar (bekanntes Constraint, siehe `CI-GATE-PROPOSAL.md` „volle Historie, nur der Branch → FAIL") |
| JM-REL-01A…01H | Berichte + Tests + Module vollständig vorhanden (13 JM-REL-Auditlog-Einträge,10 Reports in `ACCOUNTED_REPORTS`) |

## 2. Phase B — Release-Management-Audit

| Komponente | Befehl/Evidenz | Ergebnis |
|---|---|---|
| Release-Policy | `docs/release-management/RELEASES.md` | Klassen NONE/PATCH/MINOR/MAJOR/UNCLASSIFIED, Highest-Impact-Aggregation, explizite PR-Notierung, forward-only-Tags, getrennte Freigabe-/Ausführungsgates ✓ |
| Versionsverwaltung | `npm run release:check` | `package.json` 2.2.0 strikt SemVer; Lock **beide** Felder 2.2.0; Footer-Reihenfolge ✓ |
| Release-Classifier | `check-pr-classification.mjs` | Gate lebt in `.github/workflows/release-classification.yml` (`fetch-depth: 0`); Negativtest (6 Pflichtfelder fehlen) → **Findings/Exit≠0** (fail-closed) ✓ |
| Release-Ledger | `RELEASES.json` | existiert noch **nicht** — korrekt vor der ersten Freigabe; Dry-Run liefert den geplanten Trace (Auditlog-Zeile + Candidate-Report-Pfad); Schema wird von den Tests geprüft ✓ |
| Changelog | `release:check` | 7 Release-Einträge newest-first (unverändert; C5/Phase-E-Einträge landen im Auditlog, nicht im Changelog); Coverage **10 PRs,6 covered,4 excepted,0 unresolved** ✓ |
| Report-Index | `validate-report-index` / Drift-Check | nach C5-Regeneration: **PASS — index in sync, no regressions**, Drift RC0 ✓ |
| Footer/Build-Metadaten | `release:metadata` | PASS; dynamisch: `version 2.2.0 · env development · sha 9bb2b04` ✓ |
| Dry Run | `prepare-release --help`/Läufe | read-only by default; `--write` im Git-Checkout **verweigert** („execution needs an explicit human approval") ✓ |
| Release-Gates | `release:readiness` + Demos | „proposed version is NOT an approved release"; UNCLASSIFIED → **BLOCKED (RC1, kein Versionsvorschlag)**; fehlende Pflichtfelder → **BLOCKED**; Freigaben aller drei PRs `pending` ✓ |
| Rollback | G05-C-Preflight | Production `9c5b3b8` → Deployments `7nviQNZ…`/`3k4VZVn…`, Basis `df1fe01` → `GXVGsTs…`/`BrrdddU…` ✓ |
| **Gesamt** | `npm run release:verify` | **PASS —5/5** (version, metadata, readiness, report index, reference integrity) |

Keine Mutationen durch die Prüfläufe (`git status` danach überall sauber; kein `RELEASES.json` erzeugt).

## 3. Phase C1 — Klassifikation der echten Kandidaten

| PR | Erwartung | Body (Gate) | Ergebnis |
|---|---|---|---|
| **#94** | eigenständig bestimmt | `Release impact: NONE`, JM-REL-03, Changelog *not required*, Approval pending | **NONE** — Bestätigung: reines Tooling/Doku/Tests, kein Produktcode → `Classifier RC=0`. Passt zur Policy-Definition `NONE` („Doku, interne Tests, reine Analyse"). |
| **#95** | MINOR | `MINOR` (JM-44) | **MINOR ✓** (`+ impact: MINOR`); Zielversion daraus: **2.3.0** |
| **#96** | PATCH | `PATCH` (JM-MAINTENANCE-01) | **PATCH ✓** (`+ impact: PATCH`) |
| **#95+#96** | MINOR | Aggregation `MINOR < MAJOR` | **MINOR → 2.3.0** (Dry Run bestätigt, s. §5) |

**Abweichungen (körperabhängig, Owner-Aktion, nicht änderbar in diesem Auftrag):**
1. `Task ID` von #95 (`JM-44 (…, G05-A)`) und #96 (`JM-MAINTENANCE-01 (JM-41/…, G05-B)`) verletzen die Task-ID-Regel `^[A-Za-z0-9][A-Za-z0-9._-]{2,64}$` ( Leerzeichen/Klammern ) → Gate-Finding. **Vor Aktivierung des Gates auf diesen PRs sind die beiden Body-Felder auf die schlanke ID zu kürzen** (Owner; PR-Körper werden hier nicht verändert).
2. #96 `Test evidence` ohne Kommando/Testpfad → Gate-Finding (Template: „Kommando oder Testpfad + Ergebnis") → gleiche Owner-Korrektur.
3. `report reference`/`changelog entry`-Findings beim Lauf **in #94s Tree** sind Artefakte (Datei/Entry liegen auf #95/#96-Branch) — im jeweiligen PR-Tree vorhanden; nicht gerügt.

## 4. Phase C2 — Versionskonsistenz

- `package.json` **2.2.0**; `package-lock.json` `version` **und** `packages[""].version` 2.2.0 ✓ (auf main, #94, #95, #96 — kein PR ändert Version/Lock).
- Ledger: `RELEASES.json` absent (s. §2) · Changelog: Einträge der drei PRs vorhanden bzw. auf deren Branches; Prüfung `coverage 0 unresolved` ✓; nach Merge sind die drei Einträge zu vereinen (Dry-Run-Plan: `2026-12-02 — Release 2.3.0` mit3 Bullets).
- Footer/Build: `buildInfo.ts` injiziert `__APP_VERSION__`/`__APP_COMMIT_SHA__` (kein hartcodiertes Version) ✓; dynamischer Check grün.
- **Aktuell2.2.0 unverändert · vorgeschlagen2.3.0 (MINOR)** — nur Vorschlag, `VERSION_CHANGE_ALLOWED=false` beachtet.

## 5. Phase C3 — Dry Run für 2.3.0 (read-only)

```
release: rel-2026-12-02 · date: 2026-12-02 · source commit: 9bb2b0409f76…
current version: 2.2.0 · pr impacts: #94 NONE, #95 MINOR, #96 PATCH
aggregate impact: MINOR → next version: 2.3.0
package.json + package-lock (beide Felder) → 2.3.0 (geplant)
changelog: Zeile „2026-12-02 — Release 2.3.0" mit3 Bullets (geplant)
footer: „Version 2.3.0 · development · feature/jm-release-management-01 · 9bb2b04"
trace: report=REL-2026-12-02-RELEASE-CANDIDATE.md (geplant, künftig unter docs/reports/)
trace: auditlog=… RELEASE-KANDIDAT: 2.2.0 → 2.3.0 (MINOR; #94 NONE, #95 MINOR, #96 PATCH) … Freigabe/Ausführung offen
mode: dry-run (no files modified)
```
- RC=0 · **keine Dateiänderung** (`git status` leer) · **kein** `RELEASES.json` erzeugt · kein Tag.
- **Offene Gates bleiben im Dry-Run bestehen:** `Freigabe/Ausführung offen` (alle Approval-Status `pending`), Vercel-Rate-Limit-Situation, echte Geräte-/Visuelle Abnahme (G05-C: PENDING), JM-42 WebKit.
- Fail-closed-Demos: `--pr 97:UNCLASSIFIED` → **RC1, „BLOCKED — … no version proposal"**; Body ohne Pflichtfelder → **6 Findings/RC1**.

## 6. Phase C4 — Kompatibilität #94 × #95 × #96

**Paarweise (`git merge-tree --write-tree --messages`, in-memory, read-only):**

| Paar | Konflikte | Auto-Merges (Auszug) |
|---|---|---|
| #94 × #95 | **2:** `docs/AI_AUDITLOG.md`, `docs/CHANGELOG.md` | `package.json`, alle E2E-/Report-Dateien |
| #94 × #96 | **2:** dieselben | `vercel.json` (#96), `package.json` (#94), AGENTS/Workflow-Doku |
| #95 × #96 | **2:** dieselben | `tests/e2e/profile-navbar-glass-01.mjs` (Bypass #95 + Vertrags-Assertions), alle übrigen |

**Triple (echter lokaler Integrationsworktree `relmgt-triple`, Basis #95, Merge #96 → Merge #94, nicht gepusht):**
- Union-Auflösung der zwei Dateien je Schritt (0 Marker restlich, **keine Duplikate**: G05-A/G05-B-Gruppenheader je1, #95/#96-Changelog-Einträge je1, #85-Backfill je1) — Merge-Commits `23bce04`, `9cfcb90`.
- Verifikation im Triple: `tsc` **0**, `npm run build` **PASS**, `release:check` **RC0** (9 Changelog-Einträge,14 PRs:10 covered/4 excepted/0 unresolved), `release:verify` nach JM-47-Fix: nur noch der **Integrations-Regenerationsschritt** (s. unten), Security-/Konten-/Consent-Verträge unberührt (nur Doku/Tests/Tooling).
- **Verbleibende Integrationsschritte für den Executor (erwartbar, kein Systemdefekt):** `release:index --write`, Eintragung der15 neuen Reports in `ACCOUNTED_REPORTS`, Referenz-Exception/ Klassifikation für1 Cross-Repo-RIS-SHA (`e95fe485…`, Objekt existiert nur im RIS-Repo → EXTERNAL_DEPENDENCY), Auflösung der30 „orphaned asset added" über die Index-Regeneration. **Ohne diese Schritte ist der Merge-Tree-Index rot — das ist die dokumentierte Post-Merge-Prozedur („Report-Index nach X regeneriert"), kein Regressionsbefund.**
- Paket-Schnittmengen geprüft: `package.json` (#94-Skripte, kein Doppelpfad), Lockfiles nur bei Versionsänderung (keine), `RELEASES.json`/`REPORT_INDEX.*` nur #94, `vercel.json` nur #96 → Deploy-Filter kollidiert mit niemandem.

## 7. Phase C5 — Gezielte Korrektur (ein nachgewiesener Defekt)

**Defekt:** `ENTRY_RE` (`lib/index-core.mjs`) erkennt nur die security-getestete Zeichenklasse; der **kommitierte Auditlog-Korpus enthält aber datumsgestützte Header außerhalb dieser Klasse** (`TASK/GROUP`, `TASK (G03)`, Freitext-IDs):
- **35 von302 Headern auf der eigenen Index-Basis unparsbar** (Index-Ergebnis267 Einträge), **64 von337 im Triple**;
- Folge: Referenzen/PR-Nennungen dieser Einträge still verloren → **live reproduzierter Falsch-Fund** „report without auditlog reference added“ für den G05-A-Konsolidierungsbericht (PR #95; Referenz existent im Checkpoint C1) + verzerrte `auditlogEntries`-Felder.

**Korrektur (minimal, Architektur erhalten):** Loose-Header-Fallback `LOOSE_RE` in `parseAuditlog` — sammelt Referenzen/PRs datumsgestützter Alt-Header weiter; `entryCount` und das Eintrags-Datumsfenster bleiben an wohlgeformte Einträge gebunden; **`ENTRY_RE` unverändert**, Space-Rejection-Security-Regression-Test unverändert grün, kein Gate abgeschwächt. Neuer Test `counts refs and PRs from loose date headers but not as entries` (entryCount=1 bei2 Loose+1 Valid). Index per belegtem `--write`-Pfad regeneriert.

**Commit `ed1e2ff`** (5 Dateien: `index-core.mjs`, `report-index.test.mjs`, `REPORT_INDEX.json/md`, Auditlog). Keine weiteren künstlichen Änderungen (alle übrigen Funde = Umgebung/Body/Post-Merge-Prozedur, dokumentiert).

## 8. Phase D — Group QA

| Prüfung | Ergebnis |
|---|---|
| Bestehende Release-Management-Tests | **206/206 grün** (8 Dateien; vorher205+1 Fehlschlag = der reproduzierte Defekt) |
| Klassifikationsregeln | #94 RC0 (NONE) · #95/#96 Impact bestätigt · UNCLASSIFIED/missing-Fields **BLOCKED** ✓ |
| Versionsermittlung | Dry Run **2.2.0 → 2.3.0 (MINOR)** deterministisch ✓ |
| Dry-Run-Integrität | keine Mutationen, kein Ledger, kein Tag ✓ (`git status` leer) |
| Changelog-Checker | `release:check` RC0 (8 Einträge, Coverage0 unresolved) ✓ |
| Release-Ledger | konsistent (vor der ersten Freigabe korrekt absent; Schema-Tests grün) ✓ |
| Reference Integrity | `release:references` **PASS** ✓ |
| Fehlende Freigabe | **BLOCKED** — strukturell: `--write` im Checkout verweigert, „released: false", Readiness „proposal only"; alle drei PR-Approvals `pending` ✓ |
| Fehlende Security-Evidenz | **nicht im Tool implementiert** (Gap, s. JM-48) — extern: CodeQL-Workflow läuft und ist grün |
| Fehlgeschlagene Deployment-Checks | **nicht im Tool implementiert** (Gap) — extern: Vercel-Checks auf `ed1e2ff` **beide Projekte pass** (Rate-Limit-Fenster durchlaufen) |
| Kompatibilität #94/#95/#96 | nachgewiesen (§6: Paar-Pairs + Triple mit Verifikation) |
| TypeScript und Build | `tsc -b` **0**, `npm run build` **PASS** (Branch und Triple) |
| Vollsuite (tatsächlich) | **212 Dateien grün/3 skip · 2409 Tests grün/5 skip · RC=0** (serial, post-fix; +1 = neuer Fix-Test) |
| CodeQL und CI | PR #94 @ `ed1e2ff`: **CodeQL pass** (inkl. `npm test` im Workflow, `fetch-depth: 0`), **PR release classification pass**, Vercel pass (beide Projekte), **`mergeable=MERGEABLE`, `mergeStateStatus=CLEAN`** |

**JM-48 — Unterscheidung PASS/SKIP/BLOCKED:** Release-System selbst unterscheidet sauber: Exit0/1/2 + ausgeschriebenes `BLOCKED` (Prepare) + „proposal only" (Readiness) + fail-closed bei fehlenden Feldern/UNCLASSIFIED. Vitest zählt SKIP sichtbar (5 Baseline). **Lücken (dokumentiert, keine CI-Neuentwicklung in diesem Auftrag):** (a) die GitHub/Vercel-CI kennt nur pass/fail — kein BLOCKED-/SKIP-Status für Freigabe-/Approval-Zustände; (b) Security-Evidence- und Deployment-Checks sind nicht in `release:readiness` verdrahtet (extern via CodeQL-/Vercel-Checks); (c) Approval `pending` ist im PR-Gate nur INFO (menschliches Ausführungs-Gate laut Policy). Empfehlung: Folgeauftrag „Release-Readiness als eigener CI-Status-Check".

## 9. Commit- und CI-Evidenz

- Branch-Commits: `9bb2b04` (Bestand) → **`ed1e2ff`** (JM-47-Correction, gepusht, upstream gesetzt).
- Checks @ `ed1e2ff`: CodeQL `46853879091` **pass** · Classification `46853879097` **pass** · Vercel `mays-jobsearch` `7c735kik…` + `mays-job-matcher` `CnbbqXfP…` **pass** · Aggregate **CLEAN**.
- **Preview #94:** `https://mays-jobsearch-git-feature-jm-release-management-01-maymilly.vercel.app` → **HTTP 200**, App-HTML, öffentlich ohne Auth (read-only verifiziert).
- **Finaler Head `40f14f2`:** CodeQL **pass** (Run `46860964922`, 4m37s, inkl. `npm test` mit grünem Report-Index-Test) · PR-Release-Classification **pass** (Run `46860964858`, 14s) · Vercel **pass** (`mays-jobsearch` `BgK4m5AT1GXPheztKpp6mC4vR3ZL`, `mays-job-matcher` `HK8ntb624vxjV5aszPugxEAstnkG`) · **`mergeable=MERGEABLE`, `mergeStateStatus=CLEAN`**. Dokumentierter Zwischenfall: Report-Edits NACH einer Regeneration erzeugten zweimal Index-Drift (beide Gates rot) — Behandlung jeweils der projektkonforme Fixed-Point (Report-Commit → `--write` → Index-Commit); Idempotenz danach Drift=0. Die `lastCommit`-Self-Reference des Index erfordert die Reihenfolge **erst Report committen, dann regenerieren**.

## 10. Verbleibende Release-Blocker (Owner-Entscheidungen)

1. **Freigaben:** `Release approval status: pending` für #94/#95/#96 (strukturiert BLOCKED bis Owner „approved").
2. **Version2.3.0** freigeben (Vorschlag MINOR; `VERSION_CHANGE_ALLOWED=false` hier).
3. **Body-Korrekturen #95/#96** (Task-ID schlanke Form; #96 Test-Evidence mit Kommando/Pfad) **vor** Aktivierung des Classifikations-Gates auf diesen PRs.
4. **Post-Merge-Index-Schritte** (§6) beim Zusammenführen von #95/#96 mit #94.
5. **Echte Geräte-/Visuelle Abnahme** PENDING (G05-C); **JM-42** WebKit-Abhängigkeiten (36 Pakete, sudo).
6. **Vercel-Rate-Limit:** aktuell grün, weiterhin beobachten (Build-Fenster extern).
7. **RIS-Abhängigkeiten ausgeschlossen:** JM-08–11, JM-20, JM-23, JM-35/PR #1 — kein Bestandteil dieses Releases; JM-36 SEO nicht Teil.

## 11. Empfohlene Release-Reihenfolge (Phase F)

**Empfehlung: Option A** (sequenziell, `#94 → #95 → #96`):
1. #94 mergen (eigenes Gate/Policy landet auf main; eigener Body ist konform, NONE).
2. **Sofort** die zwei Body-Felder in #95/#96 korrigieren (Owner), bevor deren nächste CI-Läufe das Gate ausführen.
3. #95 mergen → Post-Merge-Index-Schritte (§6) → Owner-Versionsschritt **2.3.0** → Production-Deploy beider Projekte verifizieren (Footer-SHA) + Rollback-Referenz notieren.
4. #96 mergen (Changelog/Auditlog-Union) → Deploy-Verifikation; App-Code unverändert → keine erneute Geräteabnahme nötig (Code-Identität).
5. Historische PRs #29/#32/#34/#35 nach Freigabe kontrolliert schließen (Inhalt in #96 konsolidiert); #89–#93 als in #95 enthalten dokumentieren; #1/#35-RIS unberührt.

**Option B** (ein gemeinsamer Kandidat) wäre nur bei anhaltendem Rate-Limit-/Build-Problem vorzugswürdig, kostet aber einen **neuen Kandidaten-Branch**, ein erneutes PR-Handling (#95/#96/#94 müssten geschlossen/umgeleitet werden) und eine zusätzliche gemeinsame Abnahme-Runde; die Commit-Historie bleibt in beiden Optionen erhalten (rein mergende Historie, kein Rewrite), Rollback ist bei B einstufig, bei A zweistufig (aber #96-Rollback nur kosmetisch). Integrationsrisiko: A niedriger (nur2 Doku-Dateien je Schritt, Auflösungsmuster erprobt), CI-Zyklen: A ~3 Merge-Events, B ~1 + Kandidaten-Preview.

## 12. Nachtrag JM-REL-03D — Controlled Merge (2026-12-02)

- Approval `approved` + PR ready; Revalidation (HEAD/main/CodeQL/Classification/Vercel) grün; **Merge-Commit** `22d49ef` (Eltern `9c5b3b8`+`1aebdeb`, Historie erhalten); PR #94 `MERGED`.
- Production beider Projekte automatisch **success** (`8MSY6bRSVDwocahy7pXgh4LMvDFU`, `BtyjPsFce7N85vtdfy2XHnFazz4v`); Footer live: **`Version 2.2.0 · production · main · 22d49ef`**.
- Main-CI: Push-CodeQL `46867386401` **failure** — nur `report-index.test` (Drift `reconciliation.auditlog`; `regressions=0` sonst). Ursache: `prFacts()` (git-merge-abgeleitet) macht den Index nach dem Merge veraltet (`mergeCommitPrs` +94, `prsUnverified` −94). `release:verify` auf main: **4/5**.
- Empfohlener Follow-up (Owner-Entscheidung): Index-Regeneration auf main via kleinem Docs-/Index-PR (`node scripts/release-management/build-report-index.mjs --write` + Commit) — hier nicht ausgeführt (Freigabe betraf ausschließlich den Merge von #94).

