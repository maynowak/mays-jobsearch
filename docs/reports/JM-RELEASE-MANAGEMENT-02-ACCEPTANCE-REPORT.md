# JM-RELEASE-MANAGEMENT-02 — Final Acceptance (Review, Remediation & Verification)

**Status: `ACCEPTED — READY FOR CONTROLLED CI INTEGRATION REVIEW`**

Alle fünf Review-Findings (REL-F16 … REL-F20) wurden reproduziert, behoben und mit Regressionstests
belegt; die unabhängige Akzeptanz des Gesamtsystems ist durchgeführt. Zusätzlich wurde ein
**CI-Blocker** gefunden und behoben (nicht-portable SHA-Token-Auflösung). **Kein** Merge, kein Tag,
keine Release-Ausführung, kein Deployment, keine CI-Aktivierung, keine neuen Dependencies, kein
Produktcode, kein Version-Bump (`2.2.0` bleibt).

- **Datum:** 2026-12-01
- **Repository:** `maynowak/mays-jobsearch` · **Branch:** `feature/jm-release-management-01`
- **EXPECTED_HEAD bestätigt:** `8d119eec9f21ce882b8f47ba743757b8dd0aea43` (= `origin`, clean)
- **`origin/main`:** `9c5b3b8ae47220d1b3aa340492b8c850044361c5` (unverändert)
- **Prüfumgebung:** reales projektlokales `node_modules`, Node `v22.23.1`

---

> **Nachtrag JM-REL-03:** Der freigegebene read-only CI-Workflow und das Default-PR-Template sind
> installiert und live positiv/negativ geprüft (Draft PR, kein Merge, keine Required-Checks).
> Details: [`JM-RELEASE-MANAGEMENT-03-EXECUTION-LOG.md`](JM-RELEASE-MANAGEMENT-03-EXECUTION-LOG.md).

## 1. Preflight und Bestandsprüfung (01A–01H)

Repository-Root, Branch, lokaler/Remote-HEAD und Working Tree geprüft; `origin/main` unverändert.
Die abgeschlossenen Tasks wurden gelesen, **nicht** erneut implementiert:

| Task | Lieferung | Zustand |
| --- | --- | --- |
| 01A/01B | Discovery, Report-Klassifikation, Schema-v2-Index, historische Baseline | vorhanden |
| 01C | Referenz-/Link-Integrität, evidenzbasierte Ausnahmen | vorhanden |
| 01D/01E | Version-/Changelog-Konsistenz, Readiness, Build-Metadaten | vorhanden |
| 01E-QA/01F | Härtung F01–F06, Changelog-Reconciliation, Flake-Klassifikation | vorhanden |
| 01G | Release-Policy, Version-Automation, Build-Metadata-CLI | vorhanden |
| 01H | Härtung, npm-Integration, PR-Gate, Simulation, CI-Vorschlag | vorhanden |

## 2. Review-Findings: RED → GREEN

Jede Beobachtung wurde zuerst mit dem echten CLI reproduziert (RED), dann behoben und mit Test
belegt (GREEN).

### REL-F16 — leere Pflichtfelder blockierten nicht

**RED:** PR-Body mit `- Release impact:` (leer), sonst vollständig, `--pr 66` →
`PR classification: PASS` (Exit 0), weil der leere Wert als „vorhanden“ galt und die
Feldvalidierung übersprungen wurde. Gleiches Verhalten für `Task ID:   ` u. a.

**GREEN:** Ein vorhandenes, aber leeres Pflichtfeld erzeugt `empty classification field: <label>` und
blockiert (Exit 1). **6 Regressionstests** (ein Test je Feld).

### REL-F17 — expliziter Quell-Commit war nicht verifiziert

**RED:** In einem echten Git-Fixture (`git init` + Commit) wurde
`--source-commit deadbee` akzeptiert (`dry-run`, Exit 0), obwohl `HEAD` ein anderer Commit ist.

**GREEN:** Im Git-Checkout wird der explizite Commit gegen `git rev-parse HEAD` geprüft
(Präfix-Vergleich); Mismatch blockiert mit Nennung des HEAD, bei Übereinstimmung wird der volle HEAD
kanonisch gespeichert. Außerhalb eines Checkouts ist ein expliziter Commit nur mit `--fixture`
zulässig (sonst Exit 2). **3 Regressionstests**.

### REL-F18 — Idempotenter No-op umging Pflicht-Gates

**RED:** Nach einer Vorbereitung lief ein identischer zweiter Aufruf mit Exit 0 durch, obwohl
(a) der Footer-Vertrag gebrochen war oder (b) die dynamischen Build-Metadaten fehlten.

**GREEN:** Footer-Vertrag und dynamische Build-Metadaten werden jetzt **vor** beiden Pfaden (neuer
Kandidat und No-op) geprüft; der No-op blockiert zusätzlich, wenn die vorbereitete
Changelog-Abdeckung (`#<PR>` je PR) verloren ging. Fixture-Ausnahme bleibt explizit und wird im
No-op ausgewiesen. **3 Regressionstests**.

### REL-F19 — Kandidaten-Identität ohne Titel

**RED:** Zweiter Aufruf mit identischen PRs, aber anderem Titel (`Alpha` → `Beta`) galt als
identischer Kandidat (`idempotent no-op`, Exit 0), obwohl der vorgeschlagene Changelog-Inhalt ein
anderer ist.

**GREEN:** Das Ledger speichert `title` (Schema verlangt nicht-leeren Titel); die Identität umfasst
Datum, Quell-Commit, **Titel** und klassifiziertes PR-Set inkl. Notes. Der Default-Titel wird bei
bestehenden Kandidaten aus der gespeicherten Version reproduziert (titellose Wiederholungen bleiben
idempotent). **3 Regressionstests**.

### REL-F20 — Report-Pfade ohne Containment/Traversal-/Symlink-Schutz

**RED:** `Report reference: docs/reports/../CHANGELOG.md` → `PASS`; ein Symlink im
Report-Verzeichnis auf eine Datei außerhalb → `PASS`. Das Ledger akzeptierte beliebige
`trace.report`-Strings.

**GREEN:** Gemeinsamer Resolver `lib/safe-path.mjs` erzwingt für PR-Gate **und** Ledger-Trace:
keine absoluten Pfade, kanonische Form `docs/reports/<pfad>.md`, Containment (kein `..`, keine
Flucht), keine Symlinks, realpath-Containment und Existenz (PR-Gate) bzw. optionale Existenz mit
Symlink-Prüfung (Ledger). **5 Regressionstests** (Traversal, nicht-kanonisch, absolut, Symlink;
Ledger-Traversal, Ledger-Symlink).

### Zusätzlich gefundene Bypässe (im Sinne von „equivalent bypasses“)

| Bypass | Verhalten | Behandlung |
| --- | --- | --- |
| `--title "   "` | wurde still auf den Default-Titel abgebildet (Exit 0) | jetzt Exit 2 mit klarer Meldung; **+1 Test** |
| Doppelter Slash / innerer `..` / Backslash im Report-Pfad | wurde als Pfad akzeptiert bzw. falsch aufgelöst | kanonische Prüfung blockiert alle drei (Sonden belegt) |
| Whitespace-only Pflichtfelder | siehe REL-F16 | blockiert |

## 3. Zusätzlicher Akzeptanzbefund: nicht-portable SHA-Token-Auflösung (CI-Blocker)

**Beobachtung:** `c3fe23a` (Auditlog-Token „Aurora Glass Dashboard“) existiert nur als **dangling
Commit** im lokalen Clone — in keinem Branch/Tag erreichbar. Die Index-Erzeugung wertete reine
Objekt-Existenz als „aufgelöst“ (`resolvedSinceBaseline`), ein frischer Clone konnte das nicht
reproduzieren.

**Konsequenz (gemessen):** Ein frischer Klon des Branch-Stands ließ `release:verify` am
Report-Index scheitern (`DRIFT`), obwohl der Worktree grün war — der vorgeschlagene CI-Gate wäre
also **reproduzierbar rot** gewesen.

**Fix:** Commit-Tokens gelten nur als aufgelöst, wenn sie von einem **Ref erreichbar** sind
(`git rev-list --all`). Dangling-Objekte werden wie fehlende Tokens klassifiziert; Blob/Tree/Tag-
Tokens behalten die Existenz-Semantik. Der Index wurde regeneriert
(`unresolved = 1e6dd34, c3fe23a`, `resolvedSinceBaseline = []`). **+2 Regressionstests**
(dangling → unresolved, reachable → resolved).

## 4. Unabhängige Akzeptanz des Gesamtsystems

| Bereich | Prüfung | Ergebnis |
| --- | --- | --- |
| Report-Klassifikation & Index | `release:index` (read-only) | `reports: 619`, `validation PASS`, **drift: none** |
| Historische Ausnahmen | Index-Validierung | 8 historische Ausnahmen, 0 Regressionen, 0 unclassified |
| Referenz-Integrität | `release:references` | **PASS**, 0 neue Regressionen |
| Versions-Konsistenz | `release:check` | **PASS**: strikte SemVer, beide Lockfelder, Footer-Reihenfolge |
| Changelog-Abdeckung | `release:check` | 10 Auditlog-PRs, **6 covered, 4 excepted, 0 unresolved**; 7 Einträge newest-first |
| Build-Metadaten | `release:metadata` | **PASS**; dynamisch: Version `2.2.0`, Env `development`, SHA `52cd6f0` |
| PR-Klassifikation | CLI gegen synthetischen Body | valide Klassifikation **PASS** (`#85` dokumentiert); Konflikt `PATCH` vs `MAJOR` **blockiert** |
| Release-Vorbereitung | Dry-Run auf dem echten Repo | bindet an `HEAD 52cd6f0…`, schlägt `2.2.1` vor, hypothetischer Footer `Version 2.2.1 · development · feature/… · 52cd6f0`, **keine Dateiänderung** |
| Duplikat./Stale./Concurrent | Testsuite | 59 prepare-release-Tests inkl. ID-Konflikt, PR-Duplikat, gleiche Zielversion, fremder Quell-Commit |
| Read-only-Garantie | `git status` nach allen Gates | **clean** (0 Änderungen durch CLIs) |
| Fixture-Isolation | Repo-Prüfung | kein `docs/release-management/RELEASES.json` im Repo; Fixtures ausschließlich unter `/tmp` |
| Komplette Release-Simulation | `release-simulation.test.mjs` | **12/12 PASS** (NONE/PATCH/MINOR/MAJOR, Highest-Impact, BLOCKED-Fälle, Write/Trace, Idempotenz, Fixture-Metadaten, Footer) |
| CI-Vorschlag-Kompatibilität | drei frische Klone (siehe §5) | erfordert `fetch-depth: 0` + alle Refs |

## 5. CI-Kompatibilität (GitHub-Merge-Checkout & History)

Gemessen mit drei frischen Klonen des Branch-Stands, jeweils `verify-release.mjs`:

| Checkout | Ergebnis | Ursache |
| --- | --- | --- |
| `--depth 1` (≈ `fetch-depth: 1`) | **FAIL** (report index) | SHA-Reconciliation braucht die Historie; ~90 legitime Tokens sonst „unresolved“ |
| volle Historie, nur der Branch | **FAIL** (1 Regression) | Token auf anderem Branch (`5e15fcc`, ungemergte Security-Evidenz) nicht erreichbar |
| volle Historie **+ `+refs/heads/*` / `+refs/tags/*`** | **PASS 5/5** | alle Ref-Objekte vorhanden |

**PR-Merge-Checkout:** `actions/checkout` prüft bei `pull_request` den Merge-Commit
(`refs/pull/N/merge`), nicht den PR-Head. Für das Klassifikations-Gate ist das unproblematisch
(es liest PR-Body + PR-Nummer). `release:verify` prüft damit bewusst den gemergten Zustand.
Die **Release-Vorbereitung gehört nicht in dieses Gate** (menschlicher Schritt); würde sie je in CI
laufen, müsste der PR-Head ausgecheckt werden (`ref: ${{ github.event.pull_request.head.sha }}`),
weil REL-F17 `--source-commit == HEAD` verlangt.

Der Vorschlag (`docs/release-management/CI-GATE-PROPOSAL.md`) wurde entsprechend ergänzt:
`fetch-depth: 0`, Fetch aller Branch-/Tag-Refs, Merge-Checkout-Hinweise, gemessene Kompatibilitätstabelle.
**Keine Datei unter `.github/` angelegt oder geändert.**

## 6. Final Gates

| Gate | Ergebnis |
| --- | --- |
| Fokussierte Suiten (10 Dateien) | **219/219 PASS** |
| Vollsuite | **2405 PASS / 0 FAIL / 5 SKIP** (2410 Tests, 212 Dateien + 3 übersprungen), Exit 0 |
| `tsc -b` / `vite build` | **PASS** (nur bekannte Chunk-Größen-Warnung) |
| `release:verify` | **PASS — 5/5** (Version, Metadaten, Readiness, Index, Referenzen) |
| `validate-report-index` | PASS (Drift 0, Regressionen 0) |
| Version / Footer | `2.2.0` unverändert; `Version {version} · {environment} · {branch} · {shortCommitSha}` |
| Skips | 5 (unverändert, vorbestehende opt-in Live-/Infrastruktur-Suiten) |
| Neue Skips | **0** |
| Unerwartete Fehlschläge | **0** |

## 7. Grenzen

- Kein Merge, kein Tag, keine Release-Ausführung, kein Deployment, keine CI-Aktivierung.
- `--write` der Release-Vorbereitung bleibt Fixture-only und verweigert Git-Checkouts.
- Keine Live-/Preview-/Production-Prüfung; alle Gates sind read-only und lokal.
- Keine RIS-/AWS-/Terraform-/DSGVO-Änderung, keine parallele Branch-Änderung.
- Der CI-Vorschlag ist weiterhin **nicht aktiv**; Aktivierung erfordert separate Freigabe.

## 8. Commits

| Commit | Inhalt |
| --- | --- |
| `e179883` | REL-F16 — leere Pflichtfelder blockieren (6 Tests) |
| `a0b0361` | REL-F20 — kanonische Report-Pfade, Traversal-/Symlink-Schutz (5 Tests) |
| `bc5c3ea` | REL-F17 — Quell-Commit-Verifikation gegen HEAD (3 Tests) |
| `a4d7190` | REL-F18 — No-op prüft Footer/Metadaten/Changelog-Abdeckung (3 Tests) |
| `58a3b05` | REL-F19 — Identität inkl. Titel (3 Tests) |
| `a54a088` | verwandter Bypass — leerer `--title` (1 Test) |
| `52cd6f0` | ref-basierte SHA-Token-Auflösung (CI-Determinismus) + 2 Tests |
| `f3b3c7a` | Akzeptanzbericht, Auditlog, Accounting, CI-Vorschlag/Policy |
| `8605556`, `e8c6686`, `2b36a93` | Index-Regenerationen (Fixed-Point) |

Alle Commits sind einzeln gepusht; `origin/feature/jm-release-management-01` entspricht dem Endstand.

**STOP — ACCEPTED, READY FOR CONTROLLED CI INTEGRATION REVIEW.**
