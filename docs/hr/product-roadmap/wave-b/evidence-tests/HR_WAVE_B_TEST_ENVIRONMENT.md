# HR Wave B — Test Environment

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

## 1. Getestete Systeme

| Komponente | Version / Zustand |
| --- | --- |
| Repository / Worktree | `/home/dci-student/projects/mays-xrepo-orchestration/worktrees/m-hr-product-roadmap-01` |
| Branch | `docs/m-hr-product-roadmap-01` |
| Lokaler Baseline-HEAD | `11530cc598317e9626db0b0c0e2b130df44101fb` (Tree `345b66100819b54917ba224c9fff3db038dd3198`) |
| Remote-Baseline | `origin/docs/m-hr-product-roadmap-01` = `c7a44cdcd532e65c47dfade66eeb41479341244e` (unverändert) |
| Main / Integration | `5ad627eaaf4287553759372afe8165bd567e2f36` / `9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` |
| OS | Linux 7.0.0-44-generic Ubuntu 24.04 x86_64 |
| Browser (TA/TB/TC) | Chromium 153.0.8010.12 / Playwright 1.63.0, headless, fresh contexts, `--disable-extensions` |
| Browser (Firefox Supplement & Orca Smoke) | Firefox 155.0 / Playwright headed (`GNOME_ACCESSIBILITY=1`), Display :0 |
| Systembrowser (nur Inventar) | Google Chrome 159.0.8154.58; Mozilla Firefox 162.0 (nicht für Kampagne verwendet) |
| Screenreader | Orca 46.1, AT-SPI2 2.52.0, speech-dispatcher; isoliertes Pref-Verzeichnis `/tmp/opencode/waveb-tests/orca-prefs` |
| Node / Python | Node v22.23.1 / Python 3.12.3 |

## 2. Preview-Targets und Produktidentität

| Ziel | URL | Identität | Status |
| --- | --- | --- | --- |
| Jobsearch (Primär) | `https://mays-jobsearch-imxq558ti-maymilly.vercel.app/` | Footer `Version 2.18.0 · preview · feature/jm-hr-ux-search-navigation-01 · a88c2f7`; 2.18.0 / feature/jm-hr-ux-search-navigation-01 / a88c2f7 | **Verifiziert und getestet** |
| Jobmatcher (Sekundär) | `https://mays-job-matcher-ccehegnfp-maymilly.vercel.app/` | Footer `Version 2.18.0 · preview · feature/jm-hr-ux-search-navigation-01 · a88c2f7`; 2.18.0 / feature/jm-hr-ux-search-navigation-01 / a88c2f7 | **Erreichbar + Identität verifiziert; keine Ergebnisübertragung / kein separater Testlauf** |

- Footer-Prüfung erfolgte in jedem getesteten Kontext (`footerVerified: true`). Die vollständige erwartete Produkt-SHA ist `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef`; die Preview zeigt die Kurzform `a88c2f7`, Branch und Version wie beauftragt.
- Keine neue Vercel-Bereitstellung; keine Produktionsadresse getestet; keine Annahme, dass der lokale Doku-HEAD im Produkt-Build enthalten ist (getrennt: Doku-Baseline `11530cc5`, Produkt `a88c2f7`).
- Quellen-PDF-Baseline: 10 Seiten, 600613 Bytes, SHA-256 `5e8fba34730964a998876cde9eeed51aad98dac956bd04c0261b59496c745dd2`; unabhängiger Browserbericht 31.12.2026.

## 3. Testdaten und Sicherheitsregeln

- Nur synthetische Daten: `WaveB Synthetic HR Specialist`, synthetische Aufgaben/Anforderungen (`TypeScript`, `Clear communication`, `No disabilities`, `English`), `xyzzy-waveb-927`, synthetische Kommunikations-/Prozess-/Datenbeispiele. Keine echten Bewerber-/HR-/PII-Daten.
- Keine echten Nachrichten, kein Versand, kein Export, keine Bewerbung, keine Produktionsprozesse; keine Auth-Tokens/Cookies/Request-Bodies im Bericht.
- Netzwerk nur als Methode/Origin/Pfad/Status/ResourceType erfasst; Storage nur Schlüssel/Länge/Synthetic-Marker; keine Werte/Secrets protokolliert.
- Keine neue Dependency, keine externe AI, kein kostenpflichtiger Dienst, keine Produkt-/Backend-/Persistenzänderung; Testautorisierung `OD-HR-WAVE-B-EVIDENCE-TEST-01` ist separater Owner-Beschluss (`TARGETED_TEST_EXECUTION`, `TA_TB_TC_ONLY`, 0 Implementierungsautorisierungen).

## 4. Testausführungsumfang

- **TA:** 16 Fälle in frischen Chromium-Kontexten; Tastatur-/Fokus-/Dialog-/Such-/DOM-Prüfungen; alle `PARTIAL` wegen nicht vollständiger 16-Fall-Screenreader-Matrix. Orca-/Firefox-Smoke separat mit echten Speech-Outputs.
- **TB:** 12 Zellen (6 Breiten × DE/EN), Höhe 900 px, plus Back-to-Top-Extra 6 Breiten × Höhe 500 px und effektive 720/360 px Reflow-Proxy.
- **TC:** 10 Prüfbereiche in einem frischen Chromium-Kontext plus Reload-/Offline-Simulation; Baseline/HR-Eintritt/Suche/Analyse/Reset/Workspace-Wechsel/Storage/Konsole.
- **Firefox-Supplement:** Identität, HR-Laden, Suche, F05, Fokus-Ziel, Konsole, Storage, Netzwerk-Aktivität (Vercel-Preview-Toolbar).

## 5. Ausgewählte Screenshots — Metadaten

| Evidence-ID | Datei | Test | Browser | Viewport | Sprache | Timestamp | Erwartet | Beobachtet | Finding |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `WB-IMG-001` | [`a11y-06-readonly-objective-focus.png`](screenshots/a11y-06-readonly-objective-focus.png) | `WB-A11Y-06` | Chromium 153.0.8010.12 / Playwright 1.63.0 | 1440x1000 | de | 2026-12-31T13:43:00+01:00 | Schreibgeschützter Interviewziel-Treffer geöffnet; Fokusverhalten dokumentiert | Interviewziel sichtbar und temporär markiert; Tastaturfokus blieb auf dem Suchtreffer-Button; Frage-Summary-Fokus separat positiv beobachtet | WB-EV-FOCUS-01 |
| `WB-IMG-002` | [`tb-320-de-overview.png`](screenshots/tb-320-de-overview.png) | `TB-320-DE` | Chromium 153.0.8010.12 / Playwright 1.63.0 | 320x900 | de | 2026-12-31T13:45:00+01:00 | Mobile HR-Übersicht bei 320 px DE ohne horizontalen Overflow; sichtbare Navigation | HR-Shell/Übersicht sichtbar, kein horizontaler Overflow, 44-px-Ziele und Demo-Reset in Zelle geprüft | TB 320 DE |
| `WB-IMG-003` | [`backtotop-1440x500-recruiting-bottom.png`](screenshots/backtotop-1440x500-recruiting-bottom.png) | `WB-B3-EXTRA` | Chromium 153.0.8010.12 / Playwright 1.63.0 | 1440x500 | de | 2026-12-31T13:52:00+01:00 | Back-to-Top in langer Recruiting-Ansicht am unteren Scrollende; Position am Rand beobachten | Back-to-Top sichtbar und bedienbar; keine Überdeckung/blockierte Aktion in den getesteten Bedingungen reproduziert | WAF-03 / WB-02 |

## 6. Einschränkungen

- Kein vollständiger manueller Screenreader-Durchlauf der 16 TA-Fälle; nur Smoke mit echten Orca-Speech-Outputs. Keine menschliche Audio-Rückhörung, keine WCAG-Konformitätsbehauptung.
- Kein Browser-Chrome-Zoom (nur effektive CSS-Viewport-Reflow-Proxy 720/360 px); kein physisches Mobilgerät; Firefox nur Supplement, keine vollständige zweite 38-Fall-Matrix.
- Jobmatcher-Sekundärpreview nur Identität geprüft; keine Jobsearch-Ergebnisse übertragen.
- Preview-Toolbar in Firefox beobachtete `vercel.live`-Requests; Chromium-Kampagne ohne Foreign-Requests; als Umgebungsbeobachtung dokumentiert.
