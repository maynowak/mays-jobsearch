# JM-RIS-PRIVACY-RG09-ALIGNMENT-01

- Datum: 2026-11-07
- Status: **JOBSEARCH SIDE COMPLETE — RIS SIDE BLOCKED BY REPOSITORY BOUNDARY**
- Repository: `Mays-Jobsearch`
- Branch: `main`
- Baseline: `a2225c4`
- Kein Push, kein Deployment, keine Produktionsänderung

## 1. Git- und Vercel-Baseline

| Item | Wert |
|---|---|
| Jobsearch HEAD vor Arbeit | `a2225c4` |
| `origin/main` | `a2225c4` |
| RIS-HEAD (gemeldet) | `fdc6fc9` — **NOT VERIFIED** (kein RIS-Zugriff) |
| Vercel-Projekt | `mays-job-matcher` / `prj_wdzpRfrGENG82Txi9Sa9QTzKruk9` |
| Vercel Functions | **12 / 12** |
| Untracked | 4 bekannte Dokumente unverändert |

## 2. P0-Befunde aus der Betriebskonfiguration

Nur Namen/Scopes geprüft; keine Secret-Werte gelesen oder protokolliert.

Production enthält:

```text
RIS_CONSENT_SERVICE_ENABLED
VITE_RIS_CONSENT_UI_ENABLED
RIS_CONSENT_NOTICE_VERSION
RIS_TEST_USER_ALLOWLIST
RIS_PARTNER_CREDENTIAL
RIS_COGNITO_CLIENT_ID
RIS_COGNITO_ISSUER
RIS_API_BASE_URL
RIS_APPLICATION_STORAGE_ENABLED
```

Preview/Development enthalten derzeit nur `RIS_API_KEY`; die Consent-/Application-Zielvariablen fehlen dort.

### P0-01 — ApplicationV1 vs. RIS-Enforcement

`RIS_APPLICATION_STORAGE_ENABLED` ist in Production gesetzt. Laut Auftrag/letztem Auditlog ist RIS `APPLICATION_CONSENT_ENFORCED=false`. Damit ist ApplicationV1 für allgemeine Benutzer nicht freigebbar.

Der Zugriff ist nach bisherigem Auditlog auf eine synthetische Allowlist begrenzt. Der Allowlist-Wert wurde nicht gelesen; die Allowlist ist kein Ersatz für serverseitiges Consent-Enforcement.

**Sofortige Betreiberoption:** `RIS_APPLICATION_STORAGE_ENABLED=false` und `VITE_RIS_APPLICATION_STORAGE_ENABLED=false` in Production setzen, bis RIS Enforcement und der Jobsearch-Gate live verifiziert sind. Keine Änderung ohne Freigabe ausgeführt.

### P0-02 — DRAFT-Grants

Production enthält `RIS_CONSENT_NOTICE_VERSION=1.0`; die RIS-Notice ist laut Auftrag `DRAFT`, `legalApprovalRef=NONE`. Der bisherige BFF leitete `grantAllowed` nur aus der Version ab. Damit konnten DRAFT-Grants technisch zugelassen werden.

**Sofortige Betreiberoption:** `RIS_CONSENT_NOTICE_VERSION` in Production entfernen oder leeren (Status/Historie bleiben erreichbar, Grant wird fail-closed), bis eine freigegebene Notice und der neue Notice-State-Gate deployt sind. Keine Änderung ohne Freigabe ausgeführt.

Der Auditlog dokumentiert einen synthetischen Live-E2E mit Grant/Withdraw/Regrant auf 1.0 und anschließender Löschung von vier Consent-Zeilen. Historische DRAFT-Daten sind daher gesondert zu prüfen: `PRIVACY_DECISION_REQUIRED`. Es wurde nichts umdatiert oder gelöscht.

### P0-03 — Bestehende Consent-Daten

Keine bestehenden Grants wurden umgeschrieben, neu zugeordnet oder gelöscht. Eine RIS-seitige Bestandsprüfung ist nicht möglich und bleibt `RIS_EVIDENCE_REQUIRED`.

## 3. Technische DRAFT-Sperre (Jobsearch)

Umgesetzt:

- `RIS_CONSENT_NOTICE_STATE` mit Default `DRAFT`,
- nur `APPROVED`/`ACTIVE` setzen `noticeApproved=true`,
- `DRAFT`, `SUPERSEDED` und unbekannte Zustände bleiben gesperrt,
- BFF-GET liefert `noticeState` und `grantAllowed`,
- `grantAllowed` erfordert Version **und** freigegebenen State,
- Grant bei nicht freigegebenem State → `503 notice_not_approved`,
- UI zeigt Notice-State und deaktiviert „Speicherung zustimmen“ ohne `grantAllowed`,
- Status, Historie und Widerruf bleiben erreichbar,
- keine clientseitige Versions- oder State-Wahl.

Wichtig: `RIS_CONSENT_NOTICE_STATE` ist ein lokaler Release-Gate, kein Nachweis der RIS-Freigabe. Die tatsächliche RIS-Notice-Freigabe bleibt `RIS_EVIDENCE_REQUIRED`.

## 4. Erstellte Jobsearch-Dokumente

| Dokument | Status |
|---|---|
| `docs/legal/MAYS-JOBSEARCH-DATENSCHUTZERKLAERUNG-V1-REVIEW.md` | DRAFT READY — not published |
| `docs/legal/MAYS-JOBSEARCH-APPLICATION-STORAGE-CONSENT-V1-REVIEW.md` | DRAFT READY — not approved |
| `docs/legal/JM-RIS-CONSENT-VERSION-MAPPING-V1.md` | VERIFIED LOCAL mapping; RIS approval pending |
| `docs/legal/JM-RIS-PRIVACY-ALIGNMENT-V1-PROPOSED.md` | PROPOSED handoff |
| `docs/legal/JM-RIS-RETENTION-MATRIX-V1-PROPOSED.md` | DRAFT READY |
| `docs/legal/RG09-METRICS-PRIVACY-ASSESSMENT-JOBSEARCH-SIDE.md` | PARTIAL |

Die öffentliche Seite `/datenschutz` und `public/legal/datenschutz.md` wurden **nicht** verändert. Sie enthalten weiterhin den alten Stand und den internen Redaktionshinweis. Eine Veröffentlichung bleibt gesperrt.

## 5. Notice-Version-Mapping

| Feld | Wert |
|---|---|
| Purpose | `application-storage` |
| RIS Notice | `1.0` |
| RIS State | `DRAFT` |
| Legal Approval | `NONE` |
| Jobsearch interner Draft | `2026-11-04-draft-1` |
| Gleichsetzung | **NEIN** |
| Content SHA-256 | `310a1659aaf294a1f5a3da0bfb39c198f620d5944baa1fd9c4b8dbb3f3e24423` |
| Effective From | nicht gesetzt |

Die Version `2026-11-04-draft-1` und RIS `1.0` sind nicht automatisch identisch. Die endgültige Release-Zuordnung und der Hash müssen nach Freigabe revisionsfähig bestätigt werden.

## 6. RG-09

Technisch:

- BFF-Metrics-Pfad vorhanden,
- JWT/Issuer/Client/Allowlist vorhanden,
- `Cache-Control: no-store, private`,
- keine CV-Rohinhalte im Jobsearch-Metrics-Pfad,
- RIS-Felder, Cross-User-/Tenant-Isolation und Logging: `RIS_EVIDENCE_REQUIRED`.

Live: **NOT TESTED** in diesem Auftrag.
Rechtlich: **REVIEW_REQUIRED** — Rechtsgrundlage, Erforderlichkeit und Informationspflichten offen.

## 7. Retention und Löschung

Die Jobsearch-seitige Retention-Matrix ist als Entwurf vorhanden. Für alle Kategorien gilt:

- konkrete Fristen: `RETENTION_DECISION_REQUIRED`,
- RIS-DynamoDB/S3/Backups/PITR: `RIS_EVIDENCE_REQUIRED`,
- API-Delete ≠ automatische Löschung aller S3-Versionen/Backups,
- historische DRAFT-Consents: `PRIVACY_DECISION_REQUIRED`.

## 8. RIS-seitige Arbeitsergebnisse

**BLOCKED — kein RIS-Repository-Zugriff in dieser Session.**

Nicht erstellt/aktualisiert:

```text
RIS docs/privacy/JM-RIS-PRIVACY-ALIGNMENT-V1.md
RIS docs/reports/RIS-R08-RG09-METRICS-PRIVACY-ASSESSMENT.md
RIS Processing-Purpose-/Retention-Dokumente
```

Grund: Die harte Mays-RIS-Repository-Grenze dieser Session. Ein separater RIS-scoped Auftrag/Mandant ist erforderlich. Die Jobsearch-seitigen Handoff-Dokumente enthalten die Matrix und Retention-Vorschläge, damit die RIS-Session sie übernehmen kann.

## 9. Freigabeentscheidungen

| ID | Gegenstand | Empfohlene Option | Auswirkung | Nachweis | Verantwortlich | Status |
|---|---|---|---|---|---|---|
| L-01 | Verantwortungs-/AVV-Zuordnung Jobsearch↔RIS | schriftlich festlegen | Rollen, Rechte, Pflichten | AVV/Vertrag | Betreiberin/Legal | PENDING |
| L-02 | Rechtsgrundlage Application-Storage | Einwilligung prüfen; je Verarbeitung entscheiden | Grant/Information | Legal Memo | Legal | PENDING |
| L-03 | Art. 9 in CV/Anschreiben | gesonderte Prüfung/Einwilligung | CV-Funktionen | Art.-9-Assessment | Legal/DSB | REQUIRED |
| L-04 | Retention-Fristen | Matrix freigeben | Löschung/Backups | Retention-Matrix | Betreiberin/Legal | PENDING |
| L-05 | Erasure-Umfang | S3-Versionen/Backups/PITR prüfen | Löschbestätigung | RIS-Nachweis | RIS/Legal | PENDING |
| L-06 | Drittland/DPA | Empfänger und Garantien prüfen | Transfer | DPA/Transfer Assessment | Legal | PENDING |
| L-07 | Metrics-Rechtsgrundlage | Erforderlichkeit prüfen | Metrics | RG-09 | Legal/RIS | PENDING |
| L-08 | Notice 1.0 | erst nach Text-/Legal-Freigabe APPROVED/ACTIVE | Grants | Approval-Ref + Hash | Betreiberin/Legal | PENDING |
| O-01 | Production Application-Storage | bis RIS-Enforcement OFF | allgemeine Freigabe | Env-/Runtime-Nachweis | Betreiberin | PENDING |
| O-02 | DRAFT-Grant-Sperre | `RIS_CONSENT_NOTICE_VERSION` entfernen/leeren, neuen Gate deployen | keine DRAFT-Grants | BFF-Test/Deployment | Betreiberin | PENDING |
| O-03 | RIS Enforcement | `APPLICATION_CONSENT_ENFORCED=true` erst nach Freigabe | Schreibschutz | RIS-Test | RIS | PENDING |
| O-04 | Historische DRAFT-Daten | prüfen, nicht automatisch umdatieren | Datenschutzentscheidung | RIS-Query/Receipt | Betreiberin/RIS | PENDING |
| O-05 | Öffentliche Datenschutzseite | Review-Fassung nach Legal-Freigabe veröffentlichen | Website | Publikationscheck | Betreiberin/Legal | PENDING |

## 10. Tests und Build

| Prüfung | Ergebnis |
|---|---|
| Gesamtsuite | **1536 passed / 5 skipped** |
| Build | **PASS** |
| API-Syntax | **PASS** |
| `git diff --check` | **PASS** |
| Vercel-Build | **12 Functions** |
| Applications-Tests | **29 / 29 PASS** |
| Consent-/Notice-Tests | **PASS** |
| Routing-Tests | **11 / 11 PASS** |
| StorageConsentLive | **PASS** |
| RIS-Tests | **NOT RUN** (Boundary) |

## 11. Pflichtbericht

```text
JM-RIS-PRIVACY-RG09-ALIGNMENT-01

JOBSEARCH
Repository: maynowak/mays-jobsearch
HEAD: 5cee3ac (code commit; report commit follows on main)
Commits: 5cee3ac (code/tests), report commit (docs)

RIS
Repository: maynowak/Mays-Recruiting-Intelligence-System
HEAD: fdc6fc9 (reported, NOT VERIFIED — boundary)
Commits: NONE

DATENSCHUTZERKLÄRUNG:
  DRAFT READY

SPEICHEREINWILLIGUNG 1.0:
  DRAFT READY

NOTICE VERSION MAPPING:
  VERIFIED LOCAL / RIS APPROVAL PENDING

DRAFT GRANT PROTECTION:
  VERIFIED LOCAL

APPLICATION STORAGE:
  CURRENT: Production env present / RECOMMENDED SAFE: OFF until RIS enforcement

APPLICATION CONSENT ENFORCEMENT:
  CURRENT: RIS APPLICATION_CONSENT_ENFORCED=false / REQUIRED NEXT ACTION: RIS enforcement + Jobsearch gate

RG-09:
  TECHNICAL: PARTIAL
  LIVE: NOT TESTED
  LEGAL: REVIEW_REQUIRED

RETENTION MATRIX:
  DRAFT READY

ART. 9 REVIEW:
  REQUIRED

PUBLIC PRIVACY PAGE:
  RELEASE PREPARED (not published)

JOBSEARCH TESTS:
  1536 passed / 5 skipped

RIS TESTS:
  NOT RUN — REPOSITORY BOUNDARY

VERCEL FUNCTIONS:
  12 / 12

LEGAL APPROVAL:
  PENDING

PRODUCTION CHANGES:
  NONE

PUSH:
  NOT EXECUTED

DEPLOYMENT:
  NOT EXECUTED

AUDITLOGS:
  JOBSEARCH UPDATED
  RIS NOT UPDATED — BOUNDARY

NEXT ACTION:
  Betreiberentscheidungen O-01/O-02 sofort prüfen; separaten
  RIS-scoped Auftrag für Privacy-Matrix, RG-09-Report und
  Enforcement-Nachweis freigeben.
```

## 12. Nächste konkrete Aktion

1. **Sofort (P0):** Betreiberin entscheidet über die Deaktivierung von `RIS_APPLICATION_STORAGE_ENABLED` und die Entfernung/Leerung von `RIS_CONSENT_NOTICE_VERSION` in Production, bis der neue Notice-State-Gate deployt und die Notice freigegeben ist.
2. **RIS-Mandat:** separaten RIS-scoped Auftrag für `docs/privacy/JM-RIS-PRIVACY-ALIGNMENT-V1.md`, RG-09-Report, Processing-Purpose-/Retention-Ergänzungen und Enforcement-Nachweis erteilen.
3. **Legal:** L-01 bis L-08 entscheiden; danach Notice auf APPROVED/ACTIVE setzen und Hash/Version bestätigen.
4. **Erst dann:** neue Grants, allgemeine ApplicationV1-Freigabe und Veröffentlichung der Datenschutzseite.
