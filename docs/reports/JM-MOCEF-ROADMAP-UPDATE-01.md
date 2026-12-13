# JM-MOCEF-ROADMAP-UPDATE-01 — Roadmap unter der MOCEF-Infografik

**Status:** IMPLEMENTIERT — visuelle Abnahme belegt
**Branch:** `feature/jm-mocef-roadmap-update-01` · **Basis:** `90a81b7b` (main, 2.12.5) · **Impact:** PATCH · **Version:** 2.12.5 unverändert
**Grenzen:** kein Merge, kein Deployment, keine SEO-Änderung, keine Versionsänderung.

## 1. Ausgangslage

Die MOCEF-Hilfe zeigte unter der Infografik eine einzige Textzeile (`mocef.help.roadmap`), die den Stand 2.9.0 als aktuell und 2.12.0 als Release Candidate beschrieb. Seit dem Lifecycle-Abschluss ist 2.12.5 veröffentlicht; die Zeile war damit nachweislich veraltet und trennte Ist und Planung nicht.

## 2. Änderung

Die Infografik bleibt unverändert. An ihrer Stelle steht jetzt eine strukturierte Roadmap mit zwei getrennten Blöcken und einem ausdrücklichen Planungsvorbehalt.

| Block | Deutsch | Englisch |
|---|---|---|
| Ist-Stand | „Veröffentlicht" | „Released" |
| Planung | „Geplant (unverbindlich)" | „Planned (non-binding)" |
| Vorbehalt | „Versionsnummern und Stufen sind unverbindliche Planung, kein Versprechen." | „Version numbers and stages are non-binding planning, not a commitment." |

Inhaltlich getrennt:

- **Veröffentlicht:** 2.9.0 MOCEF-Austausch (Markdown-Export/-Import, KI-Chat, Vorschau, Übernahme); 2.12.0–2.12.5 öffentliche Produktseiten, SEO-Grundlage, vollständige Stellenbeschreibungen.
- **Geplant (unverbindlich):** 2.13.0 SEO-Pilot, 2.14.0 Sequential Application Workflow, 2.15.0 Career Dashboard Intelligence, 2.16.0 Personal Career Knowledge.

Sachlich unverändert: Workflow, Dashboard und Career Context sind **heute nicht implementiert** — das steht weiterhin ausdrücklich im Disclaimer.

## 3. Umsetzung

| Datei | Änderung |
|---|---|
| `src/components/MocefHelpDialog.tsx` | einzeiliger Hinweis ersetzt durch strukturierte Blöcke (Labels, Listen, Disclaimer) |
| `src/i18n.tsx` | 9 neue Schlüssel je Sprache, veralteter `mocef.help.roadmap` entfernt; Parität geprüft |
| `src/styles.css` | Regeln für Labels, Listen und Disclaimer |
| `docs/ROADMAP.md` | aktueller Release 2.12.5 und Planung 2.13.0–2.16.0 |
| `docs/ARCHITECTURE.md`, `docs/API_CONTRACT.md`, `docs/USER_GUIDE.md`, `docs/wiki/User-Guide.md` | Versionsangaben auf 2.13 SEO / 2.14 Workflow / 2.15 Dashboard / 2.16 Knowledge ausgerichtet |
| `docs/architecture/career-intelligence/*` | Workflow-, Collaboration-, Dependency- und README-Dokumente auf den neuen Plan ausgerichtet |
| `docs/CHANGELOG.md`, `docs/AI_AUDITLOG.md`, `docs/release-management/REPORT_INDEX.*` | Governance-/Audit-Eintrag und Indizes |
| `tests/e2e/mocef-help-*`, `docs/evidence/JM-MOCEF-ROADMAP-UPDATE-01/*` | Aufnahme-Harness und visuelle Evidenz |

## 4. Abnahme

| Prüfung | Ergebnis |
|---|---|
| i18n-Parität | alle `mocef.help.*`-Schlüssel genau 2× (DE/EN) |
| Build | OK |
| Tests | `npx vitest run src/i18n.test.tsx` 17/17 PASS; Build PASS; `release:verify` 6/6; Audit PASS |
| DE 1440/768/390 | Labels, 5 Einträge, Disclaimer, Infografik geladen, Overflow 0 |
| EN 1440/768/390 | dito |

Evidenz: `docs/evidence/JM-MOCEF-ROADMAP-UPDATE-01/{de,en}-{1440,768,390}.png`

## 5. Nicht geändert

Infografik, SEO, Version, Tag, Deployment, MOCEF-Datenformat.

**Benanntes Residual:** `docs/marketing/SEO-MARKETING-STRATEGY.md` und `SEO-MARKETING-ORCHESTRA.md` nennen noch 2.13 Workflow / 2.14 Dashboard / 2.15 Knowledge. Sie bleiben gemäß „keine SEO-Änderung" unangetastet; der Abgleich ist eine separate Aufgabe für den SEO-Owner und kein FA00-Blocker.

## 6. Independent Review

`reviewer-01` (Claude Haiku 5.5, read-only): **PASS_WITH_FINDINGS**, Unabhängigkeit selbst als eingeschränkt gemeldet.

| Sev | Befund | Umgang |
|---|---|---|
| MEDIUM | „released" für 2.12.0–2.12.5 sei nicht belegt | **widerlegt** — der Ledger führt alle sechs Versionen als `released` mit Tag `v2.12.x` |
| LOW | 2.10.0/2.11.0 fehlen in der Ist-Liste | bewusst: der Block nennt die MOCEF- und Produktseiten-Stufen, keine Vollchronik |
| LOW | Labels sind `<p>`, nicht als Gruppe benannt | **behoben** — `role="group"` + `aria-labelledby` je Block |
| LOW | Aufnahmeskript nicht im Branch | **behoben** — `tests/e2e/mocef-help-capture.mjs` committet |
| LOW | Changelog nannte 2.12.6 bei Version 2.12.5 | **behoben** — Eintrag ist jetzt `Unreleased` PATCH-Kandidat ohne Versionszuweisung |

## 7. FA00 — neue Infografik und Roadmap-Angleichung (13.12.2026)

- **Infografik übernommen:** `public/images/mocef/mocef-career-intelligence-overview.webp`, identische Maße 1672×941, 297 KB (aus der gelieferten PNG-Vorlage konvertiert).
- **Roadmap an das Bild angeglichen:** 2.13.0 SEO-Pilot · 2.14.0 Sequential Application Workflow · 2.15.0 Career Dashboard Intelligence · 2.16.0 Personal Career Knowledge · danach Career XRepo Intelligence ohne Versionsnummer.
- **Dashboard gekennzeichnet:** Alt-Text, Caption und Disclaimer nennen das gezeigte Dashboard ausdrücklich als illustrative Produktvorschau.
- **`docs/ROADMAP.md` synchronisiert:** aktueller Release 2.12.5 statt des veralteten 2.12.0-Kandidaten, nächste Stufen gemäß Bild.
- **Dokumentationsabgleich:** Architektur-, API- und Benutzerdokumente wurden auf 2.14.0 Workflow, 2.15.0 Dashboard und 2.16.0 Personal Knowledge ausgerichtet; der frühere 2.13.0-Workflow-Hinweis ist damit geschlossen.
