# Mays Application Exchange — Neue Bewerbung

> ENTWURF des Formats v1. Nur synthetische Beispieldaten. Noch nicht durch den produktiven Job Matcher importierbar.

KI-Auftrag: Erstelle aus den bereitgestellten Fakten eine neue Bewerbung. Bewahre Format und schemaVersion. Erfinde keine Angaben; lasse unbekannte optionale Felder weg. Gib genau einen JSON-Codeblock zurück. Der Import erzeugt IDs selbst. Die Bewerbung wird zunächst als Entwurf angelegt. Kein Versand. Fristen in planning sind ein vorgeschlagenes neues Modul, noch nicht Bestandteil von ApplicationV1.

## Maschinendaten

```json
{
  "format": "mays.application-exchange",
  "schemaVersion": 1,
  "kind": "changes",
  "operations": [
    {
      "operationId": "example-create-01",
      "op": "create",
      "input": {
        "job": {
          "title": "Cloud Engineer (m/w/d)",
          "companyName": "Beispiel GmbH",
          "location": [
            "Darmstadt"
          ],
          "source": [
            "manual"
          ],
          "jobOrigin": "manual"
        },
        "applicationChannel": "portal",
        "documents": {
          "coverLetterDraft": "Sehr geehrtes Recruiting-Team,\n\n[Entwurf auf Grundlage bestätigter Fakten]",
          "documentStatus": "draft"
        },
        "notes": "Stellenanzeige prüfen und Anschreiben finalisieren.",
        "salary": {
          "expectation": {
            "amount": 65000,
            "currency": "EUR",
            "period": "year"
          }
        },
        "followUp": {
          "dueOn": "2026-12-18",
          "status": "open",
          "note": "Bewerbungsunterlagen prüfen."
        }
      },
      "planning": {
        "applicationDeadline": "2026-12-20",
        "source": "Beispiel einer Stellenanzeige",
        "verification": "user_review_required"
      }
    }
  ]
}
```
