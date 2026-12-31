# MOCEF Implementation Waves (Planung — nicht autorisiert)

> **W1 Follow-up (2026-12-31):** `OD-HR-MOCEF-W1-01` implementation was subsequently authorized and completed on `feature/jm-mocef-w1-export-builder-01` at `40e77d7780566a1db816dddda30c4141f247cefe`; `OD-HR-MOCEF-W1-ACCEPTANCE` is **`APPROVED_WITH_RESIDUALS`** (`ACCEPT_W1_WITH_DOCUMENTED_RESIDUALS`; W1-AC 11 SUPPORTED / 1 PARTIAL `W1-AC-09` / 0 UNSUPPORTED; findings/residuals preserved; W2–W5 `NOT_AUTHORIZED`). Historical content below remains preserved. Current record: [MOCEF_W1_OWNER_ACCEPTANCE_RECONCILIATION.md](MOCEF_W1_OWNER_ACCEPTANCE_RECONCILIATION.md).

> **W2 Owner Acceptance (2026-12-31):** `OD-HR-MOCEF-W2-ACCEPTANCE` — **`ACCEPT_W2_WITH_DOCUMENTED_RESIDUALS` / `APPROVED_WITH_RESIDUALS`** on `feature/jm-mocef-w2-export-ui-01` @ `ad16e8c9f31e731243ba9a7a7645bc8dc0c6b30c` / Tree `eb170e5c0b96cc6774e252c8a0fdf257cbbe7ea3`; W2-AC **18 SUPPORTED / 2 PARTIAL (`W2-AC-18`, `W2-AC-19`) / 0 UNSUPPORTED**; 4 LOW + 1 INFORMATIONAL findings remain open; W2 targeted correction `PLANNED`, not authorized; W3–W5 `NOT_AUTHORIZED`; historical implementation matrix/content preserved. Current record: [MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md](MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md).

> **W2 Targeted Correction Follow-up (2026-12-31):** `OD-HR-MOCEF-W2-TARGETED-CORRECTION-ACCEPTANCE` — **`ACCEPT_TARGETED_CORRECTION_WITH_RESIDUALS` / `APPROVED_WITH_RESIDUALS`** auf `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da65955e36356b20ee01fe07950bc672fd` / Tree `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91`; Findings `FIND-01..05` `VERIFIED_CLOSED — OWNER_ACCEPTED`; technische Neubewertung 19/1; historische W2-Abnahme `18/2` erhalten; `MOCEF-GAP-05` offen; W3–W5 `NOT_AUTHORIZED`; nächster Schritt `M-HR-MOCEF-W3-READINESS-01`. Current record: [MOCEF_W2_TARGETED_CORRECTION_ACCEPTANCE_RECONCILIATION.md](MOCEF_W2_TARGETED_CORRECTION_ACCEPTANCE_RECONCILIATION.md).

> **W3 Readiness Follow-up (2026-12-31, Dokumentation):** `M-HR-MOCEF-W3-READINESS-01` — `DOCS_ONLY_DISCOVERY_AND_PLANNING` / `DOCS_ONLY_COMPLETE`; 13 Deliverables unter `w3-readiness/`; 24 W3-AC `PROPOSED_NOT_EXECUTED`; fünf separate Owner-Entscheidungsvorlagen `OD-HR-MOCEF-W3-01`..`-05` `PENDING_OWNER`; `MOCEF-GAP-05` bleibt offen; **`W3_IMPLEMENTATION: NOT_AUTHORIZED`**; W4/W5 `NOT_AUTHORIZED`; W6 `FUTURE_DISCOVERY_ONLY`; 12 Produktentscheidungen unverändert 4/8; historische Wave-/W1-/W2-Inhalte bleiben erhalten. Current record: [MOCEF_W3_READINESS_REPORT.md](w3-readiness/MOCEF_W3_READINESS_REPORT.md) · [MOCEF_W3_OWNER_DECISION_PROPOSAL.md](w3-readiness/MOCEF_W3_OWNER_DECISION_PROPOSAL.md).

> **W3 Owner Review Follow-up (2026-12-31, Dokumentation):** `M-HR-MOCEF-W3-OWNER-REVIEW-01` — `DOCS_ONLY_REVIEW` / `REVIEW_COMPLETE_RECOMMENDATION_ONLY`; Empfehlungen: `OD-HR-MOCEF-W3-01` Read-only scope, `-02` Option C limited policy, `-03` local strict limited import, `-04` ephemeral in-memory, `-05` fail-closed safe error; **alle fünf `PENDING_OWNER`, `OWNER_DECISIONS_APPROVED: NONE_AUTOMATICALLY`**; `MOCEF-GAP-05: OPEN`; W4 semantic hardening `REQUIRED_BEFORE_APPLY`, implementation unauthorized; dangerous parser object keys `NOT_VERIFIED`; W3/W4/W5 remain `NOT_AUTHORIZED`. Current record: [MOCEF_W3_OWNER_READINESS_REVIEW.md](w3-readiness/MOCEF_W3_OWNER_READINESS_REVIEW.md) · [MOCEF_W3_OWNER_DECISION_MATRIX.md](w3-readiness/MOCEF_W3_OWNER_DECISION_MATRIX.md) · [MOCEF_W3_IMPLEMENTATION_AUTHORIZATION_PROPOSAL.md](w3-readiness/MOCEF_W3_IMPLEMENTATION_AUTHORIZATION_PROPOSAL.md).

> **Explicit W3/W4/W5 Owner Authorization (2026-12-31):** `M-HR-MOCEF-IMPORT-EXPORT-COMPLETION-01` authorizes controlled local implementation on `feature/jm-mocef-import-export-completion-01` from W2 Targeted Correction `1ff250da…` / Tree `7bdb042d…`. `OD-HR-MOCEF-W3-01`..`-05` are now **`APPROVED`** (recorded in [MOCEF_W3_OWNER_AUTHORIZATION_DECISION_RECORD.md](w3-readiness/MOCEF_W3_OWNER_AUTHORIZATION_DECISION_RECORD.md)). W3/W4/W5 are authorized only within this task's scope; W4 Apply requires valid contract, relevant references actually verified, conflict review and explicit confirmation. `MOCEF-GAP-05` remains open until evidence/Owner review; no persistence/backend/RIS/AI/AWS/Terraform; no push/PR/merge/release/tag/deployment; no production acceptance.

> **Owner Decision Reconciliation snapshot (2026-12-31):** At that recorded decision point `OD-HR-08` was **`APPROVED`** (`APPROVED_SCOPE_REFINEMENT`; contract remains `DRAFT_UNPUBLISHED`); `OD-HR-MOCEF-FC-01` Option A was **`APPROVED`** as the phased in-memory development strategy; W1/W2–W5 implementation was then not authorized and W6 was `FUTURE_DISCOVERY_ONLY`. This is a dated historical snapshot; subsequent W1/W2 follow-up records and the explicit `M-HR-MOCEF-IMPORT-EXPORT-COMPLETION-01` Owner directive govern current W3/W4/W5 status. Current source for that prior reconciliation: [MOCEF_SCOPE_APPROVAL_RECONCILIATION.md](MOCEF_SCOPE_APPROVAL_RECONCILIATION.md).

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `FUNCTIONAL_DISCOVERY_AND_COMPLETION_PLANNING` |
| Execution Mode | `DISCOVERY_ONLY` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `2b6a5d76d405ec791820fed174ffe622a5c48b6f` · Tree `e1c6506e2ac6562aa2378827763d5257f9a104ff` (erwartet, sauber) |
| Remote Docs | `c7a44cdcd532e65c47dfade66eeb41479341244e` (unverändert, kein Push) |
| Analysierte Produktquelle | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` · `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` — ausschließlich lesend |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` · `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` — unverändert |
| Produktziel | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| Governance | `WAVE_A: OWNER_ACCEPTED` · `WAVE_B planning: APPROVED` · `WAVE_B implementation: NOT_AUTHORIZED` · `WAVE_B acceptance: NOT_STARTED` · `MOCEF_IMPLEMENTATION: authorized=false` · `HR_PERSISTENCE: authorized=false` · `R05: WAITING_FOR_OWNER` |
| Grenzen | Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine neuen Produkt-/Browser-/Testausführungen; keine externe AI; kein Push/PR/Merge/Release/Deployment. |
## 1. Grundsatz

Diese Wellen sind eine **unautorisierte Planung** für eine mögliche spätere MOCEF-Funktionsvervollständigung. Keine Welle ist durch dieses Dokument freigegeben. Jede Welle benötigt einen separaten Owner-Beschluss; `OD-HR-08` bleibt `PENDING_OWNER`, `WAVE_B_IMPLEMENTATION` bleibt `NOT_AUTHORIZED`, `HR_PERSISTENCE` bleibt nicht autorisiert. Es gibt keine Zeit-/Budgetzusage.

**Verbindliche Grenzen:** keine neuen Produktfeatures außerhalb des MOCEF-Datenaustauschs; kein Backend/API/HR-Repository; keine Persistenz; kein RIS; kein AWS/Terraform; keine externe AI; kein CV-Storage-Eingriff; keine Änderung von Career-/Application-MOCEF-Verträgen; alle In-Memory-Daten bleiben synthetisch oder lokal user-authored; keine automatischen Freigaben/Prozessausführungen/Kommunikationssendungen.

## 2. W0 — Discovery (dieser Auftrag, abgeschlossen)

- **Status:** `DOCS_ONLY_DISCOVERY_COMPLETE` (dieses Deliverable-Set).
- **Ergebnis:** Komponenten-/Kategorieinventar, Gap-Register, Wiederverwendungsanalyse, Akzeptanzvorschlag, Owner-Vorlage; keine Produktänderung, keine Tests.
- **Exit:** Dokumentationsvalidierung + lokaler signierter Docs-Checkpoint; Owner-Review.

## 3. W1 — Export-Builder & Selection-Projektion (rein/in-memory)

- **Ziel:** Ein reiner, testbarer Builder erzeugt aus Read-Model + lokaler Auswahl ein valides `HrMocefExchangeV1`; Validierung über bestehenden Validator.
- **Scope:** Selection-Typ (Kategorien/Datasets/Felder), Dokument-Envelope (`format`, `schemaVersion`, `exchangeId`, `generatedAt`, `sourceSystem`, `sourceVersion` soweit Policy, `supportedCategories`, `datasets`, `relationships`), Feldprojektion (`includedFields` exakt = Content-Keys), Relationships-Filter mit gültigen Endpunkten, Kategoriebedingungen/Missing-Data-Semantik, optional Provenance/ContentHash (nur nach Policy). Keine UI, keine Persistenz, keine Requests.
- **Wiederverwendung:** `src/lib/mocef/hr/{types,validator,serializer}.ts`, `buildHrWorkspaceReadModel`, HR-Typen; neue Datei(en) nur als kleiner Adapter.
- **Tests (später):** Builder-Unit/Contract-Tests für Einzel-/kombinierte/full-Auswahl, leere/fehlende Quellen, ungültige Auswahl, Field-Projektion, Relationships, Validator-Fehler; keine neuen Tests in diesem Discovery-Auftrag.
- **Gaps:** `MOCEF-GAP-01`, `04`, `05`, `07`.
- **Exit:** Builder liefert nur valide Envelope-Objekte oder strukturierte Fehler; keine Änderung an Career-MOCEF; Owner-Gate bestanden.

## 4. W2 — Export-UI/Download (lokal)

- **Ziel:** `HrDataWorkspace` kann die Auswahl an Builder geben; JSON/Markdown über vorhandene Serializer lokal exportieren (Download) mit Vorschau/Umfang/Privacy-Hinweis und expliziter Aktion.
- **Scope:** Auswahl-Callback/State-Hoisting, Export-Button/Aktionen, Validierungs-/Fehleranzeige (DE/EN), Größen-/1-MiB-Behandlung, keine Auto-Downloads, keine Persistenz/Requests, keine Dateinamen-Heuristik; optional Kopieren/Download analog MOCEF-Muster.
- **Privacy:** Platzhalterwerte in `HR-COM` standardmäßig nicht exportieren/redigieren oder explizites Opt-in; Sensitivitäts-/Feldwarnungen; Policy vorher mit Owner/Privacy klären (Gap `06`).
- **Wiederverwendung:** `HrDataWorkspace`, `HrWorkspaceShell`, `serializeHrMocefJson/Markdown`, Download-Muster als Referenz; keine Career-Workspace-Props.
- **Tests:** Komponenten-/UI-Tests für Auswahl→Export, DE/EN, Fehler, Privatsphäre-Defaults, keine Netzwerk-/Storage-Requests; E2E synthetisch; Akzeptanz `MC-01`–`MC-03`, `06`–`07`, Teile `14`/`16`/`17`.
- **Gaps:** `MOCEF-GAP-01`, `04`, `06`, `07`.
- **Exit:** Lokaler Export gültiger Dokumente; keine Persistenz/Requests; Review-/Privacy-Gate.

## 5. W3 — Import-Erkennung/Validierung/Preview (ohne Apply)

- **Ziel:** Externe HR-MOCEF-Dateien (JSON und MOCEF-Markdown) können inhaltsbasiert erkannt, geparst, validiert und read-only in einer Vorschau geprüft werden — ohne jede Schreibwirkung.
- **Scope:** `ExchangeImportTarget`/Detection um HR erweitern (ohne bestehende Application-/Career-Pfade zu verändern); `parseHrMocefJson`/`parseHrMocefMarkdown` + Validator; Fehlercode-Mapping/DE-EN-Texte; Preview von Kategorien/Datasets/Before/After/Missing/Konflikten; explizite Bestätigung wird erst für Apply benötigt; Größen-/Tiefenlimits; keine Dateinamen-Heuristik; keine HR-Persistenz/Requests.
- **Wiederverwendung:** `exchangeImportDetection.ts`, `ExchangeImportDialog.tsx`, `importPresentation`-Muster, File-/Epoch-Muster aus MOCEF.
- **Tests:** Detection-/Parser-/Preview-Komponenten-/Dialogtests, ungültige JSON/Markdown, falsche Version/Unknown Fields, Cross-Target, DE/EN, keine Schreibwirkung; Akzeptanz `MC-02`, `04`, `08`, `11`–`13`, `18` (jeweils soweit ohne Apply prüfbar).
- **Gaps:** `MOCEF-GAP-02`, `05`, `07`.
- **Exit:** Read-only-Preview ohne Seiteneffekte; sichere Ablehnung; Career-/Application-Import bleibt unverändert.

## 6. W4 — Expliziter Apply-/Roundtrip-Adapter (minimal, in-memory)

- **Ziel:** Nach ausdrücklicher Bestätigung können definierte Quell-Drafts aus validiertem Import aktualisiert und ein deterministischer Vergleich/Roundtrip durchgeführt werden; abgeleitete Kategorien werden neu berechnet, nicht autoritativ übernommen.
- **Kategorieplanung (Vorschlag, noch Owner-/Fachprüfung):**

| Kategorie | Geplante Import-/Apply-Behandlung |
| --- | --- |
| `HR-JOB` | Quell-Draft als neuer/aktualisierter Job-Draft nach Vorschau/Bestätigung; keine automatische Überschreibung ohne sichtbare Bestätigung. |
| `HR-INT` | Agenda-Overrides nur nach separater Prüfung; Fragen/Safety werden aus Job/Requirements neu berechnet. |
| `HR-PROC` | `original`/`proposal` getrennt als Drafts; Original erhalten, Proposal separat; keine Approval-Ausführung. |
| `HR-DEAD` | Deadline-Draft mit Datums-/Abhängigkeitsprüfung; keine Kalender-/Benachrichtigungswirkung. |
| `HR-COM` | Nur bekannte Vorlagenfelder/Drafts; keine Sendung; Platzhalterwerte nur mit Privacy-Policy/Opt-in. |
| `HR-REQ`, `HR-NW`, `HR-APP`, `HR-REP` | Keine autoritative Übernahme; nur read-only Vergleich/Recompute aus Quellen. |

- **Stale/Konflikt:** deterministische Quell-/Preview-Bindung (ContentHash/SourceRevision, soweit entschieden), Fail-Closed bei Konflikten, kein Doppel-Apply, klare Fehlermeldungen; `OD-03` muss vorher geklärt sein.
- **Tests:** Apply-/Roundtrip-/Recompute-/Konflikt-/Stale-/Reset-/Identity-/keine Request-/keine Persistenz-Tests; synthetische Szenarien; Akzeptanz `MC-05`, `09`, `10`, `14`–`18`.
- **Gaps:** `MOCEF-GAP-01`–`07`.
- **Exit:** Kontrollierter, nachvollziehbarer In-Memory-Roundtrip; kein Datenverlust; kein Auto-Apply ohne Bestätigung; Owner-Review.

## 7. W5 — Konsolidierte Abnahme & optionale Vollpaket-Härtung

- **Ziel:** Alle 18 vorgeschlagenen Akzeptanzgruppen ausführen/dokumentieren (nach separater Freigabe), einschließlich Combined/Full-Package und DE/EN/Sonderzeichen; Contract-/Registry-Status gemäß Owner-Entscheidung; finale Gap-Schließung.
- **Wiederverwendung:** vollständige Suite-/E2E-Muster, HR-Workspace-E2E, bestehende Validatoren.
- **Gaps:** Restpunkte aus `MC-10`/`MC-14`/`MC-18`, ggf. `MOCEF-GAP-05`.
- **Exit:** Technische Abnahmeevidenz vollständig; formale Produktabnahme bleibt separater Owner-Beschluss; keine automatische Wave-B-/R05-/Release-Änderung.

## 8. W6 — Future Discovery: Career-Storage-Reuse (nur nach MOCEF-Completion)

- **Status:** `FUTURE_DISCOVERY_ONLY` — **nicht Teil von W0–W5**, keine Implementierungsfreigabe.
- **Ziel:** Erst nach funktionaler MOCEF-Completion prüfen, ob MOCEF-Dokumente später über bewährte Speichermechanismen für angemeldete Nutzer verwaltet werden könnten.
- **Offene Fragen (nur Discovery):** Wiederverwendung von Career-CV-/Profil-Speichergrenzen vs. eigenes HR-MOCEF-Repository; Identität/Autorisierung (`(iss, sub)`, BFF/RIS), Benutzerisolation, Verschlüsselung, Retention/Löschung, Backup, Consent/Rechtsgrundlage, Versionierung/Konflikte, Audit; keine automatische Übernahme bestehender Isolation als Nachweis.
- **Verboten in dieser Phase:** Änderung von CV-Speicherroutinen; neue HR-Persistenz; Backend/Datenbank/RIS/AWS/Terraform; externe AI; Rechts-/Datenschutzbehauptung ohne Prüfung.
- **Prioritätsreihenfolge:** `MOCEF_FUNCTIONAL_COMPLETION` zuerst; `CAREER_CV_STORAGE_REUSE` danach; `HR_PERSISTENCE` bleibt `NOT_AUTHORIZED`; `OD_HR_05` bleibt `IN_MEMORY_ONLY_FOR_TARGET_A`.

## 9. Wellenübersicht

| Welle | Ziel | Status | Abhängigkeit | Gaps | Owner-Freigabe? |
| --- | --- | --- | --- | --- | --- |
| W0 | Discovery/Planung (dieser Auftrag) | `DONE_DOCS_ONLY` | – | – | für Doku ja; keine Impl. |
| W1 | Export-Builder/Selection-Projektion | `NOT_AUTHORIZED` | W0, OD-HR-08, Privacy-Policy | 01, 04, 05, 07 | ja |
| W2 | Export-UI/Download | `NOT_AUTHORIZED` | W1, Privacy-Policy | 01, 04, 06, 07 | ja |
| W3 | Import-Erkennung/Preview | `NOT_AUTHORIZED` | OD-HR-08, W1 (Gegenstück) | 02, 05, 07 | ja |
| W4 | Apply/Roundtrip | `NOT_AUTHORIZED` | W2/W3, OD-03, Privacy | 01–07 | ja |
| W5 | Abnahme/Full-Package-Härtung | `NOT_AUTHORIZED` | W1–W4 | Restpunkte | ja |
| W6 | Career-Storage-Reuse-Discovery | `FUTURE_DISCOVERY_ONLY` | W5 functional completion | – | ja (separate Discovery) |

**Keine Welle ist durch diese Planung autorisiert.** Der nächste Schritt ist ausschließlich `OWNER_REVIEW_OF_MOCEF_FUNCTIONAL_COMPLETION_PLAN`.
