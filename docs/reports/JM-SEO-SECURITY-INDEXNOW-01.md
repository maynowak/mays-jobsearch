# JM-SEO-SECURITY-INDEXNOW-01 — CodeQL Alert #129

**Status:** REMEDIATED — CODEQL PR CLEAN — MAIN ALERT OPEN PENDING MERGE — INDEPENDENT REVIEW PASS
**Alert:** #129 · `js/http-to-file-access` · MEDIUM · `scripts/seo/indexnow.mjs`
**Branch:** `feature/jm-seo-security-indexnow-01` · **Basis:** main `12bd42bb` (2.14.3)
**Release impact:** PATCH candidate; target `2.14.4` (not applied)

## 1. Taint-Trace

- **Quelle:** `fetchImpl(INDEXNOW_ENDPOINT, …)` liefert eine HTTP-Response.
- **Fluss:** `response.status` → `runIndexNow`-Ergebnis → `result.status` → `writeFileSync` des Result-Files (Alert-Zeilen 290–296).
- **Sink:** ungeprüfte Netzwerkdaten im persistierten `indexnow-result.json`.
- **Sekundärbefunde:** frei wählbarer `--result-file`-Pfad (Traversal/Symlink) und Changed-File-Mapping, dessen Pfade über URL-Normalisierung (`../`) auf erlaubte Routen kollabieren konnten.

## 2. Remediation

### HTTP-Status
- Der Status wird am Netzwerkrand mit `Number(...)` validiert: ganzzahlig und **100–599**; andernfalls fail-closed.
- Ergebnisstatus wird in feste Klassen (`accepted` = 200, `processing` = 202, sonst `not_accepted`) überführt.
- Das Persistenzschema enthält **keinen rohen HTTP-Status**: nur `200`/`202`/`0` aus der festen Klasse, boolesche Flags, allowlistete URLs und den konstanten `indexingStatus: "not verified"`.

### Result-File-Pfad
- Nur ein direkter Dateiname im Repository-Root ist erlaubt (keine absoluten Pfade, `..`, Unterverzeichnisse oder Nullbytes).
- Root wird per `realpath` aufgelöst; existierende Symlinks werden abgelehnt.
- Schreiben mit `O_NOFOLLOW`, Modus `0600`, festem Schema.

### URL-Allowlist
- Explizite `--url`-Werte, `--all-public` und **alle** aus Changed Files gemappten URLs werden vor Payload/Netzwerk gegen die kanonische Public-Allowlist geprüft.
- Changed-File-Pfade mit `.`/`..`/leeren Segmenten werden fail-closed abgelehnt; URL-Normalisierung kann keine privaten/ungültigen Pfade mehr zu `/` machen.
- `buildPayload` validiert seine URL-Liste zusätzlich.
- Exakt-kanonische Textform ist Pflicht: uppercase Host, expliziter `:443` und `%2e%2e` werden abgelehnt, obwohl WHATWG sie normalisieren würde.

## 3. Verifikation

| Prüfung | Ergebnis |
|---|---|
| Neue Security-Tests | **16/16 PASS** (Status 200/202/99/600/NaN, Schema, Traversal, Symlink, exakt-kanonische Allowlist) |
| Fokussierte IndexNow-/Workflow-/Validator-Tests | **78/78 PASS** |
| Build | **PASS** |
| `release:verify` | **6/6 PASS** |
| `audit:check` | **PASS** |
| IndexNow-Verträge | 200/202-Klassifikation, Dry-Run, Duplicate-/Previous-Production, Workflow-Result-File erhalten |
| Production-Validator | unverändert; keine Live-Submission |
| CodeQL PR #153 | **PASS**, 0 offene PR-Alerts |
| CodeQL Main #129 | **OFFEN** bis zum Merge; keine Dismissal/Unterdrückung |
| Independent Review | **PASS** durch Claude Haiku 5.5 |

## 4. Grenzen

- Keine Alert-Unterdrückung/Dismiss, keine Live-Submission, keine Deaktivierung der Automatisierung, keine Marketing-/Career-Änderung.
- Alert #129 auf `main` bleibt offen, bis der Fix separat gemerged ist; der PR-Branch ist analyze-seitig ohne neue Alerts bestätigt. Keine Dismissal.
- Der persistierte Status für nicht akzeptierte Antworten ist bewusst `0` statt des rohen HTTP-Codes.
- Kein Main-Merge, Release, Tag oder Deployment.

## 5. Post-Merge Addendum — 2026-12-15 (historische Evidenz unverändert)

Der oben dokumentierte Stand („MAIN ALERT OPEN PENDING MERGE“, keine Dismissal) bleibt als
historische Evidenz erhalten. Nach regulärem Merge von PR #153 auf Owner-Freigabe:

| Prüfung | Ergebnis |
|---|---|
| PR #153 | **MERGED** regulär (kein Squash/Rebase) |
| Merge-Commit / Main | `24c2cd3c31ef564eb77da3493d2b5e7167ba2fb0` (Eltern `12bd42bb` + `5df18499`) |
| Merge-Signatur | **verified** |
| Main-CodeQL | **PASS** |
| Alert #129 auf Main | **`state=fixed`**, **`dismissed_at=null`** — automatische CodeQL-Closure, **keine** manuelle Dismissal/Unterdrückung |
| Main-Build / Regressionstests | Build **PASS**, `tests/seo` **101/101**, Security-Suite **16/16** |
| Main `release:verify` / Audit | **6/6 PASS**, `audit:check` **PASS** |
| Production Jobsearch + Matcher | **2.14.3**, Footer `main · 24c2cd3`, beide automatischen Deployments erfolgreich |
| Production-SEO-Gates | **19/19 PASS** |
| IndexNow-Automatik | **0 geänderte öffentliche URLs → 0 Submissions**; keine manuelle Live-Submission |
| Version / Tag | **2.14.3 / unverändert** (2.14.4 nur Kandidat) |

Quelle: read-only GitHub-/Production-Verifikation vom 2026-12-15 (Merge-Commit-API, CodeQL-Main-Lauf,
Alert-API, beide Production-Deployments, Production-SEO-Validator, IndexNow-Workflow-Log). Die
ursprüngliche Evidenz in Abschnitt 1–4 bleibt unverändert.
