# HR Wave B — Competency Implications

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` / `WAVE-B-DISCOVERY` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `docs/hr/product-roadmap-01` @ `c7a44cdcd532e65c47dfade66eeb41479341244e` |
| Kompetenzquelle | [`HR_COMPETENCY_MAPPING_REPORT.md`](../competency-mapping/HR_COMPETENCY_MAPPING_REPORT.md) — `COMPLETE_VERIFIED` |
| Wave B | `PLANNING_APPROVED_IMPLEMENTATION_NOT_AUTHORIZED` (`OD-HR-WAVE-B-SCOPE-01` Scope-Planung `APPROVED`; Implementierung `NOT_AUTHORIZED`; Acceptance `NOT_STARTED`) |

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-WAVE-B-SCOPE-01` (`WAVE_B_SCOPE_PLANNING`, `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `APPROVED`) bestätigt vier Planungs-/Evidenzaktionen (`WB-OD-03`, `WB-OD-04`, `WB-OD-05`, `WB-OD-07`; `implementationAuthorized: false`). Aktueller Status: `WAVE_B_DISCOVERY: COMPLETE`, `WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`, `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`, `WAVE_B_ACCEPTANCE: NOT_STARTED`, `AC_TOTAL: 12 / AC_PASS: 0 / AC_FAIL: 0 / AC_NOT_STARTED: 12`, `SCREENREADER_TEST: NOT_RUN`; zwölf Produktentscheidungen unverändert `3 APPROVED / 9 PENDING_OWNER`. Historische Discovery-/Proposal-Snapshots unten bleiben erhalten; aktuelle Entscheidung siehe [`owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md`](owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md).

## 1. Kernfolgerungen aus dem Kompetenzmapping

- **30 Kompetenzen klassifiziert:** 23 primär menschliche Kompetenzen ohne Softwareeigenschaft; 3 außerhalb Target A (`HC-10`, `HC-20`, `HC-30`); 4 mit Dokumentationsklärungsbedarf (`HC-04`, `HC-19`, `HC-26`, `HC-29`).
- **Feature-Mapping:** 69 Zuordnungszeilen; nur 2 direkte Workflow-Unterstützungen (Kommunikationsvorlagen für HC-01; Prozess-Dashboard für HC-04), 42 indirekte, 17 konzeptionelle, 8 `NO_CURRENT_SUPPORT`; **0 `NOT_VERIFIED`**.
- **Mensch bleibt verantwortlich:** Keine Funktion „besitzt“ Empathie, emotionale Intelligenz, Coaching-, Führungs-, Konflikt- oder Netzwerkfähigkeit. Die Anwendung dieser Kompetenzen bleibt beim Menschen.
- **Keine automatische Produktableitung:** Aus menschlichen Kompetenzen entstehen keine neuen Features, keine automatische Entscheidung, keine Bewertung, keine externe AI, keine Persistenz.
- **KI-Grenzen:** Keine externe AI, kein Prompting, keine KI-Updates, keine automatisierte Rangliste/Auswahl; `HC-26`/`HC-27`/`HC-29` werden nur indirekt durch transparente Safety-/Daten-/Nutzerkontrollfunktionen berührt.

## 2. Implikationen für Wave B (UX, Verständlichkeit, menschliche Kontrolle)

| Kompetenzbezug | Vorhandener Ansatz in Target A | Wave-B-Prüfbedarf (nur Planung) | Keine Autorisierung |
| --- | --- | --- | --- |
| `HC-01` Kommunikation | Vorlagen, Platzhaltervalidierung, Vorschau, lokales Kopieren; kein Versand | Klarheit: Vorlage ist Entwurf; menschliche Prüfung und Versandentscheidung bleiben beim Nutzer | Kein Versand/E-Mail/CRM |
| `HC-02` Aktives Zuhören, `HC-03` Coaching, `HC-08` Emotionale Intelligenz, `HC-09` Empathie | Keine Softwareeigenschaft; ggf. konzeptionelle Nähe in Interviewvorbereitung/Kommunikationsvorlagen | Keine Simulation von Empathie/EQ/Coaching; Grenzen in UI/Doku klar benennen | Keine „Empathie-/Coaching-KI“ |
| `HC-04` Datenanalyse/Berichtswesen, `HC-27` Datenkompetenz | Lokale Prozesskennzahlen, Quellen/Basis, Read-only-Datenvorschau | Konsistenz von Basis-/Unsicherheitsangaben prüfen (`COMP-GAP-A01`); keine People-Analytics-Behauptung | Keine Datenbank/Import/Export/People-Analytics-Engine |
| `HC-06` DEI, `HC-26` Ethische KI | Deterministische Safety-/Requirements-Hinweise, die sensible Kriterien sichtbar machen | Klare Abgrenzung: Hinweis ist keine vollständige Diskriminierungs-/Rechtsprüfung; keine Bias-/Fairness-Zertifizierung | Keine Rechtskonformitätsbehauptung |
| `HC-11` Veränderungsmanagement, `HC-13` Strategische Planung, `HC-14` Management, `HC-15` Führung, `HC-16` Projektmanagement, `HC-18` Einflussnahme | Prozess-/Approval-/Deadline-/Dashboard-Hilfen als Denkhilfen | Verständlichkeit: Analyse ist Vorbereitung; keine Ausführung, keine Führung/Bewertung, keine Budget-/Projektsteuerung | Keine Workflow-Engine/HRIS |
| `HC-19` Vertraulichkeit | Lokale In-Memory-/No-AI-/No-Send-Grenzen; Platzhalterwerte nicht in Suche; Read-only-Datenvorschau | Grenzen sichtbar: lokale Schutzmaßnahmen garantieren keine menschliche Vertraulichkeit/Rechtskonformität | Keine Sicherheits-/Compliance-Zertifizierung |
| `HC-21` Entscheidungsfindung, `HC-23` Problemlösung, `HC-29` Menschenzentrierte Gestaltung | Explizite Bestätigungen, editierbare Entwürfe, Quellen, Originalerhalt, menschliche Kontrolle | Erklärbarkeit/Unsicherheiten konsistent sichtbar machen; Korrekturwege und menschliche Letztentscheidung stärken; keine Automatisierung | Keine automatische Entscheidung/Rangliste |
| `HC-25` Technische KI, `HC-28` KI-Updates, `HC-30` Prompt-Erstellung | Keine Produktfunktion; nur inerte MOCEF-Metadaten; externe AI verboten | Klare Dokumentation: keine externe AI, keine Prompt-Funktion, keine KI-Modelle im Produkt | Keine AI-Integration/Prompts/Provider |

## 3. Wave-B-Leitlinien

1. **Verständlichkeit vor Funktionsumfang:** Bestehende Analysen als deterministische Vorbereitungshilfen erklären; Unsicherheiten, Quellen und Grenzen sichtbar halten.
2. **Menschliche Letztentscheidung:** Keine automatische Personenbewertung, Rangliste, Auswahl, Freigabe oder Kommunikation.
3. **Keine Kompetenzsimulation:** Keine Behauptung, Software ersetze Empathie, Coaching, Führung, Konfliktmanagement, Netzwerken oder ethische Urteilskraft.
4. **Sensible Inhalte:** Freitext kann personenbezogene/sensible Daten enthalten; lokale Hinweise beibehalten; keine externe Übertragung.
5. **Deterministische Transparenz:** Keine undurchsichtigen Scores; Quellen-/Basisangaben und explizite Nutzerbestätigung beibehalten.
6. **Keine automatische Wave-B-Implementierung:** Jede Änderung an Text/UI/Verhalten benötigt separate Owner-Freigabe und Verifikation.

## 4. Ergebnis

Das Kompetenzmapping stützt die Wave-B-Prioritäten **Verständlichkeit, menschliche Kontrolle, Erklärbarkeit, sichtbare Unsicherheiten, Korrekturmöglichkeiten und sensible Inhalte** — ohne neue Produktfunktionen abzuleiten. **Wave B bleibt `PLANNED_NOT_AUTHORIZED`**, Acceptance `NOT_STARTED`, manueller Screenreader `NOT_RUN`.
