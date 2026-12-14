# JM-MOBILE-SESSION-CONTINUITY-01 — Backlog (nur Dokumentation)

| Feld | Wert |
|---|---|
| Priorität | **HIGH** |
| Abhängigkeit | `JOB_DETAIL_POLISH_COMPLETION` |
| Status | **nicht begonnen** — diese Mission dokumentiert ausschließlich |

## Owner-Befund
Nach kurzem Verlassen des mobilen Browsers oder nach Aktivierung des Lesemodus geht der Arbeitszustand möglicherweise verloren; der Lebenslauf muss erneut verarbeitet werden.

## Referenzen
`docs/contracts/JOBMATCHER-API-SESSION-BOUNDARY-01.md`, `PERSISTENCE-BOUNDARY-01`, `JM-MULTITAB-SESSION-INTEGRITY-01`, bestehende Privacy-/Retention-Verträge.

## Verbindlicher Prüfumfang
S01 tatsächlich genehmigte Aufbewahrungszeiten · S02 anonymer Gastmodus · S03 angemeldete Nutzer · S04 Background/Foreground · S05 Freeze/Resume und Lesemodus · S06 Reload und Tab-Restoration · S07 Auth-Refresh und Session-Ablauf · S08 CV und geparste Suchprofile · S09 Suchfilter und Ergebnisse · S10 ATS-/Anschreiben-Entwürfe · S11 Logout und Benutzerwechsel · S12 explizite CV-Löschung · S13 Consent-Widerruf · S14 keine unnötigen erneuten KI-Aufrufe · S15 Tab-Isolation · S16 permanente Session-Regressionstestgruppe.

## Wichtige Unterscheidung
Eine **Memory-TTL** ist **nicht** gleichbedeutend mit garantierter mobiler Session-Wiederherstellung. Historische TTL-Angaben sind von aktuell gültigen Aufbewahrungsregeln zu trennen.

## Scope-Grenze dieser Mission
Keine Session-Implementierung, keine TTL-Änderung, keine neue CV-Persistenz, keine neue Speicherung personenbezogener Daten, keine Auth-Änderung.
