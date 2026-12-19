# MOCEF — Versionskonflikt (synthetisch)

**Hinweis:** Konfliktbericht, keine Schreiboperation. Der Import darf nichts anwenden; der Bericht ist schreibgeschützt und wird nie automatisch übernommen.

## Maschinendaten

```json
{
  "format": "mays.application-exchange",
  "schemaVersion": 1,
  "kind": "conflict",
  "documentId": "example-conflict-01",
  "generatedAt": "2026-12-07T09:00:00Z",
  "language": "de",
  "producer": { "kind": "jobsearch", "name": "synthetic-conflict-preview" },
  "exportScope": "conflict_report",
  "snapshot": [],
  "operations": [],
  "conflict": { "target": { "storage": "session", "id": "synthetic-app-401" }, "expectedVersion": 3, "actualVersion": 4, "operationId": "example-update-401", "safeReason": "Application changed since export" },
  "extensions": {}
}
```
