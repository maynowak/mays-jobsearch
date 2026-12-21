# MOCEF — Wissenschaftliche Quellen und Recherche (synthetisch)

**Hinweis:** Alle Quellen und Findings sind synthetisch und als solche markiert; sie dürfen nicht als reale wissenschaftliche Evidenz ausgegeben werden. Dies ist ein Karriere-Kontext-Dokument (`mays.career-context`), kein MOCEF-Bewerbungs-Changes-Dokument; keine automatische Übernahme.

## Maschinendaten

```json
{
  "format": "mays.career-context",
  "schemaVersion": 1,
  "kind": "context-draft",
  "documentId": "example-research-context-01",
  "language": "de",
  "asOf": "2026-12-07",
  "sources": [
    { "id": "example-research-01", "type": "research", "label": "Synthetische Studie zu Bewerbungsgesprächen", "synthetic": true, "sensitivity": "public" }
  ],
  "facts": [],
  "derivedMetrics": [],
  "researchReferences": [
    { "id": "example-ref-01", "citation": "Synthetic Example Study (2026). Synthetic Journal of Career Research, 1(1), 1–2.", "title": "Synthetic Example Study", "authors": ["Synthetic Author"], "year": 2026, "doi": "10.0000/synthetic.2026.001", "url": "https://example.org/synthetic-study", "sourceType": "peer_reviewed", "retrievedAt": "2026-12-07", "synthetic": true, "access": "public" }
  ],
  "researchFindings": [
    { "id": "example-finding-01", "statement": "Synthetische Beispielaussage; keine reale Evidenz.", "referenceIds": ["example-ref-01"], "strength": "limited", "limitations": "Synthetisches Beispiel.", "synthetic": true }
  ],
  "recommendations": [
    { "id": "example-research-rec-01", "statement": "Die synthetische Quelle nur als Beispiel für Provenienz verwenden.", "sourceIds": ["example-research-01"], "status": "proposed", "risk": "low" }
  ],
  "openQuestions": ["Welche realen, verifizierten Quellen sollen später ergänzt werden?"],
  "reviewStatus": "pending_user_review",
  "extensions": {}
}
```
