# JM-RIS-VERCEL-TEST-ENV-05 — RIS Provider Evidence

**Art:** Read-only Provider-Code-/OpenAPI-/Consent-Contract-Abgleich
**Datum:** 2026-11-08
**RIS-Repository:** `Mays-Recruiting-Intelligent-System`, `main` `fdc6fc99c94229c77c89605ae1114c6d9b880fdd`
**Scope:** ausschließlich `jobsearch/openapi.yaml`, `docs/contracts/CONSENT-V1.md`, `jobsearch/consent_contract.py` und die Consent-Routen in `lambda/handler.py`.
**Grenzen:** keine AWS-/Terraform-/Cognito-/CloudFront-Änderung, keine Vercel-Änderung, kein Secret-Write, keine Live-Requests.

## 1. OpenAPI

- OpenAPI `3.1.0`.
- Security Schemes: `JwtAuth` (Bearer JWT) und `ApiCredential` (`X-Api-Credential`).
- ApplicationV1-Routen vorhanden:
  - `POST/GET /v1/partner/me/applications`
  - `GET /v1/partner/me/applications/metrics`
  - `GET/PATCH/DELETE /v1/partner/me/applications/{applicationId}`
  - `POST .../{id}/status`
  - `POST .../{id}/history`
  - `POST .../{id}/cover-letter-versions`
  - `GET .../{id}/export`
- **Gap:** Es gibt **keine `/v1/partner/me/consents*`-Pfade in der OpenAPI**. Die Consent-Routen sind nur im separaten Consent-Vertrag und im Lambda-Router dokumentiert/implementiert.

## 2. Consent-Vertrag

Quelle: `docs/contracts/CONSENT-V1.md` und `jobsearch/consent_contract.py`.

- Status im RIS-Dokument: **implementiert, lokal verifiziert, nicht deployt**.
- Endpunkte: `GET/POST /v1/partner/me/consents`, `POST .../consents/withdraw`, `GET .../consents/history`.
- Zustände: `NOT_GRANTED`, `GRANTED`, `WITHDRAWN`; Ereignisse `GRANTED`, `WITHDRAWN`, `REGRANTED`.
- Notice-Lifecycle: `DRAFT`, `APPROVED`, `ACTIVE`, `SUPERSEDED`.
- `GRANTABLE_NOTICE_STATES = {APPROVED, ACTIVE}`.
- Notice `application-storage` / `1.0` ist im Provider-Code **`DRAFT`**, `legalApprovalRef=null`.
- `CONSENT_NOTICE_STATE_ENFORCED` default **`false`**; damit sind bekannte Versionen technisch grantbar, aber nicht rechtlich freigegeben.
- Der Jobsearch-Draft `2026-11-04-draft-1` ist **nicht** äquivalent zu RIS `1.0`; eine Zuordnung ist nicht freigegeben.

## 3. Abgleich mit Jobsearch

- Jobsearch BFF verwendet dieselben ApplicationV1-Pfade und beide Auth-Header.
- Der aktuelle `origin/main`-Consent-Pfad liest den Live-Katalog und akzeptiert `APPROVED`/`ACTIVE`; `DRAFT`/`SUPERSEDED` bleiben gesperrt.
- Der lokale, nicht integrierte `5cee3ac`-Gate ist durch diese Provider-Implementierung überholt.
- Der tatsächliche Notice-State ist **nicht live verifiziert**: keine RIS-Live-Anfrage, kein AWS-Zugriff, keine Partner-Credential-Prüfung.
- Die tatsächliche Partnerbindung (Issuer/Client/Credential/Tenant/Entitlement) bleibt **NOT VERIFIED**.

## 4. Ergebnis

```text
RIS OPENAPI:               APPLICATIONV1 VERIFIED / CONSENT PATH MISSING
RIS CONSENT CONTRACT:      IMPLEMENTED / NOT DEPLOYED
NOTICE 1.0:                DRAFT / legalApprovalRef=null
ENFORCEMENT DEFAULT:       false
LIVE PARTNER BINDING:      NOT VERIFIED
LIVE NOTICE STATE:         NOT VERIFIED
RIS CHANGES:               NONE
```

**Fazit:** Der Provider-Code bestätigt die ApplicationV1- und Consent-Vertragsstruktur, aber die OpenAPI ist für Consent unvollständig und die Live-/Production-Bindung bleibt unbestätigt. **RIS CONTRACT: PARTIAL.**
