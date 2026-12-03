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