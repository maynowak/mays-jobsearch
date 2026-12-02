# JM-RELEASE-MANAGEMENT-01F — Execution Log (Changelog Reconciliation & Final Review)

**Status: `READY FOR RELEASE MANAGEMENT REVIEW`** — alle Modul-Gates grün, Changelog-Abdeckung
vollständig, keine offenen Produkt-Blocker im Scope. Kein Version-Bump, kein Tag, kein Main-Merge,
kein Deployment, kein Produktcode, keine neuen Dependencies.

- **Datum:** 2026-12-01
- **Repository:** `maynowak/mays-jobsearch`
- **Branch:** `feature/jm-release-management-01`
- **EXPECTED_HEAD bestätigt:** `5f31e486eaee06bb3d5c373527b7f2c340dab2ba` (= `origin`, Working Tree clean)
- **Vorgänger:** JM-REL-01E-QA (`80969b3` … `5f31e48`) als abgeschlossen übernommen — keine erneute
  Validator-Entwicklung, keine Änderung der 01E-Regeln.

---

## 1. Ausgangslage

JM-REL-01E-QA hinterließ genau drei belegte, eigentümer-aktionierbare Abdeckungslücken
(`check-version-consistency.mjs` Exit 1, `check-release-readiness.mjs` Exit 1):

| PR | Änderung | Beleg |
| --- | --- | --- |
| #68 | Security/CodeQL + sichere Stellenanzeigen-Darstellung | Merge `b4157e5`, `docs/reports/JM-SECURITY-CODEQL-RELEASE-01-REPORT.md` |
| #70 | Übersetzungs-JSON-Wrapper | Merge `ee2ce6f`, `docs/reports/JM-JOB-DETAILS-TRANSLATION-HOTFIX-01-PRODUCTION.md` |
| #85 | mobiler CV-PDF-Upload | Merge `73c5f3b`, `docs/reports/JM-CV-MOBILE-UPLOAD-01.md` |

Diese Lücken werden jetzt mit echten, aus Merge-Evidenz abgeleiteten Changelog-Einträgen geschlossen —
**keine** Ausnahme-Einträge für tatsächliche Produktänderungen.

## 2. Changelog-Reconciliation

Struktur unverändert: datierte Release-Einträge (`YYYY-MM-DD — Titel`, newest-first), keine
Versionsnummern, keine Umsortierung bestehender Einträge, keine Änderung an `2.2.0`.

| Eingefügter Eintrag | Merge | Merge-Zeit (UTC) | Belegte Inhalte |
| --- | --- | --- | --- |
| `2026-11-29 — Mobiler CV-PDF-Upload repariert (PR #85)` | `73c5f3b` | 2026-11-29T15:53:12Z | Android-`application/octet-stream`/iOS-Leer-MIME, `.pdf`-Fallback, immer `Content-Type: application/pdf`, DE/EN-Meldung mit Dateien-App + 10 MB, Validierung 12/12, Upload-/Picker-Suiten 124/28/102, Mobile-E2E 4/4, Vollsuite 2.197 PASS |
| `2026-11-25 — Übersetzungs-JSON-Wrapper behoben (PR #70)` | `ee2ce6f` | 2026-11-25T20:44:25Z | tolerantes Entpacken + Escape-Dekodierung, fail-closed statt Teil-Übersetzung, Client-Guard, >30.000 Zeichen ohne stille Kürzung, Härtung des Hotfixes `776112b`, fokussiert 102 PASS, Vollsuite 2.190 PASS, Footer `… · ee2ce6f` |
| `2026-11-25 — Security: sichere Stellenanzeigen-Darstellung (PR #68)` | `b4157e5` | 2026-11-25T18:55:21Z | Entfernen von Script/Style/noscript/SVG/MathML, Event-Handler und `javascript:`-Links, Entity-Dekodierung, intakte URLs, CodeQL 86 → 0 ohne Dismissals, 16 Fixtures Vorher/Nachher, Job-Display-E2E, Vollsuite 2.158 PASS, Footer `… · b4157e5` |

Reihenfolge: `2026-11-29` → `2026-11-25` (#70, 20:44) → `2026-11-25` (#68, 18:55) → bestehender
`2026-11-25`-Eintrag (#66). Gleiche Tagesdaten sind zulässig; innerhalb des Tages ist die
Merge-Chronologie absteigend.

**Ergebnis der Coverage-Prüfung (unverändert evidenzbasiert):**

```
changelog ordering: 7 release entries, newest-first
changelog coverage: 10 auditlog PRs, 6 covered, 4 excepted, 0 unresolved
```

Die Ausnahme-Registry bleibt unverändert (`#4`, `#56` historisch; `#67`, `#87` docs-only) und enthält
**keine** Produktänderung. `#68`, `#70`, `#85` sind jetzt echte Changelog-Einträge.

## 3. Gate-Läufe (nach der Reconciliation)

| Gate | Kommando | Ergebnis |
| --- | --- | --- |
| Version/Konsistenz | `node scripts/release-management/check-version-consistency.mjs` | **PASS**, Exit 0, 0 Findings |
| Release Readiness | `node scripts/release-management/check-release-readiness.mjs` | **PASS**, Exit 0, 0 blockierende Findings |
| Report-Index | `validate-report-index.mjs` | **PASS** (Drift 0, Regressionen 0, historical 7, unclassified 0) |
| Reference-Integrität | `check-reference-integrity.mjs` | **PASS**, 0 neue Regressionen |
| Fokussierte Suiten | `npx vitest run tests/release-management src/components/Footer.test.tsx src/lib/appInfo.test.ts src/ManualSearchProfiles.integration.test.tsx` | **111/111 PASS** (7 Dateien) |
| TypeScript | `npx tsc -b` | **PASS** |
| Build | `npx vite build` | **PASS** (nur bekannte Chunk-Größen-Warnung) |
| Vollsuite | `npx vitest run` | **2289 PASS / 0 FAIL / 5 SKIP** (2294 Tests, 208 Dateien + 3 übersprungen) |

Build-Metadaten (01E-Umfang, unverändert): Version `2.2.0`, beide `package-lock`-Felder konsistent,
Footer-Reihenfolge `version · env · branch · commitSha`, SHA7, sichtbarer `"dev"`-Fallback —
`tests/release-management/build-metadata.test.mjs` 16/16 PASS.

## 4. Klassifikation der „acht vorbestehenden Testfehler"

**Ergebnis: Es sind keine Produkt- oder Baseline-Abweichungen, sondern Artefakte der
Verifikationsumgebung. Kein Release-Blocker, keine Reparatur unbeteiligter Produktfunktionen.**

**Befund.** In der Vorgängerprüfung schlugen 8 Assertions und 6 Suiten-Ladepfade fehl. Alle 14
Symptome hatten exakt denselben Root Cause im Fehlertext:

```
Error: Denied ID /home/dci-student/projects/Mays-Jobsearch/node_modules/pdfjs-dist/build/pdf.worker.min.mjs?url
```

**Ursache.** Die Verifikationsumgebung band `node_modules` als **Symlink** auf einen fremden Klon
außerhalb des Projekt-Roots ein. Vite verweigert das `?url`-Asset von `pdfjs-dist` außerhalb des
erlaubten Projekt-Roots (`server.fs`-Allowlist) — der Fehler nennt den externen Absolutpfad. Das ist
eine Eigenschaft des Prüfaufbaus, nicht des Repositories: In einem normalen Checkout liegt
`node_modules` innerhalb des Roots.

**Gegenprobe (belegt).**

| Aufbau | Ergebnis |
| --- | --- |
| Symlink-`node_modules` (Vorgängerprüfung), `9e90e53` und aktueller Stand | 8 Assertions + 6 Suiten-Ladefehler, identisches Set |
| Echtes `node_modules` im Projekt-Root, aktuelle 8 Dateien | **52/52 PASS** (`App.landing`, `AuthRoutes`, `CvBuilderWorkspacePage`, `CvBuilderAuthIsolation`, `ManualSearchProfiles.authRace`, `ManualSearchProfiles.integration`, `ProfileRoute`, `SearchLayout`) |
| Echtes `node_modules`, Vollsuite `9e90e53` (Basis) | 2226 PASS / **3 FAIL** / 5 SKIP (2234) — genau die drei in 01E-QA behobenen Defekte (2 falsche Git-Tests, 1 Index-Drift) |
| Echtes `node_modules`, Vollsuite aktueller Stand | **2289 PASS / 0 FAIL** / 5 SKIP (2294) |

**Reproduktion:**

```bash
# im Worktree, node_modules als echte lokale Installation (kein Symlink)
rm -rf node_modules && npm ci          # oder Hardlink-Kopie innerhalb des Projekt-Roots
npx vitest run src/ManualSearchProfiles.integration.test.tsx   # 8/8 PASS
npx vitest run src/App.landing.test.tsx src/AuthRoutes.test.tsx \
  src/components/CvBuilderWorkspacePage.test.tsx src/CvBuilderAuthIsolation.test.tsx \
  src/ManualSearchProfiles.authRace.test.tsx src/ProfileRoute.test.tsx src/SearchLayout.test.tsx
```

**Stabilität der Vollsuite.** Am finalen Stand lief die Vollsuite mehrfach. Die Läufe endeten
überwiegend mit **2289 PASS / 0 FAIL / 5 SKIP**; zwei Läufe zeigten je **einen** Fehlschlag:

| Beobachtung | Identität | Einordnung |
| --- | --- | --- |
| Lauf im Fenster „Doku-Commit vor Index-Regeneration" | `report-index.test.mjs` (Drift) | erwartet, durch die Regeneration geschlossen |
| Lauf unter Volllast | `src/components/CvBuilderEditorPdf.test.tsx > CV-BUILDER-01C editor export` — `expected "vi.fn()" to be called 1 times, but got 0 times` | **bekannter, vorbestehender Flake** im unbeteiligten PDF-Editor-Export; bereits in `docs/reports/JM-CV-MOBILE-UPLOAD-01.md` (PR #85) als transient dokumentiert („isoliert 4/4 PASS"). Hier isoliert dreimal **4/4 PASS** |

Beide Beobachtungen sind von den acht klassifizierten Umgebungsfehlern unabhängig; kein Bezug zu den
01F-Änderungen (ausschließlich Dokumentation).

**Konsequenz für die Dokumentation:** Die in 01E-QA als „vorbestehend" geführten Fehlschläge werden
hier als **Umgebungsabweichung** präzisiert (nicht als Produktregression). Die frühere Aussage
„8 Fehlschläge = Release-Blocker" ist damit widerlegt; es bleibt **kein** Release-Blocker aus diesem
Bereich. Die vollständige Grün-Evidenz entsteht erst mit echter lokaler Installation.

## 5. Verbleibende Einschränkungen

- Kein Live-/Preview-/Production-Nachweis in dieser Task; alle Gates sind read-only und lokal.
- Historische, bereits dokumentierte Produkt-/Release-Themen bleiben unverändert und sind **nicht**
  Teil dieser Task (u. a. Live-Provider-Check-502 aus PR #70, `cv-builder-workflow-02a`-Altlast).
- Kein Produktcode, keine Dependencies, kein Version-Bump, kein Tag, kein Main-Merge, kein Deployment.
- Changelog-Inhalte wurden ausschließlich aus Merge-Metadaten, den zugehörigen Reports und dem
  Auditlog abgeleitet; keine neuen Fakten, keine Versionszuordnung.

## 6. Commits

| Commit | Inhalt |
| --- | --- |
| siehe `git log --oneline 5f31e48..HEAD` | 1) `docs(release-mgmt)`: Changelog-Einträge #68/#70/#85<br>2) `docs(release-mgmt)`: 01F-Bericht, 01E-QA-Nachtrag, Auditlog, Accounting<br>3) `chore(release-mgmt)`: Report-Index-Regeneration |
