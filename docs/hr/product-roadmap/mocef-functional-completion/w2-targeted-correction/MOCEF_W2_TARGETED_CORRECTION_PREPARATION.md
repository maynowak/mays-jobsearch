# MOCEF W2 Targeted Correction — Workpackage Preparation

> **W2 Targeted Correction Follow-up (2026-12-31):** `OD-HR-MOCEF-W2-TARGETED-CORRECTION-ACCEPTANCE` — **`ACCEPT_TARGETED_CORRECTION_WITH_RESIDUALS` / `APPROVED_WITH_RESIDUALS`** auf `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da65955e36356b20ee01fe07950bc672fd` / Tree `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91`; alle fünf Findings `VERIFIED_CLOSED — OWNER_ACCEPTED`; technische Kandidatenbewertung 19 SUPPORTED / 1 PARTIAL (`W2-AC-18`, manueller Screenreader `NOT_RUN`); historische W2-Abnahme `18/2` unverändert; `MOCEF-GAP-05` offen; W3–W5 `NOT_AUTHORIZED`; nächster Schritt `M-HR-MOCEF-W3-READINESS-01`. Historical content below remains preserved. Current record: [MOCEF_W2_TARGETED_CORRECTION_ACCEPTANCE_RECONCILIATION.md](../MOCEF_W2_TARGETED_CORRECTION_ACCEPTANCE_RECONCILIATION.md).

| Feld | Wert |
| --- | --- |
| Proposed Task ID | `M-HR-MOCEF-W2-TARGETED-CORRECTION-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Acceptance Basis | `OD-HR-MOCEF-W2-ACCEPTANCE` — `ACCEPT_W2_WITH_DOCUMENTED_RESIDUALS` / `APPROVED_WITH_RESIDUALS` |
| Review Basis | `M-HR-MOCEF-W2-OWNER-REVIEW-01` — [`MOCEF_W2_OWNER_REVIEW_REPORT.md`](../MOCEF_W2_OWNER_REVIEW_REPORT.md) |
| Status | **`PLANNED` — `NOT_AUTHORIZED`** |
| Execution Mode (current task) | `DOCS_ONLY` — keine Produkt-/Test-/Browser-/Build-Ausführung |
| Datum | 2026-12-31 |
| Proposed Feature Base | `feature/jm-mocef-w2-export-ui-01` @ `ad16e8c9f31e731243ba9a7a7645bc8dc0c6b30c` / Tree `eb170e5c0b96cc6774e252c8a0fdf257cbbe7ea3` |
| Docs-Branch | `docs/m-hr-product-roadmap-01` (Governance/Planung; kein Produktcode) |
| Product Target | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| Contract | `mays.hr-workspace-exchange` v1 Alpha — `DRAFT_UNPUBLISHED` unverändert |

> **Nicht autorisiert:** Dieses Dokument bereitet ausschließlich ein separates zukünftiges Workpackage vor. `implementationAuthorized: false`; keine Produktänderung, keine neuen Tests, kein Browser, kein Build, kein Push/PR/Merge/Release/Deployment. Jede Umsetzung benötigt eine separate Owner-Execution-Direktive.

## 1. Ziel und Scope

Gezielte Korrektur der vier LOW-Findings und der INFORMATIONAL-Testhärtung aus der W2-Abnahme, **ausschließlich innerhalb des akzeptierten lokalen HR-MOCEF-Export-Scopes**. Keine neue Funktion, keine Vertrags-/Validatoränderung, keine Persistenz, kein Backend/RIS, keine externe AI, kein W3/W4-Import/Apply/Roundtrip.

| Vorschlag | Finding | Zielkorrektur | Betroffene Akzeptanz / Grenze |
| --- | --- | --- | --- |
| `TC-01` | `MOCEF-W2-REVIEW-FIND-01` | Privacy-Opt-in-Checkbox bei HR-Modulwechsel und Career-/HR-Workspace-Wechsel gemäß Policy auf `false` zurücksetzen; Dialogpflicht für jeden sensiblen Download bleibt erhalten. | W2-AC-10; Privacy-Policy; keine Änderung der P1-Labels, keine Abschwächung des Dialogs |
| `TC-02` | `MOCEF-W2-REVIEW-FIND-02` | Referenzwarnung zeigt zusätzlich betroffene Kategorie und konkretes Referenzfeld (z. B. `HR-REP`, `metrics[].sourceDatasetIds`) ohne sensible Werte; OPTION_A bleibt, `MOCEF-GAP-05` bleibt offen. | W2-AC-19; keine automatische Dataset-Ergänzung; keine Vertrags-/Validatoränderung |
| `TC-03` | `MOCEF-W2-REVIEW-FIND-03` | Nach automatischem Read-Model-Prune einer ungültig gewordenen Auswahl verständliche Statusmeldung (z. B. „Auswahl aktualisiert“) ausgeben; bestehende Cleanup-/Download-Sperre erhalten. | W2-AC-12; keine veralteten Downloads |
| `TC-04` | `MOCEF-W2-REVIEW-FIND-04` | Exportvorschau zeigt tatsächliche Dateiendung `.json` bzw. `.md`; tatsächliche Dateinamen/MIME-Typen bleiben unverändert. | W2-AC-06/07; UX-Spezifikation; DE/EN |
| `TC-05` | `MOCEF-W2-REVIEW-FIND-05` | Testhärtung: Oversize-/`too_large`-Pfad (Serializer und UI), Objekt-URL-Freigabe (`revokeObjectURL`), Zustandswechsel Modul-/Workspace-Wechsel, Prune-Status, Referenzwarnungsdetails und Vorschau-Endung; ergänzende Zustände über die Viewport-/Sprachmatrix. | W2-AC-06/07/11/12/17/19; separat autorisierte Testausführung |

## 2. Vorgeschlagene Ausführungsbasis (nicht aktiviert)

- Separater Feature-Branch, z. B. `feature/jm-mocef-w2-targeted-correction-01`, ausschließlich vom akzeptierten W2-Commit `ad16e8c9…` (oder ausdrücklich genehmigter Integration); keine Änderung am Docs-Branch für Produktcode.
- Wiederverwendung der bestehenden W2-Komponenten/Tests/Harness; keine zweite Exportarchitektur.
- Voraussichtliche Produktpfade (nur Planung): `src/components/HrDataWorkspace.tsx`, ggf. `src/components/HrWorkspaceShell.tsx` (Modul-/Workspace-Signal), `src/lib/mocef/hr/exportReferenceWarnings.ts`, `src/i18n.tsx`, `src/styles.css` nur soweit erforderlich, bestehende W2-Tests/Harness. W1-Vertrag/Validator/Serializer und HR-Module bleiben unverändert, sofern keine separate Freigabe erfolgt.
- Keine Änderung an `MOCEF_W2_IMPLEMENTATION_REPORT.md` oder der historischen W2-Implementierungsmatrix; neue Evidence separat auf dem Korrektur-Branch.

## 3. Vorgeschlagene Verifikation (nur nach separater Freigabe)

1. Fokussierte W2-/W1-/HR-Regressionen (bestehende Testinfrastruktur, synthetische Daten).
2. Neue gezielte Assertions für `TC-01`–`TC-05`, insbesondere:
   - Modulwechsel und Career↔HR-Wechsel setzen Opt-in zurück; Dialog weiter erforderlich;
   - Referenzwarnung enthält Kategorie und Referenzfeld, keine sensiblen Werte; OPTION_A/Validator unverändert;
   - Read-Model-Prune zeigt Statusmeldung und blockiert Stale-Download;
   - Vorschau zeigt `.json`/`.md` in DE/EN; Download-Dateinamen/MIME/UTF-8 unverändert;
   - Oversize-Fehler in Serializer/UI, `revokeObjectURL`-Assertion, ergänzende Viewport-/Sprachzustaende.
3. TypeScript/Build/Release-Validierung nur im separat autorisierten Implementierungsauftrag; keine Produktion/Vercel-Prüfung.
4. Neue W2-Korrektur-Abnahme separat durch Owner; keine automatische Schließung von `MOCEF-GAP-05`, `W2-AC-18` (manueller Screenreader) oder W1-Residuals.

## 4. Gates und Stop-Regeln

- **Entry Gate:** separate Owner-Direktive `M-HR-MOCEF-W2-TARGETED-CORRECTION-01`; bestätigte Basis `ad16e8c9…`; Scope ausschließlich `TC-01`–`TC-05`; `ALLOW_EXTRA_BILLING=false`.
- **Stop:** bei Scope-Ausweitung auf W3/W4/Import/Apply/Persistenz/Backend/RIS/AI, bei Vertrags-/Validatoränderung, bei ungeklärtem `MOCEF-GAP-05` oder bei fehlender Autorisierung.
- **Exit Gate:** gezielte Korrekturen + Evidenz + unabhängige/separate Owner-Review; historische W2-Matrix bleibt erhalten; W3–W5 bleiben `NOT_AUTHORIZED`; keine automatische Produktion.
- **Aktueller Status:** `PLANNED`, `implementationAuthorized: false`. Nächster Schritt ist die separate Owner-Entscheidung über die Ausführung von `M-HR-MOCEF-W2-TARGETED-CORRECTION-01`; bis dahin **STOP**.
