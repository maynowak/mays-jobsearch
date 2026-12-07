# JM-QSI-AUTH-CONSENT-RIS-ACCEPTANCE

- **Status:** Jobsearch-side C1/C5 local evidence PASS; C2/C4 write guard implemented; live authenticated acceptance PENDING.
- **Boundary:** no RIS repo/AWS/Cognito inspection or mutation; no new RIS contract.

| Scenario | Status | Evidence / remaining |
|---|---|---|
| C1 anonymous | PASS (local) | Guest search and session-only application/CV paths; no forced login |
| C2 signed in, no storage consent | PARTIAL → server-side write guard implemented | Remote reads remain possible for existing authorized data; BFF POST/PATCH require GRANTED; tests added |
| C3 signed in, valid consent | PARTIAL / PENDING | Existing grant/read tests; live grant/reload unavailable without authorized identity; historical RIS Art. 9/text proof issue remains external |
| C4 refused/withdrawn | PARTIAL → server-side write guard + error mapping | Writes blocked by BFF; GET/export/DELETE remain available; 403 code maps to `storage_consent_required` |
| C5 RIS unavailable | PASS (local/synthetic) | Fail-closed 503, session search preserved, no automatic paid retry |
| Live Cognito/multi-tab | PENDING | Synthetic multi-tab 21/21 Chromium PASS; no real identity |

The repository still does not claim full account erasure, export, declined/reconsent states or RIS backup deletion; those remain external/contract items.
