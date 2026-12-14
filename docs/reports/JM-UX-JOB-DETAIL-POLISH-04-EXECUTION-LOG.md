# JM-UX-JOB-DETAIL-POLISH-04 — Execution Log

Basis `9dfdaca2` (2.14.2) · Branch `feature/jm-ux-job-detail-polish-04` · Impact PATCH · Zielversion 2.14.3 **nicht gesetzt**.

## 1. Kontext
Release 2.14.2 ist produktiv. Die Ownerin hat im Production-Test gezielte UX-Wünsche festgehalten: große Kürzungswarnungen stören, einzelne Warnungen sind falsch-positiv, der Detaildialog soll moderner werden.

## 2. Auftrag
Kompakte Qualitätsindikatoren, belastbarerer Beschreibungsvertrag, Detail-Cockpit, Metadaten-Konsistenz — ohne neue Provider, ohne KI-Textanalyse, ohne API-Umbau.

## 3. Scope
`jobDescriptionReview`, `DescriptionQualityIndicator` (neu), `MatchCard`, `RemainingCard`, `JobDetailDialog`, `styles.css`, `i18n`.

## 4. Nicht-Ziele
Keine neue Apify-/Provider-Integration, keine MOCEF-, SEO-, RIS- oder Werkstattarbeit, kein Merge, kein Tag, kein Deployment, keine Kosten.

## 5. Ausgangslage
Heuristik kannte nur `sufficient/limited/missing`; Karten zeigten einen großen Warntext; der Dialog hatte einen schlichten Aufbau ohne Qualitätsstufe und ohne Metadatengruppen.

## 6. Umsetzung
Vierstufiger Vertrag (`complete/truncated/suspected/unknown`) mit Provider-Vorrang; kompakter Indikator statt Warnblock; Dialog als Cockpit mit Kopfzeile, Qualitäts-Badge, Metadatengruppen und einheitlicher Aktionsleiste; Standort-Deduplizierung.

## 7. Dateien
`src/lib/jobDescriptionReview.ts`, `src/components/DescriptionQualityIndicator.tsx` (neu), `MatchCard.tsx`, `RemainingCard.tsx`, `JobDetailDialog.tsx`, `src/styles.css`, `src/i18n.tsx` + zugehörige Tests.

## 8. Tests
183/183 über acht Dateien (Commander-Verifikation), `tsc -b` exit 0, `npm run build` exit 0. Neue Quality-Regressionen B01–B12 plus Korrekturfälle.

## 9. QA
Bestehender Browser-Harness: **exit 0, 0 Befunde**, 12 Kombinationen (DE/EN × Grid/Liste × 1440/768/390), Overflow 0 px, Karten standardmäßig geschlossen, Vorschau 208/162 Zeichen.

## 10. Kosten
Keine Live-Provider-Aufrufe, keine KI-Textanalyse. Alle Provider-Fälle gemockt.

## 11. Sicherheit
Keine neuen Endpoints, keine Secrets, kein API-Vertragswechsel; Adzuna löst weiterhin keinen Detail-Request aus.

## 12. Review
Unabhängige Review (Modell `opencode-go/claude-haiku-5-5`) ergab **FAIL** mit zwei HIGH-Befunden. Beide wurden vom Commander am Code bestätigt und in **einer** Korrekturrunde behoben; danach 183/183 grün.

## 13. Befunde
- HIGH-1 behoben: Kontaktblock war unanchored → abgeschnittener Text galt als vollständig.
- HIGH-2 behoben: Tooltip schloss sich beim Tap sofort.
- MEDIUM-1 behoben: einzelnes Signal konnte `truncated` auslösen; `open_grouping` nur noch im Textende.
- MEDIUM-2 behoben: Karte und Dialog bewerten nun denselben Text.
- Offen: LOW-1 teilweise (Tooltip liegt weiter im `<summary>`, per `aria-hidden` neutralisiert), LOW-2/LOW-3 als Backlog.

## 14. Offene Punkte
Live-UI-Abnahme mit echter Suchaktion, Screenreader-Durchlauf, Touch-Hardware-Test, Zielversion 2.14.3 (Freigabe fehlt).

## 15. Reporting
Dieser Log, QA-Plan, Review-Report, Backlog, Auditlog, Indizes — Produkt und Werkstatt.

## 16. Ergebnis
**JOB DETAIL POLISH — IMPLEMENTED — QA VERIFIED (Unit/Browser-Harness) — READY FOR RELEASE PREPARATION.**

## Nachtrag — Contract Verification & Regression Consolidation

| Punkt | Ergebnis |
|---|---|
| Short/Long-Vertrag | verifiziert: Preview ist Anzeigeableitung, Bewertung auf Originaltext, Dialog nutzt beste verfügbare Langbeschreibung |
| BA-Nachladevertrag | verifiziert auf Client-Ebene; `api/**`-Pfad **nicht ausgeführt** |
| Neue Tests | 17 (12 Preview-/JDC-Vertrag, 5 BA-Vertrag) → **200/200** über 10 Dateien |
| `tsc` | exit 0 |
| Coverage | 31 COVERED / 12 PARTIALLY / 2 MISSING von 45 |
| Browser-Interaktion D01–D10 | **NICHT verifiziert** — Harness rot (Selektor auf Karte ohne Indikator), Korrektur durch Guard blockiert |
| Produktänderungen | **keine** in dieser Runde |
| Version | unverändert 2.14.2 |

### Anhänge dieses Nachtrags

- [Contract Verification](JM-UX-JOB-DETAIL-POLISH-04-CONTRACT-VERIFICATION.md)
- [Regression Coverage Matrix](JM-UX-JOB-DETAIL-POLISH-04-COVERAGE-MATRIX.md)
- [Mobile Session Continuity — Backlog](JM-MOBILE-SESSION-CONTINUITY-01-BACKLOG.md)

### Fehlgeschlagener Interaktionslauf (Beweis)

Der neue D01–D10-Block wurde einmal ausgeführt und **scheiterte** an einem Selektor (Karte ohne Indikator).
Rohdaten: [interactions.txt](assets/JM-UX-JOB-DETAIL-RECOVERY-03/interactions.txt) · [interactions.json](assets/JM-UX-JOB-DETAIL-RECOVERY-03/interactions.json).

Diese Dateien dokumentieren einen **roten** Lauf; sie sind kein Beleg für bestandene Interaktionstests.

## Nachtrag 2 — Abschlussrunde (Final Regression Closure)

| Punkt | Ergebnis |
|---|---|
| BA-10 StrictMode | **neuer Test** (`JobDetailDialog.strictmode.test.tsx`, 2 Fälle) — genau ein Detailabruf, auch im Doppelmount |
| Backend-Vertrag | `job-details`, `detail-enrich`, `apify-actor`, `apify-client`, `ip-quota` **ausgeführt**: 52/52 |
| Hauptsuite | **202/202** über 11 Dateien, `tsc` exit 0 |
| Coverage | **36 COVERED / 8 PARTIAL / 1 MISSING** von 45 |
| Browser D01–D10 | **nicht grün** — Ursache ist ein echter Produktbefund (**F-02**), nicht der Selektor |
| F-02 | Karten bewerten HTML statt Klartext → Indikator erscheint bei HTML-Beschreibungen nicht |
| Korrekturrunden | 1 von 2 verbraucht; Runde 2 durch Guard blockiert (keine Slot-Freigabe) |

## Nachtrag 3 — Korrekturrunde 2 (F-01/F-02)

| Punkt | Ergebnis |
|---|---|
| F-02 Neurologie | **nicht reproduzierbar**: die Messung lief gegen einen veralteten Vite-Server (Port 5189, fremder Worktree). `analyzeDescriptionEnding` normalisierte bereits. |
| F-02 dennoch umgesetzt | explizite Klartext-Normalisierung (`descriptionTextForEndingReview`, `<li>`→Bullet) + 10 Regressionen; Karten und Dialog nutzen denselben Pfad |
| F-01 | behoben: codepoint-sicherer Schnitt; Boundary-Test `'a'.repeat(199)+'🚀 …'` ohne Lone-Surrogat/U+FFFD |
| Suite | **233/233** über elf Dateien, `tsc` 0, `build` 0 |
| Browser | D01,D02,D04,D05,D06,D07,D08,D10 **PASS**; **D03 FAIL** (Touch-Tap hält Tooltip nicht), **D09 FAIL** (Panel 388/394 px > 390) |
| Harness-Altlast | 108 Assertions des Beschreibungsblocks erwarten den alten Vertrag (Plaintext-Summary, sichtbarer Hinweis) |
| Korrekturrunden | **2 von 2 verbraucht** |

### Ergebnis Nachtrag 3

| Ziel | Status |
|---|---|
| Description Quality Contract | verifiziert (F-02 geklärt, Normalisierung explizit) |
| BA Detail Enrichment Contract | unverändert, Backend-Evidenz 52/52 gültig |
| Browser-Interaktion D01–D10 | **8/10 PASS**, **D03/D09 offen** |
| Release-Vorbereitung 2.14.3 | **nicht freigegeben** — zwei releasekritische Restbefunde |

## Nachtrag 4 — Owner-autorisierte Zusatzrunde + Release 2.14.3 (lokal)

| Punkt | Ergebnis |
|---|---|
| Testserver-Isolation | Harness bricht bei belegtem Port ab (`TEST_SERVER_PORT_IN_USE`), tötet nur den eigenen Kindprozess; fail-closed verifiziert |
| D03 Root Cause | Chromium sendet nach Touch ein Kompatibilitäts-`mouseleave`; `onMouseLeave` schloss bedingungslos. Behoben; Ereignisreihenfolge protokolliert |
| D09 | Containerbasierte Breite (`minmax(0,1fr)` + `width:min(960px,100%)`); 320/390/430/768/1440 ohne Overflow |
| Quality-Konsistenz | gemeinsamer Resolver für Karte und Dialog; leerer Text + Provider-Urteil identisch |
| Legacy-Assertions | 108 migriert, 0 gelöscht (`git diff` geprüft) |
| Harness | **exit 0**, D01–D10 PASS |
| Suite | **240/240**, `tsc` 0, `build` 0 |
| Review | PASS-WITH-FINDINGS; 3 LOW im Backlog |
| Version | **2.14.3** lokal vorbereitet, Ledger `prepared`, kein Push |

### Korrektur zur Legacy-Assertion-Bilanz

`git diff` zeigt 3 entfernte `fail`-Zeilen — sie sind **ersetzt**, nicht gestrichen:
`summaryText.startsWith` → `summaryPreviewText.startsWith`;
`summaryChildElements !== 0` → `unexpectedSummaryChildren !== 0` **plus** Indikator-Anzahl, -Integrität und -Label.
Die Abdeckung ist dadurch strenger, nicht schwächer.

### Gates nach Versionssprung

Erst nach erneutem `npm run build` war das SEO-Artefakt-Gate grün (19 Routen, Version 2.14.3); `release:verify` danach **6/6**.
