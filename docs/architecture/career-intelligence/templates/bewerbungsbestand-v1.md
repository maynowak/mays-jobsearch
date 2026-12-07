# MOCEF — Bewerbungsbestand und Änderungsvorschläge (v1, synthetisch)

> **Status:** Architektur-Template, kein produktiver Import. Der Snapshot ist ein unveränderter Lesestand, keine Schreibanweisung. Nur synthetische Daten; keine realen Personen, Kontaktdaten oder Geheimnisse.

**KI-Auftrag:** Behandle `snapshot` ausschließlich als Lesestand. Ergänze nur `operations`. Aktualisiere bestehende Datensätze nur mit unverändertem `target` und `expectedVersion`. Fehlende Felder bleiben unverändert. Kein Löschen, kein Versand, keine Statusänderung ohne ausdrückliche Bestätigung. `followUp.dueOn` ist die interne Wiedervorlage; `applicationDeadline` ist eine separate vorgeschlagene Frist; Interviewtermine gehören in `append_history.event.scheduledAt`. Gib genau einen JSON-Codeblock zurück.

## Maschinendaten

```json
{
  "format": "mays.application-exchange",
  "schemaVersion": 1,
  "kind": "portfolio",
  "documentId": "synthetic-portfolio-01",
  "generatedAt": "2026-12-07T09:00:00Z",
  "language": "de",
  "producer": { "kind": "jobsearch", "name": "synthetic-export" },
  "exportScope": "selected_fields",
  "snapshot": [
    {
      "applicationId": "synthetic-app-01",
      "version": 3,
      "job": {
        "jobId": "synthetic-job-01",
        "title": "Java Engineer (synthetisch)",
        "companyName": "Muster AG (synthetisch)",
        "location": ["Mainz"],
        "source": ["arbeitnow"],
        "originalUrl": "https://example.org/jobs/synthetic-job-01",
        "jobOrigin": "source"
      },
      "status": "submitted",
      "applicationDate": "2026-12-04T10:00:00Z",
      "followUp": {
        "dueOn": "2026-12-14",
        "status": "open",
        "note": "Synthetische Rückmeldung prüfen."
      }
    }
  ],
  "operations": [],
  "extensions": {}
}
```
