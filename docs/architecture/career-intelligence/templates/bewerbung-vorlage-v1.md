# MOCEF — Neue Bewerbung (v1, synthetische Vorlage)

> **Status:** Architektur-Template, kein produktiver Import. Nur synthetische Daten. Externe KI erzeugt einen prüfbaren Entwurf; die Anwendung sendet nichts und ändert nichts automatisch.

**KI-Auftrag:** Diese Vorlage ist eine gültige `kind: "changes"`-Autorenvorlage (`exportScope: "changes_only"`). Passe ausschließlich `operations` mit einer `create`-Operation an und behalte `kind: "changes"`, `exportScope: "changes_only"` und `snapshot: []` für dieses Create-Beispiel bei (ein nichtleerer `snapshot` wäre nur schreibgeschützter Lesekontext, nie Schreib- oder Löschanweisung). Erfinde keine Firma, Person, Qualifikation, Frist, Gehaltsangabe, ID, Version oder Quelle. Der Import erzeugt IDs, Status, Version und Zeitstempel. Die Bewerbung startet als Entwurf; keine automatische Übernahme. `applicationDeadline` ist eine vorgeschlagene externe Frist und keine Wiedervorlage; `followUp.dueOn` ist die interne Wiedervorlage; ein Interviewtermin gehört ausschließlich in `append_history.event.scheduledAt`. Gib genau einen JSON-Codeblock zurück.

## Maschinendaten

```json
{
  "format": "mays.application-exchange",
  "schemaVersion": 1,
  "kind": "changes",
  "documentId": "synthetic-new-application-01",
  "generatedAt": "2026-12-07T09:00:00Z",
  "language": "de",
  "producer": { "kind": "ai", "name": "synthetic-template" },
  "exportScope": "changes_only",
  "snapshot": [],
  "operations": [
    {
      "operationId": "synthetic-create-01",
      "op": "create",
      "input": {
        "job": {
          "jobId": "synthetic-manual-job-01",
          "title": "Cloud Engineer (synthetisch)",
          "companyName": "Beispiel GmbH (synthetisch)",
          "location": ["Darmstadt"],
          "source": ["manual"],
          "jobOrigin": "manual"
        },
        "applicationChannel": "portal",
        "documents": {
          "coverLetterDraft": "Synthetischer Anschreiben-Entwurf ausschließlich aus bestätigten Beispiel-Fakten.",
          "documentStatus": "draft"
        },
        "notes": "Synthetische Notiz: Unterlagen prüfen.",
        "salary": {
          "expectation": { "amount": 65000, "currency": "EUR", "period": "year" }
        },
        "followUp": {
          "dueOn": "2026-12-18",
          "status": "open",
          "note": "Synthetische Wiedervorlage."
        }
      },
      "planning": {
        "applicationDeadline": "2026-12-20",
        "source": "Synthetische Beispielanzeige",
        "verification": "user_review_required"
      }
    }
  ],
  "extensions": {}
}
```
