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

## 5. Offen (historischer Stand — durch §10–12 abgelöst)

1. **Visuelle Abnahme** (Desktop/Tablet/Mobile) des Panels im echten Workspace steht aus.
2. **Independent Review** noch nicht durchgeführt.
3. Der Workflow ist eingehängt, aber noch nicht in `App.tsx` als eigener Einstieg beworben — der Einstieg liegt im MOCEF-Workspace unter der Vorschau.

## 6. Korrektur nach Review (Runde 1)

Der Reviewer meldete **FAIL** mit einem belegten Remote-Bypass: das Panel bot das bestehende Formular auch bei `storageMode="remote"` an, und `saveCreate` rief `repository.create` ohne Speicher-/Statusprüfung.

| Befund | Korrektur |
|---|---|
| **F1** Remote-Bypass | `canUseExistingForm` verlangt jetzt `storageMode === "session"`; `saveCreate`/`saveEdit` brechen bei `remote` mit Fehler ab; der Workspace-Trigger wird nur im Session-Modus gerendert |
| **F3** Konfliktstatus | Formular nur noch bei `state === "PENDING"` oder `"REVIEW_REQUIRED"` |
| Regressionstest | „FA02 review F1: does not offer the existing form for remote storage" |

**Weiterhin offen (nicht in Runde 1 behoben, bewusst):** F2 (stale form state bei Skip), F4 (Fingerprint im Workflow-Pfad), F5 (Idempotenz beim Create), F6 (Beschreibung wird verworfen), F7–F10. Diese sind als Restposten dokumentiert und gehören in einen eigenen Korrekturauftrag.

## 7. Korrekturrunde 2 (F2, F4–F10)

| Befund | Korrektur |
|---|---|
| **F2** Stale-Formular bei Skip/Wechsel | Formulare mit `key={current.key}` je Vorgang; Skip, Pause und Abbruch sind bei offenem Formular deaktiviert |
| **F4** Fingerprint ungenutzt | `documentFingerprint` nutzt jetzt `preview.fingerprint`; vor **jedem** Schreibvorgang wird die Vorschau gegen das Repository **neu berechnet** und bei Abweichung abgebrochen. Die frühere Variante (`assertPreviewFingerprint(preview.fingerprint)`) war ein No-op und wurde ersetzt |
| **F5** Create-Idempotenz | vor dem Anlegen wird `findByJob(jobId)` geprüft; ein vorhandener Datensatz wird wiederverwendet statt ein zweiter erzeugt |
| **F6** Benutzereingaben | `onSaveDraft` reicht den Formular-Job an `saveCreate` durch; Titel, Firma, Ort und URL aus dem Formular haben Vorrang vor den MOCEF-Werten |
| **F7** Feld-Override | explizites Mapping statt Spread: jobId, source und jobOrigin stammen immer aus dem MOCEF-Dokument |
| **F8** Dirty-Guard | `NewApplicationForm` meldet `onDirtyChange` an das Panel |
| **F9** Ungefangener Throw | `confirmCurrent()` liegt jetzt im `try` |
| **F10** A11y | Panel hat `id="mocef-workflow-panel"`; der Trigger bleibt mit `aria-expanded` |

**Nachweis:** Build OK, 42 Tests in 5 Dateien (Workflow, Panel, Workspace, Formular), Gesamtsuite **2275/2276** (verbleibend: bekannter `CvBuilderEditorPdf`-Umgebungsflake, isoliert grün). Beide Modi sind durch Tests abgedeckt.

## 8. Zweiter Review-Durchlauf (Runde 2b)

Der zweite Reviewer (claude-haiku-5-5; der vorgesehene `gpt-6-luna` ist im Workspace gesperrt) bewertete **FAIL** und fand einen echten HIGH-Regress meines eigenen F4-Fixes:

| Befund | Korrektur |
|---|---|
| **HIGH:** nach dem ersten Schreibvorgang blockierte der neu berechnete Fingerprint jede weitere Anwendung der Kette (Dead End) | Baseline wird nach jedem eigenen Schreibvorgang fortgeschrieben (`fingerprintRef` + `adoptOwnState`) — Fremdänderungen werden weiter erkannt, eigene nicht mehr als Stale gewertet |
| **MEDIUM:** vorhandener Datensatz wurde still überschrieben (`existing ?? create` + `update`) | bei bestehendem Datensatz wird der Vorgang mit dem vorhandenen Datensatz abgeschlossen, **ohne** Fremddaten zu mutieren |
| **LOW:** `aria-controls` fehlte | ergänzt |
| **MEDIUM:** Moduswechsel/Workspace-Schließen bei offenem Formular | **offen** |
| **MEDIUM:** kein Idempotenzschlüssel, Race zwischen Lookup und Create | **offen** (Repository bietet `create` ohne Options) |
| **LOW:** `start()` ruft `confirmAll()` außerhalb des `try` | **offen** |
| **LOW:** Formular ist durch Prefill sofort „dirty" | **offen**, bewusst: Schließen fragt nach |

**Nachweis:** neuer Kettentest „a second application in the queue is not blocked by the first write" (2 Anwendungen, beide angelegt), Panel-Suite 5/5.

**Unabhängigkeit:** beide Reviews liefen mit `claude-haiku-5-5`; `gpt-6-luna` ist im Workspace deaktiviert. Eine **modellunabhängige** Bewertung liegt damit nicht vor.

## 9. Closure (JM-MOCEF-FA02-CLOSURE-01)

| Restarbeit | Umsetzung |
|---|---|
| Eingabeverlust bei Moduswechsel | Modus-Radios sind bei offenem Formular deaktiviert |
| Create-Race | Das Session-Repository lehnt einen zweiten Entwurf für dieselbe `jobId` **atomar** ab; das Panel fängt diese Ablehnung und schließt den Vorgang mit dem bereits vorhandenen Datensatz ab, statt einen Fehler zu zeigen |
| `start()`/`confirmAll()` | `confirmAll()` liegt jetzt im `try` mit sichtbarer Fehlermeldung |
| Dirty-Erkennung | misst gegen die **initiale Prefill-Baseline**; ein unberührtes vorbelegtes Formular gilt nicht mehr als geändert |
| Fingerprint-Kette | unverändert seit Runde 2b, Kettentest bleibt grün |
| Remote-/Konfliktschutz | unverändert, Tests bleiben grün |

**Verifikation:** Build OK, 43 Tests in 5 Dateien.

**Weiterhin offen:** Eingabeverlust beim Schließen des Workspace (das Panel wird mit dem Preview unmountet) und die visuelle Abnahme.

## 10. Closure-Nachtrag: Workspace-Schließen

- Das Panel meldet `onDirtyChange(formOpen && formDirty)` an den Workspace.
- Der Workspace fragt vor dem Schließen und vor jeder Preview-Invalidierung nach (`mocef.workflow.discardPrompt`, DE/EN); ohne Bestätigung bleibt der Zustand erhalten.
- Ein unberührtes vorbelegtes Formular gilt als **clean** — der Prompt erscheint nur bei tatsächlich geänderten Eingaben.
- Test: „reports dirty while a form with unsaved input is open" (6/6 Panel-Tests, zweimal stabil).

**Main-Prüfung:** `origin/main` (adbc6301) enthält keine Änderung an `sessionApplications`, `repositoryTypes`, `preview` oder `ApplicationEditForm`; der Diff auf `NewApplicationForm` zeigt ausschließlich **unsere** noch nicht gemergten Ergänzungen (`prefill`, `onDirtyChange`) — kein Vertragsdrift von Main.

## 11. Visual Acceptance (echter MOCEF-Workspace)

Harness `tests/e2e/mocef-workspace-harness.{html,tsx}` rendert `MocefExchangeWorkspace` mit einem Session-Repository und einem synthetischen MOCEF-Dokument (2 Anwendungen, 1 646 Byte).

Ablauf exakt nach Vorgabe: Workspace öffnen → `#mocef-tab-import` → `#mocef-panel-import textarea` füllen → Vorschau → `button[aria-controls="mocef-workflow-panel"]` → `#mocef-workflow-panel`.

| Sprache | 1440 | 768 | 390 |
|---|---|---|---|
| DE | 2 Einträge, Overflow 0, Panel sichtbar | ✓ | ✓ |
| EN | 2 Einträge, Overflow 0, Panel sichtbar | ✓ | ✓ |

`tests/e2e/mocef-fa02-visual-acceptance.mjs` ist ein **Gate mit Assertions** (Exit 1 bei Page-Error, Overflow, fehlenden Vorschau-Einträgen oder leerem Panel). Ergebnis: **VISUAL ACCEPTANCE: PASS**.

Evidenz: `docs/evidence/JM-MOCEF-FA02/{de,en}-{1440,768,390}.png`

## 12. Funktionaler Browser-Durchlauf beider Modi

`tests/e2e/mocef-fa02-visual-acceptance.mjs` führt jetzt zusätzlich einen echten Workflow-Durchlauf im Workspace aus — Session-Modus, synthetisches Dokument mit zwei Anwendungen:

| Sprache | Modus | Ergebnis |
|---|---|---|
| DE | `REVIEW_STEP_BY_STEP` | **2/2** abgeschlossen |
| DE | `CONFIRMED_SEQUENTIAL` | **2/2** abgeschlossen |
| EN | `REVIEW_STEP_BY_STEP` | **2/2** abgeschlossen |
| EN | `CONFIRMED_SEQUENTIAL` | **2/2** abgeschlossen |

Im schrittweisen Modus wird je Anwendung das bestehende Formular geöffnet, eine Beschreibung eingegeben und der Entwurf gespeichert; im bestätigten Modus läuft die Sequenz nach Bestätigung durch. Evidenz: `docs/evidence/JM-MOCEF-FA02/functional-{de,en}-{stepwise,sequential}.png`.
