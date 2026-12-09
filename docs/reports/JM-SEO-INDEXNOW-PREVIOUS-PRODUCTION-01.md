# JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01

**Status:** `IMPLEMENTED / VERIFIED LOCAL — READY FOR OWNER REVIEW`  
**Branch:** `fix/jm-seo-indexnow-previous-production-01`  
**Base Main:** `49e6ecbe23c9f0efeeec7bd445a9336aeda17f8f`  
**Base Version:** 2.12.0  
**Impact:** PATCH — 2.12.1 release candidate (package.json 2.12.1)

Keine erneute Live-IndexNow-Übermittlung, kein Main-Merge, kein
Production-Deployment, kein Tag, kein GitHub Release und keine zusätzliche
Abrechnung.

---

## DID / DONE / OPEN / BLOCKED

### DID

- Historischen Run `48254906381` und die Deployment-Historie untersucht.
- Ursache der neun-URL-Übermittlung belegt.
- Vorgängererkennung auf paginierte, deployment-id-genaue Auflösung umgestellt.
- Automatischen Initialfall entfernt; fehlende/mehrdeutige Evidenz fail-closed.
- Explizites manuelles `allow_initial`-Gate ergänzt.
- 20 Matrixfälle plus zusätzliche Identitäts-/Zeit-/Status-/Paginationstests ergänzt.
- Historischen 6-URL-Replay lokal erzeugt.
- Betriebsdokumentation aktualisiert.
- Report, Auditlog und Report-Index vorbereitet.

### DONE

| Element | Ergebnis |
|---|---|
| Root Cause | bestätigt: feste `per_page=50`/Status-`per_page=20`-Fenster |
| Vorgänger | `bf2da3e696b3b502690b3f229833e25d78217db0` |
| Aktuelle Erkennung | FOUND mit Deployment-ID `8403027205` |
| Automatischer Initialfall | entfernt |
| Fehlende Evidenz | BLOCKED, kein all-public Submit |
| Historischer Replay | 6 URLs, 0 Netzwerkaufrufe |
| Matrix | 20/20 PASS |
| Fokussierte SEO-Suite | 64/64 PASS |
| Build | PASS |
| `release:verify` | 5/5 PASS |
| Report-Index | ohne Drift |

### OPEN

- Unabhängiger Claude-Haiku-5.5-Review des Deltas.
- Draft PR und finale CI-Evidenz.
- Nächste automatische Live-Abnahme erst bei einem neuen qualifizierten
  Production-Deployment; kein Retry des 2.12.0-Releases.
- 2.12.1 ist als PATCH-Release-Kandidat vorbereitet; Release Approval
  pending, kein Merge/Deployment.

### BLOCKED

**Keine lokalen Implementierungsblocker.**

---

## ROOT_CAUSE

Bestätigte Ursache, keine bloße Hypothese:

```text
scripts/seo/previous-production-sha.mjs (vorher)
  deployments?per_page=50          # keine Pagination
  deployments/<id>/statuses?per_page=20
```

Der Vorgänger `bf2da3e6` lag außerhalb dieses festen Fensters. Im B06-Kontext
war er nicht in den ersten 50 Deployments enthalten; eine spätere Prüfung nach
weiteren Deployments zeigt das Produktions-Paar auf Position **69/70**. Die
exakte damalige Position ist für die Schlussfolgerung nicht erforderlich. Der
Workflow erhielt deshalb keinen Vorgänger, setzte
`INITIAL: true`, erzeugte `changed.txt` leer und rief mit `--all-public` alle
neun öffentlichen URLs auf.

Der alte Resolver liefert gegen die heutige Historie weiterhin:

```text
exit=0
stdout_bytes=0
```

Es gab keinen API-/Berechtigungsfehler. Die Ursache war die fehlende
Pagination und die fehlende deployment-spezifische Identität.

## HISTORICAL_EVIDENCE

| Evidenz | Wert |
|---|---|
| Workflow-Run | `48254906381` |
| Event | `deployment_status` |
| Deployment-SHA | `49e6ecbe23c9f0efeeec7bd445a9336aeda17f8f` |
| Matcher-Deployment-ID | `8403027205` |
| Vorherige Production | `bf2da3e696b3b502690b3f229833e25d78217db0` |
| Workflow-Log | `INITIAL: true` |
| Changed files | leer |
| Submission | `HTTP 200: accepted` |
| Tatsächlich | neun öffentliche URLs |
| Erwartet | sechs URLs |
| Manuelle Übermittlung | keine |

Der Initialfall war kein Nachweis eines erstmaligen Deployments. Die
Vorgänger-Deployments und erfolgreichen Status waren vorhanden, aber außerhalb
des abgefragten Fensters.

Evidenzdateien:

- [root-cause.txt](assets/JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01/root-cause.txt)
- [old-resolver-result.txt](assets/JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01/old-resolver-result.txt)
- [resolver-after.json](assets/JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01/resolver-after.json)
- [historical-run.txt](assets/JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01/historical-run.txt)

## EXTERNAL ACCEPTANCE EVIDENCE

Owner observation from Bing Webmaster Tools:

- Datum: **09.12.2026**
- Uhrzeit: **08:47 MEZ**
- Neun übermittelte öffentliche URLs sichtbar
- Quelle: **Self**
- Übereinstimmung mit Workflow `48254906381`
- Keine bestätigte Indexierung
- Screenshot: **nicht verfügbar**; daher Owner-Beobachtung, kein Screenshot-Nachweis

Die Beobachtung bestätigt die neun-URL-Abweichung, nicht eine tatsächliche
Indexierung. Es wird keine erneute Übermittlung ausgelöst.

## TEMPORAL CONTRACT

Ein Vorgänger ist nur gültig, wenn:

- sein erfolgreicher Status **vor dem `created_at` des aktuellen Deployments**
  eingetreten ist,
- sein Status einen verwertbaren Zeitstempel besitzt,
- sein Produktions-Environment exakt `Production – mays-job-matcher` ist,
- seine Deployment-ID nicht die aktuelle ist,
- keine zwei unterschiedlichen SHAs denselben Produktions-Zeitstempel haben.

Gleiche Success-Zeit wie das aktuelle Deployment oder unterschiedliche SHAs
mit identischem Created-at führen zu `AMBIGUOUS_ORDER`; fehlende bzw. gemischt
getimte/untimed Success-Zeit führt zu `STATUS_TIME_MISSING` und damit zu
BLOCKED. Ein früher erstelltes Deployment, das erst nach dem aktuellen
Deployment erfolgreich wurde, wird übersprungen und ist kein Vorgänger.
Technische Redeployments desselben SHA werden nicht als neuer Inhaltsstand
behandelt; ein leerer Diff bleibt SKIPPED.

## SUBMISSION MARKERS

Der Workflow schreibt `indexnow-result.json` und setzt den
`.indexnow-submitted/stamp` nur, wenn der IndexNow-Lauf tatsächlich
`accepted=true` meldet. Ein fehlender Diff, manueller Dry-Run, HTTP-Fehler oder
nicht akzeptierter Lauf erzeugt keinen Erfolgsmarker. Der Per-SHA-Cache bleibt
als Duplikatschutz erhalten.

## PREVIOUS_PRODUCTION_DETECTION

Die neue Auflösung:

1. akzeptiert ausschließlich `Production – mays-job-matcher`,
2. schließt Preview- und `mays-jobsearch`-Production-Deployments aus,
3. identifiziert das aktuelle Deployment über ID, SHA und Event-Zeit,
4. liest Deployment- und Statusseiten kontrolliert mit Pagination,
5. scannt von neu nach alt und stoppt beim ersten gültigen erfolgreichen
   Vorgänger,
6. berücksichtigt nur Deployments, die zeitlich/id-mäßig vor dem aktuellen
   liegen,
7. akzeptiert historisch erfolgreiche, später inaktive Deployments,
8. erkennt technische Redeployments desselben SHA,
9. verlangt einen validen Vorgänger-Commit im Checkout,
10. bricht bei API-, Berechtigungs-, Pagination- oder Identitätsproblemen ab.

Die Auflösung für den historischen Lauf liefert:

```json
{
  "status": "FOUND",
  "sha": "bf2da3e696b3b502690b3f229833e25d78217db0",
  "deploymentId": "8403027205",
  "previousDeploymentId": "8374742987",
  "createdAt": "2026-12-09T07:46:47Z",
  "previousCreatedAt": "2026-12-08T09:54:38Z"
}
```

## FAIL_CLOSED

| Zustand | Verhalten |
|---|---|
| Gültiger Vorgänger | inkrementeller Diff |
| Keine relevanten Änderungen | SKIPPED |
| Redeployment ohne Inhaltsänderung | SKIPPED |
| Bereits übermittelter SHA | Cache/Marker SKIPPED |
| API-Evidenz unvollständig | BLOCKED |
| Vorgänger-Commit fehlt | BLOCKED |
| Mehrdeutige/fehlende Historie | BLOCKED |
| Pagination-Limit | BLOCKED |
| Nachweislich erstmalig | nur explizites manuelles `allow_initial` |

Der automatische `deployment_status`-Pfad kann keinen `INITIAL`-Zustand mehr
erzeugen. Fehlt der Vorgänger, bricht der Workflow mit BLOCKED ab; es gibt
keine automatische Reparaturübermittlung für 2.12.0.

Manueller Dry-Run und explizite Initialfreigabe bleiben erhalten.

## DUPLICATE_PROTECTION

- Akzeptierte Semantik: Jeder historische `success`-Status zählt; ein später
  inaktives oder zurückgerolltes Deployment bleibt damit als Vorgänger zulässig
  (bewusste P06-Entscheidung).
- Per-Deployment-SHA-Cache und `.indexnow-submitted/stamp` bleiben erhalten.
- Technisches Redeployment desselben SHA: leerer Diff → SKIPPED.
- Unterschiedliche SHAs ohne öffentliche Inhaltsänderung: leerer Diff → keine
  URLs.
- Fehlgeschlagene/übersprungene Submissions werden nicht als erfolgreich
  übermittelt behandelt.
- Bekannte Grenzen: Cache ist nicht unbegrenzt haltbar; manuelle Wiederholungen
  können erneut senden; IndexNow liefert keine Exactly-once- oder
  Indexierungsgarantie.

## ACCEPTANCE_MATRIX

| ID | Testfall | Ergebnis |
|---|---|---|
| SEO-P01 | Historischer Release 2.12.0 | 6 URLs PASS |
| SEO-P02 | >50 Preview-Deployments | Vorgänger gefunden PASS |
| SEO-P03 | Mehrseitige Status-Historie | korrekt PASS |
| SEO-P04 | Alternatives Vercel-Projekt | ausgeschlossen PASS |
| SEO-P05 | Fehlgeschlagenes Deployment | kein Vorgänger PASS |
| SEO-P06 | Später inaktiv, historisch erfolgreich | zulässig PASS |
| SEO-P07 | Zukünftiges Deployment | ausgeschlossen PASS |
| SEO-P08 | Gleiches SHA/Redeployment | erkannt PASS |
| SEO-P09 | Fehlender Vorgänger | BLOCKED/NONE PASS |
| SEO-P10 | API-Fehler/Berechtigung | BLOCKED PASS |
| SEO-P11 | Vorgänger-Commit fehlt | Workflow BLOCKED — static contract PASS |
| SEO-P12 | Nur private Änderungen | 0 URLs PASS |
| SEO-P13 | Nur Dokumentation | 0 URLs PASS |
| SEO-P14 | Eine Produktseite | genau eine URL PASS |
| SEO-P15 | Gemeinsame CSS | fünf Produkt-URLs PASS |
| SEO-P16 | Wiederholtes Event | Cache/Marker — static contract PASS |
| SEO-P17 | INDEXNOW_ENABLED=false | keine Automatik — static contract PASS |
| SEO-P18 | Abweichender Live-SHA | BLOCKED PASS |
| SEO-P19 | Ungültige Key-/Sitemap-Evidenz | BLOCKED PASS |
| SEO-P20 | HTTP 200/202/4xx/5xx | korrekt PASS |

Zusätzlich getestet: falsche Current-ID, Event-Zeit-Mismatch, fehlender
Current-Status und Pagination-Limit.

## HISTORICAL_REPLAY

Range:

`bf2da3e696b3b502690b3f229833e25d78217db0` → `49e6ecbe23c9f0efeeec7bd445a9336aeda17f8f`

Ergebnis: **6 URLs, 0 IndexNow-Netzwerkaufrufe**.

Erwartet und erhalten:

```text
https://www.mays-job-matcher.app/
https://www.mays-job-matcher.app/ki-jobsuche
https://www.mays-job-matcher.app/job-matching
https://www.mays-job-matcher.app/bewerbungsverwaltung
https://www.mays-job-matcher.app/lebenslauf-analyse
https://www.mays-job-matcher.app/ats-analyse
```

Ausgeschlossen:

```text
https://www.mays-job-matcher.app/datenschutz
https://www.mays-job-matcher.app/impressum
https://www.mays-job-matcher.app/datenschutzprinzipien
```

Private/sitzungsbasierte Routen bleiben ausgeschlossen.

Evidenz:

- [historical-changed.txt](assets/JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01/historical-changed.txt)
- [replay-urls.txt](assets/JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01/replay-urls.txt)
- [replay-summary.txt](assets/JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01/replay-summary.txt)

## TESTS / BUILD / REVIEW

- `npx vitest run tests/seo --maxWorkers=1`: **64/64 PASS**.
- Akzeptanzmatrix: **20/20 PASS** (Verhaltensfälle plus klar markierte
  statische Workflow-Verträge für P11/P16/P17).
- Submission-Marker: Workflow-Vertrag statisch; die zugrunde liegenden
  HTTP-Statuspfade (200/202/4xx/5xx, Dry-Run) sind verhaltensgeprüft.
- Zusätzliche Grenzfälle für Success-Zeit, überlappende Zeitstempel,
  fehlende Statuszeit, Submission-Marker und technisches Redeployment: PASS.
- P01 liest zusätzlich den echten Replay-Datei-Diff aus
  `historical-changed.txt`.
- `node --check scripts/seo/previous-production-sha.mjs`: PASS.
- YAML parse of workflow: PASS.
- `npm run build`: PASS.
- `release:verify`: 5/5 PASS.
- Report-Index: PASS, kein Drift.
- `git diff --check`: PASS.
- Independent Claude-Haiku-5.5-Review: **PASS WITH FIXES** (Session
  `ses_da5868a50ffeXuReZfyyfKAYtS`); F-01, F-02, F-03 und F-05 wurden
  eingearbeitet, F-04 als akzeptierte Semantik dokumentiert.

Keine vollständige Marketing-/Produktseitenanalyse wiederholt. Die
B06-/B07-Produktions- und Release-Evidenz wurde wiederverwendet.

## MODEL / SESSION / BILLING

- Commander: `opencode-go/deepseek-v4.1-flash`.
- Native Commander-Session; keine Managed-Ausführung behauptet.
- Review: Claude Haiku 5.5, Session in der Abschlussmeldung.
- `PROFILE=MAYS-OPENCODE-GO`, `SUBSCRIPTION=OpenCode Go Plus`.
- `ALLOW_EXTRA_BILLING=false`; keine zusätzlichen Modellkosten.
- Keine neue Infrastruktur, keine Dependencies, keine RIS-/AWS-/Terraform-/
  Cognito-/Tracking-Änderung.

## HEAD / REMOTE_HEAD / DRAFT_PR / CI

- Branch: `fix/jm-seo-indexnow-previous-production-01`.
- Base: `49e6ecbe`.
- Erster signierter Commit: `a738122f13d2c111db48dc9fc798ffb85dc58893`.
- Draft PR: [#127](https://github.com/maynowak/mays-jobsearch/pull/127).
- Finaler HEAD, Remote-HEAD und CI-Run-IDs werden nach den zwei
  Index-/Dokumentations-Commits in der Abschlussmeldung dokumentiert.
- Draft-PR wird nicht gemerged.

## RELEASE_IMPACT

- **PATCH**; Zielstand **2.12.1**.
- Release-Artefakte: Version/Lockfile 2.12.1, Changelog, Notes, Ledger,
  Release-Candidate-Report, Auditlog und Report-Index.
- Kein Release-Approval, kein Main-Merge, kein Tag, kein Production-Deployment.
- Der PATCH erwartet automatisch **0 öffentliche URLs**; historischer
  2.12.0-Replay bleibt 6 URLs.

## LIVE_ACCEPTANCE_READINESS

Bereit für einen späteren qualifizierten Production-Lauf:

- gültiger Vorgänger muss auflösbar sein,
- Current-Deployment muss per ID/SHA/Zeit passen,
- Vorgänger-Commit muss im Checkout vorhanden sein,
- API-/Pagination-Evidenz muss vollständig sein,
- Diff muss sechs erwartete URLs ergeben,
- automatischer Lauf darf keine neun-URL-Initialübermittlung auslösen.

Der 2.12.0-Release wird **nicht** repariert oder erneut übermittelt.
Tatsächliche Indexierung bleibt **NOT VERIFIED**.

**FINAL STOP — INDEXNOW PREVIOUS PRODUCTION DETECTION HARDENED — INCREMENTAL REPLAY VERIFIED — READY FOR OWNER REVIEW**
