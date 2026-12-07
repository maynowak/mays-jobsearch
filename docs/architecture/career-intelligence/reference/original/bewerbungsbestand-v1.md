# Mays Application Exchange — Bestand und Änderungsvorschläge

> ENTWURF des Formats v1. Nur synthetische Beispieldaten. Noch nicht durch den produktiven Job Matcher importierbar.

KI-Auftrag: Der snapshot ist ein unveränderter Lesestand, keine Schreibanweisung. Ergänze ausschließlich operations. Bestehende Datensätze nur mit unverändertem target und expectedVersion aktualisieren. Fehlende Felder bleiben unverändert. Kein Löschen, kein Versand, keine Statusänderung ohne Prüfung. Beispiel-ID und Revision sind fiktiv; beim echten Export werden sie aus dem berechtigten Repository übernommen. Dieses Beispiel zeigt eine reduzierte Freigabeansicht, keinen vollständigen Backup-Export.

## Maschinendaten

```json
{
  "format": "mays.application-exchange",
  "schemaVersion": 1,
  "kind": "portfolio",
  "exportedAt": "2026-12-07T08:00:00+01:00",
  "exportScope": "selected_fields",
  "snapshot": [
    {
      "target": {
        "storage": "ris",
        "id": "example-app-01"
      },
      "version": 3,
      "job": {
        "title": "Java Engineer",
        "companyName": "Muster AG",
        "location": [
          "Mainz"
        ]
      },
      "status": "submitted",
      "applicationDate": "2026-12-04T10:00:00+01:00",
      "followUp": {
        "dueOn": "2026-12-14",
        "status": "open",
        "note": "Rückmeldung prüfen."
      }
    }
  ],
  "operations": [
    {
      "operationId": "example-update-01",
      "op": "update",
      "target": {
        "storage": "ris",
        "id": "example-app-01"
      },
      "expectedVersion": 3,
      "changes": {
        "followUp": {
          "dueOn": "2026-12-21",
          "status": "open",
          "note": "Wiedervorlage nach bestätigter Rückmeldung."
        }
      }
    }
  ]
}
```
