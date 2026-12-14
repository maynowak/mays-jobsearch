# REL-2026-12-14-2-14-3 — Release Candidate

| Feld | Wert |
|---|---|
| Version | **2.14.3** (PATCH) |
| Basis | 2.14.2 (`9dfdaca2`) |
| Branch | `feature/jm-ux-job-detail-polish-04` |
| Status | `RELEASED` (Tag `v2.14.3`, GitHub Release veröffentlicht) |

## Inhalt
Kompakte Qualitätsindikatoren, Klartext-basierter Beschreibungsvertrag, Unicode-sichere Vorschau, containerbasiertes mobiles Detail-Cockpit, konsistentes Urteil Karte/Dialog, gehärteter Browser-Harness.

## Evidenz
- Frontend **240/240** über 11 Dateien, Backend **52/52** (unverändert), `tsc` 0, `build` 0.
- Browser-Harness **exit 0**: D01–D10 PASS (Touch als Emulation gekennzeichnet), Responsive 320/390/430/768/1440 ohne Overflow, Panel 296/366/406/744/960 px.
- Coverage **37/7/1 von 45**; Review PASS-WITH-FINDINGS (2 MEDIUM vom Commander verifiziert, 3 LOW im Backlog).
- `release:verify` 6/6, `audit:check` PASS.

## Offene Randfälle (nicht blockierend)
Stale Pointer-State nach Touch (LOW), `pointerDownRef` nach abgebrochenem Klick (LOW), Tooltip-Klicks blubbern in die Summary (LOW), `100%` statt `dvh` auf mobilen Browsern mit Toolbar (LOW), physische Touch-Hardware nicht getestet.

## PR

Release-PR: #157 (Basis `main`).

## Release Closure

| Schritt | Ergebnis |
|---|---|
| PR #157 | gemergt, alle Required Checks grün (CodeQL nach Escaping-Fix) |
| Merge-Commit | signiert, Signatur gültig |
| Tag `v2.14.3` | signiert, verifiziert, zeigt auf den Release-Commit |
| GitHub Release | veröffentlicht (nicht Draft) |
| Ledger | `released`, Freigabe `approved` |
