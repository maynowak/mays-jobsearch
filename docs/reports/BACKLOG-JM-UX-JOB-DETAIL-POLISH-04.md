# Backlog — JM-UX-JOB-DETAIL-POLISH-04

| ID | Sev | Befund | Vorschlag |
|---|---|---|---|
| POL-01 | LOW | Tooltip liegt weiterhin im `<summary>`; zugänglicher Name nur per `aria-hidden` neutralisiert | Indikator außerhalb der Summary-Zeile rendern |
| POL-02 | LOW | „Details in der Jobdetail-Ansicht" erscheint auch, wenn kein Dialog verdrahtet ist | Hinweis nur bei vorhandenem `onOpenDetail` |
| POL-03 | LOW | CSS-Zusicherungen prüfen Quelltext, nicht Layout | Layout-Assertions in den Browser-Harness verlagern |
| POL-04 | MEDIUM | `truncated` erfordert zwei Signale, aber „1 strukturell + fehlendes Satzende" genügt — bewusste Abwägung, damit B06 nicht auf `suspected` fällt | Beobachten an echten Anzeigen; ggf. nachschärfen |
| POL-05 | LOW | Kurze Listeneinträge (≤3 Zeichen, kein Akronym) können `suspected` statt `complete` ergeben | Sichere Richtung; Fehlalarmrate beobachten |
| POL-06 | INFO | Touch-/Screenreader-Verhalten nur in jsdom simuliert | Manueller Gerätetest |
