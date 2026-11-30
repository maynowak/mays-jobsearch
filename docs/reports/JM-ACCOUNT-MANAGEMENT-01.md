# JM-ACCOUNT-MANAGEMENT-01 — Bereich „Mein Konto“ in den Einstellungen (G03)

**Status: `G03 — READY FOR REVIEW WITH DOCUMENTED DEPENDENCIES`**

- Datum: 2026-11-30
- Gruppe/Modus: `G03` · `GROUP_INCREMENTAL_DEVELOPMENT`
- Branch: `feature/jm-account-management-01` (gemeinsamer Gruppenbranch, keine Zusatz-Branches)
- Basis: `origin/main` `9c5b3b8ae47220d1b3aa340492b8c850044361c5`
- Commits: `2095608` (JM-16), `5d20035` (JM-17), `db3d7fc` (JM-18), `e2da8f4` (JM-21), `4ff9e54` (JM-22), `5352ae9` (JM-19), `b2d9a4a` (JM-20), `0c1067b` (JM-23), `53cbcae` (E2E + Screenshots), `511327d` (E2E-Route-Fix)
- PR: [#92](https://github.com/maynowak/mays-jobsearch/pull/92) **Draft**, Base `main`
- Kein Main-Merge, kein Production-Deployment; PR #1, #89, #90, #91 unverändert.

## 1. Auftrag

Überblicks- und Selbstverwaltungsfläche „Mein Konto“ in den Einstellungen:
Kontostand, Passwort ändern, Passwort zurücksetzen, E-Mail verwalten und
verifizieren, Datenschutz-/Einwilligungsverwaltung, Vorbereitung einer sicheren
Kontolöschung, Prüfung einer systemübergreifenden Löschung und eines
Datenexports — ausschließlich mit den vorhandenen Cognito-/OIDC-Funktionen,
DE/EN, responsiv, verständlichen Lade-/Erfolgs-/Fehlermeldungen.

## 2. Discovery (Phase B, Ergebnisse)

| Befund | Beleg |
| --- | --- |
| Auth nur über OIDC-Redirect (`oidc-client-ts`/`react-oidc-context`), kein Cognito-SDK, keine Admin-API | `package.json:69,74`, `src/lib/oidcConfig.ts`, `src/main.tsx:26` |
| Bestehende Cognito-RPC-Schicht via `fetch` + `X-Amz-Target` (SignUp/Confirm/Resend) — Muster wiederverwendet | `src/lib/cognitoAuthApi.ts:73-105` |
| Passwortänderung/-reset und E-Mail-Änderung existierten **nicht**; `auth.forgotPassword`/`auth.forgotHint` waren tote i18n-Keys („noch nicht verbunden“) | `src/i18n.tsx` (vorher), 0 Treffer für `changePassword|forgotPassword|updateUserAttributes` |
| Kontolöschung existiert bereits, doppelt getrennt (Env-Flag + verifizierte Identität), weitergeleitet an RIS | `AccountErasureAction.tsx`, `accountErasureApi.ts`, `api/_lib/ris/accountErasureHandler.mjs` |
| Persönlicher Datenexport existiert **nicht**: nur ressourcenbezogener `/export` (Einzel-Bewerbung) und ein dauerhaft deaktivierter Platzhalter-Button | `api/_lib/ris/client.mjs:1`, `StorageConsentSection.tsx:209-228` |
| Überschneidungen mit G01-PRs: `i18n.tsx`, `App.tsx` (nicht genutzt), `DashboardV2`, `styles.css`, `package.json`, Auditlog, `profile-storage-consent.mjs` — Kern-Auth-/Account-Dateien von keinem G01-PR berührt | `git diff --name-only 9c5b3b8...<branch>` ×3 |

## 3. Teilaufgaben (Phase C)

| Task | Änderungen (Commit) | Tests | Abhängigkeiten | Status |
| --- | --- | --- | --- | --- |
| **JM-16** | `AccountSection.tsx` (neu) in den Einstellungen über `StorageConsentSection`, Anker `#privacy-consent`, ehrlicher Export-Hinweis (`2095608`) | `AccountSection` 6, DashboardV2/Consent-Batch 36/36 | G01 (i18n/Styles-Konflikte dokumentiert) | **PASS** |
| **JM-17** | `passwordPolicy.ts` (aus `RegisterForm` extrahiert), `cognitoChangePassword` (`clientId:false`-Option), `PasswordChangeForm`, Fehlerzuordnung liest `code` **und** `__type`, Rohtexte nie durchgereicht (`5d20035`) | `passwordPolicy` 4, `cognitoAuthApi` 4, `PasswordChangeForm` 9 | vorhandene OIDC-/RPC-Schicht | **PASS** |
| **JM-18** | `cognitoForgotPassword`/`confirmForgotPassword`, `PasswordResetForm` (2 Schritte, neutrale Nachricht ohne Enumeration, „Zur Anmeldung“), exklusives Ein-/Ausblenden (`db3d7fc`) | `cognitoAuthApi` 8, `PasswordResetForm` 9, `AccountSection` 8 | `authFlow.signIn` | **PASS** |
| **JM-21** | `cognitoUpdateEmail`/`verifyEmail`/`resendEmailCode`, `EmailChangeForm` (Claims-Status, Format-/Gleiche-Adresse-Validierung, Code-Schritt, Resend) (`e2da8f4`) | `cognitoAuthApi` 11, `EmailChangeForm` 9, `AccountSection` 9 | Sitzung aus JM-16/17 | **PASS** |
| **JM-22** | Consent-Zusammenfassung „Deine Einwilligungen“ ohne eigene Abfrage (`onApplicationConsentState` meldet den vorhandenen Live-Status), Zustände Erteilt/Zustimmung erforderlich/Noch nicht geprüft/Nicht freigegeben/Wird geprüft (`4ff9e54`) | `AccountSection` 12, `StorageConsentSection.active` 4, Fokus-Batch 40/40 | vorhandene Consent-Statuswerte | **PASS** |
| **JM-19** | Karte „Kontolöschung“ mit gespiegeltem Freigabe-Gate und Sprung zur **einzigen** bestehenden Löschfläche (`id="account-erasure"`); keine zweite Löschlogik, kein Vollversprechen (`5352ae9`) | `AccountSection` 13 | bestehende `AccountErasureAction`/RIS-Weiterleitung | **PASS** |
| **JM-20** | Vertragsprüfung dokumentiert (kein Code): Weiterleitung an `POST /v1/partner/me/erasure`, kein physische-Löschung-Nachweis, kein verifiziertes Löschvertrags-Paket (`b2d9a4a`) | — | **G02 RIS-DSGVO-Nachweis** | **BLOCKED** |
| **JM-23** | Schnittstellenprüfung dokumentiert (kein Code): kein Kontenexport im BFF, RIS-Export nicht exponiert → keine Integration, Export weiterhin als „in Vorbereitet, nicht verfügbar“ (`0c1067b`) | — | **G02 RIS-Export-Schnittstelle** | **BLOCKED** |

Keine isolierte Cognito-Kontolöschung wurde implementiert (hätte personenbezogene
Daten in RIS/Jobsearch unzugänglich zurücklassen können); keine vollständige
Kontolöschung wird behauptet.

## 4. Gruppen-QA (Phase D)

| Prüfung | Ergebnis |
| --- | --- |
| Vollsuite | **2252 PASS / 5 SKIP** (213 Dateien) |
| `npx tsc -b` / `npm run build` | PASS (nur bekannte Chunk-Warnungen) |
| Neuer E2E `test:e2e:account-management-01` | **2/2 PASS** (Desktop 1440 + Smartphone 390): Kontodaten, Consent-Zusammenfassung mit echten Statuswerten, Formulare ein/aus, Export-Hinweis ohne Export-Button, Sprung zur Löschfläche (nie ausgelöst), ≥44-px-Touch-Flächen, 0 px Overflow, keine rohen i18n-Schlüssel, keine Console-Fehler; Screenshots: `docs/reports/assets/JM-ACCOUNT-MANAGEMENT-01/{desktop,mobile}-account.png` |
| Regression `test:e2e:account-erasure` | **PASS** (Mock-Endpunkt, keine echte Löschung) |
| Regression `test:e2e:profile-storage-consent` | **PASS** (nach `/api/_lib/`-Route-Fix, identisch zu PR #89; ohne Fix auf Baseline `9c5b3b8` reproduzierbar rot) |
| CodeQL (Branch, `workflow_dispatch` auf `511327d`) | Run [`46501292978`](https://github.com/maynowak/mays-jobsearch/actions/runs/46501292978) **success** |
| PR-Checks [#92](https://github.com/maynowak/mays-jobsearch/pull/92) | Vercel/CodeQL am finalen Head siehe PR-Abschlusskommentar; `mergeStateStatus` nach CI: siehe PR |

## 5. Sicherheitsgrenzen (geprüft)

Keine AWS-Mutationen · keine Terraform-Änderung · keine Cognito-Konfigurationsänderung ·
keine RIS-Vertragsänderung · keine echten Kontolöschungen in Tests (Erasure-Endpunkt
im E2E nie aufgerufen) · keine personenbezogenen Testdaten/Secrets (synthetische
OIDC-Sitzung) · kein Umgehen von Consent-/Security-Gates · kein Main-Merge ·
kein manuelles Deployment.

## 6. Verbleibende Blocker

1. **JM-20 und JM-23 BLOCKED** bis zum RIS-DSGVO-Nachweis und verifizierten
   Lösch-/Exportschnittstellen (G02); beide sind ausdrücklich nicht als
   produktiv dargestellt.
2. **Echte Geräte-/Browser-Abnahme** der Konto-Funktionen steht aus —
   insbesondere das Verhalten von Cognito bei extern verwalteten (federated)
   Konten bei `ChangePassword`/`UpdateUserAttributes` (die Oberfläche meldet
   eine Ablehnung verständlich, die reale Pool-Antwort ist aber nur am Gerät
   nachweisbar).
3. **G01-Abhängigkeiten:** PRs #89/#90/#91 bleiben unberührt; Merge-Reihenfolge
   beachten (#90 → #91); der `/api/_lib/`-E2E-Fix existiert doppelt in #89
   und hier (identische Zeilen, automatisch auflösbar).
