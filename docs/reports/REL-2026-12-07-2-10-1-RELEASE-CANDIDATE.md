# REL-2026-12-07-2-10-1 — MOCEF Checkbox Hotfix 2.10.1 (PATCH)

- **Status:** `RELEASE CANDIDATE — OWNER APPROVAL PENDING`
- **Version:** 2.10.1 · **Base:** 2.10.0 (`60af2a47093c6f5426439025b0ed6b1915cceca9`) · **Impact:** PATCH
- **PR:** #113 · **Source checkpoint:** `f8dfb1f9ca19514e6fdecb2214399d8ff451fbd5`
- **Branch:** `feature/jm-mocef-ux-hotfix-01`
- **Datum:** 2026-12-07

## 1. Release-Inhalt

- MOCEF-Checkbox-Hotfix auf Main 2.10.0 integriert.
- Checkbox-Wert wird vor dem funktionalen `setSelection`-Updater erfasst.
- Privacy Consent Center aus 2.10.0 vollständig erhalten.
- Optionale Exportfelder bleiben standardmäßig deaktiviert.
- 2.9.1 ist als nie veröffentlichter, durch 2.10.0 abgelöster Kandidat dokumentiert.
- Release-Tooling erlaubt nur nachweislich nie veröffentlichte `superseded-never-released`-Kandidaten für denselben PR; aktive, getaggte und deployte Kandidaten bleiben geschützt.

## 2. Preflight

| Prüfung | Ergebnis |
|---|---|
| Erwarteter lokaler Basis-HEAD | `b62d64f25250b67da0497efb6aa9fcb304efa7ef` — Merge Main 2.10.0 |
| Tooling-Commit | `f8dfb1f9ca19514e6fdecb2214399d8ff451fbd5` — signiert |
| Remote-PR-Head vor Arbeit | `2f01f872f2c3dfd0863bfb5884c800cf9485274a` |
| Main | `60af2a47093c6f5426439025b0ed6b1915cceca9` |
| Ziel-Worktree | `.../worktrees/mays-jobsearch/mocef-ux-hotfix-01` |
| Governance | `AGENTS.md` geprüft; RIS-/AWS-/Cognito-Grenze eingehalten |

## 3. Release-Vorbereitung

- `package.json` und beide `package-lock.json`-Versionsfelder: **2.10.1**.
- Changelog: 2.10.1-Eintrag oberhalb von 2.10.0; 2.9.1 bleibt als superseded dokumentiert.
- `docs/release-management/RELEASES.json`: `rel-2026-12-07-2-10-1`, Base 2.10.0, PATCH, PR #113, Status `prepared`, Approval `pending`.
- `release-notes/2.10.1.md` erstellt.
- Auditlog-Eintrag `JM-MOCEF-UX-HOTFIX-01G` erstellt.
- Report-Index nach Abschluss regeneriert.

## 4. Gates

| Gate | Ergebnis |
|---|---|
| Fokussierte Tests vor Release-Metadaten | **124/124 PASS** — [Log](assets/JM-MOCEF-UX-HOTFIX-01G/focused-tests.log) |
| Release-Prepare-Tests | **69/69 PASS** — [Log](assets/JM-MOCEF-UX-HOTFIX-01G/release-prepare-tests.log); 69 includes `it.each` expansion |
| Finale Gesamtsuite | **2768 PASS / 5 skipped** (serieller finaler Lauf). Parallel: 2765 PASS + 1 `CvBuilderEditorPdf`-Flake (isoliert 4/4); danach 2767 PASS + 1 Report-Index-Drift (standalone 22/22). Die separaten Parallel-/Isolated-Logs wurden **NOT RETAINED**; kein Produktfehler. — [serielles Log](assets/JM-MOCEF-UX-HOTFIX-01G/full-suite-serial.log) |
| Build / TypeScript | **PASS** — [Log](assets/JM-MOCEF-UX-HOTFIX-01G/build.log) |
| API-Syntax | **PASS** — [Log](assets/JM-MOCEF-UX-HOTFIX-01G/api-syntax.log) |
| `release:verify` | **5/5 PASS** — [Log außerhalb des Index-Baums](../release-management/evidence/JM-MOCEF-UX-HOTFIX-01G/release-verify.log) |
| Browser-Acceptance | Privacy Center E2E **5/5 PASS** (320/390/768/1440 + Grant) — [Log](assets/JM-MOCEF-UX-HOTFIX-01G/privacy-center-e2e.log); MOCEF Chromium/Firefox Desktop/Mobile aus 2.9.1 wiederverwendet, **kein neuer integrierter MOCEF-Browserlauf behauptet** |
| Unabhängiger Review | Review 1 **BLOCKER** (`ses_dae57482fffegNjBNXV9hUgWtN`), Review 2 **FINDINGS** (`ses_dae500689ffeCE1P7iooTxQp0X`), Review 3 **FINDINGS** (`ses_dae36dc2dffey1HME091qajjm6`), Review 4 **FINDINGS** (`ses_dae32f0eeffeR70p42ISQtU3A3`), Review 5 **FINDINGS** (`ses_dae310261ffeoJewwbQndjKrj7`), Review 6 **FINDINGS — NO BLOCKER** (`ses_dae2f6c7bffeNNJJiEZ8FW9w1C`) — keine Code-Regression; Restpunkte sind Evidenzpräzision und Owner-Akzeptanz |

## 4a. Review remediation

The independent Claude Haiku 5.5 review found evidence/documentation blockers, not a code regression: stale gate claims, stale suite counts, ASCII-escaped historical ledger characters, an overly broad superseded exemption and a historical hotfix-report header. Remediation applied: actual 2.10.1 gate results recorded, ledger Unicode restored, exemption limited to a single-PR provably unreleased candidate, historical 2.9.1 basis clarified. The `docs/ROADMAP.md` P1 backlog item is preserved from the 2.9.1 hotfix and is documentation-only; it does not change MOCEF logic.

## 4b. Review 1 — alle acht Findings und Disposition

| # | Finding | Disposition |
|---|---|---|
| F1 | Auditlog/RC-Gate-Aussagen widersprüchlich | behoben; echte 2.10.1-Gate-Zahlen eingetragen |
| F2 | Stale Suite-Zahl 2748 | behoben; finaler Lauf und Logs verlinkt |
| F3 | 64/64 vs. 67/67 nicht reconciled | behoben; 2.9.1 historisch 64/64, 2.10.1 69/69 |
| F4 | Kein Red-before-Green-Nachweis | nicht erfunden; 2.9.1-Stacktrace als historische Runtime-Evidenz klargestellt |
| F5 | ASCII-Escaping in `RELEASES.json` | behoben; Unicode erhalten |
| F6 | ROADMAP-P1-Änderung nicht erklärt | dokumentiert: P1-Backlog aus 2.9.1, dokumentations-only, keine MOCEF-Logik |
| F7 | Superseded-Ausnahme zu breit | behoben; exakt ein PR, kein Tag, kein GitHub Release, keine Production-Deployments |
| F8 | Historischer Hotfix-Report-Header stale | behoben; 2.9.1-Basis und Superseded-Status ergänzt |

Review 2 prüfte F1–F5 und die Kernfrage erneut: keine Code-Regression, aber Evidenz-/Log-/Index-Findings. Review 3 bestätigte Code und Exemption und verlangte 69/69-Korrektur, getrennte Release-Notes-Aussagen, zusätzliche Logs und eine klare Aussage zur wiederverwendeten MOCEF-Browser-Evidenz. Review 4 bestätigte alle Produktgates und verlangte drei Evidenztext-Korrekturen. Review 5 bestätigte Code, Exemption und Logs und verlangte eine präzise Flake-Beschreibung sowie ein Release-Verify-Log außerhalb des indexierten Report-Baums. Beides ist adressiert; F6–F8 sind vollständig dokumentiert. Review 6 bestätigte Code, Exemption, Logs und Index und meldete keine Blocker, sondern ausschließlich nicht blockierende Evidenzpräzisierungen.

Der `docs/ROADMAP.md`-P1-Eintrag ist aus dem 2.9.1-Hotfix erhalten und dokumentations-only; er ändert keine MOCEF-Logik.

## 4c. Evidence limits

- MOCEF Chromium/Firefox screenshots are reused from the 2.9.1 hotfix; they were not re-run on the integrated 2.10.1 build. No new integrated MOCEF browser PASS is claimed.
- Privacy Center E2E was re-run on the integrated build and logged.
- The full-suite serial run is green (2768 PASS / 5 skipped). Parallel runs exposed two test-order flakes: `CvBuilderEditorPdf` (isolated 4/4) and report-index drift (standalone 22/22). The separate parallel/isolated logs were **NOT RETAINED**; only the serial final log is retained. Neither is a product regression.
- Source binding verified: `f8dfb1f9ca19514e6fdecb2214399d8ff451fbd5` is a commit and ancestor of the current HEAD; it is the pre-metadata checkpoint and is intentionally retained as `sourceCommit`. The release metadata commit is pending.
- Red-before-green is not claimed beyond the historical 2.9.1 runtime stack trace.

## 4d. Owner acceptance — non-blocking Review 6 findings

Review 6 is **FINDINGS — NO BLOCKER**. The following residual points are presented for explicit owner acceptance before release:

1. Flake history: separate parallel/isolated logs are **NOT RETAINED**; the final serial log is retained and green.
2. Source binding: `f8dfb1f` is the verified pre-metadata source checkpoint; `sourceCommit` intentionally remains that value after the metadata commit.
3. Review numbering: Reviews 1–6 are complete; no further review loop is planned.
4. MOCEF Chromium/Firefox screenshots are reused from 2.9.1; no new integrated MOCEF browser PASS is claimed.

No review PASS is claimed. The verdict is FINDINGS — NO BLOCKER.

## 5. Grenzen

- Kein Main-Merge, kein Production-Deployment, kein Tag und kein GitHub Release ohne Owner-Freigabe.
- Keine RIS-/AWS-/Terraform-/Cognito-Mutation.
- Keine zusätzlichen Modell-/Provider-Aufrufe und keine Extra-Abrechnung.
- Kein Review-PASS ohne tatsächlich unabhängigen Reviewer.
