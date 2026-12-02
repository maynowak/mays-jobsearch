# JM-CV-MOBILE-UPLOAD-02 — Android-Chrome CV-Upload: Reparatur nach fehlgeschlagener Geräte-Abnahme

**Status: `JM-CV-MOBILE-UPLOAD-02 — READY FOR MOBILE DEVICE QA`**

- Datum: 2026-11-30
- Branch: `feature/jm-cv-mobile-upload-02`
- Basis: `origin/main` `9c5b3b8ae47220d1b3aa340492b8c850044361c5`
- Implementierungs-Commits: `6a0d296` (rot reproduziert), `7d55648` (Fix), `2e9fe58` (E2E-Parameterisierung), `1161f1c` (Guest-E2E-Route-Fix)
- PR: [#89](https://github.com/maynowak/mays-jobsearch/pull/89) **Draft**, `mergeStateStatus: CLEAN`
- Kein Main-Merge, kein Deployment, keine RIS-/AWS-/Terraform-/Cognito-/Consent-Vertragsänderung.

## 1. Bestandsaufnahme

- Der bestehende Arbeitsbaum `/home/dci-student/projects/mays-jobsearch` (Branch `feature/jm-tour-01a-global-demo-banner` mit uncommitted/ untracked Änderungen) wurde **nicht** angefasst. Alle Arbeit läuft im neuen isolierten Worktree `/tmp/opencode/mays-jobsearch-cv-mobile-02`.
- Vorherige Reparatur `JM-CV-MOBILE-UPLOAD-01` (PR #85, `73c5f3b`) liegt auf `main`: MIME-Matrix inkl. Android-`application/octet-stream`/iOS leer, erzwungener `Content-Type: application/pdf` im PUT, mobile Fehlermeldung, Mobile-E2E 4/4. Diese Fixes bleiben unverändert und laufen weiter grün.
- Ablauf geprüft: `CvUpload.handleChange` → `validateCvFile` → `App.handleCvUploadStart` → `CvConsentGate` → `createProfileFromPdf` → `extractPdfText` (`src/lib/pdf.ts`, temporärer Session-Import) und Werkstatt-Import `CvBuilderImportDialog.parseFile`. Der **dauerhafte RIS-Upload** (`usePersistentCvStorage` → `createCvDocument` → `requestCvUpload` → `uploadCvBytes` → `completeCvUpload`) ist davon getrennt und wurde nicht verändert.

## 2. Fehlerdiagnose (rot reproduziert)

Die bisherigen Tests simulieren die Auswahl per `setInputFiles` und überspringen damit den echten Gerätepfad. Neue Diagnose `tests/e2e/jm-cv-mobile-upload-02-diag.mjs` arbeitet mit **echtem Tap + echtem Filechooser** in Android-Chrome-Emulation (393 px, `isMobile`, `hasTouch`, Android-User-Agent) und patcht `File.prototype.arrayBuffer`, um den gerätespezifischen Lesefehler auszulösen.

| # | Befund | Rot-Evidenz (vor dem Fix) |
| --- | --- | --- |
| F1 | **Android-Content-Provider-Lesefehler enden generisch.** Auf echten Geräten kann `file.arrayBuffer()` für Cloud-/Provider-Dateien mit `NotReadableError` fehlschlagen oder hängen bleiben (Chromium-Issue 40123366: „This only happens on some Android devices — not all."). Im Workflow erschien nur „Dein Lebenslauf konnte gerade nicht ausgewertet werden." ohne Handlungsaufforderung; im Werkstatt-Import nur „Der Lebenslauf konnte nicht importiert werden." | E2E F/G rot: `expected a specific read-failure hint, got: …` |
| F2 | **Doppelte Verarbeitung derselben Datei.** `CvBuilderImportDialog.parseFile` fing jeden ersten Extraktionsfehler still ab und las die Datei über `extractPdfText` ein zweites Mal — dieselbe fehlschlagende Operation, Ursache verdeckt, bei hängenden Lesevorgängen doppelte Wartezeit. | Unit-Test „liest die Datei nur einmal" + Codepfad (`try { import… } catch { }`) |
| F3 | **Doppeltes Dokument bei erneuter Auswahl.** Dieselbe Datei nach abgebrochenem Consent erneut zu wählen legte einen zweiten Eintrag in der Dokumentenliste an (nach 10 Zyklen hätte die `.slice(0, 10)`-Grenze echte Dokumente verdrängt). | E2E H rot: `2 documents after reselecting the same file (expected 1)` |
| F4 | **PDF-Task-Leak.** `try { … } finally { task.destroy() }` begann erst nach `await task.promise`; ein abgelehntes Dokument hinterließ den Task/Worker stehen. | Unit-Test `pdf.test.ts` (destroy auch bei abgelehntem `task.promise`) |
| F5 | **Vorhandener, nicht task-verursachter Testdefekt:** `tests/e2e/guest-cv-workflow.mjs` mochte `/api/_lib/*.mjs` mit 404; seit SEC-01 (`htmlText.mjs`) mountet die App dadurch gar nicht mehr. | Auf sauberer Baseline `9c5b3b8` reproduziert (Tab-Timeout, `404 /api/_lib/htmlText.mjs`) |

Ausdrücklich **nicht** ursächlich geprüft und unverändert: MIME-Validierung (`cvFileValidation`), `Content-Type: application/pdf`, Dropzone/Label-Aktivierung per Tap (funktioniert), Consent-Gates, Dev-vs-Build (Diagnose gegen `vite preview` identisch grün), PDF-Worker-Auslieferung auf Production (`content-type: application/javascript`, aktueller `main`-SHA `9c5b3b8` deployt).

## 3. Korrekturen

| Commit/Datei | Änderung |
| --- | --- |
| `7d55648` · `src/lib/cvFileRead.ts` (neu) | `readFileBytes()`: 20-s-Timeout pro Versuch, genau **ein** Wiederholungsversuch bei transienten Fehlern (`NotReadableError`, `SecurityError`, `TimeoutError`, …), danach `CvFileReadError` mit `code: "file_read_failed"`. |
| `src/lib/pdf.ts` | Nutzt `readFileBytes`; `task.promise` liegt innerhalb von `try/finally` → `task.destroy()` auch bei Fehlschlag. |
| `src/App.tsx` | `createProfileFromPdf` zeigt bei `file_read_failed` die konkrete Meldung `cv.readError` statt `cv.processError`; `handleCvUploadStart` wiederverwendet ein noch nicht verarbeitetes Dokument mit gleichem Namen/Größe/`risCvId` (ID wird erneuert, `hash`/`letterText`/`processedAt` zurückgesetzt) statt einen zweiten Eintrag anzulegen. |
| `src/components/CvBuilderImportDialog.tsx` | Stiller Zweitversuch entfernt: genau ein `extractPdfDocument(file)`-Aufruf; Fehler-Mapping `cvBuilder.import.errorRead`. |
| `src/i18n.tsx` | Neu DE/EN: `cv.readError`, `cvBuilder.import.errorRead` (mit Dateien-App-/lokal-Speichern-Hinweis). |
| Tests | `src/lib/cvFileRead.test.ts` (6), `src/lib/pdf.test.ts` (4), Lesefehler-Single-Read-Test im Import-Dialog; Mocks in `App.test.tsx`, `CvBuilderImportDialog.test.tsx`, `CvBuilderImportNavigator.test.tsx` auf `extractPdfDocument` umgestellt; `tests/e2e/jm-cv-mobile-upload-02-diag.mjs` (Szenarien A–H, `BROWSER=chromium|firefox|webkit`), npm-Script `test:e2e:cv-mobile-upload-02`; `guest-cv-workflow.mjs` liefert `/api/_lib/` weiter (F5). |

Unverändert: `CvConsentGate`, Consent-Versionen/Hashes, Allowlists, PDF-only, 0-Byte-/10-MB-Regeln, RIS-Speicherpfad, `Content-Type: application/pdf`.

## 4. QA-Matrix

| Szenario | Ergebnis |
| --- | --- |
| Android Chrome (Emulation, echter Filechooser + Tap) | **PASS** — Szenarien A–H grün, sowohl gegen Dev-Server als auch gegen den Production-Build (`vite preview`) |
| iOS Safari / WebKit | **BLOCKED in dieser Umgebung** — `libavif16` fehlt, kein sudo (`browserType.launch`-Fehler); offen für die echte Geräte-Abnahme |
| Desktop Chrome | **PASS** — `guest-cv-workflow` `desktop-1440`: Profil-Request 1, Overflow 0, keine Console-Errors |
| Firefox | **PASS** — Android-Diagnose-Suite unter Firefox vollständig grün |
| Gültiges PDF → Import | **PASS** — Consent → Extraktion (PDF.js-Worker) → Profil-Result (E2E B); Werkstatt-Import → Preview (E2E E) |
| Ungültige Datei → klare Meldung | **PASS** — Mobile-E2E `cv-mobile-upload` 4/4 (u. a. „Bitte wähle eine PDF-Datei aus. … Dateien-App … 10 MB") |
| Abgebrochene Dateiauswahl | **PASS** — E2E D: kein Overlay, kein Fehler, danach erneute Auswahl funktioniert |
| Erneute Dateiauswahl | **PASS** — E2E C+H: Overlay erneut offen, **genau ein** Dokument in der Liste |
| Fehlende Speichereinwilligung | **PASS** — Consent-Gates unverändert; `usePersistentCvStorage`-Suite inkl. „kein Upload ohne GRANTED" grün |
| Dauerhafte Speicherung nicht verfügbar | **PASS** — Fail-closed-Tests (`ticket/PUT/complete`) unverändert grün; kein neuer Speichererfolg vorgetäuscht |
| Temporärer Import innerhalb der Datenschutzgrenzen | **PASS** — Session-Import bleibt hinter dem CV-/AI-Consent-Gate; `guest-cv` beweist 0 API-Requests vor Consent |

### Test- und CI-Ergebnisse

| Prüfung | Ergebnis |
| --- | --- |
| Vollsuite (finaler Lauf) | **2208 PASS / 5 SKIP**, 206 Dateien PASS, 3 opt-in Live-Suiten übersprungen |
| Vollsuite-Läufe 1–3 (Last) | transiente Einzelfehler, isoliert grün: `ip-quota-parallel` (Docker-Race) 6/6, `ManualSearchProfiles.authRace` 4/4, `App.test` „offers explicit choices" 1/1, `CvBuilderEditorPdf` 4/4 (bekanntes Flackern, siehe CV-01) |
| Fokussierte Suiten | 92/92 (Validation/Upload/Storage), 132/132 (App+Builder+Navigatoren), 171/171 (App/Letter/Navigator/authRace) |
| `npx tsc -b` / `npm run build` | PASS (nur bekannte Chunk-Größen-Warnungen) |
| Mobile-E2E `test:e2e:cv-mobile-upload` | **4/4 PASS** |
| Neuer Android-E2E `test:e2e:cv-mobile-upload-02` | **PASS** (Chromium Dev, Chromium Build, Firefox); vor dem Fix 4 rot |
| `test:e2e:guest-cv` | **PASS** (desktop-1440 + mobile-390) nach F5-Testfix; Baseline-Vorher: FAIL |
| PR-Checks (Implementierungs-HEAD `1161f1c`) | CodeQL-Analyse [`46398812706`](https://github.com/maynowak/mays-jobsearch/actions/runs/46398812706) **success** (Run tests + Perform CodeQL Analysis grün); CodeQL-PR-Kontext `neutral`/`skipping` (keine Alert-Deltas); Vercel-Preview `2FwuDdvAHCfJVokUSfgTcPasgpBc` **success**; alle Vercel-Checks success; `mergeStateStatus: CLEAN` |
| Code-Scanning | Branch `feature/jm-cv-mobile-upload-02`: **0 offene Alerts**; `main`: 0 offene Alerts |

## 5. Verbleibende Blocker

1. **Echte Smartphone-Abnahme steht aus** (Ziel dieses Tasks ist `READY FOR MOBILE DEVICE QA`, nicht `VERIFIED`). Zu prüfen ist die Android-Chrome-Lesefehlerbehandlung an einer echten Geräte-/Provider-Konstellation.
2. **iOS Safari/WebKit nicht automatisierbar in dieser Umgebung** (Systembibliothek `libavif16` fehlt, keine Root-Rechte). Nachholen mit `sudo npx playwright install-deps webkit` auf einem Rechner mit Rechten oder manuell am iPhone.
3. Bekanntes Test-Flackern unter Parallel-Last (Abschnitt 4), jeweils isoliert grün.
4. Käuflich-rechtlich/DSGVO-relevante Consent- und RIS-Speicherfragen geräteübergreifend laufen als separates Vorhaben nach dem RIS-Upgrade (außerhalb dieses Tasks).

## 6. Anleitung für die echte Smartphone-Abnahme

Vorbereitung: PR-Preview-Deployment aus den Vercel-Checks öffnen (oder freigegebenes Production nach Merge) — am Gerät im Chrome öffnen, Desktop-Modus deaktiviert.

1. **Lokale PDF:** `/search` → Tab „Lebenslauf hochladen" → Dropzone antippen → PDF aus der Dateien-App wählen → Consent-Overlay muss erscheinen (Dateiname sichtbar).
2. **Verarbeitung:** Checkbox „Ich stimme der Verarbeitung meiner CV-Daten …" → „Verarbeitung erlauben" → „Weiter" → „Verarbeiten" → Profilergebnis muss erscheinen; vor Consent darf **kein** API-Request gehen.
3. **Clouddatei (Kernfall F1):** PDF aus Google Drive/Provider wählen. Schlägt das Lesen fehl, muss die **konkrete** Meldung „Die Datei konnte vom Gerät nicht gelesen werden. Bitte speichere die PDF lokal (z. B. in der Dateien-App) und wähle sie erneut aus." erscheinen — kein generischer Fehler, kein hängender Spinner. Danach mit lokal gespeicherter Kopie erneut versuchen → Erfolg.
4. **Abbruch:** Consent abbrechen/schließen → Overlay zu, Dokument bleibt in der Liste, keine API-Requests.
5. **Erneute Auswahl:** dieselbe Datei erneut wählen → Overlay erneut offen, die Dokumentenliste zeigt **genau einen** Eintrag.
6. **Picker-Abbruch:** Dateiauswahl abbrechen → kein Fehler, kein Overlay, Dropzone weiter bedienbar.
7. **Werkstatt:** „Lebenslauf erstellen" → „PDF auswählen" → Vorschau mit Abschnitten; bei Lesefehler der konkrete Hinweis „Die Datei konnte nicht gelesen werden. …".
8. **Persistenter RIS-Speicher (separat):** nur testen, wenn die Speichereinwilligung erteilt ist; ohne Einwilligung darf nichts hochgeladen werden (bestehendes Gate, unverändert).
9. Jeweils auf 390-px-Breite prüfen: kein horizontaler Overflow, keine Console-Fehler, Lade-/Fehlermeldungen lesbar, Abbrechen/Wiederholung jederzeit möglich.

Bei Abweichung: Screenshot + Browser-/Android-Version + gewählter Speicherort (lokal/Drive) notieren und an die Projektinhaberin zurückgeben; Abschlussstatus bleibt bis dahin `READY FOR MOBILE DEVICE QA`.
