# JM-MOCEF-COCKPIT-UX-01 — Discovery (read-only)

Basis `12bd42bb` (2.14.3) · Branch `feature/jm-mocef-cockpit-ux-01` · Lead-Agent: explorer (read-only), Bericht vom Commander persistiert.

## 1. Feedback → Code (9 Owner-Punkte)

| Owner-Feedback | Verdikt | Ort |
|---|---|---|
| MOCEF-Menü schwer auffindbar / Navigation unklar / Zurück falsch | GAP | `ApplicationsSection.tsx:1184-1189`, `navLinks.ts:63-86`, `DashboardV2.tsx:216-233` |
| Mobile Dropdown-Kontraste | UNCLEAR | `styles.css:12775-12793`, „mobile dropdown" nicht eindeutig zuordenbar |
| Abschnittsüberschriften / Positionsanzeige | GAP | `ApplicationsSection.tsx:1264-1289`, `CareerContextExchange.tsx:144-146` |
| Markdown-Editor zu klein | GAP | `MocefExchangeWorkspace.tsx:375-380` (`rows={8}`), `CareerContextExchange.tsx:149-163` |
| Redundante Dashboard-KPIs | GAP | `CareerDashboard.tsx:84-93`, `ApplicationsSection.tsx:1273-1284`, `CareerPlanningPanel.tsx:15-20` |
| Infografik Zoom/Pan | GAP | `MocefHelpDialog.tsx:70-77` (statisches `<img>`) |
| Speicheraktionen unklar | GAP | stille Pfade `ApplicationsSection.tsx:936-967, 830-847, 721-738` |
| Export/Import-UI | UNCLEAR | `MocefExchangeWorkspace.tsx:299-410`; Vertragsänderungen brauchen WG-B |
| Mobile/Desktop-UX | UNCLEAR | `DashboardNavigation.tsx:17-94`, `styles.css` |

**0 ALREADY_OK / 6 GAP / 3 UNCLEAR.** Einzelne Teilaktionen erfüllen Invarianten bereits (z. B. `aria-current` im Dashboard, Statusmeldung beim MOCEF-Import).

## 2. Unabhängig startbar (ohne WG-A/B)

1. Kontrast-/Token-Fixes (CSS)
2. Editor-Mindesthöhe (≥220px, resize vertical)
3. Infografik Zoom/Pan inkl. Tastatur
4. Überschriften-Hierarchie + Positionsanzeige (DE+EN)
5. Einheitliches Speicher-Feedback (status/alert, busy)
6. KPI-Umgruppierung ohne Entfernen
7. Auffindbarkeit des MOCEF-Einstiegs (gemeinsame Nav — Integrator)

## 3. Abhängigkeiten

- **WG-A:** Routen/Back/History (`App.tsx:752-768`), Dashboard-Tab-State (`DashboardV2.tsx:81-88`), Session-Persistenz (`contextSession.ts:34-80`).
- **WG-B:** Exchange-Format/Vertrag (`lib/mocef/types.ts`, `parser.ts`, `export.ts`, `preview.ts`, `contextExchange.ts`).

## 4. Vorgeschlagene Testgruppe MOCEF_COCKPIT_CONTRACT

1. Jede bestehende Aktion bleibt erreichbar; keine Funktion/Props entfernt.
2. Zurück führt zum richtigen Elternkontext; Browser-Back stellt Tab/Auswahl wieder her.
3. Ein `<h1>`, keine übersprungenen Ebenen (heute `h2` in `h3`-Sektion).
4. Kontrast ≥ 4,5:1 für Switcher-Label/-Select, `.mobile-link`; explizite Option-Farben.
5. Editor-Mindesthöhe ≥220px an beiden Textareas.
6. Infografik-Zoom/Pan tastaturbedienbar, Fokusfalle + Escape erhalten.
7. Jeder Speicherpfad zeigt busy + `role="status"`/`role="alert"`, kein Doppel-Submit.
8. Kein KPI entfernt; alle aktuellen Metriken einmal mit eindeutigem Label.
9. MOCEF-Einstieg mit stabilem zugänglichen Namen von Dashboard/Applications erreichbar.
10. Kein Overflow bei 390/1440, DE/EN-Parität, Touch-Ziele ≥44px.

## 5. Shared-File-Risiken

`App.tsx` (Routen/History), `styles.css` (MOCEF/Cockpit/Mobile-Nav), `i18n.tsx` (MOCEF EN/DE-Keys), `navLinks.ts`, `Navbar.tsx`, `DashboardNavigation.tsx`, `DashboardV2.tsx`.

## 6. Empfohlene Reihenfolge

CSS-Kontrast → Editorhöhe → Zoom/Pan → Überschriften → Speicher-Feedback → KPI-Umgruppierung → MOCEF-Einstieg → Zurück/History (nach WG-A) → Export/Import-UI (nach WG-B).
