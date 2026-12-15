# JM-VISUAL-DOCUMENTATION-01 — UX-Polish-Backlog (visuelle Analyse, statisch)

Quelle: statische Bildanalyse der kuratierten 2.15.0-Galerie-Screenshots durch `visual-reviewer` mit Modell `opencode/nemotron-3.5-super-vl-free` (kein funktionaler Browser-Test, Kontrast nicht numerisch gemessen; Bilder sind lokale Mock-Captures mit synthetischen Daten). Keine Produktänderung vorgenommen.

## Owner-Befunde — Abgleich

| ID | Owner-Befund | Bild-Evidenz | Status |
|---|---|---|---|
| UX-01 | Merkliste einklappbar | Die als „Merkliste" abgelegten Bilder (05) zeigen laut Analyse Profil-/Menüansichten, keine Merkliste → nicht beurteilbar | **NICHT BESTÄTIGT / Bildzuordnung schwach** |
| UX-02 | Kompakte Darstellung | Mobile-Menü wirkt leer, keine kompakte Merkliste sichtbar | **NICHT BESTÄTIGT** (Zuordnung) |
| UX-03 | Kontrast und Kartenfarben | Dunkle Karten auf dunklem Hintergrund reduzieren Lesbarkeit (Profil/Desktop) | **BESTÄTIGT (MEDIUM)** |
| UX-04 | Leerflächen reduzieren | Große Leerflächen in mehreren Ansichten (v. a. Workflow-Hilfe-Modal ~40 % unten) | **BESTÄTIGT (HIGH im Hilfe-Modal)** |
| UX-05 | Doppelten Hilfetext entfernen | Workflow-Hilfe: Einleitungstext steht sichtbar doppelt | **BESTÄTIGT (HIGH)** |

## Befunde (weiter)

| ID | Sev | Screenshot | Beobachtung | Vorschlag |
|---|---|---|---|---|
| UXB-01 | HIGH | workflow-help-desktop-1440.webp | Einleitungstext doppelt (UX-05); ~40 % Leerfläche unten | Dopplung entfernen; Modal-Höhe an Inhalt anpassen |
| UXB-02 | MEDIUM | merkliste-desktop-1440.webp | Zeigt Profilseite statt Merkliste; dunkle Karten auf dunklem Grund | Echte Merkliste neu erfassen (analog 08/14); Kartenkontrast prüfen |
| UXB-03 | MEDIUM | merkliste-mobile-390.webp | Mobile-Drawer weitgehend leer (~60 %), keine Merklisten-Zusammenfassung | Echte Merkliste mobil erfassen; ggf. kompakte Zusammenfassung anbieten |
| UXB-04 | LOW | allgemeine-benutzerhilfe-desktop-1440.webp | Hell/Dunkel-Mix (helle Profilseite vs. dunkle Ansichten) | Theme-Konsistenz prüfen |
| UXB-05 | LOW | mehrere | Sehr kleine Footer-Texte | Mindestgröße prüfen |

## Grenzen dieser Analyse
- Statische Bildanalyse, keine Interaktion/Scrollmessung; Kontrastwerte nicht numerisch bestimmt.
- Die Screenshots stammen aus gemockten lokalen Captures (synthetische Daten), nicht aus Production.
- Der VL-Befund zur Merkliste beruht auf Sichtprüfung der Bilder und deckt sich mit der bekannten schwachen Quellzuordnung (Profil-/Menü-Assets statt Merkliste-Capture) → merken als Nachcapture-Kandidat.
