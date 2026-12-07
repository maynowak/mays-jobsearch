# JM-PRIVACY-CONSENT-CENTER-02 — VISUAL ACCEPTANCE

**Status:** `PRIVACY CONSENT CENTER — READY FOR OWNER ACCEPTANCE`
**Branch:** `feature/jm-privacy-consent-center-01`
**Code-HEAD (verifiziert):** `a9f7897e962e9459e3640ba544435dedafc0155e`
**Docs-only Acceptance-Head:** Branch-Spitze nach diesem Dokument/Index
(UI unverändert)
**Datum:** 2026-12-07

Dieses Dokument ist ein **Docs-only-Nachtrag** zur visuellen Abnahme. Es ändert
keinen Produktcode, kein RIS, keine Consent-Texte oder Gates.

---

## 1. Kurzfassung

- Neun synthetische Screenshots (keine echten Daten) liegen vor.
- Desktop: 1440 px und 768 px; Mobile: 390 px und 320 px.
- Zusätzlich: eine 1440-px-Ansicht des KI-Bereichs.
- Der Code-HEAD `a9f7897e` enthält den zentralen Datenschutzbereich und die
  konsistente Statusquelle.
- Kein Main-Merge, kein Production-Deployment.

## 2. Desktop

### 1440 px — Einstellungen / Datenschutz & Datenspeicherung

![Settings 1440](assets/JM-PRIVACY-CONSENT-CENTER-01/settings-privacy-center-1440.png)

### 1440 px — Übersicht mit Statusübersicht und Datenschutzkarte

![Overview 1440](assets/JM-PRIVACY-CONSENT-CENTER-01/overview-privacy-center-1440.png)

### 1440 px — Externe KI-Verarbeitung (informativ, keine dauerhafte Einwilligung)

![AI 1440](assets/JM-PRIVACY-CONSENT-CENTER-01/settings-privacy-ai-1440.png)

### 768 px — Einstellungen

![Settings 768](assets/JM-PRIVACY-CONSENT-CENTER-01/settings-privacy-center-768.png)

### 768 px — Übersicht

![Overview 768](assets/JM-PRIVACY-CONSENT-CENTER-01/overview-privacy-center-768.png)

## 3. Mobile

### 390 px — Einstellungen

![Settings 390](assets/JM-PRIVACY-CONSENT-CENTER-01/settings-privacy-center-390.png)

### 390 px — Übersicht

![Overview 390](assets/JM-PRIVACY-CONSENT-CENTER-01/overview-privacy-center-390.png)

### 320 px — Einstellungen

![Settings 320](assets/JM-PRIVACY-CONSENT-CENTER-01/settings-privacy-center-320.png)

### 320 px — Übersicht

![Overview 320](assets/JM-PRIVACY-CONSENT-CENTER-01/overview-privacy-center-320.png)

## 4. Abnahmepunkte

| Punkt | Erwartung | Status |
|---|---|---|
| Statusübersicht Bewerbungen | bei gültiger Einwilligung **Erteilt**, nicht „Zustimmung erforderlich“ | Screenshots + E2E PASS |
| Vier zentrale Bereiche | Bewerbung, Lebenslauf, Such-/ATS-Profile, KI | PASS |
| Status / Zweck / Speicherort / Daten | je Bereich sichtbar | PASS |
| Grant / Withdraw | nur vorhandene APIs; CV-Grant erst nach Art.-9-Checkbox | PASS (E2E/Unit) |
| Verlauf | read-only über bestehenden BFF-Pfad | PASS |
| Direkte Navigation | Übersicht, CV-Liste, Suchprofile, Storage-Choice → passender Abschnitt | PASS (E2E) |
| Desktop/Mobile | 320/390/768/1440 ohne horizontalen Overflow | PASS |
| Keine neuen Zwecke/Texte/Gates | Diff enthält keine Consent-Änderungen | PASS |
| KI | informativ, keine simulierte dauerhafte Einwilligung | PASS |

**Hinweis:** Grant/Withdraw für CV/Search sind über die vorhandenen APIs
angebunden; der **Live**-Withdraw/Regrant-Test ist nicht Teil dieser
visuellen Abnahme und wird nicht als PASS behauptet.

## 5. Preview

- Preview-Deployment: `https://mays-job-matcher-e6m5b8olf-maymilly.vercel.app`
- Build: `a9f7897e962e9459e3640ba544435dedafc0155e` (im Bundle bestätigt)
- Öffentliche Routen: `/` **200**, `/profil` **200**
- `GET /api/ris/consents`: **503 `consent_disabled`**

**Grenze:** Das Preview-Projekt besitzt nicht die RIS-Produktions-Env und keinen
authentifizierten Preview-Callback. Die Preview ist daher **kein** vollständiger
authentifizierter Abnahmeort; die neun Screenshots sind die Abnahmegrundlage.
Der 503 ist eine Preview-Konfigurationsgrenze, kein Produktfehler und kein
Beleg für einen RIS-Fehler. Ein weiterer Preview-Build für den Docs-only-Head
war zum Abnahmezeitpunkt noch in der Build-Queue; die UI ist identisch.

## 6. PR / CI / Mergefähigkeit

- **PR:** derzeit **nicht vorhanden** (`gh pr list --head …` leer).
- **Branch-CI:** keine Runs; CodeQL und Release-Classifikation laufen nur auf
  `main` bzw. Pull Requests.
- **Mergefähigkeit:** ohne PR nicht anwendbar.
- **Vorbereiteter PR-Body** (Release-Klassifikation):
  - Release impact: **MINOR**
  - Task ID: `JM-PRIVACY-CONSENT-CENTER-01`
  - Report: `docs/reports/JM-PRIVACY-CONSENT-CENTER-02-VISUAL-ACCEPTANCE.md`
  - Changelog requirement: **required**
  - Test evidence: `npx vitest run --maxWorkers=2` (2731 PASS / 5 skipped),
    `npm run build`, `node tests/e2e/jm-privacy-consent-center-01.mjs`
  - Release approval status: **pending**
- Die Release-Classifikation benötigt die PR-Nummer für den Changelog-Eintrag.
  Deshalb ist das Öffnen des PR eine **Release-Owner-Entscheidung** (MINOR,
  Changelog/Version), keine stille Nebenwirkung dieses Abnahmevorbereitung.

## 7. Tests / GIT

- Volle Vitest-Serie: **2731 PASS / 5 skipped** (244 Dateien).
- Fokussiert (geänderte Bereiche): **21 PASS**.
- Build: **PASS**.
- E2E: **5/5** (320/390/768/1440 + Grant-Flow ohne Seiten-Reload).
- Branch-Code-HEAD `a9f7897e`; dieses Dokument und der Report-Index werden als
  Docs-only-Nachtrag gepusht (UI unverändert).
- Kein Main-Merge, kein Production-Deployment, keine RIS-/AWS-/Terraform-/
  Cognito-Änderung.

## 8. NEXT

1. Owner-Visual-Abnahme anhand der neun Screenshots und der Checkliste.
2. Release-Owner entscheidet über PR-Erstellung, MINOR-Klassifikation und
   Changelog-Eintrag.
3. Erst danach separater Merge-/Deployment-Gate; keine Production-Aktion ohne
   ausdrückliche Freigabe.
