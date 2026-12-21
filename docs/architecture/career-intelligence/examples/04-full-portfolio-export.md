# MOCEF — Vollständiger Bestandsexport (synthetisch, autorisierter Ausschnitt)

**Hinweis:** Dies ist ein synthetischer, selektiver Export (`kind: "portfolio"`). Kontaktdaten, CV-Rohdaten und Tokens sind ausgeschlossen. Keine Schreiboperation; Portfolio-Snapshots sind schreibgeschützt. Für Änderungen muss daraus ein neues gültiges `kind: "changes"`-Dokument erzeugt werden.

## Maschinendaten

```json
{
  "format": "mays.application-exchange",
  "schemaVersion": 1,
  "kind": "portfolio",
  "documentId": "example-full-portfolio-01",
  "generatedAt": "2026-12-07T09:00:00Z",
  "language": "de",
  "producer": { "kind": "jobsearch", "name": "synthetic-export" },
  "exportScope": "selected_fields",
  "snapshot": [
    { "applicationId": "synthetic-app-201", "version": 2, "job": { "jobId": "synthetic-job-201", "title": "Java Engineer (synthetisch)", "companyName": "Synthetik AG", "location": ["Berlin"], "source": ["arbeitnow"], "originalUrl": "https://example.org/jobs/synthetic-job-201", "jobOrigin": "source" }, "status": "submitted", "applicationDate": "2026-12-01T09:00:00Z", "followUp": { "dueOn": "2026-12-15", "status": "open" } },
    { "applicationId": "synthetic-app-202", "version": 1, "job": { "jobId": "synthetic-job-202", "title": "Cloud Engineer (synthetisch)", "companyName": "Synthetik GmbH", "location": ["Hamburg"], "source": ["manual"], "jobOrigin": "manual" }, "status": "draft", "documents": { "documentStatus": "draft", "coverLetterVersions": [] } }
  ],
  "operations": [],
  "extensions": {}
}
```
