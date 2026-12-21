# MOCEF — Inkrementelles Update (synthetisch)

**KI-Auftrag:** Nur die Wiedervorlage in einem gültigen `kind: "changes"`-Dokument (`exportScope: "changes_only"`) ändern; vorhandenes `target` (storage und applicationId als id) und `expectedVersion` aus dem Snapshot unverändert übernehmen, niemals IDs oder Versionen erfinden. Der `snapshot` ist schreibgeschützter Lesekontext (applicationId/version) und keine Schreib- oder Löschanweisung; nur `operations` sind Schreibabsicht. Keine Statusänderung, keine Löschung aus fehlenden Feldern, kein Versand, keine automatische Übernahme. Gib genau einen JSON-Codeblock zurück.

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
