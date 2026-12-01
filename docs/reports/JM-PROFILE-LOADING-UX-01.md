# JM-PROFILE-LOADING-UX-01 — Transparente Lade- und Consent-Statusübersicht im Profil

**Status: `JM-PROFILE-LOADING-UX-01 — READY FOR VISUAL REVIEW`**

- Datum: 2026-11-30
- Branch: `feature/jm-profile-loading-ux-01`
- Basis: `origin/main` `9c5b3b8ae47220d1b3aa340492b8c850044361c5`
- Commits: `e79f517` (Zustandsmodell + Tests), `c331f6a` (Komponente, Hook, Styles, i18n), `6debdee` (Verdrahtung in App/Profil), `3c16695` (Desktop-/Smartphone-E2E + Screenshots), `a665e4d` (E2E-Route-Fix)
- PR: [#90](https://github.com/maynowak/mays-jobsearch/pull/90) **Draft**, `mergeStateStatus: CLEAN`
- Kein Main-Merge, kein Production-Deployment; PR #1 und PR #89 unverändert.

## 1. Fehlerursachen (Bestandsaufnahme)

1. **Keine Lade- oder Statusinformation beim Öffnen des Profils.** Der
   Auth-Ladezustand zeigte nur „Lade Benutzerdaten…"; welche Daten, Prüfungen
   oder Einwilligungen gerade anstehen, war nirgends sichtbar.
2. **Die alte „Konto-Status"-Karte war eine fest verdrahtete ✓-Zeile** ohne
   Bezug zu echten Zuständen — weder Fehler noch Lade- noch
   Consent-Zustände waren darstellbar.
3. **Ein unbekannter Consent-Status war nicht modelliert.** Es existierten nur
   `GRANTED/NOT_GRANTED/WITHDRAWN` plus `loaded/error`; eine fehlgeschlagene
   oder leere Antwort konnte vom Leser leicht als „nicht eingewilligt"
   missverstanden werden.
4. **Kein gezieltes Nachladen** betroffener Bereiche, keine direkte Navigation
   zu den Einstellungen aus der Statuszeile, keine Erklärung, warum eine
   Funktion nicht verfügbar ist.
5. **Kein Schutz der Statusanzeige gegen Kontowechsel:** der bestehende
   Reset räumt Daten auf, aber eine Statusanzeige kannte bisher keine
   Owner-Zuordnung und hätte im Übergangsfenster Daten des vorherigen Kontos
   zeigen können.
6. **Vorhandener, nicht task-verursachter E2E-Defekt:** Skripte ohne
   `/api/_lib/`-Ausnahme ließen die App seit SEC-01 gar nicht mounten;
   `profile-storage-consent` schlägt auf sauberer Baseline `9c5b3b8` exakt so
   fehl (reproduziert).

## 2. Änderungen

| Datei | Änderung |
| --- | --- |
| `src/lib/profileStatus.ts` (neu) | Reines Modell: 8 Zustände × 5 Bereiche, `deriveProfileStatusRows()`; unbekannter Consent-Status → `unavailable`, **nie** `consent-required`; `ownerKey !== activeOwnerKey` → Ladezustand statt fremder Daten; `loadingProfileStatusSignals()` für Auth-Laden/Fehler. |
| `src/components/ProfileStatusOverview.tsx` (neu) | Statuskarten (Symbol, Status-Label, kurze Erklärung), `role="region"` + `aria-live`-Zusammenfassung, „Erneut laden" (retryable) und „Einstellungen öffnen" (consent-required) je Zeile. |
| `src/hooks/useRisConsentLive.ts` (neu) | Serverseitiger Einwilligungs-Status für den Bewerbungsbereich; verwirft späte Antworten (`active`-Flag), Fehler = „unbekannt", `reload()` für Retry. |
| `src/App.tsx` | Signale aus den tatsächlichen Zuständen (CV-Speicher, Suchprofile, Fähigkeits-Prüfung, Live-Consent), `handleRetryProfileStatus()` (bereichsgezielt), Retry-Token für die Fähigkeits-Prüfung, `profileStatusOwnerRef` gegen veraltete Statusanzeigen nach Kontowechsel. |
| `src/components/DashboardV2.tsx` | Übersicht als oberstes Element der Übersichts-Tab-Fläche; alte „Konto-Status"-Einzelkarte entfernt; neue optionale Props `statusOverview`/`onRetryStatus` (ohne Signale, z. B. Demo, kein Rendering). |
| `src/components/DashboardV2AuthenticatedPreview.tsx` | Sofrige Übersicht im Auth-Ladezustand und im Auth-Fehlerzustand (Konto/Profil = Fehler, übrige Bereiche = noch nicht geladen). |
| `src/i18n.tsx` | `profileStatus.*` vollständig DE **und** EN (Titel, 5 Bereiche, 8 Status-Label inkl. „Angemeldet", 26 Erklärtexte, Retry/Einstellungen, Screenreader-Zusammenfassung). |
| `src/styles.css` | `.profile-status-overview*`: Karten-Grid (`auto-fill, minmax(230px, 1fr)`), Statusfarben immer mit Text-Label, Spinner mit `@keyframes` + `prefers-reduced-motion: reduce`, Mobil einspalten, `min-width: 0`/`overflow-wrap` ohne horizontales Scrollen. |
| `tests/e2e/jm-profile-loading-ux-01.mjs` + `package.json` | Neuer E2E `test:e2e:profile-loading-ux-01` mit synthetischer OIDC-Sitzung, konfigurierbaren Consent-Antworten (verzögert, Fehler-einmal, ohne Status) und Screenshots. |
| `tests/e2e/profile-storage-consent.mjs` | Route-Handler liefert `/api/_lib/` weiter (vorhandener 404 seit SEC-01; Baseline-Vorher FAIL). |

Unverändert: RIS/AWS/Terraform/Cognito, Consent-Verträge/Textversionen/Hashes,
Allowlists, Speicherberechtigungen, Security-Gates, PR #1, PR #89.

## 3. Ladeverhalten

- Übersicht erscheint unmittelbar beim Öffnen (auch vor Abschluss der
  Auth-Prüfung als Ladevariante); bestehende Profilbereiche werden nicht
  blockiert.
- CV-Liste + CV-Consent laufen weiterhin parallel (`Promise.allSettled`),
  Suchprofile sequenziert wie bisher (Consent zuerst), Fähigkeits-Prüfung und
  Live-Consent unabhängig parallel — keine neuen Abhängigkeiten eingeführt.
- Während laufender Abfragen zeigen die betroffenen Zeilen echte
  Ladezustände; verfügbare Bereiche zeigen bereits `loaded`/`consent-granted`.
- „Erneut laden" ruft nur die betroffene Abfrage neu aus (CV-Liste/Consent,
  Suchprofile, Live-Consent, Fähigkeits-Prüfung) — keine Massen-Neuladung.
- Veraltete Antworten: Hooks mit `active`-/Generation-Guards (bestehend) plus
  Owner-Zuordnung der Statussignale (`profileStatusOwnerRef`) — ein Kontowechsel
  zeigt Ladezustände statt Daten des vorherigen Kontos.

## 4. Design, Responsive, Barrierefreiheit

- Bestehendes futuristisches Profil-Design erhalten: Karten im
  `aurora-card`-Stil mit Cyan-Rahmen, eingebettet in `.dashboard-v2__main`.
- Statusfarben (grün/grau/amber/rot/akzent) **immer** zusammen mit
  Textlabel („Angemeldet", „Zustimmung erforderlich", „Nicht verfügbar", …).
- Dezenter Spinner nur in Ladezeilen; Animation nach
  `prefers-reduced-motion: reduce` abgeschaltet.
- `role="region"` mit Überschrift, visuell versteckte `aria-live="polite"`-
  Zusammenfassung („Status: n bereit, m werden geladen, k erfordern
  Aufmerksamkeit"), Symbole `aria-hidden`.
- Mobil (390 px) einspaltig, kein horizontales Scrollen (0 px Overflow in
  allen E2E-Läufen), Buttons brechen um.
- Nach Abschluss der Ladephase bleibt die kompakte Übersicht bestehen; es
  laufen keine Animationen mehr.

## 5. Testergebnisse

| Prüfung | Ergebnis |
| --- | --- |
| Vollsuite (finaler Lauf) | **2224 PASS / 5 SKIP**, 206 Dateien, 3 opt-in Live-Suiten |
| Vollsuite (erster Lauf) | nur `tests/integration/ip-quota-parallel` (Docker-Race, bekannt), isoliert **6/6 PASS** |
| Neue Unit-Tests | `src/lib/profileStatus.test.ts` **17/17**, `src/components/ProfileStatusOverview.test.tsx` **9/9** |
| Erweiterte Bestands-Tests | `DashboardV2.test.tsx` inkl. Übersicht + Reihenfolge; Fokus-Batch 81/81; App-/Consent-Suiten 124/124 |
| `npx tsc -b` / `npm run build` | PASS (nur bekannte Chunk-Warnungen) |
| Neuer E2E `test:e2e:profile-loading-ux-01` | **5/5 PASS**: `desktop-loading` (3 Ladezeilen), `desktop-status` (5 korrekte Werte + Settings-Navigation), `desktop-retry` (500 → Fehlerzeile → „Erneut laden" → Zustimmung erforderlich), `mobile-status` (0 px Overflow), `mobile-unknown` (Status „aktuell unbekannt", ausdrücklich **nicht** „Zustimmung erforderlich") |
| Regression `profile-storage-consent`-E2E | **PASS** (nach Route-Fix; auf Baseline `9c5b3b8` FAIL reproduziert) |
| PR-Checks (Head `a665e4d`) | CodeQL [`46429389100`](https://github.com/maynowak/mays-jobsearch/actions/runs/46429389100) **success** (Run tests + Perform CodeQL Analysis grün), CodeQL-PR-Kontext `neutral`, Vercel-Preview `HeuJdGcz8KoiS2rETcoQcNZdr1pQ` **success**, alle Vercel-Checks success, `mergeStateStatus: CLEAN` |

## 6. Visuelle Nachweise

`docs/reports/assets/JM-PROFILE-LOADING-UX-01/`:

| Datei | Inhalt |
| --- | --- |
| `desktop-loading.png` | Desktop 1440 px: Statusübersicht mit Ladezeilen während die API noch antwortet |
| `desktop-status.png` | Desktop 1440 px: alle fünf Werte (Angemeldet/Geladen/Geladen/Zustimmung erforderlich/Zugelassen) inkl. „Einstellungen öffnen" |
| `desktop-retry-error.png` | Desktop: technischer Fehler in der Lebenslauf-Zeile mit „Erneut laden" |
| `desktop-retry-after.png` | Desktop: nach dem Retry wieder „Zustimmung erforderlich" |
| `mobile-status.png` | Smartphone 390 px: einspaltige Statusübersicht ohne horizontales Scrollen |
| `mobile-unknown-consent.png` | Smartphone 390 px: unbekannter Consent-Status, keine falsche Zustimmungsaufforderung |

## 7. Verbleibende Blocker

1. **Visuelle Review durch die Projektinhaberin steht aus** — Zielstatus
   dieses Tasks ist `READY FOR VISUAL REVIEW`, nicht `VERIFIED`.
2. Nur Chromium-E2E (1440/390 px); iOS/WebKit in dieser Umgebung weiterhin
   nicht ausführbar (Systembibliothek `libavif16` fehlt, keine Root-Rechte).
3. Repo-weit existieren weitere E2E-Skripte ohne `/api/_lib/`-Ausnahme
   (vorhandener Zustand seit SEC-01, außerhalb dieses Tasks; hier nur
   `profile-storage-consent`, in PR #89 `guest-cv-workflow` gefixt).
4. Bekanntes Test-Flackern unter Parallel-Last (`ip-quota-parallel`), isoliert grün.
5. Serverseitige Consent-Probleme laufen separat nach dem RIS-Upgrade
   (nicht Teil dieses Tasks).
