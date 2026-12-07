# MOCEF — Inkrementelles Update (synthetisch)

**KI-Auftrag:** Nur die Wiedervorlage ändern; target und expectedVersion unverändert übernehmen. Keine Statusänderung, kein Versand.

## Maschinendaten

```json
{
  "format": "mays.application-exchange",
  "schemaVersion": 1,
  "kind": "changes",
  "documentId": "example-incremental-update-01",
  "generatedAt": "2026-12-07T09:00:00Z",
  "language": "de",
  "producer": { "kind": "ai", "name": "synthetic-update" },
  "exportScope": "changes_only",
  "snapshot": [
    { "applicationId": "synthetic-app-301", "version": 4, "job": { "jobId": "synthetic-job-301", "title": "Java Engineer (synthetisch)", "companyName": "Synthetik AG", "location": ["Berlin"], "source": ["manual"], "jobOrigin": "manual" }, "status": "feedback" }
  ],
  "operations": [
    { "operationId": "example-update-301", "op": "update", "target": { "storage": "session", "id": "synthetic-app-301" }, "expectedVersion": 4, "changes": { "followUp": { "dueOn": "2026-12-21", "status": "open", "note": "Synthetische Wiedervorlage nach Rückmeldung." } } }
  ],
  "extensions": {}
}
```
