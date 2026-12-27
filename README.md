# May's Job Matcher

**Jobsuche, Matching und Bewerbungsverwaltung mit nachvollziehbarer KI-Unterstützung.**

May's Job Matcher bündelt Stellensuche, KI-gestütztes Matching, Bewerbungsverwaltung
und einen strukturierten Lebenslauf-Workspace in einer Anwendung. Die App läuft als
React-Frontend auf Vercel; alle KI-, Quellen- und RIS-Zugriffe laufen über
serverseitige BFF-Funktionen. API-Schlüssel und Partner-Credentials bleiben
serverseitig.

- **Production:** [www.mays-job-matcher.app](https://www.mays-job-matcher.app/)
- **Zweite Production-Domain:** [mays-jobsearch.vercel.app](https://mays-jobsearch.vercel.app/)
- **Aktueller Production-Stand:** `5ad627e` (`Version 2.17.5 · production · main`, Stand 2026-12-27)
- **Repository:** [maynowak/mays-jobsearch](https://github.com/maynowak/mays-jobsearch)

Der Stand `5ad627e` wurde am 2026-12-27 auf beiden Production-Domains über die
ausgelieferten Bundles (`2.17.5` / `5ad627e`) bestätigt. Die ausführliche
Release-Historie steht im [Changelog](docs/CHANGELOG.md).

> KI-Ergebnisse sind Vorschläge. Prüfe Bewertungen, Anschreiben und importierte
> CV-Daten immer an der Originalanzeige bzw. am eigenen Dokument.

---

## Screenshots

| Profilübersicht | Bewerbungsverwaltung |
| --- | --- |
| ![Profilübersicht mit stabilem Header und Sidebar](docs/reports/assets/JM-PROFILE-LAYOUT-CONSISTENCY-13/after-1440-overview.webp) | ![Bewerbungsverwaltung mit breiter Arbeitsfläche](docs/reports/assets/JM-PROFILE-LAYOUT-CONSISTENCY-13/after-1440-applications.webp) |

| CV-Import mit Radar | Strukturierter CV-Editor |
| --- | --- |
| ![CV-Import, alle Abschnitte aufgeklappt, Radar sichtbar](docs/reports/assets/JM-CV-IMPORT-EXPANDED-VIEW-UX-01/expanded-1440.webp) | ![Strukturierter CV-Editor mit Radar und Turbo-Händen](docs/reports/assets/JM-CV-EDITOR-EXPANDED-VIEW-UX-01/expanded-1440.webp) |

| Ungespeicherte Änderungen | Eigenes Anschreiben |
| --- | --- |
| ![Dialog für ungespeicherte Änderungen](docs/reports/assets/JM-APPLICATION-EDIT-TAB-NAVIGATION-01/edit-unsaved-dialog-1440.png) | ![Eigenes Anschreiben ohne KI](docs/reports/assets/JM-APPLICATION-EDIT-TAB-NAVIGATION-01/own-letter-saved-1440.png) |

Alle Screenshots stammen aus synthetischen Browser-Tests und enthalten keine
echten Kontodaten.

---

## Funktionsübersicht

### Jobsuche und Matching

- Live-Stellen von **Arbeitnow** und **Arbeitsagentur über Apify**.
- Suche nach Fähigkeiten, Zielrolle, Ort, Umkreis, Arbeitsmodell und Arbeitszeit.
- Keyword-Vorauswahl, danach KI-Bewertung von maximal zehn Kandidaten.
- Bis zu zehn bewertete Kandidaten mit Score; die fünf besten zusätzlich mit Begründung
  und Vorbereitungsfrage; weitere Treffer lassen sich lokal ohne zweiten Request einblenden.
- Match-Radar zur Navigation durch die Ergebnisliste.

### Profilverwaltung

- Profil-Dashboard mit sechs Bereichen: **Übersicht**, **Mein Profil**,
  **Lebenslauf**, **Bewerbungen**, **Job-Präferenzen**, **Einstellungen**.
- Stabile Profil-Shell: Header und Sidebar bleiben beim Bereichswechsel an
  derselben Position; die Bewerbungsverwaltung nutzt eine breitere
  Arbeitsfläche.
- Mobile Navigation über einen Bereichs-Switcher.

### Bewerbungsverwaltung

- Bewerbungsentwürfe aus einer Stellenanzeige oder manuell anlegen.
- Übersicht, Suche, Filter, Sortierung, Statusverlauf und Wiedervorlagen.
- Bearbeitungsdialog mit echtem Dirty-State-Vergleich:
  unverändert → sofortiger Wechsel; geändert → **Speichern und wechseln**,
  **Änderungen verwerfen** oder **Weiter bearbeiten**.
- Speicherfehler erhalten alle Eingaben und den Dialog; Erfolg wird erst nach
  bestätigter Speicherung angezeigt.
- Session- oder RIS-Konto-Speicherung, abhängig von Login, Capability und
  Einwilligung.
- Bewerbungsexport und Löschung im verfügbaren Speichermodus; RIS-Löschpfade
  gelten nur im Rahmen der freigegebenen RIS-Funktionen.

### Eigene Anschreiben und KI-Unterstützung

- **Eigenes Anschreiben:** Text direkt schreiben oder bearbeiten, mit Vorschau
  und explizitem Speichern. Dabei wird **keine KI** aufgerufen und **keine neue
  Anschreibenversion** erzeugt.
- **KI-Anschreiben:** Der bestehende Assistent kann ein Anschreiben generieren,
  vergleichen und als Version speichern. Die KI-Ausgabe bleibt ein Vorschlag.
- Bestehende Anschreibenversionen bleiben bei Änderungen am eigenen Text
  unverändert.

### CV-Import und strukturierter CV-Editor

- PDF-Import im Browser: Für die lokale Textextraktion wird das PDF **nicht
  hochgeladen**; die Extraktion erfolgt lokal mit `pdfjs-dist`. Eine optionale
  dauerhafte Ablage von CV/PDF in RIS läuft über die BFF und nur nach Login,
  serverseitiger Freigabe und passender Einwilligung.
- Importvorschau mit erkannten Abschnitten, Prüfkandidaten, manuellen
  Zuordnungen, Filtern und Pagination.
- **Alle Abschnitte aufklappen/einklappen** mit sichtbarem Radar.
- **Screenshot-Ansicht** für eine störungsfreie Darstellung ohne Radar und
  schwebende Bedienelemente; beim Verlassen wird der vorherige Zustand
  wiederhergestellt.
- Strukturierter CV-Editor mit acht Abschnitten, Live-Vorschau, drei Templates,
  Validierung und PDF-Export.
- **Radar** und **Turbo-Hände** unterstützen Navigation und Scrollen; beide
  bleiben bei aufgeklappten Abschnitten verfügbar.

### MOCEF, Career und HR-Arbeitsbereich

- **MOCEF-Bewerbungsaustausch:** Export ausgewählter oder autorisierter
  Bewerbungen als Markdown, MOCEF/1-Parser, Vorschau und sessionlokaler
  Import/Apply sind verfügbar. **Remote-MOCEF-Apply bleibt blockiert**;
  vollständige QA mit gefüllten Produktionsdaten ist nicht verifiziert.
- **Career:** Career-Zusammenfassung, Career Dashboard, Career Context und
  read-only Portfolio-Vergleich sind verfügbar.
- **HR-Arbeitsbereich:** nur lokaler, nicht gemergter Entwicklungsstand
  (`IMPLEMENTED_LOCAL`); nicht in Production. Siehe
  [HR-Entwicklungsstatus](docs/HR_DEVELOPMENT_STATUS.md).

### Speicherung: Session versus RIS

| Modus | Verhalten |
| --- | --- |
| Session | Daten bleiben primär im Arbeitsspeicher des Tabs. Bestimmte abgeleitete Session-Daten können tab-lokal bis zu 12 Stunden wiederhergestellt werden (`sessionStorage`, nur Reload/Back-Forward); Roh-PDFs, extrahierte CV-Texte, Anschreibentexte, Tokens und Bewerbungsdaten sind ausgeschlossen. |
| RIS-Konto | Dauerhafte Speicherung über die serverseitige RIS-BFF, nur nach Login, serverseitiger Freigabe/Test-Allowlist und passender Einwilligung; Funktionen können je nach RIS-Konfiguration deaktiviert sein. |

Die App entscheidet nicht allein anhand eines UI-Flags: Der Browser prüft die
Remote-Capability über die BFF; fehlende oder abgelehnte Berechtigungen halten
die App im Session-Modus. Session-Daten werden nicht automatisch in das Konto
übertragen.

### Datenschutz und Einwilligungen

- Separate Einwilligungen für Anwendungs-, CV- und Suchprofil-Speicherung.
- Einwilligungsstatus und – soweit freigeschaltet – Widerruf sind im Profil
  sichtbar; Löschwege hängen vom RIS-Vertrag und der Freigabe ab.
- Lokale CV-Textextraktion ohne PDF-Upload; eine optionale dauerhafte Ablage
  von CV/PDF in RIS erfolgt nur über die BFF nach Login, serverseitiger Freigabe
  und passender Einwilligung.
- Keine Secrets oder Partner-Credentials im Browser-Bundle; OIDC-Tokens bleiben
  tab-lokal im `sessionStorage`.
- Eine sofortige physische Löschung oder ein Backup-Purge wird nicht
  zugesichert; vollständige Lösch-, Export- und Aufbewahrungsverträge sind nicht
  production-verifiziert.
- Details: [Datenschutz](https://www.mays-job-matcher.app/datenschutz),
  [Datenschutzprinzipien](https://www.mays-job-matcher.app/datenschutzprinzipien),
  [Security & Privacy](docs/wiki/Security-and-Privacy.md).

---

## Technologie

| Bereich | Technologie |
| --- | --- |
| Frontend | React 19, TypeScript (strict), Vite 8 |
| PDF | `pdfjs-dist` (Browser-Extraktion), `pdf-lib` (PDF-Erzeugung) |
| Auth | OIDC/Cognito über `oidc-client-ts` / `react-oidc-context` |
| Backend | Vercel Functions, ESM (`api/**/*.mjs`), Node.js |
| KI | OpenRouter (primär), optional EdenAI, Provider-Router und Modell-Fallback |
| Jobs | Arbeitnow, Arbeitsagentur via Apify Actor |
| Cache/Guards | Upstash Redis, monatliche Request-/Run-Guards |
| E-Mail | Resend, täglicher Digest-Cron |
| Tests | Vitest, Testing Library, Playwright-E2E |
| Deployment | Vercel (Git-Integration, Production + Preview) |

---

## Schnellstart

### Voraussetzungen

- Node.js 22+
- npm
- optional: Vercel CLI für die vollständige lokale Runtime

### Installation

```bash
git clone git@github.com:maynowak/mays-jobsearch.git
cd mays-jobsearch
npm install
npm run dev
```

Vite startet unter `http://localhost:5173`.

### Full-Stack lokal

```bash
npm i -g vercel
vercel login
vercel dev
```

`vercel dev` startet Frontend und Serverless Functions unter
`http://localhost:3000`. Für KI- und Job-Funktionen müssen die benötigten
Umgebungsvariablen lokal gesetzt sein; siehe
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Keine echten Secrets committen.

### Wichtige Kommandos

```bash
npm run build        # tsc -b && vite build
npm test             # Vitest (jsdom, ohne api/**)
npm run dev          # Vite-Dev-Server
```

---

## Tests und Qualitätssicherung

- **Unit/Integration:** Vitest + Testing Library; API-Tests liegen separat unter
  `tests/api/` und laufen nicht in `npm test`.
- **Browser-E2E:** Playwright-Skripte unter `tests/e2e/`, überwiegend mit
  synthetischen Daten und gemockten `/api/**`-Antworten.
- **Serielle Vollsuite:** `npx vitest run --maxWorkers=1`.
- **Build-Gate:** `npm run build` (TypeScript + Production-Bundle).
- **CI:** GitHub CodeQL, Consent-Regression-Gate, SEO-Gates und
  Vercel-Preview/Deployment-Checks.
- **Release-Nachweis `v2.17.5`:** 365 Testdateien / 4.369 Tests PASS, 5 skipped,
  0 Fehler in der seriellen Vitest-Vollsuite; Build, CodeQL und automatische
  Production-Deployments PASS; 168/168 Browser-Harness-Checks und 17/17
  read-only Production-QA-Checks laut Releasebericht bestanden. Gefüllte
  Produktionsdaten-QA und frische Consent-Mutations-E2E sind nicht verifiziert.

Mehr: [Testing](docs/wiki/Testing.md), [docs/DEVELOPMENT_WORKFLOW.md](docs/DEVELOPMENT_WORKFLOW.md).

---

## Architekturüberblick

```text
Browser (React/TS)
  │  same-origin fetch
  ▼
Vercel Functions (api/*.mjs)
  ├── /api/jobs, /api/match, /api/cover-letter, /api/profile
  ├── /api/ats-analysis, /api/cv-improvement, /api/job-details
  ├── /api/models, /api/usage, /api/alerts, /api/cron/digest
  └── /api/ris/*  (BFF: applications, consents, cvs, search-profiles, erasure)
        │  server-only partner credential
        ▼
      Externes RIS (separat betrieben)
```

Wichtige Grenzen:

- Der Browser spricht **nie direkt** mit RIS, AWS, Cognito-Admin-APIs oder
  Provider-Credentials.
- RIS-Zugriffe laufen ausschließlich über `api/ris/*`; Partner-Credentials sind
  serverseitig.
- Session- und Remote-Repositories teilen sich denselben Anwendungsvertrag.
- Ansichtswechsel (Tabs, Expand/Collapse, Screenshot) lösen keine zusätzlichen
  API-, KI-, ATS- oder RIS-Aufrufe aus.

### Zwei-Repository-Modell

| Repository | Rolle |
| --- | --- |
| `maynowak/mays-jobsearch` (dieses Repository) | React-Frontend, Vercel-BFF, Jobquellen, Matching, CV-Workspace, Session-/Remote-Repositories und die dokumentierte RIS-Integration aus Sicht der Jobsearch-App. |
| `maynowak/Mays-Recruiting-Intelligence-System` (RIS) | Separat betriebener externer Dienst mit eigenem Code, eigener API, eigenem Datenmodell, eigenen Consent-/Löschpfaden und eigenen Deployments. |

Grenzen:

- Dieses Repository enthält **keinen RIS-Code**, keine RIS-Datenbank- oder
  AWS-Zugriffe und keine RIS-Credentials im Browser.
- Der einzige RIS-Egress ist die serverseitige BFF unter `api/ris/`; der
  Browser spricht nur mit dieser BFF.
- RIS-bezogene Tests und Berichte hier belegen die **Jobsearch-Seite** der
  Integration (BFF-Vertrag, Mocks, synthetische E2E). RIS-Interna werden hier
  nicht dokumentiert oder verändert; dafür gilt das RIS-Repository mit eigenem
  Mandat.
- Änderungen an RIS-Verträgen, AWS/Terraform, Cognito, Consent oder Storage
  sind nicht Teil dieses Repositories und benötigen eine separate Freigabe.

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[Architecture (Wiki)](docs/wiki/Architecture.md).

---

## Roadmap

**Production-Basis:** `5ad627eaaf4287553759372afe8165bd567e2f36` · Version
`2.17.5` (Release-Commit `98e7c0791a98cb0b1207b56a063d57679e5816a2`, Tag
`v2.17.5`). Live-Bundles beider Production-Domains: `2.17.5` / `5ad627e`.

In 2.17.5 production-verifiziert:

- Jobsuche, Matching, ATS-Anforderungsabdeckung, responsive Suche und
  sessionbasierte Merkliste.
- CV-Workspace: Import/Parser/Mapping, strukturierter Editor, PDF-Export und
  Session-Speicherung.
- Bewerbungsverwaltung, MOCEF-Anwendungsaustausch (Export, Vorschau,
  sessionlokaler Import/Apply), Career-Zusammenfassung, Career Dashboard, Career
  Context und read-only Portfolio-Vergleich.
- Consent-/Datenschutz-Center, öffentliche Rechtsseiten und SEO-Inhalte
  bestehender öffentlicher Seiten; Suche-Indexierung und SEO-Phasen B–G bleiben
  offen bzw. nicht verifiziert.

Auf `main` vorhanden, aber **nicht allgemein production-verifiziert** oder
bewusst blockiert:

- Dauerhafte RIS-Speicherung von Builder-PDFs und Remote-Bewerbungsschreibzugriffe
  (`MERGED_NOT_PRODUCTION_VERIFIED`; reale RIS-/Consent-E2E ausstehend).
- Konto-Verwaltung und opt-in-Kontolöschung (`MERGED_NOT_PRODUCTION_VERIFIED`,
  standardmäßig deaktiviert); vollständige physische Löschung, Export- und
  Aufbewahrungsverträge sind `BLOCKED`/nicht verifiziert.
- Remote-MOCEF-Apply ist `BLOCKED`; gefüllte Produktionsdaten-QA ist
  `NOT_VERIFIED`.
- Strukturierte CV-Dauerprofile sind nur `PREVIEW_VERIFIED` (Branch, nicht
  gemergt); der HR-Arbeitsbereich ist nur `IMPLEMENTED_LOCAL` (nicht gemergt,
  nicht deployed).

Die ausführliche, historisch gewachsene Roadmap in
[docs/ROADMAP.md](docs/ROADMAP.md) wird separat abgeglichen.

---

## Dokumentation

| Dokument | Inhalt |
| --- | --- |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | Schritt-für-Schritt-Anleitung für Bewerberinnen und Bewerber |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Frontend, BFF, RIS, Persistenz, KI/ATS |
| [docs/DEVELOPMENT_WORKFLOW.md](docs/DEVELOPMENT_WORKFLOW.md) | Feature-, Test-, Review- und Release-Ablauf |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Vercel, Umgebungen, Environment-Variablen, RIS-Gates |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Nachgewiesene Releases und Änderungen |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Aktueller Stand und historischer Backlog |
| [docs/API_CONTRACT.md](docs/API_CONTRACT.md) | API-Verträge |
| [docs/API_INVENTORY.md](docs/API_INVENTORY.md) | Endpoint-Inventar |
| [docs/AUTH_COGNITO.md](docs/AUTH_COGNITO.md) | Authentifizierung |
| [docs/ATS_JOB_SOURCES.md](docs/ATS_JOB_SOURCES.md) | Jobquellen und ATS-Kontext |
| [docs/wiki/Home.md](docs/wiki/Home.md) | Wiki-Vorbereitung mit Navigation |
| [docs/architecture/career-intelligence/README.md](docs/architecture/career-intelligence/README.md) | MOCEF-/Career-Architektur, Betriebsgrenzen und Status |
| [docs/HR_DEVELOPMENT_STATUS.md](docs/HR_DEVELOPMENT_STATUS.md) | Entwicklungsstand des nicht gemergten HR-Arbeitsbereichs |
| [docs/AI_AUDITLOG.md](docs/AI_AUDITLOG.md) | AI-/Privacy-/Release-Auditlog |
| [docs/DOCUMENTATION_CONSISTENCY_REPORT.md](docs/DOCUMENTATION_CONSISTENCY_REPORT.md) | Konsistenzprüfung dieser Dokumentation |

---

## Lizenz und Nutzung

Dieses Repository ist kein Open-Source-Projekt. Nutzungs- und
Lizenzbedingungen siehe [COMMERCIAL-LICENSING.md](COMMERCIAL-LICENSING.md).

---

## Mitwirken

- [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md)
- [docs/PROJECT_RULES.md](docs/PROJECT_RULES.md)
- [AGENTS.md](AGENTS.md) — verbindliche Regeln für Agenten und Mitwirkende
