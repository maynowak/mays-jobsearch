# JM-UX-JOB-DETAIL-POLISH-04 — Contract Verification (read-only)

Basis: lokaler Checkpoint `07c4c436` + neue Vertragstests. Keine Produktlogik geändert.

## A — Short/Long-Datenvertrag

| Rolle | Tatsächliche Quelle im Code | Beleg |
|---|---|---|
| Provider-Kurzbeschreibung | `job.description` / `job.descriptionPlain` aus der Suche | `src/lib/atsJobHandoff.ts:7` |
| Lokale Karten-Preview | `buildDescriptionPreview(normalizeDescriptionText(jobDescription))`, ~200 Zeichen | `MatchCard.tsx:112-114`, `RemainingCard.tsx:35` |
| Beste verfügbare Langbeschreibung | `effectiveJob = detailedJob ?? job`, Anzeige über `description || descriptionPlain` | `JobDetailDialog` |
| Nachgeladene Beschreibung | `loadJobDescriptionOutcome` → `detailedJob` | `atsJobHandoff.ts:60` |
| HTML- vs. Klartext | HTML nur im aufgeklappten Body; Preview immer Klartext | Karten-Tests |
| Herkunft | `origin: "original" | "reloaded"` beim ATS-Handoff | Dialog-Tests |
| Vollständigkeit | `analyzeDescriptionEnding(jobDescription)` — **Originaltext**, nicht die Preview | `MatchCard.tsx:119` |

**Kernbefund:** `description` und `descriptionPlain` werden **nicht** als Long/Short missverstanden. Die Preview ist eine reine Anzeigeableitung; die Bewertung läuft auf dem Originaltext. A01–A07 damit erfüllt; A03/A04 zusätzlich durch neue Vertragstests abgesichert (Preview mutiert die Quelle nicht, Preview-Ellipse ändert das Urteil nicht).

**Einschränkung F-01 (offen):** der Preview-Schnitt arbeitet auf UTF-16-Codeeinheiten. Fällt die Grenze in ein Emoji ohne vorheriges Leerzeichen, kann ein halbes Surrogat entstehen (U+FFFD). Nicht als erwarteter Wert getestet, sondern als Produktbefund im Backlog.

## B — BA/Apify-Nachladevertrag

Aufrufpfad (unverändert): `JobDetailDialog` → `loadJobDescriptionOutcome` → `fetchJobDetails` → `POST /api/job-details` → `detailEnrich.enrichArbeitsagenturDetails` → Apify-Actor.

| Prüfpunkt | Befund |
|---|---|
| Fehlende BA-Beschreibung | lädt automatisch, genau einmal (`JobDetailDialog.completeness`, `.recovery`) |
| Kurze BA-Beschreibung | Teaser bleibt während des Ladens sichtbar |
| Vorhandene Langbeschreibung | kein Nachladen (Sufficient-Gate) |
| Erfolgreiches Nachladen | Text ersetzt Anzeige/ATS/Brief; Vertragstest bestätigt, dass die Übersetzung den **nachgeladenen** Text nutzt |
| Cache / Single-Flight / Quota | nur serverseitig in `detailEnrich`; Client sendet weiterhin genau einen Request pro Öffnen |
| Wiederholtes Öffnen | gecachte Details werden wiederverwendet (RemainingCard-Test) |
| StrictMode | **nicht testabgedeckt** (BA-10 offen) |
| Wechsel zwischen Stellen / verspätete Antworten | ignoriert (`ignores a late detail response`) |
| Providerfehler | eigener Fehlerzustand, kein erfundener Text |
| Nachgeladener Text unzureichend | erneute Bewertung, Status bleibt „suspected/truncated" |
| Adzuna ohne Detailzugriff | 0 Requests, Original-Link, ein Hinweis |

**Nicht verifiziert in dieser Runde:** die serverseitigen `api/**`-Tests (Cache/Single-Flight/Quota) wurden **nicht** ausgeführt; `api/**` liegt außerhalb des Vitest-Laufs. Der Code ist unverändert — die Aussage stützt sich auf Unverändertheit, nicht auf einen Lauf.
