# JM-ATS-COCKPIT-UX-01 — Discovery (read-only)

Basis `12bd42bb` (2.14.3) · Branch `feature/jm-ats-cockpit-ux-01` · Lead-Agent: explorer, Bericht vom Commander persistiert.
Primärkomponente: `src/components/AtsOverlay.tsx` (als `ATSModal` in `App.tsx:26`). Keine Funktion darf entfallen.

## 1. Funktionen (Auszug)
Props `job`, `profile`, `onClose`, `onAtsAnalyzed`, `criteria`, `descriptionOrigin`, `onSkillAdded`; `cvHash`/`activeAtsId`/`activeSearchId` deklariert, aber **ungenutzt** (`AtsOverlay.tsx:20-22` vs. 58). Zustände für Analyse/Loading/Error, KI-Consent/Modell, Reanalyse, manuelle Beschreibung. API-Aufrufe nur `/api/ats-analysis` und `/api/models`; kein `/api/profile`.

## 2. Owner-Feedback → Code
| Owner-Punkt | Verdikt | Ort |
|---|---|---|
| Popup braucht Update | GAP | generische `.modal-*`-Klassen + Inline-Styles, keine Scroll-Sperre/Fokusfalle |
| Schließen-X passt nicht | GAP | `AtsOverlay.tsx:918-925`, `.modal-close` 34×34 ohne `:focus-visible` |
| Abschnitte fehlen / immer offen | GAP | `renderSection` ohne Collapse (`367-383`) |
| Eingabefelder sollen vom CV abhängen | UNCLEAR | keine CV-Eingabefelder in AtsOverlay; Profil nur via Props |
| Fehlende Skills zu rudimentär | GAP | nur Zähltexte; API-`recommendations` werden nie gerendert |
| Nicht auswählbare Skills erklären | GAP | leerer `.ats-requirement-action`-Container |
| Bei letzter Auswahl fehlt Button | GAP | siehe §3 |

## 3. E03 — fehlender Button
Keine `length === 1`-Logik. Der Button verschwindet bei `renderGapAction` (`AtsOverlay.tsx:466`), wenn `category` nicht `skill`/`keyword` ist **oder** `onSkillAdded` fehlt. Nach dem Bestätigen aller Skills bleiben typischerweise `experience` (immer UNKNOWN), `education`, `certification` übrig → leerer Aktionscontainer ohne Erklärung (`663-667`). Zweiter Fall: nach erteiltem KI-Consent hat die Modellauswahl (`805-826`) **keinen** Start-Button mehr. Dritter Fall: CV-Pfad-Mount ohne `onSkillAdded` (`App.tsx:4141-4155`).

## 4. Abschnitte
Immer sichtbar: Score, Anforderungen. Bedingt: manuelle Beschreibung, Stellenkontext, Treffer, Lücken, Tipps, KI. Aktuell alle permanent offen; Collapse darf bestehende Tests nicht brechen (Standard: offen).

## 5. CV-/Profilabhängigkeit
`profile.skills`, `profile.targetRoles`, `criteria`; ohne Skills: kein Request, Fehlermeldung `match.noProfile` in generischer Fehlerhülle. Keine CV-Neuverarbeitung.

## 6. Skills
Fehlend = flache Zeile + Statuslabel; auswählbar nur `skill`/`keyword`; nicht auswählbar = leere Aktionsfläche ohne Text.

## 7. Mobil/Desktop
`.modal-box` max-width 680, max-height 86vh, Overflow nur im Box; `.modal-close` 34×34 (unter 44px); ConsentGate/PrivacyNotice als Geschwister **außerhalb** der Modal-Box gerendert (`943-956`) — vermutlich hinter dem Backdrop; keine `scrollLock`-Nutzung, keine Fokusfalle.

## 8. ATS_COCKPIT_CONTRACT (Vorschlag, 12 Invarianten)
Keine Funktion entfernt · Abschnitte erreichbar, optional einklappbar mit `aria-expanded` · X ≥44px mit Fokusring · ohne Profil kein Request · keine CV-Neuverarbeitung · auswählbare Zeile hat Button **oder** Badge, nie leere Aktion · letzte Auswahl behält Aktion/Erklärung · Modellwechsel hat Aktion · manuelle Beschreibung unverändert · Dialog-Fokus/Sperre/Escape · Empfehlungen ohne Regression · Consent nie doppelt/außerhalb des Dialogs.

## 9. Shared-File-Risiken
`styles.css` (globale `.modal-*`), `i18n.tsx` (`ats.*` EN/DE), `App.tsx` (zwei Mount-Pfade), `cvProfileStore.ts`, `scrollLock.ts`.

## 10. Reihenfolge
1. Modal-Chrome + X · 2. Collapse-Wrapper · 3. Nicht-auswählbare Erklärung + leere Aktion · 4. E03-Aktionen + Modell-Button · 5. Reichhaltigere Skill-Darstellung · 6. Consent/Privacy in den Dialog · 7. Scroll-Lock/Fokusfalle · 8. Mobile-CSS. Abhängig von WG-A: CV-/Profil-abhängige Felder und ATS-Profil-Persistenz.
