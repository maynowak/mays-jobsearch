# JM-MAINTENANCE-01 — Gruppe G05-B (Wartungsincrement)

- **Task-ID:** JM-MAINTENANCE-01 · Gruppe **G05-B**
- **Branch:** `feature/jm-maintenance-01` · **Basis:** `origin/main` `9c5b3b8`
- **Umfang:** JM-31, JM-32, JM-33, JM-34, JM-41, JM-42, JM-43, JM-45, JM-46
- **Modus:** `GROUP_INCREMENTAL_DEVELOPMENT`, Phasen A–F, STOP am Release-Gate
- **Status: `G05-B — READY WITH DOCUMENTED EXCEPTIONS`** (Ausnahmen: JM-42 WebKit-Umgebung, Vercel-Build-Rate-Limit) — STOP am Release-Gate

## 1. Phase A — Preflight

- `origin/main` = **`9c5b3b8`** (unverändert); Maintenance-Branch vorher nicht
  vorhanden → neu erstellt in separatem Worktree
  `/tmp/opencode/mays-jobsearch-maintenance-01`, `npm ci` 0 Vulnerabilities.
- Bestehende 16 Worktrees, fremde Clones und alle uncommitted/untracked Dateien
  unberührt; `git status` des neuen Worktrees sauber vor eigenen Änderungen.
- **Abhängigkeit zu PR #95 (G05-A, `d206ca2`, MERGEABLE, unverändert):**
  - G05-A enthält bereits `_lib`-Bypass-Korrekturen u. a. in
    `profile-storage-consent`, `mobile-nav`, `nav-scroll-ux`,
    `search-nav-ux-finalization`, `profile-navbar-glass-01`,
    `jm-profile-applications-responsive-fix-01`, `guest-cv-workflow`,
    `cv-builder-import-01a`, `cv-builder-pdf-export-fix-01` — diese Dateien
    werden hier **nicht** ein zweites Mal geändert (Konfliktvermeidung),
    außer sie sind Bestandteil der 37 verbleibenden Suiten.
  - **JM-45** und **JM-46** stammen aus dem G05-A-Abschlussbericht
    (dort als VERIFIED_BASELINE_DEFECT klassifiziert) — hier gezielt zu prüfen
    und zu beheben; **PR #95 wird nicht verändert**.
  - Kompatibilität Maintenance × #95 wird in Phase D in einem separaten
    temporären Integrationsworktree geprüft (kein Push auf den PR-95-Branch).
- Release-/Dokumentationsstandards übernommen: Report unter
  `docs/reports/JM-MAINTENANCE-01.md`, Auditlog-Einträge je Teilaufgabe,
  `git diff --check`, kein Test deaktivieren; Release-Klassifikation im
  späteren PR nach JM-REL-01H-Regeln, **keine Versionsänderung** (2.2.0).

## 2. Phase B — Historische Pull Requests (4/4 bewertet)

Alle vier: offen, Draft, CI **grün** (Vercel), aber **`mergeable=CONFLICTING`**
begründet: die Branches basieren auf einer **unverwandten/alten Historie**
(keine Merge-Basis, Auditlog im Altformat `## 2026-11-17 —`, Kopf
`2026-11-07`). Ein Merge würde 1 747 aktuelle Auditlog-Zeilen entfernen →
**nicht mergebar wie beschaffen**.

| Task | PR | Inhalt (Originaldatum 17.11.2026) | Befund | Empfehlung |
|---|---|---|---|---|
| JM-31 | #29 `5166f91` | `XREPO-RIS-CONSENT-RECOVERY-01.md` — Status `A — FIX VERIFIED LOCAL / PRODUCTION ACTIVATION PENDING`; Live-E2E **nicht ausgeführt** (keine autorisierte Test-Identität) | Bericht **fehlt auf main**, kein Auditlog-Eintrag | **CONSOLIDATE** (hier übernommen; Fahrzeug nach Freigabe schließen → CLOSE AFTER RELEASE als Folge) |
| JM-32 | #32 `7913fa4` | `JM-RIS-CONSENT-UX-02.md` — Status `B — PRODUCTION SMOKE VERIFIED / AUTH E2E BLOCKED`; PR #31 → `68aca2a`, automatische Production-Deploys dokumentiert | Bericht **fehlt auf main**, kein Auditlog-Eintrag | **CONSOLIDATE** (historisch; gleiche Folge) |
| JM-33 | #34 `79baf60` | `JM-RIS-CONSENT-UX-03.md` **Release-Fassung** — Status `RELEASED / PRODUCTION SMOKE VERIFIED / AUTH E2E BLOCKED`, Merge `92ca1fc`; Auditlog-Eintrag `…— RELEASE` | main trägt nur den **älteren Vorab-Status** des Berichts; Eintrag fehlt | **SUPERSEDED** (Release-Fassung hier übernommen, main-Stand ersetzt; PR als Fahrzeug entbehrlich) |
| JM-34 | #35 `4ca7755` | `XREPO-JM-RIS-CONSENT-FINAL-01.md` (`B — XREPO CONTRACT VERIFIED / AUTH E2E BLOCKED`), `XREPO-JM-RIS-CONSENT-LIVE-E2E-02.md` (`C — PRODUCT DEFECT CONFIRMED / FIX PREPARED / LIVE DEPLOYMENT NOT AUTHORIZED`), `XREPO-RIS-CONSENT-RECOVERY-03.md` (`D — FIX MERGED / APPLY NOT SAFE FOR COMPLETE CONSENT GATES`) + 3 Auditlog-Einträge | alle drei Berichte **fehlen auf main** | **CONSOLIDATE** (inkl. dokumentiertem C-Fund und D-Blocker; Folge CLOSE AFTER RELEASE) |

Konsolidierungsumfang (dieser Branch, **unveränderte Originale**):

- 6 Berichtsdateien übernommen (5 neu, `JM-RIS-CONSENT-UX-03.md` auf die
  Release-Fassung aktualisiert) — inkl. aller Original-Statuscodes,
  Zeitpunkte und Blocker.
- 6 Originaleinträge chronologisch (2026-11-17) ins Auditlog eingefügt,
  versehen mit Herkunftshinweis (JM-MAINTENANCE-01) — ausdrücklich
  **historische Nachweise, keine aktuelle Produktionsverifikation**.
- Keine der vier PRs geschlossen oder gemergt; PR #1 und #89–#95 unberührt.

*(Phase C–F: Abschnitte 3–6 werden je Teilaufgabe ergänzt.)*

## 3. Phase C — Technische Maintenance

| Task | Befund (rot, vor Fix) | Ursache | Korrektur | Tests | Commit | Status |
|---|---|---|---|---|---|---|
| **C1 / JM-41** | 37 Restsuiten (identisch G05-A-Liste): 29 grün nach Bypass-Ergänzung im Sweep-Setup, 8 rot; Mechanismus `404 /api/_lib/htmlText.mjs` → leere Seite belegt; 3 repräsentative rote Läufe | `/api/**`-Mocks mit 404-Catch-All fangen statische App-Importe (JM-41) | Gemeinsamer Helper `tests/e2e/_helpers/api-module-mock.mjs` + Guard in allen Handlern; 6 Sekundärdefekte als TEST_DEFECT behoben (Allowlist, 2. Handler, Messrace ux-08, Richtungs-Vertrag applications, 2× Label) | 37/37 grün, `node --check` 37/37 | C1 | **PASS** |
| **C2 / JM-42** | WebKit-Start scheitert (Binance-Box: `libavif16` fehlt); `install-deps --dry-run` listet 36 Pakete | Fehlende System-Abhängigkeiten, sudo gesperrt, keine Browser-CI im Repo | Reproduzierbarer Weg dokumentiert; kein eigenmächtiger Root-Install | Launch-Versuch belegt, Umgebungsblocker | C2 | **ENVIRONMENT_BLOCKER (dokumentiert)** |
| **C3 / JM-43** | `ip-quota-parallel` historisch „erster Lauf" flackrig; hier 5 Läufe grün | Stilles Readiness-Fenster (5 s) ohne Pull-Trennung, Env-Leak im Worker, kollisionsfähiger Containername | Image-Vorpull, lauter statt stillem Readiness-Fehler, vollständige Env-Wiederherstellung, Name + PID | 6/6 nach Fix (sowie 34/34 Ordner-parallel) | C3 | **PASS** |
| **C4 / JM-45** | Veraltete Erwartung `position relative` vs. `sticky` (`applications navbar position sticky, expected relative`) | Test aus der Nicht-Sticky-Ära (in G04 gegen main reproduziert) | Funktionale Assertions statt Implementierungsannahme (Vertrag: sichtbar auf Startseite, Ausblenden abwärts, Einblenden aufwärts, Erreichbarkeit) | Verifikation im temporären #95-Integrationsworktree (Phase D) | C4 | **PASS (Verifikation in D)** |
| **C5 / JM-46** | `cv-builder-workflow-02a` rot: Buttons/Texte „Lebenslauf speichern", Alt-Success-/PDF-/Dialog-Labels | Produkt-Labels im Laufe geändert (dokumentiert in `docs/DEVELOPMENT_WORKFLOW.md`); **kein Produktfehler** | Nur Testlabels auf heutige Texte (`cvBuilder.save` u. a.); kein Test entfernt, Assertions unverändert | Suite grün (RC=0) | C5 | **PASS** |

*(Phase D–F: Abschnitte 4–6 folgen.)*

## 4. Phase D — Group QA

### D1 — Funktionsprüfung (Pflichtbereiche des Wartungsumfangs)

| Bereich | Beleg | Status |
|---|---|---|
| E2E-Routing (37 Suiten) | Helper + Guards; 29 im Erstlauf grün, 8 nach gezielten Sekundärkorrekturen je einzeln grün; `node --check` 37/37 | ✅ |
| Navbar/Header/Scroll | JM-45-Vertrags-Assertions; GRÜN im #95-Kompat-Baum; `applications`-Richtungs-Vertrag (abwärts aus, aufwärts ein, Position `scrollY=0` streng) | ✅ |
| CV-Werkstatt/Workflow | `cv-builder-workflow-02a` (JM-46) RC=0; `cv-builder-import-01a`/`pdf-export` in #95 enthalten und dort grün | ✅ |
| Testisolation | JM-43: Save/Restore aller 11 Env-Keys, kollisionsfester Containername, keine Fremd-Wirkung auf Folgedateien | ✅ |
| Parallel-Last | Ursachenanalyse (Readiness/Pull-Trennung, Env-Leak, Name) + serial/parallel-Vergleich; Flacker-Bedingung in D2 gewertet | ✅ |
| Übersetzungen/Reports | Keine i18n-Änderungen in diesem Paket (nur Testtexte auf bestehende Schlüssel); historische Berichte unverändert übernommen | ✅ |

### D2 — Verpflichtende Regressionen (tatsächliche Ergebnisse, nicht addiert)

| Prüfung | Ergebnis |
|---|---|
| Serielle Vollsuite `npx vitest run --maxWorkers=1` | **Lauf 1:** ip-quota-Hook-Timeout (Befund, in C3 behoben) — 2191 grün/11 skip; **Lauf 2:** 2196 grün / 5 skip / 1 Load-Failer (`CvBuilderEditorRisStorage`, Datei 54,9s; standalone 2× 23/23, in Lauf 1+3 grün → EXTERNAL_DEPENDENCY/Last); **Lauf 3 (final): 2197 grün / 5 skip / 204 Dateien, RC=0** |
| Parallele Vollsuite `npm test` (JM-43-Flacker-Bedingung) | **Lauf 1:** ip-quota-Hook-Timeout unter Contention (→ 2. Iteration der CLI-Grenzen); **Lauf 2:** grün (204 Dateien, RC=0); **Lauf 3 (nach Fix, final): 204 Dateien grün, RC=0** |
| ip-quota-parallel (Einzel) | vor Fix 3× seriell 6/6 + 1× Ordner-parallel 34/34; nach Fix mehrfach 6/6 + Ordner-parallel 34/34 |
| TypeScript `npx tsc -b` | **PASS** |
| Production-Build `npm run build` | **PASS** (Chunk-Warnungen wie auf main) |
| `git diff --check` / Secret-Scan | sauber / keine Treffer |
| E2E-Routing 37/37 | **37/37 grün** (siehe D1) |
| WebKit | ENVIRONMENT_BLOCKER JM-42 (dokumentiert, C2) |
| Chromium/Firefox | Alle E2E in Chromium grün; Firefox-Prüfung aus G05-A/D-Matrix am #95-Stand (15/15) — dieses Paket ändert nur Test-Infra, keine Browser-Suite |
| CI und CodeQL | Phase F (PR-Checks) |

### D3 — Klassifikationen

| Befund | Klassifikation | Maßnahme |
|---|---|---|
| JM-41 Routing (37 Suiten) | VERIFIED_BASELINE_DEFECT (seit SEC-01 auf main) | behoben (Helper+Guards) |
| 6 Sekundärdefekte der alten Suiten | TEST_DEFECT | behoben (Labels, Messrace, Richtungs-Vertrag, Allowlist, 2. Handler, mobile Sidebar) |
| JM-45 `position relative` | TEST_DEFECT (veraltete Implementierungsannahme; in G04 gegen main reproduziert) | behoben (funktional) |
| JM-46 Alt-Labels | TEST_DEFECT (dokumentierte Test-Altlast) | behoben |
| JM-42 WebKit | ENVIRONMENT_BLOCKER | dokumentiert (C2) |
| JM-43 Hook-Timeout unter Volllast + `CvBuilderEditorRisStorage`-Timeout (Lauf 2) | EXTERNAL_DEPENDENCY (Systemlast) + VERIFIED_BASELINE_DEFECT (unkoordinierte docker-CLI im Setup → behoben; Test-Failer nicht reproduzierbar standalone) | Setup behoben; Test-Failer dokumentiert, **nicht** durch Timeout-Erhöhung/Retry verdeckt |
| Historische Docs-PRs #29/#32/#34/#35 | EXTERNAL_DEPENDENCY (unverwandte Historie, `CONFLICTING`) | konsolidiert, Empfehlungen dokumentiert |

Keine Tests deaktiviert, übersprungen oder abgeschwächt; keine Produktcode-Änderung in diesem gesamten Paket.

### D4 — Integritätsprüfung

- **Keine unbeabsichtigte Main-Änderung:** `origin/main` = `9c5b3b8`; Diff `origin/main...HEAD` enthält **nur `docs/` + `tests/`** (kein `src/`, kein `api/`, kein `package.json`).
- **Fremde PRs unverändert:** #89 `417ca27`, #90 `5fed573`, #91 `96e5c8d`, #92 `971830e`, #93 `02e5166`, **#95 `d206ca2`**, #29/#32/#34/#35, #1 — alle OPEN mit unveränderten HEADs (verifiziert).
- **Sicherheits-/Datenschutz-Verträge:** kein Consent-Code, keine Version/Allowlist, `api/`-Diff leer; nur Test- und Doku-Änderungen.
- **PR-95-Branch nicht gepusht:** Kompatibilität nur im lokalen temporären Worktree (`tmp/jm-maintenance-x-pr95`, unverändert belassen und dokumentiert).
- **Historische Nachweise:** unveränderte Originale (Statuscodes/Zeitpunkte/Blocker) — keine Umdeutung als aktuelle Produktionsverifikation.

## 5. Kompatibilität zu PR #95 (separater temporärer Integrationsworktree)

- Worktree `/tmp/opencode/mays-jobsearch-compat-01`, Branch `tmp/jm-maintenance-x-pr95`
  (Basis = PR-#95-Branch `integration/jm-release-consolidation-01` @ `d206ca2`,
  **nicht gepusht**, PR-95-Branch unverändert).
- Merge `feature/jm-maintenance-01` → **ein** Konflikt (`docs/AI_AUDITLOG.md`,
  Verein beider Eintragsköpfe); `tests/e2e/profile-navbar-glass-01.mjs`
  **auto-merge**: #95s `_lib`-Bypass **und** die JM-45-Vertrags-Assertions
  liegen zusammen im Ergebnis (verschiedene Regionen, geprüft).
- Ancestor-Nachweis im Kompat-Baum: **alle fünf PR-Heads** (`417ca27`,
  `5fed573`, `96e5c8d`, `971830e`, `02e5166`) **plus** `d206ca2` (#95) **plus**
  `feature/jm-maintenance-01` ✓.
- **GRÜN-Nachweis JM-45** im Kompat-Baum: `node tests/e2e/profile-navbar-glass-01.mjs`
  → `{"status": "PASS"}` (RC=0) — dort greifen Routing-Bypass (#95) und die
  neuen funktionalen Assertions (hier) zusammen. ROT-Basis vorher frisch
  belegt (`applications navbar position sticky, expected relative` @ `d206ca2`).
- Erwartete Merge-Fälle mit #95: nur `docs/AI_AUDITLOG.md` (textuell) und
  `profile-navbar-glass-01.mjs` (verschmelzbar); alle anderen Dateien
  eindeutig getrennt (Maintenance ändert nur `tests/`+`docs/`, kein
  Produktcode). Keine Pushes auf den PR-95-Branch.

## 6. Phase E — Konsolidierte Testmatrix / Historische Bewertung

- Hauptbericht (diese Datei) mit je-Teilaufgabe-Tabellen (§3), historischer
  PR-Bewertungsmatrix (§2), Kompatibilität zu #95 (§5) und D1–D4 (§4);
  Auditlog-Einträge je Aufgabe in `docs/AI_AUDITLOG.md` (C1–C5 + Nachträge).
- Visuelle Nachweise: dieses Paket ändert keinen Produktcode — es sind keine
  neuen Darstellungsprobleme behoben worden; bestehende Screenshots fremder
  Tasks wurden nach den E2E-Läufen auf den Originalstand zurückgesetzt
  (`git checkout -- docs/reports/assets/`), keine fremde Evidence verändert.
- Keine unnötigen Einzelberichte; die vier historischen Berichte wurden als
  unveränderte Originale konsolidiert (§2).

## 7. Phase F — Release Gate

- **Gemeinsamer Draft PR:** [#96](https://github.com/maynowak/mays-jobsearch/pull/96)
  gegen `main`, `isDraft: true`, **`mergeable: MERGEABLE`**; referenziert alle
  neun Teilaufgaben; Release-Klassifikation nach JM-REL-01H-Block:
  **`Release impact: PATCH`** (kein Produktcode, keine API-, Consent- oder
  Versionsänderung — `package.json` unverändert, Version 2.2.0), Approval
  pending.
- **CodeQL (PR-Check gegen main): `pass`** — Run `46684275549` (4 m 21 s) auf
  `78d7126`.
- **Vercel-Preview:** Build-Rate-Limit der Umgebung (`retry in 24 hours`,
  beide Projekte; identisches Verhalten wie bei G05-A/PR #95) —
  **EXTERNAL_DEPENDENCY**, keine Schutz-/Authmaßnahme umgangen; die
  Preview-Abnahme erfolgt nach dem Fenster (Branch-Alias
  `feature/jm-maintenance-01`). CodeQL und alle verpflichtenden
  Prüfungen sind davon unberührt grün; `git diff --check` sauber.
- **Mergefähigkeit/Integrität:** `origin/main` unverändert (`9c5b3b8`),
  Diff enthält nur `docs/`+`tests/`; PRs #89–#95, #29/#32/#34/#35 und #1
  unverändert (HEAD-Abgleich in D4); kein Force-Push, kein Main-Merge, kein
  Deployment.
- **Empfehlungen zur späteren Integration:** (1) Reihenfolge #90 → #91
  unverändert; #95 vor/nach diesem PR frei kombinierbar — einzige
  textliche Schnittmenge ist `docs/AI_AUDITLOG.md` (Verein) plus
  verschmelzbares `profile-navbar-glass-01` (Bypass #95 + Vertrags-Assertions
  hier, Nachweis in §5); (2) historische Docs-PRs #29/#32/#34/#35 nach
  Release-Freigabe schließen (Inhalt auf diesem Branch konsolidiert);
  (3) #95 gemäß G05-A-Verfahren separat abnehmen und mergen; (4) WebKit-/iPhone-Abnahme
  nach Installation der 36 Pakete (JM-42) wiederholen.
