# Mays Career Context — synthetisches Beispiel

- Format: mays.career-context
- Schema-Version: 1
- Hinweis: Alle Quellen, Fakten und Empfehlungen sind synthetisch und nicht als reale Personendaten zu verwenden.

```json
{
  "format": "mays.career-context",
  "schemaVersion": 1,
  "kind": "context-draft",
  "documentId": "example-career-context-01",
  "language": "de",
  "asOf": "2026-12-08",
  "sources": [
    {
      "id": "example-user",
      "type": "user_statement",
      "label": "Synthetische Nutzerangabe",
      "synthetic": true,
      "sensitivity": "personal"
    }
  ],
  "facts": [
    {
      "id": "example-fact-01",
      "category": "skill",
      "statement": "Synthetische Beispielkompetenz",
      "evidenceStatus": "self_reported",
      "sourceIds": ["example-user"],
      "reviewStatus": "pending_user_review",
      "synthetic": true
    }
  ],
  "derivedMetrics": [],
  "researchReferences": [],
  "researchFindings": [],
  "recommendations": [
    {
      "id": "example-rec-01",
      "statement": "Synthetische Empfehlung nur nach Prüfung übernehmen.",
      "sourceIds": ["example-user"],
      "status": "proposed",
      "synthetic": true
    }
  ],
  "openQuestions": ["Welche realen Angaben sollen später ergänzt werden?"],
  "reviewStatus": "pending_user_review",
  "extensions": {}
}
```
