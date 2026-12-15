# Release-Management-Modul — Nutzung & Validierung

**Modul:** [`scripts/release-management/`](../../scripts/release-management/) · **Index:** [`REPORT_INDEX.json`](REPORT_INDEX.json) (authoritativ) · **Anzeige:** [`REPORT_INDEX.md`](REPORT_INDEX.md) (generiert)
Voraussetzung: Node 22, keine weiteren Dependencies. Alle Kommandos laufen read-only, bis `--write` explizit gesetzt ist.

## Kommandos

```bash
# 1) Drift-Check (read-only, verändert niemals etwas)
node scripts/release-management/build-report-index.mjs
#    Ausgabe: Inventar + Validierung; exit 0 = Index aktuell, 1 = Drift/Regressions, 2 = malformed (fail-closed)

# 2) Index explizit neu schreiben (einziger Schreibpfad)
node scripts/release-management/build-report-index.mjs --write
#    aktualisiert REPORT_INDEX.json UND REPORT_INDEX.md; exit 0/1 analog (1 = Regressions dokumentiert)

# 3) Validierung (read-only: Schema, Drift, Referenzen, historische Baseline)
node scripts/release-management/validate-report-index.mjs
#    exit 0 = PASS · 1 = Funde (Drift/Regressions) · 2 = malformed (fail-closed)

# Hilfe
node scripts/release-management/build-report-index.mjs --help
```

`--root <dir>` (überwiegend für Tests) erlaubt die Arbeit an einem alternativen Repository-Root.

## SEO-Build-Gate vor der Release-Verifikation

`npm run release:verify` enthält seit C00-C den sechsten Schritt `seo build artifacts`.
Dieser prüft die tatsächlich gebauten Dateien in `dist/` und schlägt ohne Build fail-closed fehl.
Vor der Release-Verifikation daher immer:

```bash
npm ci
npm run build
npm run release:verify
```

Der PR-Check `release-classification` führt diese beiden Schritte selbst aus; der Main-Push-Workflow
`seo-gates` baut und validiert ebenfalls. Die Route-Liste wird aus `dist/sitemap.xml` gelesen und
wächst mit neuen öffentlichen Seiten automatisch mit.

## Was deterministisch garantiert ist

- Ausgabe hängt **nur** vom Inhaltsstand ab: keine Zeitstempel, keine HEAD-SHAs, keine
  Zufallswerte. Ein zweiter Durchlauf (`--write` oder read-only) erzeugt **keinen Diff**.
- Berichte/Assets werden ausschließlich gelesen — das Modul löscht, benennt oder verschiebt
  nie etwas (`reports`, `assets`, `docs/reports/**` sind strikt read-only).
- Reihenfolgen sind stabil (Pfade sortiert, Kategorien in fester Reihenfolge).

## Klassifikationsschema (`REPORT_INDEX.json`)

Pflichtfelder je Report-Eintrag (validiert von `validateIndexObject`):

| Feld | Typ / Enum | Bedeutung |
| --- | --- | --- |
| `path` | `docs/reports/...` | eindeutig, sortiert |
| `bytes`, `contentHash` | Zahl / 16-Hex | Struktur-/Änderungserkennung |
| `category` | `bugfix, design, diagnosis, docs, execution, feature, privacy-ris, release, security, ux, verification, unclassified` | Kategorie; **`unclassified`**, wenn keine Regel zuverlässig greift |
| `classification` | `baseline, auto, verified, unclassified` | Herkunft der Klassifikation |
| `status`, `firstDate`, `era`, `lastCommit`, `prs` | … | Extrahierte Metadaten |
| `auditlogReferenced`, `auditlogEntries` | boolean / Liste | Auditlog-Referenzvalidierung |
| `assetRefCount`, `hasDeployEvidence`, `flags` | … | Referenzen, Release-Evidenz, Hinweise |

`classification: "verified"` schützt **manuell verifizierte** historische Metadaten: Der
Generator übernimmt `category`/`status`/`era` aus dem bestehenden Eintrag und schreibt sie nie
überschrieben zurück. Nicht verifizierte Bestandseininträge (`baseline`/`auto`) behalten ihre
akzeptierte Kategorie; strukturelle Felder werden neu berechnet (`flags: category-preserved-from-index`
bzw. `changed-since-index` dokumentieren das).

## Validierungsverhalten

- **Regressions** (Exit 1): neue fehlende Report-Referenzen, neue ungeklärte SHA-Tokens,
  unkontrolliert neue Reports, doppelte Report-Inhalte, neue kaputte Links, neue verwaiste
  Assets, Reports ohne Auditlog-Referenz, verschwundene Index-Einträge.
- **Historical exceptions** (erlaubt, dokumentiert): die 01A-Befunde aus
  `lib/baseline-01a.mjs` — 2 fehlende Reports, 2 ungeklärte SHA-Tokens, 317 unreferenced,
  840 verwaiste Assets, 32 Broken Links (nach Klasse), plus Kontext je Eintrag.
  Historische Ausnahmen sind **von neuen Regressions zu unterscheiden** — beides wird
  getrennt ausgewiesen (`resolvedSinceBaseline` listet inzwischen behobene Punkte).
- **Accounting**: Reports, die diese Tasks selbst anlegen, stehen explizit in
  `ACCOUNTED_REPORTS` (`lib/baseline-01a.mjs`) mit Begründung — alles andere ist Regressions.
- **Fail-closed**: defektes/unklares JSON, unbekanntes Schema, ungültige Enum-Werte,
  unbekannte Argumente → Exit 2, **keine** Schreibvorgänge.

## Historische Baseline (01A)

`lib/baseline-01a.mjs` friert die 01A-Discovery-Befunde samt Evidenz ein
(Quelle: [`docs/reports/JM-RELEASE-MANAGEMENT-01A-EXECUTION_LOG.md`](../reports/JM-RELEASE-MANAGEMENT-01A-EXECUTION_LOG.md)).
Die **aktuelle** Inventarzahl wird dagegen **nie** hart kodiert — der Index bildet immer den
tatsächlichen Repository-Stand ab.

## Konsistenz-Validatoren (01C/01D/01E)

Alle read-only, mit `--root <dir>` für Fixtures, Exit-Codes `0` PASS · `1` Findings · `2` malformed:

```bash
node scripts/release-management/check-reference-integrity.mjs [--external]
node scripts/release-management/check-version-consistency.mjs
node scripts/release-management/check-release-readiness.mjs
```

Geprüfte Regeln (eine Implementierung in `lib/release-consistency.mjs`, von beiden CLIs genutzt):

- `package.json`-Version strikt `X.Y.Z` (keine führenden Nullen, kein `v`, keine Pre-Release-Suffixe).
- `package-lock.json`: `version` **und** `packages[""].version` unabhängig gegen `package.json`.
- `Footer.tsx`: gerenderte Reihenfolge exakt `version · env · branch · commitSha`, Trenner `" · "`.
- Changelog-Release-Einträge (`YYYY-MM-DD — Titel`) newest-first; der historische Anhang
  (`Unreleased`/Versions-Überschriften) ist **keine** geordnete Release-Liste und wird ausgenommen.
- Jeder Auditlog-Eintrag im Format `PR [#N]` (nicht `OPEN`/`DRAFT`) muss im Changelog (`#N`) oder in
  `lib/changelog-exceptions.mjs` mit Typ, Begründung und Evidenz abgedeckt sein. Unaufgelöste
  Abdeckung ist ein Finding — nie stillschweigend akzeptiert.
- Release-Impact wird nur aus **ausstehenden** `Unreleased`-Abschnitten **oberhalb** des neuesten
  Release-Eintrags abgeleitet (Heuristik, informativ); der Vorschlag ist nie eine Freigabe.
- Der Ledger `docs/release-management/RELEASES.json` wird mit demselben Vertrag wie in
  `prepare-release.mjs` geprüft (`lib/release-ledger.mjs`): Schema, Pflicht-`sourceCommit`,
  auflösbare `sourceCommit`-/`releaseCommit`-Bindungen im Git-Checkout, eindeutige PRs und
  reproduzierbare Impact-/Versionsableitung. Fehlende oder nicht nachvollziehbare Bindungen
  blockieren `release:readiness` und damit `release:verify` fail-closed.

## Release-Policy und Version-Automation (01G)

Verbindlich: [`RELEASES.md`](RELEASES.md) — Impact-Klassen (`NONE`, `PATCH`, `MINOR`, `MAJOR`,
`UNCLASSIFIED`), explizite PR-Klassifikation, höchste Wirkung gewinnt, Changelog-/Report-Traceability,
`package.json` als einzige Versionsquelle, beide Lockfile-Felder synchron, forward-only Tags,
keine rückwirkenden Versionszuordnungen, getrennte Freigabe-/Ausführungs-Gates.

```bash
# Vorbereitung (read-only): explizite PR-Impacts, deterministische nächste Version,
# Vorschläge für package.json/package-lock.json/Changelog, Trace + Duplikatschutz
node scripts/release-management/prepare-release.mjs \
  --release rel-2026-12-01 --pr 85:PATCH --pr 70:PATCH --date 2026-12-01

# Build-Identität (inkl. hypothetischem Release)
node scripts/release-management/check-build-metadata.mjs --version 2.2.1 --env preview \
  --branch feature/jm-release-management-01 --sha abc1234
```

`--write` ist ausschließlich für isolierte Fixtures zugelassen und verweigert Git-Checkouts
(Exit 2). Freigabe und Ausführung bleiben menschliche Gates.

## npm-Einstiegspunkte und einheitliche Verifikation (01H)

```bash
npm run release:index        # Report-Index (read-only Drift-Check)
npm run release:check        # Version/Changelog-Konsistenz
npm run release:references   # Link-/Referenz-Integrität
npm run release:metadata     # Build-Metadaten (dynamisch verpflichtend; --fixture nur in Fixtures)
npm run release:readiness    # Release-Readiness
npm run release:prepare -- --release <id> --pr <N>:<IMPACT>   # Vorbereitung (read-only)
npm run release:verify       # alle sechs Read-only-Gates in einem Lauf
```

PR-Klassifikation: [`PR-CLASSIFICATION-TEMPLATE.md`](PR-CLASSIFICATION-TEMPLATE.md) und
`node scripts/release-management/check-pr-classification.mjs --body-file <path> --pr <N>`.
Die CI-Integration ist ein **nicht aktivierter Vorschlag**: [`CI-GATE-PROPOSAL.md`](CI-GATE-PROPOSAL.md).

## Tests

`tests/release-management/` (vitest, läuft mit `npm test`):

```bash
npx vitest run tests/release-management
```

Fixtures liegen in `tests/release-management/fixture-root.mjs` (temporäres Repo-Root mit
`package.json`, `package-lock.json`, `Footer.tsx`, `CHANGELOG.md`, `AI_AUDITLOG.md`, Index).
