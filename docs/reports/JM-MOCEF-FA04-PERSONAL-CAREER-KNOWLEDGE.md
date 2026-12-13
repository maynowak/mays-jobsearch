# JM-MOCEF-FA04 — Personal Career Knowledge

**Status:** IMPLEMENTED — REVIEW PENDING
**Basis:** `2e736073` (Integrationsbranch nach FA03) · **Version:** 2.13.0 unverändert

## Integration
- `CareerPlanningPanel` mit `buildCareerPlanning(applications, [], …)` in der Cockpit-Sektion.
- `CareerContextExchange` mit einem leeren `createCareerContext`-Basiskontext; Änderungen nur über ausdrückliche Bestätigung im Exchange (`onApply`).
- Keine neuen APIs, keine externe Recherche, keine erfundenen Fakten.

## Verifikation
| Prüfung | Ergebnis |
|---|---|
| Build | OK |
| Tests (Career-Module + ApplicationsSection) | **179/179** |
| Visuelle Abnahme DE/EN × 1440/768/390 | 6 Kombinationen, **Overflow 0**, Planning + Exchange gerendert |

Evidenz: `docs/evidence/JM-MOCEF-FA04/` (6 Screenshots)

## Befund (offen)
`CareerContextExchange.tsx` verwendet **kein `useLang`**; rund acht deutsche Literale (u. a. „Vorschau erstellen", „Import konnte nicht gelesen werden.") erscheinen auch in der englischen Oberfläche. Die Anforderung „DE/EN vollständig" ist damit **nicht erfüllt** — Lokalisierung steht aus.

## Offen
1. Lokalisierung des Exchange (DE/EN).
2. Import-/Export-Roundtrip im Browser (bisher nur über die Modultests abgedeckt).
3. Independent Review.
