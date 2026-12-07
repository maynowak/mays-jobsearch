# XREPO-JM-RIS-CONSENT-RESTORE-01

**Status:** `IMPLEMENTATION READY — LIVE ACCEPTANCE PENDING (AUTHORIZED IDENTITY REQUIRED)`
**Task:** `MAYS-XR-CONSENT-RESTORE-001` (MAYS-XREPO-V1)
**Datum:** 2026-12-07

Kein Main-Merge, kein Deployment, keine RIS-/AWS-/Terraform-/Cognito-/CloudFront-
Änderung, keine neuen Consent-Texte oder Consent-Gates, keine echten
Bewerberdaten.

---

## 1. Ergebnis

Das Fehlerbild „Datenschutz & Datenspeicherung — Status nicht verfügbar“ ist
**kein Beleg für eine überschriebene Consent-Funktion**. Der Jobsearch-Consent-
Handler ist seit 2026-11-08 unverändert; die Consent-UI wurde zuletzt
2026-12-04 geändert, ohne den Statusabruf-Vertrag zu ändern. In diesem Task
wurde kein Jobsearch-Produktcode geändert. Die live betriebene RIS-Version
enthält den vollständigen, freigegebenen Consent-Vertrag.

Der Zustand „nicht verfügbar“ ist der generische Fehlerzustand des Clients für
eine fehlgeschlagene Statusabfrage (`401`, `403`, `5xx`, Timeout); ein
serverseitig bereits `GRANTED` gespeicherter Status bleibt davon unberührt.
Im Beobachtungsfenster zeigte RIS ausschließlich 4 fehlgeschlagene Requests, alle
als Lambda-Throttles bei ausgeschöpfter Account-Concurrency (Quota 10).

Zusätzlich: `https://mays-jobsearch.vercel.app` ist ein Stub-Deployment ohne
RIS-Variablen und antwortet mit `503 consent_disabled`. Dort ist kein
Live-Consent-Status verfügbar.

## 2. Jobsearch-Evidenz (read-only)

| Prüfung | Ergebnis |
|---|---|
| `GET /api/ris/consents` auf `www.mays-job-matcher.app` | `401 unauthenticated` — BFF aktiv |
| `GET /api/ris/cv-consents`, `/search-profile-consents` | `401` — BFF aktiv |
| `RIS_CONSENT_TEXT_VERSION` (Production, nicht sensibel) | `application-storage-consent-2026-11-07-v4` |
| `RIS_CONSENT_TEXT_STATE` | `APPROVED` |
| `VITE_RIS_CONSENT_UI_ENABLED` | `true` |
| `GET /api/ris/consents` auf `mays-jobsearch.vercel.app` | `503 consent_disabled` (Stub ohne RIS-Env) |
| `api/_lib/ris/consentsHandler.mjs` | unverändert seit 2026-11-08 |
| Fokussierte Consent-Tests | **73 PASS** |
| Volle Serie | **2716 PASS / 5 skipped** |
| Build | **PASS** |

Die RIS-Gegenstelle bestätigte: 3 genehmigte Zwecke, Art.-9-/Text-Nachweis,
Consent-/Erasure-Routen, 0 HTTP-4xx, 4 HTTP-5xx = Throttles bei
`ConcurrentExecutions` 10 (Account-Quota 10).

## 3. Änderungen

**Keine Produktcodeänderung.** Solange kein authentifizierter
Reproduktionsnachweis vorliegt, wäre ein Retry-/Timeout-Patch eine
spekulative Änderung. Der Branch enthält ausschließlich diesen Bericht und den
Auditlog-Eintrag.

## 4. Tests

| Prüfung | Ergebnis |
|---|---|
| API/UI/Display Consent fokussiert | **73 PASS** |
| Volle Vitest-Serie (`--maxWorkers=2`) | **2716 PASS / 5 skipped** |
| `npm run build` | **PASS** |
| Authentifizierte Live-E2E | **BLOCKED** — keine autorisierte Testidentität |

## 5. XREPO

- Task-ID: `MAYS-XR-CONSENT-RESTORE-001`
- Jobsearch-Issue: `#110`
- RIS-Issue: `#22`
- Sequenz: `REQUESTED` (1) → `ACCEPTED` (2) → `IMPLEMENTING` (3) →
  `IMPLEMENTATION_READY` (4). Alle Events wurden vom Empfänger angewandt;
  keine manuellen Marker, keine parallelen Dispatches.

## 6. AGENTS / WORKTREE / GIT

- Commander/Analyse/Tests: **DeepSeek V4.1 Flash 1017** (`opencode-go` /
  `deepseek-v4.1-flash`); keine separaten Subagenten-Sessions.
- Worktree: `worktrees/jobsearch-consent-restore-01`
- Branch: `feature/xrepo-jm-consent-restore-01`
- Basis: `origin/main` `994e5881` (gepullt im isolierten Worktree)
- Kein Force-Push, kein Rebase, keine Branch-Löschung, kein Main-Merge.

## 7. NEXT

1. Autorisierte Testidentität für den authentifizierten Live-Lauf bereitstellen
   (Grant → Reload → Withdraw → Regrant, CV-/Search-Profile-Consent).
2. Kapazität entscheiden: Account-Concurrency-Quota erhöhen oder parallele
   RIS-Aufrufe drosseln/retryen (Owner-/AWS-Freigabe erforderlich).
3. `mays-jobsearch.vercel.app` konfigurieren oder als Stub abkündigen.

**Keine Live-Erfolgsmeldung ohne autorisierte Evidenz.**
