# JM-CV-MOBILE-UPLOAD-01 — MOBILE CV-PDF-UPLOAD REPARIERT

**Status: `JM-CV-MOBILE-UPLOAD-01 — VERIFIED & MERGED`**

- Datum: 2026-11-29
- Branch: `feature/jm-cv-mobile-upload-01`
- Basis: `origin/main` `c9f3cf97abd7f8740191d27b558fb527deaa1cb3`
- Implementierungs-HEAD: `7ba58b5526b16a7e8f71f3651d0a99138dbfe4d4` (Doku-Nachtrag `008962359009e83cbefc4940c13da02de27236c5`)
- Kontrollierter Merge: PR [#85](https://github.com/maynowak/mays-jobsearch/pull/85), Merge-Commit `73c5f3b1dd5bdb18e87488ff53f51dc25e472ae1`, gemergt `2026-11-29T15:53:12Z` von `maynowak`; `--merge --match-head-commit 8c1a022086ea058016c6fc9bfb68b55bef64fe6a`.
- Kein Force-Push, kein Deployment, keine Consent-/RIS-/AWS-/Produktivinfrastruktur-Änderung.

## Auftrag

Der CV-PDF-Upload funktionierte auf Desktop-Rechnern, scheiterte auf Smartphones aber teilweise bereits bei der Dateiauswahl bzw. beim anschließenden Speichern. Zu untersuchen waren Dateiname, MIME-Typ und Dateigröße, der komplette Ablauf von der Auswahl über Verarbeitung und Consent bis zur Speicherung, bereits behobene RIS-Fehler (`GET /api/ris/cvs?limit=100` vs. `limit=50`) sowie aussagekräftige mobile Fehlermeldungen. DOCX bleibt ausdrücklich außerhalb des Scope.

## Reproduktion

Zuerst wurden mobile Browser-Eigenheiten als rot laufende Tests festgehalten:

| Suite | Vor dem Fix | Befund |
| --- | --- | --- |
| `src/lib/cvFileValidation.test.ts` | **3 FAIL / 9 PASS** | `application/octet-stream` + `.pdf`, expliziter PDF-MIME ohne Endung und 0-Byte-/10-MB-Grenze mit generischem MIME wurden als `not-pdf` abgelehnt. |
| `src/lib/cvStorageApi.test.ts` | **1 FAIL / 3 PASS** | Der signierte PUT übernahm `file.type` und sendete `application/octet-stream` statt `application/pdf`. |

Danach wurden ausschließlich die betroffenen Stellen korrigiert; bestehende Sicherheitsprüfungen (ablehnende MIME-Typen, 0-Byte, 10 MB, PDF-only) blieben erhalten.

## Root Cause

1. **Validierung:** `isPdfFile()` verlangte bisher zwingend `file.type === "application/pdf" || file.type === ""` **und** `.pdf`-Endung. Android Chrome liefert bei Attachment-/Cloud-Providern für PDFs jedoch `application/octet-stream`; iOS Safari meldet Often einen leeren Typ, und einzelne Provider entfernen die Endung aus dem Anzeigenamen. Eine gültige PDF wurde dadurch mit „Bitte wähle eine PDF-Datei aus.“ abgelehnt.
2. **Speicherung:** `uploadCvBytes()` setzte den `Content-Type` des presignierten PUT auf `file.type || "application/pdf"`. Bei akzeptierten mobilen PDFs mit generischem MIME passte der Header nicht zum PDF-Upload-Ticket; der Storage-Schritt konnte fehlschlagen.
3. **Fehlermeldung:** Die bisherige Kurzmeldung gab mobil keinen Hinweis, dass die Datei direkt aus der Dateien-App gewählt werden muss und 10 MB gilt.

## Änderungen

| Commit | Inhalt |
| --- | --- |
| `8802914` | `src/lib/cvFileValidation.ts`: explizite PDF-MIME-Typen (`application/pdf`, `application/x-pdf`) genügen auch ohne Endung; generische/unbekannte Binärtypen (`""`, `application/octet-stream`, `binary/octet-stream`) weiterhin nur mit `.pdf`-Endung; alle anderen MIME-Typen bleiben hart abgelehnt. Größen-/Leerprüfung unverändert. 5 mobile Regressionstests. |
| `8c2a7c6` | `src/lib/cvStorageApi.ts`: `uploadCvBytes()` sendet immer `Content-Type: application/pdf`, unabhängig vom Filepicker-MIME. Regressionstest mit `application/octet-stream`. |
| `f1cf2f4` | `src/i18n.tsx`: DE/EN-`cv.notPdf` nennt jetzt Dateien-App und 10-MB-Limit; `src/components/CvUpload.test.tsx` testet akzeptiertes Android-PDF und mobile Fehlermeldung bei `image/png` mit `.pdf`-Namen. |
| `7ba58b5` | `tests/e2e/jm-cv-mobile-upload-01.mjs` + `package.json`: neuer fokussierter Mobile-E2E (`npm run test:e2e:cv-mobile-upload`), 390px-Viewport, vier Szenarien. |

Nicht geändert: `CvConsentGate`, `handleCvConsentAccept`, RIS-/AWS-/Terraform-/Cognito-Code, `cvStorageApi`-Verträge (`contentType?: "application/pdf"`), PDF-only-Strategie, bestehende Upload-URLs, DOCX-Fehlerverhalten.

## Nachvollzogener Workflow

1. `CvUpload.handleChange` → `handleFile` → `validateCvFile` → `onWorkflowStart`.
2. `App.handleCvUploadStart` validiert erneut (defense-in-depth), legt `CvDocument` an, setzt `step: "consent-required"` und öffnet das Overlay.
3. `CvConsentGate` verlangt aktive Einwilligung, bevor `handleCvConsentAccept` den Workflow freigibt.
4. Danach Optionen/Anonymisierung/Modellwahl; die PDF-Textextraktion läuft über `extractPdfText(doc.file)` (`src/lib/pdf.ts:60`, Aufruf `src/App.tsx:1936`) und liest `File.arrayBuffer()`.
5. Persistenter Pfad: `usePersistentCvStorage.upload` → `createCvDocument` (`contentType: "application/pdf"`) → `requestCvUpload` → `uploadCvBytes` → `completeCvUpload` → `refresh`.
6. RIS-Liste: `listCvDocuments` nutzt `new URLSearchParams({ limit: "50" })` (`src/lib/cvStorageApi.ts:125`); `src/lib/usePersistentCvStorage.test.tsx:117` erwartet `limit=50`; `api/_lib/ris/cvsHandler.mjs:130` begrenzt ebenfalls auf Default 50/max 100. Kein `limit=100`-GET eingeführt oder benötigt.

## Verifikation

| Prüfung | Ergebnis |
| --- | --- |
| Fokussierte Validierung (nach Fix) | **12/12 PASS** (`src/lib/cvFileValidation.test.ts`) |
| Fokussierte Upload-/Picker-Suiten | **124 PASS** (6 Dateien), **28 PASS** (Storage/Persistenz), **102 PASS** (CvUpload/Builder/Persistent/Letter) |
| Mobile E2E (390px, Chromium) | **PASS — 4/4**: `android-octet-stream`, `ios-empty-mime`, `provider-without-extension` erreichen das Consent-Overlay; `invalid-image-hint` zeigt „Bitte wähle eine PDF-Datei aus. Auf Smartphones bitte die PDF direkt aus der Dateien-App auswählen (max. 10 MB).“; 0 horizontaler Overflow. |
| `npx tsc -b` / `npm run build` | **PASS** (369 Module, nur bekannte Chunk-Größen-/Dynamic-Import-Warnungen) |
| `node --check tests/e2e/jm-cv-mobile-upload-01.mjs` | **PASS** |
| `git diff --check`, Secret-Pattern-Scan im Diff | **PASS** (keine Treffer) |
| Vollsuite Lauf 1 | 1 transienter Fehler in `src/components/CvBuilderEditorPdf.test.tsx` (unbeteiligter PDF-Editor-Export); isoliert **4/4 PASS**, Basis-HEAD `c9f3cf9` **2189 PASS / 5 SKIP**, anschließend Lauf 2 auf dem Feature-Branch **2197 PASS / 5 SKIP** (204 Dateien, 3 optionale Live-Suiten übersprungen). |
| CodeQL `workflow_dispatch` auf Branch-HEAD `9b73545` | **success** — Run [`46279897625`](https://github.com/maynowak/mays-jobsearch/actions/runs/46279897625), Job `CodeQL Analysis (javascript-typescript, none)` inkl. `Build TypeScript (frontend)`, `Run tests` und `Perform CodeQL Analysis` grün. **0 Code-Scanning-Alerts** für `feature/jm-cv-mobile-upload-01` (alle States). Die 21 offenen Main-Alerts gehören zur retired Kategorie `/language:javascript` und stammen nicht aus diesem Branch; es gab keine neuen Findings zu beheben. |

## Grenzen / Offene Punkte

- Es wurde **nicht** auf physischen Android/iOS-Geräten getestet. Die Browser-Eigenheiten wurden über `setInputFiles` mit den realistischen MIME-/Namens-Kombinationen und 390px-Viewport simuliert.
- DOCX-Upload bleibt unverändert und nicht implementiert.
- Kein PR-Merge und kein Deployment; der Branch ist lediglich gepusht und bereit für Review/Freigabe.
