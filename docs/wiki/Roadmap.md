# Roadmap

**Aktueller verifizierter Production-Stand (2026-12-29):** `5ad627e` · Version 2.17.5 · `production · main`

Aktuelle reconciled Statusübersicht, Grenzen und offene Pakete:
[Roadmap (Repository)](https://github.com/maynowak/mays-jobsearch/blob/main/docs/ROADMAP.md).

## Production-verified (Auszug)

- Jobsuche, Jobdetails, Matching und responsive Suche
- ATS-Matching-Qualität und Anforderungsabdeckung
- CV-Workspace (Browser-Import/Parser/Mapping, Editor, PDF-Export, Session-Speicherung)
- Bewerbungsverwaltung und Career/MOCEF-Oberflächen
- Consent- und Privacy-Center, öffentliche Rechtsseiten
- SEO-D02-Inhalte auf bestehenden öffentlichen Seiten

## Merged, aber nicht vollständig production-verifiziert (Auszug)

- CV-Builder-PDF-Speicherung in RIS (Live-E2E/Datenschutzbestätigung offen)
- Remote-Bewerbungsschreib-Zuordnung und Remote-RIS-Schreibgrenzen
- „Mein Konto“-Selbstbedienung (authentifizierte Produktionsflüsse ungeprüft)
- Opt-in-Konto-Löschung (default-off/allowlist-gebunden; kein physischer Purge)
- Tab-lokale Session-Kontinuität (Produktions-Identitätsflüsse begrenzt)

## Aktiv / Review / blockiert

- HR-Arbeitsbereich: `IMPLEMENTED_LOCAL` auf PR #186 (nicht gemergt, kein Production)
- Dokumentations-Lebenszyklus: PR #187 (Draft, Independent Review blockiert)
- Strukturierte CV-Dauerprofile: Preview-verifiziert, nicht gemergt; Consent/Recht offen
- Remote-MOCEF-Apply: **BLOCKED**
- Vollständige Konto-Löschung/Export/Retention: **BLOCKED**
- Frische Produktions-Consent-Mutation-E2E: **NOT_VERIFIED**

## Historische Ansicht

Die frühere Wiki-Roadmap mit der `2.2.0`/`df1fe01`-Production-Basis und die
älteren Roadmap-Abschnitte sind historische Nachweise. Sie bleiben als
Historie erhalten und werden nicht rückwirkend als aktueller Stand gelesen.
Details und Historie: [Roadmap](https://github.com/maynowak/mays-jobsearch/blob/main/docs/ROADMAP.md).
