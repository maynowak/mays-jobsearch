# JM-UX-RESULTS-RESTORE-01 — Results-Toolbar, Karten-Details, Radar-Clearance

**Status:** IMPLEMENTIERT — Tests grün, Messungen belegt; **Independent Review nicht durchgeführt** (Guard blockiert, siehe §6)
**Projekt:** mays-jobsearch
**Branch:** `feature/jm-ux-results-restore-01` (Basis `772f5c77`, main, v2.12.3)
**Version:** `2.12.3` — unverändert
**Release-Klassifikation:** PATCH
**Grenzen:** kein Main-Merge, kein Deployment, kein Tag, keine Ledger-Anwendung, keine Infrastruktur- oder RIS-/AWS-Änderung.

## 1. Ausgangsbefund (gemessen, nicht vermutet)

Die JM-UX-30–40-Implementierung war auf `main` vorhanden (`Results.tsx` mit Toolbar, Keyword-Chips, Alpha-Filter, Score-Filter, Sortierung, Ansichtswchsel, Pagination; `MatchCard`/`RemainingCard`). Drei konkrete Abweichungen wurden reproduziert und gemessen:

| # | Abweichung | Beleg |
|---|---|---|
| 1 | Ergebnis-Toolbar und Stichwortsuche waren schmaler als der Ergebnisbereich | Toolbar 506 px bei 824 px Bereich (1440), 386/704 (1280), 266/424 (1000) |
| 2 | Radar-Label-Schiene passte nicht in die reservierte Gutter und überlappte Karten | Label-Breite 340 px, Gutter 144 px |
| 3 | Bewerbungsvorbereitung war standardmäßig eingeklappt | `<details>` ohne `open`, an allen sechs Breiten `open=false` |

Ursache 1 war eine **doppelte Reservierung**: `.results-header` erhielt zusätzlich `margin-right: 140/300/320 px` (JM-UX-58), obwohl `.results-workspace` bereits `padding-right: 144px` reserviert.

## 2. Änderungen

| Datei | Änderung |
|---|---|
| `src/styles.css` | JM-UX-58-Header-Margins (140/300/320 px) entfernt; Begründung als Kommentar hinterlegt |
| `src/styles.css` | `.match-radar__labels` → `clamp(88px, 7vw, 116px)`; Schiene passt in die 144-px-Gutter |
| `src/styles.css` | 901–1100 px: `.match-radar__labels { display: none }` gemäß JM-UX-40; Marker behalten `aria-label`/`title` |
| `src/components/MatchCard.tsx` | `<details className="prepare prepare--compact" open>` — Vorbereitung offen, weiterhin einklappbar |
| `src/SearchLayout.test.tsx` | JM-UX-40-Assertion auf die wiederhergestellte Vertragsform gezogen (Breite + Unterdrückung) |

Neu (Test-Tooling, kein Produktcode): `tests/e2e/results-harness.{html,tsx}` (isoliertes `Results`-Harness mit synthetischen Daten, kein API-Zugriff), `tests/e2e/jm-ux-results-restore-01-measure.mjs`, `tests/e2e/jm-ux-radar-labels-check.mjs`, `tests/e2e/results-diag.mjs`.

Die linke Suchmaske (`App.tsx`, `SearchForm`) wurde **nicht** angefasst.

## 3. Messung — vorher/nachher

Synthetische Daten: 50 Stellen, 10 bewertet, 40 found-only, deutsch, 1440-px-Basis.

| Viewport | Ergebnisbereich | Toolbar vorher | Toolbar nachher |
|---:|---:|---:|---:|
| 1920 | 824 | 814 | 814 |
| 1440 | 824 | **506** | **814** |
| 1280 | 704 | **386** | **694** |
| 1000 | 424 | **266** | **414** |
| 768 | 728 | 728 | 728 |
| 390 | 350 | 350 | 350 |

Horizontaler Overflow: **0** an allen sechs Breiten.

### Raster und Liste

| Viewport | Karten je Zeile (Raster) | Kartenbreite | Listenzeile |
|---:|---|---:|---:|
| 1920 / 1440 | 2 | 403 | 824 |
| 1280 | 2 | 343 | 704 |
| 1000 | 1 | 424 | 424 |
| 768 | 2 | 355 | 728 |
| 390 | 1 | 350 | 350 |

Kartenhöhen unterscheiden sich (398–582 px bei 1920) — keine künstliche Angleichung.

### Radar-Labels (Hover, echtes Layout)

| Viewport | Labels sichtbar | Abstand zu Karten | Überlappung Karte / Control / Header |
|---:|---:|---:|---|
| 1920 | 5 | 253 px | nein / nein / nein |
| 1440 | 5 | 28 px | nein / nein / nein |
| 1280 | 5 | 19 px | nein / nein / nein |
| 1100 | 0 (unterdrückt) | — | — |
| 1000 | 0 (unterdrückt) | — | — |
| 768 / 390 | 0 (Inline-Radar) | — | — |

Erste Fassung mit 144 px Breite war 15–19 px zu breit und überlappte Karten, Controls und Header; in Korrekturrunde 1 auf 120 px und in Runde 2 auf `clamp(88px, 7vw, 116px)` reduziert.

### Vorbereitung

`<details>` ist an 1920/1440/1280/1000/768/390 `open=true` (vorher überall `false`), Inhalt 288 Zeichen, weiterhin manuell einklappbar.

## 4. Funktionale Acceptance

| Prüfung | Ergebnis |
|---|---|
| Seitengrößen | 10 / 20 / 50 / 100 / 250 / Alle vorhanden |
| Standard | 20 |
| Erste Seite | 20 Karten (10 bewertet, 10 unbewertet) |
| Stichwortfilter | 25 von 50, Anzeige weiterhin auf 20 begrenzt → Sortierung/Filter vor Pagination |
| Seitengröße 10 / 50 / Alle | 10 / 25 / 25 Karten |
| Raster-/Listenwechsel | Liste = volle Zeilenbreite 824 px, Klasse ohne `--grid` |
| Alphabetischer Filter A–C | 5 Karten |
| Netzwerk durch UI-Filter | **0 zusätzliche** `/api`-Requests (insgesamt 1 beim Laden, URL nicht erfasst: UNVERIFIED) |
| Score-Filter / Sortierung | 3 Buttons / 1 Select vorhanden |

## 5. Tests und Build

- `npx vitest run src/SearchLayout.test.tsx src/components/Results.test.tsx src/components/MatchCard.test.tsx` → **50/50 PASS**
- `npm run build` (`tsc -b && vite build`) → **OK** (nur die bestehende Chunk-Size-Warnung)
- Keine Änderung an `package.json`, `vercel.json`, `vite.config.ts`, `api/**`

## 5a. App-Ebene (echte Anwendung, nicht Harness)

Zweiter Nachweis in der tatsächlichen Vite-App: Landing → „Suche" → linke Suchmaske (`#skills`, `#find-btn`), synthetische Antworten für `/api/jobs` (50 Stellen) und `/api/match` (10 bewertet), Bewertung über „✨Mit KI bewerten".

| Viewport | Toolbar vorher | Toolbar nachher | Label-Abstand vorher | Label-Abstand nachher | Vorbereitung vorher | nachher |
|---:|---:|---:|---:|---:|---|---|
| 1920 | 814 | 814 | 48 | 253 | zu | offen |
| 1440 | **506** | **814** | **−192** | **+28** | zu | offen |
| 1280 | **386** | **694** | **−198** | **+19** | zu | offen |
| 1000 | **266** | **414** | **−136**, Controls überlappt | unterdrückt (JM-UX-40) | zu | offen |
| 768 | 728 | 728 | — (Inline-Radar) | — | zu | offen |
| 390 | 350 | 350 | — | — | zu | offen |

Karten je Breite: 20 sichtbar (10 bewertet, 10 unbewertet), Seitengröße 20, horizontaler Overflow 0.

Detailfelder der bewerteten Karte: Scorebar **horizontal** und **oberhalb** des Inhalts, `why`-Begründung, Titel, Unternehmen, Ort, Datum, Tags, 4 Aktionen. Unbewertete Karte: Titel, Unternehmen, Metadaten, Quelle, Datum, Tags, 4 Aktionen. In der Basis fehlte ausschließlich `open` an der Vorbereitung.

**Aufgeklärter Request beim Laden:** `GET /api/_lib/htmlText.mjs` ist kein Datenabruf, sondern ein **Dev-Server-Modulimport**: `src/lib/jobMeta.ts`, `src/lib/safeHtml.tsx` und `src/lib/jobDescriptionReview.ts` importieren `../../api/_lib/htmlText.mjs`. Die Datei (432 Zeilen) enthält keine `process.env`-, Secret- oder `fetch`-Zugriffe. Der einzige echte Datenaufruf beim Laden ist `GET /api/models`. (Die Grenzüberschreitung Client → `api/_lib` ist vorbestehend, nicht Teil dieser Änderung.)

## 5b. Grenzprüfungen

| Prüfung | Ergebnis |
|---|---|
| **1101 / 1150 / 1200 / 1256 px** | Toolbar 515/564/614/670 px; Labels sichtbar, 88 px breit, **+21 px Abstand** zu Karten; keine Überlappung mit Karten oder Controls; Overflow 0 |
| Englische Oberfläche | `<html lang="en">`; „Search loaded results", „Sort", „List", „10 per page" korrekt übersetzt; Geometrie identisch zu DE |
| Lange Jobtitel (158 Zeichen) | 6 Zeilen bei 1440, 5 bei 1000/390; **nicht abgeschnitten** (`scrollHeight == clientHeight`), `overflow-wrap: anywhere`, Karten- und Seiten-Overflow 0 |
| Tastaturbedienung | 8 Tab-Stops ab Stichwortfeld: Keyword → Alphabet → Alle → Unbewertet → Sortierung → Liste → Raster → Seitengröße; **jeder** Stop mit sichtbarem Fokusring |

## 6. Independent Review

**Durchgeführt** (`reviewer-01`, `opencode-go/claude-haiku-5-5`, nativ, read-only, sequenziell).

**Verdict: PASS_WITH_FINDINGS.** Der Reviewer weist selbst darauf hin, dass die Unabhängigkeit eingeschränkt ist (Modellfamilie des Implementierers unbekannt) und dass er ohne `git`-Zugriff den Vorher-Zustand nicht geprüft hat.

| Sev | Befund | Umgang |
|---|---|---|
| MEDIUM | `--phase before` änderte nur den Zielordner; Vorher-Evidenz wäre aus dem falschen Commit reproduzierbar gewesen | **behoben** — `--base <sha>` erzwingt den Basis-Commit, sonst Abbruch |
| MEDIUM | Label-Schiene 88 px zwischen 1101 und 1256 px, zweizeilig gekürzt | **bestätigt, kein Regress** — die akzeptierte Vorgabe fordert kompakte Labels; Abstand gemessen +21 px |
| MEDIUM | Statisches `open` öffnet nach Remount erneut | **kein Regress** — die Anforderung lautet „standardmäßig geöffnet"; dokumentiert |
| LOW | Zusicherung `position: static` kann den falschen Block treffen | offen, unkritisch |
| LOW | CSS-Grep-Tests prüfen keine Geometrie | offen, durch Harness-Messung abgedeckt |
| LOW | Toter Sticky-Block `styles.css:18469-18487` | offen, unkritisch |
| LOW | Client-Bundle enthält `htmlText` inkl. Entity-Tabelle | offen, vorbestehendes Muster |

## 7. Offene Punkte

1. **Tastatur-/EN-Abdeckung** ist eine Stichprobe, kein automatisierter Test.
2. **Bundle-Größe** des `htmlText`-Imports ist nicht gemessen.
3. **Labels unter 1256 px** sind auf 88 px gekürzt; vollständiger Titel über `title` und `aria-label`.
4. **`open` nach Remount** — bewusst akzeptiert.
5. Zwei LOW-Befunde aus dem Review (Grep-Zusicherungen, toter Sticky-Block) bleiben als Aufräum-Notiz offen.

## 8. Nicht geändert

Version `2.12.3`, kein Tag, kein Main-Merge, kein Deployment, keine Ledger-Anwendung, keine Trust-Anchor-Änderung, keine SEO-/MOCEF-/RIS-/AWS-Änderung, keine Tool-Berechtigungen, keine neuen Agenten oder Modelle.
