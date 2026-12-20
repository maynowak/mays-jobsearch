# REL-2026-12-20-2-17-0 — Release 2.17.0 — Keyword Intelligence and Consent Recovery (MINOR)

**Status:** `PREPARED ON ISOLATED RELEASE BRANCH — OWNER P1–P3 APPROVAL EXECUTED — QUALITY ACCEPTANCE COMPLETE — FINAL MERGE / PRODUCTION ROLLOUT / TAG / GITHUB RELEASE APPROVAL PENDING`
**Release-ID:** `rel-2026-12-20-2-17-0` · **Base:** `2.16.0` → **Version:** `2.17.0` · **Impact:** `MINOR`
**Release scope:** `#170` (`MINOR`, Targeted Keyword Content Integration / D02) + `#171` (`PATCH`, Consent Registration Recovery) · docs-only `#169` (`NONE`) excluded as 2.16.0 closure
**Source commit:** `8a38a0bb770fb75b6dd0eedfcf99b26b892c45ac` (Main before release preparation; unchanged) · **Release branch:** `release/2.17.0` · **Worktree:** `/tmp/opencode/jm-release-2.17.0-worktree`
**Owner decision (P1–P3 only):** existing consent QA evidence (prior manual QA browser flow on consent-identical predecessor `f1b67e3f…`), unchanged consent code and 85/85 local regression tests are accepted **for release preparation P1–P3 only**; fresh Production Consent Browser E2E remains **`ACCESS_BLOCKED`** and is **not** reported as PASS; this decision does **not** authorize final release merge, production rollout, tag or release.
**Approval state:** `OWNER_APPROVAL=P1_P2_P3_ONLY` · **`FINAL_RELEASE_APPROVAL=PENDING`** · `releaseApproval: pending` in ledger · no Main merge, no tag, no GitHub Release, no manual deployment, no manual IndexNow submission in this task.

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-RELEASE-2.17.0` |
| Mode | `CONTROLLED_RELEASE_PREPARATION_ONLY` |
| Agent role | Commander / sole writer |
| Actual model | `opencode-go/deepseek-v4.1-flash` |
| Execution mode | `NATIVE_UNMANAGED` |
| Base / source commit | `8a38a0bb770fb75b6dd0eedfcf99b26b892c45ac` |
| Release branch / worktree | `release/2.17.0` · `/tmp/opencode/jm-release-2.17.0-worktree` |
| Version / impact | `2.17.0` · `MINOR` |
| Cost / quota | `OpenCode Go included quota; ALLOW_EXTRA_BILLING=false; model costs UNKNOWN; no paid tools; no extra billing` |
| Review | Independent read-only review `opencode-go/claude-haiku-5-5`, session `ses_d6d5e6acaffeWKAF8vn5N6r3g0`: **PASS-WITH-NOTES**, no blocker; documentation/evidence notes resolved before checkpoint (§6) |
| Checkpoint | Signed release checkpoint to be created after review and final gates; Push/PR only after approval P3; **STOP before final merge/release** |

## 1. Release Scope and Owner Acceptance

- **Product scope (merged into Main since 2.16.0):**
  - **PR #170 `MINOR` — Targeted Keyword Content Integration (D02):** seven approved keyword-content candidates `C-D01`, `C-D02`, `C-D03`, `C-D04`, `C-D05`, `C-D07`, `C-D08` on **12 existing public HTML pages**; **C-D06 deferred**; 55 clusters / 48 sources / 30 baseline entries preserved; **19 existing public URLs**, sitemap, robots, canonical, IndexNow allowlist/mapping and private noindex routes unchanged; **0 new public URLs**.
  - **PR #171 `PATCH` — Consent Registration Recovery:** additive server-only `RIS_TEST_USER_ALLOWLIST_ADDITIONAL` union with unchanged primary `RIS_TEST_USER_ALLOWLIST`; honest consent status/error/gate messages; fail-closed reset of server-derived consent state on identity change/failed load; no wildcards/VITE exposure, no automatic consent, no weakened security/privacy gates.
  - **Excluded:** docs-only PR #169 (`NONE`, 2.16.0 release closure); open draft PR #172 (consent regression gate/CI, `CONFLICTING`, declared `NONE`, separate Owner gates for merge/ruleset) and older drafts #118–#123, #128, #1 — all unmerged; no workflow/ruleset/trust-anchor change performed.
- **Owner decision recorded:** P1–P3 only; prior QA evidence + unchanged consent code + local 85/85 regression accepted for preparation; fresh live Consent E2E remains `ACCESS_BLOCKED`; final merge/rollout/tag/release explicitly not approved.
- **85/85 local regression scope:** the 85/85 figure is the focused four-file local consent/allowlist suite (`tests/api/ris-consents.test.mjs`, `tests/api/ris-allowlist-additional.test.mjs`, `src/components/StorageConsentLive.test.tsx`, `src/lib/consentResult.test.ts`: 4 files / 85 tests), not the broader 34-file / 323-test focused Gate in §5; it is local mocked/unit evidence only, not Production Browser E2E.

## 2. Release Preparation Changes (P1)

### 2.1 Version / Lockfile / Changelog

- `package.json` version: `2.16.0` → **`2.17.0`**.
- `package-lock.json`: `version` and `packages[""].version` → **`2.17.0`**; **no dependency, resolved, integrity or lockfile structure change**; `npm ci` succeeded with unchanged dependency lock.
- `docs/CHANGELOG.md`: top consolidated entry **`2026-12-20 — Release 2.17.0`** with exactly two PR bullets (#170 MINOR, #171 PATCH); pre-release pending top entries (#170 `Unreleased` block and 2026-12-19 #171 pending entry) consolidated without duplicate #170/#171 release entries; historical released entries from `2026-12-18 — Version 2.16.0` downward preserved unchanged.
- Proposed block matches the read-only `prepare-release` dry-run (`date`, title, note text, PR classifications, aggregate impact).
- **Trace wording note:** the `prepare-release` dry-run proposed an auditlog trace string containing the raw source SHA; the persisted ledger record and AI_AUDITLOG entry use the final trace title without a raw commit token (`RELEASE PREPARATION 2.17.0 ... FINAL RELEASE APPROVAL PENDING`). `sourceCommit`, `date`, `title`, PR classifications, notes and aggregate impact remain identical to the dry-run candidate identity.

### 2.2 Ledger Record

`docs/release-management/RELEASES.json` prepared record (persisted, `status: prepared`, `releaseApproval: pending`; no release commit/tag/GitHub release fields yet):

```json
{
  "releaseId": "rel-2026-12-20-2-17-0",
  "title": "Release 2.17.0",
  "date": "2026-12-20",
  "baseVersion": "2.16.0",
  "version": "2.17.0",
  "impact": "MINOR",
  "sourceCommit": "8a38a0bb770fb75b6dd0eedfcf99b26b892c45ac",
  "prs": [
    {"pr": 170, "impact": "MINOR", "note": "Targeted Keyword Content Integration (D02): seven approved keyword-content candidates (C-D01–C-D05, C-D07, C-D08; C-D06 deferred) integrated into 12 existing public HTML pages; 55 clusters / 48 sources / 30 baseline entries preserved; 19 existing public URLs, sitemap, robots, canonical, IndexNow allowlist/mapping and private noindex routes unchanged; no new public URL."},
    {"pr": 171, "impact": "PATCH", "note": "Consent Registration Recovery: additive server-only RIS_TEST_USER_ALLOWLIST_ADDITIONAL union with unchanged primary RIS_TEST_USER_ALLOWLIST; honest consent status/error/gate messages; fail-closed reset of server-derived consent state on identity change/failed load; no wildcards/VITE exposure, no automatic consent, no weakened gates."}
  ],
  "status": "prepared",
  "releaseApproval": "pending",
  "trace": {
    "report": "docs/reports/REL-2026-12-20-2-17-0-RELEASE-CANDIDATE.md",
    "auditlog": "2026-12-20 · rel-2026-12-20-2-17-0 — RELEASE PREPARATION 2.17.0 (MINOR; #170, #171; OWNER P1–P3 APPROVAL; FINAL RELEASE APPROVAL PENDING)"
  }
}
```

### 2.3 Evidence Integration / Preservation

- Integrated additive closure evidence from local feature worktree unchanged: `docs/reports/JM-SEO-MARKETING-ORCHESTRA-D03C-PUSH-AND-PR-ACCEPTANCE.md`, `D04-CONTROLLED-MERGE-AND-MAIN-ACCEPTANCE.md`, `D05-RELEASE-PREPARATION-2.17.0.md`; D03C/D04/D05 reports and historical F00/SEO evidence remain unchanged; existing AI_AUDITLOG entries appended only.
- Integrated content cohort baseline addendum: `docs/marketing/seo-content-cohort-baseline-2026-12-20.json` and `docs/marketing/SEO-CONTENT-COHORT-BASELINE-2026-12-20.md` (19 total URLs, 12 changed, 7 unchanged, 12 IndexNow-accepted URLs, C-D06 deferred, F00 unchanged, external search data `ACCESS_BLOCKED`, no tracking).
- No historical released evidence or previous ledger records overwritten; only new closure docs and new ledger record added.

## 3. Release Notes (Deutsch)

Diese Version bündelt die Integration gezielter Keyword-Inhalte auf bestehenden öffentlichen Seiten mit der Wiederherstellung der Consent-Registrierung. Es gibt keine neue Produktimplementierung, keine neue Route, keine neue Abhängigkeit und keine Änderung an Sicherheits- oder Consent-Gates.

- **Keyword-Content-Integration (PR #170, MINOR):** Sieben genehmigte Keyword-Content-Kandidaten (`C-D01`, `C-D02`, `C-D03`, `C-D04`, `C-D05`, `C-D07`, `C-D08`; `C-D06` zurückgestellt) wurden in zwölf bestehende öffentliche HTML-Seiten integriert: `/ki-jobsuche`, `/lebenslauf-analyse`, sechs `/berufsfelder/*`-Seiten und vier `/regionen/*`-Seiten. Die 55 Keyword-Cluster, 48 Quellzeilen und 30 Baseline-Einträge bleiben erhalten; die 19 bestehenden öffentlichen URLs, Sitemap, Robots, Canonicals, IndexNow-Allowlist/-Mapping und private Noindex-Routen bleiben unverändert. Es wurde keine neue öffentliche URL angelegt.
- **Consent-Registration-Recovery (PR #171, PATCH):** Die sensible bestehende `RIS_TEST_USER_ALLOWLIST` bleibt unverändert; die optionale additive Server-Variable `RIS_TEST_USER_ALLOWLIST_ADDITIONAL` ergänzt exakt geprüfte `issuer|sub`-Einträge als Union, ohne Wildcards und ohne Client-Exposition. Fehlgeschlagene Consent-Statusabfragen zeigen ehrliche Status-/Fehlermeldungen statt falscher Textfassungs-/Mapping-Hinweise; bei Kontowechsel oder fehlgeschlagenem Load werden serverseitige Consent-/Grant-/Text-Zustände fail-closed verworfen. Es gibt keine automatische Zustimmung und keine abgeschwächten Gates.
- **Bekannte Grenzen:** Die tatsächliche Indexierung der 12 übermittelten URLs ist nicht bestätigt (`NOT_VERIFIED`; IndexNow HTTP 200 accepted ist keine Indexierungsbestätigung); Suchmaschinen-Performance-/Keyword-Daten bleiben `ACCESS_BLOCKED`. Ein frischer Production-Consent-Browser-E2E ist in diesem Lauf `ACCESS_BLOCKED` (keine authentifizierte QA-Sitzung; kein PASS behauptet); die Owner-Entscheidung akzeptiert die bestehende QA-Evidenz, unveränderten Consent-Code und lokale 85/85-Tests nur für die Release-Vorbereitung P1–P3. Die vorbestehende moderate npm-audit-Meldung bleibt ein separater Follow-up ohne Dependency-Upgrade oder Unterdrückung. Tests nutzen lokale/synthetische Daten und gemockte APIs; keine physische Geräte-, Live-RIS-/AWS-/Cognito-Abnahme und keine neue Produktimplementierung.

## 4. Release Notes (English)

This release combines targeted keyword content integration on existing public pages with the consent-registration recovery. It introduces no new product implementation, no new route, no new dependency and no weakening of security or consent gates.

- **Keyword content integration (PR #170, MINOR):** Seven approved keyword-content candidates (`C-D01`, `C-D02`, `C-D03`, `C-D04`, `C-D05`, `C-D07`, `C-D08`; `C-D06` deferred) were integrated into twelve existing public HTML pages: `/ki-jobsuche`, `/lebenslauf-analyse`, six `/berufsfelder/*` pages and four `/regionen/*` pages. The 55 keyword clusters, 48 source rows and 30 baseline entries are preserved; the 19 existing public URLs, sitemap, robots, canonicals, IndexNow allowlist/mapping and private noindex routes remain unchanged. No new public URL was created.
- **Consent registration recovery (PR #171, PATCH):** The sensitive primary `RIS_TEST_USER_ALLOWLIST` remains unchanged; the optional additive server-only `RIS_TEST_USER_ALLOWLIST_ADDITIONAL` extends it with exact `issuer|sub` entries as a union, without wildcards or client exposure. Failed consent status requests now show honest status/error messages instead of misleading text/mapping hints; on identity change or failed load server-derived consent/grant/text state is discarded fail-closed. There is no automatic consent and no weakened gate.
- **Known limits:** Actual indexing of the 12 submitted URLs is not confirmed (`NOT_VERIFIED`; IndexNow HTTP 200 accepted is not indexing confirmation); search performance/keyword data remain `ACCESS_BLOCKED`. A fresh Production Consent Browser E2E remains `ACCESS_BLOCKED` in this run (no authenticated QA session; no PASS claimed); the Owner decision accepts existing QA evidence, unchanged consent code and local 85/85 tests for release preparation P1–P3 only. The pre-existing moderate npm-audit notice remains a separate follow-up without dependency upgrade or suppression. Tests use local/synthetic data and mocked APIs; no physical-device or live RIS/AWS/Cognito acceptance and no new product implementation.

## 5. Quality Acceptance (P2)

| Gate | Result |
| --- | --- |
| Full serial regression (`npx vitest run --maxWorkers=1`) | **PASS** — 342 files passed, 3 skipped (345); 4063 tests passed, 5 skipped (4068); 791.93 s (started 09:31:14Z); exit 0 |
| Focused Consent / Privacy / RIS regression | **PASS** — 34 files / 323 tests, 19.36 s |
| Focused SEO / GEO gates | **PASS** — 19 files / 300 tests, 11.11 s |
| TypeScript + Production build (`npm run build`) | **PASS** — `tsc -b` + Vite build; version `2.17.0` |
| SEO build artifacts (`npm run seo:build`) | **PASS** — 19 sitemap routes, version `2.17.0` |
| Version/changelog consistency (`npm run release:check`) | **PASS** — package/lock both `2.17.0`; Footer contract; 42 release entries newest-first; 14 auditlog PRs covered/unresolved 0; log `release-check.log` |
| Build metadata (`npm run release:metadata`) | **PASS** — dynamic buildInfo version `2.17.0`, env development, SHA `8a38a0b`; log `release-metadata.log` |
| Release readiness / ledger integrity (`npm run release:readiness`) | **PASS** — current version `2.17.0`; ledger integrity PASS; consistency 0 findings; log `release-readiness.log` |
| Report index / Audit index / Reference integrity / `release:verify` | **PASS** — finalized after report/auditlog/index regeneration: 802 reports, 0 orphans, 0 new findings, drift none, reference integrity PASS, **`release:verify` 6/6 PASS**, `git diff --check` PASS; logs `release-audit-check.log`, `release-report-index.log`, `release-reference-integrity.log`, `release-verify.log` |
| Scope / Security invariants | **Attested with shell evidence** (`release-diff-scope.log`): tracked changes only `docs/**` + `package.json`/`package-lock.json` version-only lines; new files only `docs/**`; no changes to `api/**`, `src/**`, `public/**`, `tests/**`, `scripts/**`, `.github/**`, `vercel.json`, trust anchor, keyword intelligence/F00 files, ruleset, alerts, dependencies/resolved fields. No AWS/RIS/Cognito/allowlist mutation. |
| Existing worktree | Original feature worktree `/tmp/opencode/jm-seo-marketing-orchestra-d` and its D03C/D04/D05 local closure evidence untouched; release branch/worktree isolated from exact Main. D03C/D04/D05 reports + cohort baseline hashes identical in both worktrees (`release-evidence-hash-compare.log`); `REL-2026-12-20-2-17-0-RELEASE-CANDIDATE.md` was intentionally finalized from its D05 draft into this prep report. |

## 6. Independent Review (P2)

- **Reviewer:** `opencode-go/claude-haiku-5-5` (preferred reviewer; read-only independent review), session `ses_d6d5e6acaffeWKAF8vn5N6r3g0`.
- **Scope:** exact worktree `release/2.17.0` diff vs `8a38a0bb…`, version/lock/changelog/ledger consistency, sourceCommit binding, scope #170/#171 and exclusion of open drafts, preservation of D03C/D04/D05/cohort evidence, quality gates, no forbidden mutation/security change, owner P1–P3-only decision and no false live-pass claim.
- **Verdict:** **PASS-WITH-NOTES** — no CRITICAL/HIGH blocker, no release-prep blocker.
- **Notes and resolution:** MEDIUM gate logs missing → all release/audit/reference/verify logs saved and referenced; MEDIUM §5/§7 inconsistency → actual final numbers recorded in §7; MEDIUM diff-scope not shell-attested by reviewer → Commander shell attestation saved in `release-diff-scope.log`; LOW 85/85 scope undefined → defined in §1/§5; LOW dry-run trace wording vs final ledger trace → explained in §2.1; INFO review verdict/evidence hashes → recorded here and verified identical in both worktrees. No product code or gate logic correction was required; no second correction round needed (`MAX_CORRECTION_ROUNDS=2` not exhausted, 0 product correction rounds).

## 7. Closure / Evidence

- **Release branch:** `release/2.17.0` at source commit `8a38a0bb770fb75b6dd0eedfcf99b26b892c45ac`; isolated worktree `/tmp/opencode/jm-release-2.17.0-worktree`.
- **Final verification (pre-checkpoint working tree):** report index **802 reports / 4 nested / 1335 assets / 910 orphaned**, validation PASS regressions=0; audit index **802 linked / 0 orphans / 0 new findings**; reference integrity **PASS** (0 new findings; historical exceptions acknowledged); `release:verify` **6/6 PASS**; `git diff --check` **PASS**; scope diff attested unchanged product/security paths; evidence hashes D03C/D04/D05 + cohort baseline identical to feature worktree; all gate logs saved under `/tmp/opencode/jm-release-2-17-0/`.
- **Evidence artifacts:** `/tmp/opencode/jm-release-2-17-0/` — `prepare-release-dry-run-p1.txt`, `release-build.log`, `release-seo-build.log`, `release-full-suite.log`, `release-consent-privacy-ris.log`, `release-seo-geo.log`, `release-check.log`, `release-metadata.log`, `release-readiness.log`, `release-audit-check.log`, `release-report-index.log`, `release-reference-integrity.log`, `release-verify.log`, `release-diff-scope.log`, `release-evidence-hash-compare.log`, `release-consent-files.txt`, `release-seo-geo-files.txt`.
- **Next gates (not executed here):** signed release checkpoint on `release/2.17.0`; controlled non-force push; Draft Release-PR creation; required checks and Vercel Preview verification; STOP for exact-head final merge/release approval. Final release merge, Production rollout, signed tag `v2.17.0`, GitHub Release and lifecycle closure are separate, not yet approved actions.
- **Fresh Consent Live Acceptance remains OPEN:** `PRODUCTION_CONSENT_E2E=ACCESS_BLOCKED` (no authenticated QA session; no fresh PASS claim); prior evidence is accepted only for P1–P3 by explicit Owner decision.
