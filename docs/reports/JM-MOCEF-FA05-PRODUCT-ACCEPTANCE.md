# JM-MOCEF-FA05 — Product Acceptance

**Status:** MODULAR GATES PASS — INDEPENDENT REVIEW PASS — COMBINED LIVE E2E PENDING
**Basis:** `aff497b5` (FA02-Closure + FA03 + FA04) · **Version:** 2.13.0 unverändert
**Zielversion:** 2.14.0 Kandidat, keine Versionsänderung

## 1. Modulmatrix A–E

| Modul | Prüfung | Ergebnis |
|---|---|---|
| **A — Markdown Exchange Engine & Schema Registry** | Parser, one-block rule, Validierung, Preview, keine Ausführung | Modultests + FA02/FA04 E2E PASS |
| **B — Application Import/Export** | Export, synthetischer Import, Preview, Remote-Sperre, sequenzielle Übernahme | FA02 Browser-Gate PASS |
| **C — Career Dashboard** | Kennzahlen aus autorisiertem Snapshot, keine erfundenen Werte | FA03 Tests/visuelle Evidenz PASS |
| **D — Personal Career Context** | Fakten, Provenienz, Synthetik, Review, Export/Import, Session-Reload | FA04 E2E PASS |
| **E — Integration/Security/Privacy/Release** | Session-/RIS-Grenzen, Owner-Kontrolle, Threat-Model, Gates | Regression/Audit/Release-Gates |

## 2. Durchgängiger Workflow (modular belegt)

| Schritt | Evidenz |
|---|---|
| 1. Bewerbungsdaten exportieren | bestehender MOCEF-Export + FA02 Workspace |
| 2. Synthetische KI-Ergänzungen importieren | FA02 Workspace-Import |
| 3. Validierung und Vorschau | FA02 `.mocef-preview` |
| 4. Kontrollierte sequenzielle Übernahme | FA02 4/4 Modi 2/2 abgeschlossen |
| 5. Dashboard-Aktualisierung | FA03 `computeCareerDashboard` aus Snapshot |
| 6. Persönliches Karrierewissen | FA04 Exchange, explizite Bestätigung |
| 7. Career Planning / nächste Schritte | FA04 `CareerPlanningPanel` |
| 8. Erneuter Export + Reload | FA04 Export/Import + Session-Restore |

Die Schritte werden über die vorhandenen FA02-/FA03-/FA04-Gates modular belegt; ein einzelner kombinierter Live-Durchlauf wurde nicht behauptet und bleibt wegen fehlender RIS-Schreibfreigabe ausgeschlossen. Commander: OpenCode DeepSeek V4.1 Flash; Reviewer: Claude Haiku 5.5.

## 3. Security & Privacy

- Remote-Writes bleiben strukturell blockiert; keine neue RIS-API.
- Preview/Fingerprint/expectedVersion/Idempotenz sind durch FA02-Tests abgedeckt.
- Import erzeugt keine Einwilligung und keine Autorisierung.
- SessionStorage ist tab-lokal, wird bei Auth-Wechsel/Reset gelöscht.
- Keine erfundenen Daten, Kennzahlen oder Quellen.
- Keine Live-Schreiboperation, kein Deployment, kein Main-Merge.

## 4. Verifikation

| Prüfung | Ergebnis |
|---|---|
| FA02 Visual + funktional | 6 Layout-Kombinationen PASS; 4/4 Modi 2/2 |
| FA03 Dashboard | 180/180 Modultests; visuelle Evidenz |
| FA04 Exchange/Planning | 6/6 Browser-Kombinationen PASS; Reload/Restore, unbestätigter Apply blockiert, Reset geprüft |
| Build | PASS |
| Vollsuite | **3158 PASS / 5 skipped** |
| `release:verify` | **6/6 PASS** |
| Audit / Report-Index | **PASS** |

## 5. Independent Review / Grenzen

**PASS** durch Claude Haiku 5.5 (`opencode-go/claude-haiku-5-5`, Session `ses_d90500cc3ffeY5p4v74eVLJBN7`).

1. Combined Live-E2E der acht Schritte bleibt ausdrücklich offen und wird nicht behauptet.
2. Auth-Expiry-/Remote-Logout-Pfad und Live-RIS/Cognito-Schreib-/Mehrbenutzer-Abnahme bleiben residual.
3. Die modulare Abnahme ersetzt keinen autorisierten Live-E2E gegen RIS.


## Finale Abnahme (JM-MOCEF-FINAL-ACCEPTANCE-01)

### Trust-Modell beim Import (verschärft)
- Ein **neuer** Fakt aus einem Import wird auf `self_reported` begrenzt — unabhängig davon, ob die referenzierte Quelle synthetisch ist. Das Deklarieren einer Quelle ist keine Verifikation.
- Ein Fakt, der im Basiskontext **bereits** existiert, behält seinen geprüften Evidenzstatus; `reviewStatus` wird immer auf `pending_user_review` gesetzt.
- `sourceIds` bleiben unverändert erhalten — Provenienz wird nicht erfunden und nicht entfernt.
- Nachweis: `src/lib/career/contextTrust.test.ts` (6 Tests).

### Doppel-Apply geschlossen
Der `baseContext`-Effekt setzt Vorschau, Bestätigung und Issues jetzt **immer** zurück; nur der Erfolgsstatus überlebt eine eigene Übernahme. Eine veraltete Vorschau kann nicht ein zweites Mal angewendet werden (`CareerContextExchange.test.tsx`, Test „zweite Übernahme").

### Testergebnisse
| Prüfung | Ergebnis |
|---|---|
| Gesamtsuite (Stand `df4d2824`) | **3164 pass / 5 skipped / 0 failed** |
| Career-Suite nach der Trust-Verschärfung | **6/6** (neu) + 43 bestehende |
| Build | OK |
| `release:verify` | 6/6 |
| `audit:check` | PASS |

### Session- und RIS-Grenzen
- Karriere-Kontext liegt ausschließlich im `sessionStorage` des Tabs; Reload im selben Tab stellt ihn wieder her, Schließen des Tabs löscht ihn. Kein RIS-Store, kein Durable Profile.
- Auth-Wechsel löscht den Sessionkontext (Effekt auf `isAuthenticated`).
- Keine Live-RIS-Schreiboperation in dieser Abnahme.

### Offen
- Independent Review der letzten zwei Änderungen (Guard-Slot).
- Kombinierter A–G-Browserlauf als ein Durchlauf (modular belegt).
- Eigener Test für Auth-Expiry/Logout (Verhalten vorhanden, Test fehlt).
