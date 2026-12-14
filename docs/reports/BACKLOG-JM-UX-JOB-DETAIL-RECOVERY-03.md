# Backlog — JM-UX-JOB-DETAIL-RECOVERY-03

Stand: Release 2.14.2 vorbereitet. Keine dieser Positionen blockiert die Auslieferung; sie sind bewusst persistiert, nicht stillschweigend geschlossen.

## Produkt-Backlog

| ID | Sev | Befund | Herkunft | Vorgeschlagene Behandlung |
|---|---|---|---|---|
| REC-01 | LOW | Vorschau schneidet an UTF-16-Grenzen (Emoji kann ein halbes Surrogat erzeugen) | Review | Schnitt über Codepoints (`Array.from(...).slice`) |
| REC-02 | LOW | Verwaister Docblock in `src/lib/atsJobHandoff.ts` über `canLoadMoreDescription` | Review | Kommentar entfernen |
| REC-03 | LOW | Manueller „vollständig laden" hat keinen Ref-Guard; Doppelklick theoretisch möglich | Review | Ref-Guard analog Auto-Load |
| REC-04 | LOW | Fehlende Tests: StrictMode-Doppelmount, manueller Load, Emoji-Schnitt, „geladen aber unzureichend" | Review | Testfälle ergänzen |
| REC-05 | MEDIUM | Karten-ATS meldet die Herkunft (`original`/`reloaded`) nicht | Review, **vorbestehend** (per Diff belegt) | Karten auf `loadJobDescriptionOutcome` umstellen |
| REC-06 | MEDIUM | `RemainingCard` nutzt einen eigenen Loader neben dem Dialog-Loader | Review, **vorbestehend** | Auf gemeinsamen Klassifikationspunkt ziehen |

## Werkstatt-Backlog

| ID | Befund | Vorgeschlagene Behandlung |
|---|---|---|
| REC-W01 | Abgeschlossene Guard-Slots werden nicht freigegeben (Slot-PID = langlebiger `opencode serve`, 6 h TTL, kein Reclaim-CLI) | Automatische Bereinigung abgeschlossener Slots; separates Ticket, **nicht** in Produktmissionen |
| REC-W02 | `buildDescriptionPreview` ist in beiden Karten dupliziert | Gemeinsames Modul unter `src/lib/` |

## Nicht Teil dieses Backlogs

MOCEF- und SEO-Themen (außerhalb des Missionsscopes), Live-Provider-Verhalten außerhalb der Fixtures (unverifiziert).
