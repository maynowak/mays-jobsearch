# JM-RIS-PRIVACY-ALIGNMENT-V1 (PROPOSED HANDOFF)

**Status:** PROPOSED — Jobsearch-side handoff; RIS-side copy not created
**Date:** 2026-11-07
**Reason:** The RIS repository is outside this session’s permitted boundary.
**Rule:** No row is `VERIFIED LIVE` without evidence from the actual deployment.

## 1. Processing matrix

| Verarbeitung | Jobsearch | RIS | Status |
|---|---|---|---|
| Registrierung/Login | UI, Auth-Client, Cognito-PKCE | Cognito-/Partneranbindung | Jobsearch `VERIFIED LIVE`; RIS `PARTIAL` |
| Benutzerprofil | UI, Session-/Profilansichten | Profilpersistenz | Jobsearch `IMPLEMENTED`; RIS `PARTIAL` |
| Stellensuche | Such- und Aufbereitungsfunktionen, externe Quellen | nur tatsächlich genutzte Dienste | Jobsearch `VERIFIED LOCAL`; RIS `NOT USED`/`UNKNOWN` |
| CV-Analyse | Browser-Extraktion, BFF, externe KI | keine RIS-CV-Verarbeitung nachgewiesen | Jobsearch `VERIFIED LOCAL`; RIS `NOT VERIFIED` |
| CV-Speicherung | Consent-Zweck vorbereitet | keine produktive CV-Persistenz nachgewiesen | `NOT DEPLOYED` / `BLOCKED` |
| Bewerbungsspeicherung | Session-Repository und Remote-Adapter/BFF | ApplicationV1 | Jobsearch `IMPLEMENTED`; RIS `PARTIAL`; allgemeine Freigabe `BLOCKED` |
| Einwilligung | `StorageConsentSection`/`StorageConsentLive`, BFF | Consent-API, Historie, Notice-Lifecycle | Jobsearch `VERIFIED LOCAL`; RIS `PARTIAL`; Notice `DRAFT` |
| Kennzahlen | BFF-Metrics-Anzeige | Metrics-API | Jobsearch `IMPLEMENTED`; RIS `PARTIAL`; `LEGAL REVIEW REQUIRED` |
| Export | Adapter/BFF | autorisierte Exportfunktion | `PARTIAL`; Live-Nachweis offen |
| Löschung | Adapter/BFF, Betreiberweg | Lösch-/Erasure-Komponenten | `PARTIAL`; S3-/Backup-Nachweis offen |

## 2. Current safety state

- `RIS_CONSENT_NOTICE_VERSION=1.0` is present in Jobsearch Production.
- The RIS notice candidate is `application-storage / 1.0 / DRAFT`.
- `RIS_CONSENT_NOTICE_STATE` is absent in Production; the new Jobsearch BFF
  default is `DRAFT`, so new grants are fail-closed after deployment.
- `RIS_APPLICATION_STORAGE_ENABLED` is present in Production. General
  ApplicationV1 use must remain blocked until RIS enforces consent:
  `P0_OPERATOR_ACTION_REQUIRED`.
- Production access is reported as allowlist-limited. The allowlist value was
  not read; this is not a substitute for general-release consent enforcement.

## 3. Required RIS-side actions

1. Confirm the authoritative notice state and approval reference.
2. Confirm whether the consent API exposes `noticeState`,
   `legalApprovalRef`, `effectiveFrom`, `contentSha256` and `supersedes`.
3. Confirm ApplicationV1 consent enforcement status and the exact enforcement
   point for create/update/status/history/cover-letter writes.
4. Confirm export, deletion, S3-version and backup/PITR behavior.
5. Confirm RG-09 metrics fields, isolation and legal basis.
6. Publish the RIS-side copy of this matrix under `docs/privacy/`.

No RIS API field is declared implemented merely because it appears in this
proposal.
