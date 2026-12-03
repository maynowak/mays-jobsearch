# JM-RELEASE-CONSOLIDATION-01 — Konsolidierung G05-A (JM-44)

- **Task-ID:** JM-RELEASE-CONSOLIDATION-01 · Gruppe **G05-A** · JM-44
- **Integrationsbranch:** `integration/jm-release-consolidation-01`
- **Ausgangs-Main:** `9c5b3b8` (Merge PR #88) — **unverändert**, kein Main-Merge,
  kein Production-Deployment, kein Force-Push
- **Modus:** kontrollierte Integration von fünf PR-HEADs, STOP am Release-Gate
- **Status:** `G05-A — READY FOR CONSOLIDATED VISUAL AND DEVICE ACCEPTANCE`
  (vorbehaltlich Abschnitt 5/6: Preview-Authentifizierung, Umgebungsgrenzen)

## 1. Ausgangslage und Quell-HEADs (Phase A)

| PR | Gruppe | Arbeitspakete | Quell-HEAD (erwartet → verifiziert) | CI je PR |
|---|---|---|---|---|
| #89 | G01 | Mobile CV Upload (Android-PDF, Lesefehler, Dedup) | `417ca27` ✓ | CodeQL pass · Vercel pass |
| #90 | G01 | Profil Loading UX (Statusmodell, Ladeinformationen) | `5fed573` ✓ | CodeQL pass · Vercel pass |
| #91 | G01 (Base = #90) | Consent Mobile UX (Dialog, Verarbeitung) | `96e5c8d` ✓ | Vercel pass |
| #92 | G03 | Account Management (Konto, Passwort, E-Mail, Löschung) | `971830e` ✓ | CodeQL pass · Vercel pass |
| #93 | G04 | Responsive UX + Demo | `02e5166` ✓ | CodeQL pass · Vercel pass |

- Keine unerwarteten fachlichen Änderungen; weitere offene PRs nur
  #29/#32/#34/#35 (Docs, ausgeschlossen) und #1 (ausgeschlossen) → kein STOP.
- 15 bestehende Worktrees, Haupt-Worktree mit uncommitted/untracked Dateien und
  der parallele Clone `jm/rel01e` (Branch `feature/jm-release-management-01`)
  unberührt; eigener Integrationsworktree `/tmp/opencode/mays-jobsearch-integration-01`.
- Bestehende Release-Management-Regeln (JM-REL-01H, Branch
  `feature/jm-release-management-01`) berücksichtigt: **keine** eigene
  Versionsverwaltung, `package.json`-Version **2.2.0 unverändert**, PR-Block
  „Release classification" + `docs/CHANGELOG.md`-Eintrag genutzt;
  `docs/API_VERSIONING_STANDARD.md` (URL-API-Versionierung) nicht einschlägig.

## 2. Integrationsmatrix (Phase B, kompakt)

| Datei | #89 | #90 | #91 | #92 | #93 | Maßnahme |
|---|---|---|---|---|---|---|
| `docs/AI_AUDITLOG.md` | ✓ | ✓ | ✓ | ✓ | ✓ | Verein aller Einträge (keiner entfernt) |
| `package.json` | ✓ | ✓ | ✓ | ✓ | ✓ | Verein aller Skripte (auto-merge geprüft) |
| `src/App.tsx` | ✓ | ✓ | ✓ | – | ✓ | auto-merge, DemoBanner exakt 2 Instanzen geprüft |
| `src/i18n.tsx` | ✓ | ✓ | ✓ | ✓ | – | Schlüsselgruppen EN+DE vereint |
| `src/styles.css` | – | ✓ | ✓ | ✓ | ✓ | Regelblöcke vereint (2× semantisch rekonstruiert) |
| `DashboardV2.tsx` | – | ✓ | ✓ | ✓ | – | Imports vereint, beide Render-Bereiche erhalten |
| `tests/e2e/profile-storage-consent.mjs` | – | ✓ | ✓ | ✓ | ✓ | identischer `_lib`-Bypass → **genau 1×** |
| übrige Dateien | nur #89 | nur #90/91 | nur #91 | nur #92 | nur #93 | keine Überschneidung |

Fachlich notwendige Reihenfolge: **#90 → #91** (Stapel); #91 nicht cherry-pickt
(Merge-Base = `5fed573`).

## 3. Integrationsreihenfolge und -commits (Phase C)

| Schritt | Quelle | Commit | Konflikte → Auflösung | Fokussierte Regression |
|---|---|---|---|---|
| C1 | #89 `417ca27` | Fast-Forward (5 Commits über `9c5b3b8`) + Checkpoint `c74c3e1` | keine | `tsc` ✓ · Unit **142/142** · E2E `cv-mobile-upload-02` 0 Failures · `guest-cv` grün |
| C2 | #90 `5fed573` | Merge `bc92abf` + Checkpoint `27f9d42` | **nur** Auditlog → Verein aller Eintragsköpfe | `tsc` ✓ · Unit **162/162** · E2E `profile-loading-ux-01`, `profile-storage-consent` grün |
| C3 | #91 `96e5c8d` | Merge `c3b7428` + Checkpoint `6941768` | **nur** Auditlog → Verein; **kein Cherry-Pick**, Vorgänger aus C2 enthalten | `tsc` ✓ · Unit **169/169** · E2E `consent-mobile-ux-01` 0 Failures (7 Szenarien), `profile-storage-consent` grün |
| C4 | #92 `971830e` | Merge `b9256c4` + Checkpoint `301cd2e` | **5 Dateien fachlich**: Auditlog (Verein); i18n EN+DE (`profileStatus/consent` + `account`); styles.css 2 Blöcke (git hatte gemeinsame Deklarationen von `.consent-success`/`.account-form__success` aligniert → beide Regelblöcke vollständig rekonstruiert, Brace-Balance 0); DashboardV2-Imports (Verein); `profile-storage-consent` (Bypass 1×) | `tsc` ✓ · Unit **79/79** · E2E `account-management-01` 0 Failures · `account-erasure` PASS (gemocktes Gate) |
| C5 | #93 `02e5166` | Merge `cff9e77` + Checkpoint `a7d0ede` | Auditlog (Verein); styles.css 1 Block (Consent/Account + G04 `scroll-padding`/`navbar-mini-menu`/`demo-banner`/`back-to-top` vereint); **Doppel-Bypass nach Auto-Merge erkannt → 1×** | `tsc` ✓ · Unit **117/117** · E2E `mobile-responsive-01` **15/15**, `nav-scroll` grün, `demo` ALL PASSED |

Keine Konfliktlösung per `ours`/`theirs`; keine entfernten Funktionen oder
Sicherheitsprüfungen; identische Test-Routing-Korrekturen nur einmal übernommen.
**Alle fünf PR-HEADs sind Ancestore des Integrations-HEAD** (`git merge-base
--is-ancestor` je PR ✓).

## 4. Funktions- und Testmatrix (Phase D)

### D1 — Funktionsprüfung (Pflichtbereiche)

| Bereich | Beleg (integrierter Code) | Status |
|---|---|---|
| Mobile CV Upload (Auswahl, Lesefehler, Retry, Duplikat) | `test:e2e:cv-mobile-upload-02` 0 Failures; Unit `cvFileRead`/`pdf` | ✅ |
| CV-Werkstatt (Temporär-Import, Dokumentverarbeitung) | `test:e2e:cv-builder-import` **PASS**, `test:e2e:cv-builder-pdf-export-fix-01` **PASS** (Download + Success-Toast) | ✅ |
| Profil (Ladeinfos, Statuskarten, gezieltes Nachladen) | `test:e2e:profile-loading-ux-01`; Unit `profileStatus`/`ProfileStatusOverview` | ✅ |
| Consent (Checkbox, Dialog, Verarbeitung, Ergebnis) | `test:e2e:consent-mobile-ux-01` (7 Szenarien), `profile-storage-consent`; Unit `consentResult`/`consentStatus`/`StorageConsentLive`/`PrivacyPolicyDialog` | ✅ |
| Consent-Sicherheit: unbekannt ≠ fehlend ≠ nicht freigegeben | E2E `07-status-unknown`/`mobile-unknown` behandelt Status ausdrücklich als „unbekannt"; Unit-Modell `profileStatus` (8 Zustände, `unavailable` ≠ `consent-required`) | ✅ |
| Kontowechsel: keine veralteten/fremden Daten | `profileStatus` Owner-Key-Schutz (`ownerKey`-Tests, 2), `useRisConsentLive` verwirft späte Antworten | ✅ |
| Mein Konto (Infos, Navigation) | `test:e2e:account-management-01` (inkl. `mobile-account`) | ✅ |
| Passwort (Änderung, Reset) | Unit `PasswordChangeForm`/`PasswordResetForm`/`passwordPolicy`; Account-E2E | ✅ |
| E-Mail (Änderung, Verifizierung) | Unit `EmailChangeForm`; Account-E2E | ✅ |
| Kontolöschung (Freigabe-Gate, sichere Navigation) | `test:e2e:account-erasure` PASS (gemocktes Gate, 1 Aufruf); Unit `AccountSection` (nicht-verifiziert- und nicht-verfügbar-Fälle). **Serverseitige Löschung: JM-20 (extern) — nur UX belegt** | ✅ (UX) |
| Datenexport (keine vorgetäuschte Verfügbarkeit) | `account.export.status` = „wird derzeit vorbereitet und steht noch nicht zur Verfügung" (DE/EN), Unit-Assertion `account-export-status`; **funktionelle Verfügbarkeit: JM-23 (extern) — nicht behauptet** | ✅ (UX) |
| Mobile Navigation (Header, Hamburger, Scrollposition) | `test:e2e:mobile-nav` grün; Audit `JM-24-mini-menu` 15/15 | ✅ |
| Nach-oben-Button (keine Überlagerung) | Audit `JM-25-compact`/`JM-25-dialog-guard`/`JM-25-overlap`/`JM-25-menu-guard`; `nav-scroll` grün | ✅ |
| Demo (Eintritt, Nutzung, Ausstieg, Datentrennung) | `test:e2e:demo` ALL PASSED; Audit `JM-30-*` (Exit/Reload/Auth-Trennung/keine Schreibrequests) | ✅ |
| Übersetzungen DE/EN | `i18n.test` (in Vollsuite), Audit `JM-40-ux` (keine rohen Schlüssel), i18n-Schlüsselgruppen beider Sprachen vereint geprüft | ✅ |

### D2 — Verpflichtende Regressionen (konsolidiertes Ergebnis, NICHT addiert)

| Prüfung | Ergebnis |
|---|---|
| Serielle Vollsuite `npx vitest run --maxWorkers=1` | **2332 bestanden / 5 übersprungen** (218 Dateien bestanden, 3 übersprungen), **RC=0**, 257 s — **ein** konsolidierter Lauf |
| TypeScript `npx tsc -b` | PASS (mehrfach je Integrationschritt) |
| Production-Build `npm run build` | PASS (validiert u. a. die CSS-Rekonstruktion) |
| `node --check` aller `api/**/*.mjs` (CI-Gate) | 0 Fehler |
| `git diff --check` | sauber · Secret-Scan (`AKIA…`, Private Keys, `sk-…`) **0 Treffer** |
| Neue E2E-Suiten #89–#93 | `cv-mobile-upload-02` ✓ · `guest-cv` ✓ · `profile-loading-ux-01` ✓ · `profile-storage-consent` ✓ · `consent-mobile-ux-01` ✓ · `account-management-01` ✓ · `account-erasure` ✓ · `mobile-responsive-01` ✓ |
| Relevante bestehende E2E | `cv-builder-import` ✓ · `cv-builder-pdf-export-fix-01` ✓ · `mobile-nav` ✓ · `nav-scroll` ✓ · `search-results` ✓ · `demo` ✓ |
| Browser | **Chromium**: alle genannten Suiten grün; **Firefox**: `mobile-responsive-01` **15/15 grün** (`PW_BROWSER=firefox`); **WebKit/iOS**: nicht ausführbar (JM-42) |
| Responsive 320–1920 px | Audit-Matrix `JM-29-responsive`: **40 Breakpoint-/Routen-Kombinationen ohne Overflow** (320/360/390/430/768/1024/1440/1920) auf dem integrierten Code |

### D3 — Bekannte Vorbestände und Klassifikation

| ID/Befund | Klassifikation | Maßnahme |
|---|---|---|
| **JM-41** E2E-Routing (58 Mock-Suiten, `_lib`-Bypass teils fehlend) | VERIFIED_BASELINE_DEFECT | In der Pflichtmenge **konsolidiert**: Bypass in `profile-storage-consent` 1× (statt 5×), ergänzt in `cv-builder-import-01a`, `cv-builder-pdf-export-fix-01` (Test-only). **Restbestand 37 Kandidaten** (404-Catch-All ohne Bypass, außerhalb der D2-Pflichtmenge) → Übergabe an **G05-B** |
| Veraltete CV-Testlabels („Als PDF herunterladen", „PDF wurde erstellt.") | VERIFIED_BASELINE_DEFECT (kein PR änderte die Texte, `git diff` je PR = 0) | Minimale Testkorrektur auf heutige Labels (wie dokumentiert für `cv-builder-workflow-02a`); **kein Test entfernt, keine Assertion abgeschwächt**; danach beide Suiten PASS |
| **JM-42** WebKit `libavif16` ohne sudo | ENVIRONMENT_BLOCKER | Nicht ausführbar; iPhone-Abnahme nur mit fehlerfreier WebKit-Umgebung |
| **JM-43** Parallel-Last-Flackern (`ip-quota-parallel`) | VERIFIED_BASELINE_DEFECT (beobachtet in Vorberichten) | Serielle Vollsuite in diesem Lauf **ohne Flackern** (RC=0) |
| **JM-45** `profile-navbar-glass-01`: „applications navbar position sticky, expected relative" | VERIFIED_BASELINE_DEFECT (im G04-Vergleich mit `origin/main`-Navbar identisch reproduziert; Erwartung veraltet) | Nicht in diesem Paket geändert → **G05-B** |
| `cv-builder-workflow-02a` (alter Buttontext, in `docs/DEVELOPMENT_WORKFLOW.md` dokumentiert) | VERIFIED_BASELINE_DEFECT | Außerhalb der D2-Pflichtmenge; unverändert |

Keine Tests deaktiviert, übersprungen oder abgeschwächt.

### D4 — Integritätsprüfung

- **Alle fünf PR-HEADs in der Historie:** `git merge-base --is-ancestor` für
  `417ca27`, `5fed573`, `96e5c8d`, `971830e`, `02e5166` → je **wahr** ✓
- **Funktionen erhalten:** D1-Matrix oben, jede Teilaufgabe mit eigener Suite ✓
- **Sicherheits-/Datenschutz-Verträge unverändert:** `git diff origin/main HEAD --
  api/` **leer**; keine Consent-Versionen/Hashes/Literalwerte geändert
  (einziger Treffer: `textHash: constants.hash` im neuen #91-Test-Mock,
  Durchreichung des Bestandswerts); keine Allowlist-/Gate-Änderung; Version
  **2.2.0** unverändert; Secret-Scan 0
- **Keine fremden personenbezogenen Daten bei Kontowechsel:** Owner-Key-Schutz
  in `profileStatus` getestet; Account-E2E nutzt synthetische Werte
- **Main unverändert:** `origin/main` = `9c5b3b8` ✓, kein Push auf main,
  keine bestehenden PRs geschlossen oder gemergt
- **Umfang:** 108 Dateien, +9989/−496 (davon 74 Dateien ohne `docs/`,
  +9074/−496)

## 5. CI- und CodeQL-Evidenz (Phase F)

- **Gemeinsamer Draft PR:** [#95](https://github.com/maynowak/mays-jobsearch/pull/95)
  gegen `main`, `isDraft: true`, **`mergeable: MERGEABLE`**; referenziert alle
  fünf Arbeitspakete und enthält den Release-Klassifikations-Block
  (MINOR, `Release approval status: pending`).
- **CodeQL (regulärer PR-Check gegen Main): `pass`** — Run
  `46645870967` (`CodeQL Analysis (javascript-typescript, none)`), 3 m 45 s.
  Zusätzlich ein `workflow_dispatch`-Lauf der G04-Phase: `46619755788` pass.
- **Vercel-Preview:** Deployments der letzten sechs Branch-Pushes einzeln
  geprüft: `c74c3e1`, `27f9d42`, `6941768` **success** (beide Projekte),
  `b7657dc` **success** für `mays-jobsearch`
  (https://vercel.com/maymilly/mays-jobsearch/4sgxLiQN6VYpKLdeBEaE62WBeEiY),
  `a7d0ede`, `301cd2e`, `518d74c` **failure: „Deployment rate limited — retry
  in 24 hours"** (beide Projekte). Der Branch-Alias
  `mays-jobsearch-git-integration-jm-release-consolidation-01-maymilly.vercel.app`
  ist derzeit **NXDOMAIN** (kein aktives Deployment), deployment-spezifische
  URL antwortet `DEPLOYMENT_NOT_FOUND`.
- **Preview-Authentifizierung / Testbarkeit:** Für einen funktionierenden
  Referenz-Preview derselben Umgebung (Branch `feature/jm-responsive-ux-01`)
  liefert `curl -L` **HTTP 200 mit App-HTML und ohne Login-/Auth-Redirect** —
  die Previews sind also grundsätzlich öffentlich ohne Auth-Wall testbar.
  Für den konsolidierten Branch galt das zunächst (**EXTERNAL_DEPENDENCY**,
  „retry in 24 hours" für `301cd2e`/`a7d0ede`/`518d74c`) — es wurde keine
  Schutz- oder Authentifizierungsmaßnahme umgangen; der finale Stand war
  zusätzlich lokal verifiziert (Abschnitt 4) und über die sechs
  Konsolidierungs-Screenshots
  (`docs/reports/assets/JM-RELEASE-CONSOLIDATION-01/`) belegt.
- **Aktualisierung auf dem finalen Head `b5e8451`:** nach Durchlaufen des
  Rate-Limit-Fensters sind **alle erforderlichen Checks grün** — CodeQL
  `pass` (Run `46647834850`, 4 m 42 s), `Vercel Deployments – Maymilly`
  `pass` („All required and affected projects deployed"), `Vercel Preview
  Comments` `pass`, `Vercel – mays-jobsearch` `pass` (Deployment
  `HhM4jfqYJmTsdrgFkd5YmVnVdNqG` = Commit `b5e8451`); nur das sekundäre
  Projekt `mays-job-matcher` bleibt rate-limited (nicht im Required-Satz).
- **Gemeinsames Preview (finale Evidenz):**
  `https://mays-jobsearch-git-integration-jm-release-conso-efbf2b-maymilly.vercel.app`
  → `curl -L` **HTTP 200**, 2 597 Bytes App-HTML (`id="root"`, korrekter
  Seitentitel), **kein Redirect, keine Auth-Wall-Kennzeichen (0 Treffer)**.
  Die Preview-Abnahme ist damit möglich; die Preview-Authentifizierung ist
  **kein** Blocker. Deployment-Identität: Vercel-Commit == Branch-HEAD
  `b5e8451` (Footer-SHA gemäß `docs/DEVELOPMENT_WORKFLOW.md` §3 vor der
  Abnahme gegenprüfen).

## 6. Verbleibende Blocker und Übergaben

1. **WebKit/iOS-Geräteabnahme** — ENVIRONMENT_BLOCKER JM-42 (`libavif16`,
   sudo gesperrt): iPhone-Abnahme erst nach Installation der
   Playwright-Systemabhängigkeiten.
2. ~~Vercel-Preview~~ — **erledigt**: Preview für `b5e8451` deployt und
   öffentlich erreichbar (HTTP 200 ohne Auth-Wall, Abschnitt 5). Offen bleibt
   nur das sekundäre Projekt `mays-job-matcher` (rate-limited, nicht Required).
3. **G05-B (unabhängige Altlasten):** JM-41-Restbestand (37 Suiten),
   JM-45 Navbar-Erwartung, veraltete `cv-builder-workflow-02a`-Erwartung.
4. **Externe Abhängigkeiten (zurückgestellt):** JM-08–11 (serverseitiger
   Consent, RIS-Upgrade, DSGVO), JM-20 (systemweite Kontolöschung),
   JM-23 (Datenexport), JM-35/PR #1 (ApplicationV1). **UX dieser Funktionen
   ist getestet; tatsächliche serverseitige Funktionsfähigkeit wird hier nicht
   behauptet.**
5. **Kein Merge, keine Release-Freigabe** — STOP am Release-Gate; PRs #89–93
   bleiben offen und ungemergt (siehe Abschnitt 8).

## 7. Gemeinsame Geräteabnahme — Checkliste

**Vorbedingungen:** Vercel-Preview des Integrations-Branches geöffnet
(Abschnitt 5), DE/EN umschaltbar, für die Demo-Pfade ggf. echtes Konto
vorbereiten (nicht im Test-Konto löschen).

**A. Android-Smartphone (Chromium-basiert, z. B. Pixel/Konfiguration 393×851)**

1. CV-Upload: PDF über „Lebenslauf hochladen" wählen → Lesefehler-Hinweis
   bei nicht lesbarem File → erneute Auswahl → nur **ein** Dokument in der
   Liste (kein Doppel-Parse).
2. CV-Werkstatt: Import öffnen, Vorschau bestätigen, Editor prüfen,
   „PDF herunterladen" → Datei landet im Download-Ordner, Toast
   „PDF wurde heruntergeladen.".
3. Profil: Statusübersicht lädt sichtbar (Ladezeilen), „Erneut laden"
   betroffener Bereiche, „Einstellungen öffnen".
4. Consent: Dialog öffnen, Checkbox mit Grund gesperrt, Verarbeitung sichtbar
   **ohne** zweiten Schreibvorgang, Status „unbekannt" nie als fehlend.
5. Konto: „Mein Konto" — Passwort ändern, E-Mail-Änderungs-Code-Flow,
   Kontolöschung nur bis zum Freigabe-Gate (kein echtes Löschen!), Export als
   „noch nicht verfügbar" ausgegeben.
6. Navigation: Header, Hamburger auch nach dem Scrollen erreichbar (Mini-Menü
   oben rechts), „Nach oben" ohne Überlagerung, Demo-Hinweis unter dem Header,
   Demo-Ausstieg landet auf `/`, kein Demo-Flag danach.
7. Overflow: 320/360/390/430 px kein horizontales Scrollen.

**B. Desktop (1440/1920)**

1. Landing, `/search`, `/profil`, `/register`, `/datenschutz` ohne Overflow;
   Sprungmarken landen nicht unter dem Header.
2. Alle D1-Bereiche wie oben, zusätzlich Tastaturbedienung (Tab-Reihenfolge,
   Fokusringe, `Escape` schließt Dialoge).
3. DE/EN: alle sichtbaren Texte übersetzt, keine Rohschlüssel.
4. Keine Console-Fehler, keine unerwarteten API-Aufrufe (Netzwerk-Tab).

**C. iPhone/WebKit (nach Behebung JM-42)**

1. Wie A, aber in Safari/WebKit-Binaries: insbesondere Safe-Area-Abstände
   (Nach-oben-Button, Mini-Menü) und Sticky-Verhalten von Header und
   Demo-Hinweis.
2. Download-Verhalten von iOS (PDF-Export) prüfen.

**Nicht Teil der Abnahme:** serverseitige RIS-/Consent-/Lösch-/Export-Wirkung
(JM-08–11/20/23/35), Production-Deployment, Main-Merge.

## 8. Behandlung der ursprünglichen PRs #89–#93

- **Offen lassen:** #89, #90, #91, #92, #93 bleiben ungeöffnet-geöffnet im
  jeweiligen Draft-Status, **nicht geschlossen, nicht separat nach Main
  gemergt**.
- Nach Freigabe des konsolidierten PRs (dieser Branch) erfolgt die Entscheidung
  über die Einzel-PRs in der Release-Freigabe: entweder als bereits
  enthaltene Quellen geschlossen (mit Verweis auf die Integrations-Commits)
  oder nach Merge des konsolidierten PRs automatisch als „merged/close"
  aufgelöst. Dokumentiert hier, **nicht automatisiert**.
- Merge-Reihenfolge-Abhängigkeit #90 → #91 bleibt für den Fall bestehen, dass
  einzelne PRs doch separat behandelt werden.
