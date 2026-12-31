# HR AI Competency Boundaries

| Feld | Wert |
| --- | --- |
| Task ID | `HR-COMPETENCY-MAPPING-01` |
| Quellen | Alana Fallis (2026), Teil B „6 HR-Fähigkeiten für das KI-Zeitalter“ (PDF S. 11–14) |
| Produktgrenzen | `EXTERNAL_AI_INTEGRATION: NOT_AUTHORIZED`; `AUTOMATED_CANDIDATE_RANKING: NOT_AUTHORIZED`; `AUTOMATED_HIRING_DECISIONS: NOT_AUTHORIZED`; `HR_DATA_PERSISTENCE: NOT_AUTHORIZED` |
| Externe AI | keine Aufrufe, keine zusätzlichen Kosten; `OD-HR-12` APPROVED (`external_ai_calls: false`, `additional_ai_billing: false`) |

> **Kernaussage:** Die sechs KI-bezogenen HR-Kompetenzen sind menschliche Fähigkeiten. Mays HR führt in Target A keine externe KI aus, automatsiert keine Bewertung/Rangliste/Auswahl und speichert keine HR-Daten. Deterministische Analysen sind transparente, wiederholbare Regelanwendungen mit menschlicher Letztentscheidung; sie sind keine KI-Modelle und keine Rechtskonformitätsgarantie.

## 1. Einordnung HC-25 bis HC-30

| ID | Kompetenz | Menschliche Kompetenz (Quelle) | Produktbezug in Target A | Grenze / Nicht-Autorisierung |
| --- | --- | --- | --- | --- |
| `HC-25` | **Technische KI-Aspekte verstehen** | Keine KI-Schulungs-/Technikfunktion; nur inerte aiTransportContext-Metadaten (DOCUMENTED_ONLY). | Keine externe AI, keine Provider-Anbindung, keine KI-Modelle im Produkt. |
| `HC-26` | **Ethische KI** | Safety-/Requirements-Warnungen machen sensible Kriterien transparent und unterstützen Fairnessbewusstsein; keine ethische KI-Prüfung. | Keine Bias-/Ethik-Engine, keine Rechtskonformitätsbehauptung, keine KI-Entscheidungen. |
| `HC-27` | **Datenkompetenz** | Lokale Kennzahlen/Prozessdaten und Read-only-Datenvorschau unterstützen Datenreflexion. | Kein People-Analytics-System, keine Datenbank, kein Import/Export, keine externen Daten. |
| `HC-28` | **KI-Updates und Nachrichten** | Keine Funktion; kein News-/Feed-Adapter. | Keine automatischen Updates, keine externen Abfragen, keine Kosten. |
| `HC-29` | **Menschenzentrierte Gestaltung** | Editierbare Entwürfe, explizite Bestätigungsdialoge, Erhalt von Originalen, lokale Kontrolle und sichtbare Quellen/Grenzen unterstützen menschzentrierte Nutzung. | Keine vollständige Human-Centered-Design-/Usability-Zertifizierung; offene A11y-Restpunkte bleiben offen. |
| `HC-30` | **Erstellung von Eingabeaufforderungen** | Textvorlagen mit Platzhaltern sind parametrisierte Templates, keine generative KI-Prompts. | Keine Prompt-Funktion, keine generative KI, keine externen AI-Aufrufe. |

## 2. Verbindliche Grenzen

- **Transparenz:** Deterministische Analysen sind reproduzierbar und quellbezogen; Ergebnisse sind als heuristisch/potenziell/geschätzt zu kennzeichnen, wo zutreffend (z. B. Redundanz, Approval, Deadline, Dashboard).
- **Menschliche Entscheidungsverantwortung:** Keine automatische Bewertung, Rangliste, Auswahl oder Empfehlung über Personen; der Mensch prüft und entscheidet.
- **Sensible HR-Daten:** Keine Persistenz oder externe Übertragung; Freitext kann dennoch sensible/personenbezogene Daten enthalten; lokale Hinweise und Datenminimierung beibehalten.
- **Vertraulichkeit:** Keine Softwaregarantie für menschliche Vertraulichkeit; lokale UI-/In-Memory-Schutzmaßnahmen sind unterstützend, keine Zertifizierung.
- **Fairness/Diskriminierung:** Safety-Regeln blockieren bestimmte sensible Muster fail-closed; keine vollständige Diskriminierungs- oder Rechtsprüfung, keine Rechtsberatung.
- **Prompt-Kompetenz:** Nicht Produktfunktion in Target A; keine externe AI-Integration, keine Eingabeaufforderungs-Verarbeitung durch Modelle, keine automatischen Kosten.
- **Menschenzentrierte UX:** Explizite Bestätigung, Editierbarkeit, lokale Kontrolle und transparente Quellen sind vorhanden; Wave-B-Prüfung (F05, Back-to-Top/Demo-Reset, manueller Screenreader) bleibt offen.
- **Keine Rechtskonformitätsbehauptung:** Die Kompetenzanalyse und Produktgrenzen ersetzen keine Rechts-/Datenschutzprüfung; R05 bleibt unabhängig und offen.
