# JM-UX-JOB-DETAIL-RECOVERY-03 — Execution Log

Basis `0ba4abf9` · Branch `feature/jm-ux-job-detail-recovery-03` · Impact PATCH · Version **nicht gesetzt** (2.14.2 nur vorgeschlagen).

## 1. Kontext
Die Übersicht zeigte vollständige Beschreibungen aufgeklappt; leere Arbeitsagentur-Beschreibungen wurden vom Nachladepfad ausgeschlossen (`originalDescription.trim().length > 0`).

## 2. Auftrag
Kompakte Übersicht + automatisches Nachladen vollständiger Details, ohne zweite Fetch-Architektur, ohne Kostenausweitung.

## 3. Scope
`MatchCard`, `RemainingCard`, `styles.css`, `JobDetailDialog`, `atsJobHandoff`, `i18n`, Acceptance-Harness. Kein API-Umbau.

## 4. Nicht-Ziele
Keine MOCEF-/SEO-Änderung, keine neuen Provider, kein Deployment, kein Merge, keine Versionsänderung.

## 5. Ausgangslage
Recon (zwei read-only Pipelines) belegte: Übersicht voll-offen ohne Clamp; Dialog ohne Auto-Load; `detailState` ohne Fehler-/Quotenvariante; doppelte Warnhinweise möglich; Zustandserhalt und Klick-Öffnung bereits korrekt.

## 6. Umsetzung
P01: Karten standardmäßig zu, Klartext-Vorschau (~187 Zeichen, Wortgrenze, Ellipse), genau ein Hinweis, Button-Hierarchie. P02: Gate korrigiert, Auto-Load einmalig pro Öffnen mit Ladezustand, Fehler-/Quoten-/Nicht-verfügbar-Taxonomie, ein Status je Zustand, DE/EN-Keys.

## 7. Dateien
`src/components/MatchCard.tsx`, `RemainingCard.tsx`, `JobDetailDialog.tsx`, `src/lib/atsJobHandoff.ts`, `src/i18n.tsx`, `src/styles.css`, `src/components/MatchCard.test.tsx`, `RemainingCard.test.tsx`, `Results.test.tsx`, neu `JobDetailDialog.recovery.test.tsx`, `tests/e2e/jm-ux-job-description-01-acceptance.mjs`.

## 8. Tests
`npx vitest run` über 7 Dateien: **111/111 grün** (Commander-Verifikation). `tsc -b`: **exit 0**. Neue Recovery-Datei: 10 Fälle.

## 9. QA
Acceptance-Harness auf den neuen Vertrag gehoben und gefahren: **exit 0, 0 Befunde**, DE und EN, Grid und Liste, 1440/768/390 px, Overflow **0 px** in allen 12 Kombinationen. Adzuna: 0 Requests, genau ein Hinweis, Original-Link. Arbeitsagentur leer: genau 1 Request.

## 10. Kosten
Keine Live-Provider-Aufrufe. Nachladen ausschließlich bedarfsgesteuert; Cache, Single-Flight und Tagesquota unverändert. `api/_lib/detailEnrich.mjs` **unverändert**.

## 11. Sicherheit
Keine neue Datenquelle, kein neuer Endpoint, keine Secrets. Vorschau ist Klartext; HTML wird erst nach explizitem Aufklappen gerendert (Sanitisierungspfad unverändert).

## 12. Review
Unabhängige Review (Modell `opencode-go/claude-haiku-5-5`): **PASS-WITH-FINDINGS**. Zwei MEDIUM-Befunde per Diff als **vorbestehend** nachgewiesen (Karten-ATS-Origin, eigener Loader in `RemainingCard`).

## 13. Befunde
- Vorbestehend (MEDIUM): Karten-ATS meldet die Herkunft nicht; `RemainingCard` nutzt einen eigenen Loader.
- Neu (LOW): Vorschau schneidet an UTF-16-Grenzen (Emoji-Risiko); verwaister Docblock; fehlende Tests für StrictMode/Manuell-Load/Emoji; manueller Load ohne Ref-Guard.

## 14. Offene Punkte
Version 2.14.2 nicht gesetzt (Freigabe fehlt). LOW-Befunde und die vorbestehenden MEDIUMs als Werkstatt-Tickets. Automatische Guard-Slot-Bereinigung als separates Ticket.

## 15. Reporting
Dieser Log, `docs/reports/JM-UX-JOB-DETAIL-RECOVERY-03-QA-PLAN.md`, `docs/reports/assets/JM-UX-JOB-DETAIL-RECOVERY-03/` (17 Dateien inkl. SUMMARY.md), `docs/AI_AUDITLOG.md`.

## 16. Ergebnis
**COMPACT JOB OVERVIEW — AUTOMATIC DETAIL ENRICHMENT RESTORED — READY FOR PATCH RELEASE.**

## Anhänge

Prüfthemen vor der Umsetzung: [QA-Plan](JM-UX-JOB-DETAIL-RECOVERY-03-QA-PLAN.md).

Messwerte und Zusammenfassung: [SUMMARY.md](assets/JM-UX-JOB-DETAIL-RECOVERY-03/SUMMARY.md).

| Ansicht | 1440 | 768 | 390 |
|---|---|---|---|
| Grid DE (geschlossen) | ![grid 1440](assets/JM-UX-JOB-DETAIL-RECOVERY-03/grid-1440.png) | ![grid 768](assets/JM-UX-JOB-DETAIL-RECOVERY-03/grid-768.png) | ![grid 390](assets/JM-UX-JOB-DETAIL-RECOVERY-03/grid-390.png) |
| Grid DE (aufgeklappt) | — | — | ![grid 390 expanded](assets/JM-UX-JOB-DETAIL-RECOVERY-03/grid-390-expanded.png) |
| Liste EN | ![list 1440](assets/JM-UX-JOB-DETAIL-RECOVERY-03/list-1440.png) | ![list 768](assets/JM-UX-JOB-DETAIL-RECOVERY-03/list-768.png) | ![list 390](assets/JM-UX-JOB-DETAIL-RECOVERY-03/list-390.png) |
| Grid EN (geschlossen) | ![en grid 1440](assets/JM-UX-JOB-DETAIL-RECOVERY-03/en-grid-1440.png) | ![en grid 768](assets/JM-UX-JOB-DETAIL-RECOVERY-03/en-grid-768.png) | ![en grid 390](assets/JM-UX-JOB-DETAIL-RECOVERY-03/en-grid-390.png) |
| Liste EN (geschlossen) | ![en list 1440](assets/JM-UX-JOB-DETAIL-RECOVERY-03/en-list-1440.png) | ![en list 768](assets/JM-UX-JOB-DETAIL-RECOVERY-03/en-list-768.png) | ![en list 390](assets/JM-UX-JOB-DETAIL-RECOVERY-03/en-list-390.png) |
| Grid DE 1440 (aufgeklappt) | ![grid 1440 expanded](assets/JM-UX-JOB-DETAIL-RECOVERY-03/grid-1440-expanded.png) | — | — |

Rohmessungen des Harness: [checks.txt](assets/JM-UX-JOB-DETAIL-RECOVERY-03/checks.txt) · [description.txt](assets/JM-UX-JOB-DETAIL-RECOVERY-03/description.txt) · [description.json](assets/JM-UX-JOB-DETAIL-RECOVERY-03/description.json).

## Release-Vorbereitung 2.14.2

| Schritt | Ergebnis |
|---|---|
| Version | 2.14.2 in `package.json` und Lockfile, `release:check` PASS |
| Changelog | Abschnitt 2.14.2 (PATCH), Missionsbezug |
| Ledger | `rel-2026-12-14-2-14-2` = `prepared`, Freigabe `pending`, `prs: []` |
| Release-Report | `REL-2026-12-14-2-14-2-RELEASE-CANDIDATE.md` |
| Dialog-Completeness-Tests | auf den automatischen Ladevertrag umgestellt: **7 Fälle**, 22/22 gesamt grün, `tsc` exit 0 |
| Gates | `release:verify` **6/6**, `audit:check` PASS |
| Backlog | `BACKLOG-JM-UX-JOB-DETAIL-RECOVERY-03.md` (6 Produkt-, 2 Werkstattpositionen) |

Kein Merge, kein Deployment, keine Tag-Erstellung.
