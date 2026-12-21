# MOCEF — Fristen, Wiedervorlage und Interviewtermin (synthetisch)

**KI-Auftrag:** Drei getrennte Zeitkonzepte in einem gültigen `kind: "changes"`-Dokument verwenden: externe Bewerbungsfrist als Planungs-Extension, interne Wiedervorlage als followUp, Interviewtermin als history.scheduledAt. Der `snapshot` ist schreibgeschützter Lesekontext (applicationId/version) und keine Schreib- oder Löschanweisung; nur `operations` sind Schreibabsicht. Keine Vermischung, keine erfundenen IDs/Versionen, keine Löschung, keine automatische Übernahme. Gib genau einen JSON-Codeblock zurück.

## Maschinendaten

```json
{
  "format": "mays.application-exchange",
  "schemaVersion": 1,
  "kind": "changes",
  "documentId": "example-deadlines-01",
  "generatedAt": "2026-12-07T09:00:00Z",
  "language": "de",
  "producer": { "kind": "ai", "name": "synthetic-planning" },
  "exportScope": "changes_only",
  "snapshot": [
    { "applicationId": "synthetic-app-501", "version": 5, "job": { "jobId": "synthetic-job-501", "title": "Platform Engineer (synthetisch)", "companyName": "Synthetik AG", "location": ["Berlin"], "source": ["manual"], "jobOrigin": "manual" }, "status": "submitted", "followUp": { "dueOn": "2026-12-14", "status": "open" } }
  ],
  "operations": [
    { "operationId": "planning-followup-501", "op": "set_follow_up", "target": { "storage": "session", "id": "synthetic-app-501" }, "expectedVersion": 5, "followUp": { "dueOn": "2026-12-16", "status": "open", "note": "Interne Wiedervorlage." } },
    { "operationId": "planning-interview-501", "op": "append_history", "target": { "storage": "session", "id": "synthetic-app-501" }, "expectedVersion": 6, "event": { "kind": "interview", "id": "synthetic-interview-501", "at": "2026-12-08T09:00:00Z", "scheduledAt": "2026-12-12T10:00:00Z", "note": "Synthetischer Interviewtermin." } }
  ],
  "extensions": { "mays.planning": { "applicationDeadline": "2026-12-20", "verification": "user_review_required", "source": "synthetische Stellenanzeige" } }
}
```
