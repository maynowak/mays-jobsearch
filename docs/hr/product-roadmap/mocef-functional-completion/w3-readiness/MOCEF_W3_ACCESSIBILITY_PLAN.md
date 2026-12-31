# MOCEF W3 Accessibility & Localization Plan

> **W3 Readiness Authorization (2026-12-31):** `M-HR-MOCEF-W3-READINESS-01` — `DOCS_ONLY_DISCOVERY_AND_PLANNING`; `W3_READINESS: AUTHORIZED`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; alle W3-A11Y-/W3-AC-Punkte `PROPOSED_NOT_EXECUTED`; keine Tests/Browser/Build.

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W3-READINESS-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `W3_IMPORT_READINESS` |
| Execution Mode | `DOCS_ONLY_DISCOVERY_AND_PLANNING` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `25e80cf6…` / Tree `709eb6c7…` |
| Read-only W2 Source | `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da…` / Tree `7bdb042d…` |
| W2 Accessibility Residual | `W2-AC-18: PARTIAL`; `W2-A11Y-10: NOT_RUN`; keine WCAG-Behauptung; wird durch W3 nicht geschlossen |

## 1. Matrix

- **Viewports:** 320, 390, 430, 768, 1024, 1440 px.
- **Sprachen:** Deutsch (`de`), Englisch (`en`), inklusive Dateimetadaten, Validierungsstatus, Fehlermeldungen, Warnungen, Ergebniszusammenfassung und aller neuen i18n-Keys.
- **Keine WCAG-Behauptung:** Alle W3-Punkte sind geplant/proposed; ein späterer automatischer Chromium-Lauf ersetzt keinen qualifizierten manuellen Screenreader-Test.

## 2. Geplante W3-Accessibility-Kriterien (alle `PROPOSED_NOT_EXECUTED`)

| ID | Bereich | Geplante Prüfung / Anforderung | Status |
| --- | --- | --- | --- |
| `W3-A11Y-01` | Dateiauswahl | Native Dateiauswahl mit sichtbarem Label/Button; Tastaturbedienung (Tab/Shift+Tab, Enter/Space), sichtbarer Fokus; kein reiner Klick-Zwang; Dateiname/Format/Größenlimit als zugänglicher Kontext | `PROPOSED_NOT_EXECUTED` |
| `W3-A11Y-02` | Dateiinformationen | Format, Vertragskennung/-version, Kategorien-/Dataset-/Feldanzahl semantisch als Überschriften/DL/Liste; keine nur farbliche Unterscheidung | `PROPOSED_NOT_EXECUTED` |
| `W3-A11Y-03` | Validierungsstatus | Drei getrennte Statusachsen (Dateiformat/Vertragsvalidierung/Semantische Referenzen) mit sichtbarem Text und `role=status`/`aria-live`-geeigneter Ansage; `INVALID`/`WARNING`/`NOT_FULLY_VERIFIED` nicht nur über Farbe | `PROPOSED_NOT_EXECUTED` |
| `W3-A11Y-04` | Fehler-/Warnmeldungen | `role="alert"` für blockierende Fehler, verständliche DE/EN-Texte, keine rohen Content-Werte/Stacktraces; Fokus bleibt auf sichtbarem Control | `PROPOSED_NOT_EXECUTED` |
| `W3-A11Y-05` | Inhaltliche Vorschau | Semantische Kategorien-/Dataset-/Feldstruktur; sichere Klartext-/`pre`-Darstellung ohne HTML-Ausführung; lange Werte/IDs umbrechen, keine horizontale Überlaufbreite; aufklappbare Details zugänglich | `PROPOSED_NOT_EXECUTED` |
| `W3-A11Y-06` | Ergebniszusammenfassung | Zusammenfassung als Status/Überschrift; klare Aussage „nur lokale Vorschau, keine Übernahme“; keine irreführende Erfolgsansage bei `INVALID` | `PROPOSED_NOT_EXECUTED` |
| `W3-A11Y-07` | Tastaturbedienung | Kompletter Ablauf Datei wählen → Analyse → Status → Inhalt lesen → schließen/neue Datei ohne Maus; keine Fokusfalle; Escape/Close sinnvoll; Fokusführung bei neuem Inhalt stabil | `PROPOSED_NOT_EXECUTED` |
| `W3-A11Y-08` | Responsive/Touch | 320–1440 px: keine horizontalen Überläufe, keine abgeschnittenen Labels/Buttons; Datei-Input/Status/Inhalte/Vorschau erreichbar; Touch-Ziele gemäß Design-System | `PROPOSED_NOT_EXECUTED` |
| `W3-A11Y-09` | DE/EN | Alle neuen Labels/Fehler/Warnungen/Status/Ergebnisse in beiden Sprachen vollständig; keine hartcodierten deutschen Texte in EN; Zahlen-/Größenformatierung via `fileSizeLocale`/`formatFileSize` | `PROPOSED_NOT_EXECUTED` |
| `W3-A11Y-10` | Screenreader-Kontext | Geplanter Smoke (z. B. Orca/Firefox) für Dateiauswahl, Format-/Vertragsstatus, semantische Warnung, sichere Inhaltsvorschau; **kein Ersatz für vollständige manuelle Matrix**; kein simuliertes Ergebnis | `PROPOSED_NOT_EXECUTED` / `NOT_RUN` |
| `W3-A11Y-11` | State-/Fehlerfokus | Nach ungültiger Datei/Reset/Modulwechsel bleibt Fokus in sichtbarem Bereich; keine Fokusfalle in versteckten/`inert` Bereichen; Status wird angekündigt | `PROPOSED_NOT_EXECUTED` |
| `W3-A11Y-12` | Keine unsicheren Inhalte im Accessibility-Baum | Keine HTML-/Markdown-Ausführung, keine externen Links/Bilder aus Importinhalt; `aria-label`/Status ohne eingebettete untrusted HTML-/Skriptausführung | `PROPOSED_NOT_EXECUTED` |

## 3. Wiederverwendung / Umsetzungsvorgaben (Planung)

- Bestehende `HrDataWorkspace`-Struktur und CSS-Focus-Stile, `useAccessibleDialog`-Muster nur bei Bedarf (kein neuer unnötiger Dialog), native Controls/Fieldsets/Labels.
- Statusmeldungen: bestehende `role="status"`-/`role="alert"`-Konventionen; `NOT_FULLY_VERIFIED` erhält eine eigene sichtbare/textliche Kennzeichnung.
- Dateiname/Dateiinhalt werden ausschließlich als Textknoten gerendert; keine HTML-Strings via `dangerouslySetInnerHTML`.
- Fokus nach Dateiauswahl/Fehler: sichtbarer Status oder Dateiauswahl-Control; Schließen/Neue Datei setzt Fokus kontrolliert zurück.
- W2-Screenreader-Lücke (`W2-A11Y-10 NOT_RUN`) und `W2-AC-18 PARTIAL` bleiben offen und werden nicht durch W3-Planung geschlossen.

## 4. Geplante Browser-/Testabdeckung (nur nach separater W3-Freigabe)

- Chromium/Playwright: 6 Viewports × DE/EN; Datei-Input mit synthetischen Dateien; Tastaturfokus; Status-/Fehlertexte; `role`-Attribute; Overflow-Messung; alle Zustände (leer, gelesen, ungültig, gültig, Warnung, `NOT_FULLY_VERIFIED`, Reset).
- Keine Production-/Vercel-/Build-Ausführung in dieser Readiness.
- Alle Nachweise bleiben `PROPOSED_NOT_EXECUTED`; `W3-AC-21` und verwandte Kriterien werden erst nach tatsächlicher Durchführung bewertet.

**Status:** `W3_ACCESSIBILITY_PLAN_PROPOSED` (Dokumentation); `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `W2_A11Y_10: NOT_RUN`; `W2_AC_18: PARTIAL`.
