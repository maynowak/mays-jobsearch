# MOCEF Architecture & Reuse Report

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-08` is **`APPROVED`** (`APPROVED_SCOPE_REFINEMENT`; contract remains `DRAFT_UNPUBLISHED`); `OD-HR-MOCEF-FC-01` Option A is **`APPROVED`** as the phased in-memory development strategy; `OD-HR-MOCEF-W1-01` remains **`PENDING_OWNER`** and W1 implementation is **`NOT_AUTHORIZED`**; W2–W5 implementation is **`NOT_AUTHORIZED`**; W6 is `FUTURE_DISCOVERY_ONLY`. Historical discovery/proposal content below remains preserved as a snapshot. Current record: [MOCEF_SCOPE_APPROVAL_RECONCILIATION.md](MOCEF_SCOPE_APPROVAL_RECONCILIATION.md).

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
## 1. Architekturentscheidung (Empfehlung, keine Implementierung)

**Eine gemeinsame HR-Austauscharchitektur auf dem bestehenden HR-Vertrag** — keine zweite Austauscharchitektur, keine Erweiterung der Career-/Application-Verträge und keine RIS-/Backend-Erweiterung. Der vorhandene HR-Vertrag (`src/lib/mocef/hr/*`) bleibt die Format- und Validierungsgrenze. Die vorhandene HR-Datenfläche bleibt die einzige Quelle der lokalen HR-Drafts.

### Empfohlener Datenfluss (Planung)

```text
[HR-Quellmodule in HrWorkspaceShell]
        |  lokale React-Snapshots (in-memory)
        v
[buildHrWorkspaceReadModel]  (vorhanden)
        |
        +--> [HrDataWorkspace Auswahl/Preview] (vorhanden)
        |
        v
[NEU: HR-Exchange-Selection-/Document-Builder]
        |  validiert mit validateHrMocefExchange (vorhanden)
        v
[serializeHrMocefJson / serializeHrMocefMarkdown] (vorhanden)
        |
        v
[NEU: HR-Export-UI + Download]  (nur lokal, keine Persistenz/Requests)

[Datei/Text (JSON/Markdown)]
        v
[NEU: HR-Content-Detection im gemeinsamen Importdialog]
        |  parseHrMocefJson / parseHrMocefMarkdown + Validator (vorhanden)
        v
[NEU: HR-Import-Preview/Fehler/Konflikt-Adapter]
        |  explizite Bestätigung, Stale-Schutz
        v
[NEU: HR-Apply-/Roundtrip-Adapter]
        |  editierbare Quellen: Draft gezielt setzen
        |  abgeleitete Kategorien: nur read-only Vergleich/Recompute
        v
[HR-Quellmodule / In-Memory-State]  (keine Persistenz)
```

## 2. Wiederverwendung nach Priorität

| Priorität | Baustein | Entscheidung | Begründung / Grenze |
| --- | --- | --- | --- |
| 1. Bestehende Verträge | `HrMocefExchangeV1`, `HR_MOCEF_CATEGORIES`, JSON-Schema, Registry-Draft | **REUSE_AS_IS** | Eigenständiges HR-Format vorhanden; Career-/Application-Verträge nicht verändern; Registry bleibt bis Owner-Entscheidung unpubliziert. |
| 2. Bestehende Validatoren | `validateHrMocefExchange`, `parseHrMocefJson`, `parseHrMocefMarkdown` | **REUSE_AS_IS, im Builder/Import zwingend aufrufen** | Bereits allowlist-/größen-/referenzprüfend; semantische Härtung als Gap geplant, nicht eigenmächtig ändern. |
| 3. Parser/Serializer | `parseJsonStrict`, `stableStringify`, `serializeHrMocefJson`, `serializeHrMocefMarkdown` | **REUSE_AS_IS** | Bereits von HR-Bibliothek genutzt; deterministische Ausgabe und 1-MiB-Grenze; Career-Serializer nicht mit HR-Semantik mischen. |
| 4. Data-Exchange-Komponenten | `HrDataWorkspace`, `hrWorkspaceData`, `ExchangeImportDialog`, `exchangeImportDetection` | **ADAPT (klein)** für Auswahl-Callback/HR-Target; **PATTERN_ONLY** für `MocefExchangeWorkspace`/`CareerContextExchange` | HR eigens testen; Career-UI hängt an `ApplicationRepository`/Application-Preview/Apply. Keine HR-Daten durch Application-Apply routen. |
| 5. Test-Helfer | `SYNTHETIC_HR_MOCEF_EXCHANGE_V1`, HR-Validator-Tests, Read-Model-/UI-Tests, `exchangeCompleteness`-/Privacy-Testmuster | **REUSE + ERWEITERN** | Vorhandene Fixture/Testmuster; neue MC-Tests nur nach Freigabe; bestehende 7-/3-/UI-Tests nicht durch HR-Änderungen brechen. |
| 6. Kleine notwendige Adapter | Selection-Projektion, Export-Builder, Export-UI, Import-Detection, Import-Preview/Fehler, Apply/Roundtrip | **NEU, klein/gezielt** | Nur auf vorhandenen Verträgen/Typen aufbauen; keine neue Austauscharchitektur. |
| 7. Neue Implementierung nur bei nachgewiesener Lücke | Dokument-/Diagramm-/AI-Adapter; HR-Persistenz; RIS | **NICHT jetzt** | Lücken dokumentiert; außerhalb Target-A-Funktionsziel; benötigen separate Owner-Entscheidungen; AI/Persistence/RIS ausgeschlossen. |

## 3. Konkrete Wiederverwendungsmatrix (Kurzform)

| Bestehender Baustein | Wiederverwendung für HR-MOCEF | Erforderliche Änderung / Abgrenzung |
| --- | --- | --- |
| `src/lib/mocef/hr/types.ts` | **JA — Basis** | Keine Formatänderung ohne Owner-Freigabe. |
| `src/lib/mocef/hr/validator.ts` | **JA — Validator/Parser** | Builder/Import müssen ihn aufrufen; semantische Lücken dokumentieren/härten. |
| `src/lib/mocef/hr/serializer.ts` | **JA — Serialisierung** | Builder liefert validiertes `HrMocefExchangeV1`; UI/Download neu. |
| `src/lib/mocef/hr/fixtures.ts` | **JA — Test-Fixture** | Nur synthetisch; keine echten HR-/Bewerberdaten. |
| `src/lib/hrWorkspaceData.ts` | **JA — Read-Model** | Selection-Projektion/Builder separat; Provenienz/Hash/Validator-Anbindung fehlen. |
| `src/components/HrDataWorkspace.tsx` | **JA — Preview-Basis; kleine Anpassung** | Auswahl-Callback/Export-/Import-UI; State bleibt in-memory; Privacy-Defaults und Fehler-UI fehlen. |
| `src/components/HrWorkspaceShell.tsx` | **JA — Quell-State/Reset** | Apply-Adapter für Module; keine API/Persistenz; Identity-/Reset-Grenzen erhalten. |
| `src/components/Hr*Workspace*.tsx`, `HrRequirementsCockpit`, `HrWorkIntelligencePanel`, `HrApprovalWorkflowPanel`, `HrBureaucracyDashboard` | **JA — Quellen/Ziele** | Abgeleitete Kategorien nur recomputen; Quellbearbeitung unverändert; keine automatische Übernahme. |
| `src/lib/mocef/json.ts` | **JA — direkt** | Bereits wiederverwendet; keine Änderung. |
| `src/lib/mocef/serializer.ts` (`stableStringify`; optional `sha256Hex`, `documentId`, `nowIso`) | **JA — Low-Level** | Nur Low-Level; keine Application-Dokumentlogik. |
| `src/lib/import/exchangeImportDetection.ts` + `src/components/ExchangeImportDialog.tsx` | **JA — kleine Erweiterung** | Neues HR-Target/Format/Fehlermapping; Content-only-Detection; bestehende Application-/Career-Erkennung erhalten. |
| `src/components/MocefExchangeWorkspace.tsx` | **NEIN direkt — nur UX-/Sicherheitsmuster** | Gebunden an `ApplicationRepository`, `applications`, `storageMode`, Application-Import/Apply; Download-/Datei-/Epoch-Helfer sind nicht exportiert. |
| `src/components/MocefWorkflowPanel.tsx` | **NEIN — Application-Workflow** | Keine HR-Freigabe-/Prozessausführung daraus ableiten. |
| `src/lib/mocef/{types,parser,export,preview,portfolio,importPresentation,date}.ts` | **NEIN für HR-Semantik; ggf. Muster** | Career-/Application-Formate/Repository/Versionen; `parseMocefMarkdown` bleibt auf bestehende Formate beschränkt. |
| `src/lib/career/contextExchange.ts` + `CareerContextExchange.tsx` | **NEIN für HR-Semantik; Muster** | Career-Context lokal; nicht als HR-Format umdeuten. |
| `src/lib/mocef/hr/validator.test.ts` + `hrWorkspaceData.test.ts` + `HrWorkspaceNavigation.test.tsx` | **JA — Testbasis** | Neue Tests für Builder/Import/Apply/Privacy/Full-Package erst nach Freigabe; bestehende Tests schützen. |

## 4. Benötigte neue Adapter (Planung)

1. **HR-Export-Dokument-Builder / Selection-Projektion** (`src/lib/mocef/hr` oder `src/lib/hrExchange`, genauer Ort bei Planung): nimmt Read-Model-Datasets/Relationships + lokale Auswahl (Kategorien, Dataset-IDs, Feld-Sets) und erzeugt ein vollständiges `HrMocefExchangeV1` (Envelope, `supportedCategories`, gefilterte `includedFields`/Content, Relationships nur gültiger Endpunkte, optionale `documentContext`-Hinweise, deterministische `exchangeId`/`generatedAt`/`sourceVersion` nach Policy); ruft `validateHrMocefExchange` auf; wirft strukturierte Fehler; keine Persistenz/Requests. Zugehörig: Gap `MOCEF-GAP-01`, ggf. `MOCEF-GAP-04`/`05`/`07`.
2. **HR-Export-UI/Serialisierung/Download**: Auswahl aus `HrDataWorkspace` verfügbar machen; JSON/Markdown über vorhandene Serializer erzeugen; lokale Datei/DOWNLOAD nur nach expliziter Aktion; Vorschau/Fehler/Privacy-Hinweise; keine automatische Veröffentlichung; keine neuen Formate erfinden. Gap `MOCEF-GAP-01`/`06`.
3. **HR-Import-Detection-/Dialog-Adapter**: `ExchangeImportTarget`/`DetectedExchangeImport`/`ExchangeImportDialog` um HR-Target/Format erweitern; Content-only-Erkennung JSON + Markdown über `parseHrMocefJson`/`parseHrMocefMarkdown`; `hr_mocef_*`-Fehlercodes auf i18n abbilden; bestehende Application-/Career-Erkennung nicht verändern. Gap `MOCEF-GAP-02`.
4. **HR-Import-Preview-/Konflikt-/Fehleradapter**: liest/parst/validiert ohne Apply; zeigt Kategorie/Dataset/Vorschläge/Before-After/fehlende Felder/Konflikte/Stale-Warnungen; verlangt explizite Bestätigung; blockiert unbekannte Versionen/ungültige Referenzen/ nicht unterstützte Kategorien fail-closed; keine automatische Übernahme/RIS/Storage. Gap `MOCEF-GAP-02`/`03`.
5. **HR-Apply-/Roundtrip-Adapter**: definiert pro Kategorie die explizite Übernahme in den passenden lokalen Draft und die Recompute-Regel für abgeleitete Kategorien; deterministische Vergleichs-/Roundtrip-Prüfung; Stale-/Konflikt-/Doppel-Apply-Schutz (ContentHash/SourceRevision, wenn freigegeben); nur ministerielle/explizite Bestätigung; keine HR-Persistenz. Gap `MOCEF-GAP-03`; abhängig von Owner-Entscheidungen zu `OD-HR-08`, `OD-02`, `OD-03`.
6. **Optionale spätere Adapter (nicht Target-A-Kern):** Dokumentgenerator (`HR-DOC-01`), Visualisierungsrenderer (`HR-VIZ-01`), externer AI-Transport (`HR-AI-01`). Nur Vertragsmetadaten vorhanden; ausdrücklich `P3`/später und separater Freigabe; `OD-HR-12` (keine externe AI in Target A) bleibt bindend. **Nicht Teil der ersten Funktionsvervollständigung.**

## 5. Storage-Abhängigkeit (Mission G — nur Zukunft)

**Die langfristige Idee, MOCEF-Dokumente später über bewährte Speichermechanismen für angemeldete Nutzer zu verwalten, wird ausschließlich als zukünftige Abhängigkeit dokumentiert und nicht implementiert.**

```yaml
MOCEF_FUNCTIONAL_COMPLETION:
  priority: FIRST
CAREER_CV_STORAGE_REUSE:
  priority: AFTER_MOCEF_COMPLETION
  status: FUTURE_DISCOVERY_ONLY
HR_PERSISTENCE:
  status: NOT_AUTHORIZED
OD_HR_05:
  status: IN_MEMORY_ONLY_FOR_TARGET_A
```

- Keine CV-Speicherroutine wird in dieser Discovery oder einer künftigen MOCEF-Completion-Welle verändert.
- Keine neuen HR-Daten werden dauerhaft gespeichert; keine neue Storage-API, kein Backend, keine Datenbank.
- Bestehende Benutzerisolation (OIDC `(iss, sub)`, BFF/RIS-Grenzen) wird **nicht** als automatisch für MOCEF-Dokumente nachgewiesen betrachtet; eine spätere Storage-Wiederverwendung braucht eigene Discovery zu Identität, Autorisierung, Verschlüsselung, Retention/Löschung, Backup, Cross-User-Isolation und Consent/Rechtsgrundlage.
- Frühere Evidenz zu Career-CV/Profil-Storage und HR-Identity-Remount bleibt gültig, ist aber **kein** Nachweis für künftige MOCEF-Dokumentenspeicherung.

## 6. Offene Entscheidungen

- `OD-HR-08` (`PENDING_OWNER`): MOCEF-Vertrag/Export-/Import-Scope; **nicht verändert**.
- Vertragsdoku-offene Fragen `OD-01`–`OD-06` (Session-only vs. Speicher, Kategorien-/Feldauswahl, Konflikt-/Stale-Policy, Dokumentvorlagen, Outputformate, Visualisierung): nicht durch diese Discovery entschieden; siehe [MOCEF_OWNER_DECISION_PROPOSAL.md](MOCEF_OWNER_DECISION_PROPOSAL.md).
- Empfehlung: zuerst `OD-HR-08`/Funktionsumfang klären; dann Wellen gemäß [MOCEF_IMPLEMENTATION_WAVES.md](MOCEF_IMPLEMENTATION_WAVES.md) einzeln autorisieren. Keine Implementierung durch dieses Dokument.
