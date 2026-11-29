# JM-SEC-CODEQL-MAIN-REMEDIATION-01 — Abschlussbericht zu den 21 offenen Main-Alerts

**Erstellt:** 2026-11-29
**Repository:** `maynowak/mays-jobsearch`
**Branch:** `feature/jm-sec-codeql-main-remediation-01`
**Basis:** `origin/main` `66cf5b38650d15ecab2046275a247989a8cb55ba`
**Merge:** PR [#87](https://github.com/maynowak/mays-jobsearch/pull/87) `MERGED` am `2026-11-29T19:02:23Z`, Merge-Commit `51d97eae1de34f3acc13f2536afd64e54520be10`
**Ergebnis:** **VERIFIED & MERGED** — 21/21 Main-Alerts regulär über CodeQL-Lifecycle geschlossen, 0 Dismissals, 0 offene Alerts

---

## 1. Ausgangslage

Die API-Abfrage `GET /repos/maynowak/mays-jobsearch/code-scanning/alerts?ref=main&state=open`
lieferte vor der Bearbeitung **21 offene Alerts**:

| Severity | Anzahl | Regeln | Sachspezifischer Befund |
| --- | ---: | --- | --- |
| High | 4 | `js/incomplete-url-substring-sanitization` (3), `js/xss-through-dom` (1) | Alle bereits im Code behoben (SEC-02/SEC-01). |
| Medium | 6 | `js/identity-replacement` (6) | Alle bereits im Code behoben (SEC-01). |
| Note | 11 | `js/unused-local-variable` (11) | Alle bereits im Code behoben (SEC-05). |
| **Gesamt** | **21** | 3 Regeln | **0 reproduzierbare Findings** |

Alle 21 Alerts zeigten:

- `state: open`, `fixed_at: null`, `dismissed_reason: null`
- `most_recent_instance.commit_sha: 31d8322423dc08eb758e33e1f2c7382927d3149a`
- `created_at: 2026-09-20T10:45:42Z`
- Kategorie `most_recent_instance.category: /language:javascript`

Der letzte echte Analyse-Lauf auf `main` war dagegen
`2272107685` vom `2026-11-29T16:08:27Z` auf `66cf5b3` mit Kategorie
`/language:javascript-typescript` und 0 neuen Findings.

---

## 2. Warum wurden genau diese 21 Alerts weiter angezeigt?

Die Analyse-Historie von `main` enthält drei Kategorien:

| Kategorie | Analysen | Letzte Analyse | Letzter Commit | Alerts |
| --- | ---: | --- | --- | --- |
| `/language:javascript` | 9 | `1806792098` · `2026-09-20T11:54:11Z` | `31d8322` | 21 Legacy-Instanzen |
| `/language:typescript` | 9 | `1806791618` · `2026-09-20T11:53:55Z` | `31d8322` | dieselben 21 Legacy-Instanzen |
| `/language:javascript-typescript` | 343 | `2272107685` · `2026-11-29T16:08:27Z` | `66cf5b3` | 88 geschlossene Alerts, 0 offen |

**Ursache:** Die Security-Reparaturen aus `JM-SECURITY-CODEQL-REMEDIATION-01`
(SEC-01/SEC-02/SEC-05) liegen bereits auf `main`. Die damalige Kategorie-Umstellung
auf `/language:javascript-typescript` führte dazu, dass neuere Analysen die unter
dieser Kategorie erfassten Alerts regulär als `fixed` markierten. Die alten
Instanzen vom 20.09.2026 existierten jedoch parallel unter den retired Kategorien
`/language:javascript` **und** `/language:typescript`. Ein Lauf in der neuen
Kategorie kann diese Instanzen nicht automatisch schließen — GitHub tracked
Alerts pro Tool + Kategorie + Ref.

Zum Zeitpunkt der Prüfung waren bereits 88 Alerts unter der aktiven Kategorie
`fixed`; genau die 21 Legacy-Instanzen blieben offen. Es handelte sich also
**nicht um 21 neue oder weiterhin reproduzierbare Sicherheitslücken**.

---

## 3. Entscheidung je Alert

Kein Finding war im aktuellen Code noch reproduzierbar. Es war daher **keine
Quellcode-Änderung und kein Regressionstest nötig**; die vorhandenen
Regressionstests aus SEC-01/SEC-02/SEC-05 bleiben die maßgeblichen Belege.
Die folgende Tabelle dokumentiert die Einzelfallentscheidung.

| ID | Regel | Severity | Ursprungsfundort | Analyse-SHA | Entscheidung | Begründung / heutiger Stand |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | `js/identity-replacement` | medium | `src/lib/jobMeta.ts:71` | `31d8322` | Bereits korrigiert | `stripHtml()` nutzt `decode → htmlToText → decode` aus `api/_lib/htmlText.mjs`; keine Identitätsersetzungen mehr. |
| 2 | `js/identity-replacement` | medium | `src/lib/jobMeta.ts:72` | `31d8322` | Bereits korrigiert | Wie #1; `"` wird nicht mehr mit sich selbst ersetzt. |
| 3 | `js/identity-replacement` | medium | `src/lib/jobMeta.ts:73` | `31d8322` | Bereits korrigiert | Wie #1; `'` wird nicht mehr mit sich selbst ersetzt. |
| 4 | `js/identity-replacement` | medium | `src/lib/jobMeta.ts:74` | `31d8322` | Bereits korrigiert | Wie #1; `<` wird nicht mehr mit sich selbst ersetzt. |
| 5 | `js/identity-replacement` | medium | `src/lib/jobMeta.ts:75` | `31d8322` | Bereits korrigiert | Wie #1; `>` wird nicht mehr mit sich selbst ersetzt. |
| 6 | `js/identity-replacement` | medium | `src/lib/jobMeta.ts:76` | `31d8322` | Bereits korrigiert | Wie #1; `'` wird nicht mehr mit sich selbst ersetzt. |
| 7 | `js/incomplete-url-substring-sanitization` | high | `tests/api/apify-actor.test.mjs:57` | `31d8322` | Bereits korrigiert | Mocks/Assertions nutzen `isHostname()` aus `tests/helpers/url.mjs` mit exaktem `URL.hostname`-Vergleich statt `includes()`. |
| 8 | `js/incomplete-url-substring-sanitization` | high | `tests/api/apify-actor.test.mjs:77` | `31d8322` | Bereits korrigiert | Wie #7; Suffix-/Userinfo-/Query-Varianten sind durch den Helper abgedeckt. |
| 9 | `js/incomplete-url-substring-sanitization` | high | `tests/api/sources-registry.test.mjs:65` | `31d8322` | Bereits korrigiert | Wie #7; kein Substring-Hostvergleich mehr im Test. |
| 10 | `js/xss-through-dom` | high | `src/lib/safeHtml.tsx:7` | `31d8322` | Bereits korrigiert | `escapeHtmlText()` escaped `& < > " '`; `dangerouslySetInnerHTML` bleibt ausschließlich hinter DOMPurify mit Allowlist. Kein DOM-Text wird unescaped als HTML reinterpretiert. |
| 11 | `js/unused-local-variable` | note | `api/_lib/ats.mjs:1` | `31d8322` | Bereits korrigiert | Importliste heute `tokenize, stripHtml`; `detectLanguage`/`htmlToPlainText` entfernt. |
| 12 | `js/unused-local-variable` | note | `api/_lib/ats.mjs:128` | `31d8322` | Bereits korrigiert | `extractOptionsFromText` kommt im aktuellen File nicht mehr vor. |
| 13 | `js/unused-local-variable` | note | `api/_lib/ats.mjs:393` | `31d8322` | Bereits korrigiert | `reqHasB` entfernt. |
| 14 | `js/unused-local-variable` | note | `api/_lib/ats.mjs:395` | `31d8322` | Bereits korrigiert | `skillHasB` entfernt. |
| 15 | `js/unused-local-variable` | note | `api/_lib/ats.mjs:517` | `31d8322` | Bereits korrigiert | `existingRecs` entfernt. |
| 16 | `js/unused-local-variable` | note | `api/_lib/ats.mjs:532` | `31d8322` | Bereits korrigiert | `importanceWeight` ist erhalten, aber heute an vier Stellen aktiv verwendet (Zeilen 831/842/848/885). |
| 17 | `js/unused-local-variable` | note | `api/_lib/sources/apify/actors.mjs:2` | `31d8322` | Bereits korrigiert | `stripHtml`-Import entfernt; verbleibende Imports werden verwendet. |
| 18 | `js/unused-local-variable` | note | `api/_lib/sources/arbeitnow.mjs:1` | `31d8322` | Bereits korrigiert | `stripHtml`-Import aus der Importliste entfernt. |
| 19 | `js/unused-local-variable` | note | `api/ats-analysis.mjs:2` | `31d8322` | Bereits korrigiert | `chat`-Import entfernt. |
| 20 | `js/unused-local-variable` | note | `api/ats-analysis.mjs:3` | `31d8322` | Bereits korrigiert | `formulateAllRecommendations`/`getPrivacyNotice` entfernt. |
| 21 | `js/unused-local-variable` | note | `tests/api/filter.test.js:3` | `31d8322` | Bereits korrigiert | `htmlToPlainText` wird heute in Zeile 115 aktiv getestet; der Import ist nicht mehr ungenutzt. |

**Kategorien-Entscheidung:** Alte Kategorie — Migration über eine echte, erneute
CodeQL-Analyse. Keine Dismissal, keine SARIF-Ergebnisänderung, keine Regel-
oder Gate-Deaktivierung, kein Löschen historischer Befunde.

---

## 4. Durchgeführte Kategorie-Migration

Da die Alerts an zwei Legacy-Kategorien hingen, wurde derselbe saubere
Code-Stand `main`@`66cf5b3` zweimal **echt** analysiert und unter den
historischen Kategorien hochgeladen:

1. CodeQL CLI `v2.27.6`, Query-Pack `codeql/javascript-queries@2.5.2`,
   Suite `codeql/javascript-queries:codeql-suites/javascript-security-and-quality.qls`
   (entspricht `queries: +security-and-quality` des Workflows).
2. `codeql database create --language=javascript-typescript --build-mode=none`
   aus dem unveränderten Worktree; 538 JS/TS-Dateien und 3 Workflows extrahiert.
3. `codeql database analyze --download --format=sarifv2.1.0` mit
   `--sarif-category=/language:javascript` → **0 Results**.
4. REST-Upload `POST /repos/maynowak/mays-jobsearch/code-scanning/sarifs`
   mit `commit_sha=66cf5b3`, `ref=refs/heads/main`, `tool_name=CodeQL`,
   gzip/base64-SARIF. SARIF-ID `f9d66e82-ec1d-11f1-9435-d977682f1a2c`,
   Analyse `2272399879`, Kategorie `/language:javascript`, `processing_status: complete`.
5. Schritt 3/4 mit `--sarif-category=/language:typescript` wiederholt →
   erneut **0 Results**. SARIF-ID `16f504aa-ec1f-11f1-8f22-44a50fc61f7a`,
   Analyse `2272420703`, Kategorie `/language:typescript`, `processing_status: complete`.
6. GitHub markierte daraufhin alle 21 Alerts automatisch als `fixed`
   (`fixed_at: 2026-11-29T18:02:50Z`, `dismissed_reason: null`).

`--sarif-category` setzt ausschließlich das SARIF-Feld
`runs[].automationDetails.id` (die Kategoriekennzeichnung der Analyse). Die
Results selbst stammen unverändert aus der CodeQL-Analyse und wurden nicht
bearbeitet, unterdrückt oder gefiltert.

---

## 5. Verifikation

| Prüfung | Ergebnis |
| --- | --- |
| API vorher: offene Main-Alerts | 21 (4 High / 6 Medium / 11 Note) |
| API nachher: offene Main-Alerts (`ref=main`) | **0** |
| API nachher: offene Alerts repositoryweit | **0** |
| API nachher: geschlossene Main-Alerts | 109, alle `state: fixed`, **0 dismissed** |
| Alert-IDs 1–21 einzeln | alle `fixed`, `dismissed_reason: null` |
| `npm test -- --run` (Vollsuite, finaler Lauf) | **2197 PASS / 5 SKIP** (204 Dateien PASS, 3 opt-in Live-Suiten übersprungen) |
| `npx vitest run tests/integration/ip-quota-parallel.test.mjs` | 6 PASS (isoliert; transient Docker-Race im ersten Gesamtlauf) |
| `npx tsc -b` | PASS |
| `npm run build` | PASS (nur bekannte Chunk-Size-/Dynamic-Import-Warnungen) |
| CodeQL Branch-Run | `46293826538` `success` auf `70c96e8` (Analyse `2272456550`, Kategorie `/language:javascript-typescript`), 0 offene Branch-Alerts |
| CodeQL Main-Runs | `46280903732`, `46282048883`, `46298594578` (Merge-Commit `51d97ea`) success; danach Legacy-Migration oben |
| PR-Checks #87 | CodeQL-Analyse `46298229927` success; CodeQL-PR-Check `neutral`/`CLEAN` (Hinweis auf Legacy-Konfigurationen); alle Vercel-PR-Checks success |
| Post-Merge-CI #87 | kombinierter Commit-Status `success`; Vercel-Production-Deployments `8149884710` / `8149877463` success (automatisch, kein manuelles Deployment) |

Der erste Vollsuite-Lauf hatte einen transienten Fehler im Docker-abhängigen
`tests/integration/ip-quota-parallel.test.mjs`; der Test ist isoliert 6/6 grün
und der direkte Wiederholungslauf der Gesamtsuite 2197/5 grün. Der Fehler
stand in keinem Zusammenhang mit den hier geprüften Fundorten.

### Branch vs. Main

- **Feature-Branch** `feature/jm-sec-codeql-main-remediation-01`: 0 offene Alerts
  unter der aktiven Kategorie `/language:javascript-typescript`; keine
  Legacy-Instanzen, da der Branch von `main`@`66cf5b3` abstammt. Der
  `workflow_dispatch`-Lauf `46293826538` auf `70c96e8` war `success`
  (Analyse `2272456550` vom `2026-11-29T18:15:04Z`, 0 Findings).
- **`main`**: vor der Migration 21 Legacy-Instanzen, danach 0 offene Alerts.
  Die Schließung erfolgte ausschließlich durch echte Analyse-Uploads auf
  `main`@`66cf5b3`, nicht durch Dismissal und nicht durch einen Main-Code-Push.

---

## 6. Grenzen und neue Erkenntnisse

- Kein Quellcode, kein Test, keine Workflow-Datei und kein CodeQL-Gate wurde
  geändert; kein Force-Push, kein Branch-Löschen. PR #87 wurde kontrolliert
  gemergt (`51d97ea`); Vercel-Deployments liefen automatisch, ein manuelles
  Deployment wurde nicht ausgelöst.
- Keine Alert-Dismissals; keine SARIF-Results-Manipulation; keine historische
  Analyse wurde gelöscht oder überschrieben.
- Die 88 bereits unter `/language:javascript-typescript` geschlossenen Alerts
  bleiben unverändert geschlossen. Die 21 Legacy-Instanzen sind nun ebenfalls
  `fixed` und nicht mehr `open`.
- Die active Kategorie ist weiterhin `/language:javascript-typescript`; eine
  erneute Kategorie-Umstellung ist nicht nötig. Die Legacy-Kategorien werden
  nicht wieder verwendet.
- Die Freigabe für PR #87 lag vor; der Merge erfolgte nach grüner CI und
  unverändert dokumentarischem Diff. Ein manuelles Deployment wurde nicht
  vorgenommen.

## 7. Status

**`JM-SEC-CODEQL-MAIN-REMEDIATION-01 — VERIFIED & MERGED`**

Alle 21 zunächst offenen Main-Alerts sind auf ihre Code-Korrektur geprüft,
technisch als bereits behoben eingeordnet und über eine reguläre, echte
CodeQL-Analyse unter den beiden historischen Kategorien geschlossen worden.
Der Feature-Branch und der Merge-Commit sind grün; `main` weist 0 offene
CodeQL-Alerts auf.
