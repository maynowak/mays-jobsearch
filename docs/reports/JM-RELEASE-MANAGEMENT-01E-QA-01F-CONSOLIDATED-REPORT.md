# JM-RELEASE-MANAGEMENT-01E-QA / 01F — Konsolidierter Abschlussbericht

**Status: `READY FOR RELEASE MANAGEMENT REVIEW`** — beide jobsearch-Prompts (01E-QA: Reconcile & Harden;
01F: Changelog-Reconciliation & Final Review) sind abgeschlossen, committet und gepusht. Alle
Modul-Gates sind grün. Kein Version-Bump, kein Tag, kein Main-Merge, kein Deployment, kein
Produktcode, keine neuen Dependencies.

- **Datum:** 2026-12-01
- **Repository:** `maynowak/mays-jobsearch`
- **Branch:** `feature/jm-release-management-01`
- **Basis der beiden Tasks:** `9e90e53` (beobachteter Remote-HEAD, vorher erwartet `47d6b39`)
- **Konsolidierter Endstand:** `e48f10e` (= `origin`, Working Tree clean)
- **Konsolidierte Reports:** [`JM-RELEASE-MANAGEMENT-01E-QA-EXECUTION-LOG.md`](JM-RELEASE-MANAGEMENT-01E-QA-EXECUTION-LOG.md),
  [`JM-RELEASE-MANAGEMENT-01F-EXECUTION-LOG.md`](JM-RELEASE-MANAGEMENT-01F-EXECUTION-LOG.md)

Dieser Bericht fasst beide Tasks zusammen, belegt den Endstand erneut und dokumentiert die
verbleibenden, klar abgegrenzten Punkte — ohne bestehende Berichte umzuschreiben.

---

## 1. Auftrag und Abgrenzung

| Task | Auftrag | Ergebnis |
| --- | --- | --- |
| **JM-REL-01E-QA** (`RECONCILE_AND_HARDEN`) | HEAD-Reconciliation, echte Validierung für REL-F01–F06, Negativ-/Positiv-Regressionen, 01E-Scope vervollständigen, Doku | abgeschlossen |
| **JM-REL-01F** (`CHANGELOG_RECONCILIATION_AND_FINAL_REVIEW`) | Changelog-Einträge für #68/#70/#85 aus Merge-Evidenz, alle Gates erneut, Klassifikation der 8 Testfehler, Doku | abgeschlossen |

**Nicht Teil des Auftrags und nicht durchgeführt:** Produktcode-Änderungen, Reparatur unbeteiligter
Produktfunktionen, neue Dependencies, Version-Bump, Tag, Main-Merge, Deployment, neue
Release-Management-Architektur, RIS-/AWS-/Terraform-Änderungen.

## 2. Ausgangslage (belegt, nicht vermutet)

`47d6b39 → 9e90e53` enthielt **einen** Commit mit drei Dateien (Auditlog +30, Index ±8, ein Testfile
+136) — **kein** Build-Metadata-Modul. Die Commit-Message behauptete `check-build-metadata.mjs`, das in
keinem Commit existiert; der Auditlog-Eintrag behauptete „30/32 PASS“ und „Drift: none“, gemessen waren
es 32 Tests mit **3 FAIL** und ein messbarer Index-Drift. Zwei Auditlog-Blöcke waren mit Mojibake
versehen, doppelt und ans Dateiende (statt newest-first) angehängt.

**Behandlung:** nichts gelöscht oder überschrieben. Die defekten Blöcke bleiben als Evidenz; die
Korrektur steht als eigener Auditlog-Eintrag und in den Task-Berichten.

## 3. Gelieferte Änderungen (Code/Tests/Doku)

| Artefakt | Zweck |
| --- | --- |
| `scripts/release-management/lib/release-consistency.mjs` | eine gemeinsame Konsistenz-Routine (SemVer, Footer, Lock, Ordering, Coverage) + Impact-Klassifikation |
| `scripts/release-management/lib/changelog.mjs` | Parsing, Ordering, Auditlog-PR-Erkennung, Coverage, Exception-Hygiene |
| `scripts/release-management/lib/changelog-exceptions.mjs` | 4 evidenzbasierte Ausnahmen (#4, #56 historisch; #67, #87 docs-only) — nie automatisch erweitert |
| `scripts/release-management/check-version-consistency.mjs` | read-only Reporting-Frontend, `--root`, Exit 0/1/2 |
| `scripts/release-management/check-release-readiness.mjs` | read-only Gate, kein unbedingter PASS, Impact nur aus ausstehendem `Unreleased` |
| `tests/release-management/version-consistency.test.mjs` | 39 Tests (F01–F06, Negativ + Positiv) |
| `tests/release-management/release-readiness.test.mjs` | 12 Tests |
| `tests/release-management/build-metadata.test.mjs` | 16 Tests (echter `buildInfo()`-Lauf) |
| `tests/release-management/fixture-root.mjs` | Fixtures via `--root`, keine Schreibvorgänge im Repo |
| `src/components/Footer.test.tsx`, `src/lib/appInfo.test.ts` | +4 / +2 Tests (Footer-Reihenfolge, SHA7, Env-Labels) — **nur Testdateien** |

Produktcode (`api/**`, Komponenten, `package.json`, `package-lock.json`, CI-Workflows) ist unverändert.

## 4. REL-F01 – REL-F06: Befund → Korrektur

| ID | Vorher (belegt) | Nachher |
| --- | --- | --- |
| F01 | `orderingOk = true; // Platzhalter` | echtes paarweises Ordering mit Zeilennummern; historischer Anhang bewusst ausgenommen |
| F02 | keine SemVer-Prüfung | strikt `X.Y.Z` (keine führenden Nullen, kein `v`, keine Suffixe) |
| F03 | `(commitSha\|branch)` beliebig | exakt `version · env · branch · commitSha` + Trenner `" · "`; Fehler nennt Ist-Reihenfolge |
| F04 | eines von `lock.version` / `packages[""]` genügte | beide unabhängig; „fehlt“ ≠ „abweichend“ |
| F05 | Auditlog-PRs nur „present/absent“ | Changelog-Abdeckung erzwungen, sonst Finding; Ausnahmen mit `type`/`reason`/`evidence` |
| F06 | unbekannte Argumente ignoriert | `--root`/`--help`; unbekannt/defekt → **Exit 2** fail-closed |

Zusätzlich gehärtet: invertierte Readiness-Meldungen, Gesamt-Changelog-Heuristik (jetzt nur
ausstehende `Unreleased`-Abschnitte oberhalb des neuesten Release-Eintrags) und der unbedingte PASS.

## 5. Changelog-Reconciliation (01F)

Drei echte Release-Einträge, ausschließlich aus Merge-Metadaten, Reports und Auditlog abgeleitet;
Struktur, Reihenfolge und `2.2.0` unverändert; keine Versionsnummern erfunden; **keine** Ausnahme für
tatsächliche Produktänderungen.

| Eintrag | Merge | Kerninhalt |
| --- | --- | --- |
| `2026-11-29 — Mobiler CV-PDF-Upload repariert (PR #85)` | `73c5f3b` | Android-/iOS-MIME, erzwungener `application/pdf`-Upload, DE/EN-Hinweis (Dateien-App, 10 MB), Tests/E2E |
| `2026-11-25 — Übersetzungs-JSON-Wrapper behoben (PR #70)` | `ee2ce6f` | tolerantes Entpacken + Escapes, fail-closed, Client-Guard, Härtung von `776112b` |
| `2026-11-25 — Security: sichere Stellenanzeigen-Darstellung (PR #68)` | `b4157e5` | Sanitizing, Entity-Dekodierung, CodeQL 86 → 0 ohne Dismissals, 16 Fixtures |

**Coverage-Ergebnis:** 10 Auditlog-PRs, **6 covered, 4 excepted, 0 unresolved**;
**Ordering:** 7 Release-Einträge, newest-first.

## 6. Verifikation am konsolidierten Endstand (`e48f10e`)

| Gate | Ergebnis |
| --- | --- |
| `check-version-consistency.mjs` | **PASS**, Exit 0, 0 Findings |
| `check-release-readiness.mjs` | **PASS**, Exit 0, 0 blockierende Findings |
| `validate-report-index.mjs` | **PASS** (Drift 0, Regressionen 0, historical 7, unclassified 0) |
| `check-reference-integrity.mjs` | **PASS**, 0 neue Regressionen |
| Fokussierte Suiten | **103/103 PASS** (version-consistency 39, readiness 12, build-metadata 16, report-index 19, Footer 10, appInfo 7) |
| `tsc -b` / `vite build` | **PASS** (nur bekannte Chunk-Größen-Warnung) |
| Vollsuite | **2289 PASS / 0 FAIL / 5 SKIP** (2294 Tests, 208 Dateien + 3 übersprungen), Exit 0 |

### 6.1 Klassifikation der früher gemeldeten „acht Testfehler"

**Ergebnis: Umgebungsartefakt, kein Produkt-/Baseline-Defekt, kein Release-Blocker.**

Alle 14 Symptome (8 Assertions + 6 Suiten-Ladepfade) hatten denselben Root Cause: `node_modules` war
als **Symlink außerhalb des Projekt-Roots** eingebunden, wodurch Vite das `?url`-Asset von
`pdfjs-dist` verweigert (`Error: Denied ID …/pdfjs-dist/build/pdf.worker.min.mjs?url`).

Gegenprobe mit echter lokaler Installation:

| Aufbau | Ergebnis |
| --- | --- |
| Symlink-`node_modules` (frühere Messung) | 8 Assertions + 6 Suiten-Ladefehler |
| Echte lokale Installation, die 8 betroffenen Dateien | **52/52 PASS** |
| Echte Installation, Basis `9e90e53` | 2226 PASS / **3 FAIL** (genau die drei in 01E-QA behobenen Defekte) / 5 SKIP |
| Echte Installation, Endstand | **2289 PASS / 0 FAIL** / 5 SKIP |

Zusätzlich klassifiziert: ein Volllast-Einzelfehler in `src/components/CvBuilderEditorPdf.test.tsx`
(`vi.fn()` 0 Aufrufe) — **vorbestehender, bereits dokumentierter Flake** (`JM-CV-MOBILE-UPLOAD-01.md`,
PR #85: transient, isoliert 4/4 PASS); isoliert dreimal 4/4 PASS bestätigt. Kein Bezug zu diesen Tasks.

## 7. Offene Punkte (außerhalb des Scopes, unverändert)

- **Live-Provider-Check** der Übersetzung (PR #70) blieb bei HTTP 502 `model_unavailable` — historisch
  dokumentiert, nicht Teil dieser Tasks.
- **`cv-builder-workflow-02a`** erwartet weiterhin den alten Buttontext (Altlast, bereits im
  Changelog-Eintrag vom 2026-11-25 vermerkt).
- Kein Live-/Preview-/Production-Nachweis in diesen Tasks; alle Gates sind read-only und lokal.
- Die defekten 01E-Auditlog-Blöcke aus `9e90e53` bleiben stehen (Evidenz), Korrektur additiv.

## 8. Reproduktion

```bash
node scripts/release-management/check-version-consistency.mjs   # Exit 0
node scripts/release-management/check-release-readiness.mjs     # Exit 0
node scripts/release-management/validate-report-index.mjs       # PASS
node scripts/release-management/check-reference-integrity.mjs   # PASS
npx vitest run tests/release-management src/components/Footer.test.tsx src/lib/appInfo.test.ts
npx tsc -b && npx vite build
npx vitest run                                                  # 2289 PASS / 0 FAIL / 5 SKIP
```

Wichtig für reproduzierbare Läufe: `node_modules` muss **innerhalb** des Projekt-Roots liegen
(kein Symlink), sonst greift die `pdfjs-dist`-Worker-Restriktion von Vite.

## 9. Commit-Historie (`9e90e53..e48f10e`, 15 Commits)

| # | Commit | Inhalt |
| --- | --- | --- |
| 1 | `acb76f1` | fix(release-mgmt): echte Changelog-/SemVer-/Footer-/Lock-Validierung (F01–F06) |
| 2 | `91ca24a` | test(release-mgmt): Negativ-/Positiv-Regressionen + Fixture-Helper |
| 3 | `e01a1e1` | test(release-mgmt): 01E Footer-/Build-Identität + Moduldoku |
| 4 | `80969b3` | docs(release-mgmt): 01E-QA-Bericht, Auditlog, Accounting |
| 5 | `d8a01f5` | docs(release-mgmt): Linkform korrigiert + Index |
| 6 | `217a51b` | docs(release-mgmt): Vollsuite-Zahlen exakt belegt |
| 7 | `e6cc388` | chore(release-mgmt): Index-Regeneration |
| 8 | `5f31e48` | chore(release-mgmt): Index-Fixed-Point |
| 9 | `9b00abb` | docs(changelog): Einträge für #85, #70, #68 |
| 10 | `df96f65` | docs(release-mgmt): 01F-Bericht, Auditlog, 01E-QA-Nachtrag |
| 11 | `e54d381` | chore(release-mgmt): Index-Regeneration |
| 12 | `6beba5e` | docs(release-mgmt): Vollsuite-Stabilität präzisiert |
| 13 | `82a7d44` | chore(release-mgmt): Index-Regeneration |
| 14 | `90bb123` | docs(release-mgmt): Flake namentlich klassifiziert |
| 15 | `e48f10e` | chore(release-mgmt): Index-Regeneration |

Alle Commits sind gepusht; `origin/feature/jm-release-management-01` = `e48f10e`.

## 10. Abschluss

Beide Tasks sind inhaltlich abgeschlossen, evidenzbasiert belegt und ohne Greenwashing dokumentiert:
Die Validatoren prüfen jetzt tatsächlich, die drei Changelog-Lücken sind geschlossen, und die früher
als Fehler gemeldeten Testabweichungen sind als Umgebungsartefakt beziehungsweise vorbestehender
Flake klassifiziert.

**STOP — READY FOR RELEASE MANAGEMENT REVIEW.**
