# MOCEF W3 Owner Decision Proposal

> **W3 Readiness Authorization (2026-12-31):** `M-HR-MOCEF-W3-READINESS-01` — `DOCS_ONLY_DISCOVERY_AND_PLANNING`; `W3_READINESS: AUTHORIZED`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`. **Alle fünf Entscheidungen sind `PENDING_OWNER`; keine automatische Freigabe.**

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
| Contract | `mays.hr-workspace-exchange` v1 Alpha — `DRAFT_UNPUBLISHED` |

Die fünf Entscheidungen sind **separate W3-Entscheidungen außerhalb der 12 ursprünglichen Produktentscheidungen**; diese bleiben unverändert **4 APPROVED / 8 PENDING_OWNER**. Historische W1-/W2-Entscheidungen und `MOCEF-GAP-05` bleiben erhalten.

## 1. OD-HR-MOCEF-W3-01 — W3 Implementation Scope

- **Status:** `PENDING_OWNER`
- **Frage:** Wird W3 ausschließlich als lokale Dateiauswahl, inhaltsbasierte Erkennung, Parsing, Vertragsvalidierung und sichere Read-only-Importvorschau genehmigt — ohne jede Übernahme/Apply/Konfliktauflösung?
- **Optionen:**
  1. `APPROVE_W3_READONLY_IMPORT_SCOPE` — nur Read-only-Preview; W4 bleibt separat und nicht autorisiert.
  2. `APPROVE_W3_PLUS_EXPLICIT_DISABLED_W4_PLACEHOLDER` — gleicher Scope, zusätzlich statischer, klar deaktivierter W4-Hinweis ohne Funktion.
  3. `REJECT_OR_DEFER_W3_SCOPE` — keine W3-Implementierung.
- **Empfehlung:** Option 1 (reine Read-only-Importvorschau; kein W4-Button, keine Apply-Funktion). **Keine Implementierung ohne separate Ausführungsdirektive.**
- **Abhängigkeiten:** W3-AC-01..24, OD-HR-MOCEF-W3-02..05.

## 2. OD-HR-MOCEF-W3-02 — Semantic Reference Integrity (`MOCEF-GAP-05`)

- **Status:** `PENDING_OWNER`
- **Frage:** Welche Semantik-/Referenzprüfung gilt für W3 bei offenem `MOCEF-GAP-05`, und wie wird sie von W4-Apply getrennt?
- **Optionen:**
  - **A — Warning only:** bekannte Content-Referenzlücken nur anzeigen (W2-OPTION_A-Stil), keine Vollständigkeitsbehauptung; niedrigste Eingriffstiefe, aber schwache Integritätsaussage.
  - **B — Strict import-preview validation:** definierte Referenz-/ID-Regeln strikt als `INVALID` behandeln; hohe Sicherheit, erfordert Taxonomie/Regeln und kann W2-Teilpakete als ungültig markieren.
  - **C — Limited import policy:** eindeutig V3-validierte Referenzen als `VALID`; bekannte, nicht abgedeckte Content-Referenzen als `WARNING`/`NOT_FULLY_VERIFIED`; keine vollständige Integritätsbehauptung; W4 bleibt bis separater Härtung blockiert.
  - **D — Separate reference-hardening wave:** W3-Implementierung pausiert bis gesonderte semantische Klärung/Härtung; maximal sicher, verzögert W3.
- **Empfehlung:** **Option C für W3-Read-only-Preview** (transparent, W2-kompatibel, keine falsche Integrität); W4-Apply bleibt unabhängig davon blockiert, bis separate Härtung/Policy (B oder D) beschlossen ist. Keine automatische Vertrags-/Validator-/Builderänderung; `MOCEF-GAP-05` bleibt offen.
- **Muss entscheiden:** Zieltaxonomie, Umgang mit `HR-INT`/`HR-REQ`/`HR-APP`/`HR-DEAD`/`HR-COM`/`HR-REP`-Referenzen, W4-Gate.

## 3. OD-HR-MOCEF-W3-03 — File Safety & Resource Limits

- **Status:** `PENDING_OWNER`
- **Frage:** Welche verbindlichen Datei-/Encoding-/Größen-/Extension-Regeln gelten für lokale W3-Dateien?
- **Vorschlag/Optionen:**
  1. **Empfohlen:** Raw- und decoded UTF-8-Limit `1 MiB` (`HR_MOCEF_MAX_BYTES`), strikte UTF-8-Dekodierung (`TextDecoder(..., {fatal:true})`), einmalige BOM-Normalisierung, `.json`/`.md` nur als Picker-Hinweis/Content autoritativ, sichere DE/EN-Fehler, keine Dateinamen-/HTML-Ausführung, vorhandene Vertragslimits (250/500/500/50k/Depth 32) unverändert.
  2. Strenge Endungs-/MIME-Pflicht zusätzlich zur Inhaltsprüfung (kann korrekt benannte/falsch benannte Dateien ablehnen).
  3. Andere Limit-/BOM-/Encoding-Regel (explizit zu dokumentieren).
- **Empfehlung:** Option 1; keine Änderung der bestehenden Vertrags-/Parserlimits; kein Upload/Storage/Netzwerk; `Prototype-/Key-Sonderfälle` in W3-Sicherheitsprüfung verifizieren.

## 4. OD-HR-MOCEF-W3-04 — Preview Privacy & State Lifecycle

- **Status:** `PENDING_OWNER`
- **Frage:** Wie lange bleibt der W3-Import-State (Datei, Text, Preview) im Browser-Tab erhalten und wann wird er gelöscht?
- **Optionen:**
  1. **Empfohlen:** Strikt flüchtig; Import-State löschen beim Verlassen des HR-Datenaustauschmoduls, Career↔HR-Wechsel, Identitätswechsel, Demo-Reset, neuer Datei/Abbruch (read epoch) und Schließen; keine automatische Wiederherstellung; keine Persistenz.
  2. Import-State nur verbergen, beim Zurückkehren im selben Tab wieder anzeigen (weniger Datenverlust, aber sensibler Inhalt bleibt länger im Speicher).
  3. Andere Lebensdauer (explizit zu dokumentieren).
- **Empfehlung:** Option 1; keine Speicherung von Importinhalten in `localStorage`/`sessionStorage`/IndexedDB/URL/Clipboard/Backend; keine Wiederverwendung über Workspace-Grenzen; keine HR-Draft-Mutation.

## 5. OD-HR-MOCEF-W3-05 — Invalid Document Handling

- **Status:** `PENDING_OWNER`
- **Frage:** Wie werden syntaktisch gültige, aber vertragswidrige oder semantisch unvollständige Dokumente in der Vorschau behandelt?
- **Optionen:**
  1. **Empfohlen (fail-closed):** V1/V2/V3-Fehler → keine Dokumentinhaltsvorschau, sichere lokalisierte Fehlermeldung (Code/ggf. unkritischer Pfad), keine HR-Datenänderung; V4-Warnungen/`NOT_FULLY_VERIFIED` → read-only Preview mit klarer Kennzeichnung, kein Apply; kein Download.
  2. Teilweise technische Vorschau trotz V3-Fehler (nur klar als ungültig markiert, keine Inhalte als gültig); höheres Missverständnis-/Expositionsrisiko.
  3. Strikte V4-Blockade gemäß Option B/D (kann mit OD-HR-MOCEF-W3-02 kombiniert werden).
- **Empfehlung:** Option 1 in Kombination mit OD-HR-MOCEF-W3-02 Option C; keine irreführende Erfolgsanzeige, keine automatische Übernahme, keine Rohdaten in Fehlern/Logs.

## 6. Zusammenfassung

```yaml
proposedDecisions:
  - decisionId: OD-HR-MOCEF-W3-01
    status: PENDING_OWNER
  - decisionId: OD-HR-MOCEF-W3-02
    status: PENDING_OWNER
  - decisionId: OD-HR-MOCEF-W3-03
    status: PENDING_OWNER
  - decisionId: OD-HR-MOCEF-W3-04
    status: PENDING_OWNER
  - decisionId: OD-HR-MOCEF-W3-05
    status: PENDING_OWNER
productDecisionsUnchanged: { total: 12, approved: 4, pending: 8 }
w3Implementation: NOT_AUTHORIZED
w3Readiness: AUTHORIZED
mocefGap05: OPEN
nextAction: OWNER_REVIEW_OF_W3_READINESS_AND_SEMANTIC_REFERENCE_POLICY
```

**Status:** `W3_OWNER_DECISIONS_PREPARED` — alle fünf `PENDING_OWNER`; keine automatische W3-Implementierung oder Vertragsänderung.
