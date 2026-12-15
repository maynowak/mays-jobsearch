# REL-2026-12-15-2-15-0 — Product Experience & Application Workflow (MINOR)

**Status:** `RELEASED` (Tag `v2.15.0`, GitHub Release veröffentlicht, Production auf beiden Hosts verifiziert)
**Version:** 2.15.0 · **Base:** 2.14.4 · **Impact:** MINOR
**Scope:** Fünf Workstreams WG-A..WG-E + D9 (Kontextuelle Benutzerhilfe) inkl. F1/F2-Fixes
**Source-Commit:** `d1752d89b283ea26387b5b00bec82b9eec7028e1`
**Release-ID:** `rel-2026-12-15-2-15-0` · **Datum:** 2026-12-15
**Branch:** `release/2.15.0` · **Release-PR:** ausstehend (noch keine PR-Nummer; PR-Referenz wird nach Erstellung ergänzt)

## 1. Release-Inhalt

- **WG-A Mobile Session Continuity:** Begrenzte tab-lokale Sitzungswiederherstellung über bis zu 12 Stunden (maximal, nicht unter allen Browserbedingungen garantiert), mit Identitätsbindung, Fail-closed-Validierung, Consent-Neubewertung, Widerrufs-/Löschbereinigung und ohne erneute Lebenslauf-Verarbeitung; PDF-Datei, extrahierter CV-Text, Anschreibentext, Tokens und Bewerbungsdaten werden nicht wiederhergestellt.
- **WG-D Responsive Job Search & Session Watchlist:** Containerbewusste Ergebnisanordnung (Liste bei schmalen Containern, erhaltene Rasterpräferenz bei breiten Containern) und schwebender „Nach oben“-Button; tab-lokale Merkliste im Suchergebnis, in der Detailansicht und in der Sitzungswiederherstellung.
- **WG-D Bestehende Bewerbungsverwaltung, Anschreiben-Integration, Gespeicherte CV-Downloads:** Übernahme aus der Suche über das vorhandene Formular und die vorhandene Speicherung (kein neuer Anwendungs-Store), Statusanzeige in der Suche, Anschreiben-Übernahme ins bestehende Formular, gespeicherte CV-Downloads im Anschreiben-Fenster bei angemeldeten Nutzern sowie F1/F2-Fixes für Teilerfolge/Wiederholungen und Abbrechen. Die Stellenbeschreibung wird nicht als separates Feld gespeichert; entfernter Anschreiben-Anhang an bestehende Bewerbungen bleibt eingeschränkt/nicht unterstützt; keine automatische Arbeitgeber-Übermittlung.
- **WG-B MOCEF Exchange & WG-C MOCEF Career Cockpit:** Datenvollständigkeit und Datenschutzgrenzen im Austausch (explizite Gehaltsauswahl, Dokumentauswahl, Konfliktbericht, Warnungen, Trust-Kappung), Cockpit-Navigation mit Routen-/History-Wiederherstellung, Abschnittsstruktur, Editorhöhe, Speicherverhalten, KPI-Gruppierung und zugängliche Infografik-Steuerung.
- **WG-C ATS Intelligence Cockpit:** Einklappbare Pflicht-/Optionalbereiche, Profilgrundlage, Erklärung nicht auswählbarer Anforderungen, eindeutige Consent-/Analyse-Aktionen, Fokusführung und mobile Darstellung ohne erneute Lebenslauf-Verarbeitung.
- **D9 Kontextuelle Benutzerhilfe:** Allgemeine Hilfe und Kontext-Hilfe für Bewerbungsablauf und MOCEF in Deutsch und Englisch, veröffentlicht ohne Entwurfshinweise.
- Keine `api/**`-Änderung, keine neue Abhängigkeit, keine Versionsänderung außerhalb dieses Branches.

## 2. Release-Artefakte

- `package.json` und beide Lockfile-Felder: **2.15.0**
- `docs/CHANGELOG.md`: 2.15.0-MINOR-Kandidat oberhalb von 2.14.4 mit benutzerorientierten Release Notes und den bekannten Grenzen.
- Ledger `docs/release-management/RELEASES.json`: `rel-2026-12-15-2-15-0`, `prepared`, `releaseApproval: "pending"`, Impact `MINOR`, `baseVersion` 2.14.4, `version` 2.15.0, `sourceCommit` = `d1752d89b283ea26387b5b00bec82b9eec7028e1`, `prs: []`.
- Release-Report: dieser Report; AI_AUDITLOG-Eintrag ohne rohe Commit-Token (Trust-Anchor unverändert).
- **PR-Referenz:** Für 2.15.0 existiert noch keine PR. Der deterministische Vorschlag wurde daher manuell mit `prs: []` übernommen (lokal, Muster der 2.14.3-Vorbereitung); es wurde keine PR-Nummer erfunden. Die PR-Referenz wird nach Erstellung der PR ergänzt.
- Kein Push, kein PR, kein Main-Merge, kein Tag, kein GitHub Release, kein Deployment.

## 3. Evidenz

| Prüfung | Ergebnis |
|---|---|
| Frontend-Tests | **742/742 PASS** über 49 Dateien |
| Backend/BFF-Tests | **163/163 PASS** über 8 Dateien |
| W12 betroffene Tests | **31/31 PASS** (2 Testdateien) |
| `tsc` | **0** (Exit 0) |
| `npm run build` | **0** (Exit 0) |
| Browser-Abnahme | **13/13 Szenarien PASS** + `RESPONSIVE_MATRIX` PASS bei 320/390/430/768/1440; J10 Exit 0 |
| J08/J16-Präzisionsvertrag | PASS: genau **1** Consent-Read pro Übersicht-Öffnung; 0 weitere API-Aufrufe |
| J14_RETRY | PASS; `J14_RETRY_UNAVAILABLE` nur bei 1440 ausgeführt (PASS) |
| `release:verify` | **5/6 PASS — 1 FAIL**: release readiness scheitert an `releases[27]: prs must be a non-empty array` (siehe Abschnitt 4) |
| `audit:check` | **PASS** (0 neue Findings) |

## 4. Gates

Die Gate-Läufe wurden seriell ausgeführt. Ergebnis:

| Gate | Ergebnis |
|---|---|
| `node scripts/audit-index.mjs` | **PASS** — `entries 797 · linked 760 · orphans 0`, `docs/AI_AUDITINDEX.md` geschrieben (Exit 0) |
| `npm run audit:check` | **PASS** — entries 797, entries with report 749, linked reports 760, orphan reports 0, new findings 0 (Exit 0) |
| `npm run release:index -- --write` (zweimal) | **PASS** — 760 top-level, 4 nested, 1294 assets, 870 orphaned; validation PASS regressions=0; zweiter Lauf identisch (Exit 0) |
| `npm run release:check` | **PASS** — Version 2.15.0 in `package.json` und beiden Lockfile-Feldern; Changelog 39 Release-Einträge newest-first; 0 Findings (Exit 0) |
| `npm run build` | **PASS** — `tsc -b && vite build`, 427 Module, Exit 0 |
| `npm run release:verify` | **5/6 PASS — 1 FAIL (Exit 1)**: version consistency PASS, build metadata PASS, release readiness FAIL, report index PASS, reference integrity PASS, seo build artifacts PASS. Ursache: `docs/release-management/RELEASES.json releases[27]: prs must be a non-empty array` (lokal vorbereiteter Kandidat ohne PR-Nummer, `prs: []` gemäß Auftrag; keine PR-Nummer erfunden). |
| `npx vitest run tests/release-management tests/seo --maxWorkers=1` | **FAIL (Exit 1)** — 19 Testdateien bestanden, 1 fehlgeschlagen; **353 Tests bestanden, 1 Test fehlgeschlagen (354)**. Einziger Fehler: `tests/release-management/ledger-integrity.test.mjs` → `all repository records carry a valid sourceCommit and match the shared contract` scheitert an derselben leeren `prs`-Liste (`prs must be a non-empty array`). SEO-Tests bestanden. |
| `git diff 4fb2484f -- api/ \| wc -l` | **0** (keine Änderung in `api/`) |
| `git diff 4fb2484f --name-only -- scripts/seo tests/seo` | **leer** (keine SEO-Quelländerung) |
| Secret-Scan | **0** Treffer (gemäß Muster; `grep -c` Exit 1 bedeutet 0 Treffer) |

### Offener Gate-Befund (unfixed, außerhalb der zugewiesenen Artefakte)

Der Ledger-Validator `scripts/release-management/lib/release-ledger.mjs` fordert für jeden Record eine nicht-leere `prs`-Liste und prüft den Impact als Aggregation der PR-Impacts. Für den lokal vorbereiteten 2.15.0-Kandidaten existiert noch keine PR; der Auftrag verlangt ausdrücklich `prs: []` und verbietet das Erfinden einer PR-Nummer. Daher bleiben `release:readiness`/`release:verify` (5/6) und der Ledger-Repository-Test bis zur PR-Erstellung rot. Eine Anpassung des Ledger-Validators wurde nicht vorgenommen (nicht Teil der zugewiesenen Release-Artefakte; Erhalt des bestehenden Ledger-Vertrags). Nach PR-Erstellung wird die PR-Referenz mit Klassifikation im Ledger ergänzt und die Gates erneut ausgeführt.

## 5. Bekannte Grenzen (Known Limitations)

- **Stellenbeschreibung:** Wird für Prüfung und Anschreiben-Kontext genutzt, aber nicht als separates Feld in der Bewerbung gespeichert (kein Schema-/Kontrakt-Umbau).
- **Entfernte Speicherung / bestehende Bewerbung:** Das Anhängen eines Anschreibens an eine bestehende Bewerbung ist im Remote-Adapter eingeschränkt bzw. `not_supported`; im Sitzungsmodus funktioniert die Übernahme.
- **RIS-Mapping-Grenzen:** Bestehende Grenzen (u. a. genau eine Quelle/ein Ort, Builder-CV nicht unterstützt) bleiben bestehen und werden fail-closed gemeldet; keine `api/**`-Änderung.
- **Serverseitige Idempotenz:** `UNKNOWN` (nicht im Repository verifizierbar; keine RIS-Internals geprüft).
- **RIS live:** `NOT_RUN` (LOCAL_FIRST, nur Mock-/Repository-Evidenz).
- **Physische Geräte:** `NOT_RUN` (nur Browser-Emulation/Playwright).
- **Automatisiertes Kontrast-Audit:** `NOT_RUN` (nur visuelle/manuelle Prüfung).
- **J14_RETRY_UNAVAILABLE:** Nur bei 1440 px ausgeführt; 320/390/430/768 sind `NOT_RUN`.
- **Sitzungswiederherstellung:** Maximal 12 Stunden, tab-lokal, nicht unter allen Browserbedingungen garantiert (z. B. Tab-Verlust, Browser-Restart, private/quotierte Speicherung, Kopierkontext); keine Wiederherstellung von PDF, extrahiertem CV-Text, Anschreibentext, Tokens oder Bewerbungsdaten.

## 6. Freigabe und Ausführung

| Schritt | Ergebnis |
|---|---|
| Owner-Release-Freigabe | ausstehend |
| Push / PR-Erstellung | ausstehend — **nicht ausgeführt** (LOCAL_FIRST) |
| Release-PR-Referenz im Ledger | ausstehend — nach PR-Erstellung zu ergänzen |
| Merge / Tag / GitHub Release / Deployment | ausstehend — **nicht ausgeführt** |
| Lifecycle-Closure | ausstehend |

## 7. Scope-Grenzen

Kein Push, kein PR, kein Main-Merge, kein Tag, kein GitHub Release, kein Deployment, keine API-/Infrastruktur-/Dependency-Änderung. Release-Klassifikation: **MINOR**, Zielversion **2.15.0**.

## Prepared Ledger Record (to add once the release PR exists)

The repository ledger contract (`scripts/release-management/lib/release-ledger.mjs:157`) requires a non-empty `prs` array for every record. No PR exists yet for 2.15.0 and PR numbers must not be invented, so the record is stored here and not in `RELEASES.json` yet. Once the release PR is created (push/PR require separate Owner authorization), append this record with the real PR number/impact and set `sourceCommit` to the integration source commit:

```json
{
  "releaseId": "rel-2026-12-15-2-15-0",
  "version": "2.15.0",
  "baseVersion": "2.14.4",
  "impact": "MINOR",
  "title": "Product Experience & Application Workflow 2.15.0",
  "date": "2026-12-15",
  "sourceCommit": "d1752d89b283ea26387b5b00bec82b9eec7028e1",
  "prs": [],
  "status": "prepared",
  "releaseApproval": "pending",
  "trace": {
    "report": "docs/reports/REL-2026-12-15-2-15-0-RELEASE-CANDIDATE.md",
    "auditlog": "2026-12-15 · rel-2026-12-15-2-15-0 — RELEASE-KANDIDAT: 2.14.4 → 2.15.0 (MINOR) — Freigabe/Ausführung offen"
  }
}
```

After the PR exists: `prs: [{"pr": <N>, "impact": "MINOR"}]`, then run `release:index --write` twice, `audit:index`, `release:verify` (6/6) and ledger-integrity tests.

## Release-PR

Release-PR: #162 (Basis `main`, Draft; Ledger-Kandidat enthält `prs: [{pr: 162, impact: MINOR}]`, `status: prepared`, Freigabe `pending`).


## Release Closure

| Schritt | Ergebnis |
|---|---|
| PR #162 | regulär gemergt (`merge`, kein Squash/Rebase), Pflicht-Checks grün |
| Merge-Commit | `fd99b43b` — Signatur verified/valid, Parents main-4fb2484f + PR-Head 5a2f13f8, Tree identisch mit freigegebenem PR |
| Tag `v2.15.0` | annotiert/signiert (ED25519), GitHub verified, zeigt auf Merge-Commit |
| GitHub Release | veröffentlicht (nicht Draft/Pre-Release) |
| Production | 2 automatische Production-Deployments (mays-jobsearch 8579516477, mays-job-matcher 8579542331) |
| Production-Hosts | `www.mays-job-matcher.app` und `mays-jobsearch.vercel.app`: HTTP 200, Footer `Version 2.15.0 · production · main · fd99b43` |
| SEO | robots.txt 200, sitemap.xml 200, IndexNow-Linie unverändert |
| Ledger | `status: released`, `releaseApproval: approved`, releaseCommit/tag/githubRelease gesetzt |
