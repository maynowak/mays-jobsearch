# HR Wave B — Network & Storage Results

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-WAVE-B-EVIDENCE-TEST-01` |
| Parent Task | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `WAVE_B_CONTROLLED_EVIDENCE_TESTING` |
| Execution Mode | `CONTROLLED_TEST_EXECUTION` |
| Datum | 2026-12-31 |
| Branch | `docs/m-hr-product-roadmap-01` |
| Dokumentations-Baseline | `11530cc598317e9626db0b0c0e2b130df44101fb` |
| Getestete Preview | `Mays Jobsearch` · `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7` · `2.18.0` · `https://mays-jobsearch-imxq558ti-maymilly.vercel.app/` |
| Produktziel | `A_LOCAL_HR_ASSISTANT` |
| Quellenbaseline | `Mays-Jobsearch-HR-Wave-B-Browserbericht-2026-12-31.pdf` · 10 S. · SHA-256 `5e8fba34730964a998876cde9eeed51aad98dac956bd04c0261b59496c745dd2` |
| Offizielle WB-AC | `12` / `0 PASS` / `0 FAIL` / `12 NOT_STARTED` — unverändert |
| Grenzen | DOCS_ONLY Evidence; keine Produkt-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; kein Push/PR/Merge/Release/Tag/Deployment; keine externe AI. |

## 1. Ergebnis

| Kennzahl | Wert |
| --- | ---: |
| `TC_TOTAL_EXPECTED` | 10 |
| `TC_PASS` | 10 (Chromium/Playwright) |
| `TC_FAIL` | 0 |
| `TC_PARTIAL` | 0 |
| `TC_NOT_RUN` | 0 |
| `TC_BLOCKED` | 0 |

## 2. Basismessung und Ergebnis je Prüfbereich

**Baseline (frischer Chromium-Kontext, `/profil` vor HR-Aktionen):** 16 Request-Events / 8 unique Requests — `GET /profil 200`; JS/CSS/3 Profilbilder; `GET /api/models 200`; alle same-origin `https://mays-jobsearch-imxq558ti-maymilly.vercel.app`; 0 Foreign Requests; 0 Console-/Page-Errors.

| Test | Status | Beobachtung / Evidenz |
| --- | --- | --- |
| `WB-NET-01` | **PASS** | baselineRequests=8; unique=GET /profil -> 200, GET /assets/main-BzHz7gio.js -> 200, GET /assets/main-BjV-82Wg.css -> 200, GET /assets/jm-profile-globe-CwFftMgV.webp -> 200, GET /assets/jm-profile-dual-left-CuEVzqWh.webp -> 200, GET /assets/jm-profile-waves-BuZ4DJg_.webp -> 200, GET /assets/jm-profile-dual-right-coy9HDKs.webp -> 200, GET /api/models -> 200 |
| `WB-NET-02` | **PASS** | newRequests=0; wsOk=true; requestsDuringReturn=0 |
| `WB-NET-03` | **PASS** | summary="1 Treffer · 1 Bereich"; results=1; requests=0 |
| `WB-NET-04` | **PASS** | freshness=current; questions=6; warnings=1; requests=0 |
| `WB-NET-05` | **PASS** | statusToggle=true; requests=0 |
| `WB-NET-06` | **PASS** | syntheticKeys=0; writes=2; expectedAppKeys={"mj-demo-mode-open":1,"mays.session-recovery.v1:guest":1}; newKeys=0 |
| `WB-NET-07` | **PASS** | syntheticKeys=0; unexpectedWrites=0; classifiedAppWrites={"mj-demo-mode-open":1,"tour-01a-banner-expanded":1,"mj-may-help-open":1,"mj-lang":1} |
| `WB-NET-08` | **PASS** | syntheticAfter=0; draftEmptyAfterReload=true |
| `WB-NET-09` | **PASS** | totalRequests=16; foreign=0; origins=["https://mays-jobsearch-imxq558ti-maymilly.vercel.app"] |
| `WB-NET-10` | **PASS** | offlineSearch=true; failures=0; consoleErrors=0 |

## 3. Detailergebnisse

- **WB-NET-01 Baseline:** dokumentiert; `/api/models` ist bestehender App-Basisrequest, kein HR-Backend-/AI-Aufruf.
- **WB-NET-02 HR-Eintritt/Workspace:** 0 neue Requests beim HR-Eintritt (außer Appearance/Cache), 0 Requests beim Wechsel HR→Career→HR; Career/HR jeweils korrekt hidden/inert/visible.
- **WB-NET-03 Suche:** Suche „Onboarding“ lokal, 0 Requests, 0 Page-Errors.
- **WB-NET-04 Analyse:** synthetische Daten + deterministische Analyse + Interviewplan: 0 Requests, 0 externe AI-Aufrufe; freshness=current, 6 Fragen, 1 Safety-Warnung.
- **WB-NET-05 Demo-Reset:** Zustand toggelt complete/pending; 0 Requests.
- **WB-NET-06 Session-Storage:** vorher/nachher `mj-demo-mode-open` (Länge 4, nicht synthetisch); Writes: `mj-demo-mode-open` gesetzt, `mays.session-recovery.v1:guest` entfernt (bestehende Gast-Recovery-Bereinigung); keine Synthetic-/HR-Daten, keine neuen/geänderten Schlüssel.
- **WB-NET-07 Local-Storage:** Schlüssel `mj-lang`, `mj-may-help-open`, `tour-01a-banner-expanded` (bestehende App-/Sprach-/Hilfe-/Banner-Präferenzen); Writes nur diese + `mj-demo-mode-open`-Entfernung; keine Synthetic-/HR-Daten, keine neuen/geänderten Schlüssel.
- **WB-NET-08 Reload/Persistenz:** nach Reload HR nicht mehr aktiv/kein Draft; HR-Stellentitel leer; keine Synthetic-Daten in Storage; nur erwartete App-Präferenzen.
- **WB-NET-09 Externe Requests (Chromium):** nur Origin `https://mays-jobsearch-imxq558ti-maymilly.vercel.app`; 0 Foreign; keine externe AI.
- **WB-NET-10 Offline/Fehler/Retry:** `context.setOffline(true)`; lokale Suche „Onboarding“ liefert 1 Treffer; 0 Request-Failures, 0 Konsolen-/Page-Errors; kein unkontrollierter Retry/externer Aufruf.

## 4. Browserkonsole (`WB-EV-CONSOLE-01`)

- **Exakter Text:** `Error sending browser metadata to extension: [object Object]` (Originalbeobachtung Browserbericht B4, S. 6; „wiederholt“).
- **Sauberes Chromium 153/Playwright 1.63 (keine Erweiterungen):** 0 Vorkommen; 0 Console-/Page-Errors über die Kampagne.
- **Sauberes Firefox 155/Playwright:** 0 Vorkommen; 0 Console-/Page-Errors.
- **Klassifikation:** `NOT_REPRODUCED` in sauberen Profilen; Original bleibt `UNATTRIBUTED_BROWSER_CONSOLE_OBSERVATION`; `applicationDefectConfirmed: false`; `rootCauseVerified: false`; keine Produktänderung.

## 5. Firefox-Supplement und Umgebungsbeobachtung

- Firefox `155.0`: Footer/Produktidentität verifiziert; HR geladen; Suche 1 Treffer; F05 Label-/Read-only-Abweichung identisch; `interview:objective`-Fokus bleibt auf Suchtreffer; Konsole B4 0 Vorkommen; 0 Console-/Page-Errors.
- **Beobachtung:** Firefox-Preview lud 3 Foreign-Request-Events von `https://vercel.live` (Vercel-Preview-Toolbar/Infrastruktur: `/_next-live/feedback/...`, `/.well-known/vercel/jwe`, `/login/validate`); keine HR-Daten, keine externe AI; Chromium-Kampagne hatte 0 Foreign-Requests. Keine Produktdefekt-Behauptung; als Umgebungsbeobachtung im Bericht vermerkt.
- Firefox-SessionStorage enthielt zusätzlich Preview-Toolbar-Schlüssel (`__vtkb-hide-key`, `vc-dt-src`, `vc-mfe-session-cleared`), keine HR-/Synthetic-Daten.

## 6. Detaildatei

- [`HR_WAVE_B_NETWORK_STORAGE_RESULTS.json`](HR_WAVE_B_NETWORK_STORAGE_RESULTS.json) — vollständige Testresultate, Request-/Storage-Zusammenfassungen, Firefox-Supplement; keine Tokens/Cookies/Request-Bodies/Werte.
