# REL-2026-12-09-2-12-1 — IndexNow Predecessor Hardening (PATCH)

**Status:** `OWNER PATCH PREPARATION APPROVED — RELEASE APPROVAL PENDING`  
**Version:** 2.12.1 · **Base:** 2.12.0 (`49e6ecbe`) · **Impact:** PATCH  
**PR:** #127 · **Source:** `3c841b8f550ea806d484eaff299b2ff8ff6919ec`  
**Branch:** `fix/jm-seo-indexnow-previous-production-01`  
**Datum:** 2026-12-09

Kein Main-Merge, kein Production-Deployment, kein Tag, kein GitHub Release und
keine Live-IndexNow-Übermittlung in dieser Release-Vorbereitung.

## 1. Release-Inhalt

- Paginierte Vorgängererkennung für den matcher-Production-Deployment.
- Current-Deployment-Identität über Deployment-ID, SHA und Event-Zeit.
- Ausschluss von Previews, `mays-jobsearch`-Production, fehlgeschlagenen,
  zukünftigen und zeitlich überlappenden/mehrdeutigen Deployments.
- Success-Zeit muss vor dem aktuellen Deployment liegen.
- Fehlende Statuszeit, API-/Paginationfehler und fehlender Vorgänger-Commit
  führen fail-closed zu BLOCKED.
- Automatischer all-public-Initialfall entfernt; explizites manuelles
  `allow_initial` bleibt.
- Submission-Marker nur bei tatsächlich `accepted=true`; Dry-Run, leerer Diff
  und Fehler erzeugen keinen Erfolgsmarker.
- Keine neuen Produktseiten, keine Public-CSS-Änderung und keine
  Anwendungslogikänderung.

## 2. External Acceptance Evidence

Owner-Beobachtung aus Bing Webmaster Tools:

- Datum: **09.12.2026**
- Uhrzeit: **08:47 MEZ**
- Neun übermittelte öffentliche URLs sichtbar
- Quelle: **Self**
- Übereinstimmung mit Run `48254906381`
- Keine bestätigte Indexierung
- Screenshot nicht verfügbar; daher Owner-Beobachtung, kein Screenshot-Nachweis

## 3. Temporal Contract

Der Vorgänger muss vor dem `created_at` des aktuellen Deployments erfolgreich
gewesen sein. Ein früher erstelltes, aber erst nach dem aktuellen Deployment
erfolgreich gewordenes Deployment ist kein Vorgänger. Gleichzeitige
unterschiedliche SHAs, gleiche Success-Zeit und fehlende Statuszeit werden
BLOCKED. Die Semantik ist in
`docs/reports/JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01.md` dokumentiert.

## 4. Release-Artefakte

- `package.json` und beide `package-lock.json`-Felder: **2.12.1**
- `docs/CHANGELOG.md`: PATCH-Release-Candidate mit PR #127
- `release-notes/2.12.1.md`
- `docs/release-management/RELEASES.json`: `rel-2026-12-09-2-12-1`
- dieser Release-Candidate-Report
- `docs/AI_AUDITLOG.md`
- Report-Index
- Build-Metadaten aus `package.json`/`buildInfo.ts`

## 5. Quality Gates

| Gate | Ergebnis |
|---|---|
| SEO-Suite | 64/64 PASS |
| Acceptance-Matrix | 20/20 PASS |
| Historischer Replay | 6 URLs, 0 Netzwerkaufrufe |
| Workflow-YAML | PASS |
| Build | PASS |
| `release:verify` | 5/5 PASS |
| Report-Index | PASS, kein Drift |
| PR #127 CodeQL | finaler HEAD pending/verifiziert |
| Release Classification | finaler HEAD pending/verifiziert |
| Vercel-Previews | finaler HEAD pending/verifiziert |

Finaler HEAD und CI-Run-IDs werden im PR und in der Abschlussmeldung
dokumentiert. Keine vollständige automatische Live-Abnahme wird behauptet.

## 6. IndexNow PATCH Scope

Der PATCH ändert ausschließlich SEO-Skripte, Workflow, Tests und Dokumentation;
keine öffentlichen Produktseiten oder gemeinsames Public-CSS. Die erwartete
automatische URL-Menge nach einem späteren Production-Deployment ist daher
**0 URLs** (SKIPPED). Der historische 2.12.0-Replay bleibt separat bei sechs
URLs. Lokale Evidenz:
`docs/reports/assets/JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01/patch-expected-urls.json`.

`INDEXNOW_ENABLED=true` bleibt unverändert. Keine manuelle oder automatische
Live-Übermittlung in dieser Vorbereitung.

## 7. Roadmap

Unverändert:

- 2.13.0 — Sequential Application Workflow
- 2.14.0 — Career Dashboard
- 2.15.0 — Personal Career Knowledge

## 8. Freigabe / Ausführung

Release Approval bleibt pending. Nach separater Freigabe:

1. PR #127 aus Draft holen und Required Checks bestätigen.
2. Regulären Merge mit Historie durchführen.
3. Main-/Production-Abnahme gemäß B06 durchführen.
4. PATCH-Deployment beobachten; wegen fehlender Public-Änderungen wird
   automatisch keine IndexNow-URL erwartet.
5. Tag/GitHub Release erst nach gesonderter B07-Freigabe.

Kein Force-Push, Rebase, Branch-Löschen, RIS-/AWS-/Terraform-/Cognito-Eingriff.

**Release Notes:** `release-notes/2.12.1.md`  
**Report-Index:** `docs/release-management/REPORT_INDEX.md`

**FINAL STOP — INDEXNOW HARDENING 2.12.1 — READY FOR CONTROLLED PATCH RELEASE**
