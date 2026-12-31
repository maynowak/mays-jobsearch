# HR Wave B — Screenreader Completion Proposal

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-WAVE-B-TARGETED-FIX-01` |
| Parent Task | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `OWNER_REVIEW_AND_FIX_DECISION_PREPARATION` |
| Execution Mode | `DOCS_ONLY_DECISION_PREPARATION` |
| Datum | 2026-12-31 |
| Branch | `docs/m-hr-product-roadmap-01` |
| Baseline lokal | `f76556ed71a9d351f3a5419dba0e4bc4e9693f01` · Tree `ba155464f55f9d32fc37da63a9dacf5b981a178f` |
| Expected Remote | `c7a44cdcd532e65c47dfade66eeb41479341244e` — unverändert, kein Push |
| Getestetes Produkt | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` · `a88c2f7` (erwartete SHA `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef`) |
| Produktziel | `A_LOCAL_HR_ASSISTANT` |
| Wave B | `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED` · `WAVE_B_FORMAL_ACCEPTANCE: NOT_GRANTED` |
| Grenzen | Nur Dokumentation/Entscheidungsvorbereitung. Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine neuen Browser-/Produkt-/Screenreader-Tests; kein Push/PR/Merge/Release/Tag/Deployment; keine externe AI. |

## 1. Ausgangslage

- **TA-Gesamtstatus:** 16 Fälle; `TA_PASS: 0`, `TA_FAIL: 0`, `TA_PARTIAL: 16`, `TA_NOT_RUN: 0`, `TA_BLOCKED: 0`. Tastatur/Fokus/Visuell: 14 PASS, 2 PARTIAL, 0 FAIL.
- **Screenreader-Smoke:** Orca 46.1 + Firefox 155.0 (headed, AT-SPI2 2.52.0, speech-dispatcher) — tatsächliche Speech-Outputs beobachtet; **keine** menschliche Audio-Rückhörung; vollständige manuelle 16-Fall-Matrix **nicht abgeschlossen**; `WCAG_CONFORMANCE: NOT_VERIFIED`.
- **Beobachtete Smoke-Ansagen (Auszug):** Seitenorientierung (21 Orientierungspunkte/15 Überschriften), Suchlabel, „1 Treffer · 1 Bereich“, Ergebnisansage, Filter-Toggle, BLOCK-Toggle, „Keine Treffer im lokalen HR-Workspace.“
- **Verfügbarkeit:** Orca 46.1 und Firefox 155.0 in der lokalen Linux-Umgebung vorhanden (Smoke erfolgreich); NVDA ist nicht installiert/nicht in Linux verfügbar (Windows-Umgebung nicht verifiziert); externe Umgebung/Ressource nur nach separater Freigabe.

## 2. Vorgeschlagene spätere manuelle Prüfung (nicht ausgeführt)

| Bereich | Vorgesehene Abdeckung |
| --- | --- |
| Umfang | Alle 16 TA-Fälle gemäß [`../evidence-tests/HR_WAVE_B_ACCESSIBILITY_RESULTS.md`](../evidence-tests/HR_WAVE_B_ACCESSIBILITY_RESULTS.md) / Testplan; Fokus insbesondere `WB-EV-FOCUS-01` (`interview:objective`, `interview:question`, editierbares Ziel) |
| Umgebungen | Orca 46.1 + Firefox 155.0 (lokal verfügbar; bevorzugt); optional NVDA + Firefox, falls eine geeignete Windows-Umgebung verfügbar gemacht wird; abweichende Umgebung nur dokumentiert |
| Testdaten | Ausschließlich synthetisch; keine echten HR-/Bewerberdaten; keine Nachrichten/Exports; keine Produktänderung |
| Menschliche Verifikation | Tatsächliche Sprachausgabe/Ansagen und Bedienung durch geschulte Person; keine Simulation; keine automatische PASS-Vergabe |
| Nachweisformat | Je Fall: Umgebung/Version/OS, Schritte, erwartete/beobachtete Ansage, Ergebnis (PASS/FAIL/PARTIAL/NOT_RUN/BLOCKED), Einschränkungen, optional PII-freier Screenshot; keine WCAG-Behauptung |
| Abhängigkeiten | `OD-HR-WB-FOCUS-01` (B1) und `WB-EV-FOCUS-01`; F05-Labelstatus (`OD-HR-WB-F05-01`); `WB-OD-05` Planung unverändert; keine Implementierung |

## 3. Entscheidungsoptionen

| Option | Bedeutung | Empfehlung |
| --- | --- | --- |
| **C1** `AUTHORIZE_SEPARATE_MANUAL_SCREENREADER_TEST` | Spätere separate manuelle Screenreader-Testphase mit menschlicher Verifikation autorisieren; Ausführung nicht in diesem Auftrag. | **Empfohlen** |
| **C2** `REQUEST_EXTERNAL_ACCESSIBILITY_REVIEW` | Externe unabhängige Accessibility-Prüfung anfragen, falls interne Kapazität/Umgebung fehlt. | Alternative bei fehlender interner Kapazität; keine automatische Beauftragung |
| **C3** `DEFER_WITH_DOCUMENTED_RISK` | Vollständige manuelle Prüfung aufschieben; Restlücke dokumentiert lassen. | Mögliche Vertagung; Accessibility-Evidenz bleibt unvollständig |

## 4. Entscheidungsvorlage / Empfehlung

```yaml
decisionId: OD-HR-WB-SCREENREADER-01
relatedFinding: TA Accessibility 16 Fälle / SCREENREADER SMOKE_PARTIAL / WB-EV-FOCUS-01 / WB-AC-05
currentStatus: PENDING_OWNER
decisionQuestion: Soll eine separate, später freizugebende vollständige manuelle Screenreader-Prüfung (C1) autorisiert, eine externe Accessibility-Prüfung
  (C2) erwogen oder die Restlücke dokumentiert vertagt werden (C3)?
options:
- optionId: C1
  label: AUTHORIZE_SEPARATE_MANUAL_SCREENREADER_TEST
  description: Eine separate spätere manuelle Screenreader-Testphase autorisieren (Orca 46.1 + Firefox 155 als verfügbare Umgebung; NVDA/Firefox
    optional, falls verfügbar), mit menschlicher Audio-Verifikation und strukturiertem Nachweisprotokoll; Ausführung nicht in diesem Auftrag.
  consequences: Ermöglicht belastbare Accessibility-Evidenz und Vorbereitung für B1/Fokus; erfordert menschliche Sitzung/Umgebung und separate
    Freigabe; keine Produktänderung.
- optionId: C2
  label: REQUEST_EXTERNAL_ACCESSIBILITY_REVIEW
  description: Eine externe unabhängige Accessibility-Fachprüfung anfragen, falls interne menschliche Verifikation/Kapazität nicht ausreicht.
  consequences: Höhere Unabhängigkeit, aber externer Aufwand/Abhängigkeit; keine automatische Beauftragung/Kosten in diesem Auftrag.
- optionId: C3
  label: DEFER_WITH_DOCUMENTED_RISK
  description: Vollständige manuelle Screenreader-Prüfung aufschieben und die Restlücke/Risiken dokumentieren.
  consequences: Kein Aufwand jetzt; Accessibility-Evidenz bleibt unvollständig; keine WCAG-/formale Abnahme möglich.
recommendedOption: C1
rationale: Orca 46.1 + Firefox 155 sind in der Umgebung tatsächlich vorhanden und haben im Smoke echte Speech-Outputs geliefert; die vollständige
  16-Fall-Matrix und menschliche Audio-Rückhörung fehlen jedoch. C1 schließt diese Evidenzlücke mit der vorhandenen Infrastruktur und klärt zugleich
  die Grundlage für B1/Fokus, ohne Produktänderung oder automatische Abnahme.
evidence:
- 'HR_WAVE_B_TEST_EXECUTION_REPORT.md: TA 16 PARTIAL; SCREENREADER SMOKE/PARTIAL; vollständige manuelle Matrix nicht abgeschlossen'
- 'HR_WAVE_B_ACCESSIBILITY_RESULTS.md/.json: Orca 46.1 + Firefox 155.0 Smoke, AT-SPI2 2.52.0, speech-dispatcher; tatsächliche Speech-Outputs beobachtet;
  keine menschliche Audio-Rückhörung; keine WCAG-Behauptung'
- 'HR_WAVE_B_FINDINGS_REGISTER.md: WB-EV-FOCUS-01 reproduziert; F05 LOW/OPEN; TA-Fälle 16 PARTIAL'
- TA_ACCESSIBILITY total 16, pass 0, fail 0, partial 16, notRun 0; keyboard/focus/visual 14 PASS, 2 PARTIAL, 0 FAIL
scopeBoundaries:
- Keine Testausführung, keine Browser-/Screenreader-Sitzung in diesem Auftrag; nur Entscheidungsvorbereitung.
- Keine Simulation von Ansagen, keine WCAG-Konformitätsbehauptung, keine automatische formale Abnahme.
- C1 würde nur eine spätere, separat freizugebende manuelle Prüfung vorbereiten; keine Implementierung/Produktänderung.
- Keine Änderung bestehender Owner-Entscheidungen; keine neuen Kosten/Subagenten; keine externe AI.
affectedFiles:
- Keine Produktdateien; spätere Evidenz nur unter docs/hr/product-roadmap/wave-b/ (Evidence-Tests/Protokoll); Testskripte/Protokolle nur nach
  separater Freigabe; keine Datei in diesem Auftrag geändert
testRequirements:
- Spätere manuelle Session mit Orca 46.1 + Firefox 155 (und optional NVDA/Firefox, falls verfügbar); menschliche Audio-Rückhörung und dokumentierte
  tatsächliche Ansagen
- Alle 16 TA-Fälle gemäß vorbereitetem Plan, insbesondere Fokus interview:objective/Fragen-Summary/editierbare Ziele, Dialoge/Escape, Suche/Nulltreffer,
  Safety/BLOCK, Formlabels/Fehler/Stale, DE/EN, Kontrast/Zoom soweit im Plan
- 'Protokoll je Fall: Umgebung/Version/OS, synthetische Daten, Schritte, erwartete/beobachtete Ansage, Ergebnis PASS/FAIL/PARTIAL/NOT_RUN/BLOCKED,
  Einschränkungen; keine PII/Secrets; keine WCAG-Behauptung'
- Keine Tests in diesem Auftrag ausgeführt
dependencies:
- OD-HR-WB-FOCUS-01 (B1) für Fokusklärungsbedarf; C1 kann B1-evidenz liefern
- 'WB-EV-FOCUS-01 bleibt PROPOSED_PENDING_REVIEW; F05 bleibt LOW/OPEN; WB-OD-05 Planung APPROVED (implementationAuthorized: false)'
- NVDA/Firefox nicht in lokaler Linux-Umgebung verfügbar; Orca/Firefox verfügbar; externe Umgebung nur nach separater Freigabe
risks:
- Personelle/zeitliche Abhängigkeit für manuelle Sitzung; keine automatische Ausführung
- Ansagen ohne menschliche Rückhörung nur begrenzt belastbar (Orca-Debug-Log ist erste Evidenz, keine vollständige Audio-Verifikation)
- Vermischung von technischer Testevidenz und formaler Owner-Abnahme
- Unvollständige Prüfung könnte fälschlich als WCAG-konform interpretiert werden
implementationAuthorized: false
ownerApprovalRequired: true
```

**Keine Ausführung in diesem Auftrag:** keine Browser-/Screenreader-Sitzung, keine Tests, keine Ansagen simuliert; `implementationAuthorized: false`.
