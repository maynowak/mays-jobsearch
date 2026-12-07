# MOCEF — Einzelbewerbung (synthetisch)

**KI-Auftrag:** Eine neue Bewerbung als Entwurf vorbereiten; keine Firma, Qualifikation oder Frist erfinden. Kein Versand.

## Maschinendaten

```json
{
  "format": "mays.application-exchange",
  "schemaVersion": 1,
  "kind": "changes",
  "documentId": "example-single-application-01",
  "generatedAt": "2026-12-07T09:00:00Z",
  "language": "de",
  "producer": { "kind": "ai", "name": "synthetic-single" },
  "exportScope": "changes_only",
  "snapshot": [],
  "operations": [
    {
      "operationId": "example-create-single-01",
      "op": "create",
      "input": {
        "job": {
          "jobId": "synthetic-job-001",
          "title": "Cloud Engineer (synthetisch)",
          "companyName": "Beispiel GmbH (synthetisch)",
          "location": ["Darmstadt"],
          "source": ["manual"],
          "jobOrigin": "manual"
        },
        "applicationChannel": "portal",
        "documents": { "coverLetterDraft": "Synthetischer Entwurf aus bestätigten Fakten.", "documentStatus": "draft" },
        "followUp": { "dueOn": "2026-12-18", "status": "open", "note": "Synthetische Wiedervorlage." }
      }
    }
  ],
  "extensions": {}
}
```
