# JM-VISUAL-DOCUMENTATION-01 — Visual Documentation Contract Proposal

**Status:** Proposal — owner approval required before taking effect. Additive only: no existing governance files edited.

## Scope — when the contract applies
Relevant UI/UX changes (visuals, layout, surface copy that changes the UI, dialogs, navigation) require all of the following:

1. BEFORE + AFTER screenshots, desktop (1440) and mobile (390), covering the relevant dialogs and states.
2. Version/commit mapping for every screenshot: product version, commit SHA, capture source, viewport, language.
3. Acceptance-evidence link per screenshot: related test ID / harness (e.g., JM-SEARCH-RESULTS-MOBILE-UX-04).
4. Wiki image selection: reuse one existing `docs/wiki/images/` capture per viewport/language combination; avoid duplicates; flag MISSING areas with documented reasons.
5. User-guide update: affected wiki page updated (purpose, where to find it, steps, one screenshot + caption, known limitations, related features).
6. Docs completion after successful release: docs updated only after the release gate passes; release table updated (version, type, date, PR, tag/commit).

## Scope — when the contract does NOT apply
- Backend-only changes with no UI surface change.
- Docs-only changes (wording, structure) with unchanged UI.
- Unchanged UI (no visual/UX delta).

## Governance
- Covered changes require owner approval before implementation.
- Synthetic/mocked local-browser captures only; no production evidence; no personal data, emails, CVs, or tokens in screenshots.
- Candidate-only documentation: GitHub wiki disabled, no publication, in-repo wiki structure only; publication requires separate owner approval.
- No existing governance files are edited by this proposal; this document lives under `docs/reports/`.

## Review
Revisit this contract after release 2.15.0 gates complete (Main-Merge, Production-Deployment, Tag v2.15.0, GitHub Release at main 6c57b204).


## Ergänzung: Semantische Bildprüfung (Vorschlag)

Jedes für Wiki/Galerie ausgewählte Bild muss vor Abnahme semantisch geprüft werden:
- Inhalt wird gegen den dokumentierten Produktbereich abgeglichen (kein falsch zugeordnetes Bild).
- Sichtbare Versions-/Branch-/Demo-/Entwicklungsmarker werden geprüft; historische Stände werden nicht als aktueller Release-Stand ausgewiesen.
- Nicht passende Bilder werden neu aufgenommen oder ausdrücklich als historisch gekennzeichnet.
- Die Prüfung wird mit Modell und Datum im Screenshot-Inventar vermerkt.
