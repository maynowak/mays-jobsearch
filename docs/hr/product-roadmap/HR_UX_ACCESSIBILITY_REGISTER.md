# HR UX- & Accessibility-Register

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` |
| Ausführungsmodus | `DISCOVERY_AND_PLANNING_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Geprüfte Evidenz | Bestehende Tests/Berichte/Preview-Evidenz; **keine** neuen Browser-/Produkttests in dieser Mission |
| UX-Gesamtstatus | Bestehende Preview-Akzeptanz für Suche/Layout/Responsive vorhanden; offene, gezielt zu prüfende Punkte dokumentiert |

> **Keine Überbehauptung:** Es wird keine WCAG-/Rechts-/A11y-Zertifizierung behauptet. Automatisierte Chromium-/jsdom-Evidenz und manuelle Prüfung sind getrennt ausgewiesen; manueller Screenreader-Test ist `NOT_RUN`.

## 1. Bekannte UX-/A11y-Evidenz (referenziert)

| Bereich | Bestehende Evidenz | Status |
| --- | --- | --- |
| HR-Suche UX01–UX16 | `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-02/results/evidence-closure.json`, Preview-JSONs | **16/16 je Preview** (+UX03b/UX05b), PASS |
| Layout L01–L18 | Layout-/Preview-Evidenz `JM-HR-UX-SEARCH-NAVIGATION-02` | **18/18 je Preview**, PASS |
| Responsive DE/EN | `results/responsive-matrix.json` / Preview-Matrix | **12/12 je Preview** (6 Breiten × DE/EN), PASS |
| Ergänzende Mobile-Messungen | Evidence-Closure, validiert gegen `responsive-matrix.json` | 320 px: kein Overflow/Menüüberdeckung, 44 px Touch-Ziel, Hauptbereich 270 px; 390 px: entsprechend, Hauptbereich 340 px |
| Safety-Regression | `results/regression-results.json` | **124/124**, PASS |
| HR-Regression | `results/regression-results.json` | **404/404** (30 Dateien), PASS |
| MOCEF | `results/regression-results.json` | **7/7**, PASS |
| Build/Release | `results/regression-results.json` | Build PASS; Release 6/6 PASS |
| Browser-/Storage-Grenze | Preview-JSONs | 0 Browserfehler, 0 zusätzliche API-/externe Requests, 0 suchbedingte Storage-Schreibvorgänge (bestehender Sprachwechsel `mj-lang` ausgenommen) |
| Mobile Dual-Layout/Isolation | `tests/e2e/mays-hr-dual-layout-design-04.mjs`, `tests/e2e/mays-hr-responsive-design-fix-02.mjs`, `tests/e2e/jm-hr-workspace-isolation-acceptance-01.mjs` | Bestehende Browser-Akzeptanz 320–1440 px, DE/EN, Tastaturfokus, Isolation; nicht neu ausgeführt |

Test-Stand: Produktcode `0d52660762b82913a2ac87b567b09d327a0ac3ee`; getesteter Preview-HEAD `828f6b41fed64aa9d1d1f3ce0d9074f0125c6e67`; Feature-/Docs-Closure-HEAD `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef`. Docs-only-Previews nach Closure sind keine erneute Produkt-Akzeptanz.

## 2. UX- und Accessibility-Register

| ID | Kriterium / Beobachtung | Status | Evidenz / Quelle | Bewertung & nächste Aktion | Owner / Gate |
| --- | --- | --- | --- | --- | --- |
| `UX-HR-01` | Mögliche Überdeckung zwischen „Nach oben“ und „Demo zurücksetzen“ | `OBSERVED_NOT_REPRODUCED` | Produktbewertungs-Hinweis; CSS/Quellprüfung (`HrDemoOverview.tsx`, `HrWorkspaceShell.tsx`, `styles.css`); vorhandene Preview-Evidenz zeigt keinen reproduzierten Befund | Kein Produktfix ohne reproduzierbaren Befund. In Wave B gezielter Reproduktionstest über 320/390/430/768/1024/1440, Scrollpositionen, Safe-Area, Fokus; erst bei Befund separate Korrekturfreigabe. | `OD-HR-07` / Wave B |
| `UX-HR-02` | F05 — dokumentierter LOW-Restpunkt der editierbaren Vorschau | `DOCUMENTED_OPEN_LOW` | `JM-HR-INTERVIEW-SAFETY-REMEDIATION-01-EXECUTION-LOG.md` (F05 ausdrücklich unverändert) | Kein neuer Sicherheitsbefund; in Wave B gezielt reproduzieren/bewerten oder als akzeptierter Restpunkt entscheiden. | `OD-HR-06` / Wave B |
| `UX-HR-03` | Manueller Screenreader-Test | `NOT_RUN` | Bestehende Berichte; keine neue manuelle Prüfung | In Wave B gezielte Screenreader-/Fokusprüfung (Search, Shell, Dialoge, Formulare, Safety-Warnungen) planen; Ergebnis dokumentieren, keine pauschale WCAG-Aussage. | Wave B |
| `UX-HR-04` | Reale Geräte / physische Touch-/Tastaturprüfung | `NOT_RUN` | Automatisierte Chromium-/jsdom-Evidenz vorhanden; physische Geräte nicht getestet | In Wave B/C nur bei Bedarf gezielt ergänzen; keine unnötige Vollsuite ohne Änderung. | Wave B/C |
| `UX-HR-05` | HR-Settings-Platzhalter kann Erwartung wecken | `UI_PLACEHOLDER` | `HrWorkspaceShell.tsx` (`data-hr-module-placeholder`, Settings-Hinweis), Navigationstests | Text beibehalten/präzisieren; keine HR-Settings-Funktion versprechen. Entscheidung OD-HR-04. | `OD-HR-04` / Wave A/B |
| `UX-HR-06` | „Demo zurücksetzen“ setzt nur die lokale HR-Übersicht zurück, nicht den globalen Demo-Modus | `IMPLEMENTED_LOCAL; CLARITY_OPEN` | `HrDemoOverview.tsx`, `MAYS-HR-DATA-WORKSPACE-02-FUNCTIONAL-ACCEPTANCE.md` (Reset betrifft Overview-Snapshot; nicht `setDemoMode`; Overview nicht in Data-Workspace-Read-Modell) | Verhalten ist korrekt/dokumentiert; UI-/Doku-Klarheit in Wave B mit OD-HR-07 prüfen. | `OD-HR-07` / Wave B |
| `UX-HR-07` | DE/EN-Lokalisierung von Navigation, Suche, Analysen, Dialog- und Fehlermeldungen | `VERIFIED_BY_EXISTING_TESTS` | `HrExpansionLocalization.test.tsx`, `HrWorkspaceSearch.test.tsx`, `HrWorkspaceNavigation.test.tsx`, `responsive-matrix.json` 12/12 je Preview | Bestehende Evidenz referenziert; neue Texte in Wave B nur mit DE/EN-Paritätstest. | Wave B |
| `UX-HR-08` | Mobile Einspalten-Layout, Container-Containment, Touch-Ziele | `VERIFIED_BY_EXISTING_PREVIEW` | NAV-02-Evidenz (L01–L18 18/18 je Preview; responsive 12/12; Mobile-Messungen 320/390 px) | Als bestehende Akzeptanz referenziert; keine neue Layoutänderung ohne Befund. | Wave B |
| `UX-HR-09` | Tastaturbedienung, Fokus, Dialoge, Escape, Reduced Motion | `VERIFIED_BY_EXISTING_TESTS/PREVIEW`; manueller SR-Test offen | `useAccessibleDialog.ts`, Komponenten-/Search-Tests, Preview UX/Layout-Evidenz | Fokus-/Dialogmuster beibehalten; manuelle Screenreader-/Tastaturprüfung in Wave B ergänzen. | Wave B |
| `UX-HR-10` | Lange deutsche Beschriftungen / Orphan-Wrapping | `VERIFIED_AFTER_NAV-02` | Commits `17a7e193`, `36180017`, `0d526607`; Layout L01–L18 18/18 je Preview | Als behoben/verifiziert referenziert; keine erneute Layoutänderung ohne Befund. | Wave B |
| `UX-HR-11` | Kompakte/aufklappbare Suche, Safety-Filter, Zähler, einziges Löschsymbol | `VERIFIED_BY_EXISTING_PREVIEW` | Search-/Preview-Evidenz UX01–UX16, L01–L18; `HrWorkspaceSearch.tsx` | Beibehalten; keine Änderung ohne Befund. | Wave B |
| `UX-HR-12` | Leere Zustände, Analyse-Frische (notRun/current/stale), lokale Hinweise | `VERIFIED_BY_EXISTING_COMPONENT_TESTS` | `HrRequirementsWorkspace.test.tsx`, `HrWorkspaceNavigation.test.tsx`, `HrExpansionLocalization.test.tsx` | Bestehende Evidenz; keine pauschale Aussage über Produktion. | Wave B |
| `UX-HR-13` | Explizite Bestätigungsdialoge für Änderungen/Reset/Verwerfen | `VERIFIED_BY_EXISTING_TESTS` | Komponenten-Tests für Job/Work/Requirements/Redundancy/Communication/Deadline; `useAccessibleDialog` | Beibehalten; neue Mutationen nur mit expliziter Bestätigung. | Wave B |
| `UX-HR-14` | Back-to-Top als semantischer 44-px-Link | `VERIFIED_BY_EXISTING_CSS/PREVIEW` | `styles.css` `.hr-workspace-shell__back-to-top` (min 2.75rem), bestehende Browser-Evidenz | Beibehalten; Überdeckungsprüfung siehe UX-HR-01. | `OD-HR-07` / Wave B |
| `UX-HR-15` | Data-Workspace-Vorschau bei langen/verschachtelten Inhalten | `EXISTING_PREVIEW_TESTS`; manuelle Detailprüfung offen | `HrDataWorkspace.tsx`, `HrWorkspaceNavigation.test.tsx`, bestehende Browser-Evidenz | Keine neue Änderung ohne Befund; in Wave B nur bei konkretem Anlass prüfen (z. B. lange Freitexte). | Wave B |

## 3. Accessibility-Leitplanken (Planung)

- **Semantik:** Überschriftenhierarchie, benannte Regionen/Landmarks, `fieldset`/`legend` für Radio-Gruppen, native Buttons/Inputs, `aria-label`/`aria-describedby` wo nötig.
- **Fokus:** Sichtbarer Fokus, Fokusführung bei Bereichs-/Modulwechsel, Dialog-Fokusfalle/-Rückgabe, Suche → Fundstelle mit sichtbarem Ziel; keine Fokusfalle in ausgeblendeten Bereichen (`hidden`/`inert`).
- **Statusmeldungen:** `role="status"`/`role="alert"`/`aria-live` für Suchtreffer, Kopier-/Fehlerstatus, Analyse-Frische; Safety-Kennzeichnung nie nur über Farbe.
- **Touch/Responsive:** 44-px-Ziele für interaktive HR-Elemente auf schmalen Viewports; kein horizontales Überlaufen; `prefers-reduced-motion` respektieren.
- **DE/EN:** Keine rohen i18n-Schlüssel; dynamische Analyse-/Fehlertexte in beiden Sprachen; Quellen bleiben unübersetzt.
- **Grenzen:** Kontrast wurde in dieser Discovery nicht neu pixelgemessen; kein WCAG-Konformitätsnachweis. Manuelle Screenreader-/Geräteprüfung bleibt offen (UX-HR-03/04).

## 4. UX-Prüfpunkt „Back to Top / Demo zurücksetzen“ (explizit)

```text
UX_RESIDUAL: BACK_TO_TOP_DEMO_RESET_POSSIBLE_OVERLAP
STATUS: OBSERVED_NOT_REPRODUCED
ACTION: TARGETED_REPRODUCTION_TEST (Wave B)
PRODUCT_FIX: NOT_AUTHORIZED (nur nach reproduziertem Befund und separater Freigabe)
```

**Prüfplan für Wave B (nur Planung, nicht ausgeführt):**

1. HR-Übersicht in DE und EN bei 320, 390, 430, 768, 1024, 1440 px öffnen; `Demo zurücksetzen` und `Nach oben` lokalisieren.
2. Scrollpositionen oben/Mitte/unten sowie Safe-Area-/Zoom-Szenarien prüfen; Bounding-Boxes und Hit-Testing auf Überdeckung messen.
3. Tastaturfokus und Touch-Zielgröße (mind. 44 px) prüfen; Fokus nach Reset/Back-to-Top prüfen.
4. Ergebnis als reproduziert/nicht reproduziert mit Messwerten dokumentieren; bei Reproduktion separaten Korrekturvorschlag vorlegen, keine vorsorgliche Layoutänderung.
5. Zusätzlich prüfen/dokumentieren, dass der lokale Demo-Reset ausschließlich den HR-Overview-Snapshot zurücksetzt und nicht den globalen Demo-Modus verändert.

## 5. Demo-Reset-Verhalten (verifiziert)

- `HrDemoOverview` hält den Overview-Snapshot in lokalem React-State; `reset` setzt ausschließlich diesen Snapshot auf `createHrDemoSnapshot()` zurück.
- Der Reset ruft **nicht** `setDemoMode` oder globale Demo-Funktionen auf; der Overview-Snapshot ist nicht Eingabe des Data-Workspace-Read-Modells.
- Bestehende Berichte (`MAYS-HR-DATA-WORKSPACE-02-FUNCTIONAL-ACCEPTANCE.md`) dokumentieren dieses Verhalten. Eine UI-/Doku-Klarstellung bleibt als UX-HR-06 offen.
