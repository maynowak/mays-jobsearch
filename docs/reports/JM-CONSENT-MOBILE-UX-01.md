# JM-CONSENT-MOBILE-UX-01 — Transparenter Einwilligungsdialog für Mobil und Desktop

**Status: `JM-CONSENT-MOBILE-UX-01 — READY FOR VISUAL REVIEW`**

- Datum: 2026-11-30
- Branch: `feature/jm-consent-mobile-ux-01` (**gestapelt auf PR #90**)
- Basis: `feature/jm-profile-loading-ux-01` (Head `5fed573` = PR #90)
- Commits: `626d53f` (Statusmodell), `fe4aefc` (Statuszeile + Datenschutz-Dialog + Copy), `2355346` (Hauptdialog Schritt 1–4), `7311bf9` (CV-/Suchprofil-Flächen), `82c81c1` (Styles/Touch), `4b0f983` (E2E + Screenshots), `cbfc91d` (Dialog-Portal + Sperren erst nach Statusladung), + Doku-Nachtrag
- PR: [#91](https://github.com/maynowak/mays-jobsearch/pull/91) **Draft**, Base `feature/jm-profile-loading-ux-01`
- Kein Main-Merge, kein Production-Deployment; PR #1 und PR #89 unverändert.

## 1. Abhängigkeit zu PR #90 (ausdrücklich)

Dieser Branch liegt **direkt auf PR #90** (`JM-PROFILE-LOADING-UX-01`):

- `src/lib/profileStatus.ts` (PR #90) liefert `ProfileStatusState`;
  `src/lib/consentStatus.ts` bildet die fünf Einwilligungszustände darauf ab
  (`consentPurposeToProfileState`) — Statusübersicht und Einwilligungsflächen
  sprechen dieselbe Sprache.
- Beide PRs erweitern dasselbe i18n-Dict (`profileStatus.*` in #90,
  `consentStatus.*`/`consentResult.*`/`consent.*` hier).
- **Merge-Reihenfolge: erst #90, dann #91.** Nach dem Merge von #90 wächst #91
  automatisch auf die `main`-Differenz.

## 2. Fehlerursachen (Bestandsaufnahme, vor der Korrektur reproduziert)

1. **Kein verständlicher Datenschutzstatus beim Öffnen.** Es gab nur
   „Status: nicht erteilt" ohne Erklärung, keine Ladeanzeige mit konkretem
   Satz und keine Unterscheidung zwischen „Prüfung läuft", „Zustimmung fehlt",
   „unbekannt" und „nicht freigegeben".
2. **Datenschutzerklärung nur als Seitenlink.** Der Klick verließ die Seite
   (`/datenschutz`) → Zustand und Scrollposition gingen verloren; auf kleinen
   Displays musste durch eine **immer ausgeklappte** Einwilligungserklärung
   gescrollt werden, bevor die 16–18 px kleine Checkbox erreichbar war
   (Reproduktion: E2E-Lauf 1 zeigte den Schließen-Button außerhalb des
   Viewports → Dialog-Elternteil erbte einen `backdrop-filter`-Containing-Block;
   Behandlung: Portal auf `document.body`).
3. **Suchprofil-Fläche ohne Feedback:** kein sichtbares „Wird gespeichert …",
   keine Erfolgsmeldung, ein **403 blendete die Fläche still aus**
   (`denied` → `available=false`), Fehler kamen als Rohtext
   (`RIS rejected …`) in die Benutzeransicht.
4. **Ergebnis nicht absicherbar:** Erfolg wurde nach jedem auflösenden
   Response behauptet (auch ohne `GRANTED`), Mehrfachklicks nur über
   State-Guard, kein Client-Timeout, bei Netzwerk-/Timeout-Fehlern keine
   Statusprüfung vor einem erneuten Absenden.
5. **Technische Begriffe** (ApplicationV1, Aussteller + Subjekt, Notice,
   CV-Hash) in sichtbaren Benutzertexten.

Alle Punkte sind durch Unit-Tests (Modell + Komponenten) und den neuen E2E mit
synthetischen API-Mocks reproduzierbar; es wurden **keine echten
Einwilligungen** erteilt.

## 3. Zustandsmodell (Schritt 1)

Neu `src/lib/consentStatus.ts` — rein, mit Tests, abbildend auf PR #90:

| Zustand | Benutzerinformation (DE) |
|---|---|
| `checking` | Deine Datenschutzeinstellungen werden überprüft. |
| `required` | Für diese Funktion benötigen wir deine Zustimmung. |
| `granted` | Deine Zustimmung wurde gespeichert. |
| `unknown` | Dein Datenschutzstatus konnte derzeit nicht ermittelt werden. |
| `not-released` | Diese Funktion steht deinem Konto derzeit nicht zur Verfügung. |

Regeln (unit-getestet): **`unknown` ≠ `required` ≠ `not-released`**; ein zuletzt
bestätigter Status bleibt trotz nachfolgendem Abfragefehler erhalten; Ladezustand
hat Vorrang; `WITHDRAWN` = fehlende Zustimmung (nicht „unbekannt").

## 4. Änderungen

| Datei | Änderung |
|---|---|
| `src/lib/consentStatus.ts` + Test (neu) | 5-Zustands-Modell, PR #90-Abbildung, i18n-Schlüsselhelfer (9 Tests). |
| `src/components/ConsentStatusLine.tsx` + Test (neu) | Statuszeile mit Symbol, Textlabel, Erklärung; `data-status`, `role`/`aria-live`, Spinner mit `prefers-reduced-motion` (7 Tests). |
| `src/components/PrivacyPolicyDialog.tsx` + Test (neu), `PrivacyDocument.tsx` | Datenschutzerklärung als Dialog: Portal auf `document.body`, Scroll-Lock stellt die Position wieder her, Fokus zurück zum Auslöser, Escape + Fokusfalle, Lade-/Fehlerzustand (6 Tests). |
| `src/components/StorageConsentLive.tsx` + Test | Schritte 1–4: Statuszeile, „Deine Zustimmung wird überprüft und gespeichert …" mit Spinner, synchroner Mehrfachklick-Schutz, Erfolg **nur** nach `GRANTED`, bei unklarem Schreibergebnis **zuerst Statusabfrage** (`recheckStatus`) inkl. „Status wird aktualisiert"-Meldung, Reset beim Kontowechsel, Erklärung eingeklappt, technische Details in „Technische Details", vollständige DE/EN-Übersetzung (23 Tests). |
| `src/lib/consentResult.ts` + Test (neu) | Fehler → i18n-Schlüssel nach dem vorhandenen Vertrag (401/403/409/503/500/Netzwerk) + `isAmbiguousConsentError` (9+4 Tests). |
| `src/lib/risConsentApi.ts` | Client-Timeout 15 s (`consent_request_timeout`) statt endlos hängender Anfrage. |
| `src/components/PersistentCvList.tsx` + Tests | Statuszeile; Erklärung **vor** der Checkbox (kein „toter" Button ohne Grund) (3 neue Tests). |
| `src/components/ManualSearchProfilesSection.tsx` + Test, `src/lib/usePersistentSearchProfiles.ts`, `src/App.tsx` | Statuszeile (`role="note"`), 403 → sichtbare Zeile „nicht freigegeben" statt stiller Verschwindung, `aria-busy` + „Wird gespeichert …", stabile Fehler-Schlüssel statt Rohtext, `denied` exponiert (5 neue Tests). |
| `src/styles.css` | Statuszeile (Farben **immer** mit Text), Dialog (mobil Vollbild), 44-px-Touch-Flächen für Checkboxen/Buttons, Aufklapp-Zusammenfassungen, Spinner-Regel mit Reduced-Motion. |
| `src/i18n.tsx` | `consentStatus.*`, `consentResult.*`, `consentPolicy.*`, `consent.*` vollständig DE + EN; De-Technisierung sichtbarer Texte (ApplicationV1, Aussteller/Subjekt, Notice, CV-Hash entfernt). |

Unverändert: Consent-Texte, Versionen und Hashes; Consent-Verträge; Allowlists
und Kontoberechtigungen; Security-Gates; keine automatische Zustimmung;
ApplicationV1- und CV-Speicherzweck bleiben getrennt (eigene Flächen, eigene
Statuszeilen).

## 5. Ergebnis- und Fehlerverhalten (Schritt 4)

| Ergebnis | Meldung (DE) | Auslöser |
|---|---|---|
| Speicherung bestätigt | Deine Zustimmung wurde erfolgreich gespeichert. | Response mit `GRANTED` |
| Statusabfrage läuft | Deine Datenschutzeinstellungen werden aktualisiert. | `recheckStatus` nach unklarem Schreibfehler |
| Netzwerkfehler/Timeout | Die Verbindung konnte nicht hergestellt werden. … | `TypeError`, `consent_request_timeout`, HTTP 500/502/504 |
| Speicherung nicht bestätigt | Deine Zustimmung konnte nicht bestätigt werden. … | Response ohne `GRANTED`, 409 ohne bekannten Code |
| Textversion nicht freigegeben | Die Zustimmung ist derzeit technisch nicht möglich. … | 409 `notice_*`/`consent_text_*` |
| Kontoberechtigung fehlt | Die gewünschte Funktion steht deinem Konto derzeit nicht zur Verfügung. | 403 |
| Sitzung abgelaufen | Bitte melde dich erneut an. | 401 |

Bei Netzwerk-/Timeout-/500er-Fehlern wird **zuerst der tatsächliche Status
abgefragt**; erst danach erscheint die Fehlermeldung. Keine blinden
Wiederholungen der Schreiboperation.

## 6. Testergebnisse

| Prüfung | Ergebnis |
|---|---|
| Vollsuite | **2266 PASS / 5 SKIP** (213 Dateien, erster Lauf ohne Fehler) |
| `npx tsc -b` / `npm run build` | PASS (nur bekannte Chunk-Warnungen) |
| Neue Unit-Tests | `consentStatus` 9, `consentResult` 4, `ConsentStatusLine` 7, `PrivacyPolicyDialog` 6, `StorageConsentLive` 23 (inkl. Mehrfachklick = 1 POST, Netzwerkfehler → Statusprüfung, Timeout → Statusprüfung, kein Erfolg ohne Bestätigung, Kontowechsel räumt auf), `PersistentCvList` +3, `ManualSearchProfilesSection` +5 |
| Neuer E2E `npm run test:e2e:consent-mobile-ux-01` | **7/7 PASS** (Android-/Desktop-Viewport, echte Touch-Taps, synthetische API-Mocks) |
| Regression E2E | `profile-loading-ux-01` 5/5 PASS, `profile-storage-consent` PASS |
| CodeQL (Branch, `workflow_dispatch` auf `cbfc91d`) | Run [`46457874509`](https://github.com/maynowak/mays-jobsearch/actions/runs/46457874509) **success**, **0** offene Branch-Alerts |
| PR-Checks [#91](https://github.com/maynowak/mays-jobsearch/pull/91) | Vercel-Preview-Checks am finalen Head siehe PR-Kommentar; `mergeStateStatus` nach CI siehe PR |

## 7. Visuelle Nachweise

`docs/reports/assets/JM-CONSENT-MOBILE-UX-01/`:

| Datei | Inhalt |
|---|---|
| `01-status-loading-mobile.png` | Smartphone: „Wird geprüft" mit Spinner, während die Statusabfrage läuft |
| `02-consent-required-mobile.png` | Smartphone: „Zustimmung erforderlich" + Handlungsaufforderung, Dialog getestet |
| `03-disabled-checkbox-desktop.png` | Desktop: gesperrte Checkbox mit verständlichem Grund **darüber** |
| `04-processing-desktop.png` | Desktop: „Deine Zustimmung wird überprüft und gespeichert …" mit Spinner, Button gesperrt |
| `05-success-desktop.png` | Desktop: bestätigter Erfolg + aktualisierter Status |
| `06-technical-error-mobile.png` | Smartphone: technischer Fehler ohne falschen Erfolg |
| `07-status-unknown-mobile.png` | Smartphone: „Status unbekannt" — ausdrücklich **nicht** „Zustimmung erforderlich" |

Zusätzlich geprüft: 0 px horizontaler Overflow auf 390 px, Checkbox-Label
≥ 44 px Touch-Fläche, Dialog ohne Seitenwechsel mit erhaltener Checkbox-Zustand.

## 8. Verbleibende Blocker

1. **Visuelle Review durch die Projektinhaberin** steht aus (Ziel:
   `READY FOR VISUAL REVIEW`).
2. **Gestapelter Merge:** erst PR #90 mergen; danach wächst #91 auf `main`.
   Der reguläre CodeQL-PR-Check greift erst bei einer PR-Basis `main`
   (Workflow-Trigger `branches: [main]`) — als Beleg dient der
   `workflow_dispatch`-Lauf `46457874509` (success, 0 Alerts).
3. Serverseitige Consent-Probleme (JM-08–11) bleiben bis zum RIS-Upgrade
   inkl. DSGVO-Nachweis zurückgestellt.
4. Keine echte Gerät-Abnahme in dieser Umgebung (iOS/WebKit weiter nicht
   ausführbar: `libavif16` ohne sudo).
5. Kein Main-Merge, kein Production-Deployment in diesem Task.
