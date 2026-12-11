---
description: Unabhängiges Review in einer eigenen Background-Session anfordern
agent: reviewer
subagent: true
---

Prüfe **$1** unabhängig.

Vorgehen:
1. Lies den tatsächlichen `git diff` und den umgebenden Code — nicht nur die Beschreibung.
2. Prüfe: Scope eingehalten? Unnötige Änderungen? Regressionen? Tests vorhanden und
   aussagekräftig? Secrets? Neue Dependencies? Ungewollte Architekturänderung?
3. Prüfe die Audit-Pflicht: Execution Log vollständig (16 Punkte)? `AI_AUDITLOG.md`
   und `AI_AUDITINDEX.md` aktualisiert? Zeigen alle Referenzen auf existierende Dateien?
4. Prüfe die Unabhängigkeit: dein Modell muss sich vom Implementer und vom Task
   Commander unterscheiden. Ist das nicht der Fall, sag es ausdrücklich und bewerte
   das Review als nicht vollständig unabhängig.

Ausgabe: Findings nach Schweregrad mit `Datei:Zeile`, fehlende Tests,
Regressionsrisiken, Audit-Lücken, Independence-Statement.
Kein PASS ohne Beleg. Read-only: keine Datei ändern, keine Shell.
