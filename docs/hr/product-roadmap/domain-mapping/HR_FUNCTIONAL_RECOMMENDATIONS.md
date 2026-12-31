# HR-Functional Recommendations

| Feld | Wert |
| --- | --- |
| Task ID | `HR-FUNCTIONAL-DOMAIN-MAPPING-01` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Baseline | `docs/m-hr-product-roadmap-01` @ `50eea6ba745d68e52cc36d117f0230c040a3eeb5` |
| Gruppen | Target A Clarifications (5), Future Discovery Candidates (3), Explicitly Out of Scope (7) |
| Gesamt | 15 Empfehlungen |
| Maschinenlesbar | [`HR_FUNCTIONAL_DOMAIN_MAPPING.json`](HR_FUNCTIONAL_DOMAIN_MAPPING.json) (`recommendations`) |

> **Keine Autorisierung:** Keine Empfehlung ist eine Implementierungs-, Architektur-, Persistenz-, Integrations- oder Release-Freigabe. Keine Kosten-/Aufwandsschätzung ohne belastbare Grundlage; alle Empfehlungen sind Discovery-/Dokumentationshinweise.

## 1. Gruppe 1 — Target A Clarifications

### REC-01 — Terminologie-Glossar und konsistente Disclaimers für „Workflow“, „Approval“ und „Intelligence“ als lokale Analyse/Vorbereitung pflegen; keine operative Ausführung suggerieren.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-01 |
| DOMAIN_ID | HRD-07 (weitere: HRD-01, HRD-02, HRD-04, HRD-05) |
| DESCRIPTION | Terminologie-Glossar und konsistente Disclaimers für „Workflow“, „Approval“ und „Intelligence“ als lokale Analyse/Vorbereitung pflegen; keine operative Ausführung suggerieren. |
| RATIONALE | Dokumentations- und UI-Prüfung zeigte klare Grenzen, aber potenziell missverständliche Komponenten-/Bereichsnamen. |
| EXPECTED_USER_VALUE | Nutzer verstehen, dass Vorschläge/Prozessanalysen Denkhilfen sind und keine Freigabe, Leistungsbewertung oder Rechtsprüfung ausführen. |
| PRODUCT_SCOPE_IMPACT | Reine Klarstellung innerhalb Target A; keine Funktionserweiterung. |
| ARCHITECTURE_IMPACT | Keiner. |
| DATA_IMPACT | Keiner. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Nein |
| DEPENDENCIES | HR_FUNCTIONAL_DOMAIN_REFERENCE.md, HR_WAVE_A_PRODUCT_SPECIFICATION.md |
| OWNER_DECISION_REQUIRED | Nein |

### REC-02 — Offene Qualitäts-/A11y-Punkte F05, Back-to-Top/Demo-Reset und manuellen Screenreader-Test in separat autorisierter Wave B gezielt prüfen bzw. evidenzieren.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-02 |
| DOMAIN_ID | HRD-01 (weitere: HRD-05, HRD-07) |
| DESCRIPTION | Offene Qualitäts-/A11y-Punkte F05, Back-to-Top/Demo-Reset und manuellen Screenreader-Test in separat autorisierter Wave B gezielt prüfen bzw. evidenzieren. |
| RATIONALE | Wave-A-Acceptance führt diese als bestehende Residuals/OPEN; keine automatische Abnahme von F05/Overlap/Screenreader. |
| EXPECTED_USER_VALUE | Höhere Verlässlichkeit und Transparenz lokal angebotener HR-Assistenz; keine unbelegten A11y-/Sicherheitsbehauptungen. |
| PRODUCT_SCOPE_IMPACT | Innerhalb Target-A-Qualität; keine neue Produktdomäne. |
| ARCHITECTURE_IMPACT | Keiner in Discovery; mögliche kleine UX-/A11y-Korrektur nur nach reproduziertem Befund und separater Freigabe. |
| DATA_IMPACT | Keiner. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Nein |
| DEPENDENCIES | OD-HR-06, OD-HR-07, Wave B separate Autorisierung, HR_WAVE_A_FINDINGS_REGISTER.md |
| OWNER_DECISION_REQUIRED | Ja |

### REC-03 — HR-Settings-Platzhalter klar als nicht implementiert und Career-Kontoeinstellungen als getrennten Bereich kommunizieren; OD-HR-04 nicht vorwegnehmen.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-03 |
| DOMAIN_ID | HRD-07 (weitere: HRD-03) |
| DESCRIPTION | HR-Settings-Platzhalter klar als nicht implementiert und Career-Kontoeinstellungen als getrennten Bereich kommunizieren; OD-HR-04 nicht vorwegnehmen. |
| RATIONALE | Der Navigationsbereich ist UI_PLACEHOLDER; ohne Klarstellung könnten falsche Erwartungen an HR-Systemeinstellungen entstehen. |
| EXPECTED_USER_VALUE | Keine irreführenden Erwartungen an HR-Konten/Rollen/Einstellungen. |
| PRODUCT_SCOPE_IMPACT | Dokumentation/Kommunikation; keine Einstellungsfunktion ohne OD-HR-04. |
| ARCHITECTURE_IMPACT | Keiner. |
| DATA_IMPACT | Keiner. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Nein |
| DEPENDENCIES | OD-HR-04, HR_SETTINGS-01 |
| OWNER_DECISION_REQUIRED | Ja |

### REC-04 — Data-Workspace- und MOCEF-Grenzen klar dokumentieren: nur Read-only-Vorschau/Draft-Bibliothek, kein Export/Import/Apply; Redaktions-/Feldauswahlregeln vor jeder späteren Übertragung.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-04 |
| DOMAIN_ID | HRD-07 (weitere: HRD-01, HRD-04) |
| DESCRIPTION | Data-Workspace- und MOCEF-Grenzen klar dokumentieren: nur Read-only-Vorschau/Draft-Bibliothek, kein Export/Import/Apply; Redaktions-/Feldauswahlregeln vor jeder späteren Übertragung. |
| RATIONALE | HR-DATA-01/HR-MOCEF-01 sind IMPLEMENTED_PARTIAL; MOCEF ist Draft/unpubliziert. |
| EXPECTED_USER_VALUE | Erwartungen an Datenaustausch/Export werden nicht überhöht; Datenschutzgrenzen bleiben sichtbar. |
| PRODUCT_SCOPE_IMPACT | Dokumentation/Kommunikation innerhalb Target A; keine Export-/Import-Freigabe. |
| ARCHITECTURE_IMPACT | Keiner in Target A. |
| DATA_IMPACT | Keine zusätzliche Datenhaltung/Übertragung. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Ja |
| DEPENDENCIES | OD-HR-08, HR-DATA-01, HR-MOCEF-01 |
| OWNER_DECISION_REQUIRED | Ja |

### REC-05 — Domainenübergreifend klarstellen: Mays HR ist ein lokaler HR-Fachassistent, kein HRIS/Payroll-/ATS-/Performance-Management-/Career-Counseling-/Rechtsberatungsprodukt.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-05 |
| DOMAIN_ID | HRD-07 (weitere: HRD-01, HRD-02, HRD-03, HRD-04, HRD-05, HRD-06) |
| DESCRIPTION | Domainenübergreifend klarstellen: Mays HR ist ein lokaler HR-Fachassistent, kein HRIS/Payroll-/ATS-/Performance-Management-/Career-Counseling-/Rechtsberatungsprodukt. |
| RATIONALE | Sieben-Domänen-Abgleich zeigt viele bewusst nicht abgedeckte Domänenaufgaben; Transparenz ist Produktqualität und verhindert Fehlinterpretationen. |
| EXPECTED_USER_VALUE | Realistische Erwartung an den lokalen Assistenten; klare Grenzen zu Systemen und Fachgebieten. |
| PRODUCT_SCOPE_IMPACT | Dokumentation/Kommunikation; keine Scope-Erweiterung. |
| ARCHITECTURE_IMPACT | Keiner. |
| DATA_IMPACT | Keiner. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Nein |
| DEPENDENCIES | HR_FUNCTIONAL_DOMAIN_REFERENCE.md, HR_FUNCTIONAL_COVERAGE_MATRIX.md |
| OWNER_DECISION_REQUIRED | Nein |

## 2. Gruppe 2 — Future Discovery Candidates

### REC-06 — Optionales HR-Dokument-/Diagramm-/Export-Werkzeug (z. B. MOCEF-basierte Vorschau/Dokumentation) als Discovery-Kandidat prüfen.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-06 |
| DOMAIN_ID | HRD-07 (weitere: HRD-01, HRD-05) |
| DESCRIPTION | Optionales HR-Dokument-/Diagramm-/Export-Werkzeug (z. B. MOCEF-basierte Vorschau/Dokumentation) als Discovery-Kandidat prüfen. |
| RATIONALE | MOCEF-Draft/Validator und documentContext/visualizationContext-Metadaten vorhanden, aber kein Generator/Export/Renderer. |
| EXPECTED_USER_VALUE | Später ggf. nachvollziehbare Dokumentation lokaler HR-Vorbereitung; Nutzen noch nicht validiert. |
| PRODUCT_SCOPE_IMPACT | Erweiterung außerhalb Target A; neue Owner-Freigabe nötig. |
| ARCHITECTURE_IMPACT | Möglicher Export-/Dokument-/Render-Adapter, Redaktions-/Konfliktregeln; nicht implementiert. |
| DATA_IMPACT | Datenexport/-weitergabe mit Feldauswahl/Redaktion/Provenienz; Datenschutzprüfung nötig. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Ja |
| DEPENDENCIES | OD-HR-08, MOCEF-HR-Vertrag/Registry, Feldauswahl-/Redaktions-/Konfliktregeln |
| OWNER_DECISION_REQUIRED | Ja |

### REC-07 — Optionales Team Workspace (Persistenz, Organisationen/Rollen, Aufgaben, gemeinsame Entwürfe, Audit) als Wave-D-Discovery-Kandidat prüfen.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-07 |
| DOMAIN_ID | HRD-04 (weitere: HRD-07) |
| DESCRIPTION | Optionales Team Workspace (Persistenz, Organisationen/Rollen, Aufgaben, gemeinsame Entwürfe, Audit) als Wave-D-Discovery-Kandidat prüfen. |
| RATIONALE | HR-BACKEND-01/HR-COLLAB-01 sind NOT_IMPLEMENTED; Teamfunktionen sind optionale Zukunftsvariante. |
| EXPECTED_USER_VALUE | Später ggf. gemeinsame HR-Vorbereitung in Teams; Wert und rechtliche Zulässigkeit nicht bewertet. |
| PRODUCT_SCOPE_IMPACT | Neues Produktziel B außerhalb Target A; OD-HR-02 erforderlich. |
| ARCHITECTURE_IMPACT | Neue Persistenz/Backend/Rollen/Audit/Identity-Integration; keine Wiederverwendung von Career-Application-Semantik ohne Prüfung. |
| DATA_IMPACT | Persistente HR-/Teamdaten mit Aufbewahrung/Löschung/Audit; DSFA/Rechtsprüfung nötig. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Ja |
| DEPENDENCIES | OD-HR-02, Wave D, Sicherheits-/Rollen-/Datenschutzkonzept |
| OWNER_DECISION_REQUIRED | Ja |

### REC-08 — Optionale MOCEF-/HR-System-/ATS-Integrationsschnittstelle als Discovery-Kandidat für Wave E/F prüfen.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-08 |
| DOMAIN_ID | HRD-07 (weitere: HRD-01) |
| DESCRIPTION | Optionale MOCEF-/HR-System-/ATS-Integrationsschnittstelle als Discovery-Kandidat für Wave E/F prüfen. |
| RATIONALE | Externe Systemanbindung ist Target A ausdrücklich untersagt; MOCEF ist Draft, ATS/HRIS nicht autorisiert. |
| EXPECTED_USER_VALUE | Später ggf. kontrollierter Datenaustausch; kein aktueller Produktnutzen freigegeben. |
| PRODUCT_SCOPE_IMPACT | Neue Integrations-/ATS-Option außerhalb Target A; OD-HR-08/03 erforderlich. |
| ARCHITECTURE_IMPACT | Adapter, Vertrags-/Consent-/Konflikt-/Mandantenmodell; nicht implementiert. |
| DATA_IMPACT | Externe Übertragung/Verarbeitung; Datenminimierung, Redaktion, Sicherheit, Rechtsgrundlage nötig. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Ja |
| DEPENDENCIES | OD-HR-08, OD-HR-03, Wave E/F, Vertrags-/Sicherheits-/Datenschutzprüfung |
| OWNER_DECISION_REQUIRED | Ja |

## 3. Gruppe 3 — Explicitly Out of Scope

### REC-09 — Produktive Bewerberakten, Recruiting-Pipeline, Kandidatenauswahl/Ranking/Scoring, Kommunikationsversand, Kalenderbuchung und ATS-Integration sind für Target A ausgeschlossen.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-09 |
| DOMAIN_ID | HRD-01 (weitere: HRD-07) |
| DESCRIPTION | Produktive Bewerberakten, Recruiting-Pipeline, Kandidatenauswahl/Ranking/Scoring, Kommunikationsversand, Kalenderbuchung und ATS-Integration sind für Target A ausgeschlossen. |
| RATIONALE | Target A ist lokaler Vorbereitungsassistent; Bewerberverwaltung und operative Auswahl sind nicht autorisiert (Zielbild C/Wave F). |
| EXPECTED_USER_VALUE | Kein unmittelbarer Target-A-Nutzen; spätere separate Produktcharta nötig. |
| PRODUCT_SCOPE_IMPACT | Außerhalb Target A; keine Freigabe. |
| ARCHITECTURE_IMPACT | Würde Bewerberdatenplattform/ATS/Mandantentrennung erfordern; nicht autorisiert. |
| DATA_IMPACT | Bewerberdaten/Recruitingdaten; rechtliche/ethische/DSFA-Prüfung nötig. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Ja |
| DEPENDENCIES | OD-HR-03, separate Produktcharta Wave F |
| OWNER_DECISION_REQUIRED | Nein |

### REC-10 — Mitarbeiterleistungsmanagement, Zielvereinbarung, Performance-Reviews, KPI-/Überwachungsfunktionen sind für Target A ausgeschlossen.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-10 |
| DOMAIN_ID | HRD-02 (weitere: HRD-07) |
| DESCRIPTION | Mitarbeiterleistungsmanagement, Zielvereinbarung, Performance-Reviews, KPI-/Überwachungsfunktionen sind für Target A ausgeschlossen. |
| RATIONALE | Target A bietet höchstens indirekte Prozess-/Arbeitsrahmendiagnose; keine individuelle Leistungsbewertung oder Überwachung. |
| EXPECTED_USER_VALUE | Kein Target-A-Nutzen; potenziell hohe arbeitsrechtliche/ethische Risiken. |
| PRODUCT_SCOPE_IMPACT | Außerhalb Target A; keine Freigabe. |
| ARCHITECTURE_IMPACT | Würde Mitarbeiterdaten/Performance-Systeme erfordern; nicht autorisiert. |
| DATA_IMPACT | Beschäftigtendaten/Leistungsdaten; Betriebsrat/DSFA/Rechtsprüfung nötig. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Ja |
| DEPENDENCIES | separate Produkt-/Rechtsentscheidung |
| OWNER_DECISION_REQUIRED | Nein |

### REC-11 — Career Counseling, Laufbahnberatung, Coaching und Bewerbungsunterstützung im HR-Workspace sind ausgeschlossen; Career Workspace bleibt separates Produkt.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-11 |
| DOMAIN_ID | HRD-03 (weitere: HRD-01) |
| DESCRIPTION | Career Counseling, Laufbahnberatung, Coaching und Bewerbungsunterstützung im HR-Workspace sind ausgeschlossen; Career Workspace bleibt separates Produkt. |
| RATIONALE | HR- und Career-Produktbereich sind getrennt; keine automatische Übertragung von Career-Funktionen in HR. |
| EXPECTED_USER_VALUE | Kein Target-A-Nutzen im HR-Workspace; Career-Funktionen bleiben im Career-Kontext. |
| PRODUCT_SCOPE_IMPACT | Außerhalb Target A; keine Freigabe. |
| ARCHITECTURE_IMPACT | Keine Übertragung in HR; Career-Architektur bleibt unverändert. |
| DATA_IMPACT | Keine HR-Datenübernahme aus Career; Datenschutzgrenzen bleiben getrennt. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Ja |
| DEPENDENCIES | Produktbereichsgrenze Career/HR |
| OWNER_DECISION_REQUIRED | Nein |

### REC-12 — Employee-Relations-Fallmanagement, Konflikt-/Disziplinarverfahren, Betriebsrats-/Gewerkschaftsprozesse und echter Nachrichtenversand sind ausgeschlossen.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-12 |
| DOMAIN_ID | HRD-04 (weitere: HRD-07) |
| DESCRIPTION | Employee-Relations-Fallmanagement, Konflikt-/Disziplinarverfahren, Betriebsrats-/Gewerkschaftsprozesse und echter Nachrichtenversand sind ausgeschlossen. |
| RATIONALE | Kommunikationsvorlagen/Prozess-/Freigabeanalysen sind nur Entwurfs-/Vorbereitungshilfen; kein Case Management/Versand. |
| EXPECTED_USER_VALUE | Kein Target-A-Nutzen; hohe Vertraulichkeits-/Rechtsanforderungen. |
| PRODUCT_SCOPE_IMPACT | Außerhalb Target A; keine Freigabe. |
| ARCHITECTURE_IMPACT | Würde Fallmanagement/Kommunikationsintegration erfordern; nicht autorisiert. |
| DATA_IMPACT | Beschäftigten-/Konfliktdaten; Rechts-/Datenschutzprüfung nötig. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Ja |
| DEPENDENCIES | separate Produkt-/Rechtsentscheidung |
| OWNER_DECISION_REQUIRED | Nein |

### REC-13 — Vollständige arbeitsrechtliche Compliance-Prüfung, Rechtsberatung oder verbindliche rechtliche Bewertung sind ausgeschlossen; Safety-Warnungen bleiben heuristische Vorbereitungshilfe.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-13 |
| DOMAIN_ID | HRD-05 (weitere: HRD-01, HRD-04) |
| DESCRIPTION | Vollständige arbeitsrechtliche Compliance-Prüfung, Rechtsberatung oder verbindliche rechtliche Bewertung sind ausgeschlossen; Safety-Warnungen bleiben heuristische Vorbereitungshilfe. |
| RATIONALE | Keine Rechtskonformitätsbehauptung; Safety/Requirements sind regelbasiert und nicht vollständig. |
| EXPECTED_USER_VALUE | Kein Target-A-Nutzen als Rechtsersatz; menschliche/rechtliche Prüfung bleibt erforderlich. |
| PRODUCT_SCOPE_IMPACT | Außerhalb Target A; keine Freigabe. |
| ARCHITECTURE_IMPACT | Keine Rechts-Engine/Anwaltsintegration in Target A. |
| DATA_IMPACT | Keine Rechts-/Compliance-Datenhaltung; hohe Haftungs-/Genauigkeitsanforderungen. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Ja |
| DEPENDENCIES | externe Rechtsprüfung nur separat |
| OWNER_DECISION_REQUIRED | Nein |

### REC-14 — Compensation-Engine, Payroll, Benefits-Administration, Gehaltsbänder und Benchmarking sind ausgeschlossen; Benefits bleiben Dokumentation/Klärung im Stellenentwurf.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-14 |
| DOMAIN_ID | HRD-06 (weitere: HRD-07) |
| DESCRIPTION | Compensation-Engine, Payroll, Benefits-Administration, Gehaltsbänder und Benchmarking sind ausgeschlossen; Benefits bleiben Dokumentation/Klärung im Stellenentwurf. |
| RATIONALE | Target A ist kein Vergütungs-/Payrollsystem; keine Compensation-Daten oder Administration. |
| EXPECTED_USER_VALUE | Kein Target-A-Nutzen; hohe finanzielle/arbeitsrechtliche Anforderungen. |
| PRODUCT_SCOPE_IMPACT | Außerhalb Target A; keine Freigabe. |
| ARCHITECTURE_IMPACT | Würde Payroll-/HR-Systemintegration erfordern; nicht autorisiert. |
| DATA_IMPACT | Vergütungs-/Gehaltsdaten; strenge Vertraulichkeit/Rechtsprüfung nötig. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Ja |
| DEPENDENCIES | separate Produkt-/Rechtsentscheidung |
| OWNER_DECISION_REQUIRED | Nein |

### REC-15 — HRIS-/ERP-/Payroll-/Zeit-/Abwesenheitsadministration, Persistenz, Backend-Rollen, Mehrbenutzerbetrieb und produktive Systemintegrationen sind für Target A ausgeschlossen.

| Feld | Wert |
| --- | --- |
| RECOMMENDATION_ID | REC-15 |
| DOMAIN_ID | HRD-07 (weitere: HRD-01, HRD-04) |
| DESCRIPTION | HRIS-/ERP-/Payroll-/Zeit-/Abwesenheitsadministration, Persistenz, Backend-Rollen, Mehrbenutzerbetrieb und produktive Systemintegrationen sind für Target A ausgeschlossen. |
| RATIONALE | Target A ist lokal/in-memory; OD-HR-05 bestätigt In-Memory-only; B/C sind nicht autorisiert. |
| EXPECTED_USER_VALUE | Kein Target-A-Nutzen; Betriebs-/Compliance-Anforderungen außerhalb Auftrags. |
| PRODUCT_SCOPE_IMPACT | Außerhalb Target A; Wave D/E/F nur optionale Planung nach separater Freigabe. |
| ARCHITECTURE_IMPACT | Neue Persistenz/Backend/Rollen/Integration nötig; nicht implementiert. |
| DATA_IMPACT | Persistente HR-/Systemdaten; Sicherheits-/Datenschutz-/Betriebsprüfung nötig. |
| LEGAL_OR_PRIVACY_REVIEW_NEEDED | Ja |
| DEPENDENCIES | OD-HR-02, OD-HR-03, Wave D/E/F separate Freigabe |
| OWNER_DECISION_REQUIRED | Nein |

## Zusammenfassung

- **Target A Clarifications:** 5 Empfehlungen (`REC-01`–`REC-05`), ausschließlich Dokumentations-/Kommunikations-/Qualitätsklärung innerhalb des genehmigten Target-A-Rahmens; keine automatische Produktänderung.
- **Future Discovery Candidates:** 3 Empfehlungen (`REC-06`–`REC-08`), nur Optionen für spätere Wave-D/E/F-Discovery; jede benötigt separate Owner-Freigabe.
- **Explicitly Out of Scope:** 7 Empfehlungen (`REC-09`–`REC-15`), ausdrücklich nicht Target A; keine Implementierung/Freigabe.
- **Keine Empfehlung** ändert OD-HR-01/05/12, die 9 offenen Entscheidungen, die Feature-Klassifikation, die Wave-A-Acceptance oder R05/Main/Release.
- **Nächster Schritt:** `OWNER_REVIEW_OF_HR_FUNCTIONAL_DOMAIN_MAPPING`; jede spätere Umsetzung benötigt eine separate Owner-Entscheidung.
