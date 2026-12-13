# JM-MOCEF-FA03 — Career Dashboard

**Status:** IMPLEMENTIERT — eingebunden, 180 Tests, visuelle Abnahme belegt
**Basis:** `4ed089a8` (Integrationsbranch nach 2.13.0-Sync) · **Version:** 2.13.0 unverändert

## Integration
- `CareerDashboard` und `computeCareerDashboard` in `ApplicationsSection` eingebunden (Cockpit, oberhalb der Metriken).
- Zeitstempel pro Mount fixiert, Zeitzone aus dem Browser, `population: "authorized-snapshot"`.
- Kennzahlen ausschließlich aus den geladenen Anwendungen — keine erfundenen Werte.

## Verifikation
| Prüfung | Ergebnis |
|---|---|
| Build | OK |
| Tests (Career + Dashboard + ApplicationsSection) | **180/180** |
| Visuelle Abnahme DE/EN × 1440/768/390 | **10 Kacheln**, Overflow 0, 6 Screenshots |

Evidenz: `docs/evidence/JM-MOCEF-FA03/`

## Offen
Independent Review steht aus; FA02-Abnahme bleibt unberührt.
