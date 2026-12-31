# HR Wave B — No-Fix Rationale

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-WAVE-B-TARGETED-FIX-01` |
| Parent Task | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `OWNER_REVIEW_AND_FIX_DECISION_PREPARATION` |
| Execution Mode | `DOCS_ONLY_DECISION_PREPARATION` |
| Datum | 2026-12-31 |
| Branch | `docs/m-hr-product-roadmap-01` |
| Baseline lokal | `f76556ed71a9d351f3a5419dba0e4bc4e9693f01` · Tree `ba155464f55f9d32fc37da63a9dacf5b981a178f` |
| Expected Remote | `c7a44cdcd532e65c47dfade66eeb41479341244e` — unverändert, kein Push |
| Getestetes Produkt | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` · `a88c2f7` (erwartete SHA `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef`) |
| Produktziel | `A_LOCAL_HR_ASSISTANT` |
| Wave B | `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED` · `WAVE_B_FORMAL_ACCEPTANCE: NOT_GRANTED` |
| Grenzen | Nur Dokumentation/Entscheidungsvorbereitung. Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine neuen Browser-/Produkt-/Screenreader-Tests; kein Push/PR/Merge/Release/Tag/Deployment; keine externe AI. |

## 1. Back-to-Top / Demo-Reset — `OBSERVED_NOT_REPRODUCED`

- **Status:** `WAF-03 / WB-02` = `OBSERVED_NOT_REPRODUCED`; `OD-HR-07` = `PENDING_OWNER`; `WB-OD-04` = `APPROVED / REQUEST_MORE_EVIDENCE` (unverändert).
- **Evidenz:** Back-to-Top in allen 12 Viewport-/Sprachzellen funktional; Extra-Test 320–1440 px × 500 px Höhe, Übersicht/Recruiting, oben/Mitte/unten, effektive 200 %/400 %-Reflow-Breiten; keine Überdeckung Demo-Reset, keine blockierte Aktion reproduziert; Demo-Reset in allen 12 Zellen funktional.
- **Beobachtung:** Bei effektivem 400 %-Proxy (360 px) am absoluten Seitenende lag der sticky Back-to-Top-Anchor oberhalb des Viewports; keine Blockade/kein Demo-Reset-Overlap; nicht als Defekt klassifiziert.
- **Empfehlung:** **`NO_FIX_WITHOUT_REPRODUCED_DEFECT`** — keine Layout-/Logikänderung, keine automatische Schließung; historische Beobachtung bleibt erhalten; neue Evidenz/Reproduktion nur bei separater Freigabe.

## 2. Browser-Konsole — `NOT_REPRODUCED_IN_CLEAN_PROFILES`

- **Finding:** `WB-EV-CONSOLE-01 / B4`; Originalmeldung `Error sending browser metadata to extension: [object Object]` (Browserbericht B4, S. 6, „wiederholt“); Herkunft nicht sicher zugeordnet.
- **Neue Evidenz:** Sauberes Chromium 153/Playwright 1.63 (keine Erweiterungen): 0 Vorkommen; Firefox 155/Playwright: 0 Vorkommen; 0 Console-/Page-Errors; `applicationDefectConfirmed: false`, `rootCauseVerified: false`.
- **Empfehlung:** **`NO_APPLICATION_FIX_WITHOUT_ATTRIBUTION`** — keine Produktkorrektur, keine Ursachenbehauptung, kein automatischer Abschluss; Original bleibt `UNATTRIBUTED`; weitere Abklärung nur mit sauberem/Erweiterungs-Vergleichsprofil nach separater Freigabe.

## 3. Technische Isolation — `TC_10_OF_10_PASS`

- **Status:** TC `10/10 PASS` in Chromium; Baseline 8 unique Requests (inkl. `GET /api/models 200`), 0 neue HR-Requests, 0 Foreign Requests, 0 Console-/Page-Errors; Storage nur klassifizierte bestehende App-Schlüssel (`mj-lang`, `mj-demo-mode-open`, `mj-may-help-open`, `tour-01a-banner-expanded`) und Gast-Recovery-Bereinigung; keine HR-/Synthetic-Daten; Reload ohne HR-Draft; Offline-Suche funktional; Workspace-Isolation HR↔Career korrekt.
- **Firefox-Umgebungsbeobachtung:** 3 Foreign-Request-Events an `https://vercel.live` (Preview-Toolbar/Infrastruktur), keine HR-Daten/externe AI; Chromium-Kampagne 0 Foreign Requests; kein Produktdefekt.
- **Empfehlung:** **Baseline erhalten; keine neue Backend-, Persistenz- oder Integrationsarbeit**; keine Änderung an TC-Ergebnissen oder formalen WB-AC.

## 4. Non-Fix-Matrix

| Kandidat | Status | Empfehlung | Neue Owner-Entscheidung? |
| --- | --- | --- | --- |
| Back-to-Top/Demo-Reset | `OBSERVED_NOT_REPRODUCED` | `NO_FIX_WITHOUT_REPRODUCED_DEFECT` | Nein; OD-HR-07 bleibt PENDING_OWNER |
| Browserkonsole | `NOT_REPRODUCED` in sauberen Profilen; Original `UNATTRIBUTED` | `NO_APPLICATION_FIX_WITHOUT_ATTRIBUTION` | Nein |
| Technische Isolation | `TC 10/10 PASS` | Baseline erhalten; keine Backend-/Persistenzarbeit | Nein |
