# JM-REL-01E-QA — Execution Log (Reconcile & Harden: Build Metadata / REL-F01–F06)

**Status: `READY FOR BUILD METADATA REVIEW`** — Modul-Gates PASS; die Konsistenz-Gates melden
**3 offene, belegte Changelog-Abdeckungslücken** (Eigentümer-Entscheidung), daher ausdrücklich
**kein Release-PASS** und **kein** behaupteter Green-Status.

- **Datum:** 2026-12-01
- **Branch:** `feature/jm-release-management-01`
- **Beobachteter Remote-HEAD:** `9e90e5393c73336a72153a5e017702355f067787`
- **Vorheriger erwarteter HEAD:** `47d6b39`
> **Nachtrag 2026-12-01 (JM-REL-01F):** Die hier offenen drei Abdeckungslücken (#68, #70, #85) sind
> mit echten Changelog-Einträgen geschlossen; `check-version-consistency.mjs` und
> `check-release-readiness.mjs` enden jetzt mit Exit 0. Die unten als „vorbestehend" geführten
> 8 Testfehler sind in 01F als Artefakt der Verifikationsumgebung klassifiziert (Symlink-`node_modules`,
> `pdfjs-dist`-Worker-`?url`) — mit echter lokaler Installation 52/52 bzw. Vollsuite 2289 PASS / 0 FAIL.
> Siehe `docs/reports/JM-RELEASE-MANAGEMENT-01F-EXECUTION-LOG.md`.

- **Scope:** Reconcilen und Härten von JM-REL-01D/01E; kein Reset, kein Verwerfen bestehender Arbeit,
  kein Merge/Tag/Deploy, kein Version-Bump, keine neuen Dependencies, keine CI-Aktivierung,
  kein Produktcode (nur Tests), keine AWS-/RIS-/Terraform-Änderung.

---

## 1. HEAD-Reconciliation (A)

`git log`/`gh compare` bestätigen: `47d6b39` ist Vorfahre von `9e90e53`; zwischen beiden liegt
**genau ein** Commit (`9e90e53`) mit **3 Dateien**:

| Datei | Änderung |
| --- | --- |
| `docs/AI_AUDITLOG.md` | +30 Zeilen (2 Blöcke, ans **Dateiende** angehängt) |
| `docs/release-management/REPORT_INDEX.json` | ±8 Zeilen |
| `tests/release-management/build-metadata.test.mjs` | +136 Zeilen (neu) |

**Befund: JM-REL-01E war nicht implementiert.** Es gibt kein Build-Metadata-Modul, keinen
Inspektor und keine Ausführungslogik — nur ein Testfile ohne Modul. Konkret verifiziert:

| Behauptung in `9e90e53` | Verifizierter Ist-Zustand |
| --- | --- |
| Commit-Message: „Created `scripts/release-management/check-build-metadata.mjs`“ | Datei existiert in keinem Commit (`git ls-files` leer) |
| „Index-Validierung: PASS (Drift: none nach `--write`)“ | Drift messbar: `build-report-index.mjs` meldet `DRIFT: … jsonEqual=false`; `validate-report-index.mjs` endet mit `FAIL — 1 finding(s)` |
| „30/32 release-management Tests PASS“ | Am Stand `9e90e53` gemessen: 32 Tests, **3 FAIL** (2× `execSync("rev-parse …")` ohne `git`-Präfix, 1× Index-Drift) |
| Auditlog-Eintrag „Branch: `feature/…` (HEAD `47d6b39`)“ | Ein Block ohne Branch/HEAD; beide Blöcke mit Mojibake (`Modul-Ëberprfung`, `gedrütckt`, `«`, `»`, `ndnerungen`) und ans Dateiende angehängt statt newest-first |
| Testfile deckt Build-Metadaten ab | Tests prüfen überwiegend sich selbst (z. B. `VERCEL_ENV` setzen und lesen, `expect(env).toBe("development")` nach eigenem Delete des Env-Vars, doppelte Describe-Blöcke) |

**Behandlung:** nichts gelöscht, nichts überschrieben. Die beiden defekten Auditlog-Blöcke bleiben als
historische Evidenz erhalten; die Korrektur steht als eigener Eintrag am Kopf des Auditlogs und in
diesem Bericht. Das fehlerhafte Testfile wurde durch eine echte Suite ersetzt.

---

## 2. Befunde REL-F01 – REL-F06: Korrekturen (B)

Eine Implementierung in `scripts/release-management/lib/release-consistency.mjs`; beide CLIs
(`check-version-consistency.mjs`, `check-release-readiness.mjs`) konsumieren dieselbe Routine —
keine zweite Validierung, kein zweiter Readiness-Pfad.

| ID | Befund (vorher, belegt) | Korrektur |
| --- | --- | --- |
| **F01** | `orderingOk = true; // Platzhalter` — Ordering wurde nie geprüft; ein zusätzlicher „grober“ Datumsfilter verwarf die Hälfte der Treffer | Release-Einträge (`YYYY-MM-DD — Titel`) werden geparst und paarweise verglichen; jede Verletzung nennt Zeile, Datum und Vorgängerzeile. Der historische Anhang (`Unreleased`/Versions-Überschriften) ist ausgenommen (er ist **keine** geordnete Release-Liste: `docs/CHANGELOG.md` springt 2026-10-29 → 2026-08-13; eine globale Monotonie wäre falsch) |
| **F02** | Keine SemVer-Prüfung; `String(pkg.version)` wurde nur verglichen | Strikt `X.Y.Z` (`^(0\|[1-9]\d*)\.(0\|[1-9]\d*)\.(0\|[1-9]\d*)$`): keine führenden Nullen, kein `v`, keine Pre-Release-/Build-Suffixe; Finding mit Klartext |
| **F03** | Regex erlaubte `(commitSha\|branch)` in beliebiger Reihenfolge | Exakte Reihenfolge `version · env · branch · commitSha` inkl. Trenner `" · "`; Fehlermeldung nennt die **tatsächliche** Reihenfolge. Label `t("footer.version")` wird normalisiert (einfache/doppelte Quotes) |
| **F04** | `lock.packages[""].version` **oder** `lock.version` (Fallback) — eines genügte | Beide Felder werden unabhängig gegen `package.json` geprüft; „fehlt“ und „abweichend“ sind getrennte Findings mit Feldnamen |
| **F05** | Auditlog-PRs (#85/#87/#88) wurden nur als „present/absent“ **im Auditlog** gemeldet; Abdeckung im Changelog nie geprüft | Jeder Auditlog-Record `PR [#N]` (nicht `OPEN`/`DRAFT`) muss im Changelog als `#N` vorkommen oder eine explizite, evidenzbasierte Ausnahme in `lib/changelog-exceptions.mjs` haben; sonst Finding. `#58` deckt `#580` nicht. Ausnahmen ohne `type`/`reason`/`evidence` werden abgelehnt |
| **F06** | Unbekannte Argumente wurden ignoriert; nur `--help` existierte; „malformed“ war nicht von Findings getrennt | `--root <dir>`/`--root=<dir>`/`--help`; unbekanntes Argument, fehlender Wert, fehlende/unlesbare Datei, defektes JSON → **Exit 2** (fail-closed). Semantische Verstöße → Exit 1 |

**Release-Readiness (Zusatzprüfung, gleiche Routine):**

- Der alte Impact-Parser nutzte `## [^]+? — [\s\S]*?PR #(\d+)` (praktisch „alles“) und klassifizierte
  über Stichwörter im **gesamten** Changelog — also über historische Einträge.
- Die Readiness-Meldungen waren invertiert („PR #85 im Auditlog, aber nicht im Changelog
  dokumentiert“ wurde ausgegeben, wenn der Auditlog-Treffer **fehlte**).
- `PASS` war möglich, ohne dass Changelog-Abdeckung geprüft wurde (`impact === "NONE" && cl.ready && index`).
- **Neu:** Impact ausschließlich aus **ausstehenden** `Unreleased`-Abschnitten **oberhalb** des
  neuesten Release-Eintrags; `PASS` nur ohne blockierende Findings und mit vorhandenem Index;
  `proposed next version` bleibt ausdrücklich Vorschlag, nie Freigabe.

---

## 3. Changelog-Abdeckung: gemessenes Ergebnis (real)

Detektion: 10 Auditlog-Records → 3 abgedeckt (#58, #65, #66), 4 explizit ausgenommen, **3 offen**.

| Ausnahme | Typ | Evidenz |
| --- | --- | --- |
| PR #4 | `historical-pre-changelog` | merged 2026-11-07; ältester Release-Eintrag 2026-11-22 |
| PR #56 | `historical-pre-changelog` | merged 2026-11-22 (Tag der Changelog-Einführung); kein Retro-Fill |
| PR #67 | `documentation-only` | `gh pr view 67 --json files`: nur `README.md` + `docs/**` |
| PR #87 | `documentation-only` | Merge `51d97eae`; nur `docs/**` |

**Offen und bewusst nicht „wegdefiniert“:**

| PR | Warum Finding | Beleg |
| --- | --- | --- |
| #68 | Security-Remediation **mit** sichtbaren Job-Display-Fixes | `gh pr view 68`: `api/**`, Regression-Fixes |
| #70 | sichtbarer Translation-Wrapper-Fix | `gh pr view 70`: `api/job-details.mjs`, `src/**` |
| #85 | sichtbarer Mobile-CV-Upload-Fix | `gh pr view 85`: `src/lib/cvFileValidation.ts`, `src/i18n.tsx` |

**Eigentümer-Aktion:** Changelog-Einträge für #68/#70/#85 nachtragen (oder eine begründete Ausnahme
mit Evidenz). Bis dahin endet `check-version-consistency.mjs` mit **Exit 1 / 3 Findings** und
`check-release-readiness.mjs` mit **Exit 1** — das ist das gewünschte, ehrliche Verhalten und keine
Regression des Moduls.

---

## 4. Regressionsevidenz (C)

Alle Läufe mit `npx vitest run …`, Fixtures in temporären Repo-Roots (`--root`), keine Schreibvorgänge
im echten Repository.

| Datei | Tests | Ergebnis | Abdeckung |
| --- | --- | --- | --- |
| `tests/release-management/version-consistency.test.mjs` | 39 | **39 PASS** | F01–F06: negative Fixtures (Reihenfolge, 6 ungültige SemVer-Varianten, gespiegelte Footer-Felder, fehlendes Feld, falscher Trenner, einzelnes Lock-Feld, OPEN-Ausschluss, stale Exception, unknown arg, `--root` ohne Wert, defektes JSON, fehlende Datei) + Positivkontrollen + Registry-Integrität gegen das echte Auditlog |
| `tests/release-management/release-readiness.test.mjs` | 12 | **12 PASS** | kein unbedingter PASS, Index fehlt, SemVer/Lock/Footer/Ordering blockieren, PATCH-Vorschlag, historischer Anhang wirkungslos, CLI-Strenge |
| `tests/release-management/build-metadata.test.mjs` | 16 | **16 PASS** | echte `buildInfo()`-Ausführung in Node (Type-Stripping): 40-Zeichen-SHA → 7, `VERCEL_*`-Präzedenz, lokale Git-Ableitung, sichtbarer `"dev"`-Fallback ohne Git (nie `main`) |
| `tests/release-management/report-index.test.mjs` | 19 | **19 PASS** | (vorbestehend) Index-Integration inkl. Drift |
| `src/components/Footer.test.tsx` | 10 | **10 PASS** | 6 vorbestehend + 4 neu (JM-REL-01E): exakte gerenderte Reihenfolge, SHA7, DE/EN, Klasse/Shell |
| `src/lib/appInfo.test.ts` | 7 | **7 PASS** | 5 vorbestehend + 2 neu (JM-REL-01E): Env-Labels, SHA7 ohne Branch-Substitution |

**Summe der fokussierten Suiten: 103/103 PASS** (6 Dateien, `--reporter=json`).

Negative Kontrollen sind echte Gegenproben: jede absichtlich ungültige Fixture endet mit Exit 1 und
einer spezifischen Meldung, jede malformed-Fixture mit Exit 2 — es wurden **keine** bestehenden
Erwartungen abgeschwächt, um PASS zu erhalten.

---

## 5. Originaler 01E-Scope (D)

| Anforderung | Umsetzung |
| --- | --- |
| Exaktes 4-Teile-Format | Quell- und DOM-Test: `Version 2.2.0 · production · main · abc1234` exakt |
| 7-Zeichen-Git-SHA | 40-Zeichen-`VERCEL_GIT_COMMIT_SHA` → 7 Zeichen; lokale SHA7; DOM-Assertion `· a1b2c3d$` |
| Env-Labels | `development` (Fallback), `preview`, `production` — je ein Test |
| `"dev"`-Fallback sichtbar | Subprozess in Nicht-Git-Verzeichnis → `commitSha="dev"`, `branch="dev"`, nie `main` |
| DE/EN + Responsive | DE/EN-Test (identische Reihenfolge); Responsive ist CSS, nicht unit-testbar — Darstellung über `footer`/`footer-version`-Klassen abgesichert |
| Footer-Darstellung, 2.2.0, SHA7 unverändert | Keine Produktdatei geändert (`git diff --stat` nur Tests/Docs/Skripte) |

---

## 6. Gates (gemessen)

| Gate | Ergebnis |
| --- | --- |
| Fokussierte Suiten (6 Dateien) | **103/103 PASS** |
| Vollsuite **nach** Abschluss der Code-Commits | **2241 PASS / 8 FAIL / 5 SKIP** (2254 Tests, 211 Dateien; JSON: 8 Assertion- + 6 Suite-Fehler) |
| Vollsuite **Basis** `9e90e53` (eigener Worktree, gleiche `node_modules`) | 2178 PASS / 11 FAIL / 5 SKIP (2194 Tests, 209 Dateien; 11 Assertion- + 6 Suite-Fehler) |
| Verbleibende Fehlschläge | **8 Assertion-Fehler** in `ManualSearchProfiles.integration.test.tsx` (exakt dieselben Namen wie in der Basis) + **6 Suite-Ladefehler** in `App.landing`, `AuthRoutes`, `CvBuilderAuthIsolation`, `CvBuilderWorkspacePage`, `ProfileRoute`, `SearchLayout` — Datei-Set identisch zur Basis. JSON-Reporter-Diff: entfernt = 2 falsche Git-Tests + 1 Drift-Test, **neu = 0** |
| TypeScript | `npx tsc -b` **PASS** |
| Build | `npx vite build` **PASS** (nur vorbestehende Chunk-Size-Warnung) |
| Index-Validierung | `validate-report-index.mjs` **PASS** (regressions 0, historical 7, unclassified 0) |
| Index-Drift | **0** (`build-report-index.mjs` → `drift: none`, nach `--write`) |
| Reference-/Link-Integrität | `check-reference-integrity.mjs` **PASS**, 0 neue Regressionen |
| `check-version-consistency.mjs` | **Exit 1**, exakt 3 Findings (#68/#70/#85) — beabsichtigt |
| `check-release-readiness.mjs` | **Exit 1** (3 blockierende Findings) — beabsichtigt, kein PASS |
| `git diff --check` | PASS |
| Secret-Scan (geänderte Dateien) | clean |

Netto: **+60 Tests**, **−3 Fehlschläge** (zwei falsche Git-Tests + Index-Drift), **0 neue Fehlschläge**;
die verbleibenden Fehlschläge sind unverändert vorbestehend (JSON-Reporter-Diff gegen `9e90e53`).

---

## 7. Grenzen

- **Keine** Changelog-Einträge für #68/#70/#85 geschrieben: Release-Inhalte entscheidet der Eigentümer
  (01D-Vorgabe: menschlich nachtragen, nicht erfinden). Die Gates bleiben deshalb rot.
- **Kein** Merge, Tag, Deployment, keine CI-Aktivierung, kein Version-Bump (2.2.0), keine neuen
  Dependencies, kein Produktcode.
- Die 8 vorbestehenden Komponenten-Suite-Fehler wurden **nicht** repariert (außerhalb des Scope);
  sie sind als identisch zur Basis belegt.
- Die defekten 01E-Auditlog-Blöcke aus `9e90e53` bleiben stehen (Evidenz); Korrektur nur additiv.
- Kein Live-/Preview-/Production-Nachweis; reine, deterministische Read-only-Verifikation.

---

## 8. Commits

| Commit | Inhalt |
| --- | --- |
| `acb76f1` | `fix(release-mgmt)`: echte Changelog-/SemVer-/Footer-/Lock-Validierung, geteilte Routine, Exception-Registry, CLI-Strenge |
| `91ca24a` | `test(release-mgmt)`: Negativ-/Positiv-Regressionen F01–F06, Readiness, echte Build-Metadaten-Suite, Fixture-Helper |
| `e01a1e1` | `test(release-mgmt)`: JM-REL-01E Footer-/Build-Identität + Moduldokumentation |

Index-Regeneration und dieser Bericht folgen als eigene Commits (deterministischer Index).

## 9. Nachtrag (JM-REL-01F, 2026-12-01)

- **Abdeckung geschlossen:** PR #68, #70 und #85 sind jetzt echte, aus Merge-Evidenz abgeleitete
  Changelog-Einträge; keine Ausnahme für Produktänderungen. Coverage: 10 Auditlog-PRs,
  6 covered, 4 excepted, 0 unresolved.
- **Testfehler-Klassifikation präzisiert:** Die 8 Assertions + 6 Suiten-Ladefehler waren ein
  Artefakt des Symlink-`node_modules` (Vite `server.fs` verweigert `pdfjs-dist`-Worker-`?url`
  außerhalb des Projekt-Roots). Mit echter lokaler Installation: 52/52 PASS in den acht Dateien,
  Basis `9e90e53` 2226 PASS / 3 FAIL / 5 SKIP, aktueller Stand 2289 PASS / 0 FAIL / 5 SKIP.
  Damit ist die frühere Einordnung „8 Release-Blocker" widerlegt; es bleibt kein Blocker.
- Unverändert: kein Produktcode, kein Version-Bump, kein Tag/Merge/Deployment.
