# JM-PRIVACY-CONSENT-CENTER-01

**Status:** `PRIVACY CONSENT CENTER — READY FOR VISUAL REVIEW`
**Datum:** 2026-12-07
**Branch:** `feature/jm-privacy-consent-center-01`
**Worktree:** `worktrees/jobsearch-privacy-consent-center-01`
**Basis:** `origin/main` `994e5881`

Kein Main-Merge, kein Production-Deployment, keine RIS-/AWS-/Terraform-
Änderung, keine neuen Einwilligungszwecke, keine Änderung von Consent-Texten
oder Consent-Gates, keine automatische Zustimmung.

---

## 1. Bestehende XRepo-Reparatur abgeschlossen

Owner-Live-Test auf `https://www.mays-job-matcher.app` (Version 2.8.0,
Commit `994e5881`):

| Bereich | Owner-Sicht |
|---|---|
| Datenschutz & Datenspeicherung | **Aktiv** |
| CV-Speicherung | **Erteilt** |
| Suchprofil-Speicherung | **Erteilt** |
| Bewerbungsspeicherung | **Erteilt** |
| Art.-9-Nachweis | **vorhanden** |

Backend-Korrelation (read-only):

- Consent-Tabelle: 3 neue `GRANTED`-Ereignisse für `23b4b8d2-…` am
  2026-12-07: `application-storage` 08:48:16Z, `cv-storage` 08:49:03Z,
  `search-profile-storage` 08:49:52Z; jeweils korrekte Textversion/Hash.
- `application-storage`: `specialCategoriesConsent=true`,
  Textversion v4, Hash `8722aed9…`.
- API Gateway: **0 × 4xx**, **0 × 5xx**; Lambda: **0 Errors**,
  **0 Throttles** im Testfenster; 45 GET + 3 POST Consent-Requests.
- XRepo: Seq 5 `INTEGRATING` → Seq 6 `VERIFIED` → Seq 7 `COMPLETED`
  (Runs 47778784921/47778841661, 47784759827/47784821463,
  47784898646/47784951284). **Grant, Reload und Persistenz verifiziert.**
  **Withdraw/Regrant wurden nicht ausgeführt und werden nicht als PASS
  ausgewiesen.**

## 2. Root Cause der widersprüchlichen Statusanzeige

Die Statusübersicht las den Bewerbungsstatus aus einem **App-Level-Hook**
(`useRisConsentLive`). Die Einstellungen führten nach einem Grant/Withdraw
ihren eigenen `StorageConsentLive`-Status und meldeten ihn nur an den lokalen
`AccountSection`-State. Der App-Level-Hook wurde dabei **nicht neu geladen**;
die Übersicht behielt `NOT_GRANTED` und zeigte weiter „Zustimmung
erforderlich“, obwohl die Einstellungen bereits „Erteilt“ zeigten.

## 3. Umsetzung

### 3.1 Einheitliche Statusquelle

- `PrivacyConsentWiring` bündelt Anwendung, CV und Suchprofile aus den
  bestehenden Hooks; die Einstellungen und die Statusübersicht lesen dieselben
  Werte.
- `StorageConsentLive` meldet jede bestätigte Statusänderung an den
  App-Level-Hook (`reload`), sodass die Übersicht nach Grant/Withdraw sofort
  denselben Status zeigt.
- Die Übersicht unterscheidet jetzt:
  - alle verfügbaren Einwilligungen `GRANTED` → `consent-granted`,
  - mindestens eine fehlend → `consent-required` mit Zielabschnitt,
  - unbekannt/ladend → weiterhin Lade- oder unbekannter Zustand, **nie**
    fälschlich „fehlt“.
- Label `profileStatus.state.consentGranted` ist jetzt „Erteilt“ (DE) bzw.
  „Granted“ (EN).

### 3.2 Zentraler Datenschutzbereich

Unter Profil → Einstellungen → Datenschutz & Datenspeicherung:

1. **Bewerbungsspeicherung** (`#privacy-application`) — bestehende Live-Fläche
   plus Zweck, Speicherort, betroffene Daten, Status und Badge.
2. **Lebenslaufspeicherung** (`#privacy-cv`) — bestehende `/api/ris/cv-consents`
   API; Status, Zweck, Speicherort, Daten, Grant/Withdraw, Verlauf,
   technische Nachweise. Der Grant-Button bleibt bis zur **expliziten
   Art.-9-Checkbox** deaktiviert; der bestehende Grant-Aufruf enthält
   `specialCategoriesConsent: true`.
3. **Such- und ATS-Profilspeicherung** (`#privacy-search-profiles`) — bestehende
   `/api/ris/search-profile-consents` API; gleiche Struktur.
4. **Externe KI-Verarbeitung** (`#privacy-ai`) — informativ, da keine dauerhafte
   KI-Einwilligung existiert; die bestehende Einwilligung erfolgt pro Aktion.
   Keine Grant/Withdraw-Schaltfläche, keine Simulation.

Alle Bereiche zeigen zusätzlich Datenschutzinformationen. Der Verlauf nutzt
den vorhandenen BFF-Pfad `?action=history` (read-only). Es wurden keine neuen
Zwecke, Texte oder Gates eingeführt.

### 3.3 Direkte Navigation

- `privacyNavigation` liefert kanonische Links
  (`/profil?tab=settings#privacy-…`), Hash-/Event-Auswertung und
  Scroll-/Fokus-Logik.
- Deep Links funktionieren innerhalb einer **authentifizierten Sitzung**; die
  App entfernt nur fremde Hashes. Ein frischer Login-Redirect führt derzeit
  auf `/` (Return-To ist ein separater Auth-Schritt, nicht Teil dieses
  Auftrags).
- Die Statusübersicht navigiert bei fehlender Einwilligung direkt in den
  passenden Bereich (`privacy-cv`, `privacy-application`, …).
- Die Übersichtskarte, CV-Liste, Suchprofil-Overlays und
  `ProfileStorageChoice` verlinken auf den jeweiligen Bereich statt nur auf
  den Einstellungen-Tab.
- Desktop und Mobile: Anker-Navigation, 44-px-Ziele, Fokusring,
  `scroll-margin-top`, keine horizontale Überläufe.

## 4. Tests

| Prüfung | Ergebnis |
|---|---|
| Fokussiert Status/Übersicht/Settings | **74 PASS** |
| Neue Navigation + PrivacyConsentArea | **9 PASS** |
| Zentraler Bereich (4 Sektionen, Status, Loading, AI) | **5 PASS** |
| Bestehende CV-/Suchprofil-/Storage-Tests | **47 PASS** |
| Volle Vitest-Serie | **2731 PASS / 5 skipped** |
| Build | **PASS** |
| E2E synthetisch 320/390/768/1440 + Grant-Flow | **PASS** (5/5) |

E2E prüft: Deep-Link-Fokus, alle vier Sektionen, identischer Grant-Status in
Übersicht und Einstellungen, keine „Zustimmung erforderlich“-Aufforderung bei
gültiger Einwilligung, direkte Navigation aus der Übersicht, 0 Overflow.
Zusätzlich: Ausgangszustand `NOT_GRANTED` → explizite Art.-9-Checkbox →
Grant → In-App-Wechsel auf „Übersicht“ (kein Seiten-Reload) → die Übersicht
zeigt `consent-granted`.
Screenshots: `docs/reports/assets/JM-PRIVACY-CONSENT-CENTER-01/`.

- `docs/reports/assets/JM-PRIVACY-CONSENT-CENTER-01/settings-privacy-center-320.png`
- `docs/reports/assets/JM-PRIVACY-CONSENT-CENTER-01/settings-privacy-center-390.png`
- `docs/reports/assets/JM-PRIVACY-CONSENT-CENTER-01/settings-privacy-center-768.png`
- `docs/reports/assets/JM-PRIVACY-CONSENT-CENTER-01/settings-privacy-center-1440.png`
- `docs/reports/assets/JM-PRIVACY-CONSENT-CENTER-01/settings-privacy-ai-1440.png`
- `docs/reports/assets/JM-PRIVACY-CONSENT-CENTER-01/overview-privacy-center-320.png`
- `docs/reports/assets/JM-PRIVACY-CONSENT-CENTER-01/overview-privacy-center-390.png`
- `docs/reports/assets/JM-PRIVACY-CONSENT-CENTER-01/overview-privacy-center-768.png`
- `docs/reports/assets/JM-PRIVACY-CONSENT-CENTER-01/overview-privacy-center-1440.png`

## 5. GIT

- Branch `feature/jm-privacy-consent-center-01`; Commits werden nach jedem
  Schritt gesetzt und gepusht.
- Kein Main-Merge, kein Production-Deployment.

## 6. NEXT

1. Visuelle Abnahme durch den Owner (Desktop/Mobile).
2. Danach separater Merge-/Deployment-Gate; nicht Teil dieses Auftrags.
3. Offen, nicht simuliert: dauerhafte KI-Einwilligung (existiert nicht),
   Withdraw/Regrant-Live-Test für CV/Search (nur über bestehende APIs
   vorbereitet), allgemeiner Consent-Rollout.
