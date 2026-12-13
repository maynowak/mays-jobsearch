# JM-UX-JOB-DESCRIPTION-COMPLETENESS-01 — Vollständige Stellenbeschreibungen

**Status:** IMPLEMENTIERT — Tests grün, Abnahme belegt
**Projekt:** mays-jobsearch · **Branch:** `feature/jm-ux-job-description-01`
**Basis:** `86e91a04` (main, 2.12.4) · **Impact:** PATCH · **Version:** 2.12.4 unverändert
**Grenzen:** kein Main-Merge, kein Deployment, keine Versionsänderung.

## 1. Regression

| Datei | Befund |
|---|---|
| `src/components/RemainingCard.tsx` | `DESCRIPTION_PREVIEW_LENGTH = 260`, `expanded = useState(false)`, `slice(0, 260)` |
| `src/components/MatchCard.tsx` | Stellenbeschreibung wurde überhaupt nicht gerendert |
| beide | Tags auf `slice(0, 8)` begrenzt |

## 2. Änderung

- `RemainingCard`: Vorschau-Konstante, Kürzungslogik und Umschalter entfernt; die vollständige Beschreibung wird in einem `<details open>` gerendert, einklappbar über das Summary.
- `MatchCard`: vollständige Beschreibung (HTML, `description` vor `descriptionPlain`) in einem `<details open>` vor der Match-Begründung.
- Tags: Begrenzung `slice(0, 8)` in beiden Karten entfernt.
- `styles.css`: Regeln für `.match-description`, `.remaining-description-wrap` und die Body-Container — ohne `line-clamp`, ohne `max-height`, `white-space: normal`.
- Sichere Darstellung unverändert über das bestehende `renderHtmlContent`.

## 3. Abnahme (echte App, 10 169-Zeichen-Beschreibung)

| Ansicht | Breite | Karte | Text | Anfang/Mitte/Ende | Anforderungen | Arbeitgeber | clamp | Tags | Overflow |
|---|---:|---|---:|---|---|---|---|---|---:|
| Raster | 1440 | bewertet | 10 169 | ja/ja/ja | ja | ja | none | 12 | 0 |
| Raster | 1440 | unbewertet | 10 169 | ja/ja/ja | ja | ja | none | 12 | 0 |
| Raster | 768 | bewertet/unbewertet | 10 169 | ja/ja/ja | ja | ja | none | 12 | 0 |
| Raster | 390 | bewertet/unbewertet | 10 169 | ja/ja/ja | ja | ja | none | 12 | 0 |
| Liste | 1440/768/390 | bewertet/unbewertet | 10 169 | ja/ja/ja | ja | ja | none | 12 | 0 |

`details open = true` in allen zwölf Kombinationen.

**Vorher (Basis `86e91a04`):** bewertete Karten ohne Beschreibung, Tags bei 8 gekappt. Die Vorher-Messung nutzt die neuen Selektoren; die Textlänge vorher ist deshalb nicht vergleichbar, der Tag-Zähler (8 vs. 12) und die fehlende Beschreibung in `MatchCard` sind belastbar.

## 4. Tests

- `npx vitest run src/components/Results.test.tsx src/components/MatchCard.test.tsx` → **35/35**
- `npm run build` → OK
- `Results.test.tsx`: die Dialog-Zusicherung prüft jetzt innerhalb des Dialogs und zusätzlich, dass die Karte die Beschreibung zeigt.

## 5. Detaildialog

`.job-detail` begrenzt die Höhe (`max-height: min(90dvh, 940px)`), `.job-detail__body` hat `overflow-y: auto`, `flex: 1 1 auto`, `min-height: 0` — der Dialog bleibt vollständig und scrollbar. Keine Änderung nötig.

## 6. Nicht geändert

Toolbar-, Radar- und Pagination-Korrekturen unverändert; keine API-/KI-Aufrufe ergänzt; keine Versionsänderung.
