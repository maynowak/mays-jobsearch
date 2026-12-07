# XREPO-JM-RIS-CONSENT-RESTORE-02 — OWNER ALLOWLIST

**Status:** `REPAIR PREPARED — APPLY + PRODUCTION REDEPLOY APPROVAL PENDING`
**Task:** `MAYS-XR-CONSENT-RESTORE-001` (Seq 5 `INTEGRATING`)
**Datum:** 2026-12-07

Keine RIS-Codeänderung, kein RIS-Pull, kein Terraform-Apply, keine
Quota-Erhöhung, keine Änderung der Consent Gates, keine pauschale
Benutzerfreigabe, kein Deployment. Die Korrektur ist **vorbereitet**, nicht
angewendet.

---

## 1. Owner-Test — belegter Fehler

Produktionsdomain `https://www.mays-job-matcher.app`, authentifizierter Test:

| Request | Status | Code |
|---|---|---|
| `GET /api/ris/consents` | **403** | `test_user_not_allowed` |
| `GET /api/ris/cv-consents` | **403** | `test_user_not_allowed` |
| `GET /api/ris/search-profile-consents` | **403** | `test_user_not_allowed` |

Die Ablehnung erfolgt in `api/_lib/ris/consentsHandler.mjs` **vor** dem
RIS-Aufruf (`isAllowedTestUser`). RIS selbst ist nicht beteiligt; die
RIS-Lambda zeigte im Testfenster keine Consent-Fehler.

## 2. Verifizierte Identitäten

| Rolle | Issuer | Sub | Nachweis |
|---|---|---|---|
| **Aktueller Owner-Login** | `…/eu-central-1_ZURSMpD2O` | `23b4b8d2-c061-7084-a664-cc4137d612ed` | Owner-Bestätigung `may-nowak@web.de`, Cognito `CONFIRMED`, angelegt 2026-11-30 |
| Historische Owner-Freigabe | `…/eu-central-1_ZURSMpD2O` | `2344d8d2-f0e1-70a4-a1ff-1b7a6c843558` | dokumentiert in `JM-RIS-CV-STORAGE-CONSENT-V1-APPROVAL-PACKET`; Consent-Zeile 2026-11-08 07:56Z |
| Weiterer RIS-Pilot | `…/eu-central-1_ZURSMpD2O` | `23749802…` | aktueller `CONSENT_PILOT_ALLOWLIST`-Eintrag der RIS-Lambda |

Der aktuelle Login ist **nicht** die historische Owner-Identität. Das erklärt
den 403 ohne Annahme einer RIS-Regression.

## 3. Bestehende Konfiguration

- Vercel-Projekt `maymilly/mays-job-matcher`, `RIS_TEST_USER_ALLOWLIST`,
  Target `production`, Typ **`sensitive`**.
- Letzte Aktualisierung: **2026-11-08T07:39:00Z** (17 Minuten vor der
  historischen Consent-Zeile 07:56Z).
- Der Wert ist **write-only**: Vercel liefert für sensitive Variablen keinen
  Wert (`decrypted=false`, API- und CLI-Pull maskieren). Ein Backup des
  Alt-Werts ist technisch nicht möglich.
- RIS-Gegenstelle: `CONSENT_PILOT_ALLOWLIST` enthält die historische
  Owner-Identität und `23749802…`; die RIS-Seite ist konsistent.

## 4. Vorbereitete Korrektur (nicht angewendet)

Neuer Wert für `RIS_TEST_USER_ALLOWLIST` (Production), **3 spezifische
Einträge**, keine pauschale Freigabe:

```text
https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O|2344d8d2-f0e1-70a4-a1ff-1b7a6c843558
https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O|23749802…
https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O|23b4b8d2-c061-7084-a664-cc4137d612ed
```

(Die mittlere Sub ist im Bericht maskiert; der exakte Wert liegt nur lokal in
`/tmp/opencode/ris-test-user-allowlist.next`, Modus `0600`, und wird nicht
committet.)

Lokale Validierung mit dem echten BFF-Parser (`api/_lib/ris/config.mjs`):

```text
enabled=true allowlist_size=3
current-owner            expected=true  got=true  PASS
historical-owner         expected=true  got=true  PASS
historical-owner-slash   expected=true  got=true  PASS
random-user              expected=false got=false PASS
wrong-issuer             expected=false got=false PASS
```

## 5. Anwendung

1. `RIS_TEST_USER_ALLOWLIST` (Production) durch den vorbereiteten Wert
   ersetzen — **one-way**, weil sensitive Altwerte nicht lesbar sind.
2. Neuen Production-Deploy auslösen; bestehende Deployments lesen die
   geänderte Env nicht.
3. Danach erneut: `GET` (200), Grant, Reload, ggf. Withdraw/Regrant.

Beides ist **nicht** erfolgt; es fehlt die ausdrückliche Freigabe für die
Produktionsänderung.

## 6. Abgrenzung „normale Benutzer“

`RIS_TEST_USER_ALLOWLIST` ist ein **Limited-Beta-Testgate**, keine allgemeine
Benutzerfreigabe. Nicht gelistete Konten erhalten bewusst 403 und können keine
dauerhafte Speicherung zustimmen. Dass ein zweites Konto auf dem Handy
ebenfalls blockiert war, ist damit **erwartetes Verhalten** und kein
Konfigurationsverlust. Eine Öffnung für alle Benutzer wäre eine separate
Produkt-/Rechtsfreigabe (Consent-Rollout) und ist von diesem Auftrag
ausdrücklich nicht umfasst.

## 7. Tests / XRepo / GIT

- Lokale Allowlist-Validierung: **5/5 PASS** (siehe §4).
- Keine Produktionsänderung, kein Deploy, kein RIS-Aufruf.
- XRepo bleibt auf Seq 5 `INTEGRATING`; **kein** `VERIFIED`/`COMPLETED`.
- Branch `feature/xrepo-jm-consent-restore-01`; dieser Bericht wird gepusht.

## 8. NEXT

Ausdrückliche Freigabe für (a) Ersetzen der Production-Env und (b) neuen
Production-Deploy. Danach Live-Verifikation und ggf. Seq 6 `VERIFIED`.
