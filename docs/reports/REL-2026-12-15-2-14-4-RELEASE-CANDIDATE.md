# REL-2026-12-15-2-14-4 — IndexNow Security Remediation (PATCH)

**Status:** `OWNER RELEASE APPROVED — PREPARED — PREPARATION GATES PASS`
**Version:** 2.14.4 · **Base:** 2.14.3 · **Impact:** PATCH
**Scope:** PR #153 PATCH (IndexNow Security Remediation), PR #159 NONE (Release Ledger Integrity)
**Source-Commit:** `a7abee9d82be5097d85b03b9bc553f3b0528e395`
**Release-ID:** `rel-2026-12-15-2-14-4` · **Datum:** 2026-12-15
**Branch:** `release/2.14.4` · **Release-PR:** #160 (offen, Basis `main`)

## 1. Release-Inhalt

- **PR #153 PATCH — IndexNow Security Remediation:** CodeQL Alert #129 (`js/http-to-file-access`) behoben durch Statusvalidierung am Netzwerkrand (Integer 100–599), feste Statusklassen, sanitisiertes Persistenzschema, root-gebundenen symlink-sicheren Result-Dateipfad (`O_NOFOLLOW`, Modus 0600) und kanonische URL-Allowlist.
- **PR #159 NONE — Release Ledger Integrity:** nachvollziehbare `sourceCommit`-Bindungen für 2.14.2/2.14.3 ergänzt und gemeinsamer Ledger-Validierungsvertrag für `prepare-release` und `release:verify` eingeführt; 26/26 Bestandsrecords gültig, jetzt 27/27 inklusive 2.14.4-Kandidat.
- Keine zusätzliche Produktentwicklung, keine Änderung der historischen Marketing-Baseline.

## 2. Release-Artefakte

- `package.json` und beide Lockfile-Felder: **2.14.4**
- `docs/CHANGELOG.md`: ein 2.14.4-Release-Candidate-Eintrag mit #153 PATCH und #159 NONE; der frühere Unreleased-#153-Block wurde ohne Duplikat überführt.
- Ledger `docs/release-management/RELEASES.json`: `rel-2026-12-15-2-14-4`, Status `prepared`, Impact `PATCH`, `sourceCommit` = `a7abee9d82be5097d85b03b9bc553f3b0528e395`, PRs #153 PATCH + #159 NONE; erzeugt über den bestehenden `prepare-release --write`-Pfad in einem isolierten Nicht-Git-Staging-Root.
- Release-Report: dieser Report; AI_AUDITLOG-Eintrag ohne rohen Commit-Token (Trust-Anchor unverändert).
- Kein 2.14.4-Tag, kein GitHub Release, kein Merge, kein Deployment in diesem Vorbereitungsschritt.

## 3. Verifikation Basis/Scope

| Prüfung | Ergebnis |
|---|---|
| Main vor Release | `a7abee9d82be5097d85b03b9bc553f3b0528e395` (PR #159 gemergt) |
| PR #153 | gemergt als `24c2cd3c31ef564eb77da3493d2b5e7167ba2fb0`; Alert #129 auf Main `state=fixed`, `dismissed_at=null`, keine Dismissal |
| PR #159 | gemergt als `a7abee9d82be5097d85b03b9bc553f3b0528e395`; Ledger-Integrität 26/26, Trust-Anchor unverändert |
| `prepare-release` Preflight-Dry-Run | PASS: 2.14.3 → 2.14.4 (PATCH; #153 PATCH, #159 NONE), Source `a7abee9d…` |
| Security-Regression | `tests/seo` 101/101, Security-Suite 16/16, Vollsuite PR-Stand 3341 PASS / 5 skipped |
| Ledger-Regression | Release-Management 253/253, Ledger-Integrität 11/11 |
| Production 2.14.3 (vor Release) | beide Hosts 2.14.3 / Footer `main · a7abee9`; Validator 19/19 PASS |
| Tags/Releases vor Release | letzter Tag/Release `v2.14.3`; kein `v2.14.4` |

## 4. Preparation Gates

| Gate | Ergebnis |
|---|---|
| `npm ci` + `npm run build` | **PASS** (Exit 0) |
| Release-Management-Tests | **253/253 PASS** (11 Dateien) |
| `npm run release:verify` | **6/6 PASS** |
| `npm run audit:check` | **PASS** (0 neue Findings) |
| Report-Index / Reference-Integrität | **PASS**, Index in sync |
| Ledger-Integrität | **27/27 PASS**, keine Findings |
| Changelog-Duplikate | **0**, ein 2.14.4-Kandidateneintrag |
| Trust-Anchor `SHA_EVIDENCE.json` | **unverändert** |

## 5. Freigabe und Ausführung

| Schritt | Ergebnis |
|---|---|
| Owner-Release-Freigabe | **GRANTED** (Task JM-RELEASE-2.14.4) |
| Release-PR | **#160** (Basis `main`) |
| Merge / Tag / GitHub Release | ausstehend |
| Production-Deployments | ausstehend |
| Lifecycle-Closure | ausstehend |

## 6. Grenzen

Kein Direct-Main-Push, keine Ruleset-Änderung, kein manuelles Deployment, keine manuelle IndexNow-Submission, kein paralleler Release-Commander. Release-Merge, automatische Production-Deployments, signierter Tag, GitHub Release und Ledger-Closure sind separate, in diesem Auftrag freigegebene Aktivierungsschritte.
