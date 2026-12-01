# JM-MAINTENANCE-01 — Gruppe G05-B (Wartungsincrement)

- **Task-ID:** JM-MAINTENANCE-01 · Gruppe **G05-B**
- **Branch:** `feature/jm-maintenance-01` · **Basis:** `origin/main` `9c5b3b8`
- **Umfang:** JM-31, JM-32, JM-33, JM-34, JM-41, JM-42, JM-43, JM-45, JM-46
- **Modus:** `GROUP_INCREMENTAL_DEVELOPMENT`, Phasen A–F, STOP am Release-Gate
- **Status (laufend):** Phase B abgeschlossen, Phase C läuft

## 1. Phase A — Preflight

- `origin/main` = **`9c5b3b8`** (unverändert); Maintenance-Branch vorher nicht
  vorhanden → neu erstellt in separatem Worktree
  `/tmp/opencode/mays-jobsearch-maintenance-01`, `npm ci` 0 Vulnerabilities.
- Bestehende 16 Worktrees, fremde Clones und alle uncommitted/untracked Dateien
  unberührt; `git status` des neuen Worktrees sauber vor eigenen Änderungen.
- **Abhängigkeit zu PR #95 (G05-A, `d206ca2`, MERGEABLE, unverändert):**
  - G05-A enthält bereits `_lib`-Bypass-Korrekturen u. a. in
    `profile-storage-consent`, `mobile-nav`, `nav-scroll-ux`,
    `search-nav-ux-finalization`, `profile-navbar-glass-01`,
    `jm-profile-applications-responsive-fix-01`, `guest-cv-workflow`,
    `cv-builder-import-01a`, `cv-builder-pdf-export-fix-01` — diese Dateien
    werden hier **nicht** ein zweites Mal geändert (Konfliktvermeidung),
    außer sie sind Bestandteil der 37 verbleibenden Suiten.
  - **JM-45** und **JM-46** stammen aus dem G05-A-Abschlussbericht
    (dort als VERIFIED_BASELINE_DEFECT klassifiziert) — hier gezielt zu prüfen
    und zu beheben; **PR #95 wird nicht verändert**.
  - Kompatibilität Maintenance × #95 wird in Phase D in einem separaten
    temporären Integrationsworktree geprüft (kein Push auf den PR-95-Branch).
- Release-/Dokumentationsstandards übernommen: Report unter
  `docs/reports/JM-MAINTENANCE-01.md`, Auditlog-Einträge je Teilaufgabe,
  `git diff --check`, kein Test deaktivieren; Release-Klassifikation im
  späteren PR nach JM-REL-01H-Regeln, **keine Versionsänderung** (2.2.0).

## 2. Phase B — Historische Pull Requests (4/4 bewertet)

Alle vier: offen, Draft, CI **grün** (Vercel), aber **`mergeable=CONFLICTING`**
begründet: die Branches basieren auf einer **unverwandten/alten Historie**
(keine Merge-Basis, Auditlog im Altformat `## 2026-11-17 —`, Kopf
`2026-11-07`). Ein Merge würde 1 747 aktuelle Auditlog-Zeilen entfernen →
**nicht mergebar wie beschaffen**.

| Task | PR | Inhalt (Originaldatum 17.11.2026) | Befund | Empfehlung |
|---|---|---|---|---|
| JM-31 | #29 `5166f91` | `XREPO-RIS-CONSENT-RECOVERY-01.md` — Status `A — FIX VERIFIED LOCAL / PRODUCTION ACTIVATION PENDING`; Live-E2E **nicht ausgeführt** (keine autorisierte Test-Identität) | Bericht **fehlt auf main**, kein Auditlog-Eintrag | **CONSOLIDATE** (hier übernommen; Fahrzeug nach Freigabe schließen → CLOSE AFTER RELEASE als Folge) |
| JM-32 | #32 `7913fa4` | `JM-RIS-CONSENT-UX-02.md` — Status `B — PRODUCTION SMOKE VERIFIED / AUTH E2E BLOCKED`; PR #31 → `68aca2a`, automatische Production-Deploys dokumentiert | Bericht **fehlt auf main**, kein Auditlog-Eintrag | **CONSOLIDATE** (historisch; gleiche Folge) |
| JM-33 | #34 `79baf60` | `JM-RIS-CONSENT-UX-03.md` **Release-Fassung** — Status `RELEASED / PRODUCTION SMOKE VERIFIED / AUTH E2E BLOCKED`, Merge `92ca1fc`; Auditlog-Eintrag `…— RELEASE` | main trägt nur den **älteren Vorab-Status** des Berichts; Eintrag fehlt | **SUPERSEDED** (Release-Fassung hier übernommen, main-Stand ersetzt; PR als Fahrzeug entbehrlich) |
| JM-34 | #35 `4ca7755` | `XREPO-JM-RIS-CONSENT-FINAL-01.md` (`B — XREPO CONTRACT VERIFIED / AUTH E2E BLOCKED`), `XREPO-JM-RIS-CONSENT-LIVE-E2E-02.md` (`C — PRODUCT DEFECT CONFIRMED / FIX PREPARED / LIVE DEPLOYMENT NOT AUTHORIZED`), `XREPO-RIS-CONSENT-RECOVERY-03.md` (`D — FIX MERGED / APPLY NOT SAFE FOR COMPLETE CONSENT GATES`) + 3 Auditlog-Einträge | alle drei Berichte **fehlen auf main** | **CONSOLIDATE** (inkl. dokumentiertem C-Fund und D-Blocker; Folge CLOSE AFTER RELEASE) |

Konsolidierungsumfang (dieser Branch, **unveränderte Originale**):

- 6 Berichtsdateien übernommen (5 neu, `JM-RIS-CONSENT-UX-03.md` auf die
  Release-Fassung aktualisiert) — inkl. aller Original-Statuscodes,
  Zeitpunkte und Blocker.
- 6 Originaleinträge chronologisch (2026-11-17) ins Auditlog eingefügt,
  versehen mit Herkunftshinweis (JM-MAINTENANCE-01) — ausdrücklich
  **historische Nachweise, keine aktuelle Produktionsverifikation**.
- Keine der vier PRs geschlossen oder gemergt; PR #1 und #89–#95 unberührt.

*(Phase C–F: Abschnitte 3–6 werden je Teilaufgabe ergänzt.)*

## 3. Phase C — Technische Maintenance

*(läuft)*

## 4. Phase D — Group QA

*(nach C)*

## 5. Phase E — Konsolidierte Testmatrix / Historische Bewertung

*(Nachtrag)*

## 6. Phase F — Release Gate

*(Nachtrag)*
