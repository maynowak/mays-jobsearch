# RELEASE-MANAGEMENT — Discovery: Version, Footer, Release-Mechanismen & Implementierungsplan

**Task:** JM-RELEASE-MANAGEMENT-01A · **Stand:** 2026-11-30 · **Basis:** `origin/main` `9c5b3b8`
**Status:** DISCOVERY ONLY — keine produktive Implementation (Final Gate: STOP vor funktioneller Implementierung)
**Zugehörige Index-Dateien:** [`REPORT_INDEX.md`](REPORT_INDEX.md) · [`REPORT_INDEX.json`](REPORT_INDEX.json)

---

## Teil A — Version-Quellen (Task 7, verifiziert)

| Quelle | Wert / Zustand | Befund |
| --- | --- | --- |
| `package.json` `version` | **2.2.0** | manuelles Bumping, letzter Commit `bd94cdc` „chore: bump version to 2.2.0"; **vorgeschlagene autoritative Quelle (Pflicht-Vorgabe)** |
| `package-lock.json` (`version` + `packages."".version`) | 2.2.0 / 2.2.0 | **konsistent** zu `package.json` (Validierung in JM-REL-01D vorsehen) |
| Footer / Build-Metadaten | `__APP_VERSION__` etc. | `buildInfo.ts` liest beim **Build** `package.json` (nicht zur Laufzeit) → Footer-Version = package.json-Version des Build-Zeitpunkts |
| Git-Tags | **0 (keine einzige**`) | Releases sind nie getaggt worden; Retrospektiv-Tags würden History erfinden → **nicht in 01A, Richtung erst ab 01G diskutieren** |
| `docs/CHANGELOG.md` | endet **2026-11-25** (PR #66) | manuell gepflegt, newest-first; **Rückstand: PRs #85/#87/#88 (2026-11-29) fehlen** (Auditlog hat sie) |
| GitHub Workflows | `codeql.yml`, `xrepo-send/receive.yml`, `dependabot.yml` | **kein Release-/Version-Workflow**; CodeQL läuft `npm ci → build → node --check → npm test` |
| Vercel | `vercel.json` `git.deploymentEnabled.main: true` | Push auf `main` deployed **automatisch beide Projekte** (`mays-jobsearch`, `mays-job-matcher`); Preview via `vercel deploy`; manuell `vercel --prod --scope maymilly` nur mit Freigabe |
| Release-Basis-Doku | `docs/DEVELOPMENT_WORKFLOW.md` §0 | „Production basis `df1fe01` · Version 2.2.0" — manuell gepflegt, analog Changelog-Rückstands-Risiko |
| Report-/Auditlog-Evidenz | `dpl_*`-IDs, Footer-SHA, PR-Links | einzige lückenlose Release-Kette heute; Index in `REPORT_INDEX.json` (`hasDeployEvidence` bei 65 Reports) |

**Release-Evidenz-Kette heute:** `package.json`-Bump → Merge auf `main` → Auto-Deploy beider Vercel-Projekte → Footer `Version x · env · branch · sha7` → Auditlog-Eintrag (`dpl_*`, PR, SHA) → Report unter `docs/reports/` → Changelog-Eintrag (händisch, mit Rückstand).

## Teil B — Footer-Kompatibilität (Pflicht-Discovery, Inspect & Document, **keine Änderung**)

**Format (Soll-Vorgabe, mit Ist abgeglichen):**

| Aspekt | Ist-Implementierung | Vorgabe | Match |
| --- | --- | --- | --- |
| Renderformat | `src/components/Footer.tsx:34` → `` {t("footer.version")} {version} · {env} · {branch} · {commitSha} `` | `Version {version} · {environment} · {branch} · {shortCommitSha}` | ✅ exakt |
| 7-Zeichen-SHA | `buildInfo.ts:19` `.slice(0,7)` aus `VERCEL_GIT_COMMIT_SHA` bzw. `git rev-parse --short=7 HEAD` | 7-Zeichen erhalten | ✅ |
| Metadaten aus deploytem Build | Build-Time-Defines (`vite.config.ts`/`vitest.config.ts` → `define`), nie zulaufend | aus tatsächlichem Deploy, nie Repo-HEAD zur Laufzeit | ✅ zur Laufzeit kein Git-/Repo-Zugriff (nur `execSync` zur **Buildzeit**) |
| Env-Identifikation | `VERCEL_ENV ?? "development"` | production/preview/local unterscheiden | ✅ (preview ⇒ `VERCEL_ENV=preview`) |
| Fehlende Metadaten | SHA/Branch-Fallback **`"dev"`** (Buildzeit-Git, sonst Literal) | **nicht still** `main`/fremden Commit substituieren | ✅ substituiert nie `main`; `"dev"`-Fallback ist sichtbar, aber in 01D/01E als Verhalten fixieren und testen |
| DE/EN | `t("footer.version")` = „Version" in beiden Sprachen (`src/i18n.tsx:725/2663`) | DE/EN-Verhalten erhalten | ✅ |
| Responsive/Layout | `<p className="footer-version">`, Tokens in `src/styles.css` (`.footer`) | erhalten | ✅ — **nicht anfassen** |
| Testabdeckung | `src/components/Footer.test.tsx`, `src/lib/appInfo.test.ts`, `src/App.test.tsx` (Footer-Assertions) | automatisierte Regression in Implementierungsphase | ⚠️ vorhanden, aber **kein Test auf exaktes 4-Teile-Format/7-Zeichen** → JM-REL-01E |
| Injected Defines | `__APP_VERSION__/__APP_ENV__/__APP_COMMIT_SHA__/__APP_BRANCH__` (`src/vite-env.d.ts`, `buildInfo.ts`) | Metadaten-Set unverändert | ✅ |

**Ergebnis:** Footer erfüllt die Pflicht-Vorgabe bereits; Änderungen sind in 01A untersagt und für die Implementierungsphase **nur ergänzende Tests + Konsistenzvalidierung** vorgesehen (01D/01E).

## Teil C — Bestehende Release-Mechanismen (Task 8, vor jedem Vorschlag geprüft)

**Vorhanden:** manuelles Version-Bump in `package.json` (Commit-Historie: Baseline → React-Rebuild → `bd94cdc` 2.2.0) · händischer Changelog · Auditlog/Reports als Evidenz · Auto-Deploy von `main` · CodeQL als einziges CI-Gate · **keine** Tags, **kein** Release-Workflow, **kein** Versions-Tool.

**Ausgeschlossen: Changesets** (`@changesets/*`):
- repo-weite Regel „no new npm deps without approval" + serverless/freistehender Deploy-Pfad (kein Package-Publish, kein Monorepo-Workspaces-Stack);
- Changesets zielt auf Versions-/Changelog-Zyklen mehrerer Pakete per PR-Flow — unser Zyklus ist **Git-Push→Vercel→Footer-SHA**;
- bräuchte CI-/Workflow-Änderungen (in 01A ohnehin verboten, später nur mit Freigabe).

**Empfohlene Richtung (Leichtgewicht, ohne neue Dependencies):** „validate-don't-generate"-Release-Gate:
1. **Version-Quellen-Validator** (`package.json` ↔ `package-lock.json` ↔ Footer-Format ↔ Changelog-Kopf ↔ Auditlog-Top-Eintrag) — bricht sichtbar, statt Changelog automatisch zu erzeugen;
2. **Release-Checklist-Script** als Ausführungshilfe zu DEVELOPMENT_WORKFLOW-Schritten 13–16 (Deployment-Identität, beide Projekte, Footer-SHA-Abgleich);
3. **Index-Drift-Gate** (REPORT_INDEX neu generieren ⇒ Diff = 0);
4. Tags/Changelog-Automation erst optional ab 01G, **ohne** retrospektive Tags.

## Teil D — Modul-Design (Task 9)

Geplante Struktur (Design; Anlegen der funktionalen Dateien beginnt mit 01B):

```
scripts/release-management/            # ab 01B, ESM .mjs, nur node:crypto/node:fs (keine neuen Deps)
  README.md                           # Zweck, Kommandos, Gate-Reihenfolge
  build-report-index.mjs              # 01B  generiert docs/release-management/REPORT_INDEX.json (+ --md)
  check-report-index.mjs              # 01B  Drift-/Konsistenz-Gate (exit ≠ 0 bei Diff/Verstößen)
  check-doc-links.mjs                 # 01C  Linkcheck mit Klassen-Allowlist (wiki/absolut/root-relativ)
  check-report-references.mjs         # 01C  Auditlog ↔ Reports ↔ Git-Reconciliation (fehlend/duplikat/PR/SHA)
  check-version-consistency.mjs       # 01D  package.json/lock/Footer/Changelog/Auditlog-Version
  check-release-readiness.mjs         # 01F  Dry-Run-Checkliste (kein Deploy, kein Push)
  lib/classify.mjs                    # geteilte Klassifikationsregeln (Kategorie/Era/Status)
  lib/parse-auditlog.mjs              # geteilter Auditlog-Parser (Einträge, Bericht-/PR-/SHA-Refs)

docs/release-management/              # in 01A bereits angelegt
  REPORT_INDEX.json / .md             # 01A (diese Task)
  IMPLEMENTATION_PLAN.md              # dieses Dokument
  RELEASES.md                         # ab 01G: verbindliche Release-Konvention (Version, Changelog, Tags, Evidenz)
```

**Design-Prinzipien:** Read-only zu `docs/reports/**` und Historie (nie umbenennen/löschen) · Determinismus (gleicher Input ⇒ gleicher Index, kein `Date.now()` im Output-Metadaten-Kern) · Klassifikation regelbasiert und im JSON nachvollziehbar (`flags`, `classification`) · Exit-Codes für spätere CI-Nutzung (CI-Änderung nur separat freigegeben) · Kompatibel zu Node 22, ohne Build-Schritt.

## Teil E — Implementierungsplan JM-REL-01B … 01H (Task 10)

| Step | Scope | Deliverables | Abhängig von |
| --- | --- | --- | --- |
| **01B** | Index-Generator produktivieren: `build-report-index.mjs` + `check-report-index.mjs`, Schema-Freeze für `REPORT_INDEX.json` (dieser 01A-Output ist Referenz-Input), Reproduzierbarkeits-Nachweis (Diff-0-Wiederholungslauf) | `scripts/release-management/{README,build-report-index,check-report-index}.mjs` | 01A |
| **01C** | Referenz-/Link-Integrität: `check-doc-links.mjs` (Klassen aus REPORT_INDEX §4 allowlisten) + `check-report-references.mjs`; Klärung der **2 fehlenden Reports** (`git log --all --full-history`) und Verlinkung der **317 unreferenced** Reports (nur wo belegbar, kein History-Umschreiben) | 2 Checker + Berichtsnachtrag in `REPORT_INDEX.json` | 01B |
| **01D** | Version- & Changelog-Konsistenz: `check-version-consistency.mjs` (package.json ↔ lock ↔ Footer-Format-Teile ↔ Changelog-Kopf ↔ Auditlog-Top; **kein Bump**), Aufdecken des Changelog-Rückstands (#85/#87/#88) als menschlichen Fix-Vorschlag | Validator + Befundbericht | 01B |
| **01E** | Footer-/Build-Metadaten-Regression: Tests für exaktes 4-Teile-Format, 7-Zeichen-SHA, Env-Labels, `"dev"`-Fallback-Sichtbarkeit, DE/EN + Responsive; `buildInfo`-Metadaten unverändert | erweiterte `Footer.test.tsx`/`appInfo.test.ts` (+ggf. `buildInfo`-Test) | 01D |
| **01F** | Release-Readiness-Dry-Run: `check-release-readiness.mjs` gegen DEVELOPMENT_WORKFLOW §0/13–16 (beide Vercel-Projekte, Footer-SHA==Deployment-Commit, Index-Drift=0, Gates grün) — **kein** Deploy, **kein** Tag | Dry-Run-Script + Probelauf-Report | 01C+01D |
| **01G** | Release-Konvention finalisieren: `docs/release-management/RELEASES.md` (Changelog-Pflicht je Merge, optionale **vorwärts**gerichtete annotated Tags ab Freigabe, Kein-Retro-Tag-Regel, Evidenzkette), Changelog-Nachtrag diskutieren | Konventionsdokument + Freigabefrage an User | 01D |
| **01H** | Integration & Gates: `package.json`-Scripts (`release:index`, `release:check`, `release:readiness`), optionales CI-Wiring **nur nach expliziter Freigabe**, End-to-End-Nachweis über einen kompletten Trockenlauf | npm-Scripts + Final-Report | 01B–01G |

**Nicht in 01B–01H:** Versions-Bump, Produktcode, bestehende Reports/Dateinamen, CI-Workflows (ohne Freigabe), Tags, Main-Merges, Production-Deploys, RIS/AWS/Terraform/DSGVO-Funktion.

## Teil F — Empfehlung (Task 10, kompakt)

1. **Kein Changesets-Tool** — Leichtgewicht-Validatoren statt Generatoren (Begründung Teil C).
2. **`package.json` als autoritative Version**, `package-lock.json` als Pflicht-Konsistenznachweis, Footer als unveränderter Anzeiger (Tests 01E).
3. **Evidenzkette maschinenlesbar machen** über `REPORT_INDEX.json` (Auditlog ↔ Reports ↔ Git ↔ PR ↔ Deployment), Drift-Gate ab 01B.
4. **Historie unantastbar**: keine Retro-Tags, keine umbenannten/gelöschten Reports, fehlende Reports nur auflösen, wenn Git-Beweis existiert (01C).
5. **Changelog-Rückstand** menschlich nachtragen (01D-Vorschlag), nicht automatisch erfinden.
