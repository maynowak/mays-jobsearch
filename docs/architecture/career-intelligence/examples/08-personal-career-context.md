# MOCEF — Personal Career Context (synthetisch)

**KI-Auftrag:** Nur synthetische, freigegebene Fakten in einem Karriere-Kontext-Dokument (`mays.career-context`) verwenden; dies ist kein MOCEF-Bewerbungs-Changes-Dokument und wird nicht automatisch übernommen. Keine Diagnosen, keine erfundenen Quellen, keine Kontaktdaten.

## Maschinendaten

```json
{
  "format": "mays.career-context",
  "schemaVersion": 1,
  "kind": "context-draft",
  "documentId": "example-career-context-01",
  "language": "de",
  "asOf": "2026-12-07",
  "sources": [
    { "id": "example-cv-01", "type": "cv", "label": "Synthetischer CV", "locator": "Profil", "synthetic": true, "sensitivity": "personal" },
    { "id": "example-user-01", "type": "user_statement", "label": "Synthetische Nutzerangabe", "synthetic": true, "sensitivity": "personal" }
  ],
  "facts": [
    { "id": "example-fact-01", "category": "skill", "statement": "Java wird im synthetischen CV genannt.", "sourceIds": ["example-cv-01"], "evidenceStatus": "source_supported" },
    { "id": "example-fact-02", "category": "goal", "statement": "Die synthetische Person sucht eine Vollzeitstelle.", "sourceIds": ["example-user-01"], "evidenceStatus": "self_reported" }
  ],
  "derivedMetrics": [],
  "researchReferences": [],
  "researchFindings": [],
  "recommendations": [
    { "id": "example-rec-01", "statement": "Projektbeispiele ergänzen, sofern belegt.", "sourceIds": ["example-cv-01"], "status": "proposed", "risk": "low" }
  ],
  "openQuestions": ["Welche Projekte belegen die Java-Erfahrung?"],
  "reviewStatus": "pending_user_review",
  "extensions": {}
}
```
