# JM-RELEASE-LEDGER-INTEGRITY-01 — Release-Ledger-Integrität und permanentes Gate

**Status:** LEDGER REMEDIATED — SHARED VALIDATION GATE IMPLEMENTED — PATCH 2.14.4 DRY-RUN PASS — DRAFT PR
**Branch:** `feature/jm-release-ledger-integrity-01`
**Basis:** main `24c2cd3c31ef564eb77da3493d2b5e7167ba2fb0` (2.14.3)
**Ziel:** Permanentes Ledger-Gate in `release:verify` und `prepare-release`; 2.14.4-Vorbereitung entsperrt; **keine** Versions-/Produktänderung, kein Release, Tag, Merge, Deployment.

## 1. Auftrag und Scope

Root-Cause-Analyse und gezielte Remediation der Ledger-Records 2.14.2/2.14.3, vollständige Prüfung aller Ledger-Records, gemeinsamer Ledger-Validierungsvertrag für `release:verify` und `prepare-release`, positive/negative Regressionstests, Audit-/Report-Evidenz und Independent Review. Out of scope: Produktcode, Version 2.14.3→2.14.4, Tag/Release, Main-Merge, Deployment, IndexNow-Implementierung/-Submission.

## 2. Root Cause

1. **Unvollständige Records bei der Anlage:** Die Kandidaten-Records wurden außerhalb des `prepare-release`-Schreibpfads manuell eingefügt:
   - 2.14.2 in `2989d2b51a3736f21619893d1b361f8d52885bc8` („chore(release): prepare 2.14.2“), `prs: []`, **ohne `sourceCommit`**.
   - 2.14.3 in `a45f644da9624b64c74c0237e4f5b7147b3e6107` („Prepares 2.14.3 locally (version, changelog, ledger candidate)“), `prs: []`, **ohne `sourceCommit`**.
   - Die späteren Closure-Commits `12d2518b` (2.14.2) und `7c55df62` (2.14.3) ergänzten Status, Freigabe, `releaseCommit`, Tag, GitHub-Release und `prs`, füllten `sourceCommit` aber nie nach.
2. **Kein Ledger-Gate in `release:verify`:** `verify-release.mjs` orchestriert nur sechs bestehende Schritte (Version/Coverage, Build-Metadaten, Release-Readiness, Report-Index, Referenzintegrität, SEO-Build-Artefakte). Kein Schritt las `docs/release-management/RELEASES.json`. `check-release-readiness.mjs` prüfte nur die Existenz des Report-Index. Daher meldete `release:verify` **6/6 PASS**, obwohl der Ledger strukturell ungültig war.
3. **Getrennte Validatoren:** Der strikte Ledger-Loader existierte ausschließlich lokal in `prepare-release.mjs` (`sourceCommit`-Pflicht, Schema, Duplikatschutz). Deshalb wurde der Defekt erst beim 2.14.4-Dry-Run (`malformed: releases[24]: invalid sourceCommit undefined`) sichtbar.

## 3. Evidenz der rekonstruierten `sourceCommit`-Werte

Vertrag aus der Historie abgeleitet (für alle vorhandenen Release-Prep-Records konsistent): `sourceCommit` ist der Repository-HEAD **vor** dem Version-Bump-/Release-Prep-Commit.

| Version | Version-Bump-/Prep-Commit | Beleg | Eltern-/`sourceCommit` |
|---|---|---|---|
| 2.14.2 | `2989d2b51a3736f21619893d1b361f8d52885bc8` | `git show 2989d2b5 -- package.json`: 2.14.1 → 2.14.2; Commit-Titel „prepare 2.14.2“ | `c4d9ff23083c18a5c273645a80e52c38d37ec6a2` |
| 2.14.3 | `a45f644da9624b64c74c0237e4f5b7147b3e6107` | Commit-Nachricht „Prepares 2.14.3 locally (version, changelog, ledger candidate)“; `git show a45f644d -- package.json`: 2.14.2 → 2.14.3 | `79a7a967f76a86a67212813a83af48e5d67b482a` |

Gegenprobe an bestehenden Records: 2.14.1 `sourceCommit=9214e63f` = Parent von `12563607` (Release-Prep 2.14.1); 2.14.0 `8707f680` = Parent von `02d40b65`; 2.13.0 `adbc6301` = Parent von `2ed21cb9`; 2.12.5 `6f3fc7b1` = Parent von `5a004ed1`. Beide ergänzten Commits sind Ancestors von `main`.

## 4. Vollständige Ledger-Prüfung (26 Records)

- **Vor Remediation:** 24/26 Records mit gültigem `sourceCommit`; **nur** `rel-2026-12-14-2-14-2` und `rel-2026-12-14-2-14-3` ohne `sourceCommit`.
- **Weitere Felder:** Alle vorhandenen `sourceCommit`-/`releaseCommit`-Werte sind syntaktisch gültig und als Commit auflösbar. Die Legacy-Records 2.3.0, 2.4.0 und 2.5.0 führen kein `releaseCommit`/`tag`/`githubRelease` (ältere Ledger-Generation); sie haben gültige `sourceCommit`-Werte und wurden nicht spekulativ verändert.
- **Impact/Version:** Alle 26 Records sind intern konsistent (`impact` = Aggregation der `prs`; `version` = `baseVersion` + Impact).
- **Nach Remediation:** 26/26 Records erfüllen den gemeinsamen Vertrag; `collectLedgerFindings` und `prepare-release` akzeptieren den Ledger.

## 5. Remediation

- **Nur belegte Werte ergänzt:**
  - `rel-2026-12-14-2-14-2.sourceCommit = c4d9ff23083c18a5c273645a80e52c38d37ec6a2`
  - `rel-2026-12-14-2-14-3.sourceCommit = 79a7a967f76a86a67212813a83af48e5d67b482a`
- **Gemeinsamer Vertrag:** Neues Modul `scripts/release-management/lib/release-ledger.mjs` enthält Schema, Commit-Bindungsprüfung, Duplikatschutz, Impact-/Versionsvalidierung. `prepare-release.mjs` nutzt es unverändert fail-closed (Exit 2 bei strukturellen Fehlern); `check-release-readiness.mjs` nutzt `collectLedgerFindings` als blockierendes Gate; `release:verify` führt damit die Ledger-Prüfung als Teil des bestehenden Readiness-Schritts aus (weiterhin 6/6 Schritte).
- **Commit-Bindungen:** `sourceCommit` ist Pflicht; `sourceCommit` und vorhandenes `releaseCommit` müssen im Git-Checkout als Commit auflösbar sein. `fixture` ist nur außerhalb eines Git-Checkouts zulässig und wird im Checkout abgelehnt.
- **Tests:** `tests/release-management/ledger-integrity.test.mjs` deckt positive/negative Fälle für beide Gates ab: fehlende/ungültige/nicht auflösbare `sourceCommit`/`releaseCommit`-Bindungen, `fixture` im Checkout, inkonsistente Impact-/Versionsableitung, defektes JSON, positiver Git-Checkout und den echten Repository-Ledger.
- **Dokumentation:** `docs/release-management/RELEASES.md`, `docs/release-management/README.md`, `scripts/release-management/README.md` beschreiben den gemeinsamen Vertrag und die `sourceCommit`-Semantik.
- **Security-Report:** `docs/reports/JM-SEO-SECURITY-INDEXNOW-01.md` um Post-Merge-Addendum „Alert #129 AUTO-FIXED“ ergänzt; Abschnitt 1–4 blieben unverändert.

## 6. Verifikation

| Prüfung | Ergebnis |
|---|---|
| Release-Management-Tests (`npx vitest run tests/release-management`) | **253/253 PASS** (11 Dateien) |
| Neue Ledger-Integritätssuite | **11/11 PASS** |
| `npm run build` | PASS |
| `npm run release:verify` | **6/6 PASS** (inkl. Ledger-Prüfung im Readiness-Schritt) |
| `prepare-release` 2.14.4 Dry-Run (`--release rel-2026-12-15-2-14-4 --pr 153:PATCH`) | **PASS**, Zielversion 2.14.4, Source-Commit `24c2cd3c31ef564eb77da3493d2b5e7167ba2fb0`, keine Dateiänderung |
| `npm run audit:check` | PASS |
| Report-Index / Referenzintegrität | PASS |
| Trust-Anchor `SHA_EVIDENCE.json` | unverändert (`5faefb1d…`) |
| Independent Review | **PASS-WITH-NOTES** durch Claude Haiku 5.5; initialer Report-Index-Drift behoben und nachgeprüft; keine blockierenden Findings |
| Version / Tag / Release | unverändert 2.14.3 / kein Tag / kein Release |
| Main-Merge / Deployment | keines |
| Kosten | keine Live-Provider-/Paid-Aufrufe; `ALLOW_EXTRA_BILLING=false` |

## 7. Grenzen und Risiken

- 2.14.4 bleibt **Kandidat**; Produktversion bleibt 2.14.3. Eine tatsächliche Release-Ausführung ist ein separates menschliches Gate.
- Die Legacy-Records 2.3.0–2.5.0 bleiben ohne die später eingeführten Felder `releaseCommit`/`tag`/`githubRelease`; dafür wurden keine Werte erfunden.
- Commit-Auflösung setzt in Git-Checkouts eine ausreichende Historie bzw. vorhandene Ref-Objekte voraus (CI nutzt `fetch-depth: 0`; lokale Clone mit voller Historie). In Nicht-Git-Fixtures bleibt nur die syntaktische Prüfung möglich.

## 8. DID / DONE / OPEN / BLOCKED

- **DID:** Root Cause belegt; 26 Records geprüft; zwei belegte `sourceCommit`-Werte ergänzt; gemeinsames Ledger-Modul eingeführt; `release:verify`- und `prepare-release`-Vertrag vereinheitlicht; Regressionstests, Dokumentation und Security-Addendum ergänzt.
- **DONE:** Ledger-Integrität wiederhergestellt; 2.14.4-Dry-Run PASS; Release-Management-Tests PASS; Audit/Report-Referenzen PASS; Trust-Anchor unverändert.
- **OPEN:** Draft-PR-Veröffentlichung; 2.14.4-Release bleibt separater Freigabeschritt.
- **BLOCKED:** Kein technischer Blocker; Main-Merge/Release/Deployment/Tag absichtlich nicht ausgeführt.
