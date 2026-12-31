# HR Wave B — Findings Register (Test Execution)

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

## 1. Bestehende Befunde und neuer Fokus-Kandidat

| Finding | Typ / Status | Beobachtung in dieser Testausführung | Auswirkung / Owner-Bezug | Automatische Schließung? |
| --- | --- | --- | --- | --- |
| `F05` (WAF-02) | `LOW / OPEN` unverändert | In allen 12 TB-Zellen reproduziert: Vorschau-Toggle „Schreibgeschützte …“/„Read-only …“, Vorschau-`h3` „Bearbeitbare Vorschau“/„Editable preview“; Vorschau 0 Eingabefelder; Quellfelder editierbar; Bestätigungsdialog öffnet/schließt per Escape. | Kleinste Option: Terminologie-/Erklärungsklärung (Label/Erklärung) ohne Editierfunktion; `OD-HR-06` PENDING_OWNER; `WB-OD-03` Planung APPROVED, `implementationAuthorized: false`. | **Nein** — F05 bleibt offen |
| `WB-EV-FOCUS-01` / B2 | Accessibility Observation; reproduziert; `PROPOSED_PENDING_REVIEW`; `accessibilityConformance.verified: false` | `interview:objective` geöffnet und temporär markiert; Tastaturfokus bleibt auf dem Suchtreffer-Button. Interviewfragen-Summary (`hr-search-interview-summary-…`) erhält dagegen Fokus; editierbares Zielfeld erhält Fokus/Selektion; Escape im Dialog kehrt zum Auslöser zurück. | Kein bestätigter WCAG-Verstoß/Defekt ohne vollständige manuelle Prüfung; als `USABILITY_IMPROVEMENT_CANDIDATE / OBSERVED_BEHAVIOR_WITHOUT_CONFIRMED_FAILURE` dokumentiert; `WB-OD-05` unverändert, `implementationAuthorized: false`; Owner Review empfohlen. | **Nein** — Kandidat bleibt offen |
| `WAF-03` / `WB-02` Back-to-Top/Demo-Reset | `OBSERVED_NOT_REPRODUCED` unverändert | Back-to-Top in 320–1440 px × 500/900 px, Übersicht/Recruiting, oben/Mitte/unten funktional; keine Überdeckung/Demo-Reset-Blockade reproduziert; Demo-Reset in allen 12 Zellen funktional. Bei 360 px/500 px (400%-Proxy) am absoluten Seitenende lag der sticky Anchor oberhalb des Viewports (keine Blockade); Beobachtung dokumentiert. | `OD-HR-07` PENDING_OWNER; `WB-OD-04` `APPROVED / REQUEST_MORE_EVIDENCE`; keine Layoutänderung/kein Defekt deklariert. | **Nein** — Status bleibt beobachtet/nicht reproduziert |
| `WB-EV-CONSOLE-01` / B4 | Unattributierte Browser-Konsolenbeobachtung; in sauberem Profil `NOT_REPRODUCED`; Original weiter `UNATTRIBUTED` | Exakter Text `Error sending browser metadata to extension: [object Object]`; in sauberem Chromium 153/Playwright 1.63 (0 Erweiterungen) 0 Vorkommen; in Firefox 155/Playwright 0 Vorkommen; 0 Console-/Page-Errors. | Keine Anwendungsdefekt-/Ursachenbestätigung; `applicationDefectConfirmed: false`; `rootCauseVerified: false`; weitere Abklärung nur mit sauberem/Erweiterungs-Vergleichsprofil; `implementationAuthorized: false`. | **Nein** — Originalbeobachtung bleibt unattributiert |

## 2. Weitere Beobachtungen ohne Produktdefekt-Bestätigung

- **Firefox-Preview-Toolbar:** 3 Foreign-Request-Events an `vercel.live` (`/_next-live/feedback/...`, `/.well-known/vercel/jwe`, `/login/validate`) im Firefox-Supplement; keine HR-Daten/externe AI; Chromium-Kampagne 0 Foreign Requests. Umgebungsbeobachtung, kein Produktfinding.
- **Zoom-Proxy 400 % (360 px, 500 px hoch):** Back-to-Top am absoluten Seitenende oberhalb des Viewports; kein Overlap/keine blockierte Aktion; als Beobachtung dokumentiert, nicht als Defekt klassifiziert.

## 3. Neue Findings

- **Keine neuen bestätigten Produktdefekte** über die genannten bestehenden/Kandidaten-Findings hinaus.
- Bestehende Findings wurden nicht überschrieben, nicht automatisch geschlossen und keine Severity wurde formal geändert (`severityApproved: false`).
