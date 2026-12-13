# JM-SEO-SECURITY-INDEXNOW-01 — CodeQL Alert #129

**Status:** REMEDIATED LOCALLY — CODEQL RE-RUN PENDING
**Alert:** #129 · `js/http-to-file-access` · MEDIUM · `scripts/seo/indexnow.mjs`
**Branch:** `feature/jm-seo-security-indexnow-01` · **Basis:** main `39b1335a` (2.14.0)
**Release impact:** PATCH candidate; target `2.14.1` (not applied)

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

## 3. Verifikation

| Prüfung | Ergebnis |
|---|---|
| Neue Security-Tests | **15/15 PASS** (Status 200/202/99/600/NaN, Schema, Traversal, Symlink, Allowlist) |
| Fokussierte IndexNow-/Workflow-/Validator-Tests | **77/77 PASS** |
| Build | **PASS** |
| `release:verify` | **6/6 PASS** |
| `audit:check` | **PASS** |
| IndexNow-Verträge | 200/202-Klassifikation, Dry-Run, Duplicate-/Previous-Production, Workflow-Result-File erhalten |
| Production-Validator | unverändert; keine Live-Submission |
| CodeQL | **Re-Run auf PR/Branch ausstehend** |

## 4. Grenzen

- Keine Alert-Unterdrückung/Dismiss, keine Live-Submission, keine Deaktivierung der Automatisierung, keine Marketing-/Career-Änderung.
- Alert #129 auf `main` bleibt offen, bis der Fix separat gemerged ist; der Branch muss analyze-seitig ohne neuen Alert bestätigt werden.
- Kein Main-Merge, Release, Tag oder Deployment.
