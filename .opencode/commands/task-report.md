---
description: Execution Log und Audit-Eintrag für einen Task nachziehen (16 Pflichtpunkte)
---

Erstelle oder aktualisiere die Audit-Dokumentation für **$1**.

## 1. Execution Log
Datei: `docs/reports/<NO>-<TASK-ID>-EXECUTION_LOG.md`

Pflichtpunkte in dieser Reihenfolge und Formulierung nach
`docs/templates/EXECUTION_LOG_TEMPLATE.md`:

1. current status · 2. audit date/time · 3. current Git branch and HEAD ·
4. audit scope · 5. completed audit sections · 6. actual findings ·
7. evidence / file references · 8. GREEN/YELLOW/ORANGE/RED/GRAY ·
9. Terraform checks actually executed and their results · 10. Git status ·
11. files changed, if any · 12. explicit confirmation when no files were changed ·
13. open questions · 14. risks · 15. recommended next actions ·
16. current resume point

## 2. Audit-Log
`docs/AI_AUDITLOG.md`: ein Eintrag mit Datum, Task-ID, Typ, Scope, Evidence,
Gates und „kein Merge/Push/Deploy", sofern zutreffend.

## 3. Audit-Index
`docs/AI_AUDITINDEX.md`: Zeile `<Task-ID> | <Report-Pfad> | <Status>`.
Jede Referenz muss auf eine **existierende** Datei zeigen — verwaiste Links sind
ein Acceptance-Fehler.

## 4. Regeln
- Nur belegte Fakten. Nicht gelaufene Prüfungen als `NOT_RUN` mit Grund.
- Testzahlen und Modellangaben nur, wenn tatsächlich beobachtet.
- Unbekannte Werte als `UNKNOWN`.
- Keine erfundene Evidenz, keine geschätzten Kosten.

Gib am Ende aus, welche Dateien geschrieben wurden und ob alle Referenzen auflösen.
