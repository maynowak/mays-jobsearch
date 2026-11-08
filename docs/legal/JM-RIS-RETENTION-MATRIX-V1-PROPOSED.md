# JM-RIS-RETENTION-MATRIX-V1 (PROPOSED HANDOFF)

**Status:** PROPOSED — no retention period is approved by this document
**Date:** 2026-11-07
**Rule:** Do not invent periods. API delete is not proof of S3-version or backup deletion.

| Datenkategorie | Verarbeitungssystem | Zweck | Rechtsgrundlagen-Kandidat | Speicherbeginn | Aufbewahrungsfrist | Löschereignis | Löschmechanismus | Backup-/Restore-Ausnahme | Nachweisstatus | Freigabestatus |
|---|---|---|---|---|---|---|---|---|---|---|
| ApplicationV1-Bewerbung | RIS ApplicationV1 | Bewerbungsverwaltung | `LEGAL_DECISION_REQUIRED` | Create | `RETENTION_DECISION_REQUIRED` | Nutzer-Löschung / Widerruf + Policy | API-Delete, Erasure-Workflow | PITR/Backups möglich | `RIS_EVIDENCE_REQUIRED` | `PENDING` |
| Status und Verlauf | RIS ApplicationV1 | Nachvollziehbarkeit | `LEGAL_DECISION_REQUIRED` | Statuswechsel | `RETENTION_DECISION_REQUIRED` | Anwendungs-Löschung | API-/Erasure-Workflow | wie ApplicationV1 | `RIS_EVIDENCE_REQUIRED` | `PENDING` |
| Anschreibenversionen | RIS ApplicationV1 | Dokumentenverwaltung | `LEGAL_DECISION_REQUIRED` | Version-Create | `RETENTION_DECISION_REQUIRED` | Anwendungs-Löschung | API-/Erasure-Workflow | wie ApplicationV1 | `RIS_EVIDENCE_REQUIRED` | `PENDING` |
| Consent-Status | RIS Consent | Nachweis der Entscheidung | `LEGAL_DECISION_REQUIRED` | Grant/Withdraw | `RETENTION_DECISION_REQUIRED` | Widerruf + Policy | Consent-/Erasure-Workflow | Backups möglich | `RIS_EVIDENCE_REQUIRED` | `PENDING` |
| Consent-Historie | RIS Consent | Audit/Rechenschaft | `LEGAL_DECISION_REQUIRED` | Event | `RETENTION_DECISION_REQUIRED` | Policy | append-only/Archivierung | Backups möglich | `RIS_EVIDENCE_REQUIRED` | `PENDING` |
| CV-Referenz | RIS ApplicationV1 | Zuordnung Dokument | `LEGAL_DECISION_REQUIRED` | CV-Verknüpfung | `RETENTION_DECISION_REQUIRED` | Anwendungs-/CV-Löschung | API-/Erasure-Workflow | Backups möglich | `RIS_EVIDENCE_REQUIRED` | `PENDING` |
| CV-Rohdaten/PDF | separat zu bestätigen | CV-Speicherung | `LEGAL_DECISION_REQUIRED` | Upload | `RETENTION_DECISION_REQUIRED` | CV-Löschung | separater Workflow | S3-Versionen/PITR | `NOT VERIFIED` | `BLOCKED` |
| Such-/ATS-Profile | RIS/Jobsearch | Profilwiederverwendung | `LEGAL_DECISION_REQUIRED` | Speichern | `RETENTION_DECISION_REQUIRED` | Nutzer-Löschung | API-/Erasure-Workflow | Backups möglich | `NOT VERIFIED` | `BLOCKED` |
| Benutzerprofil | RIS/Cognito | Konto/Login | `LEGAL_DECISION_REQUIRED` | Registrierung | `RETENTION_DECISION_REQUIRED` | Kontolöschung | Account-/Erasure-Workflow | Backups möglich | `RIS_EVIDENCE_REQUIRED` | `PENDING` |
| Logs | Vercel/AWS | Sicherheit/Betrieb | Art. 6(1)(f) Kandidat | Request | `RETENTION_DECISION_REQUIRED` | Retention-Job | Provider-Log-Rotation | Provider-Backups | `PROVIDER_CONFIRMATION_REQUIRED` | `PENDING` |
| DynamoDB-Daten | RIS | Anwendungs-/Consent-Daten | `LEGAL_DECISION_REQUIRED` | Write | `RETENTION_DECISION_REQUIRED` | Erasure | Item-/Table-Workflow | PITR | `RIS_EVIDENCE_REQUIRED` | `PENDING` |
| S3-Versionen | RIS | Dokumente/Versionen | `LEGAL_DECISION_REQUIRED` | Upload/Version | `RETENTION_DECISION_REQUIRED` | Erasure | Version-Delete/Purge | versionierte Buckets | `RIS_EVIDENCE_REQUIRED` | `PENDING` |
| Backups/PITR | AWS/RIS | Wiederherstellung | `LEGAL_DECISION_REQUIRED` | Backup | `RETENTION_DECISION_REQUIRED` | Ablauf | Restore-Fenster | inhärent | `RIS_EVIDENCE_REQUIRED` | `PENDING` |
| Privacy-Receipts | RIS | Lösch-/Consent-Nachweis | `LEGAL_DECISION_REQUIRED` | Erasure/Grant | `RETENTION_DECISION_REQUIRED` | Policy | Receipt-Workflow | Backups möglich | `RIS_EVIDENCE_REQUIRED` | `PENDING` |
| Metrics | RIS Metrics | aggregierte Kennzahlen | `LEGAL_DECISION_REQUIRED` | Aggregation | `RETENTION_DECISION_REQUIRED` | Policy | Aggregat-/Cache-Löschung | Cache/Backups | `RG09_TECHNICAL_VERIFICATION_REQUIRED` | `PENDING` |

## Open decisions

- `RETENTION_DECISION_REQUIRED`: approve a period per category.
- `RIS_EVIDENCE_REQUIRED`: prove deletion scope for DynamoDB, S3 versions,
  backups and PITR.
- `PROVIDER_CONFIRMATION_REQUIRED`: Vercel/AWS/provider log retention.
- `PRIVACY_DECISION_REQUIRED`: treatment of historical DRAFT grants and any
  existing test data.

No row in this table is an approved retention policy.
