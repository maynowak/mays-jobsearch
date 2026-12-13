# JM-MOCEF-FA02 — Application Workflow an den aktuellen Vertrag angepasst

**Status:** IMPLEMENTIERT — Build grün, 51 Workflow-Tests, Gesamtsuite 2273/2275
**Branch:** `feature/jm-mocef-fa02-application-workflow` · **Basis:** `feature/jm-mocef-integration-01` (`7f824702`) · **Version:** 2.12.5 unverändert
**Quelle:** `feature/jm-application-workflow-intelligence-01` (3 Commits, 114 hinter main)

## 1. Vertragsanpassung (DOING 01)

| Abweichung | Auflösung |
|---|---|
| `previewMocefImport` hatte ein viertes Options-Argument | 4 Aufrufe auf die 3-Argument-Signatur umgestellt |
| **Remote-Write-Schutz** | **nicht entfernt, sondern nachgewiesen:** `preview.ts:163` blockiert `storageMode === "remote"` strukturell für jede Operation — die Sperre ist jetzt Teil des Vertrags statt eines Aufrufer-Flags |
| `NewApplicationForm` erwartet `onGenerate(job)` / `onSaveDraft(job, reference)` | Panel liefert `onSaveDraft={(_job, reference) => saveCreate(reference)}` |
| Vorbelegung fehlte im aktuellen Formular | neue **optionale** Prop `prefill` (`title`, `companyName`, `location`, `url`, `descriptionPlain`) — rückwärtskompatibel, keine Änderung für bestehende Aufrufer |
| Job-Identität | **fachlicher Fehler behoben:** `saveCreate` merged jetzt `{ ...source.input.job, ...reference, jobId: source.input.job.jobId }` — das Formular darf Titel/Firma/Ort überschreiben, aber **nicht** die MOCEF-JobId |

## 2. Workflow-Engine (DOING 02)

Unverändert übernommen und getestet: `start`, `confirmAll`, `confirmCurrent`, `processCurrent`, `runSequential`, `skipCurrent`, `completeCurrentWith`, `pause`, `resume`, `cancel`, `reconcileCurrent`, `markCurrentCompletedByOwner`, `snapshot`, `assertPreviewFingerprint` sowie `REVIEW_STEP_BY_STEP` / `CONFIRMED_SEQUENTIAL`, `expectedVersion`, Konflikt- und Wiederaufnahmepfad.

## 3. Produktintegration (DOING 03)

- `MocefWorkflowPanel` im `MocefExchangeWorkspace` unter der Vorschau eingehängt (`mocef.workflow.open`, DE/EN, `aria-expanded`).
- Verwendet ausschließlich die vorhandenen Formulare (`NewApplicationForm`, `ApplicationEditForm`) und den bestehenden `ApplicationRepository` — keine neue RIS-API.
- Panel-Labels bereits DE/EN im Modul.

## 4. Verifikation (DOING 04)

| Prüfung | Ergebnis |
|---|---|
| `npm run build` | **OK** |
| Workflow + Panel + MOCEF + Workspace | **51/51** (6 Dateien) |
| Engine-/Acceptance-Suite | 27/27 |
| Gesamtsuite | **2273/2275** |
| Verbleibende Fehler | `ManualSearchProfiles.authRace` (2) — **bereits auf reinem `main` reproduziert**, vorbestehend |
| Synthetischer Roundtrip | in `acceptance.test.tsx` abgedeckt |
| Unautorisierte Schreiboperationen | strukturell blockiert (`storageMode === "remote"` → `blocked`) |

## 5. Offen

1. **Visuelle Abnahme** (Desktop/Tablet/Mobile) des Panels im echten Workspace steht aus.
2. **Independent Review** noch nicht durchgeführt.
3. Der Workflow ist eingehängt, aber noch nicht in `App.tsx` als eigener Einstieg beworben — der Einstieg liegt im MOCEF-Workspace unter der Vorschau.
