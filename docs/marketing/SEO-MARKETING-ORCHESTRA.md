# SEO-Marketing-Orchestra — Phasen B–G

**Status:** Orchestra A · abhängiger Umsetzungsplan
**Stand:** 2026-12-12
**Grenze:** Keine Produktimplementierung in Orchestra A. Orchestra B ist als
**2.12.3** produktiv veröffentlicht; F00 ist eine partielle, read-only
Baseline. Der Bing-Live-Re-Test vom 12.12.2026 ist PASS, die tatsächliche
Indexierung bleibt jedoch `NOT_VERIFIED`. Roadmap (unverbindliche Planung):
**2.13.0** SEO-Pilot, **2.14.0** Sequential Application Workflow, **2.15.0**
Career Dashboard, **2.16.0** Personal Career Knowledge.

---

## 1. Abhängigkeitsgraph

```text
A — Strategie / Content-Architektur (diese Phase)
│
├── B — Öffentliche Produktseiten (Pilot 5)
│   ├── D — ATS / CV / MOCEF-Vertiefung
│   ├── C — Berufs- und Regionalinhalte
│   └── E — KI-Suchmaschinen-Sichtbarkeit
│
├── F — Marketing Analytics / Baseline
│
└── G — Integration, QA und Release
    └── setzt B, C, D, E, F voraus
```

B ist der erste sichtbare Hebel. C, D und E bauen auf den Produktseiten und ihren internen Links auf. F liefert die Messgrundlage. G integriert und veröffentlicht erst nach grünen Qualitäts-, Rechts- und Technik-Gates.

---

## 2. Phasenübersicht

| Phase | Ziel | Abhängigkeiten | Priorität | Rollen | Scope (in/out) | Acceptance Criteria | Relativer Aufwand | Erwarteter Produktnutzen |
|---|---|---|---|---|---|---|---|---|
| **B — Öffentliche Produktseiten** | Fünf intent-spezifische Seiten zu KI-Jobsuche, Job-Matching, Bewerbungsverwaltung, CV-Analyse, ATS-Analyse | A-Strategie, Claim-/Privacy-Freigabe | **P0** | Product Analyst, SEO Analyst, Content, Privacy Reviewer, Design, Frontend, QA | In: fünf Seiten, Metadaten, interne Links; Out: Produktcode, private Indexierung, Tracking | 5 Seiten öffentlich/kanonisch/indexierbar; je Seite Problem, belegte Funktion, Grenze, CTA, interne Links; private Routen unverändert noindex; keine unbelegten Claims | **M** | Qualifizierte organische Einstiege in bestehende Funktionen; bessere Erklärbarkeit der Produktkombination |
| **C — Berufs-/Regionalinhalte** | Rollen- und regionsbezogene Inhalte erst nach belegter Stellenabdeckung und redaktioneller Tiefe | B, Keyword-/Datenprüfung, Content-Redaktion | **P1/P2** | SEO, Content, Product/Data, Privacy, QA | In: belegte Rollen-/Regionsseiten; Out: Thin Content, unbelegte Städte/Rollen | Echte Inhalte je Rolle/Region; keine Thin-/Duplicate-Seiten; klare Produktbrücke; Sitemap-Kontrolle | **L** | Long-Tail-Reichweite; nur bei echter Daten-/Content-Tiefe |
| **D — ATS/CV/MOCEF-Vertiefung** | Fachliche Tiefe zu ATS, CV-Workflow und externer KI-Zusammenarbeit | B, Product/Privacy-Freigabe | **P1** | Product, ATS/CV-Fachrolle, Privacy, Content, QA | In: ATS/CV/MOCEF-Erklärungen; Out: neue Produktfunktionen, Parser-/Ranking-Garantien | ATS-Seite ohne Parser-/Ranking-Garantie; CV-Seite mit lokaler PDF-Wahrheit; MOCEF nur mit in der aktuellen Version blockierten Remote-Writes und manueller Prüfung | **M** | Höhere Qualifikation der Besucher; Vertrauen; weniger Fehlerwartungen |
| **E — KI-Suchmaschinen-Sichtbarkeit** | Klare Entitäten, zitierfähige Antworten, strukturierte FAQ und Beobachtung von AI-Referrals | B–D, Content-Freigabe | **P1** | SEO, AI/Content, Privacy, QA | In: Entitäten/FAQ/AI-Referral-Beobachtung; Out: Ranking-/Traffic-Garantien, erfundene Zitate | Keine erfundenen Zitate; klare Quellen; keine private Daten; AI-Referral-Messung nur soweit verfügbar | **M** | Zusätzliche Auffindbarkeit in KI-Suche; kein Ranking-/Traffic-Versprechen |
| **F — Marketing Analytics** | Baseline und Vorher-/Nachher-Messung ohne neue Tracking-Infrastruktur | A-Baseline, GSC-/Bing-Zugriff des Owners | **P0/P1** | Analytics, SEO, Privacy, Commander | In: Baseline/Messplan; Out: neue Tracker, PII, Umsatzbehauptungen | Baseline dokumentiert; Queries/Indexierung/CTA-Signale vergleichbar; UNKNOWN klar markiert; keine PII | **S/M** | Entscheidungsgrundlage; keine blinden Content-Investitionen |
| **G — Integration/Release** | Seiten, Links, Sitemap, Canonical, QA und Release zusammenführen | B–F, Freigaben | **P0** | Commander, QA, Release, Frontend, SEO, Privacy | In: Integration/QA/Release; Out: Merge/Deploy ohne Freigabe, Versionsänderung | Build/SEO/Privacy/Claim-Gates PASS; keine private Indexierung; Sitemap/Canonical korrekt; Release-Freigabe | **M** | Kontrollierte, messbare Veröffentlichung ohne Regression |

**Aufwand:** S = klein, M = mittel, L = groß (relativ; keine Zeit- oder Kostenschätzung). **Scope** trennt bewusst In- und Out-of-Scope je Phase.


---

## 3. Phase B — Startpaket

### Ziel

Fünf öffentliche Produktseiten, die jeweils eine konkrete Suchintention bedienen und auf eine tatsächliche Funktion führen:

1. `/ki-jobsuche`
2. `/job-matching`
3. `/bewerbungsverwaltung`
4. `/lebenslauf-analyse`
5. `/ats-analyse`

### Empfohlene Launch-Reihenfolge

1. `/ki-jobsuche` + `/job-matching` (Kernversprechen, gegenseitige Verlinkung).
2. `/bewerbungsverwaltung` + `/lebenslauf-analyse` + `/ats-analyse`.
3. Evaluation nach 4–8 Wochen; danach Entscheidung über `/funktionen`, `/mocef`, `/ratgeber`.

### Entscheidungen für Orchestra B

- **Content-Owner** benennen (eine verantwortliche Redaktionsrolle).
- **Claim-Freigabe:** Positionierung und „Was wir nicht behaupten“ bestätigen.
- **Privacy-/Legal-Review:** CV-/KI-/Speicher-/Löschaussagen prüfen.
- **Design-/Frontend-Rolle:** bestehende Designsprache nutzen, keine neue Komponentenbibliothek.
- **URL-/Canonical-Strategie:** exakte Pfade, keine Trailing-Slash-Varianten, keine privaten Routen.
- **Sitemap:** neue öffentliche URLs erst nach Freigabe und Implementierung ergänzen.
- **CTA-Ziele:** `/search` (öffentlich), `/cv-builder/workspace` (öffentlich/session), `/profil` (Login für Bewerbungen).
- **Keine neuen Tracking-Dienste** ohne separaten Privacy-/Owner-Beschluss.
- **Keine Versionszuweisung:** Content kann unabhängig von 2.13.0/2.14.0/2.15.0/2.16.0 erscheinen; Produktfunktionen bleiben unverändert und die genannten Versionen sind unverbindliche Planung.

---

## 4. Phase C — Berufs-/Regionalinhalte

**Nicht vor B starten.** Rollen-/Stadtseiten benötigen:

- belastbare Stellenabdeckung für die jeweilige Rolle/Region,
- echte redaktionelle Inhalte (Anforderungen, Einstieg, typische Aufgaben),
- eine klare Produktbrücke (Suche, CV, ATS),
- keine automatische Massengenerierung.

Startkandidaten nach Datenlage: Softwareentwicklung, Cloud/DevOps, IT-Support/Administration, Data/AI. Regionen erst nach Prüfung der tatsächlichen Quellenabdeckung. Keine Seiten für Städte/Rollen ohne belegten Mehrwert.

**Status 2026-12-12 — Orchestra C Pilot:** Sechs Berufsfeldseiten (Softwareentwicklung, Cloud
Engineering, IT-Administration, DevOps, IT-Security, IT im öffentlichen Dienst) und vier
Regionsseiten (Frankfurt am Main, Darmstadt, Rhein-Main, Mainz) sind als eigenständige statische
Pilotseiten implementiert. Keine Massenkombination Rolle × Region, keine Stellenanzeigen, keine
erfundenen Gehälter/Statistiken. Sitemap umfasst nun 19 öffentliche URLs. Die Seiten sind noch
nicht production-deployed; reguläre Indexierung bleibt `NOT_VERIFIED`.

---

## 5. Phase D — ATS/CV/MOCEF

- **ATS:** job-spezifischer Anforderungsabgleich, getrennte Rollen-/Anforderungsabdeckung, „Nicht ausreichend bewertbar“, keine Parser-/Ranking-Garantie.
- **CV:** lokaler PDF-Import, Prüfliste, strukturierter Editor, drei Templates, PDF-Export; keine allgemeine „CV-Verbesserung“ als erfundene Funktion.
- **MOCEF:** manueller Markdown-Austausch, Remote-Writes in der aktuellen Version weiterhin blockiert (seit 2.9.0), keine direkte ChatGPT-Integration; Seite erst nach Produkt-/Privacy-Freigabe.

---

## 6. Phase E — KI-Suchmaschinen-Sichtbarkeit

- Klare Entitäten: May’s Job Matcher, Produktkategorie, Zielgruppen, Funktionen.
- Zitierfähige, kurze Antworten und FAQ auf den Produktseiten.
- Quellen und Grenzen bei ATS-/KI-Aussagen.
- Keine erfundenen Studien, keine Fake-Bewertungen, keine manipulativen Schema-Daten.
- Beobachtung von AI-Referrals nur, wenn datenschutzfreundlich messbar; sonst **UNKNOWN**.
- Keine Garantie auf Sichtbarkeit in ChatGPT, Perplexity, Gemini oder anderen KI-Diensten.

---

## 7. Phase F — Analytics

**Ziel:** Vorher-/Nachher-Vergleich ohne neue Tracking-Infrastruktur.

- Baseline: GSC/Bing (soweit Owner-Zugriff), Indexabdeckung, Sitemap-Status, GitHub-Traffic (kein Nutzerersatz), Vercel-Signale (soweit verfügbar).
- Produktseiten: CTA-Klicks/Übergänge nur mit vorhandenen, datenschutzfreundlichen Mitteln.
- Keine PII, keine privaten Bewerbungsdaten, keine neuen Third-Party-Tracker.
- UNKNOWN bleibt UNKNOWN; keine geschätzten Rankings oder Umsätze.

---

## 7a. F00 — Baseline-Snapshot (2026-12-09)

**Status:** `PARTIAL — OWNER EVIDENCE REQUIRED`

- Production 2.12.1 und neun öffentliche URLs technisch verifiziert.
- GitHub Traffic per API verifiziert (14 Tage); Clones sind keine menschlichen
  Nutzer und enthalten Automatisierung.
- Google Search Console und Bing Performance/Index/Keyword/AI sind in der
  F00-Sitzung `ACCESS_BLOCKED`; Vercel Web Analytics ist `NOT_IMPLEMENTED`.
- IndexNow: 2.12.0 mit neun Owner-beobachteten Übermittlungen; 2.12.1
  No-change-Lauf mit 0 URLs, 0 POSTs und übersprungenem Marker.
- Die Baseline ist keine Suchperformance-Behauptung. Fehlende Werte werden
  nicht als Null ausgegeben.
- Dokumente: `SEO-ANALYTICS-BASELINE.md`, `SEO-KPI-MATRIX.md`,
  `SEO-INDEXING-STATUS.md`, `KEYWORD-EVIDENCE.md`, `SEO-MEASUREMENT-PLAN.md`.
- C–E starten nicht auf Basis fehlender Suchdaten als „verifiziert“; qualitative
  Entscheidungen bleiben als solche gekennzeichnet.
- **Nachtrag 2026-12-12:** Bing-Live-Re-Test 2.12.3 PASS, live indexierbar TRUE,
  SEO-/GEO-Probleme 0, Meta-Description-Warnung resolved, OpenGraph detected.
  Regulärer Crawl/Indexierung bleiben `NOT_VERIFIED`; keine neue SEO-Korrektur.

## 8. Phase G — Integration/Release

- Alle Seiten und internen Links integriert.
- Canonical/Sitemap/Robots und private Noindex-Grenzen geprüft.
- Claims, Quellen und Grenzen reviewed.
- Build, SEO-Tests, Link-Checks und Privacy-Gates PASS.
- Kein Merge/Deployment ohne separate Freigabe; keine Versionsänderung.
- Release-Report und Entscheidungsprotokoll.

---

## 9. Rollen und Modelle

| Rolle | Verantwortung | Status |
|---|---|---|
| Commander | Koordination, Priorisierung, Entscheidungsvorlage | diese Session |
| Product Analyst | Belegter Produktumfang, Verfügbarkeit, Grenzen | abgeschlossen |
| SEO Analyst | Intentionen, Keyword-Matrix, Seitencluster | abgeschlossen |
| Market Analyst | max. 5 Wettbewerber, öffentliche Quellen, Positionierungschancen | abgeschlossen |
| Privacy Reviewer | Claims, Datenflüsse, Consent-/Löschgrenzen | ausstehend |
| Independent Reviewer | Evidenz, Konsistenz, Acceptance Gate | ausstehend |

Es werden keine neuen Agenten oder Controller eingeführt. Die Umsetzung nutzt die vorhandenen Rollen und die bestehende Workspace-Governance.
