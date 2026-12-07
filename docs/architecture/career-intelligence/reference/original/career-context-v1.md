# Mays Personal Career Context — KI-Vorlage

> ENTWURF des Formats v1. Nur synthetische Beispieldaten. Noch nicht durch den produktiven Job Matcher importierbar.

KI-Auftrag: Arbeite ausschließlich mit den vom Benutzer freigegebenen Informationen. Unterscheide belegte Fakten, selbst berichtete Angaben, abgeleitete Statistiken, externe Forschung und Empfehlungen. Jede Aussage erhält Quellenverweise; unbekannte Angaben bleiben offen. Keine Diagnosen, keine Zuschreibung sensibler Merkmale, keine erfundenen Quellen. Die KI liefert einen Entwurf zur Nutzerprüfung, keinen autoritativen Lebenslauf. Kontaktdaten und Drittpersonen standardmäßig auslassen.

## Maschinendaten

```json
{
  "format": "mays.career-context",
  "schemaVersion": 1,
  "kind": "context-draft",
  "language": "de",
  "asOf": "2026-12-07",
  "sources": [
    {
      "id": "cv-example-01",
      "type": "cv",
      "label": "Synthetischer Beispiel-Lebenslauf",
      "locator": "Berufserfahrung / Abschnitt 1"
    },
    {
      "id": "user-example-01",
      "type": "user_statement",
      "label": "Synthetische Nutzerangabe"
    },
    {
      "id": "applications-example-01",
      "type": "application_snapshot",
      "label": "Synthetischer Bewerbungsbestand",
      "coverage": "2 Beispielbewerbungen"
    }
  ],
  "facts": [
    {
      "id": "fact-01",
      "category": "skill",
      "statement": "Java wird im Beispiel-Lebenslauf genannt.",
      "sourceIds": [
        "cv-example-01"
      ],
      "evidenceStatus": "source_supported"
    },
    {
      "id": "fact-02",
      "category": "goal",
      "statement": "Eine Vollzeitstelle in der Softwareentwicklung wird angestrebt.",
      "sourceIds": [
        "user-example-01"
      ],
      "evidenceStatus": "self_reported"
    }
  ],
  "derivedMetrics": [
    {
      "id": "metric-01",
      "name": "Anzahl erfasster Bewerbungen",
      "value": 2,
      "sourceIds": [
        "applications-example-01"
      ],
      "method": "Anzahl der Datensätze im ausgewählten Export",
      "scope": "Beispielbestand, nicht gesamte Bewerbungshistorie"
    }
  ],
  "researchReferences": [],
  "researchFindings": [],
  "recommendations": [
    {
      "id": "recommendation-01",
      "statement": "Relevante Java-Projekte im Lebenslauf konkretisieren.",
      "sourceIds": [
        "cv-example-01"
      ],
      "status": "proposed"
    }
  ],
  "openQuestions": [
    "Welche Projekte belegen die genannten Kompetenzen?"
  ],
  "reviewStatus": "pending_user_review"
}
```
