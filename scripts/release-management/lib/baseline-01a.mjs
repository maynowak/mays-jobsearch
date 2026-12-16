// Historical baseline frozen from JM-RELEASE-MANAGEMENT-01A discovery (2026-11-30).
// Source of evidence: docs/reports/JM-RELEASE-MANAGEMENT-01A-EXECUTION_LOG.md (Final Gate).
// This file documents historical exceptions. It must never be used to hardcode
// current inventory counts — live counts are always computed from the repository.
export const BASELINE_01A = Object.freeze({
  source: "docs/reports/JM-RELEASE-MANAGEMENT-01A-EXECUTION_LOG.md",
  date: "2026-11-30",
  classifiedReports: 611,
  duplicates: 0,
  missingReports: [
    {
      path: "docs/reports/JOBMATCHER-RIS-COGNITO-INTEGRATION-01-EXECUTION_LOG.md",
      evidence:
        "Backtick reference in auditlog entry 2026-11-05 · JM-WORKTREE-CONSOLIDATION-01; file absent on disk (01A §3).",
    },
    {
      path: "docs/reports/27-11-JM-DEMO-EXIT-01-EXECUTION_LOG.md",
      evidence:
        "Markdown link (2x) in docs/AI_AUDITLOG.md; target absent, neighbouring DEMO-01 reports exist (01A §3).",
    },
  ],
  unresolvedShaTokens: [
    {
      token: "c3fe23a",
      evidence: "Auditlog line 'HEAD: c3fe23a (MAYS-AURORA-GLASS-DASHBOARD-06-FINAL)' — object not in clone (01A §3).",
    },
    {
      token: "1e6dd34",
      evidence:
        "Auditlog line 'merge commit 1e6dd34' of integration/mays-p3-jobsearch — object not in clone (01A §3).",
    },
  ],
  unreferencedReports: 317,
  orphanAssets: 840,
  brokenLinks: Object.freeze({
    "wiki-style-unpublished": 23,
    "root-relative-written-in-docs": 4,
    "missing-target": 2,
    "absolute-path-github-valid": 2,
    "absolute-path-missing": 1,
  }),
  prsVerified: 41,
  shaTokenClasses: Object.freeze({
    numericRunOrDeploymentIds: 23,
    uuidFragments: 21,
    crossRepoRis: 26,
    crossRepoMaysOrders: 1,
    contentHashAbbreviations: 3,
    unresolved: 2,
  }),
  "docs/reports/JM-SEO-SEARCH-CONSOLE-REDIRECT-INDEXING-01.md":
    "Added by JM-SEO-SEARCH-CONSOLE-REDIRECT-INDEXING-01 (redirect/indexing re-audit and public legal-page canonical); registered at creation.",
   "docs/reports/REL-2026-12-03-RELEASE-CANDIDATE.md":
    "Added by REL-2026-12-03 (2.3.0 release candidate); registered at creation.",
   "docs/reports/JM-MEGA-UX-FINAL-01.md":
    "Added by JM-MEGA-UX-FINAL-01/02 (Career Intelligence Command Center and demo layout isolation); registered at creation.",
   "docs/reports/REL-2026-12-03-2.4.0-RELEASE-CANDIDATE.md":
    "Added by REL-2026-12-03-2.4.0 (Career Intelligence Command Center release candidate); registered at creation.",
 });

// Reports added by the release-management tasks themselves (explicit accounting,
// Phase C/E). Paths absent from the repository are ignored by validation.
export const ACCOUNTED_REPORTS = Object.freeze({
  "docs/reports/JM-SEO-PRODUCT-FAVICON-01.md":
    "Added by JM-SEO-PRODUCT-FAVICON-01 (consistent public favicon assets and direct-subpage references); registered at creation.",
  "docs/reports/JM-SEO-INDEXING-CONSOLIDATION-01.md":
    "Added by JM-SEO-INDEXING-CONSOLIDATION-01 (branch reconciliation and handoff; documentation only).",
  "docs/reports/JM-REL-REPORT-INDEX-DETERMINISM-01.md":
    "Added by JM-REL-REPORT-INDEX-DETERMINISM-01 (deterministic SHA token classification and report-index recovery).",
  "docs/reports/JM-SEO-METADATA-QUALITY-01.md":
    "Added by JM-SEO-METADATA-QUALITY-01 (landing metadata length/social consistency remediation); registered at creation.",
  "docs/reports/REL-2026-12-09-2-12-3-RELEASE-CANDIDATE.md":
    "Added by JM-SEO-METADATA-QUALITY-02 (2.12.3 Public Metadata Quality PATCH candidate); registered at creation.",
  "docs/reports/REL-2026-12-09-2-12-2-RELEASE-CANDIDATE.md":
    "Added by JM-SEO-PRODUCT-FAVICON-02 (2.12.2 Public Favicon Consistency PATCH candidate); registered at creation.",
  "docs/reports/REL-2026-12-09-2-12-1-RELEASE-CANDIDATE.md":
    "Added by JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-02 (IndexNow 2.12.1 PATCH candidate); registered at creation.",
  "docs/reports/JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01.md":
    "Added by JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01 (paginated IndexNow predecessor detection and fail-closed hardening); registered at creation.",
  "docs/reports/REL-2026-12-09-2-12-0-RELEASE-CANDIDATE.md":
    "Added by JM-SEO-PRODUCT-PAGES-05 (Public Product Pages & SEO 2.12.0 release preparation); registered at creation.",
  "docs/reports/JM-SEO-PRODUCT-PAGES-04.md":
    "Added by JM-SEO-PRODUCT-PAGES-04 (Orchestra B04 final acceptance, IndexNow dry-run and release-readiness); registered at creation.",
  "docs/reports/JM-SEO-PRODUCT-PAGES-03.md":
    "Added by JM-SEO-PRODUCT-PAGES-03 (Orchestra B03 five-page terminology, navigation and fictional matching example consolidation); registered at creation.",
  "docs/reports/JM-SEO-PRODUCT-PAGES-02.md":
    "Added by JM-SEO-PRODUCT-PAGES-02 (Orchestra B02 three additional public product pages); registered at creation.",
  "docs/reports/JM-SEO-PRODUCT-PAGES-01.md":
    "Added by JM-SEO-PRODUCT-PAGES-01 (Orchestra B01 public product pages); registered at creation.",
  "docs/reports/JM-SEO-MARKETING-STRATEGY-01.md":
    "Added by JM-SEO-MARKETING-STRATEGY-01 (Orchestra A SEO and marketing strategy); registered at creation.",
  "docs/reports/JM-MULTITAB-SESSION-INTEGRITY-01.md":
    "Added by JM-MULTITAB-SESSION-INTEGRITY-01 (multi-tab session integrity); registered at creation.",
  "docs/reports/REL-2026-12-05-2.5.1-SECURITY-PATCH.md":
    "Added by REL-2026-12-05-2.5.1 (Security PATCH candidate); registered at creation.",
  "docs/reports/REL-2026-12-06-2.7.0-RELEASE-CANDIDATE.md":
    "Added by REL-2026-12-06-2.7.0 (Advanced UX MINOR candidate); registered at creation.",
  "docs/reports/REL-2026-12-06-2.7.1-RELEASE-CANDIDATE.md":
    "Added by REL-2026-12-06-2.7.1 (JM-UX-57 sidebar PATCH); registered at creation.",
  "docs/reports/REL-2026-12-06-2.7.2-RELEASE-CANDIDATE.md":
    "Added by REL-2026-12-06-2.7.2 (Translation repair PATCH); registered at creation.",
  "docs/reports/REL-2026-12-06-2.7.3-RELEASE-CANDIDATE.md":
    "Added by REL-2026-12-06-2.7.3 (Translation resilience PATCH); registered at creation.",
  "docs/reports/JM-AUDITLOG-RECONCILIATION-01.md":
    "Added by JM-AUDITLOG-RECONCILIATION-01 (docs-only audit backlog); registered at creation.",
  "docs/reports/JM-QSI-ARCHITECTURE-GATE.md":
    "Added by JM-QSI-01 (architecture gate); registered at creation.",
  "docs/reports/JM-QSI-SECURITY-API-01.md":
    "Added by JM-QSI-01 (API security/cost report); registered at creation.",
  "docs/reports/JM-UX-52A-ATS-LANGUAGE.md":
    "Added by JM-UX-52A (ATS language report); registered at creation.",
  "docs/reports/JM-AI-QUALITY-01.md":
    "Added by JM-AI-QUALITY-01 (matching quality report); registered at creation.",
  "docs/reports/JM-QSI-AUTH-CONSENT-RIS-ACCEPTANCE.md":
    "Added by JM-QSI-01 (auth/consent/RIS acceptance); registered at creation.",
  "docs/reports/JM-QSI-MULTI-TAB-BROWSER.md":
    "Added by JM-QSI-01 (multi-tab/browser evidence); registered at creation.",
  "docs/reports/REL-2026-12-06-2.8.0-RELEASE-CANDIDATE.md":
    "Added by REL-2026-12-06-2.8.0 (Quality & Security Intelligence MINOR candidate); registered at creation.",
  "docs/reports/REL-2026-12-07-2.9.0-RELEASE-CANDIDATE.md":
    "Added by REL-2026-12-07-2.9.0 (MOCEF exchange MINOR candidate); registered at creation.",
  "docs/reports/REL-2026-12-07-2-9-1-RELEASE-CANDIDATE.md":
    "Added by REL-2026-12-07-2-9-1 (MOCEF checkbox PATCH candidate); registered at creation.",
  "docs/reports/JM-MOCEF-UX-HOTFIX-01.md":
    "Added by JM-MOCEF-UX-HOTFIX-01 (MOCEF checkbox runtime regression); registered at creation.",
  "docs/reports/REL-2026-12-07-2-10-1-RELEASE-CANDIDATE.md":
    "Added by REL-2026-12-07-2-10-1 (MOCEF checkbox hotfix PATCH candidate); registered at creation.",
  "docs/reports/JM-CAREER-INTELLIGENCE-ARCHITECTURE-01.md":
    "Added by JM-CAREER-INTELLIGENCE-ARCHITECTURE-01 (MOCEF architecture); registered at creation.",
  "docs/reports/REL-2026-12-04-2.5.0-RELEASE-CANDIDATE.md":
    "Added by REL-2026-12-04-2.5.0 (Nested Orchestra release candidate); registered at creation.",
  "docs/reports/REL-2026-12-04-2.6.0-RELEASE-CANDIDATE.md":
    "Added by REL-2026-12-04-2.6.0 (Unified Results MINOR release candidate); registered at creation.",
  "docs/reports/JM-UX-54A-ACTIVITY-INDICATOR.md":
    "Added by JM-UX-54A (runtime activity indicator correction); registered at creation.",
  "docs/reports/JM-UX-54B-UPPER-STATUS-ACTIVITY.md":
    "Added by JM-UX-54B (upper status activity indicator orchestra); registered at creation.",
  "docs/reports/JM-MEGA-NESTED-ORCHESTRA-01.md":
    "Added by JM-MEGA-NESTED-ORCHESTRA-01 (job detail, loaded-result search, visual intelligence); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01A-EXECUTION_LOG.md":
    "Added by JM-RELEASE-MANAGEMENT-01A (discovery report); registered in JM-REL-01B Phase C.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01B-EXECUTION_LOG.md":
    "Added by JM-REL-01B (module execution report); registered in Phase E.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01C-EXECUTION_LOG.md":
    "Added by JM-REL-01C (reference and link integrity checker execution report); registered in Phase C.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01E-QA-EXECUTION-LOG.md":
    "Added by JM-REL-01E-QA (reconciliation and hardening execution report); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01F-EXECUTION-LOG.md":
    "Added by JM-REL-01F (changelog reconciliation and final review); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01E-QA-01F-CONSOLIDATED-REPORT.md":
    "Added by the consolidated 01E-QA/01F closure (end-state verification report); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01G-EXECUTION-LOG.md":
    "Added by JM-REL-01G (release policy and version automation); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-01H-EXECUTION-LOG.md":
    "Added by JM-REL-01H (final integration and PR gates); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-02-ACCEPTANCE-REPORT.md":
    "Added by JM-REL-02 (independent final acceptance); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-03D-SEC-EXECUTION-LOG.md":
    "Added by JM-REL-03D-SEC (security remediation and legacy CodeQL investigation); registered at creation.",
  "docs/reports/JM-RELEASE-MANAGEMENT-ACCEPTANCE-01.md":
    "Added by JM-47 (G05-D acceptance report); registered at creation.",
  "docs/reports/JM-REL-03D-POST-MERGE-EXECUTION_LOG.md":
    "Added by JM-REL-03D-POST-MERGE (index lifecycle fix execution log); registered at creation.",
  "docs/reports/JM-ACCOUNT-MANAGEMENT-01.md":
    "Added by PR #95 / G05-A (#92 account management); registered during JM-PR95 integration.",
  "docs/reports/JM-CONSENT-MOBILE-UX-01.md":
    "Added by PR #95 / G05-A (#91 consent mobile UX); registered during JM-PR95 integration.",
  "docs/reports/JM-CV-MOBILE-UPLOAD-02.md":
    "Added by PR #95 / G05-A (#89 mobile CV upload); registered during JM-PR95 integration.",
  "docs/reports/JM-MOBILE-RESPONSIVE-01.md":
    "Added by PR #95 / G05-A (#93 responsive UX); registered during JM-PR95 integration.",
  "docs/reports/JM-PROFILE-LOADING-UX-01.md":
    "Added by PR #95 / G05-A (#90 profile loading UX); registered during JM-PR95 integration.",
  "docs/reports/JM-RELEASE-CONSOLIDATION-01.md":
    "Added by PR #95 / G05-A (consolidated integration report); registered during JM-PR95 integration.",
  "docs/reports/JM-PR95-RECONCILIATION-01-EXECUTION_LOG.md":
    "Added by JM-PR95-RECONCILIATION-01 (local integration execution log); registered at creation.",
  "docs/reports/JM-PRODUCTION-UX-ACCEPTANCE-01.md":
    "Added by JM-PRODUCTION-UX-ACCEPTANCE-01 (JM-UX-01…04 production UX corrections); registered at creation.",
  "docs/reports/JM-MAINTENANCE-01.md":
    "Added by PR #96 (G05-B maintenance increment); registered during G03 integration.",
  "docs/reports/JM-MAINTENANCE-VERCEL-02B-EXECUTION-LOG.md":
    "Added by PR #96 (deployment batching); registered during G03 integration.",
  "docs/reports/JM-MAINTENANCE-VERCEL-02C-PUSH-PREFLIGHT-BLOCKED.md":
    "Added by PR #96 (push preflight); registered during G03 integration.",
  "docs/reports/JM-MAINTENANCE-VERCEL-02D-EXECUTION-LOG.md":
    "Added by PR #96 (controlled reconciliation); registered during G03 integration.",
  "docs/reports/JM-RIS-CONSENT-UX-02.md":
    "Added by PR #96 (historical consent documentation); registered during G03 integration.",
  "docs/reports/XREPO-JM-RIS-CONSENT-FINAL-01.md":
    "Added by PR #96 (cross-repo consent final evidence); registered during G03 integration.",
  "docs/reports/XREPO-JM-RIS-CONSENT-LIVE-E2E-02.md":
    "Added by PR #96 (cross-repo live E2E evidence); registered during G03 integration.",
  "docs/reports/XREPO-RIS-CONSENT-RECOVERY-01.md":
    "Added by PR #96 (consent recovery evidence); registered during G03 integration.",
  "docs/reports/XREPO-RIS-CONSENT-RECOVERY-03.md":
    "Added by PR #96 (consent recovery evidence); registered during G03 integration.",
});

// New evidence assets added by release integrations. Exact paths only: this keeps
// the orphan regression check hard for every other asset while explicitly
// accounting for the screenshots introduced by the consolidated integration.
export const ACCOUNTED_ASSETS = Object.freeze([
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/job-detail-390-facts.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-active-1440.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-filtered-kubernetes-1440.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-fullpage-1440.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-fullpage-390.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-idle-release-1440.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-toolbar-chips-1440.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-toolbar-chips-kubernetes-1440.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/intelligence-compact-390.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/job-detail-1440.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/job-detail-390.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-1280.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-1920.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-390-matched.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-390.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-768.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-filtered-1440.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-idle-1440.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-matched-1440.png",
  "docs/reports/assets/JM-MEGA-NESTED-ORCHESTRA-01/search-results-1440.png",
  "docs/reports/assets/JM-ACCOUNT-MANAGEMENT-01/desktop-account.png",
  "docs/reports/assets/JM-ACCOUNT-MANAGEMENT-01/mobile-account.png",
  "docs/reports/assets/JM-CONSENT-MOBILE-UX-01/01-status-loading-mobile.png",
  "docs/reports/assets/JM-CONSENT-MOBILE-UX-01/02-consent-required-mobile.png",
  "docs/reports/assets/JM-CONSENT-MOBILE-UX-01/03-disabled-checkbox-desktop.png",
  "docs/reports/assets/JM-CONSENT-MOBILE-UX-01/04-processing-desktop.png",
  "docs/reports/assets/JM-CONSENT-MOBILE-UX-01/05-success-desktop.png",
  "docs/reports/assets/JM-CONSENT-MOBILE-UX-01/06-technical-error-mobile.png",
  "docs/reports/assets/JM-CONSENT-MOBILE-UX-01/07-status-unknown-mobile.png",
  "docs/reports/assets/JM-MOBILE-RESPONSIVE-01/after-authed-no-demo-banner.png",
  "docs/reports/assets/JM-MOBILE-RESPONSIVE-01/after-back-to-top-compact.png",
  "docs/reports/assets/JM-MOBILE-RESPONSIVE-01/after-back-to-top-dialog-guard.png",
  "docs/reports/assets/JM-MOBILE-RESPONSIVE-01/after-demo-banner-no-header-overlap.png",
  "docs/reports/assets/JM-MOBILE-RESPONSIVE-01/after-demo-banner-touch.png",
  "docs/reports/assets/JM-MOBILE-RESPONSIVE-01/after-header-mini-menu.png",
  "docs/reports/assets/JM-MOBILE-RESPONSIVE-01/before-authed-demo-banner.png",
  "docs/reports/assets/JM-MOBILE-RESPONSIVE-01/before-back-to-top-behind-dialog.png",
  "docs/reports/assets/JM-MOBILE-RESPONSIVE-01/before-back-to-top-wide.png",
  "docs/reports/assets/JM-MOBILE-RESPONSIVE-01/before-demo-banner-header-overlap.png",
  "docs/reports/assets/JM-MOBILE-RESPONSIVE-01/before-demo-banner-touch.png",
  "docs/reports/assets/JM-MOBILE-RESPONSIVE-01/before-header-mini-menu.png",
  "docs/reports/assets/JM-PROFILE-LOADING-UX-01/desktop-loading.png",
  "docs/reports/assets/JM-PROFILE-LOADING-UX-01/desktop-retry-after.png",
  "docs/reports/assets/JM-PROFILE-LOADING-UX-01/desktop-retry-error.png",
  "docs/reports/assets/JM-PROFILE-LOADING-UX-01/desktop-status.png",
  "docs/reports/assets/JM-PROFILE-LOADING-UX-01/mobile-status.png",
  "docs/reports/assets/JM-PROFILE-LOADING-UX-01/mobile-unknown-consent.png",
  "docs/reports/assets/JM-RELEASE-CONSOLIDATION-01/desktop-1440-landing.png",
  "docs/reports/assets/JM-RELEASE-CONSOLIDATION-01/desktop-1440-register.png",
  "docs/reports/assets/JM-RELEASE-CONSOLIDATION-01/desktop-1440-search.png",
  "docs/reports/assets/JM-RELEASE-CONSOLIDATION-01/mobile-390-landing.png",
  "docs/reports/assets/JM-RELEASE-CONSOLIDATION-01/mobile-390-privacy.png",
  "docs/reports/assets/JM-RELEASE-CONSOLIDATION-01/mobile-390-search.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-career-context-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-career-context-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-career-dashboard-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-career-dashboard-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-help-general-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-help-general-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-help-workflow-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-help-workflow-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-mobile-drawer-320.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-mobile-drawer-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-mobile-drawer-430.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-mocef-workspace-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-mocef-workspace-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-profile-switcher-320.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-profile-switcher-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-profile-switcher-430.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-watchlist-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/before/b-watchlist-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-career-context-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-career-context-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-career-dashboard-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-career-dashboard-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-help-general-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-help-general-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-help-workflow-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-help-workflow-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-mobile-drawer-320.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-mobile-drawer-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-mobile-drawer-430.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-mocef-export-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-mocef-workspace-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-mocef-workspace-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-profile-desktop-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-profile-switcher-320.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-profile-switcher-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-profile-switcher-430.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-watchlist-collapsed-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-watchlist-collapsed-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-watchlist-expanded-1440.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/after/a-watchlist-expanded-390.png",
  "docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/contrast-results.json",
]);

// Reports added to this branch by MAYS-AUDIT-REPORTING-RELEASE-01. Each entry names the
// task that produced the report and why it exists, so the accounting stays individual
// rather than a blanket allowance. Paths absent from the repository are ignored.
export const ACCOUNTED_REPORTS_POST_01A = Object.freeze({
  "docs/reports/24-01-JM-AUDIT-GOVERNANCE-QUALITY-GATE-01-EXECUTION_LOG.md":
    "Execution log of JM-AUDIT-GOVERNANCE-QUALITY-GATE-01; carried into the release branch as audit evidence.",
  "docs/reports/26-01-JM-AUDIT-GOVERNANCE-QUALITY-GATE-01-INTEGRATION-EXECUTION_LOG.md":
    "Integration execution log of JM-AUDIT-GOVERNANCE-QUALITY-GATE-01; carried into the release branch as audit evidence.",
  "docs/reports/26-02-OC-TUI-CONSOLIDATION-01-TESTER-SHELL-INVENTORY.md":
    "Tester shell inventory of OC-TUI-CONSOLIDATION-01; carried into the release branch as audit evidence.",
  "docs/reports/26-03-OC-TUI-CONSOLIDATION-01-NATIVE-ACCEPTANCE-BLOCKED.md":
    "Native acceptance record of OC-TUI-CONSOLIDATION-01 documenting a blocked result; carried into the release branch as audit evidence.",
  "docs/reports/27-01-OC-NATIVE-CONFIG-02-TASK-COMMANDER-INTEGRATION.md":
    "OC native configuration record (task commander integration); carried into the release branch as audit evidence.",
  "docs/reports/27-02-OC-NATIVE-CONFIG-02-ACCEPTANCE-BLOCKED.md":
    "OC native configuration record (acceptance blocked); carried into the release branch as audit evidence.",
  "docs/reports/27-03-OC-NATIVE-CONFIG-03-REGULAR-TUI-INTEGRATION.md":
    "OC native configuration record (regular TUI integration); carried into the release branch as audit evidence.",
  "docs/reports/28-01-OC-NATIVE-CONFIG-03-INTEGRATION-PREPARATION.md":
    "OC native configuration record (integration preparation); carried into the release branch as audit evidence.",
  "docs/reports/28-02-OC-NATIVE-CONFIG-03-INTEGRATION-REVIEW.md":
    "OC native configuration record (integration review); carried into the release branch as audit evidence.",
  "docs/reports/28-03-OC-NATIVE-CONFIG-03-INDEPENDENCE-GATE.md":
    "OC native configuration record (independence gate evidence); carried into the release branch as audit evidence.",
  "docs/reports/28-04-OC-NATIVE-CONFIG-03-HA-ROOT-CAUSE.md":
    "OC native configuration record (root cause analysis); carried into the release branch as audit evidence.",
  "docs/reports/28-05-OC-NATIVE-CONFIG-03-V2-GUARD-COMPATIBILITY.md":
    "OC native configuration record (V2 guard compatibility); carried into the release branch as audit evidence.",
  "docs/reports/29-01-JM-AUDITLOG-TEMPLATE-RESTORE-01-EXECUTION_LOG.md":
    "Execution log of JM-AUDITLOG-TEMPLATE-RESTORE-01; carried into the release branch as audit evidence.",
  "docs/reports/MAYS-AUDIT-REPORTING-RELEASE-01.md":
    "Release report of MAYS-AUDIT-REPORTING-RELEASE-01 (16 sections); registered at creation.",
  "docs/reports/RELEASE-01B-HOOK-RECOVERY-AND-REDACTION.md":
    "Hook recovery, negative acceptance and audit redaction record of MAYS-AUDIT-REPORTING-RELEASE-01; registered at creation.",
  "docs/reports/RELEASE-01C-QUALITY-GATE-AND-ENFORCEMENT.md":
    "Read-only assessment of server-side enforcement, merge exemptions and --no-verify; registered at creation.",
  "docs/reports/RELEASE-01D-CLOSURE-REVIEW.md":
    "Closure review record with the finding classification and the corrected blocker; registered at creation.",
  "docs/reports/RELEASE-01F-GOVERNANCE-INTEGRATION.md":
    "Application of the release governance and measurement of the index drift; registered at creation.",
  "docs/reports/RELEASE-01G-LEDGER-RECONCILIATION.md":
    "Individual reconciliation of the 18 accounted reports and 4 SHA tokens, and the measured index drift; registered at creation.",
});

// SHA tokens that first appeared after the 01A discovery of 2026-11-30. Kept separate
// from BASELINE_01A on purpose: the 01A list stays frozen, and every token here carries
// its own verification. A token is only listed once it has been checked against a real
// object or against the auditlog text that quotes it.
export const POST_01A_SHA_TOKENS = Object.freeze([
  {
    token: "3276e65",
    classification: "crossRepoMaysAgents",
    evidence:
      "mays-opencode-agents commit 3276e65 (2026-12-10, 'docs: OC-TUI-CONSOLIDATION-01 phase A reconciliation log'); verified with git cat-file -t in the agent repository. Not an object of this repository.",
  },
  {
    token: "4b570f2",
    classification: "crossRepoMaysAgents",
    evidence:
      "mays-opencode-agents commit 4b570f2 (2026-12-11, 'fix(guard): a missing policy no longer blocks the primary turn'); verified with git cat-file -t in the agent repository.",
  },
  {
    token: "9f00388",
    classification: "crossRepoMaysAgents",
    evidence:
      "mays-opencode-agents commit 9f00388 (2026-12-11, 'refactor(guard): rename guardRootProject to codingGuard2026Project'); verified with git cat-file -t in the agent repository.",
  },
  {
    token: "f5235ca",
    classification: "historicalExampleToken",
    evidence:
      "Quoted in auditlog entry 2026-12-11 · JM-AUDITLOG-CONSOLIDATION-01 as a stale example from a removed second index section. No object of this name exists in either repository; it is not a commit reference.",
  },
]);
