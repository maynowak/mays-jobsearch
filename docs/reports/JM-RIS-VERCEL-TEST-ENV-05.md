# JM-RIS-VERCEL-TEST-ENV-05 — Vercel Test Environment Readiness

**Art:** Read-only Vercel-/BFF-/Contract-Readiness
**Datum:** 2026-11-06
**Repository:** `Mays-Jobsearch`
**Status:** **PRODUCTION DEPLOYED & BUILD IDENTITY VERIFIED 2026-11-08 — PREVIEW/E2E STILL BLOCKED · RIS CONTRACT PARTIAL · NO PUSH/MERGE**

---



## Integration Closure 2026-11-08

- **Integration branch:** `feature/jm-ris-vercel-test-env-05-integration`, created from `origin/main` `c3da077`.
- **Local `main`:** `05a0e3e` untouched (4 local-only / 70 remote-only); no merge, rebase or push.
- **Untracked:** the four pre-existing documents remain untracked and unchanged.
- **Applied docs:** legal/consent review package and RG09 report from `73aa572`; current readiness report from `05a0e3e`; audit evidence added separately.
- **Not applied:** `5cee3ac` (env-state gate), because `origin/main` already contains the newer live-catalogue gate (`324ad18` + `b8074a0`).
- **Provider evidence:** `JM-RIS-VERCEL-TEST-ENV-05-RIS-PROVIDER-EVIDENCE.md`; RIS `fdc6fc9` OpenAPI covers ApplicationV1, but consent endpoints are absent from OpenAPI and live in the separate consent contract/code.
- **Provider notice:** `application-storage` `1.0` is `DRAFT`, `legalApprovalRef=null`; enforcement default `false`; Jobsearch draft ID is not equivalent.
- **Production deployment 2026-11-08:** `dpl_6DiPJxotbPSC8K5u8C8ZYkizTYdA`, URL `mays-job-matcher-g997tkrur-maymilly.vercel.app`, alias `www.mays-job-matcher.app`; footer identity `Version 2.2.0 · production · feature/jm-ris-vercel-test-env-05-integration · e5716f1`. Build commit mapping now **VERIFIED** for this deployment. Deployment was from the integration branch (no push/merge).
- **Preview:** still blocked; only `RIS_API_KEY` exists, no partner/issuer/client/allowlist/consent flags. Production deployment used existing Production env; no env write.
- **Browser smoke:** public Playwright checks PASS for `/`, `/datenschutz`, `/impressum` (HTTP 200, no console errors); authenticated consent/login test not performed because no synthetic test identity was provided.
- **Tests on integration branch:** RIS BFF/Consent/Routing/Boundary/Config **92/92 PASS**; build-identity tests **7/7 PASS**; full suite seriell **1624 passed / 5 skipped**; Build PASS; API syntax PASS.
- **Build identity:** `buildInfo.ts` now accepts non-secret `BUILD_COMMIT_SHA`/`BUILD_BRANCH` overrides before Vercel/Git fallbacks; tested in `buildInfo.test.ts`. This enables reproducible CLI deployment identity without changing Vercel config. No Vercel env was written.
- **Commits:** `73073df` (docs integration), `a54a6ca` (build identity); this report commit follows.


## 0. Continuation 2026-11-08 — current baseline reconciliation

### Git baseline

| Element | Current value |
|---|---|
| Branch | `main` |
| Local HEAD | `1432b3507b1b2cd0dcd5d2015b318071befb411a` |
| `origin/main` after fetch | `c3da077908f72c2fd483279613c10e8a59119d37` |
| Merge base | `a2225c4bd9e4ee4e7d441f76ba732e0ffc99aad0` |
| Divergence | **3 commits local-only / 70 commits remote-only** |
| Working tree | only 4 pre-existing untracked docs; no tracked changes |

The local `main` is **not** the current remote `main`. No merge, rebase,
reset or push was performed. The previous readiness report's `8e55ebd`
baseline is historical and no longer describes the current local branch.

### Correct Vercel project

`maymilly/mays-job-matcher` is verified as the linked project via
`.vercel/project.json`, `vercel project inspect`, and the production alias
`https://www.mays-job-matcher.app`. The separate project
`maymilly/mays-jobsearch` exists but is not linked and has no environment
variables. **PROJECT TARGET: VERIFIED (mays-job-matcher).**

### Production evidence vs current baseline

| Evidence | Current finding |
|---|---|
| Previously recorded production deployment `6e7rcjrz0` | Not resolvable under the current project via `vercel inspect`; treat as historical/stale |
| Previous production deployment `2g7ge16s5` | Superseded by the 2026-11-08 deployment; its bundle had empty `commitSha`/`branch` |
| Current production deployment | `dpl_6DiPJxotbPSC8K5u8C8ZYkizTYdA` / `mays-job-matcher-g997tkrur-maymilly.vercel.app`, Ready, alias `www.mays-job-matcher.app` |
| Current production bundle identity | `version=2.2.0`, `env=production`, `commitSha=e5716f1`, `branch=feature/jm-ris-vercel-test-env-05-integration` |
| Production/Git match | **VERIFIED for this deployment** — footer build SHA `e5716f1` equals the deployment source commit |
| Existing live-consent evidence | Historical 2026-11-07 evidence; still not a substitute for an authenticated consent E2E |

The previous empty production build identity was an audit traceability gap.
The 2026-11-08 deployment closes it by passing `BUILD_COMMIT_SHA`/`BUILD_BRANCH`
at build time; no Vercel env or secret was changed.

### Current Production RIS configuration (names/targets only)

Present in Production: `RIS_APPLICATION_STORAGE_ENABLED`,
`RIS_CONSENT_SERVICE_ENABLED`, `RIS_CONSENT_NOTICE_VERSION`,
`RIS_API_BASE_URL`, `RIS_PARTNER_CREDENTIAL`, `RIS_COGNITO_ISSUER`,
`RIS_COGNITO_CLIENT_ID`, `RIS_TEST_USER_ALLOWLIST`,
`VITE_RIS_APPLICATION_STORAGE_ENABLED`, `VITE_RIS_CONSENT_UI_ENABLED`.
`RIS_CONSENT_NOTICE_STATE` is **not present**; the current BFF defaults it
to `DRAFT`, so new consent grants remain fail-closed until an approved
state is explicitly configured. `RIS_API_KEY` is currently in
Preview + Development, not Production. No values were read.

### Current Preview configuration

Present in Preview: `RIS_API_KEY` only (Secret). Missing:
`RIS_API_BASE_URL`, `RIS_PARTNER_CREDENTIAL`, `RIS_COGNITO_ISSUER`,
`RIS_COGNITO_CLIENT_ID`, `RIS_TEST_USER_ALLOWLIST`,
`RIS_APPLICATION_STORAGE_ENABLED`, `RIS_CONSENT_SERVICE_ENABLED`,
`RIS_CONSENT_NOTICE_VERSION`, `RIS_CONSENT_NOTICE_STATE`,
`VITE_RIS_APPLICATION_STORAGE_ENABLED`, `VITE_RIS_CONSENT_UI_ENABLED`,
`VITE_RIS_APPLICATION_MIGRATION_MOCK`.

`RIS_API_KEY` in Preview must not be treated as a valid partner credential
without operator confirmation. The BFF needs the base URL, issuer, client
and server-side allowlist; the current Preview is **not test-ready**.

### Current test user / allowlist

- `RIS_TEST_USER_ALLOWLIST` is present in Production but its value was not read.
- `RIS_TEST_USER_ALLOWLIST` is absent in Preview.
- No current test identity is confirmed. The earlier synthetic identity is
  not assumed; it was reported deleted after the prior E2E.
- The server-side allowlist code and fail-closed behavior remain verified by tests.
- **TEST USER: BLOCKED for Preview.** A current `<issuer>|<sub>` identity and
  an explicit Preview allowlist value are required before E2E.

### RIS partner contract

The repository contains only **PROPOSED** handoff contracts
(`MAYS-RIS-APPLICATION-PERSISTENCE-HANDOFF-V1.md`,
`JM-RIS-STORAGE-CONSENT-HANDOFF-V1.md`). No official published RIS partner
contract/OpenAPI or current provider attestation is present in this repository.
The BFF endpoints, auth headers and error mapping are verified locally, but
the official base URL, registered issuer/client binding, partner credential,
tenant/entitlement binding and consent notice approval remain provider
documentation gaps. **RIS API CONTRACT: PARTIAL.**

### Current tests

| Suite | Result |
|---|---|
| RIS BFF + consent + routing + boundary + config separation | **67/67 PASS** |
| Full suite, serialized | **1536 passed / 5 skipped** |
| `npm run build` | **PASS** |
| `node --check` all `api/**/*.mjs` | **PASS** |
| `git diff --check` | **PASS** |

No tests were disabled or timeouts raised.

### Concrete approval points before Preview E2E

1. Reconcile or explicitly abandon the diverged local `main`; do not merge
   automatically.
2. Confirm the target project remains `maymilly/mays-job-matcher`.
3. Obtain operator approval and set the missing Preview RIS variables.
4. Confirm the Preview `RIS_API_KEY` is the correct partner credential; do not
   read or print it.
5. Provide a current test identity and set `RIS_TEST_USER_ALLOWLIST` in Preview.
6. Obtain RIS partner/surface confirmation and the official contract reference.
7. Resolve the production build-identity gap for auditability.
8. Keep `RIS_APPLICATION_STORAGE_ENABLED` and `VITE_RIS_APPLICATION_STORAGE_ENABLED`
   OFF for the first smoke test; enable only after read/write/delete and
   consent checks.
9. Separate approval for push/deploy and E2E with synthetic data only.

### Continuation status

```text
GIT BASELINE:              DIVERGED (2 local-only / 70 remote-only)
PROJECT TARGET:            VERIFIED (mays-job-matcher)
PRODUCTION EVIDENCE:       VERIFIED for deployment dpl_6DiPJxotbPSC8K5u8C8ZYkizTYdA / e5716f1
PRODUCTION RIS CONFIG:     PRESENT / VALUES NOT READ
PREVIEW ENV:               BLOCKED
RIS API CONTRACT:          PARTIAL (provider documentation gap)
TEST USER:                 BLOCKED
SERVER-SIDE ALLOWLIST:     VERIFIED (code) / PRODUCTION CONFIGURED / PREVIEW MISSING
BFF SECURITY:              PASS
BOUNDARY TESTS:            PASS
REGRESSION:                PASS (1536/5 serialized)
PREVIEW DEPLOYMENT:        NOT AUTHORIZED
LIVE E2E:                  NOT EXECUTED
PRODUCTION STORAGE:        CONFIGURED / VALUE NOT READ
RIS CHANGES:               NONE
PUSH:                      NOT AUTHORIZED
```



### Final reconciliation — Git integration path

Local-only commits:

| Commit | Content | Integration decision |
|---|---|---|
| `5cee3ac` | env-based notice-state gate | **Superseded** by `origin/main` commits `324ad18` (live catalogue gate) and `b8074a0` (`APPROVED`/`ACTIVE`); do not reapply the old gate |
| `73aa572` | legal/privacy review package | **Preserve**; reapply as docs-only on an integration branch after review (files are absent on `origin/main`) |
| `1432b35` | this readiness report update | **Preserve**; reapply/update on the integration branch |

The local `5cee3ac` is not patch-equivalent to the remote implementation, but
it is functionally obsolete: `origin/main` now reads the live RIS notice
catalogue and accepts `APPROVED` or `ACTIVE`, whereas the local commit only
gates on a server env state. No local commit is deleted or rewritten.

Prepared lossless path (not executed):

```text
1. Keep local main 1432b35 reachable (archive branch/tag optional; no deletion).
2. After approval: git switch -c feature/jm-ris-vercel-test-env-05 origin/main
3. Reapply 73aa572 and 1432b35 as docs-only commits after conflict review.
4. Do not reapply 5cee3ac; retain it as superseded local history.
5. Run the relevant RIS/BFF tests and full regression on the integration branch.
6. No merge, rebase, push or deployment without separate approval.
```

This preserves every local commit while avoiding a 70-commit merge into the
diverged local main.

### Final reconciliation — production, contract, consent

- Production deployment `2g7ge16s5` is Ready and aliased, but its bundle has
  `commitSha=""` and `branch=""`; **no Git revision can be assigned**. The
  older `6e7rcjrz0` evidence is not resolvable. Production code revision and
  consent behavior are therefore **NOT CERTIFIED**.
- Production has the RIS connection variables, but `RIS_CONSENT_NOTICE_STATE`
  is absent. The current local BFF would default to `DRAFT`; the remote
  `origin/main` implementation uses a live RIS catalogue. Which implementation
  is deployed is not identifiable from the artifact, so the actual notice
  state is **NOT VERIFIED**.
- The actual RIS implementation/API specification was **not independently read**
  because `AGENTS.md` forbids RIS-repository access without a separate explicit
  mandate. The available `origin/main` jobsearch-side contract evidence
  describes `GET /v1/partner/me/consents?purpose=application-storage`, a
  top-level `catalog`, and `GRANTABLE_NOTICE_STATES={APPROVED,ACTIVE}`, but it is
  not a substitute for direct provider attestation. **RIS CONTRACT: PARTIAL /
  BOUNDARY-LIMITED.**
- Preview has only `RIS_API_KEY`; all other RIS connection, allowlist,
  consent/application flags and VITE flags are missing. The test identity is
  not confirmed. Preview E2E remains blocked.

### Final reconciliation status

```text
GIT BASELINE:              DIVERGED (3 local-only / 70 remote-only)
INTEGRATION PATH:          PREPARED — origin/main + docs-only reapply; 5cee3ac superseded
PROJECT TARGET:            VERIFIED (mays-job-matcher)
PRODUCTION EVIDENCE:       VERIFIED for deployment dpl_6DiPJxotbPSC8K5u8C8ZYkizTYdA / e5716f1
PRODUCTION CODE REVISION:  NOT CERTIFIED
PRODUCTION CONSENT STATE:  NOT VERIFIED (notice-state variable absent; live RIS not queried)
RIS API CONTRACT:          PARTIAL / BOUNDARY-LIMITED
PREVIEW ENV:               BLOCKED
TEST USER:                 BLOCKED
BFF SECURITY:              PASS
BOUNDARY TESTS:            PASS
REGRESSION:                PASS (1536/5 serialized)
PREVIEW DEPLOYMENT:        NOT AUTHORIZED
LIVE E2E:                  NOT EXECUTED
RIS CHANGES:               NONE
PUSH:                      NOT AUTHORIZED
```


## 1. Git-Baseline

| Element | Wert |
|---|---|
| Branch | `main` (integrated from `feature/jm-ris-testuser-allowlist-reconciliation-01`) |
| HEAD | `8e55ebd` (Fast-Forward `bef81b9..8e55ebd`) |
| Lokaler `main` | `8e55ebd` |
| `main` vs. `origin/main` | **13 ahead / 0 behind** (kein Push) |
| Working Tree | clean bis auf 4 bewusst untracked Dokumente |
| Uncommitted | keine tracked Änderungen |
| Merge/Push | nicht ausgeführt |

Der Branch enthält den serverseitigen Allowlist-Commit. Die vier untracked
Dokumente wurden nicht verändert, gelöscht oder committed.

---

## 2. Vercel-Projekt und Environment-Audit

Geprüft ausschließlich mit `vercel env ls`/`vercel project ls`; **keine
Secret-Werte gelesen, ausgegeben oder heruntergeladen**.

| Prüfung | Befund |
|---|---|
| Linked Project | `maymilly/mays-job-matcher` |
| Separates Projekt | `maymilly/mays-jobsearch` vorhanden, **keine Environment Variables** |
| Production URL des Linked Project | `https://www.mays-job-matcher.app` |
| Projektzuordnung | **PARTIAL** — Zielprojekt muss vor Preview-Test ausdrücklich bestätigt werden |
| `RIS_API_KEY` | vorhanden als Secret: **Production + Development**, **nicht Preview** |
| `RIS_PARTNER_CREDENTIAL` | **fehlt** |
| `RIS_API_BASE_URL` | **fehlt** |
| `RIS_COGNITO_ISSUER` | **fehlt** |
| `RIS_COGNITO_CLIENT_ID` | **fehlt** |
| `RIS_TEST_USER_ALLOWLIST` | **fehlt** |
| `RIS_APPLICATION_STORAGE_ENABLED` | **fehlt** → Default OFF |
| `VITE_RIS_APPLICATION_STORAGE_ENABLED` | **fehlt** → Default OFF |
| `VITE_RIS_APPLICATION_MIGRATION_MOCK` | **fehlt** → Default OFF |
| `RIS_API_TIMEOUT_MS` | **fehlt** → Code-Default 10000 ms |

### Ergebnis

`RIS_API_KEY` allein genügt nicht. Der BFF benötigt zusätzlich Base URL,
Cognito-Issuer, Client-ID, eine serverseitige Allowlist und den expliziten
Server-Flag. Der vorhandene Key liegt **nicht** in der Preview-Umgebung.
Die Preview-Umgebung ist daher **nicht testbereit**.

---

## 3. BFF-Konfigurationspfad

Vorhanden:
- `api/ris/applications.mjs`
- `api/_lib/ris/config.mjs`
- `api/_lib/ris/auth.mjs`
- `api/_lib/ris/client.mjs`
- `api/_lib/ris/map.mjs`
- `tests/api/ris-applications.test.mjs`
- `tests/api/ris-boundary.test.mjs`

Der Code:
- akzeptiert `RIS_PARTNER_CREDENTIAL` und die dokumentierten Aliase
  `RIS_API_KEY`/`RIS_API_CREDENTIAL` serverseitig;
- verlangt HTTPS für Base URL und Issuer;
- prüft JWT-Signatur über JWKS/RS256, Issuer, Client, `token_use=access`,
  `exp`, `nbf` und `sub`;
- prüft die Allowlist als **`issuer|sub`** nach der JWT-Verifikation;
- lehnt fehlende/leere Allowlist fail-closed mit `403 test_user_not_allowed` ab;
- sendet das Partner-Credential ausschließlich als `X-Api-Credential` aus dem
  Server-BFF;
- hält Feature-Flags standardmäßig OFF;
- hat kein Catch-all, keinen offenen Proxy und keine Client-Allowlist.

---

## 4. API-Vertrag

| Prüfpunkt | Bewertung |
|---|---|
| HTTPS-Basisadresse | Code erzwingt HTTPS; offizielle Basisadresse **nicht in Vercel konfiguriert**, Anbieterdokumentation in diesem Auftrag nicht verfügbar |
| Authentifizierung | Jobsearch-seitiger Vertrag: Cognito Access Token (RS256/JWKS) + `X-Api-Credential`; offizielle Partner-Attestation **nicht erneut verifiziert** |
| Cognito-Issuer/Client | Erwartet, aber in Vercel **nicht gesetzt** |
| Partner-Credential-Header | `X-Api-Credential`, serverseitig; Alias-Code vorhanden, echter separater Wert **nicht konfiguriert** |
| ApplicationV1-Endpunkte | List/Get/Create/Patch/Status/History/Cover-Letter/Export/Delete/Metrics im BFF vorhanden; nur Mock-/Contract-Tests, **kein Live-Nachweis** |
| Fehlercodes | 401/403/404/409/422/429/502/503 gemappt und getestet; Provider-Verhalten nicht live verifiziert |
| Datenvertrag | **PARTIAL** — u. a. Multi-Location/Multi-Source, Builder-CV, Timeline, Delete-Receipt und Server-Consent bleiben Einschränkungen |

**API CONTRACT: PARTIAL.** Fehlende offizielle Partner-Dokumentation
(Base-URL, registrierte Issuer/Client-Kombination, Credential-/Tenant-/
Entitlement-Bindung, veröffentlichte OpenAPI-Version) ist ausdrücklich als
**Anbieter-Dokumentationslücke** zu behandeln. Historische Jobsearch-Reports
mit RIS-internen Beobachtungen werden für diesen Auftrag **nicht** als
Vertragsbeweis verwendet.

---

## 5. Testbenutzer und Allowlist

| Prüfung | Ergebnis |
|---|---|
| Server-side Allowlist implementiert | **PASS** (Code + Tests) |
| Format `<issuer>|<sub>` | **PASS** |
| Fehlende/leere Allowlist | **PASS** fail-closed |
| Clientseitige Allowlist | **nicht vorhanden** |
| Aktueller Testbenutzer | **BLOCKED** — keine gültige, aktuell bestätigte Testidentität und kein Allowlist-Wert in Vercel |
| Synthetic Identity aus RIS-LIVE-E2E-04 | **nicht vorausgesetzt**; laut Bericht gelöscht |
| RIS-LIVE-E2E-04-Report im Jobsearch-Repo | **nicht vorhanden** — nur in diesem Readiness-Report referenziert; **nicht als verifizierte Evidence verwendet** |
| Allowlist-Wert in Vercel | **fehlt** |

**TEST USER: BLOCKED. SERVER-SIDE ALLOWLIST: VERIFIED (Code), NOT CONFIGURED (Vercel).**

---

## 6. Preview-Readiness-Checkliste

| # | Prüfung | Ergebnis |
|---|---|---|
| 1 | BFF deploymentfähig | Lokal build-/testfähig; Vercel-Deployment nicht verifiziert |
| 2 | Vercel-Projekt/Preview-Ziel | **PARTIAL** — Linked Project `mays-job-matcher`; separates `mays-jobsearch` ohne Env |
| 3 | Getesteter Git-Stand eindeutig | **PASS** lokal: `2382ab4` |
| 4 | Erforderliche Servervariablen vorhanden | **BLOCKED** — Base/Issuer/Client/Allowlist/Flags fehlen |
| 5 | Secrets serverseitig | **PASS** im Code; `RIS_API_KEY` ist Secret, kein `VITE_*` |
| 6 | Feature-Flags default OFF | **PASS** — fehlende Flags bedeuten OFF |
| 7 | Testbenutzer autorisierbar | **BLOCKED** — Allowlist/Testidentität fehlt |
| 8 | Veröffentlichter RIS-Vertrag | **PARTIAL** — Anbieter-Dokumentationslücke |
| 9 | Preview-Test ohne echte Bewerberdaten | Möglich nur mit synthetischen Daten und Freigaben; **nicht gestartet** |
| 10 | Fehlende Freigaben | Zielprojekt, Preview-Env-Setzung, Credential-Zuordnung, Testbenutzer, RIS-Surface/Partnerbindung, Push/Deploy, E2E |

---

## 7. Tests und Regression

| Prüfung | Ergebnis |
|---|---|
| BFF (`tests/api/ris-applications.test.mjs`) | **29 / 29 PASS** |
| Boundary (`tests/api/ris-boundary.test.mjs`) | **6 / 6 PASS** |
| BFF + Boundary gesamt | **35 / 35 PASS** |
| `node --check` aller `api/**/*.mjs` | **PASS** |
| `npm run build` | **PASS** |
| Vollsuite, seriell (`npx vitest run --maxWorkers=1`) | **1502 passed / 5 skipped** |
| Vollsuite, paralleler Default-Lauf | 2 unabhängige Timeout-Flakes in bestehenden UI-Tests; isolierte Wiederholung PASS |
| `git diff --check` | **PASS** |

Keine Tests deaktiviert, keine Timeouts erhöht. Die Flakes betreffen bestehende
UI-Tests außerhalb des RIS-BFF, nicht die Allowlist-/Boundary-Suite.

---

## 8. Freigabebedarf für Preview-E2E

1. **Zielprojekt bestätigen:** `maymilly/mays-job-matcher` oder separates
   `maymilly/mays-jobsearch` (letzteres hat keine Env).
2. **Preview-Environment setzen** (nur nach Betreiberfreigabe):
   `RIS_API_BASE_URL`, `RIS_COGNITO_ISSUER`, `RIS_COGNITO_CLIENT_ID`,
   `RIS_TEST_USER_ALLOWLIST`, `RIS_APPLICATION_STORAGE_ENABLED=false` zunächst,
   `VITE_RIS_APPLICATION_STORAGE_ENABLED=false` zunächst.
3. **`RIS_API_KEY` in Preview bereitstellen** bzw. bestätigen, dass der
   Production-Key für Preview verwendet werden darf. Keine neue
   Credential-Ausstellung in diesem Auftrag.
4. **Testbenutzer:** aktuelle `<issuer>|<sub>`-Identität bestätigen und
   serverseitig in die Allowlist aufnehmen; keine Werte in Git/Reports.
5. **RIS-Partnerbindung/Surface:** separat durch RIS bestätigen; keine
   RIS-Änderung durch Jobsearch.
6. **Push/Deploy:** separater Auftrag; Preview-Deployment ist **nicht
   autorisiert**.
7. **E2E-Daten:** ausschließlich synthetische Bewerbungen, Cleanup-Verfahren,
   keine produktiven Bewerberdaten.
8. **Storage-Flag:** erst nach erfolgreichem Read-/Write-/Delete-Test und
   separater Consent-/Rechtsfreigabe aktivieren.

---

## 9. Abschlussstatus

```text
JM-RIS-VERCEL-TEST-ENV-05

REPOSITORY: mays-jobsearch

GIT BASELINE:
  VERIFIED

EXISTING RIS_API_KEY:
  PRESENT (Production + Development; NOT Preview)

VERCEL PREVIEW ENV:
  BLOCKED

RIS API CONTRACT:
  PARTIAL

TEST USER:
  BLOCKED

SERVER-SIDE ALLOWLIST:
  VERIFIED (code) / NOT CONFIGURED (Vercel)

BFF SECURITY:
  PASS

BOUNDARY TESTS:
  PASS

REGRESSION:
  PASS (serialized; unrelated parallel timeout flake noted)

PREVIEW DEPLOYMENT:
  NOT AUTHORIZED

LIVE E2E:
  NOT EXECUTED

PRODUCTION STORAGE:
  DISABLED

RIS CHANGES:
  NONE

GIT COMMIT:
  8e55ebd (main; ff from reconciliation branch) + folgender Docs-Commit

PUSH:
  NOT AUTHORIZED
```

**HARD STOP.** Keine Vercel-Konfigurationsänderung, kein Push, kein Deployment,
keine RIS-/AWS-/Cognito-/CloudFront-/Terraform-Änderung, keine echten
RIS-Requests oder produktiven Bewerberdaten.
