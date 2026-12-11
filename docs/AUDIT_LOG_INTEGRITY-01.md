# AUDIT LOG INTEGRITY 01 — Zusammenführung doppelter Einträge

Stand: 2026-12-11 · Branch: `release/audit-reporting-01` · Auftrag: `MAYS-AUDIT-REPORTING-RELEASE-01D`, Punkt 3

## 1. Gegenstand

Bei der Konsolidierung des Logs wurden Titel-Gruppen mit Mehrfacheinträgen zusammengeführt.
Damit stellt sich die Frage, ob dabei **unterschiedliche** Inhalte verloren gegangen sind. Die
Behauptung „nichts verloren" ist ohne Vergleichsbasis nicht prüfbar; deshalb wurde eine Sicherung
außerhalb der Repositories dauerhaft abgelegt und die Prüfung nachvollziehbar geführt.

## 2. Sicherung

| Feld | Wert |
|---|---|
| Ablage | `~/backups/audit-evidence/AI_AUDITLOG-pre-merge-2026-12-11.md` |
| SHA-256 | `fdfb3f42f654aba5d2b4e6b2fefb398eb646ad8e897d9249e0bcaac616339de8` |
| Größe / Zeilen | 1 068 130 Bytes / 11 553 |
| Blöcke | 737 |
| Rechte | `0400` (nur lesend) |
| Lage | **außerhalb** beider Projekt-Repositories |

Begleitdatei `README.md` im selben Verzeichnis dokumentiert Herkunft, Prüfergebnis und die
Veröffentlichungsregel. Die Sicherung enthält **unredigierte** Identifikatoren und wird deshalb
weder committet noch veröffentlicht.

## 3. Verfahren

Verglichen wurde die Sicherung (Stand vor der Zusammenführung) mit dem Logstand nach der
Zusammenführung, vor der Redaktion (`git show d94a6b6d:docs/AI_AUDITLOG.md`). Verglichen wurden
Blöcke, blockweise Zeilenmengen und Zeilenhäufigkeiten.

## 4. Ergebnis

| Prüfung | Ergebnis |
|---|---|
| Blöcke | 737 → 730 (7 Blöcke in 6 Titel-Gruppen zusammengeführt) |
| Blöcke ohne Entsprechung im Ergebnis | 0 |
| Titel-Gruppen mit Mehrfachblöcken | 6 — jede enthält die **vollständige Vereinigung** der Zeilen ihrer Vorgänger |
| Unvollständige Einzelblöcke | 0 |
| Vollständig verlorene Zeileninhalte | 0 |
| Zeilen in geringerer Anzahl | 38 — ausschließlich identische Dubletten innerhalb zusammengeführter Gruppen |
| Nur im Ergebnis vorhandene Zeilen | 76 — die `- Log: NOT_LINKED`-Erklärungen und eine reparierte Verweiszeile |

Damit ist belegt: die Zusammenführung hat **keine unterschiedlichen Inhalte** entfernt. Die
Abweichung zwischen der früheren Angabe „8 Einträge entfernt" und den hier gemessenen 7 Blöcken
ist eine Zählweise (Blöcke gegen Titel-Gruppenmitglieder); maßgeblich ist die gemessene Zahl.

## 5. Grenzen

- Die Prüfung vergleicht Textzeilen, keine Semantik. Eine inhaltlich falsche, aber unveränderte
  Zeile bleibt unentdeckt.
- Die Sicherung liegt außerhalb der Versionskontrolle. Sie ist an den Arbeitsplatz gebunden; ein
  Verlust der Datei macht die Prüfung nicht wiederholbar, das Ergebnis bleibt aber dokumentiert.
- Die Sicherung ist nicht Teil des Releases und wird nicht ausgeliefert.
