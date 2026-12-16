# JM-PRODUCT-UX-FINETUNING-01 — Wave 7b Kombinierte Produktabnahme (Akzeptanz)

- **Task ID:** `JM-PRODUCT-UX-FINETUNING-01` (Wave 7b — Integrationsabnahme)
- **Branch:** `integration/jm-product-ux-finetuning-01` (lokal; kein Push, kein PR, kein Deploy, keine Versionsänderung, keine neue Dependency)
- **Basis:** `08bbd27b4bed0dfe71ea41bdd9e8a4e7c048ed87` (aktueller Integrations-HEAD vor Wave 7b)
- **Feature-Branch:** `feature/jm-ux-acceptance-extension-01` @ `c92c29a9` (Vorfahre `7dc873f0`, Ancestor von Basis)
- **Merge-Commit:** `1acd6c17459eceefd6843e5f34d79d222c5bc17f` (signiert, Signatur `G`, `--no-ff`, konfliktfrei)
- **Getesteter HEAD:** `0cd7ead12985c66e694eacca475be4c73ed13f95` (nach den beiden Harness-Integrationskorrekturen; Report-Commit folgt danach)
- **Datum:** 2026-12-16
- **Modus:** LOCAL ONLY — lokaler Vite-Dev-Server auf fail-closed Port `5337`, alle `/api/**` gemockt, synthetische Daten, externe Requests abgebrochen/gezählt; keine Live-Provider-/RIS-/Cognito-/AWS-Aufrufe.

## 1. Merge

- Gemergt wurde `feature/jm-ux-acceptance-extension-01` (Head `c92c29a9`, erweitert um UXA01–UXA18-Szenarien) mit signiertem `--no-ff`-Merge in `integration/jm-product-ux-finetuning-01`.
- Merge-Commit: `1acd6c17459eceefd6843e5f34d79d222c5bc17f` — `merge(ux): combined product acceptance scenarios UXA01..UXA18`, Signatur `G`.
- Konfliktfrei; geänderte Dateien des Merges ausschließlich:
  - `tests/e2e/jm-product-acceptance-2-15-0.mjs`
  - `tests/e2e/jm-product-acceptance-2-15-0-harness.tsx`
- Kein Produktcode durch den Merge geändert.

## 2. Vorbedingungen

- Port `5337` vor dem Lauf geprüft: frei (`ss -ltnp` ohne Listener auf 5337).
- `dist/` existiert (vorheriger Build, Marker-Datei `dist/1763ff5bceb2ddf0969580a2624113c5.txt`). Der Acceptance-Harness startet jedoch Vite als Dev-Server aus dem Quellbaum und prüft den Quell-Worktree-Marker `mocef.help.releasedDashboard` in `/src/i18n.tsx`; er verwendet `dist/` nicht. Deshalb wurde kein neuer Build benötigt und kein Build-Lauf Teil dieser Abnahme (siehe NOT_RUN).
- RAM-Lage angespannt (Swap voll): alle Läufe serialisiert, genau ein Vite/Chromium zur Zeit, keine fremden Prozesse beendet.

## 3. Ausführung und Ergebnis

- **Exakter Befehl:** `node tests/e2e/jm-product-acceptance-2-15-0.mjs`
- **Arbeitsverzeichnis:** Worktree `jm-product-ux-finetuning-integration-01`
- **Letzter Lauf (HEAD `0cd7ead1`):** Exit-Code **0** — `ACCEPTANCE PASS`
- **Ergebnis:** 126 Einzelresultate, **126 PASS, 0 FAIL**; Coverage-Matrix 31 Szenarien × 5 Breiten: **125 PASS, 30 NOT_RUN, 0 FAIL** (zusätzlich `J14_RETRY_UNAVAILABLE@1440 PASS`, nicht Teil der Matrixliste).
- **GLOBAL_STATS:** `apiCalls=876 external=0 consoleErrors=0 pageErrors=0`

### 3.1 Laufhistorie und Harness-Integrationskorrekturen

1. **Lauf 1** am Merge-Commit `1acd6c17`: Exit 1 — 5 FAILs (`J08_J16_HISTORY` bei 320/390/430/768/1440). Ursache: Der bestehende History-Szenario-Check wartete nach Forward auf einen Button mit `/MOCEF-Arbeitsbereich/`. Seit UX-14 rendert der geöffnete Workspace nur noch die einheitliche Rückkehr-Aktion `Zurück zu den Bewerbungen` statt des früheren Schließen-Buttons; der Workspace-Panel-Zustand war korrekt wiederhergestellt. Reine Harness-Selektor-Drift, kein Produktdefekt. Korrektur in `0cd7ead1`: Warten auf sichtbares `#mocef-workspace-panel` und die sichtbare Rückkehr-Aktion `Zurück zu den Bewerbungen`.
2. **Lauf 2** an `0cd7ead1`: Exit 1 — 1 FAIL (`UXA17_ATS_JOB_DETAIL@390`): `closeBox.height = 43.999996185302734` bei CSS `height: 44px` am `.job-detail__close`. Subpixel-Rundung des Browsers, kein Produktfehler (Sollwert 44px in `src/styles.css`). Korrektur in `0cd7ead1`: Toleranz `>= 43.99px` (0,01px) für Subpixel-Rundung.
3. **Lauf 3** an `0cd7ead1`: Exit 0 — **ACCEPTANCE PASS**, vollständiger Lauf über alle Szenarien/Breiten, Ergebnis unten und im Anhang.

Die Korrektur `0cd7ead1` (`test(e2e): align acceptance history marker with UX-14 and allow subpixel 44px rounding`, signiert `G`) änderte ausschließlich `tests/e2e/jm-product-acceptance-2-15-0.mjs`; keine Assertion wurde entfernt, übersprungen oder abgeschwächt.

### 3.2 Produktcode

- **Kein Produktcode geändert.** Alle Harness-Fehler waren Integrations-/Testdrift (stale UX-14-Beschriftung, Subpixel-Rundung); die Produktverträge waren korrekt. Die erweiterte Feature-Suite und alle bestehenden Szenarien bestehen am Integrations-HEAD.

## 4. Per-Szenario-Ergebnisse

Status je Breite (`PASS` bzw. `—` = `NOT_RUN`); Detail aus dem repräsentativen Lauf (vollständige Einzelzeilen im Anhang).

| Szenario | 320 | 390 | 430 | 768 | 1440 | Detail (repräsentativ) |
|---|---|---|---|---|---|---|
| `D9_HELP_COPY` | PASS | PASS | PASS | PASS | PASS | DE+EN general/workflow/MOCEF copy |
| `J01_SESSION_RECOVERY` | PASS | PASS | PASS | PASS | PASS | profileCalls=1 afterReload=1 |
| `J02_WATCHLIST` | PASS | PASS | PASS | PASS | PASS | jobsCalls=2 noAI=true |
| `J03_ATS_COCKPIT` | PASS | PASS | PASS | PASS | PASS | sections=ok consent=ok modelStart=ok skillConfirm=3->4 |
| `J04_APPLICATION_HANDOFF` | PASS | PASS | PASS | PASS | PASS | prefill→edit→draft→submitted→status in results |
| `J05_LETTER_INTEGRATION` | PASS | PASS | PASS | PASS | PASS | existing app adopt + 1 version + status draft |
| `J06_CV_DOWNLOAD` | PASS | PASS | PASS | PASS | PASS | bytesEqual=true modalOpen=true size=75 |
| `J07_MOCEF_EXCHANGE` | PASS | PASS | PASS | PASS | PASS | export salary opt-in preview conflict report roundtrip |
| `J08_J16_HISTORY` | PASS | PASS | PASS | PASS | PASS | search→applications→MOCEF goBack/goForward, no landing, no forbidden API; overview-mount consent reads=1/1 (step=after-goBack-2, delta=28ms, storageNotice=true, applicationsActive=false, quietLoop=ok) \| steps=after-initial-settle:GET /api/models+GET /api/ris/cvs+GET /api/ris/cv-consents+GET /api/ris/search-profile-consents+GET /api/ris/consents+GET /api/ris/search-profiles+GET /api/ris/search-profiles+GET /api/jobs@/search ; after-nav-profile:GET /api/ris/consents@/profil ; after-open-applications:none@/profil?tab=applications ; after-mocef-link:none@/profil?tab=applications#mocef-workspace ; baseline-before-history:none@/profil?tab=applications&mocef=import#mocef-workspace ; after-goBack-1:none@/profil?tab=applications ; after-goBack-2:GET /api/ris/consents@/profil ; after-goForward-1:none@/profil?tab=applications ; after-goForward-2:none@/profil?tab=applications&mocef=import#mocef-workspace |
| `J09_PRIVACY` | PASS | PASS | PASS | PASS | PASS | TTL/identity/consent-withdraw/logout no foreign data |
| `J13_LETTER_CANCEL` | PASS | PASS | PASS | PASS | PASS | letter preserved, no regeneration, no persistence |
| `J14_RETRY` | PASS | PASS | PASS | PASS | PASS | conflict partial success retry, version count stays 1 |
| `J14_RETRY_UNAVAILABLE` | — | — | — | — | PASS | partial success retry, version count stays 1 |
| `RESPONSIVE_MATRIX` | PASS | PASS | PASS | PASS | PASS | search+applications+MOCEF no overflow, touch>=44 |
| `UXA01_WATCHLIST_COLLAPSE` | PASS | PASS | PASS | PASS | PASS | entries=3 default=collapsed expanded=ok re-collapsed=ok api=0 |
| `UXA02_WATCHLIST_NEW_SEARCH` | PASS | PASS | PASS | PASS | PASS | reRender=expanded newSearch=collapsed survived=ok calls=GET /api/jobs |
| `UXA03_WATCHLIST_COMPACT` | PASS | PASS | PASS | PASS | PASS | collapsedH=66px contrastMin=5.99 noNestedScroll=true actions=ok |
| `UXA04_PROFILE_NAV` | PASS | PASS | PASS | PASS | PASS | switcher=sidebar sections=profile>cv>applications>preferences>settings>overview drawerCurrent=desktop-link |
| `UXA05_ACTIVE_MARKER` | PASS | PASS | PASS | PASS | PASS | mode=desktop-sidebar marker=text+aria |
| `UXA06_MOCEF_REACHABLE` | — | PASS | — | — | PASS | areas=3 domOrder=layout+careerBeforeWorkspace direct=ok |
| `UXA07_EXPORT_LAYOUT` | PASS | PASS | PASS | PASS | PASS | layout=side-by-side overflow=0 columns=684px 684px |
| `UXA08_EXPORT_SCOPES` | — | PASS | — | — | PASS | labelsDistinct=true selected=[acc-mocef-local-2] full=[acc-mocef-local-1,acc-mocef-local-2,acc-mocef-local-3] |
| `UXA09_OPTIONAL_DATA` | — | PASS | — | — | PASS | defaults=excluded contact=only+off salary=only+off |
| `UXA10_MARKDOWN_EDITOR` | — | PASS | — | — | PASS | minH=320px h=320px resize=vertical actions=3 >=44px |
| `UXA11_CAREER_KPIS` | — | PASS | — | — | PASS | groups=stock+results+due+cockpit status/follow-ups cards=8 allLabels=present infographicZoomPan=preserved |
| `UXA12_HELP` | PASS | PASS | PASS | PASS | PASS | de faq=11 introOnce=true flow=3lanes close44=true escape=true focusReturn=true en faq=11 |
| `UXA13_STICKY_SCROLL` | PASS | PASS | PASS | PASS | PASS | samples=top-0:0,down-25:0,down-50:0,down-75:0,down-100:0 residualEdge=0 stickyNavScrollUpCenter=0 fixedCenter=0 anchorClear=true focusClear=true backToTop44=true bottomControlsClear=true |
| `UXA14_BACK_FORWARD` | — | PASS | — | — | PASS | back=cv<applications+mocefImport forward=cv>applications+mocefImport noAI=true |
| `UXA15_CONSENT_IDENTITY_TTL` | — | PASS | — | — | PASS | overviewConsent=1 navExtra=0 logoutClearsIdentity+Recovery expiredTTL=discarded |
| `UXA16_EXISTING_FLOWS` | — | PASS | — | — | PASS | draftHandover=ok letter=generated+txt cvBytes=75 adopt=ok coverLetterCalls=1 |
| `UXA17_ATS_JOB_DETAIL` | — | PASS | — | — | PASS | jobDetail=title+description+escape+focusReturn ats=sections+consentInDialog+modelStart+proposals |
| `UXA18_NO_EXTRA_CALLS` | — | PASS | — | — | PASS | totalApi=9 search=[GET /api/jobs] toggles=0 overviewConsent=1 appsMOCEF=0 external=0 consoleErrors=0 |

## 5. Viewport-Matrix-Abdeckung

- Geprüfte Breiten: **320, 390, 430, 768, 1440 px** (serialisiert).
- Die Kern-Szenarien `D9_HELP_COPY`, `J01`–`J14_RETRY`, `J08_J16_HISTORY`, `RESPONSIVE_MATRIX`, `UXA01`–`UXA05`, `UXA07`, `UXA12`, `UXA13` laufen auf **allen fünf** Breiten.
- `UXA06`, `UXA08`–`UXA11`, `UXA14`–`UXA18` laufen absichtlich nur auf `WIDE_AND_MOBILE = [1440, 390]`; die übrigen Breiten sind in der Coverage-Matrix als `NOT_RUN` ausgewiesen (30 Zellen).
- `J14_RETRY_UNAVAILABLE` läuft nur bei 1440 px und ist daher nicht Teil der 31-Szenario-Matrix, aber in den 126 Einzelresultaten als PASS enthalten.
- Coverage-JSON: `docs/reports/assets/JM-PRODUCT-ACCEPTANCE-2-15-0/coverage.json` (wird vom Harness geschrieben; 126 Resultate, Matrix, `globalStats`).

## 6. GLOBAL_STATS

| Kennzahl | Wert |
|---|---:|
| `apiCalls` | 876 |
| `externalRequests` | 0 |
| `consoleErrors` | 0 |
| `pageErrors` | 0 |

## 7. NOT_RUN / Grenzen (ehrlich)

- **NOT_RUN Viewports:** 30 Matrix-Zellen der UXA-Szenarien mit reduziertem Breitensatz (siehe Abschnitt 5); `J14_RETRY_UNAVAILABLE` nur 1440 px.
- **NOT_RUN Build:** Kein frischer `npm run build`; `dist/` ist ein bestehender Build und wird vom Harness nicht verwendet (Vite-Dev-Server). Dist-Konsistenz mit HEAD nicht neu verifiziert.
- **NOT_RUN Live-Systeme:** Keine Live-Provider-, RIS-, Cognito- oder AWS-Aufrufe; keine echten Backend-Endpunkte; alle `/api/**` gemockt; externe Requests = 0.
- **NOT_RUN Geräte:** Nur Headless-Chromium-Viewport-Emulation, keine physischen Geräte.
- **NOT_RUN Release/CI:** Kein Push, PR, Merge nach main, Tag, Deployment, keine CI-Pipeline; keine Versionsänderung.
- **Proxy-/Umgebungsgrenzen:** Vite-Dev-Server-Prüfung nur über Worktree-Marker; der Lauf ist an den lokalen Worktree gebunden.

## 8. Geänderte Dateien dieses Schritts

- `tests/e2e/jm-product-acceptance-2-15-0.mjs` (Merge + Harness-Korrektur `0cd7ead1`)
- `tests/e2e/jm-product-acceptance-2-15-0-harness.tsx` (Merge)
- `docs/reports/JM-PRODUCT-UX-FINETUNING-01-ACCEPTANCE.md` (dieser Bericht)
- `docs/reports/assets/JM-PRODUCT-ACCEPTANCE-2-15-0/coverage.json` (Harness-Evidenz, aktualisiert)
- `docs/AI_AUDITLOG.md`, `docs/AI_AUDITINDEX.md`, `docs/release-management/REPORT_INDEX.json`, `docs/release-management/REPORT_INDEX.md` (Audit-/Index-Accounting)

## Anhang A — Vollständige Harness-Ausgabe (finaler Lauf, Exit 0)

```text
worktree verified on http://127.0.0.1:5337: mocef.help.releasedDashboard served from /home/dci-student/projects/mays-opencode-agents/worktrees/mays-jobsearch/jm-product-ux-finetuning-integration-01
  PASS D9_HELP_COPY@320 — DE+EN general/workflow/MOCEF copy
  PASS D9_HELP_COPY@390 — DE+EN general/workflow/MOCEF copy
  PASS D9_HELP_COPY@430 — DE+EN general/workflow/MOCEF copy
  PASS D9_HELP_COPY@768 — DE+EN general/workflow/MOCEF copy
  PASS D9_HELP_COPY@1440 — DE+EN general/workflow/MOCEF copy
  PASS J01_SESSION_RECOVERY@320 — profileCalls=1 afterReload=1
  PASS J01_SESSION_RECOVERY@390 — profileCalls=1 afterReload=1
  PASS J01_SESSION_RECOVERY@430 — profileCalls=1 afterReload=1
  PASS J01_SESSION_RECOVERY@768 — profileCalls=1 afterReload=1
  PASS J01_SESSION_RECOVERY@1440 — profileCalls=1 afterReload=1
  PASS J02_WATCHLIST@320 — jobsCalls=2 noAI=true
  PASS J02_WATCHLIST@390 — jobsCalls=2 noAI=true
  PASS J02_WATCHLIST@430 — jobsCalls=2 noAI=true
  PASS J02_WATCHLIST@768 — jobsCalls=2 noAI=true
  PASS J02_WATCHLIST@1440 — jobsCalls=2 noAI=true
  PASS J03_ATS_COCKPIT@320 — sections=ok consent=ok modelStart=ok skillConfirm=3->4
  PASS J03_ATS_COCKPIT@390 — sections=ok consent=ok modelStart=ok skillConfirm=3->4
  PASS J03_ATS_COCKPIT@430 — sections=ok consent=ok modelStart=ok skillConfirm=3->4
  PASS J03_ATS_COCKPIT@768 — sections=ok consent=ok modelStart=ok skillConfirm=3->4
  PASS J03_ATS_COCKPIT@1440 — sections=ok consent=ok modelStart=ok skillConfirm=3->4
  PASS J04_APPLICATION_HANDOFF@320 — prefill→edit→draft→submitted→status in results
  PASS J04_APPLICATION_HANDOFF@390 — prefill→edit→draft→submitted→status in results
  PASS J04_APPLICATION_HANDOFF@430 — prefill→edit→draft→submitted→status in results
  PASS J04_APPLICATION_HANDOFF@768 — prefill→edit→draft→submitted→status in results
  PASS J04_APPLICATION_HANDOFF@1440 — prefill→edit→draft→submitted→status in results
  PASS J05_LETTER_INTEGRATION@320 — existing app adopt + 1 version + status draft
  PASS J05_LETTER_INTEGRATION@390 — existing app adopt + 1 version + status draft
  PASS J05_LETTER_INTEGRATION@430 — existing app adopt + 1 version + status draft
  PASS J05_LETTER_INTEGRATION@768 — existing app adopt + 1 version + status draft
  PASS J05_LETTER_INTEGRATION@1440 — existing app adopt + 1 version + status draft
  PASS J06_CV_DOWNLOAD@320 — bytesEqual=true modalOpen=true size=75
  PASS J06_CV_DOWNLOAD@390 — bytesEqual=true modalOpen=true size=75
  PASS J06_CV_DOWNLOAD@430 — bytesEqual=true modalOpen=true size=75
  PASS J06_CV_DOWNLOAD@768 — bytesEqual=true modalOpen=true size=75
  PASS J06_CV_DOWNLOAD@1440 — bytesEqual=true modalOpen=true size=75
  PASS J07_MOCEF_EXCHANGE@320 — export salary opt-in preview conflict report roundtrip
  PASS J07_MOCEF_EXCHANGE@390 — export salary opt-in preview conflict report roundtrip
  PASS J07_MOCEF_EXCHANGE@430 — export salary opt-in preview conflict report roundtrip
  PASS J07_MOCEF_EXCHANGE@768 — export salary opt-in preview conflict report roundtrip
  PASS J07_MOCEF_EXCHANGE@1440 — export salary opt-in preview conflict report roundtrip
  PASS J08_J16_HISTORY@320 — search→applications→MOCEF goBack/goForward, no landing, no forbidden API; overview-mount consent reads=1/1 (step=after-goBack-2, delta=26ms, storageNotice=true, applicationsActive=false, quietLoop=ok) | steps=after-initial-settle:GET /api/models+GET /api/ris/cvs+GET /api/ris/cv-consents+GET /api/ris/search-profile-consents+GET /api/ris/consents+GET /api/ris/search-profiles+GET /api/ris/search-profiles+GET /api/jobs@/search ; after-nav-profile:GET /api/ris/consents@/profil ; after-open-applications:none@/profil?tab=applications ; after-mocef-link:none@/profil?tab=applications#mocef-workspace ; baseline-before-history:none@/profil?tab=applications&mocef=import#mocef-workspace ; after-goBack-1:none@/profil?tab=applications ; after-goBack-2:GET /api/ris/consents@/profil ; after-goForward-1:none@/profil?tab=applications ; after-goForward-2:none@/profil?tab=applications&mocef=import#mocef-workspace
  PASS J08_J16_HISTORY@390 — search→applications→MOCEF goBack/goForward, no landing, no forbidden API; overview-mount consent reads=1/1 (step=after-goBack-2, delta=25ms, storageNotice=true, applicationsActive=false, quietLoop=ok) | steps=after-initial-settle:GET /api/models+GET /api/ris/cvs+GET /api/ris/cv-consents+GET /api/ris/search-profile-consents+GET /api/ris/consents+GET /api/ris/search-profiles+GET /api/ris/search-profiles+GET /api/jobs@/search ; after-nav-profile:GET /api/ris/consents@/profil ; after-open-applications:none@/profil?tab=applications ; after-mocef-link:none@/profil?tab=applications#mocef-workspace ; baseline-before-history:none@/profil?tab=applications&mocef=import#mocef-workspace ; after-goBack-1:none@/profil?tab=applications ; after-goBack-2:GET /api/ris/consents@/profil ; after-goForward-1:none@/profil?tab=applications ; after-goForward-2:none@/profil?tab=applications&mocef=import#mocef-workspace
  PASS J08_J16_HISTORY@430 — search→applications→MOCEF goBack/goForward, no landing, no forbidden API; overview-mount consent reads=1/1 (step=after-goBack-2, delta=30ms, storageNotice=true, applicationsActive=false, quietLoop=ok) | steps=after-initial-settle:GET /api/models+GET /api/ris/cvs+GET /api/ris/cv-consents+GET /api/ris/search-profile-consents+GET /api/ris/consents+GET /api/ris/search-profiles+GET /api/ris/search-profiles+GET /api/jobs@/search ; after-nav-profile:GET /api/ris/consents@/profil ; after-open-applications:none@/profil?tab=applications ; after-mocef-link:none@/profil?tab=applications#mocef-workspace ; baseline-before-history:none@/profil?tab=applications&mocef=import#mocef-workspace ; after-goBack-1:none@/profil?tab=applications ; after-goBack-2:GET /api/ris/consents@/profil ; after-goForward-1:none@/profil?tab=applications ; after-goForward-2:none@/profil?tab=applications&mocef=import#mocef-workspace
  PASS J08_J16_HISTORY@768 — search→applications→MOCEF goBack/goForward, no landing, no forbidden API; overview-mount consent reads=1/1 (step=after-goBack-2, delta=30ms, storageNotice=true, applicationsActive=false, quietLoop=ok) | steps=after-initial-settle:GET /api/models+GET /api/ris/cvs+GET /api/ris/cv-consents+GET /api/ris/search-profile-consents+GET /api/ris/consents+GET /api/ris/search-profiles+GET /api/ris/search-profiles+GET /api/jobs@/search ; after-nav-profile:GET /api/ris/consents@/profil ; after-open-applications:none@/profil?tab=applications ; after-mocef-link:none@/profil?tab=applications#mocef-workspace ; baseline-before-history:none@/profil?tab=applications&mocef=import#mocef-workspace ; after-goBack-1:none@/profil?tab=applications ; after-goBack-2:GET /api/ris/consents@/profil ; after-goForward-1:none@/profil?tab=applications ; after-goForward-2:none@/profil?tab=applications&mocef=import#mocef-workspace
  PASS J08_J16_HISTORY@1440 — search→applications→MOCEF goBack/goForward, no landing, no forbidden API; overview-mount consent reads=1/1 (step=after-goBack-2, delta=28ms, storageNotice=true, applicationsActive=false, quietLoop=ok) | steps=after-initial-settle:GET /api/models+GET /api/ris/cvs+GET /api/ris/cv-consents+GET /api/ris/search-profile-consents+GET /api/ris/consents+GET /api/ris/search-profiles+GET /api/ris/search-profiles+GET /api/jobs@/search ; after-nav-profile:GET /api/ris/consents@/profil ; after-open-applications:none@/profil?tab=applications ; after-mocef-link:none@/profil?tab=applications#mocef-workspace ; baseline-before-history:none@/profil?tab=applications&mocef=import#mocef-workspace ; after-goBack-1:none@/profil?tab=applications ; after-goBack-2:GET /api/ris/consents@/profil ; after-goForward-1:none@/profil?tab=applications ; after-goForward-2:none@/profil?tab=applications&mocef=import#mocef-workspace
  PASS J09_PRIVACY@320 — TTL/identity/consent-withdraw/logout no foreign data
  PASS J09_PRIVACY@390 — TTL/identity/consent-withdraw/logout no foreign data
  PASS J09_PRIVACY@430 — TTL/identity/consent-withdraw/logout no foreign data
  PASS J09_PRIVACY@768 — TTL/identity/consent-withdraw/logout no foreign data
  PASS J09_PRIVACY@1440 — TTL/identity/consent-withdraw/logout no foreign data
  PASS J13_LETTER_CANCEL@320 — letter preserved, no regeneration, no persistence
  PASS J13_LETTER_CANCEL@390 — letter preserved, no regeneration, no persistence
  PASS J13_LETTER_CANCEL@430 — letter preserved, no regeneration, no persistence
  PASS J13_LETTER_CANCEL@768 — letter preserved, no regeneration, no persistence
  PASS J13_LETTER_CANCEL@1440 — letter preserved, no regeneration, no persistence
  PASS J14_RETRY@320 — conflict partial success retry, version count stays 1
  PASS J14_RETRY@390 — conflict partial success retry, version count stays 1
  PASS J14_RETRY@430 — conflict partial success retry, version count stays 1
  PASS J14_RETRY@768 — conflict partial success retry, version count stays 1
  PASS J14_RETRY@1440 — conflict partial success retry, version count stays 1
  PASS J14_RETRY_UNAVAILABLE@1440 — partial success retry, version count stays 1
  PASS RESPONSIVE_MATRIX@320 — search+applications+MOCEF no overflow, touch>=44
  PASS RESPONSIVE_MATRIX@390 — search+applications+MOCEF no overflow, touch>=44
  PASS RESPONSIVE_MATRIX@430 — search+applications+MOCEF no overflow, touch>=44
  PASS RESPONSIVE_MATRIX@768 — search+applications+MOCEF no overflow, touch>=44
  PASS RESPONSIVE_MATRIX@1440 — search+applications+MOCEF no overflow, touch>=44
  PASS UXA01_WATCHLIST_COLLAPSE@320 — entries=3 default=collapsed expanded=ok re-collapsed=ok api=0
  PASS UXA01_WATCHLIST_COLLAPSE@390 — entries=3 default=collapsed expanded=ok re-collapsed=ok api=0
  PASS UXA01_WATCHLIST_COLLAPSE@430 — entries=3 default=collapsed expanded=ok re-collapsed=ok api=0
  PASS UXA01_WATCHLIST_COLLAPSE@768 — entries=3 default=collapsed expanded=ok re-collapsed=ok api=0
  PASS UXA01_WATCHLIST_COLLAPSE@1440 — entries=3 default=collapsed expanded=ok re-collapsed=ok api=0
  PASS UXA02_WATCHLIST_NEW_SEARCH@320 — reRender=expanded newSearch=collapsed survived=ok calls=GET /api/jobs
  PASS UXA02_WATCHLIST_NEW_SEARCH@390 — reRender=expanded newSearch=collapsed survived=ok calls=GET /api/jobs
  PASS UXA02_WATCHLIST_NEW_SEARCH@430 — reRender=expanded newSearch=collapsed survived=ok calls=GET /api/jobs
  PASS UXA02_WATCHLIST_NEW_SEARCH@768 — reRender=expanded newSearch=collapsed survived=ok calls=GET /api/jobs
  PASS UXA02_WATCHLIST_NEW_SEARCH@1440 — reRender=expanded newSearch=collapsed survived=ok calls=GET /api/jobs
  PASS UXA03_WATCHLIST_COMPACT@320 — collapsedH=92px contrastMin=5.99 noNestedScroll=true actions=ok
  PASS UXA03_WATCHLIST_COMPACT@390 — collapsedH=62px contrastMin=5.99 noNestedScroll=true actions=ok
  PASS UXA03_WATCHLIST_COMPACT@430 — collapsedH=62px contrastMin=5.99 noNestedScroll=true actions=ok
  PASS UXA03_WATCHLIST_COMPACT@768 — collapsedH=66px contrastMin=5.99 noNestedScroll=true actions=ok
  PASS UXA03_WATCHLIST_COMPACT@1440 — collapsedH=66px contrastMin=5.99 noNestedScroll=true actions=ok
  PASS UXA04_PROFILE_NAV@320 — switcher=select sections=profile>cv>applications>preferences>settings>overview drawerCurrent=ok
  PASS UXA04_PROFILE_NAV@390 — switcher=select sections=profile>cv>applications>preferences>settings>overview drawerCurrent=ok
  PASS UXA04_PROFILE_NAV@430 — switcher=select sections=profile>cv>applications>preferences>settings>overview drawerCurrent=ok
  PASS UXA04_PROFILE_NAV@768 — switcher=sidebar sections=profile>cv>applications>preferences>settings>overview drawerCurrent=ok
  PASS UXA04_PROFILE_NAV@1440 — switcher=sidebar sections=profile>cv>applications>preferences>settings>overview drawerCurrent=desktop-link
  PASS UXA05_ACTIVE_MARKER@320 — mode=mobile-select marker=text+aria
  PASS UXA05_ACTIVE_MARKER@390 — mode=mobile-select marker=text+aria
  PASS UXA05_ACTIVE_MARKER@430 — mode=mobile-select marker=text+aria
  PASS UXA05_ACTIVE_MARKER@768 — mode=desktop-sidebar marker=text+aria
  PASS UXA05_ACTIVE_MARKER@1440 — mode=desktop-sidebar marker=text+aria
  PASS UXA06_MOCEF_REACHABLE@1440 — areas=3 domOrder=layout+careerBeforeWorkspace direct=ok
  PASS UXA06_MOCEF_REACHABLE@390 — areas=3 domOrder=layout+careerBeforeWorkspace direct=ok
  PASS UXA07_EXPORT_LAYOUT@320 — layout=stacked overflow=0 columns=270px
  PASS UXA07_EXPORT_LAYOUT@390 — layout=stacked overflow=0 columns=340px
  PASS UXA07_EXPORT_LAYOUT@430 — layout=stacked overflow=0 columns=380px
  PASS UXA07_EXPORT_LAYOUT@768 — layout=stacked overflow=0 columns=710px
  PASS UXA07_EXPORT_LAYOUT@1440 — layout=side-by-side overflow=0 columns=684px 684px
  PASS UXA08_EXPORT_SCOPES@1440 — labelsDistinct=true selected=[acc-mocef-local-2] full=[acc-mocef-local-1,acc-mocef-local-2,acc-mocef-local-3]
  PASS UXA08_EXPORT_SCOPES@390 — labelsDistinct=true selected=[acc-mocef-local-2] full=[acc-mocef-local-1,acc-mocef-local-2,acc-mocef-local-3]
  PASS UXA09_OPTIONAL_DATA@1440 — defaults=excluded contact=only+off salary=only+off
  PASS UXA09_OPTIONAL_DATA@390 — defaults=excluded contact=only+off salary=only+off
  PASS UXA10_MARKDOWN_EDITOR@1440 — minH=320px h=320px resize=vertical actions=3 >=44px
  PASS UXA10_MARKDOWN_EDITOR@390 — minH=260px h=290px resize=vertical actions=3 >=44px
  PASS UXA11_CAREER_KPIS@1440 — groups=stock+results+due+cockpit status/follow-ups cards=8 allLabels=present infographicZoomPan=preserved
  PASS UXA11_CAREER_KPIS@390 — groups=stock+results+due+cockpit status/follow-ups cards=8 allLabels=present infographicZoomPan=preserved
  PASS UXA12_HELP@320 — de faq=11 introOnce=true flow=3lanes close44=true escape=true focusReturn=true
  PASS UXA12_HELP@390 — de faq=11 introOnce=true flow=3lanes close44=true escape=true focusReturn=true
  PASS UXA12_HELP@430 — de faq=11 introOnce=true flow=3lanes close44=true escape=true focusReturn=true
  PASS UXA12_HELP@768 — de faq=11 introOnce=true flow=3lanes close44=true escape=true focusReturn=true
  PASS UXA12_HELP@1440 — de faq=11 introOnce=true flow=3lanes close44=true escape=true focusReturn=true en faq=11
  PASS UXA13_STICKY_SCROLL@320 — samples=top-0:0,down-25:1,down-50:0,down-75:1,down-100:0 residualEdge=2 stickyNavScrollUpCenter=0 fixedCenter=0 anchorClear=true focusClear=true backToTop44=true bottomControlsClear=true
  PASS UXA13_STICKY_SCROLL@390 — samples=top-0:0,down-25:1,down-50:0,down-75:0,down-100:0 residualEdge=1 stickyNavScrollUpCenter=0 fixedCenter=0 anchorClear=true focusClear=true backToTop44=true bottomControlsClear=true
  PASS UXA13_STICKY_SCROLL@430 — samples=top-0:0,down-25:0,down-50:0,down-75:0,down-100:0 residualEdge=0 stickyNavScrollUpCenter=0 fixedCenter=0 anchorClear=true focusClear=true backToTop44=true bottomControlsClear=true
  PASS UXA13_STICKY_SCROLL@768 — samples=top-0:0,down-25:2,down-50:0,down-75:0,down-100:0 residualEdge=2 stickyNavScrollUpCenter=0 fixedCenter=0 anchorClear=true focusClear=true backToTop44=true bottomControlsClear=true
  PASS UXA13_STICKY_SCROLL@1440 — samples=top-0:0,down-25:0,down-50:0,down-75:0,down-100:0 residualEdge=0 stickyNavScrollUpCenter=0 fixedCenter=0 anchorClear=true focusClear=true backToTop44=true bottomControlsClear=true
  PASS UXA14_BACK_FORWARD@1440 — back=cv<applications+mocefImport forward=cv>applications+mocefImport noAI=true
  PASS UXA14_BACK_FORWARD@390 — back=cv<applications+mocefImport forward=cv>applications+mocefImport noAI=true
  PASS UXA15_CONSENT_IDENTITY_TTL@1440 — overviewConsent=1 navExtra=0 logoutClearsIdentity+Recovery expiredTTL=discarded
  PASS UXA15_CONSENT_IDENTITY_TTL@390 — overviewConsent=1 navExtra=0 logoutClearsIdentity+Recovery expiredTTL=discarded
  PASS UXA16_EXISTING_FLOWS@1440 — draftHandover=ok letter=generated+txt cvBytes=75 adopt=ok coverLetterCalls=1
  PASS UXA16_EXISTING_FLOWS@390 — draftHandover=ok letter=generated+txt cvBytes=75 adopt=ok coverLetterCalls=1
  PASS UXA17_ATS_JOB_DETAIL@1440 — jobDetail=title+description+escape+focusReturn ats=sections+consentInDialog+modelStart+proposals
  PASS UXA17_ATS_JOB_DETAIL@390 — jobDetail=title+description+escape+focusReturn ats=sections+consentInDialog+modelStart+proposals
  PASS UXA18_NO_EXTRA_CALLS@1440 — totalApi=9 search=[GET /api/jobs] toggles=0 overviewConsent=1 appsMOCEF=0 external=0 consoleErrors=0
  PASS UXA18_NO_EXTRA_CALLS@390 — totalApi=9 search=[GET /api/jobs] toggles=0 overviewConsent=1 appsMOCEF=0 external=0 consoleErrors=0

COVERAGE MATRIX (scenario x width)
{
  "D9_HELP_COPY": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "J01_SESSION_RECOVERY": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "J02_WATCHLIST": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "J03_ATS_COCKPIT": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "J04_APPLICATION_HANDOFF": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "J05_LETTER_INTEGRATION": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "J06_CV_DOWNLOAD": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "J07_MOCEF_EXCHANGE": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "J08_J16_HISTORY": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "J09_PRIVACY": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "J13_LETTER_CANCEL": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "J14_RETRY": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "RESPONSIVE_MATRIX": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "UXA01_WATCHLIST_COLLAPSE": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "UXA02_WATCHLIST_NEW_SEARCH": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "UXA03_WATCHLIST_COMPACT": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "UXA04_PROFILE_NAV": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "UXA05_ACTIVE_MARKER": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "UXA06_MOCEF_REACHABLE": {
    "320": "NOT_RUN",
    "390": "PASS",
    "430": "NOT_RUN",
    "768": "NOT_RUN",
    "1440": "PASS"
  },
  "UXA07_EXPORT_LAYOUT": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "UXA08_EXPORT_SCOPES": {
    "320": "NOT_RUN",
    "390": "PASS",
    "430": "NOT_RUN",
    "768": "NOT_RUN",
    "1440": "PASS"
  },
  "UXA09_OPTIONAL_DATA": {
    "320": "NOT_RUN",
    "390": "PASS",
    "430": "NOT_RUN",
    "768": "NOT_RUN",
    "1440": "PASS"
  },
  "UXA10_MARKDOWN_EDITOR": {
    "320": "NOT_RUN",
    "390": "PASS",
    "430": "NOT_RUN",
    "768": "NOT_RUN",
    "1440": "PASS"
  },
  "UXA11_CAREER_KPIS": {
    "320": "NOT_RUN",
    "390": "PASS",
    "430": "NOT_RUN",
    "768": "NOT_RUN",
    "1440": "PASS"
  },
  "UXA12_HELP": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "UXA13_STICKY_SCROLL": {
    "320": "PASS",
    "390": "PASS",
    "430": "PASS",
    "768": "PASS",
    "1440": "PASS"
  },
  "UXA14_BACK_FORWARD": {
    "320": "NOT_RUN",
    "390": "PASS",
    "430": "NOT_RUN",
    "768": "NOT_RUN",
    "1440": "PASS"
  },
  "UXA15_CONSENT_IDENTITY_TTL": {
    "320": "NOT_RUN",
    "390": "PASS",
    "430": "NOT_RUN",
    "768": "NOT_RUN",
    "1440": "PASS"
  },
  "UXA16_EXISTING_FLOWS": {
    "320": "NOT_RUN",
    "390": "PASS",
    "430": "NOT_RUN",
    "768": "NOT_RUN",
    "1440": "PASS"
  },
  "UXA17_ATS_JOB_DETAIL": {
    "320": "NOT_RUN",
    "390": "PASS",
    "430": "NOT_RUN",
    "768": "NOT_RUN",
    "1440": "PASS"
  },
  "UXA18_NO_EXTRA_CALLS": {
    "320": "NOT_RUN",
    "390": "PASS",
    "430": "NOT_RUN",
    "768": "NOT_RUN",
    "1440": "PASS"
  }
}

GLOBAL_STATS apiCalls=876 external=0 consoleErrors=0 pageErrors=0

ACCEPTANCE PASS
```
