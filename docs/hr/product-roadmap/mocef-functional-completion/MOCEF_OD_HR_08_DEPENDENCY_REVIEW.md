# MOCEF OD-HR-08 Dependency Review

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-08` is **`APPROVED`** (`APPROVED_SCOPE_REFINEMENT`; contract remains `DRAFT_UNPUBLISHED`); `OD-HR-MOCEF-FC-01` Option A is **`APPROVED`** as the phased in-memory development strategy; `OD-HR-MOCEF-W1-01` remains **`PENDING_OWNER`** and W1 implementation is **`NOT_AUTHORIZED`**; W2–W5 implementation is **`NOT_AUTHORIZED`**; W6 is `FUTURE_DISCOVERY_ONLY`. Historical discovery/proposal content below remains preserved as a snapshot. Current record: [MOCEF_SCOPE_APPROVAL_RECONCILIATION.md](MOCEF_SCOPE_APPROVAL_RECONCILIATION.md).

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-MOCEF-FC-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `OWNER_DECISION_AND_W1_READINESS` |
| Execution Mode | `DOCS_ONLY` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `7046a8d40b5dabed607afc5978771a2f1d675c8a` · Tree `631f54c5e32c1dd4d4b4262471fbaebe8cdb874f` (erwartet, sauber) |
| Remote Docs | `c7a44cdcd532e65c47dfade66eeb41479341244e` (unverändert, kein Push) |
| Analysierte Produktquelle | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` · `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` · Tree `a1faad6cd06c2a2cb8806877165638c141660cae` — ausschließlich lesend |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` · `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` — unverändert |
| Produktziel | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| Governance | `MOCEF_DISCOVERY: COMPLETE` · `MOCEF_PRODUCT_EXCHANGE: NOT_OPERATIONAL` · `OD-HR-08: PENDING_OWNER` · `OD-HR-MOCEF-FC-01: PENDING_OWNER` · `W1_IMPLEMENTATION: NOT_AUTHORIZED` · `W2–W5: NOT_AUTHORIZED` · `W6: FUTURE_DISCOVERY_ONLY` · `HR_PERSISTENCE: NOT_AUTHORIZED` · `R05: WAITING_FOR_OWNER` |
| Grenzen | Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-/AI-Änderung; keine Tests/Browser-/AI-Ausführung; keine automatische Owner-Genehmigung; kein Push/PR/Merge/Release/Deployment. |

## 1. Quelle und exakter Registerinhalt

Quelle: `docs/hr/product-roadmap/HR_OWNER_DECISIONS.json` (schreibgeschützt gelesen; keine Änderung). Der Eintrag wurde vollständig übernommen; Status bleibt **`PENDING_OWNER`**. Die bestehende Empfehlung ist **nicht** durch diesen Review genehmigt oder geändert.

### 1.1 Vollständiger Eintrag (Originalwerte)

```yaml
decisionId: OD-HR-08
title: HR-MOCEF-Vertrag und späteren Export/Import-/Dokument-/Visualisierungs-Scope entscheiden
question: Soll der HR-MOCEF-Vertrag v1 Alpha unpubliziert/Draft bleiben und erst in einer späteren, separat freigegebenen Wave über Veröffentlichung,
  Export-/Import-UI, Feldauswahl/Redaktion, Konfliktlösung und Dokument-/Visualisierungsadapter entschieden werden?
options:
- Draft/unpubliziert belassen; kein Export/Import in Target A; spätere Entscheidung anhand MOCEF-OD-01…OD-06
- Planung für einen lesenden Export in einer späteren Wave beauftragen (ohne Implementierung)
- Vertrag/Export/Import jetzt freigeben (nicht empfohlen; Konflikt-, Redaktions- und Datenschutzregeln fehlen)
recommendation: Draft/unpubliziert belassen; keine Export-/Import-Funktion in Target A; spätere Freigabe nur mit Redaktions-/Feldautorisierung,
  Konfliktregeln und Datenschutzprüfung.
status: PENDING_OWNER
priority: P2
blockingFor:
- Wave E
- HR-DATA-01 export scope
- HR-MOCEF-01 publication
relatedFeatures:
- HR-DATA-01
- HR-MOCEF-01
- HR-DOC-01
- HR-VIZ-01
relatedWaves:
- A
- E
evidence:
- docs/architecture/hr-intelligence/MAYS-HR-MOCEF-EXCHANGE-CONTRACT-V1.md
- docs/architecture/hr-intelligence/MAYS-HR-MOCEF-SCHEMA-REGISTRY-V1.json
```

### 1.2 Unveränderte Einordnung

| Feld | Wert |
| --- | --- |
| Decision ID | `OD-HR-08` |
| Status | **`PENDING_OWNER`** |
| Priorität | `P2` |
| Blockiert | Wave E; `HR-DATA-01 export scope`; `HR-MOCEF-01 publication` |
| Betroffene Features | `HR-DATA-01`, `HR-MOCEF-01`, `HR-DOC-01`, `HR-VIZ-01` |
| Betroffene Waves | A, E |
| Registerkontext | 12 Produktentscheidungen gesamt: 3 `APPROVED`, 9 `PENDING_OWNER` (unverändert) |

**Wichtig:** Die bestehende Empfehlung zu `OD-HR-08` lautet derzeit ausdrücklich „Draft/unpubliziert belassen; keine Export-/Import-Funktion in Target A; spätere Freigabe nur mit Redaktions-/Feldautorisierung, Konfliktregeln und Datenschutzprüfung“. Sie steht damit in Spannung zu einer möglichen späteren Freigabe von W1/W2/W3 (Export/Import). Der Owner muss diesen Scope-Widerspruch vor W1 ausdrücklich auflösen; es gibt keine automatische Ableitung aus `OD-HR-MOCEF-FC-01`.

## 2. Auswirkungen auf HR-MOCEF

| Bereich | Auswirkung von `OD-HR-08` | Konsequenz für Vervollständigung |
| --- | --- | --- |
| HR-MOCEF-Vertrag v1 Alpha | Vertrag/Schema-Registry bleiben Draft/unpubliziert; Veröffentlichung ist eigene spätere Entscheidung | W1 darf den Vertrag weder publizieren noch Format/SchemaVersion ändern; build reuse only |
| Export/Import-UI in Target A | Bestehende Empfehlung sieht keine Export-/Import-Funktion in Target A vor | W1 (Builder, noch ohne UI) und W2/W3 brauchen zuerst explizite Owner-Scope-Entscheidung; keine implizite Ableitung |
| Feldauswahl/Redaktion | Feldauswahl/Redaktion, sensible Inhalte und Platzhalterwerte sind offen | W1 Privacy-Defaults (explizite Auswahl; HR-COM-Platzhalter nur explizit) vorab bestätigen; W2-Vorschau/Redaktion bleibt offen |
| Konflikt-/Stale-Regeln | Konfliktlösung/Import-Semantik fehlen (MOCEF-OD-03) | Nicht Teil von W1; für W3/W4 vorab klären; W1 filtert nur Top-Level-Referenzen/Relationships |
| Dokument-/Visualisierungsadapter | Dokument-/Visualisierungs-Scope ist Teil von `OD-HR-08` | W1 erzeugt keine Dokumente/Diagramme; optional Kontexte werden ausgelassen; P3/Future |
| Wave-Zuordnung | `OD-HR-08` blockiert Wave E, HR-DATA-01-Export-Scope und HR-MOCEF-01-Publikation | W1 gilt als Vorbereitung/Export-Builder; ohne ausdrückliche Scope-Klärung keine W1-Freigabe |

## 3. Offene Vertrags- und Datenschutzfragen (MOCEF-OD-01…06)

Quelle: `docs/architecture/hr-intelligence/MAYS-HR-MOCEF-EXCHANGE-CONTRACT-V1.md` Abschnitt 8; keine Entscheidung wird in diesem Review getroffen.

| Vertragsfrage | Inhalt | Bezug zu OD-HR-08 / FC-01 | Bezug zu W1 |
| --- | --- | --- | --- |
| `OD-01` | Exchange/Workspace strikt tab-session-only halten oder separaten lokalen Store autorisieren? | `OD-HR-05` ist bereits `IN_MEMORY_ONLY_FOR_TARGET_A` (APPROVED); `OD-HR-08` leaves persistence/publication open | W1 ist pur/in-memory; keine Persistenz; keine Storage-Wiederverwendung |
| `OD-02` | Welche der neun Kategorien werden in erster Export-UI exponiert; welche Felder opt-in/redigiert? | Kern des Export-Scopes von `OD-HR-08`; W2-UI betroffen | W1: alle 9 Kategorien auf Vertragsebene selektierbar; keine UI-Vorauswahl; explizite Felder; HR-COM-Platzhalter nur explizit; Redaktion nicht in W1 |
| `OD-03` | Wie werden stale Source-Revisionen, IDs und Step-/Deadline-Referenzen beim Import aufgelöst? | Import-/Konflikt-Teil von `OD-HR-08`, `MOCEF-GAP-03` | Kein Import/Apply in W1; Top-Level-Referenzen werden nur auf Auswahl gefiltert; Content-Referenzen bleiben unverändert (Gap 05) |
| `OD-04` | Welche Dokumentvorlagen zuerst? | Dokument-/Visualisierungs-Scope in `OD-HR-08` | W1 erzeugt keine Dokumente/Vorlagen; `documentContext` wird ausgelassen |
| `OD-05` | Welche tatsächlichen Output-/Transportformate und Kompatibilitätszusagen? | Registrierung/Veröffentlichung/Formatzusage über `OD-HR-08` | W1 nutzt nur vorhandenen v1-Vertrag; existing JSON/Markdown-Serializer bleiben unverändert; keine neue Format-/Transportzusage, keine Publikation; W2 Serializer-Anbindung später |
| `OD-06` | Visualisierungspräsentation und Layout? | Visualisierungs-Scope in `OD-HR-08` | W1 lässt `visualizationContext` aus; kein Renderer |

Zusätzliche, nicht durch `OD-HR-08` gelöste offene Punkte aus der Discovery: `MOCEF-GAP-05` (Validator-Semantik/Querverweise), `MOCEF-GAP-06` (HR-COM-Platzhalter/Redaktion), `MOCEF-GAP-03` (Roundtrip/Apply), `MOCEF-GAP-08` (Dokument/Visualisierung/AI). Diese sind nicht Teil von W1, soweit nicht ausdrücklich in der W1-Spezifikation begrenzt.

## 4. Abhängigkeiten zu `OD-HR-MOCEF-FC-01` und Wellen

| Ebene | Objekt | Status | Abhängigkeit / Folge |
| --- | --- | --- | --- |
| Scope | `OD-HR-08` | `PENDING_OWNER` | Muss vor W1 ausdrücklich geklärt/aktualisiert werden; kein automatischer Widerspruchsschluss |
| Funktionsentscheidung | `OD-HR-MOCEF-FC-01` | `PENDING_OWNER` (Vorlage aus Discovery; nicht im Owner-Register) | Empfohlene Option A; Alternativen B/C/D unverändert; ersetzt `OD-HR-08` nicht |
| W1-Autorisierung | `OD-HR-MOCEF-W1-01` | `PENDING_OWNER` (Vorlage; neu in diesem Readiness-Paket) | Erst nach `OD-HR-08` + `FC-01` + Privacy-Default-Bestätigung; `implementationAuthorized: false` |
| Wellen W2–W5 | Export-UI, Import/Preview, Apply/Roundtrip, Abnahme | `NOT_AUTHORIZED` | Jeweils separate Owner-Freigabe; nicht durch W1-Freigabe abgedeckt |
| Wave W6 | Career-/CV-Storage-Reuse | `FUTURE_DISCOVERY_ONLY` | Nach funktionaler MOCEF-Completion; keine Änderung an CV-Storage |
| In-Memory-Grenze | `OD-HR-05` | `APPROVED` | Bindend für W1 und alle MOCEF-Wellen; keine Persistenz |
| AI-Grenze | `OD-HR-12` | `APPROVED` | Bindend: deterministisch lokal, keine externe AI; `aiTransportContext` inert/ausgelassen in W1 |
| Release/Deployment | `OD-HR-11` | `PENDING_OWNER` | Unabhängig von W1; bleibt für Integration/main/Production unverändert |

### Mögliche Owner-Wege zur Auflösung (nur Vorbereitung; keine Empfehlung außerhalb der FC-01-A-Empfehlung)

1. **`OD-HR-08` ausdrücklich aktualisieren/konkretisieren** auf eine spätere planbare In-Memory-Export-/Import-Strecke im Rahmen der FC-01-Wellen (unter Beibehaltung von Draft/Unpubliziertheit, In-Memory und Privacy-/Konflikt-Gates).
2. **Bei FC-01 Option C** (`KEEP_CONTRACT_AND_PREVIEW_ONLY`) bleibt die bestehende `OD-HR-08`-Empfehlung konsistent; W1 wird nicht autorisiert.
3. **Bei FC-01 Option B** (schmaler Einzelkategorie-Pilot) muss `OD-HR-08` dennoch ausdrücklich den engeren Export-/Import-Scope klären; W1-Spezifikation wäre ggf. auf die gewählte Kategorie zu begrenzen.
4. **Bei FC-01 Option D** bleibt alles bis zur zusätzlichen Contract-/Privacy-Prüfung blockiert; `OD-HR-08` bleibt `PENDING_OWNER`.

Keine dieser Möglichkeiten wird hier entschieden; `HR_OWNER_DECISIONS.json` wird nicht verändert.

## 5. Welche Owner-Freigaben vor W1 erforderlich sind

| Nr. | Freigabe | Aktueller Status | Erforderlich für W1? | Hinweis |
| --- | --- | --- | --- | --- |
| 1 | `OD-HR-08` Scope-Klärung/-Entscheidung | `PENDING_OWNER` | **Ja** | Bestehende Empfehlung begrenzt Target A derzeit auf Draft/Preview; Widerspruch zur Export-Vorbereitung muss ausdrücklich aufgelöst werden. |
| 2 | `OD-HR-MOCEF-FC-01` Entscheidung (A/B/C/D) | `PENDING_OWNER` | **Ja** | Empfehlung A; B/C/D unverändert; keine automatische Freigabe. |
| 3 | `OD-HR-MOCEF-W1-01` separate W1-Autorisierung | `PENDING_OWNER` (Vorlage) | **Ja** | Nur reine Bibliothek/Tests gemäß W1-Spezifikation. |
| 4 | W1-Privacy-Defaults bestätigen | offen (nicht durch OD-HR-08/FC-01 automatisch entschieden) | **Ja** | Keine implizite Dataset-/Feldauswahl; HR-COM-Platzhalter nur explizit; keine Redaktions-/UI-Behauptung in W1. |
| 5 | `OD-HR-05` In-Memory-Grenze | `APPROVED` | bindend, nicht erneut erforderlich | Keine Persistenz/Storage; bereits entschieden. |
| 6 | `OD-HR-12` keine externe AI | `APPROVED` | bindend, nicht erneut erforderlich | Keine AI-/Provider-Aufrufe; bereits entschieden. |
| 7 | `OD-HR-11` Integration/main/Deployment | `PENDING_OWNER` | Nein für W1 | W1 ist Docs-/Library-Arbeit ohne Deployment; bleibt unverändert. |
| 8 | Formale Wave-B-/R05-/Acceptance-Freigaben | unverändert | Nein für W1 | Werden durch W1 nicht berührt; MC-01–MC-18 bleiben `NOT_RUN`. |

## 6. Ergebnis

`OD_HR_08_REVIEW_COMPLETE` · `OD_HR_08: PENDING_OWNER` · keine Entscheidung geändert · keine Owner-Genehmigung erteilt. Nächster Schritt: `OWNER_DECISION_ON_OD_HR_08_AND_MOCEF_PHASED_COMPLETION`.
