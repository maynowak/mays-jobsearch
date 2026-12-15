# REL-2026-12-15-2-14-4 — IndexNow Security Remediation (PATCH)

**Status:** `RELEASED — PRODUCTION VERIFIED — LIFECYCLE CLOSED`
**Version:** 2.14.4 · **Base:** 2.14.3 · **Impact:** PATCH
**Scope:** PR #153 PATCH (IndexNow Security Remediation), PR #159 NONE (Release Ledger Integrity)
**Source-Commit:** `a7abee9d82be5097d85b03b9bc553f3b0528e395`
**Release-ID:** `rel-2026-12-15-2-14-4` · **Datum:** 2026-12-15
**Branch:** `release/2.14.4` · **Release-PR:** #160 (gemergt)

## 1. Release-Inhalt

- **PR #153 PATCH — IndexNow Security Remediation:** CodeQL Alert #129 (`js/http-to-file-access`) behoben durch Statusvalidierung am Netzwerkrand (Integer 100–599), feste Statusklassen, sanitisiertes Persistenzschema, root-gebundenen symlink-sicheren Result-Dateipfad (`O_NOFOLLOW`, Modus 0600) und kanonische URL-Allowlist.
- **PR #159 NONE — Release Ledger Integrity:** nachvollziehbare `sourceCommit`-Bindungen für 2.14.2/2.14.3 ergänzt und gemeinsamer Ledger-Validierungsvertrag für `prepare-release` und `release:verify` eingeführt; 26/26 Bestandsrecords gültig, jetzt 27/27 inklusive 2.14.4-Release.
- Keine zusätzliche Produktentwicklung, keine Änderung der historischen Marketing-Baseline.

## 2. Release-Artefakte

- `package.json` und beide Lockfile-Felder: **2.14.4**
- `docs/CHANGELOG.md`: ein 2.14.4-Eintrag mit #153 PATCH, #159 NONE und Release-PR #160; der frühere Unreleased-#153-Block wurde ohne Duplikat überführt.
- Ledger `docs/release-management/RELEASES.json`: `rel-2026-12-15-2-14-4` → `released`; `sourceCommit` = `a7abee9d82be5097d85b03b9bc553f3b0528e395`, `releaseCommit` = `29dfbb968fdf07b8d78104e40f44e287bf83c305`, `tag` = `v2.14.4`, `githubRelease` = `v2.14.4`, `releaseApproval` = `approved`; PRs #153 PATCH + #159 NONE. Prepared über den bestehenden `prepare-release --write`-Pfad in einem isolierten Nicht-Git-Staging-Root, danach vertragsgemäße Lifecycle-Closure.
- Release-Report: dieser Report; AI_AUDITLOG-Einträge ohne rohe Commit-Tokens (Trust-Anchor unverändert).
- Signierter Tag `v2.14.4` am Release-Commit; GitHub Release `v2.14.4` veröffentlicht (nicht Draft, nicht Prerelease).

## 3. Verifikation Basis/Scope

| Prüfung | Ergebnis |
|---|---|
| Main vor Release | `a7abee9d82be5097d85b03b9bc553f3b0528e395` (PR #159 gemergt) |
| PR #153 | gemergt als `24c2cd3c31ef564eb77da3493d2b5e7167ba2fb0`; Alert #129 auf Main `state=fixed`, `dismissed_at=null`, keine Dismissal |
| PR #159 | gemergt als `a7abee9d82be5097d85b03b9bc553f3b0528e395`; Ledger-Integrität 26/26, Trust-Anchor unverändert |
| `prepare-release` Preflight-Dry-Run | PASS: 2.14.3 → 2.14.4 (PATCH; #153 PATCH, #159 NONE), Source `a7abee9d…` |
| Security-Regression | `tests/seo` 101/101, Security-Suite 16/16 |
| Ledger-Regression | Release-Management 253/253, Ledger-Integrität 11/11 |
| Production 2.14.3 (vor Release) | beide Hosts 2.14.3 / Footer `main · a7abee9`; Validator 19/19 PASS |
| Tags/Releases vor Release | letzter Tag/Release `v2.14.3`; kein `v2.14.4` |

## 4. Preparation & Acceptance Gates

| Gate | Ergebnis |
|---|---|
| `npm ci` + `npm run build` | **PASS** (Exit 0) |
| Vollständige serielle Acceptance (`npx vitest run --no-file-parallelism`) | **3352 passed / 5 skipped** (286 Testdateien bestanden, 3 skipped) |
| Release-Management-Tests | **253/253 PASS** (11 Dateien) |
| `npm run release:verify` | **6/6 PASS** |
| `npm run audit:check` | **PASS** (0 neue Findings) |
| Report-Index / Reference-Integrität | **PASS**, Index in sync |
| Ledger-Integrität (vor Closure) | **27/27 PASS**, keine Findings |
| Changelog-Duplikate | **0**, ein 2.14.4-Kandidateneintrag |
| Trust-Anchor `SHA_EVIDENCE.json` | **unverändert** |
| Required PR Checks #160 | CodeQL, Release Classification, CodeQL Analysis, beide Vercel-Previews **PASS** |

## 5. Freigabe und Ausführung

| Schritt | Ergebnis |
|---|---|
| Owner-Release-Freigabe | **GRANTED** (Task JM-RELEASE-2.14.4) |
| Release-PR | **#160** (Basis `main`), gemergt |
| Merge-Commit | `29dfbb968fdf07b8d78104e40f44e287bf83c305`, Signatur verifiziert |
| Automatische Production-Deployments | Jobsearch + Matcher **success** auf `29dfbb96` |
| Production-Version/Footer | beide Hosts **2.14.4**, Footer `production · main · 29dfbb9` |
| Production-SEO-Validator | **PASS**, Build-SHA im Bundle, `sitemapUrls=19`, inkl. zweitem Projekt |
| Signierter Tag `v2.14.4` | verifiziert, zeigt auf `29dfbb96` |
| GitHub Release `v2.14.4` | veröffentlicht (`2026-12-15T11:08:43Z`) |
| Lifecycle-Closure | **abgeschlossen**; Ledger `released`, 27/27 gültig |

## 6. Aktivierungs- und Closure-Evidenz

- **Release-Merge:** PR #160 regulär mit Head-Absicherung gemergt; Main = `29dfbb968fdf07b8d78104e40f44e287bf83c305`; Merge-Signatur verifiziert.
- **Automatische Deployments:** Production – mays-job-matcher und Production – mays-jobsearch beide Status `success` für `29dfbb96`; keine manuellen Deployments.
- **Production-Liveprüfung:** `https://www.mays-job-matcher.app/` und `https://mays-jobsearch.vercel.app/` HTTP 200, Version 2.14.4, Footer `production · main · 29dfbb9`; Production-Validator PASS mit 19 Sitemap-URLs inklusive `--also`.
- **Main-CI:** SEO gates und CodeQL Security Analysis **PASS**.
- **IndexNow:** Automatik meldete `no changed public indexable URLs; nothing to submit` — 0 erwartete / 0 tatsächliche Submissions, keine manuelle Submission.
- **Security:** Alert #129 auf Main weiterhin `state=fixed`, `dismissed_at=null`.
- **Closure-PR:** dieser Dokumentationsabschluss setzt den Ledger-Record auf `released` und bindet SourceCommit, ReleaseCommit, Tag und GitHub Release eindeutig; Ledger-Integrität 27/27, `release:verify` 6/6, Audit/Report-Index/Referenzen PASS, Trust-Anchor unverändert.

## 7. Grenzen

Kein Direct-Main-Push, keine Ruleset-Änderung, kein manuelles Deployment, keine manuelle IndexNow-Submission, kein paralleler Release-Commander. Historische Marketing-Baseline und Trust-Anchor bleiben unverändert.
