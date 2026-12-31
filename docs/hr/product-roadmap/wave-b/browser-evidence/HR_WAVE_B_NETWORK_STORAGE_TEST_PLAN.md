# HR Wave B — Network & Storage Isolation Test Plan (future, not executed)

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` / `WAVE-B-BROWSER-EVIDENCE-RECONCILIATION-01` |
| Ausführungsmodus | `DOCS_ONLY_EVIDENCE_RECONCILIATION` |
| Datum | 2026-12-31 |
| Branch | `docs/m-hr-product-roadmap-01` |
| Baseline lokal | `b6b37aaffcb8e2264644de08c31f996bfab1cddd` |
| Primärquelle | `Mays-Jobsearch-HR-Wave-B-Browserbericht-2026-12-31.pdf` · 10 S. · SHA-256 `5e8fba34730964a998876cde9eeed51aad98dac956bd04c0261b59496c745dd2` · `VERIFIED_LOCAL_PDF` |
| Getesteter Produktstand | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7` |
| Wave B | `PLANNING_APPROVED_IMPLEMENTATION_NOT_AUTHORIZED`; `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`; `WAVE_B_ACCEPTANCE: NOT_STARTED` |
| Offizielle WB-AC | `12` / `0 PASS` / `0 FAIL` / `12 NOT_STARTED` — unverändert |
| Owner-Beschluss | `OD-HR-WAVE-B-SCOPE-01` — `APPROVED` (unverändert; `implementationAuthorizations: 0`) |
| Grenzen | Keine Produkt-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine Browser-/Produkt-/Screenreader-/Build-Ausführung; kein Push/PR/Merge/Release/Tag/Deployment; keine externe AI. |

## 1. Status und Grenzen

```yaml
HR_TARGET: A_LOCAL_HR_ASSISTANT
DATA_HANDLING: IN_MEMORY
EXTERNAL_AI: NOT_AUTHORIZED
NEW_PERSISTENCE: NOT_AUTHORIZED
NEW_HR_BACKEND: NOT_AUTHORIZED
NETWORK_STORAGE_INSTRUMENTATION: NOT_RUN
CURRENT_UI_OBSERVATION: "WB-T12 PARTIAL: lokale Auswahl/Reset beobachtet; nichts exportiert; keine vollständige Netzwerk-/Storage-Instrumentierung"
```

- **Keine instrumentierten Tests in diesem Auftrag.** Dies ist ein später ausführbarer Prüfplan; keine Sicherheits-/Isolationseigenschaft wird als unabhängig bestätigt.
- **Keine neuen Produkt-/Backend-/Persistenz-/AI-Funktionen**; bestehende Target-A-Grenzen bleiben. Erwartete Basisrequests werden von HR-spezifischen Requests getrennt.
- **Umgebung:** sauberes Browserprofil ohne Erweiterungen; Netzwerk-/Konsole/Storage-Instrumentierung (z. B. DevTools/HAR) nach separater Freigabe; synthetische Daten; keine echten HR-Daten.
- **Konsole B4:** Auftrag zur späteren Abklärung von `Error sending browser metadata to extension: [object Object]` (Kandidat `WB-EV-CONSOLE-01`); keine Ursache/Ursachenzuordnung vorwegnehmen.

## 2. Testmatrix (10 Prüfbereiche, alle `NOT_RUN`)

| testId | Prüfbereich | Vorgehen | Erwartete Target-A-Grenze | Erforderlicher Nachweis | currentStatus |
| --- | --- | --- | --- | --- | --- |
| `WB-NET-01` | Erwartete Basisrequests | Clean-Profil; App ohne HR-Aktion laden; Netzwerk-/Konsolen-Baseline erfassen. | Nur bekannte App-/Auth-/Infrastruktur-Basisrequests; keine neue HR-Datenübertragung. | Baseline-HAR/Netzwerkprotokoll, Zeitstempel, URL-/Methodenübersicht (redacted). | `NOT_RUN` |
| `WB-NET-02` | Neue HR-Requests | HR-Bereiche öffnen und lokale UI bedienen; Netzwerk mit Baseline vergleichen. | Keine neuen HR-Backend-/Persistenz-Requests; Target A In-Memory. | Vorher/Nachher-Netzwerkvergleich; unerwartete Requests benennen. | `NOT_RUN` |
| `WB-NET-03` | Netzwerkaktivität durch Suche | HR-Suche mit synthetischen Begriffen; Filter/Aufklappen; Netzwerk/Konsole prüfen. | Read-only lokale Suche; keine neuen externen Requests; keine Speicherung. | Netzwerkprotokoll je Suchschritt, Ergebnisvergleich. | `NOT_RUN` |
| `WB-NET-04` | Netzwerkaktivität durch Analyse | Synthetische Anforderung/Prozess analysieren; lokale Ausführung beobachten. | Deterministische lokale Analyse; kein externer AI-/API-Aufruf. | Netzwerkprotokoll; Bestätigung keine externen Calls; keine Datenübertragung. | `NOT_RUN` |
| `WB-NET-05` | Netzwerkaktivität durch Demo-Reset | Aktivität/Zustand ändern; Demo-Reset ausführen; Netzwerk vergleichen. | Nur lokaler UI-Zustand; kein Backend-/Persistenz-Request. | Netzwerk-/Konsolenprotokoll vor/nach Reset. | `NOT_RUN` |
| `WB-NET-06` | Session-Storage | Vor/nach HR-Aktionen Session-Storage-Snapshot vergleichen (synthetische Daten). | Keine HR-Daten-/Zustands-Persistenz in Session-Storage durch Target-A-Funktionen; ggf. bestehende App-Schlüssel dokumentieren. | Storage-Snapshot-Diff, Schlüssel/Werte redigiert; Abweichung benennen. | `NOT_RUN` |
| `WB-NET-07` | Local-Storage | Vor/nach HR-Aktionen Local-Storage-Snapshot vergleichen (synthetische Daten). | Keine HR-Daten-/Zustands-Persistenz in Local-Storage durch Target-A-Funktionen; ggf. bestehende Sprache/App-Schlüssel dokumentieren. | Storage-Snapshot-Diff, Schlüssel/Werte redigiert; Abweichung benennen. | `NOT_RUN` |
| `WB-NET-08` | Persistente Datenänderungen | Reload/Unmount/neue Sitzung nach lokalen HR-Eingaben prüfen. | Keine dauerhafte HR-Datenspeicherung; lokale In-Memory-Entwürfe gehen verloren/bleiben sitzungsgebunden. | Sitzungs-/Reload-Protokoll; Storage-/Netzwerkbeleg; keine HR-Daten nach Neustart erwartet. | `NOT_RUN` |
| `WB-NET-09` | Externe Requests | Alle HR-Aktionen mit Netzwerkprotokoll auf fremde Hosts prüfen. | Keine externen Requests/AI-Dienste; Target A lokal. | Vollständige Host-/Request-Übersicht; unerwartete externe Calls eskalieren. | `NOT_RUN` |
| `WB-NET-10` | Fehler-/Retry-Verhalten | Offline/Netzwerkfehler simulieren; HR-Aktionen und Retry-Verhalten beobachten. | Kein unkontrollierter Retry externer HR-/AI-Aufrufe; lokale Fehlermeldung verständlich; keine zusätzlichen Kosten. | Fehler-/Retry-Protokoll, Konsolen-/Netzwerkbeleg, UI-Meldung. | `NOT_RUN` |

## 3. Ausführungsregeln (später)

1. Nur nach separater ausdrücklicher technischer/Test-Freigabe; kein Browser-/Testlauf in diesem Auftrag.
2. Sauberes Profil, Baseline vor HR-Aktion, danach jede HR-Aktion isoliert messen; Netzwerk, Konsole, Session-/Local-Storage und UI-Zustand korrelieren.
3. Keine echten HR-/Bewerberdaten, keine externen AI-Dienste, keine Produkt-/Build-Änderung; keine Secrets in Protokollen.
4. Jeden unerwarteten Request/Storage-Write als Befund dokumentieren; keine Sicherheits-/Isolationseigenschaft ohne Nachweis behaupten.
5. `WB-T12` bleibt `PARTIAL_EVIDENCE_FOR_AC`; `WB-AC-11` bleibt `NOT_STARTED`, bis formale Prüfung/Abnahme separat erfolgt.
