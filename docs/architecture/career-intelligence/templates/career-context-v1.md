# MOCEF — Personal Career Context (v1, synthetisch)

> **Status:** Architektur-Template, kein produktiver Import. Nur synthetische Daten. Fakten, Ableitungen, Forschung und Empfehlungen bleiben getrennt; der Nutzer prüft jeden Vorschlag.

**KI-Auftrag:** Dies ist ein Karriere-Kontext-Dokument (`mays.career-context`), kein MOCEF-Bewerbungsdokument; es wird nicht automatisch übernommen. Arbeite ausschließlich mit den vom Nutzer freigegebenen Informationen. Unterscheide `source_supported`, `self_reported`, `derived`, `research_supported` und `unknown`. Jede Aussage erhält lokale `sourceIds` oder eine nachvollziehbare Research-Referenz. Erfinde keine Quellen, Diagnosen, geschützten Merkmale, Arbeitgeber oder persönlichen Fakten. Kontaktdaten und Drittpersonen bleiben standardmäßig ausgeschlossen. Empfehlungen sind `proposed` bis zur Nutzerprüfung. Gib genau einen JSON-Codeblock zurück.

## Maschinendaten

```json
{
  "format": "mays.career-context",
  "schemaVersion": 1,
  "kind": "context-draft",
  "documentId": "synthetic-career-context-01",
  "language": "de",
  "asOf": "2026-12-07",
  "sources": [
    {
      "id": "synthetic-cv-01",
      "type": "cv",
      "label": "Synthetischer Beispiel-Lebenslauf",
      "locator": "Berufserfahrung / Abschnitt 1",
      "synthetic": true,
      "sensitivity": "personal"
    },
    {
      "id": "synthetic-user-01",
      "type": "user_statement",
      "label": "Synthetische Nutzerangabe",
      "synthetic": true,
      "sensitivity": "personal"
    }
  ],
  "facts": [
    {
      "id": "synthetic-fact-01",
      "category": "skill",
      "statement": "Java wird im synthetischen Beispiel-Lebenslauf genannt.",
      "sourceIds": ["synthetic-cv-01"],
      "evidenceStatus": "source_supported"
    },
    {
      "id": "synthetic-fact-02",
      "category": "goal",
      "statement": "Eine Vollzeitstelle in der Softwareentwicklung wird angestrebt.",
      "sourceIds": ["synthetic-user-01"],
      "evidenceStatus": "self_reported"
    }
  ],
  "derivedMetrics": [],
  "researchReferences": [],
  "researchFindings": [],
  "recommendations": [
    {
      "id": "synthetic-rec-01",
      "statement": "Relevante Java-Projekte im Lebenslauf konkretisieren.",
      "sourceIds": ["synthetic-cv-01"],
      "status": "proposed",
      "risk": "low"
    }
  ],
  "openQuestions": ["Welche Projekte belegen die genannten Kompetenzen?"],
  "reviewStatus": "pending_user_review",
  "extensions": {}
}
```
