# MOCEF — Massenimport (synthetisch)

**KI-Auftrag:** Drei neue Entwürfe als gültiges `kind: "changes"`-Dokument (`exportScope: "changes_only"`, `snapshot: []` oder schreibgeschützter Lesekontext) aus synthetischen Fakten erzeugen; keine Serien-IDs, keine erfundenen Versionen oder Ziele, keine Statusänderung an bestehenden Datensätzen, keine Löschung, keine automatische Übernahme. Gib genau einen JSON-Codeblock zurück.

## Maschinendaten

```json
{
  "format": "mays.application-exchange",
  "schemaVersion": 1,
  "kind": "changes",
  "documentId": "example-bulk-import-01",
  "generatedAt": "2026-12-07T09:00:00Z",
  "language": "de",
  "producer": { "kind": "ai", "name": "synthetic-bulk" },
  "exportScope": "changes_only",
  "snapshot": [],
  "operations": [
    { "operationId": "bulk-create-01", "op": "create", "input": { "job": { "jobId": "synthetic-job-101", "title": "Java Engineer (synthetisch)", "companyName": "Synthetik AG", "location": ["Berlin"], "source": ["manual"], "jobOrigin": "manual" }, "notes": "Synthetischer Entwurf." } },
    { "operationId": "bulk-create-02", "op": "create", "input": { "job": { "jobId": "synthetic-job-102", "title": "Data Engineer (synthetisch)", "companyName": "Synthetik GmbH", "location": ["Hamburg"], "source": ["manual"], "jobOrigin": "manual" }, "notes": "Synthetischer Entwurf." } },
    { "operationId": "bulk-create-03", "op": "create", "input": { "job": { "jobId": "synthetic-job-103", "title": "DevOps Engineer (synthetisch)", "companyName": "Synthetik e.V.", "location": ["München"], "source": ["manual"], "jobOrigin": "manual" }, "notes": "Synthetischer Entwurf." } }
  ],
  "extensions": {}
}
```
