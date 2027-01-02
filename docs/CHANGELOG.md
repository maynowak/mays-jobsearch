2026-12-29 — Release 2.18.0 — HR Workspace, Docs Wave C, Landingpage C00-B und MOCEF Import/Export

- PR #186 (MINOR): HR Workspace und Settings (lokale In-Memory-Module, Career/HR-Isolation, Lazy-Mount HR-Shell, begrenzte Redis-Readiness-Probes); keine Produktionsdaten, API- oder RIS-Änderungen
- PR #187 (NONE): Dokumentations-Wave-C und Gate-Recovery (technische/Design-System-Reconciliation, API-Inventar, Deployment/Auth-Doku, Index-/Referenzabgleich); reine Dokumentation
- PR #188 (PATCH): Landingpage-C00-B-Recovery (exakte Marken-H1 Mays Jobsearch getrennt von DE/EN-Tagline; Navigation, Suche und responsives Verhalten erhalten)
- PR #189 (MINOR): MOCEF Import/Export W1–W6 im dokumentierten lokalen HR-Funktionsumfang — lokaler JSON/Markdown-Import mit strikter Datei-/Format-/Vertragsprüfung und Read-only-Vorschau; bestätigte atomare In-Memory-Übernahme für `HR-JOB`, `HR-PROC`, `HR-DEAD` und `HR-COM` mit Konflikt-, Duplikat-, Abbruch-, Referenz- und No-Overwrite-Schutz; lokaler Export/Re-Import-Roundtrip sowie DE/EN-, Career/HR-Isolations- und Responsive-Evidenz. Abgeleitete Kategorien `HR-REQ`, `HR-NW`, `HR-INT`, `HR-APP`, `HR-REP` bleiben `NICHT ÜBERNEHMBAR`; `MOCEF-GAP-05` bleibt offen. Keine HR-Persistenz, kein Backend, keine RIS-/AWS-/Terraform-Änderung. Zusätzlich gehärtete Client-Identitätsisolation für zwei authentifizierte Profile ohne `iss`/`sub` (ephemere Transition-Keys verhindern geteilte HR-Drafts/Career-Daten; keine Persistenz-/API-Änderung). Evidenz: vollständige serielle Vitest-Suite `npx vitest run --maxWorkers=1` PASS am Code-Commit `e8fa526a6e2f745f62db3f15a25e7be41df480fb` (409/412 Testdateien, 3 skipped; 4905/4910 Tests, 5 skipped; 0 Fehler); unabhängiges Review `FINDINGS — 2 LOW, 0 BLOCKER`; manueller Screenreader `NOT_RUN`, `WCAG_CONFORMANCE NOT_CLAIMED`. Owner-Entscheidungen 2027-01-02: `R05_DECISION=OWNER_AUTHORIZED_STAGED_ACCEPTANCE`, `R05_42=ACCEPT_WITH_DOCUMENTED_LIMITATIONS`, `R05_PRE_MERGE_PASS=false`, `R05_INDEPENDENT_REVIEW_STATUS=NOT_ATTESTED`, `R05_PRODUCTION_E2E=REQUIRED_POST_DEPLOY` (erfüllt; kein R05 PASS/unabhängige Attestierung behauptet); `SEC-1=APPROVE_BASELINE_21_INHERITED_0_NEW`, `SEC-2=ACCEPT_AS_EXTERNAL_RESIDUAL`, `SEC-3=ACCEPT_AS_EXTERNAL_RESIDUAL`, `SEC-4=DEFINE_TLS_POLICY_ACCEPTANCE`, `SEC-5=GRANT_FOR_EXACT_RELEASE_SCOPE_ONLY`, `SEC-6=ACCEPT_AS_KNOWN_LOW`, `SEC-7=ACCEPT_WITH_ROLLBACK_RUNBOOK`. Regulärer head-gelockter Merge am 2027-01-02 als `3dd3dbaaf4761a79078b7fb6b5345284ccbf5794`; automatische Production-Deployments `9024076674`/`9024092586` SUCCESS; Production-Validator 19 URLs PASS; authentifizierter Production-E2E mit Owner-Login PASS (11 Checks, 116 RIS-GETs HTTP 200, 0 RIS-/API-Writes, 0 Console-/Page-Errors, DE/EN, 1440/390/320); signierter Tag `v2.18.0` und GitHub Release `v2.18.0` veröffentlicht; Lifecycle-Closure mit Owner-Planfreigabe.

Release über PR #189 (regulär gemergt als `3dd3dbaaf4761a79078b7fb6b5345284ccbf5794`; automatische Production-Deployments, authentifizierter Production-E2E, signierter Tag `v2.18.0`, GitHub Release `v2.18.0` und Lifecycle Closure).

2026-12-24 — Release 2.17.5

- PR #184 (PATCH): MOCEF and Career usability polish: owner-supplied 2.17.4 “Hey, guck mal!” infographic replaces the outdated 2.12.5 roadmap graphic (unchanged PNG + optimized WebP, static illustration version 2.17.4, German-only labels honestly disclosed in EN, aspect-ratio loading placeholder/error fallback, cached-image check, zoom/fullscreen/keyboard preserved, no runtime AI/external image provider); read-only unchanged portfolio no-op excluded from dirty state so filter/area navigation is not blocked, real edited import/preview/workflow input stays guarded, custom discard avoids duplicate native confirm, area switch preserves open preview, no auto apply/delete, fingerprint/identity/repository/consent gates unchanged; export selection rows add title/company/status/application date or created-on without widening export data; Career Dashboard source shares including explicit no-source row all use the displayed filtered total with identical chart/label/tooltip values, explicit legacy/timeline scope labels and honest rounding note; 2.17.4 → 2.17.5 PATCH; evidence: full serial suite 365 files/4369 tests PASS (5 skipped), final browser harness 168/168 PASS, existing regression harness 77/77 cases/3794 assertions PASS, consent gate 26/267 + 6/148 PASS, build/release:verify 6/6 PASS; Product evidence reused; Owner final release approval granted for exact head 06a0e6df58bde03ed7852ab1740a2d901d17b912; regularly merged as 98e7c0791a98cb0b1207b56a063d57679e5816a2; Main CodeQL/Consent/SEO gates and automatic Production deployments (JS build 2.17.5/98e7c07) verified; production validator 19 URLs PASS; IndexNow automatic submission success; authenticated Production QA 17/17 PASS (DE/EN 1440/768/390/320, owner manual read-only login, 0 API writes/native dialogs/console/page errors; QA account empty, demo synthetic 32; filled production-data QA NOT_VERIFIED); signed annotated tag v2.17.5 and GitHub Release v2.17.5 published; no API/schema/Consent/RIS/AWS/Terraform change, Remote-MOCEF-Apply blocked; REVIEW_UNVERIFIED for runtime model independence.

Release über PR #184 (regulär gemergt; Tag v2.17.5; GitHub Release veröffentlicht).

2026-12-23 — Release 2.17.4

- PR #182 (PATCH): MOCEF Import Assistant und Usability U01–U08 – Trennung von erkannten Vorschlägen, RIS-Policy-Sperre und echten Konflikten; konkrete Ursachen/sichere nächste Aktionen inline, spezifischer allowlist-sicherer Konfliktbericht-`safeReason`, fail-closed Unbekannt-Diagnose ohne Roh-Freitext, read-only Diagnose ohne Download; Desktop-Sticky-Action-Bar ohne Überdeckung (160/16 Clearance) und mobile statische Action-Bar (≤700 px, 12/16), Scroll-Cue, 44-px-Fokus/Reduced-Motion/kein Overflow; aktuelle DE/EN-Hilfe/Alt/Caption ohne Alt-Roadmap und mit klarer KI-Illustrationskennzeichnung; explizite Datei-/Edited-/Manual-Provenienz mit sofortiger Preview-/Bestätigungs-Invalidierung, Collapse/Tab/Sprache erhalten, Reload/Kontext fail-closed, keine PII in URL/Web Storage; sichtbare Bewerbungsauswahl mit explizitem Leerzustand/Reset, konsistenten Pagern/Dots/Mobile und bestehendem Pending-Navigation-Dirty-Guard für Filter/Suche; keine API-/Schema-/Consent-/RIS-Write-/Allowlist-Änderung, Remote-MOCEF-Apply blockiert; 2.17.3 → 2.17.4 PATCH; finale lokale Evidenz: 364 Testdateien/4365 Tests PASS, 3/5 skipped, Browser-Harness 77/77 Fälle/3794 Assertions PASS, Consent-Gate 26/267 + 6/148 PASS; Owner final release approval granted for exact head c72c07b43ab02018801ac223f142640f55da6489; regularly merged as 8d78fc5223d3264c6da43e5fff4d0e9ffb05a465; signed tag/GitHub Release v2.17.4; Main CodeQL/security and automatic Production deployments verified; authenticated Production QA 8/8 PASS (Remote mode, synthetic 2-create preview policy-blocked, 0 API writes); Production verified.

Release über PR #182 (regulär gemergt; Tag v2.17.4; GitHub Release veröffentlicht).

2026-12-22 — Release 2.17.3

- PR #180 (PATCH): Profilübersicht (Compact Career Summary) – explizite Lade-/Refresh-/Fehlerphasen (`uninitialized | initial-loading | loaded-empty | loaded-with-data | refreshing | error-unavailable`), synchrone Repository-/Identitäts-Ownership und `sourcePending` während der RIS-Initialisierung verhindern eine kurzzeitige falsche 0-/Stale-Anzeige vor dem Ladeindikator; DE/EN Refresh-Copy, `aria-busy`, stabile Kartenstruktur; P2-Regressionstests (14) und lokale P1-Browserakzeptanz 16/16 über 1440/768/390/320 × DE/EN; keine Consent-/Security-Gate-Abschwächung, kein neuer Live-Write-Adapter, Remote-MOCEF-Apply bleibt blockiert; 2.17.2 → 2.17.3 PATCH; Owner final release approval granted for exact head 5545df8d5a6730d9e07d28cbd7f8fb99553efc44; authenticated Production RIS loading-state QA 8/8 PASS; regularly merged as 7873a8b35cb4330343fc273ad0f76f5fb23fbfda; signed tag/GitHub Release v2.17.3; Production verified.

Release über PR #180 (regulär gemergt; Tag v2.17.3; GitHub Release veröffentlicht).

2026-12-21 — Release 2.17.2

- PR #178 (PATCH; signature-recovered replacement for superseded signature-unverified Draft PR #177; identical product tree to 44043ed7; branch `fix/jm-mocef-security-hotfix-01-signed`): Security hotfix: replace the shared insecure Math.random fallback in MOCEF documentId generation with Web Crypto (crypto.randomUUID preferred, existing secureRandomIdSuffix getRandomValues fail-closed fallback); no weak fallback; MOCEF schema, parser, preview, fingerprints, conflict handling, roundtrip compatibility, consent regression gate and Remote-MOCEF-Apply block preserved; remediation of CodeQL HIGH js/insecure-randomness alerts #175–#178; 2.17.2 PATCH release; Owner final release approval granted for exact head f9d36c91db1ef9af3517bf66e53e46578b13a76c.

Release über PR #178 (regulär gemergt; Tag v2.17.2; GitHub Release veröffentlicht); ersetzt den signaturseitig nicht GitHub-verifizierten Draft-Kandidaten PR #177 (Branch/Commits erhalten).

2026-12-21 — Release 2.17.1

- PR #175 (PATCH): MOCEF Import UX & Reconciliation: UX-03 top collapsible workspace/export-import discoverability, UX-04 compact preview/conflict management/session continuity, Acceptance Reconciliation (U01–U30 / R-UX04-01–20 PASS; 31-create roundtrip 32→63, duplicate protection, 31/100/1.000 stress, fail-closed submission workflow), UX-05 controlled combined preview integration, and UX-06 profile main-navigation top-alignment; consent regression gate, Remote-MOCEF-Apply block, security limits and existing MOCEF/01B/01D guarantees preserved; version 2.17.1 PATCH release.

Release über PR #175 (regulär gemergt; Tag v2.17.1; GitHub Release veröffentlicht).

2026-12-20 — Release 2.17.0

- PR #170 (MINOR): Targeted Keyword Content Integration (D02): seven approved keyword-content candidates (C-D01–C-D05, C-D07, C-D08; C-D06 deferred) integrated into 12 existing public HTML pages; 55 clusters / 48 sources / 30 baseline entries preserved; 19 existing public URLs, sitemap, robots, canonical, IndexNow allowlist/mapping and private noindex routes unchanged; no new public URL.
- PR #171 (PATCH): Consent Registration Recovery: additive server-only RIS_TEST_USER_ALLOWLIST_ADDITIONAL union with unchanged primary RIS_TEST_USER_ALLOWLIST; honest consent status/error/gate messages; fail-closed reset of server-derived consent state on identity change/failed load; no wildcards/VITE exposure, no automatic consent, no weakened gates.

Release über PR #173 (regulär gemergt; Tag v2.17.0; GitHub Release veröffentlicht).

2026-12-18 — Version 2.16.0 (Career Intelligence & Application Cockpit, MINOR) — RELEASE CANDIDATE

Release über PR #168 (regulär gemergt; Tag v2.16.0; GitHub Release veröffentlicht).

- **Career Intelligence Dashboard:** Das bestehende Career Dashboard bleibt als zentraler Bereich mit den vorhandenen Analytics und KPIs erhalten. Die Kennzahlen und Diagramme basieren weiterhin auf den bestehenden Datenquellen und Berechnungsregeln; es gibt keine Änderung der Berechnungssemantik und keine zusätzlichen KI-Aufrufe.
- **Vier Premium-Themes und AUTO:** Die vier bestehenden Premium-Themes bleiben ebenso auswählbar wie die AUTO-Option zur automatischen Theme-Auswahl; die Theme-Umschaltung ist in die überarbeitete Oberfläche integriert.
- **Bewerbungsstatus in der Profilübersicht (Compact Career Summary):** Eine kompakte Career Summary in der allgemeinen Profilübersicht zeigt den Bewerbungsstatus auf Basis der bestehenden Datenquelle und Analytics, ohne neue Kennzahlenlogik.
- **Erweiterbarer, zentrierter Arbeitsbereich:** Der Bewerbungsarbeitsbereich lässt sich über einen expliziten Umschalter in eine erweiterte, zentrierte Ansicht überführen. Die kompakte Profilnavigation bleibt auch in der erweiterten Ansicht zugänglich; die bestehende Standardansicht bleibt erhalten.
- **Bewerbungscockpit mit Premium-Navigationsdots:** Das Bewerbungscockpit ergänzt auf dem Desktop Premium-Navigationsdots unmittelbar neben der Scrollleiste der Bewerbungsliste mit adaptiver Dichte. Auswahlzustand und Scrollposition sind voneinander getrennt, sodass Navigation und Scrollen sich nicht gegenseitig überschreiben. Die Korrekturen aus der 01L-Nacharbeit (Scroll-, Bearbeitungs- und Mobile-Stress) sind enthalten.
- **Lokale Bestandssuche und Vorherige/Nächste-Navigation:** Die Bewerbungsliste bietet eine lokale Bestandssuche sowie eine Vorherige/Nächste-Navigation zwischen Bewerbungen, ohne zusätzliche Backend-Abfragen.
- **Unabhängige Bearbeitungsmaske:** Die Bearbeitung einer Bewerbung erfolgt in einer unabhängigen Maske mit Dirty-Close-Schutz und Fokusführung, sodass ungespeicherte Änderungen beim Schließen nicht unbemerkt verloren gehen.
- **Mobile Liste/Detail-Navigation:** Auf mobilen Ansichten ist der Wechsel zwischen Bewerbungsliste und Detailansicht klar strukturiert und direkt navigierbar.
- **Markdown-Dateiauswahl und Dirty-State-Schutz:** Der MOCEF- und Career-Context-Workflow unterstützt die Auswahl von Markdown-Dateien und schützt ungespeicherte Änderungen über einen Dirty-State-Schutz vor unbeabsichtigtem Verwerfen.
- **Einklappbare Fristen- und Karriere-Kontext-Bereiche:** Die Bereiche „Fristen & Kalender“ und „Karriere-Kontext“ starten standardmäßig eingeklappt; Überschrift und Kennzahlen bleiben sichtbar. Der geöffnete Zustand lässt sich gezielt aufklappen, und Eingaben sowie Zustände bleiben erhalten, ohne Berechnungen zu verändern.
- **Öffentlicher Demo-Modus mit synthetischen Daten:** Der Demo-Modus stellt die Oberfläche mit synthetischen Daten isoliert bereit. Er löst keine Schreibzugriffe auf das RIS aus und verursacht keine bezahlten KI-Aufrufe.
- **Accessibility- und Responsive-Verbesserungen:** Die Oberfläche wurde für Breiten von 320 bis 1920 px sowie für Tastaturbedienung, Fokusführung, ARIA-Attribute und reduzierte Bewegung (Reduced Motion) verbessert. Eine pixelgenaue Kontrastmessung oder ein vollständiges Accessibility-Audit sowie Tests auf physischen Geräten wurden nicht durchgeführt und werden nicht zugesichert.
- **Abgrenzung und unveränderte Grenzen:** Version 2.16.0 enthält keine neuen Backend-Endpunkte oder API-Verträge und keine neuen Abhängigkeiten. Eine wissenschaftliche oder fachliche MOCEF-Validierung fand nicht statt; Bewerbungen werden weiterhin nicht automatisch an Arbeitgeber übermittelt. Bestehende bekannte Einschränkungen bleiben transparent dokumentiert.
- **Bekannte Grenzen:** Planungswarnungen sind Teil der vollständigen Terminübersicht und erscheinen beim Aufklappen; AUTO-dark nutzt im Career Dashboard die 2.5D-Panels, während Planung und Karriere-Kontext außerhalb des Theme-Roots die hellen Site-Flächen behalten; vorbestehende mobile Header-/Hamburger-Überlappungen und Wortumbrüche bei 320/1920 px bleiben als Baseline dokumentiert. Eine pixelgenaue Kontrastmessung und physische Gerätetests wurden nicht durchgeführt.
- Version 2.16.0 als MINOR-Kandidat auf Basis 2.15.1 vorbereitet; Push, PR, Main-Merge, automatische Production-Deployments, Tag und GitHub Release bleiben separate, noch nicht freigegebene Schritte.

2026-12-16 — Version 2.15.1 (Product Experience, Mobile Usability & Visual Quality Finetuning, PATCH) — RELEASE CANDIDATE

Release über PR #165 (Draft; Owner-Freigabe ausstehend).

- **Kompakte, einklappbare Merkliste:** Die Merkliste startet standardmäßig eingeklappt, zeigt die Anzahl gemerkter Stellen und lässt sich per Klick oder Tastatur öffnen. Gemerkte Stellen erscheinen kompakt auf neutralen Karten mit Türkis als Akzent; Status, Details und alle bisherigen Aktionen bleiben erhalten.
- **Verbesserte mobile Profilnavigation:** Ein klar beschriftetes Panel „Profilnavigation“ zeigt den aktuellen Bereich und „Profilbereich wechseln“; der aktive Bereich ist nicht nur farblich markiert. Die Navigation steht direkt nach dem Profilbanner, die Desktop-Navigation bleibt unverändert.
- **Übersichtlicher MOCEF-Arbeitsbereich:** Eigener Bereichskopf und Bereichsnavigation; Bewerbungsauswahl und optionale Daten stehen auf dem Desktop nebeneinander und mobil kompakt untereinander. Datenschutzhinweise bleiben vor dem Export sichtbar, ausführliche Details sind einklappbar; Exportaktionen sind klarer gruppiert, Auswahl- und Gesamtexport eindeutig benannt, die Rückkehr zu den Bewerbungen vereinheitlicht.
- **Kompakteres Career Dashboard:** Kennzahlen sind kompakter und in logischen Gruppen angeordnet; alle Kennzahlen und die Infografik-Steuerung bleiben erhalten.
- **Komfortablerer Markdown-Editor:** Der Karriere-Kontext bietet ein größeres, responsives Eingabefeld mit Resize und sichtbarerem Fokus; Import/Export, Format und Logik bleiben unverändert.
- **Verbesserte Benutzerhilfen:** Allgemeine Hilfe und Workflow-Hilfe zeigen die Einleitung nur noch einmal; Dialoge sind stärker am Inhalt ausgerichtet, Schritte, Workflow-Diagramm und FAQ bleiben erhalten.
- **Korrekturen am Scroll-Verhalten:** Sticky-Navigation, „Nach oben“-Schaltfläche und mobile Overlays verdecken keine Überschriften- oder Aktionszentren mehr; „Nach oben“ bleibt erhalten. Vereinzelte LOW-Randtangierungen sind dokumentiert und beeinträchtigen keine Aktion.
- **Verbesserte Textkontraste:** Fokus-, Zustands- und Bedienelement-Grenzen erreichen mindestens 3:1; Textkontraste erfüllen die Qualitätsziele. Zwei rein dekorative KPI-Kartenränder sind als nicht anwendbar dokumentiert.
- **Präzisere Begrenzung des MOCEF-Kompaktexports (Datenschutz):** Die kompakte Überblick-Funktion ist jetzt strikt auf Kernfelder begrenzt. Optionale Datenkategorien (u. a. Kontakt, Notizen, Anschreiben, Statusverlauf, CV-Referenz und Gehalt) werden auch dann nicht exportiert, wenn optionale Schalter gesetzt sind. Standardmäßig bleiben optionale Daten ausgeschlossen; Gehaltsinformationen werden nur auf ausdrückliche Auswahl exportiert. Format und Schema bleiben unverändert.
- Version 2.15.1 als PATCH-Kandidat auf Basis 2.15.0 vorbereitet; Push, PR, Main-Merge, automatische Production-Deployments, Tag und GitHub Release bleiben separate, noch nicht freigegebene Schritte.


Release über PR #162.
2026-12-15 — Version 2.15.0 (Product Experience & Application Workflow, MINOR) — RELEASE CANDIDATE

- **Mobile Session Continuity:** Zulässige Arbeitsdaten desselben Browser-Tabs (abgeleitete Such-/ATS-Profile, manuelle Sitzungsprofile, Merkliste und Auswahlzustände) können nach einem Reload oder mobilem Tab-Discard bis zu 12 Stunden lang tab-lokal wiederhergestellt werden. Die Wiederherstellung ist nicht unter allen Browserbedingungen garantiert; PDF-Datei, extrahierter CV-Text, Anschreibentext, Tokens und Bewerbungsdaten werden nie wiederhergestellt. Abmeldung, Identitätswechsel, Ablauf sowie Widerruf oder Löschung entfernen die Wiederherstellung sofort; eine erneute Verarbeitung des Lebenslaufs wird nicht ausgelöst.
- **Responsive Job Search:** Die Ergebnisliste richtet sich jetzt nach der verfügbaren Containerbreite statt nach dem Viewport: Auf schmalen Containern erscheint automatisch die Listenansicht, auf breiten Containern bleibt die gewählte Rasteransicht erhalten. Ein schwebender „Nach oben“-Button erleichtert die Navigation in langen Ergebnislisten.
- **Session Watchlist:** Interessante Stellen lassen sich aus Suchergebnis, Detailansicht und Merkliste speichern, wieder öffnen und entfernen. Die Merkliste ist Teil der bis zu 12 Stunden gültigen tab-lokalen Sitzungswiederherstellung und nicht unter allen Browserbedingungen garantiert.
- **Bestehende Bewerbungsverwaltung (Übernahme aus der Suche):** „Als beworben eintragen“ öffnet das vorhandene Bewerbungsformular mit vorbelegten Stellendaten und speichert über die bestehende Bewerbungsverwaltung. Existiert bereits eine Bewerbung, wird das vorhandene Bearbeitungsformular geöffnet; Status und Verlauf bleiben dabei erhalten. Die vollständige Stellenbeschreibung dient zur Prüfung und als Anschreiben-Kontext, wird aber nicht als separates Feld in der Bewerbung gespeichert. Bewerbungen werden nie automatisch an Arbeitgeber übermittelt; die eigentliche Bewerbung erfolgt weiterhin direkt beim Arbeitgeber über die Originalanzeige.
- **Anschreiben-Integration:** Das Anschreiben kann aus dem Anschreiben-Fenster in die bestehende Bewerbungsverwaltung übernommen werden. Bei einer neuen Bewerbung wird es zusammen mit der Bewerbung im Status Entwurf gespeichert; bei einer bestehenden Bewerbung im Sitzungsmodus wird es übernommen. Ein Anschreiben allein setzt den Status nicht auf „Beworben“. Bei entfernter Speicherung ist das Anhängen an eine bestehende Bewerbung derzeit eingeschränkt bzw. nicht unterstützt; Teilerfolge und Wiederholungen werden verständlich angezeigt.
- **Gespeicherte CV-Downloads:** Im Anschreiben-Fenster werden angemeldeten Nutzern die zugänglichen gespeicherten Lebensläufe angezeigt und können direkt heruntergeladen werden. Ohne Anmeldung oder ohne gespeicherte Lebensläufe bleibt der Anschreiben-Download verfügbar; Lade- und Downloadfehler werden klar gemeldet.
- **ATS Intelligence Cockpit:** Der ATS-Dialog zeigt Profilgrundlage und Anforderungen übersichtlicher mit ein- und ausklappbaren Pflicht- und Optionalbereichen, verständlicher Erklärung nicht auswählbarer Anforderungen, eindeutigen Aktionen für Einwilligung und Analyse sowie Fokusführung und mobilen Abmessungen. Fehlende Profilvoraussetzungen werden erklärt, ohne den Lebenslauf neu zu verarbeiten.
- **MOCEF Exchange:** Exportumfang und Datenkategorien sind transparent wählbar; Kontakt, Notizen, Anschreiben, CV-Referenz, Verlauf und Gehalt sind standardmäßig ausgeschlossen, Gehalt nur nach ausdrücklicher Auswahl. Dokumentauswahl und kompakte Übersicht liefern die gewählten Daten zuverlässig; Konfliktberichte sind informativ und verändern keine Daten. Die Importvorschau zeigt Konflikte und Warnungen, ohne bestehende Daten zu überschreiben; entfernte Speicherung wird beim Import nicht verändert.
- **MOCEF Career Cockpit:** Verbesserte Auffindbarkeit und Navigation des MOCEF-Bereichs einschließlich Zurück- und History-Wiederherstellung passender Tabs und Auswahl, klarere Abschnittsstruktur, Editorhöhe, Speicher-Feedback, KPI-Gruppierung und tastaturbedienbare Zoom-/Pan-Steuerung der Infografik. Der MOCEF-Einstieg ist direkt aus Dashboard und Bewerbungen erreichbar.
- **Kontextuelle Benutzerhilfe:** Allgemeine Hilfe sowie Kontext-Hilfe für den Bewerbungsablauf und MOCEF sind über die Navigation und an den passenden Stellen der Oberfläche abrufbar und in Deutsch und Englisch verfügbar. Die Hilfe erklärt den Ablauf von der Stellensuche bis zur Bewerbungsverwaltung einschließlich der Grenzen von Sitzungswiederherstellung, CV-Downloads und MOCEF.
- Version 2.15.0 als MINOR-Kandidat auf Basis 2.14.4 vorbereitet; Merge, automatische Production-Deployments, Tag und GitHub Release bleiben separate, noch nicht freigegebene Schritte.

2026-12-15 — Version 2.14.4 (IndexNow Security Remediation PATCH, PR #153; Release Ledger Integrity PR #159 NONE) — RELEASE CANDIDATE

Release über PR #160.

- fix (PR #153 PATCH): validate IndexNow HTTP status at the network boundary (integer 100–599), classify 200/202 explicitly and persist only a fixed sanitized result schema.
- fix (PR #153 PATCH): constrain the result file to a root-level, realpath-checked, symlink-rejected path written with O_NOFOLLOW and mode 0600.
- fix (PR #153 PATCH): revalidate all explicit, all-public and changed-file-mapped URLs; reject unsafe traversal paths fail-closed.
- Security regression suite: 16/16 new tests; IndexNow/workflow/validator focused 78/78; CodeQL Alert #129 fixed on main without dismissal.
- fix (PR #159 NONE): reconstruct the 2.14.2/2.14.3 `sourceCommit` bindings and enforce one shared ledger validation contract in `prepare-release` and `release:verify`; all 27 ledger records valid.
- Version 2.14.4 prepared as PATCH candidate from source commit `a7abee9d`; Main-Merge, automatic production deployment, tag and GitHub Release remain separate approval gates.
## [2.14.3] — 2026-12-14

Release über PR #157.

PATCH: Job Detail Polish Abschluss (JM-UX-JOB-DETAIL-POLISH-04).

- Vierstufiger Beschreibungsvertrag (complete/truncated/suspected/unknown) mit Klartext-Normalisierung; HTML-Tags beeinflussen das Textende nicht.
- Kompakte gelbe Qualitätsindikatoren auf Karten; Tooltip per Hover, Fokus, Tastatur (Enter/Space) und Touch-Tap; synthetische Mausereignisse nach Touch schließen ihn nicht mehr.
- Unicode-sichere Karten-Vorschau (keine zerschnittenen Surrogate).
- Detail-Cockpit: containerbasierte Breite statt Viewport-Arithmetik, dadurch kein Überstand bei 320/390/430 px.
- Karten und Dialog liefern dasselbe Vollständigkeitsurteil (inkl. leerer Text mit Provider-Angabe).
- Browser-Harness mit Testserver-Isolation und aktualisierten Assertions.

- Release über PR #155.
2026-12-14 — Version 2.14.2 (Compact Job Overview & Auto Enrichment PATCH, JM-UX-JOB-DETAIL-RECOVERY-03) — RELEASE CANDIDATE

- fix: result cards are compact again — a collapsed plain-text preview plus exactly one incomplete-source hint; the full description opens in the detail dialog.
- fix: Arbeitsagentur descriptions are enriched automatically on dialog open, including jobs whose original description is empty.
- fix: the detail dialog distinguishes quota, unavailable and error states instead of showing one generic failure.
- fix: duplicate incompleteness warnings are removed; each state renders exactly one status.
- Version 2.14.2 prepared as PATCH candidate; Main-Merge, Deployment and Tag remain separate approval gates.

- Release-Abschluss: Ledger auf `released`, Teilauslieferung dokumentiert (Doku-PR #154).
2026-12-13 — Version 2.14.1 (Job Detail Completeness PATCH, PR #152) — RELEASE CANDIDATE

- fix: the detail dialog loads the full job description through the existing detail endpoint and uses the same text for display, ATS and the cover letter.
- fix: provider-truncated descriptions (trailing ellipsis or unterminated sentence) are detected even when task and requirement keywords are present; the Adzuna "rund um die Uhr …" case is covered.
- fix: the load action is only offered for providers with a real detail endpoint; other sources point to the original posting instead of an ineffective action.
- Version 2.14.1 prepared as PATCH candidate; Main-Merge, Deployment and Tag remain separate approval gates.

2026-12-13 — Version 2.14.0 (MOCEF Career Intelligence, PR #150) — RELEASE CANDIDATE

- feat: MOCEF Career Intelligence modules A–G — exchange engine, application import/export with remote-write lock, career dashboard, personal career context, session-only storage with reload restore, application workflow and the combined acceptance gate.
- fix: imported evidence is capped at `self_reported`; a stale preview can no longer be applied twice; the career context is cleared on an auth change.
- Version 2.14.0 prepared as MINOR candidate; Main-Merge, Deployment and Tag remain separate approval gates.

2026-12-13 — Unreleased (MOCEF Career Intelligence FA02–FA05, PR #150) — MINOR CANDIDATE

- feat: sequential application workflow closure with remote-write blocking, conflict/fingerprint protection, idempotency and DE/EN browser acceptance.
- feat: Career Dashboard mounted from the authorized loaded snapshot; no invented metrics.
- feat: Personal Career Knowledge with full DE/EN localization, controlled Markdown export/import/apply, session-only reload persistence and logout reset.
- feat: FA05 module matrix A–E and modular product acceptance evidence; combined live E2E remains explicitly pending.
- Version remains 2.13.0; target version 2.14.0 is a non-binding candidate. No tag, lease, deployment or main merge.

2026-12-13 — Version 2.13.0 (SEO Marketing Orchestra C, PR #142; SEO Foundation #145, MOCEF Roadmap #144) — RELEASE CANDIDATE

- feat: sechs eigenständige Berufsfeldseiten für Softwareentwicklung, Cloud Engineering, IT-Administration, DevOps, IT-Security und IT im öffentlichen Dienst.
- feat: vier eigenständige Regionsseiten für Frankfurt am Main, Darmstadt, Rhein-Main und Mainz; keine Rolle-Region-Massengenerierung und keine erfundenen Stellen, Gehälter oder Arbeitsmarktzahlen.
- feat: Sitemap, IndexNow-Routenliste und kanonische Metadaten auf 19 öffentliche URLs erweitert; keine Live-Übermittlung.
- feat: Marketing-Roadmap mit dem Owner-Plan 2.13 SEO-Pilot / 2.14 Workflow / 2.15 Dashboard / 2.16 Personal Knowledge konsolidiert; zukünftige Versionen bleiben unverbindlich (Issue #146).
- fix (PR #144): MOCEF-Hilfe trennt veröffentlichten Stand von unverbindlicher Planung; Architektur-, API- und Benutzerdokumente sind angeglichen.
- fix (PR #145): Startseite liefert sichtbaren statischen H1 und Hauptinhalt; Build-Artefakt-, PR-, Main-, Release- und Production-SEO-Gates sind dauerhaft verdrahtet.
- Version 2.13.0 prepared as MINOR release candidate; Main-Merge, automatic production deployment and tag remain separate approval gates.
- Release PR #147: version, lockfile, changelog, prepared ledger and release report only; no additional product change.

2026-12-12 — Version 2.12.5 (Full Job Descriptions PATCH, PR #141) — RELEASE CANDIDATE

- fix: both result cards render the complete job description by default, open and collapsible, without character limit or line clamp.
- fix: MatchCard shows the job description at all; RemainingCard no longer truncates it at 260 characters.
- fix: job tags are no longer capped at eight and long tokens wrap instead of overflowing.
- Version 2.12.5 prepared as PATCH candidate; the version stays 2.12.4; Main-Merge, Deployment and Tag remain separate approval gates.

2026-12-12 — Version 2.12.4 (Results Toolbar and Radar Clearance PATCH, PR #139) — RELEASE CANDIDATE

- fix: results toolbar and keyword search span the full results area again (506 to 814 px at 1440); the duplicate header gutter reservation was removed.
- fix: radar labels stay inside the reserved 144 px gutter (88-116 px wide) and are suppressed between 901 and 1100 px.
- fix: the application preparation is open by default and remains user-collapsible.
- Version 2.12.4 released as PATCH; Main-Merge, Deployment and Tag follow the separate owner approval gates.

2026-12-09 — Version 2.12.3 (Public Metadata Quality PATCH, PR #133) — RELEASE CANDIDATE

- fix: landing meta description shortened from 172 to 158 characters while preserving the “wirklich” headline claim and synchronizing Meta, OpenGraph and Twitter descriptions.
- fix: direct-subpage and public metadata audit retained UTF-8, exactly one description, unique titles, self-canonicals, sitemap/robots/private-noindex and favicon contract.
- Version 2.12.3 prepared as PATCH candidate; Main, Deployment and Tag remain separate approval gates.

2026-12-09 — Version 2.12.2 (Public Favicon Consistency PATCH, PR #130) — RELEASE CANDIDATE

- fix: valid root `favicon.ico` plus existing briefcase SVG; consistent root-relative icon references on all nine public pages and app entry.
- fix: eliminate direct-subpage `/favicon.ico` 404 without changing brand identity, public copy, sitemap, canonicals or robots.
- Version 2.12.2 prepared as PATCH candidate; Main-Merge, Deployment and Tag remain separate approval gates.

2026-12-09 — Version 2.12.1 (IndexNow Predecessor Hardening PATCH, PR #127) — RELEASE CANDIDATE

- fix: paginated, deployment-id-specific previous matcher Production detection; missing/ambiguous predecessor, API/pagination failures, missing commits and temporally invalid predecessors now fail closed instead of triggering an all-public submission.
- fix: submission markers are written only after an actually accepted IndexNow run; dry-runs, empty diffs and failed submissions create no success marker.
- The explicit initial fallback remains available only through the manual `allow_initial` dispatch input.
- Version 2.12.1 is prepared as a PATCH candidate; Main-Merge, Deployment and Tag remain separate approval gates.

2026-12-09 — Version 2.12.0 (Public Product Pages & SEO MINOR, PR #124) — RELEASE CANDIDATE

- feat: fünf öffentliche Produktseiten (`/ki-jobsuche`, `/job-matching`, `/bewerbungsverwaltung`, `/lebenslauf-analyse`, `/ats-analyse`) mit konsolidierter Terminologie, fiktivem Matching-Beispiel und gemeinsamer responsiver Navigation.
- feat: Sitemap, IndexNow-Allowlist/Mapping und Production-Validator auf neun öffentliche URLs erweitert; private App-Routen bleiben `noindex`.
- feat: sichtbarer mobiler Navigations-Scrollbalken, aktiver Punkt sichtbar und sichere Anker-/Fokusparameter.
- Änderungen sind als MINOR-Kandidat vorbereitet; Main-Merge, Deployment und Tag bleiben separate, noch nicht freigegebene Schritte.

2026-12-07 — Version 2.11.0 (Multi-Engine SEO MINOR, PR #116) — RELEASE CANDIDATE

- Neue Funktion: Multi-Engine-SEO-Vorbereitung mit exakter Production-Host- und Build-SHA-Validierung, IndexNow-Dry-Run und gegatetem `deployment_status`-Workflow.
- Nur geänderte öffentliche Sitemap-URLs seit dem vorherigen erfolgreichen Production-Deployment; initial vier öffentliche URLs; Preview- und alternative Vercel-Hosts ausgeschlossen.
- Per-SHA-Cache und Concurrency gegen Doppel-Übermittlung; Key-Datei- und Sitemap-Prüfung; HTTP 200/202 getrennt vom Indexing-Status.
- Bing-Webmaster-Verifikation über `VITE_BING_SITE_VERIFICATION` vorbereitet; `INDEXNOW_ENABLED` bleibt deaktiviert.
- Robots/noindex nach Google-Empfehlung: nur `/api/` disallowed, private Routen crawlbar mit `X-Robots-Tag: noindex` und Authentifizierung.
- Tests: 2793 PASS / 5 skipped; 39 fokussiert PASS; Build PASS; release:verify 5/5; keine Live-Übermittlung.

2026-12-07 — Version 2.10.1 (MOCEF Checkbox Hotfix PATCH, PR #113) — RELEASE CANDIDATE

- Integriert den MOCEF-Checkbox-Hotfix auf Main 2.10.0; der Checkbox-Wert wird synchron vor dem funktionalen State-Updater erfasst.
- Privacy Consent Center aus 2.10.0 vollständig erhalten; keine Änderung an Consent-Zwecken, Texten oder Gates.
- 2.9.1 bleibt als nie veröffentlichter, durch 2.10.0 abgelöster Kandidat dokumentiert; der Hotfix wird als 2.10.1 weitergeführt.
- Regressionstests für schnelle Checkbox-Wechsel, Mehrfachauswahl, Rerender, leere Auswahl, Privacy-Defaults und Exportdaten erhalten.
- Release-Tooling: superseded-never-released-Kandidaten blockieren die erneute Vorbereitung desselben PR nicht; aktive, getaggte und deployte Kandidaten bleiben geschützt.
- Keine RIS-/AWS-/Terraform-/Cognito-Mutation, keine zusätzlichen KI-/Provider-Aufrufe, keine Extra-Abrechnung.

2026-12-07 — Version 2.10.0 (Privacy Consent Center MINOR, PR #112) — OWNER-APPROVED

- Neue Funktion: zentraler Datenschutzbereich unter Profil → Einstellungen mit getrennten Bereichen für Bewerbungs-, Lebenslauf-, Such-/ATS-Profil- und KI-Verarbeitungsinformationen.
- Einheitliche Statusquelle: Übersicht und Einstellungen teilen den serverseitigen Consent-Status; nach Grant/Withdraw wird die Übersicht ohne Seiten-Reload aktualisiert.
- Direkte Navigation: Deep Links `/profil?tab=settings#privacy-…` sowie kontextuelle Links aus Übersicht, CV-Liste, Suchprofilen und Storage-Auswahl.
- CV-Grant erst nach expliziter Art.-9-Checkbox; keine neuen Zwecke, Texte oder Gates; KI bleibt pro Aktion und ohne dauerhafte Einwilligung.
- Tests: 2757 PASS / 5 skipped; Build PASS; E2E 320/390/768/1440 + Grant-Flow PASS. Kein RIS-/AWS-/Terraform-/Cognito-Eingriff, kein Production-Deployment.
- PR #115 (PATCH): MOCEF-Roadmap-Texte nach dem 2.10.0-Release auf 2.12.0/2.13.0/2.14.0 ausgerichtet; keine MOCEF-Logikänderung.

2026-12-07 — Version 2.9.1 (MOCEF Checkbox Runtime Hotfix PATCH, PR #113) — SUPERSEDED, NEVER RELEASED

- Superseded by 2.10.0 before merge; the same checkbox fix continues in the 2.10.1 release candidate.
- Fix optional MOCEF export checkbox crash by capturing `event.currentTarget.checked` before the deferred `setSelection` update.
- Preserve all initial privacy defaults; no automatic scope expansion or data transfer.
- Add regression coverage for rapid toggles, selection preservation, repository rerender, empty state and synthetic remote mode.
- Add safe read compatibility for historical release-ledger IDs/statuses while keeping new release IDs strict.
- Add P1 backlog JM-APPLICATION-RESILIENCE-AND-RECOVERY-01; no general recovery implementation.

2026-12-07 — Version 2.9.0 (MOCEF Exchange Intelligence MINOR, PR #111)

- MOCEF Markdown engine with strict parser, duplicate-key/size/depth/operation limits and schema/domain validation.
- Template, selected, summary, changes-template and complete authorized exports with privacy defaults and segmented part files.
- Import preview/conflict categories and safe session-only atomic apply; RIS mass import blocked without new BFF contracts.
- MOCEF workspace with file/drop/paste import, before/after preview, explicit confirmation and responsive help.
- Review hardening: payload-scoped create idempotency, domain-validated previews, sequential same-target operations, invalidierungs-sicherer Batch-Rollback and follow-up-note privacy.
- Final hardening A1–A4: locked private-batch isolation, in-transaction fingerprint recheck, preview invalidation/late-result guards, exact domain diffs, serialized-size/export-group checks, parser/schema alignment and help focus trap.
- Owner roadmap: 2.9.0 session-only; sequential Application Workflow is 2.12.0 with existing RIS single-item services and no batch API.
- “Hey, guck mal!” AI-generated infographic added as original PNG and optimized WebP; dashboard/career context are marked roadmap.

2026-12-06 — Version 2.8.0 (Quality & Security Intelligence MINOR, PR #109) — OWNER-APPROVED

- ATS language/action and ESM fix; 64 KB body and max. 5 AI formulations.
- Job-details 10-slug/128 KB; match 250-job/1 MB; provider catalogue timeout; explicit free-pricing fields; EdenAI production key separation.
- Matching prompt injection guard, target-role/description evidence, JSON-skill normalization, score clamp and slug dedupe; synthetic quality dataset.
- Consent-gated remote application writes are enforced in the BFF and client; reads/export/delete preserved on withdrawal; no RIS contract change.
- Chromium multi-tab 21/21; Firefox PASS; WebKit host-blocked; no live AI/Cognito PASS claimed.
- Owner exception: forward release approved despite pending external live-translation acceptance; 2.7.2/2.7.3 remain untagged and superseded.

2026-12-06 — Version 2.7.3 (Translation Resilience PATCH, PR #108) — DEPLOYED / PENDING PROVIDER ACCEPTANCE

- 2.7.2 reconciled: production deployed at `8b63bd4`, acceptance failed, no tag, no GitHub Release.
- One full injection-guarded prompt for primary and fallback; explicit free validation per attempt.
- One provider attempt per model, maximum two model attempts; no implicit provider fallback for translations.
- Precise model/provider/quota/auth/network error separation; no fallback outside model-unavailable.
- Data-sparse diagnostics and free-fallback UI notice; original text and explicit-action-only translation preserved.
- **Release status:** deployed at `a3e9609`; three live translation checks returned external HTTP 429 `rate_limited`; no tag, no GitHub Release; acceptance `PENDING_PROVIDER_AVAILABILITY`. No 2.7.4 is created from the provider rate limit alone.
- **Auditlog reconciliation:** 2.5.1/2.6.0/2.7.0/2.7.1 ledger states reconciled with verified tags/releases; 2.7.2 remains deployed-unaccepted; 2.7.3 remains deployed with PENDING_PROVIDER_AVAILABILITY. No product or release-state change.
- JM-UX-57C: sticky sidebar follows the existing navbar visible/hidden state with a small top gap, synchronized transitions and dynamic wheel bounds; reduced motion and mobile natural flow preserved.
- JM-UX-58: result-radar labels use 12–13px, dynamic widths, multiline titles, full hover/focus titles, a reserved header gutter and collision-free layout at 1920/1440/1280/1024/mobile; no API/AI requests added.

2026-12-06 — Version 2.7.2 (Translation Repair PATCH, PR #107) — RECONCILED

- Production deployed at `8b63bd4`; acceptance failed; **no tag and no GitHub Release**.
- Gemma 26B free returned HTTP 502/model_unavailable; direct Gemma 31B free returned HTTP 200/translated.
- 2.7.3 is the bounded correction candidate; no retroactive release verification is claimed.

- Gemma 26B free production failure (`502 model_unavailable`) reproduced; free Gemma 31B fallback verified.
- One explicit free fallback on model-unavailable only; no paid fallback.
- Selected model propagated to detail translation; concrete model/quota errors; stale-response guard.
- Original description and security containment preserved.

2026-12-06 — Version 2.7.1 (JM-UX-57 Sidebar Scroll PATCH, PR #106)

- Initial search sidebar uses natural flow without any artificial max-height or internal scroll.
- Result-list sidebar is full-height tall-sticky; wheel over the menu translates the whole sidebar, while wheel over results scrolls the main page.
- Mobile fallback and design freezes preserved.
- Visual owner acceptance remains pending; no production release.

2026-12-06 — Version 2.7.0 (Advanced UX, PR #105)

- **JM-UX-46/47:** transluzente, kontraststabile Jobkarten; konsistente Arbeitgeber-, Standort-, Remote-, Quellen- und Veröffentlichungsmetadaten.
- **JM-UX-48:** Detailkopf mit Score, Rang, Quelle, Datum und responsiver Aktionsstruktur; Scroll-/Footer-Vertrag erhalten.
- **JM-UX-50:** expliziter Original-/Übersetzungswechsel im Detaildialog für Deutsch/Englisch, inklusive Lade-, Fehler- und Retry-Zuständen; keine automatische Übersetzung.
- **JM-UX-51:** kompakte, aufklappbare Interviewvorbereitung in Karten; vollständige Vorbereitung im Detaildialog.
- **JM-UX-52:** optionale Anwendungssprache für neue Matching-/Interviewtexte; ATS-Sprachunterstützung bleibt offene Teilaufgabe; keine Neugenerierung gespeicherter Ergebnisse.
- **JM-UX-55/56:** deterministische A-Z/Z-A-Sortierung und intelligenter Buchstaben-/Bereichsfilter.
- **JM-UX-57:** unabhängig scrollbare Filter-Sidebar mit sicherem Mobile-Fallback.
- Sicherheits-Containment aus 2.5.1 bleibt aktiv; Alerts/Digest bleiben deaktiviert.

2026-12-05 — Version 2.5.1 (Security PATCH: fail-closed cron digest, PR #104)

- **Cron security:** `/api/cron/digest` fails closed without `CRON_SECRET`; Bearer-only authentication with hashed constant-time comparison; removes `x-vercel-cron` trust; supports Vercel Cron GET and authenticated POST.
- **Data minimization:** unauthorized requests perform no data work or mail sends; subscriber emails/provider details are removed from responses and logs; generic provider errors.
- **Output safety:** digest HTML is escaped; external URLs are restricted to HTTP(S).
- **Single-flight:** existing Upstash lock prevents overlapping digest runs; a busy run performs no subscriber reads or mail sends.
- **Per-recipient idempotency:** daily SHA-256(email) claim with 30h TTL before send; duplicate claims skip without mail. At-most-once per recipient/day, not exactly-once.
- **Alerts containment:** public subscribe/unsubscribe/stat endpoints fail closed unconditionally; no flag re-enables legacy mutations. Digest delivery is paused by default; only a later verified, owned subscription may be eligible after explicit secure activation.
- **Token-free multi-tab security:** no OIDC access/ID/refresh token crosses BroadcastChannel; tabs use local silent auth or require reauthentication.
- **Verification:** focused security tests 19/19; full suite/build/API and release verification passed.
- Released as 2.5.1 under the owner-approved one-time containment PATCH exception; alerts API and digest remain disabled. No rollback to 2.5.0.

# Changelog

2026-12-04 — Version 2.6.0 (Unified Results & Compact Job Cards, PR #103)

- **Unified Results (JM-UX-30/31):** eine einheitliche Ergebnisliste für bewertete und
  unbewertete Jobs; Toolbar, Keyword-Filter, Chips, Counts, Sortierung, List-/Grid-Ansicht,
  Detail-, ATS- und Anschreiben-Aktionen sind in allen KI-Zuständen verfügbar.
- **Pagination (JM-UX-32/33):** Seitengrößen 10, 20, 50, 100, 250 und Alle, Default 20;
  Filter und Sortierung vor der Pagination, Seiten-Klamming bei Filterwechsel.
- **Konsistente Counts (JM-UX-34):** Trefferanzahl berücksichtigt Keyword- und
  Scored-/Unscored-Filter.
- **Compact Job Cards (JM-UX-35–38):** horizontaler Score-/Rang-Kopf, volle Kartenbreite für
  Titel, Firma, Metadaten, Tags, Match-Reason, Vorbereitung und Aktionen; Vorbereitung bleibt
  standardmäßig sichtbar, einklappbar und im Detaildialog vollständig verfügbar; einheitliche
  Aktionszone ohne Strecken auf die höchste Karte.
- **Toolbar & Radar-Clearance (JM-UX-39/40):** volle Breite der holografischen Keyword-Suche,
  responsive Toolbar mit Counts, Scored-/Unscored-Filter, Sortierung, Ansicht und Pagination;
  Radar-Labels als kompakte Pills im reservierten 144-px-Gutter, Pill-Unterdrückung bei
  901–1100 px, kein Back-to-Top auf Results-Screens unter 901 px.
- **Security-Reconciliation:** 2.5.1 fail-closed Cron-Authentifizierung, Single-Flight, Empfänger-Daily-Claim, Alerts-Containment, Digest-Pause und tokenfreie Multi-Tab-Epoch sind integriert; keine Reaktivierung des unsicheren Alerts-Flows.
- **Designschutz:** Hintergrundbilder, Intelligence Core, Scrollnavigatoren und Design
  Freezes unverändert; keine neue API, kein neuer Credential- oder Datenfluss.
- **Fine-Tuning (JM-UX-41–45, 49, 53–54):** abgestimmte Scroll-/Sticky-Ziele, Radar-/Floating-Control-Abstand, konsolidierte Statuszahlen, Smart Pagination bei einer Seite, zustandsabhängige Such-/KI-Aktionslabels, animierte Aktivitätsdots während Suche/Bewertung, klar getrennter Detail-Scrollbereich mit festem Aktionsfooter und einheitliche Detail-Buttonhöhen.
- **JM-UX-54A:** Aktivitätsdots an die tatsächlich sichtbare Suchstatusbeschreibung verschoben; erste Suche, Re-Search und KI-Bewertung sichtbar, Abschluss/Fehler/Reduced Motion/ Mehr-Tab-Verhalten geprüft; keine doppelte Statusanzeige.
- **JM-UX-54B:** Aktivitätsdots unmittelbar hinter dem oberen sichtbaren Status (Core bei erster Suche/Re-Search, Flow bei KI-Bewertung); Suchbutton behält ausschließlich den ursprünglichen Spinner; Desktop/Mobile, Abschluss/Fehler/Reduced Motion und unabhängige Tabs verifiziert.
- Version 2.6.0 (MINOR); Draft-PR #103. Kein Main-Merge, Tag oder Production-Deployment in diesem Schritt.

2026-12-04 — Version 2.5.0 (Nested Orchestra: Job Detail, Loaded-Result Search, Visual Intelligence, PR #102)

- **Job Detail Intelligence:** portalierter, responsiver Detaildialog mit vollständiger
  verfügbarer Beschreibung, strukturierten Metadaten, Original-/Anschreiben-/ATS-Aktionen,
  Fokusfalle, Escape, Scroll-Lock und transparenter Kennzeichnung fehlender oder gekürzter Texte;
  Aktionen schließen den Dialog zuerst, späte ATS-Anreicherung ist abgesichert.
- **Loaded-Result Search:** lokale Stichwortsuche oberhalb der Ergebnisliste mit AND-Semantik,
  entfernbaren Chips, gefilterten/originalen Zählern, Reset/Empty State und sicherem
  React-Text-Highlighting; keine zusätzliche Job- oder KI-Anfrage, Scores unverändert.
- **Visual Intelligence:** kontraststabile, transparentere Intelligence-Karte, helle sticky
  Ergebnis-Toolbar, abgestimmte Navbar-/Radar-Offsets inklusive sticky Results-Header und überlappungsfreie 390-px-Kompaktkarte.
- **Designschutz:** Hintergrundbilder, Kugel/Orbits, fixed/contain-Verhalten, reduced motion und
  bestehende Scrollnavigatoren unverändert.
- **Multi-Tab-Session:** tab-lokale OIDC-Identität wird über einen gezielten BroadcastChannel-
  Handshake geteilt; Logout/Erasure propagieren, Demo-Modus bleibt tab-isoliert, durable Listen und
  Consent werden bei Fokus/Control-Events aktualisiert. Keine Tokens/CV-/Profildaten in
  localStorage oder unnötigen Broadcasts.
- Version 2.5.0 (MINOR); Draft-PR #102. Kein Main-Merge, Tag oder Production-Deployment in diesem Schritt.

2026-12-04 — Version 2.4.0 (Career Intelligence Command Center, PR #101)

- **Search Command Center:** Results grid/list toggle, compact count/sort toolbar,
  sticky filter column, controlled result display and retained MatchRadar/job actions.
- **Career Intelligence:** State-driven core and data flow for profile → analysis →
  AI → matching → jobs, with truthful idle/searching/matching/jobs-found/complete/error
  states, no extra API calls, reduced-motion and offscreen animation pause.
- **CV command center:** Wider editor/preview workspace, sticky preview and footer;
  left editor navigator preserved; import/status navigator covers source, preview and
  summary/adoption phases.
- **Account & Privacy:** Card-width responsive account overview and consent cards;
  consent semantics, export and erasure gates unchanged.
- **Demo isolation:** Fixed floating demo control no longer acts as a flex item;
  profile dashboard remains centered and demo controls retain minimize/exit/isolation.
- Version 2.4.0 (MINOR); no Main merge, tag or deployment in this step.

2026-12-03 — Version 2.3.0 (Release Candidate, PR #100)

- **Produktions-UX (G01/#99):** Bewerbungen unterscheiden initiales Laden,
  Refresh, bestätigten Empty State und Fehler; Statusübersicht nutzt die volle
  Breite mit responsiven 5/3/2/1-Karten; May-Hilfe bleibt unter der Navigation;
  der Profil-Hintergrund ist viewport-orientiert und erhält beide Gesichter.
- **SEO (G02):** öffentliche Rechtsseiten sind indexierbar mit Self-Canonical;
  Sitemap/robots/private Noindex-Bereiche geprüft; keine fehlerhaften Redirects
  gefunden, die beabsichtigte www-Kanonisierung bleibt erhalten.
- **Maintenance (G03/#96):** E2E-Routing-Guard, stabile Docker-/ip-quota-
  Vorbereitung, funktionale Navbar-/CV-E2E-Verträge und konsolidierte
  historische Consent-Dokumentation; signierte Rekonstruktion der Historie.
- Version 2.3.0; keine Main-Merge-/Deployment-Freigabe in diesem Schritt.

2026-12-03 — Production UX Acceptance (PR #99, Draft, Branch `feature/jm-production-ux-01`)

- Bewerbungen: initiales Laden mit Skeleton, Refresh mit sichtbaren Daten,
  bestätigter Empty State und Fehler mit Retry; Owner-/Repository-Wechsel ohne
  Altdaten.
- Profil: Statusübersicht nutzt die volle Dashboard-Breite (5/3/2/1 Karten);
  May-Hilfe bleibt bei sichtbarer Navigation überlagerungsfrei.
- Profil-Hintergrund: unveränderte Gesichts-Derivate in einer festen
  `100dvh`-Ebene mit `contain`; Inhalt scrollt unabhängig, beide Motive bleiben
  erhalten. Version 2.2.0 unverändert; kein Merge/Deployment in diesem PR.

2026-12-03 — Signed successor PR #98 (Re-Signierung der G05-A-Integration, keine funktionalen Änderungen)

- Re-signiert die 55 Commits der konsolidierten G05-A-Integration aus PR #95; Tree unverändert, Version 2.2.0 unverändert.

2026-12-01 — PR #95 G05-A Consolidated Integration (Draft, Branch `integration/jm-release-consolidation-01`)

- Konsolidierte fünf offene Arbeitspakete auf einem Integrationsbranch
  (Ausgangs-Main `9c5b3b8`, Version unverändert 2.2.0):
  - **#89 Mobile CV Upload**: Android-PDF-Lesefehler, Einzelparsing,
    Dokument-Deduplizierung.
  - **#90 Profil Loading UX**: Profil-Statusmodell, Ladeinformationen,
    gezieltes Nachladen.
  - **#91 Consent Mobile UX**: Einwilligungsdialog für Mobil und Desktop,
    sichtbare Verarbeitung, Status „unbekannt ≠ fehlend".
  - **#92 Account Management**: Mein Konto, Passwort, Reset, E-Mail,
    Kontolöschungs-Freigabe-Gate (UX).
  - **#93 Responsive UX + Demo**: Mini-Menü im Viewport, globale Sprungmarken,
    kompakter „Nach oben"-Button, Demo-Hinweis unter dem Header.
- Integrität: alle fünf PR-HEADs als Ancestore, `api/`-Diff leer, keine
  Consent-Versionen/Hashes/Allowlisten, kein Main-Merge, kein Deployment.
- Konsolidiertes Testergebnis: serielle Vollsuite 2332 bestanden/5 skip,
  TypeScript + Production-Build, E2E-Batterie Chromium + Firefox grün.
- **Status: Draft — Release approval pending (siehe PR #95, Report
  `docs/reports/JM-RELEASE-CONSOLIDATION-01.md`).**

2026-12-01 — PR #96 G05-B Maintenance Increment (Draft, Branch `feature/jm-maintenance-01`)

- Wartungspaket **ohne Produktcodeänderung** (nur `tests/` + `docs/`,
  Version unverändert 2.2.0):
  - **JM-41 E2E-Routing**: gemeinsamer Test-Helper + Guards für die 37
    verbleibenden Suiten (App-Modul `/api/_lib/` wird vom API-Mock nicht mehr
    abgefangen); 6 Sekundärdefekte als Testdefekte behoben.
  - **JM-43 Teststabilität**: ip-quota-parallel-Setup (Image-Vorbereitung,
    lautes Readiness, Env-Isolation, kollisionsfester Containername, alle
    docker-CLI-Aufrufe hart begrenzt) — serielle und parallele Vollsuite grün.
  - **JM-45 Navbar-E2E**: veraltete `relative`-Erwartung durch funktionale
    Vertrags-Assertions ersetzt (GRÜN im #95-Kompat-Baum).
  - **JM-46 CV-Workflow**: veraltete Testlabels aktualisiert (kein
    Produktfehler).
  - **JM-42**: WebKit-Umgebungsblocker mit reproduzierbarem Installationsweg
    dokumentiert (ENVIRONMENT_BLOCKER).
  - **JM-31–34**: historische Consent-Dokumentations-PRs #29/#32/#34/#35
    bewertet (CONSOLIDATE/SUPERSEDED) und als unveränderte Originale
    konsolidiert.
- **Status: Draft — Release approval pending (siehe PR #96, Report
  `docs/reports/JM-MAINTENANCE-01.md`).**

2026-11-29 — Mobiler CV-PDF-Upload repariert (PR #85, Merge `73c5f3b`)

- Android Chrome und iOS Safari melden für PDFs teils `application/octet-stream`
  oder einen leeren MIME-Typ; die Validierung lehnte gültige PDFs deshalb ab.
  Explizite PDF-MIME-Typen genügen jetzt auch ohne Dateiendung, generische
  Binärtypen weiterhin nur mit `.pdf`-Endung; alle anderen MIME-Typen bleiben
  abgelehnt, 0-Byte- und 10-MB-Grenze unverändert.
- Der signierte Upload sendet unabhängig vom Filepicker-MIME immer
  `Content-Type: application/pdf` und passt damit zum PDF-Upload-Ticket.
- Die DE/EN-Fehlermeldung nennt jetzt Dateien-App und 10-MB-Limit.
- Tests: Validierung 12/12, fokussierte Upload-/Picker-Suiten 124/28/102 PASS,
  mobiler E2E (390 px) 4/4 PASS; Vollsuite auf dem Feature-Branch
  2.197 PASS / 5 skipped. Kein Deployment in diesem PR.

2026-11-25 — Übersetzungs-JSON-Wrapper behoben (PR #70, Merge `ee2ce6f`)

- Bei ungültigem Modell-JSON zeigt die Übersetzungsansicht keinen Roh-Wrapper
  mehr: strikte JSON-Extraktion, tolerantes Entpacken (fenced, double-encoded,
  abgeschnitten) mit JSON-Escape-Dekodierung; nicht rekonstruierbare Wrapper
  schlagen bewusst kontrolliert fehl (fail-closed, keine Teil-Übersetzung), der
  Originaltext bleibt stehen.
- Client-Guard `unwrapTranslationEnvelope` verhindert die Anzeige von
  `{"translation":"…"}` auch im Browser; Übersetzungen über 30.000 Zeichen
  werden nicht stillschweigend gekürzt.
- Härtung des vorangegangenen Hotfixes (Merge `776112b`) für abgeschnittene und
  doppelt kodierte Wrapper.
- Tests: fokussiert 102 PASS (5 Dateien), Vollsuite 2.190 PASS / 5 skipped;
  Übersetzungs- und Job-Display-E2E PASS.
- Production: beide Vercel-Deployments READY, Footer
  `Version 2.2.0 · production · main · ee2ce6f`; Smoke 7 Routen × 1440/390 PASS.
  Grenze: der Live-Provider-Check blieb bei 502 `model_unavailable`.

2026-11-25 — Security: sichere Stellenanzeigen-Darstellung (PR #68, Merge `b4157e5`)

- Beschreibungen aus externen Quellen werden vor der Anzeige durchgängig
  bereinigt: Script-, Style-, noscript-, SVG- und MathML-Inhalte entfernt,
  Event-Handler und `javascript:`-Links entfernt, HTML-Entities korrekt
  dekodiert (`&le;`, `&Omega;` und weitere), URLs und Query-Parameter bleiben
  intakt, Block-/Listen-/Tabellenstruktur bleibt als Text erhalten.
- CodeQL: 86 offene Alerts auf der Basis `df1fe01` → 0 am Release-HEAD; keine
  Regeln deaktiviert, keine Dateien ausgeschlossen, keine Dismissals.
- 16 identische Fixtures im Vorher-/Nachher-Vergleich gegen `main` `aa57500`:
  kein unerwarteter Textverlust, Struktur/Entities/URLs korrekt, 0 unsichere
  Muster (`<script`, `onerror`, `javascript:`) in den Ausgaben.
- Neue deterministische Job-Display-E2E (1440/390): 0 Scripts, 0
  Event-Handler, 0 XSS-Ausführung, 0 Overflow; Vollsuite 2.158 PASS / 5 skipped.
- Production: beide Vercel-Deployments READY, Footer
  `Version 2.2.0 · production · main · b4157e5`.
- Zu diesem Zeitpunkt sichtbar und vorbestehend: Roh-Wrapper in der
  Übersetzungsansicht — mit PR #70 behoben.

2026-11-25 — PR #66 Consolidated UX Release (Production `df1fe01`)

- Integrierte drei production-verifizierte UX-Pakete:
  - **Profile Layout Consistency**: gemeinsame Profil-Shell für Header,
    Sidebar und Navigation; Applications-Arbeitsfläche erweitert nach rechts,
    ohne Header/Sidebar zu verschieben; einheitliche Sticky-/Mobile-Breakpoints.
  - **CV Import Expanded View**: „Alle Abschnitte aufklappen/einklappen“ mit
    sichtbarem Radar; Screenshot-Modus unabhängig und mit
    Zustandswiederherstellung.
  - **CV Editor Expanded View**: acht Editorabschnitte gemeinsam auf-/zuklappen;
    Radar und Turbo-Hände bleiben sichtbar; Validierungsfokus und Live-Vorschau
    unverändert.
- Merge `df1fe01`; automatische Vercel-Production-Deployments
  `dpl_GXVGsTs1u98y2952bCqGUVuCtBgE` (`mays-jobsearch`) und
  `dpl_BrrdddUMvZ21YyUTWn8z6RidGVPr` (`mays-job-matcher`) READY; beide
  Domains Footer `df1fe01`.
- Gates: 2.113 Vitest PASS / 5 skipped (202 Dateien); TypeScript/Build PASS;
  CodeQL PASS; 42 Production-Smoke-Checks PASS; authentifizierte Read-only-
  Production-E2E PASS (0 Writes, 0 Console-/Page-Errors).
- Bekannte Altlast: `cv-builder-workflow-02a` erwartet den alten Buttontext
  „Lebenslauf speichern“ statt „Entwurf übernehmen“ und schlägt bereits auf
  `e92d78b` fehl; keine Produktregression.

2026-11-25 — Application Edit + eigenes Anschreiben (PR #65, Merge `e92d78b`)

- Tab-/Bewerbungswechsel bei unverändertem Formular ohne Warnung; bei echten
  Wertänderungen Dialog **Speichern und wechseln / Änderungen verwerfen /
  Weiter bearbeiten**.
- Speicherfehler erhalten Dialog und alle Eingaben; Navigation erst nach
  bestätigtem Speichern oder Verwerfen.
- Eigenes Anschreiben im Tab **Dokumente**: explizit speichern, ohne KI, ohne
  neue Version; Session- und RIS-Modus; bestehende Versionen bleiben
  unverändert.
- Tests: fokussiert 69 PASS; Vollsuite 2.105 PASS / 5 skipped; Browser-E2E für
  Tabwechsel, 409-Retry, Reload, Version und Session-Modus PASS.

2026-11-23 — Application Save UX (PR #58, Merge `3579ade`)

- Speichermodusabhängige Erfolgsmeldung für manuelle Bewerbungsentwürfe:
  Session- vs. Konto-Meldung erst nach bestätigtem Create/List.
- Fehler und Duplikate zeigen keine falsche Erfolgsmeldung; Idempotency-Retry
  bleibt erhalten.
- Tests: 59 fokussiert PASS; Remote-Recovery-E2E und Session-DE/EN PASS;
  Vollsuite 2.091 PASS / 5 skipped.

2026-11-22 — CV timeout hotfix (PR #10, Merge `7c27ec7`)

- BFF-Timeout für RIS-CV-Listen von 10 s auf 25 s erhöht; bessere
  Fehlermeldungen bei kaltem RIS-Start.
- Production-Deployment `dpl_CEmPaMv3CaySfShvac9kRJ2Mhsx7` READY; Live-Routen
  und unauthentifizierte API-Antworten geprüft.

Unreleased — 2026-11-19

- Improved the shared CV and job parsers used by the versioned analysis APIs
  and the existing Jobsearch UI paths. CV contact labels and skill
  deduplication were hardened; the API parser confidence is now expressed as
  `confirmed|partial|uncertain` per section. Job parsing now exposes employer,
  location, work mode, responsibilities, required/preferred skill groups and a
  context-derived `priority` while preserving existing ATS requirement IDs and
  scoring fields. OpenAPI v1 documents the compatible additions. No RIS,
  deployment or production activation change.

Unreleased — 2026-11-06

- Fixed the Vercel production deployment failure
  `exceeded_serverless_functions_per_deployment` by removing the deprecated
  `GET /api/model` endpoint, keeping the project within the Hobby limit of 12
  serverless functions. The client now reads the resolved default from
  `GET /api/models` (`recommendedModel`/`defaultModel`). No other API or
  frontend behavior changed.

Unreleased — 2026-10-29

- Fixed CV anonymization so the selected anonymized text is always used for the
  `POST /api/profile` model call. Explicit multi-word roles such as `Machine
  Learning Engineer`, `Human Resources Specialist`, and `Customer Success
  Manager` are preserved, while ambiguous names such as `Data Müller` and
  `Cloud Schmidt` are anonymized. Added an upload/extraction/model-boundary
  regression test. (`/profil` remains the separate authenticated UI route.)

2.2.0 — 2026-10-29

- Aurora Dashboard V2 technical preview and shared CSS component basis.
- Authenticated DEV preview with existing AuthProvider and logout flow.
- Dashboard status, responsive sidebar, footer spacing and build identity
  refinements.

S5 planning — 2026-10-29

- Added contract-first Dashboard-V2 work packages for profile, CV, applications,
  job preferences and settings.
- Documented existing implementation evidence, data flows, storage boundaries,
  open decisions, acceptance criteria, tests, estimates and follow-up prompts.
- No feature logic, persistence, package, API, `/profil`, infrastructure or
  deployment changes.

S5.2-A — 2026-10-29

- Integrated existing CV documents, parser skills and hash-scoped search/ATS
  profile selectors into the DEV Dashboard-V2 previews.
- Reused existing upload, processing, consent, profile-list and removal flows;
  no new API or durable storage.
- Added DE/EN CV dashboard labels and two-CV isolation tests.

S5.2-A-R1 — 2026-10-29

- Fixed repeated “Weitere CVs hochladen” by keeping one stable file input
  mounted across empty and populated states.
- Removed invalid nested input/button markup; preserved append, validation,
  cancellation and input-reset behavior.
- Added regression coverage for first/second upload and same-input reuse.

S5.2-A-R2 — 2026-10-29

- Fixed Dashboard-V2 CV processing so the existing consent/workflow portal is
  rendered in the early dashboard routes.
- Preserved existing focus handling, consent gates, internal dialog scrolling
  and scroll-lock cleanup; added Dashboard workflow regression coverage.

Release 2.2.0 preparation — 2026-10-29

- Promoted the authenticated Dashboard-V2 view to `/profil`; demo routes remain
  DEV-only and no demo data is used on the profile route.
- Added a test-only contact fixture for reproducible clean-checkout tests.
- Classified local files; sensitive Cognito/AWS and personal-data files remain
  uncommitted and unpublished.

Release 2.2.0 — released 2026-10-29

- Fast-forward integrated to `main` and published through the existing Vercel
  Git deployment path.
- Production footer verified as `Version 2.2.0 · production · main · dc9fb6f`.
- `/dev/dashboard-v2` remains unavailable in production; real Cognito E2E is
  still explicitly not verified.

1.0

Initial Project — core job matching.

1.1

Model info display under the search button.

1.2

Multi-city search, AI cover-letter generator, daily email alerts.

1.3

Modal visibility fix (`[hidden]` display handling).

2.0

Frontend rebuilt: React + TypeScript + Vite (replaces vanilla HTML/CSS/JS).

## Unreleased — 2026-08-13

Frontend migrated to React + TypeScript + Vite.

- New `src/` structure: typed components, `api.ts` client, `types.ts`.
- `App.tsx` holds state (phase, status, matches, profile, modal).
- Components: `Hero`, `SearchForm`, `ModelInfo`, `AlertCard`, `Status`, `Results`, `MatchCard`, `ScoreBadge`, `LetterModal`.
- Serverless functions (`api/**`) unchanged and reused as-is.
- Build: `tsc -b && vite build` with strict TypeScript.
- Git branch `feature/react-rebuild` created from the vanilla baseline.

## Unreleased — 2026-08-13

Sprint 1.2 completed and verified.

- Multi-city search: comma-separated cities (e.g. `Berlin, München, Hamburg`) with remote jobs still included.
- AI cover-letter generator: `POST /api/cover-letter` writes a personalized German cover letter with a suggested answer to the interview question; modal UI with copy + download `.txt`.
- Daily job alerts: subscription form, `/api/alerts` with Upstash Redis storage, Vercel Cron `/api/cron/digest` sending via Resend.
- Shared OpenRouter client extracted to `api/_lib/ai.mjs` with consistent friendly errors (401/402/429/network/malformed).
- Model resolution centralized in `api/_lib/model.mjs`.
- Project documentation added under `docs/`.

## Unreleased — 2026-08-13

Sprint 1.3 completed.

- Fixed the cover-letter modal opening on page load: added `[hidden] { display: none !important }` so CSS `display` rules no longer override the `hidden` attribute.

## Release notes

- The application is deployed to production and all endpoints verified live.
- Remaining work: Upstash + Resend keys for real digest delivery, final accessibility audit, candidate profile persistence (roadmap).

## Unreleased — 2026-08-15

Modular Job Source Architecture + Apify Actor Registry

- New `api/_lib/sources/` layer: pluggable Job Source Registry (`index.mjs`) with Arbeitnow (`arbeitnow.mjs`) and Apify (`apify/`) sources.
- Apify Actor Registry (`apify/actors.mjs`) — add new job sources by adding a config object (actorId, normalize, buildInput). Currently: `arbeitsagentur` → `blackfalcondata~arbeitsagentur-jobs-feed`.
- Generic Apify infrastructure (`apify/index.mjs` + `apify/client.mjs`) preserves all existing behavior: L1/L2 cache, time-of-day refresh, 404/410-only policy, cost guard, async run + polling.
- Cache keys now collision-free across Actors: `job-source:<sourceId>:<query>|<location>` (L1) and `job-source:<sourceId>:dataset:<query>|<location>` (L2).
- Each source independently enableable/disableable via `JOB_SOURCE_ARBEITNOW_ENABLED` / `JOB_SOURCE_ARBEITSAGENTUR_ENABLED` (default `true`). Disabled = no request, no cost, no jobs; other sources unaffected.
- `/api/jobs` meta extended: `sourceCounts` (post-dedup), `disabledSources`, `sourceDetails` (id, displayName, provider, enabled, actorId?). Legacy `sources` (pre-dedup) and `apify` kept for backward compat.
- Per-source usage counters in `/api/usage` (`jobSources` object): `requests` for all sources; `runs`, `datasetReuses`, `cacheHits`, `cacheMisses` for Apify-based sources.
- Source ids canonicalized: `arbeitnow` (was `existing`), `arbeitsagentur` (was `apify-arbeitsagentur`). Frontend `JobSources` and `SourceBadge` data-driven with fallback to raw id for future sources.
- `api/_lib/filter.mjs` slimmed to generic utilities only (`tokenize`, `stripHtml`, `locationMatches`, `keywordHits`, `HttpError`). Arbeitnow logic moved to `sources/arbeitnow.mjs`. `api/_lib/apify.mjs` removed (logic moved to `sources/apify/`).
- `api/_lib/jobs.mjs` now a thin facade re-exporting `fetchAllJobs` from the registry.
- Tests: 12 new tests covering A–N (enable/disable, combined pool, dedup, cache keys, dataset reuse, refresh policy, cost guard, registrability).

---

Model selection, CV upload and second job source.

- Dynamic OpenRouter free-model selection: `/api/models` exposes the current free-model catalogue (determined from OpenRouter pricing/metadata, not hardcoded) plus `defaultModel`, `fallbackModel` and `recommendedModel`; `/api/model` returns the resolved default.
- Accessible model selector: custom listbox with ARIA semantics, keyboard navigation, recommended-model section, popover that flips upward when space is tight.
- CV upload + profile extraction: browser-side PDF.js text extraction, normalized text → SHA-256 hash → profile cache lookup → `/api/profile` (AI) on miss → editable structured profile → matching. The PDF file is never uploaded and raw CV text is never stored.
- CV profile caching: server-side Upstash Redis only, keyed by a server-derived CV-text hash, TTL 30 days; repeated identical CVs hit the cache instead of re-running the AI. This supersedes the earlier browser-localStorage layer.
- Apify Arbeitsagentur source: job pool now combines Arbeitnow and the Apify Actor `blackfalcondata~arbeitsagentur-jobs-feed`; source metadata is preserved per job and cross-source dedup is active.
- Redis Apify cache: L1 job-record cache (`apify-jobs:<query>|<location>`, 600 s) + L2 Apify dataset reuse (`apify-dataset:<query>|<location>`, 24 h freshness) to avoid unnecessary paid Actor runs.
- Apify async run/polling: the Actor's `run-sync` returned an empty body, so runs are started asynchronously and polled to completion before reading the dataset.
- Apify dataset reuse fix: dataset age was compared in seconds against a millisecond timestamp, shrinking the 24 h reuse window to ~86 s; introduced `APIFY_DATASET_MAX_AGE_MS` — 24 h reuse now works.
- Matching candidate preselection: the combined pool is narrowed to max 10 candidates via `keywordHits` before AI evaluation, keeping requests within the Vercel function timeout.
- Top-5 / Top-10 result presentation: the UI shows the top 5 initially and expands locally to all evaluated matches without a second request.
- Found/evaluated/displayed metadata: `/api/match` returns `totalFound`, `evaluated` and `displayedInitially`; the status line reports them honestly (e.g. "52 Jobs gefunden · 10 passende Kandidaten mit KI bewertet").
- CV matching loading state: the confirm button shows a loading state while the profile is being matched.
- Automatic model fallback: when the selected/recommended free model is temporarily unavailable (`model_unavailable`), the client retries the same operation with up to two other eligible free models from the `/api/models` catalogue (max 3 attempts), shows a subtle notice when a fallback was used, and never permanently changes the user's model selection. Applies to `/api/profile`, `/api/match` and `/api/cover-letter`.

## Unreleased — 2026-08-15

Cost control & usage guard.

- Central server-side configuration (`api/_lib/config.mjs`): env vars with safe defaults — `OPENROUTER_MONTHLY_SOFT_LIMIT_USD=0.80`, `APIFY_MONTHLY_SOFT_LIMIT_USD=4.00`, `MODEL_FALLBACK_MAX_ATTEMPTS=3`, `APIFY_DATASET_REFRESH_PEAK_HOURS=6`, `APIFY_DATASET_REFRESH_OFFPEAK_HOURS=12`, plus counter backstops `OPENROUTER_MONTHLY_MAX_REQUESTS=1000` and `APIFY_MONTHLY_MAX_RUNS=30`.
- Monthly usage counters in Upstash Redis (`api/_lib/usage.mjs`, month-scoped keys): OpenRouter requests/failures/fallback attempts/per-model and Apify Actor runs/dataset reuses/cache hits/misses.
- Read-only diagnostics endpoint `GET /api/usage` — counters + configured limits, no secrets.
- OpenRouter guard: at the monthly request backstop, AI endpoints fail fast with `503 limit_reached` (no provider call); fallback stays bounded by `MODEL_FALLBACK_MAX_ATTEMPTS`.
- Apify guard: at the monthly run backstop no new paid Actor runs are started (graceful empty result); cached and dataset-reused searches keep working.
- Time-of-day Apify dataset refresh: peak hours (08:00–18:00 server local time) reuse the dataset up to 6 h, off-peak up to 12 h (configurable) — fewer paid runs.
- The soft limits are explicitly NOT billing: the app cannot compute exact provider spend from its own counters, so the provider dashboards remain authoritative and the USD limits only surface in `/api/usage`.
- `MODEL_FALLBACK_MAX_ATTEMPTS` is exposed to the client via `/api/models` (`fallbackMaxAttempts`) so the attempt cap is configurable without editing source; the client forwards the fallback attempt index via the `x-mj-attempt` header for counting.

## Unreleased — 2026-08-15

UX / Datenquellen-Runde.

- **Jobquellen module:** new `JobSources` component directly below the search button shows real, dynamically computed per-source counts (Arbeitnow / Arbeitsagentur) from the delivered jobs; sources with zero jobs are omitted and a total line is shown. Clearly separated from the AI model selector. Pure frontend computation over `foundJobs` — no extra request.
- **Found jobs stay visible:** `Results` shows all delivered (found) jobs — evaluated matches as `MatchCard`s and the rest as `RemainingCard`s (`computeRemainingJobs`) — even when the AI evaluated only a subset (or none). Expanding the found list is local and never triggers a second `/api/jobs` or `/api/match` request.
- **Model selector lock:** `ModelSelector` accepts a `disabled` prop; the trigger is disabled (locked) while a search/scoring runs and re-enables after completion. UI-only — fallback logic unchanged.
- **OpenRouter 429 free-models-per-day UX:** `api/_lib/ai.mjs` detects the provider's daily free-quota message and returns a distinct `429 free_quota_exceeded` error. The client maps it to a specific friendly message ("Die kostenlosen KI-Anfragen für heute sind aufgebraucht…") and treats it as **not** `model_unavailable`, so the fallback stops immediately instead of futilely retrying other free models (account-wide daily limit). `isFreeQuotaExceeded` helper added to `src/api.ts`; handling in `App.tsx`, `CvUpload.tsx` and `LetterModal.tsx`.
- Tests: Results found/evaluated/displayed counts (A/B), JobSources counts + zero-source omission (C/D), selector lock during searching/scoring/after (E/F/G), quota message (K), existing `model_unavailable` fallback intact (L), no extra requests when expanding found jobs (M), plus `free_quota_exceeded` fallback-stop in `api.test.ts` and a server-side 429 detection test (`tests/api/quota-429.test.mjs`).

## Unreleased — 2026-08-15

Multi-Provider AI-Architektur + EdenAI-Integration.

- **Provider-Router:** neue `api/_lib/providers/`-Schicht — `index.mjs` (Router: `chat()`, Katalog-Aggregation, Provider-Fallback), `openrouter.mjs` (bestehende Logik aus `ai.mjs`/`models.mjs` extrahiert, Funktionsverhalten identisch), `edenai.mjs` (neuer Provider), `errors.mjs` (`AiError` mit `category` + normalisierte Codes).
- **Fassaden erhalten:** `api/_lib/ai.mjs` und `api/_lib/models.mjs` re-exportieren jetzt vom Router — Endpunkte und bestehende Test-Mocks (`{ chat: vi.fn() }`, `isFreeDailyQuotaError`) bleiben unverändert.
- **EdenAI-Provider:** OpenAI-kompatible V3-API (`/v3/chat/completions`, Katalog `/v3/models` öffentlich). Free-Eligibility über **0-Kosten-Pricing-Metadaten** (kein Namens-Heuristik), strukturierte Ausgabe über `capabilities.supports_response_schema`. Fehler-Mapping: 401/403 → `key_invalid`, 402 → `insufficient_credits`, 429 → `quota_exhausted`/`rate_limited`, 400/422 → `model_invalid`/`bad_request`, 5xx/Timeout/Netz → `model_unavailable`.
- **Dev/Prod-Key-Trennung:** `EDENAI_API_KEY` (Production) vs. `EDENAI_DEV_API_KEY` (Sandbox, simulierte Antworten, keine Kosten, gleicher Endpoint). Auswahl via `EDENAI_ENV`-Override oder `VERCEL_ENV=production`; fehlender Key deaktiviert nur diesen Provider.
- **Provider-Fallback (Server):** bei Provider-Exhaustion (`free_quota_exceeded`, `quota_exhausted`, `insufficient_credits`, `limit_reached`) versucht der Router sequenziell den nächsten enabled Provider mit dessen eigenem eligible Model — begrenzt durch Anzahl der Provider und `MODEL_FALLBACK_MAX_ATTEMPTS`, keine parallelen Requests, keine Endlosschleife. Model-Level-Fehler (z. B. `model_unavailable`) werden weiterhin an den Client-Fallback durchgereicht.
- **Katalog-Aggregation:** `/api/models` liefert jetzt `models[]` mit `provider: { id, name }` (dedupliziert nach Modell-ID, OpenRouter zuerst) plus `providers[]`; `/api/usage` enthält zusätzlich die EdenAI-Counter (`mj-usage:ai:edenai:*`) und Limits.
- **Usage-Counter generisch:** `countAiRequest/Failure/Attempt(provider)` und `aiLimitReached(provider)` in `usage.mjs`; OpenRouter mappt auf die bisherigen Keys (`mj-usage:openrouter:*`, Semantik unverändert).
- **Frontend:** `ModelOption.provider` + `providers[]` in `types.ts`, „Provider · Modellname“-Anzeige im `ModelSelector` (`modelDisplayName`), `quota_exhausted`/`authentication_failed` als NON_TRANSIENT, `isFreeQuotaExceeded` erkennt auch `quota_exhausted`.
- **Config:** `OPENROUTER_ENABLED`/`EDENAI_ENABLED`, `EDENAI_API_KEY`/`EDENAI_DEV_API_KEY`, `EDENAI_ENV`, `EDENAI_MODEL`, `EDENAI_MONTHLY_MAX_REQUESTS=200`, `EDENAI_MONTHLY_SOFT_LIMIT_USD=1.00` (Platzhalter in `.env.example`).
- **Tests:** `tests/api/providers.test.mjs` (Router: Katalog-Aggregation/Dedup, Provider-Zuordnung, Provider-Fallback bei Quota, Durchreichen von `model_unavailable`, `limit_reached`, `missing_key`) und `tests/api/edenai-provider.test.mjs` (Key-Auswahl, Pricing-basierte Free-Eligibility, Fallback-Präferenz, Chat-Request, `response_format` nur bei strukturierten Modellen, 401/402/429/5xx-Mapping, Regression: Erfolgs-Response-Body wird nur einmal gelesen). Alle bestehenden Tests bleiben grün (70 gesamt).
- **Fixes (Live-Verifikation):** Erfolgs-Response wurde doppelt gelesen (`response.json()` zuerst für die Fehlermeldung, dann für den Body) — jeder erfolgreiche EdenAI-Call wurde fälschlich als `model_unavailable` geparst; Fehler-Body wird jetzt nur in den Fehlerzweigen gelesen. EdenAI-Provider-Timeout von 40 s auf 55 s erhöht (langsame Reasoning-Modelle bei Cold Calls). Standard-Modell `cloudflare/@cf/google/gemma-7b-it-lora` statt des Reasoning-Modells `google/gemma-4-26b-a4b-it` (dessen `reasoning_content` schluckt das gesamte Token-Budget und liefert `content: null`); Fallback-Ranking bevorzugt Nicht-Reasoning-Modelle.
- **Docs:** neue `docs/AI_PROVIDERS.md`; ARCHITECTURE, COMPONENT_GUIDE, DEPLOYMENT, README und CHANGELOG aktualisiert.

## Unreleased — 2026-08-20

Precise Model Fallback Feedback + Suchparameter-Erweiterung.

- **Precise fallback feedback:** bei `model_unavailable` wird präzise gemeldet, welches Modell nicht verfügbar war und welches als nächstes versucht wird; die bereits gefundenen Jobs bleiben erhalten. Nach endgültigem Fehlschlag kann ein anderes Modell gewählt werden, ohne die Jobs erneut zu laden (kein `/api/jobs`, kein Apify).
- **Manueller Modell-Retry (UX-Korrektur):** eine Modellwahl startet kein Matching automatisch; die Suche/ das Matching wird über den kontextabhängigen Button („Mit diesem Modell erneut bewerten") manuell gestartet. Suchparameter-Änderung invalidiert das Dataset (keine automatische Suche), Modellwechsel nicht.
- **Suchparameter (neu, in Production):** `Umkreis` (10/25/50/100 km), `Arbeitsmodell` (Remote/Hybrid/Vor Ort, Mehrfachauswahl), `Arbeitszeit` (Vollzeit default, Teilzeit zusätzlich; mind. eine aktiv). Alle gehören zum Suchprofil und landen über `/api/jobs` beim Server. Dataset-Invalidierung je Parameter; neue Suche manuell; UI-Locking während Suche/Matching.
- **Server-Filter (best-effort):** `employmentType` (DE/EN-Aliases; Stellen ohne Beschäftigungs-Info werden nicht ausgeschlossen), `workMode` (nur bei ausschließlich „remote" filterbar via `job.remote`). Offene Punkte dokumentiert: `radiusKm` ohne Geocoding, `hybrid`/`onsite` nicht aus den Jobdaten ableitbar.
- **Merge:** Feature-Branch Fast-forward nach `main` (Commit `0305d52`), Production-Deployment `dpl_DJRUFY1BtYjnY7ZPr81hhwGsswL7`, Deployment-Identität verifiziert, Live-Tests (Suchfilter + `/api/match`).
- **Tests:** 159/159 grün (Stand damals, inkl. 15 neue Suchparameter-Tests; heute 657 passed / 5 skipped — siehe README). Env-Variablen-Matrix in `docs/reports/FEATURE_PRECISE_MODEL_FALLBACK_FEEDBACK.md`.

## Unreleased — 2026-09-29

Apify run backstop scale-up (cost estimate included).

- `APIFY_MONTHLY_MAX_RUNS` default raised 30 → 100: 30 runs (≈1/day) proved too tight in practice (`limit_reached` before month end); 100 (≈3/day) fits the $5.00 Apify budget (see estimate below). Override per env var unchanged; counter resets monthly automatically.
- Cost estimate (actor `blackfalcondata~arbeitsagentur-jobs-feed`, `maxResults: 40`): `$0.79 / 1,000 results` is the author's per-result unit price ("from", not an average) plus small compute per run (~10 s runs). Observed September: ~$0.26 at ≥30 runs (≈$0.01/run). Projected: ~$0.55 at 60 runs, ~$0.90 at 100 runs (typical partial results); worst case 100 × 40 results ≈ $3.30 — all within budget. Cache (10 min), dataset reuse (6 h peak / 12 h off-peak) and daily quotas further limit real runs. Apify console remains authoritative for billing.
