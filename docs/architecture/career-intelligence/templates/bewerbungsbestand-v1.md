# MOCEF — Bewerbungsbestand und Änderungsvorschläge (v1, synthetisch)

> **Status:** Architektur-Template, kein produktiver Import. Der Snapshot ist ein unveränderter Lesestand, keine Schreibanweisung (`kind: "portfolio"`, `operations: []`). Nur synthetische Daten; keine realen Personen, Kontaktdaten oder Geheimnisse.

**KI-Auftrag:** Behandle diesen `portfolio`-Snapshot ausschließlich als schreibgeschützte Eingabe; ergänze niemals `operations` in einem `portfolio`- oder `template`-Dokument. Erzeuge stattdessen ein NEUES gültiges Dokument mit `kind: "changes"`, `exportScope: "changes_only"` (oder zulässigem `selected_fields`), `snapshot: []` oder einem nichtleeren schreibgeschützten Lesekontext-Snapshot (nie Schreib- oder Löschanweisung; nur `operations` sind Schreibabsicht) und ausschließlich erlaubten `operations`. Übernimm für Updates das vorhandene `applicationId` als unverändertes `target.id` (samt passendem `storage`) und die aktuelle `version` als `expectedVersion`; erfinde niemals IDs, Versionen oder Ziele. Fehlende oder nicht exportierte Felder bedeuten keine Löschung. Kein Löschen, kein Versand, keine Statusänderung ohne ausdrückliche Bestätigung, keine automatische Übernahme. `followUp.dueOn` ist die interne Wiedervorlage; `applicationDeadline` ist eine separate vorgeschlagene Frist; Interviewtermine gehören in `append_history.event.scheduledAt`. Gib genau einen JSON-Codeblock zurück.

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
