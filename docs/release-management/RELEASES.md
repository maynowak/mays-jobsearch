# RELEASES — Release-Policy und Versions-Automation

Verbindliche Policy für Versionierung, Impact-Klassifikation, Changelog-/Report-Traceability und
Release-Gates. Gilt für dieses Repository (`maynowak/mays-jobsearch`) und alle Agenten/Tasks, die
Releases vorbereiten.

> **Grundsatz:** Automatisiert wird ausschließlich die **Vorbereitung** (Vorschlag, Prüfung,
> Nachweis). **Freigabe und Ausführung sind getrennte, menschliche Gates.** Es gibt keinen
> automatischen Version-Bump, keinen automatischen Tag und kein automatisches Deployment.

## 1. Impact-Klassen

| Klasse | Bedeutung | Beispiel |
| --- | --- | --- |
| `NONE` | Keine Release-Wirkung (Doku, interne Tests, reine Analyse) | README-Korrektur |
| `PATCH` | Fehlerbehebung ohne neue Funktionalität | Hotfix für Übersetzungs-Wrapper |
| `MINOR` | Neue, rückwärtskompatible Funktionalität | neuer CV-Upload-Weg |
| `MAJOR` | Inkompatible Änderung (Breaking Change) | API-/Vertragsbruch, entfernte Route |
| `UNCLASSIFIED` | Noch nicht klassifiziert — **blockiert** die Vorbereitung | offener PR ohne Review |

`UNCLASSIFIED` ist **kein** „NONE“. Ein nicht klassifizierter offener Change darf niemals
stillschweigend als „keine Release-Wirkung“ durchrutschen.

## 2. Explizite PR-Klassifikation

- Jeder PR einer Release-Kandidatur wird **einzeln** klassifiziert: `--pr <N>:<IMPACT>`.
- Die Klassifikation ist eine Review-Entscheidung, keine Ableitung aus Dateinamen oder Commit-Texten.
- Ein PR ohne Klassifikation macht die Kandidatur ungültig; ebenso ein unbekannter Token
  (`HOTFIX`, `SECURITY`, …) — die CLI bricht mit Exit 2 ab.
- Doppelte Nennungen desselben PR in einer Kandidatur sind ungültig (Exit 2).

## 3. Aggregation (höchste Wirkung gewinnt)

Reihenfolge: `NONE < PATCH < MINOR < MAJOR`; `UNCLASSIFIED` blockiert unabhängig von allen anderen.

| Eingaben | Aggregat | Nächste Version (Basis 2.2.0) |
| --- | --- | --- |
| `NONE` | `NONE` | 2.2.0 (kein Release) |
| `NONE`, `PATCH` | `PATCH` | 2.2.1 |
| `PATCH`, `MINOR` | `MINOR` | 2.3.0 |
| `MINOR`, `MAJOR` | `MAJOR` | 3.0.0 |
| `PATCH`, `UNCLASSIFIED` | `UNCLASSIFIED` | blockiert |

Die Berechnung ist deterministisch: gleiche Eingaben ergeben immer denselben Vorschlag.

## 3a. Permanentes Consent-Regressionsgate

- Jeder Pull Request gegen `main` (gegen den integrierten Merge-Kandidaten) und
  jeder Push auf `main` muss den Required Check **`Consent regression gate`**
  bestehen. Der Workflow hat keine Pfadfilter; relevante Regressionen dürfen
  nicht ungetestet durchrutschen.
- Das Gate führt `npm run test:consent-regression` aus: verbindliche
  Vitest-Dateiliste für R01–R20 sowie den gemockten Playwright-E2E
  (Desktop/Mobile, Grant→Reload→Withdraw→Reload→Regrant, 401/403/503-Gates,
  Art.-9-/Proof-Schutz, Demo/Gast ohne RIS-Schreibzugriff). Es gibt keine
  Fehlerunterdrückung, keinen Skip- oder PASS-Fallback und keine
  Live-Consent-Mutation/Production-Credentials.
- Reine QA-/CI-/Docs-Schutzänderungen an diesem Gate haben Release-Impact
  `NONE` (kein Version-Bump). Produkt-/Consent-Änderungen dürfen das Gate
  weder entfernen noch abschwächen.
- Die Aufnahme in das `main`-Ruleset als erforderlicher Statuscheck erfolgt
  als separate, ausdrücklich freigegebene Owner-Regeländerung; bestehende
  Required Checks, Signaturen und Security-Gates bleiben unverändert erhalten.

## 4. Version-Quelle und Lockfile

- `package.json` → `version` ist die **einzige autoritative** Versionsquelle.
- `package-lock.json` → `version` **und** `packages[""].version` müssen identisch sein; beide Felder
  werden unabhängig geprüft. Abweichung blockiert jede Release-Vorbereitung.
- Kein zweites Versions-File, keine hardcodierte Version in `buildInfo.ts`/`Footer.tsx`
  (`check-build-metadata.mjs` erzwingt das).

## 5. Changelog- und Report-Traceability

- Jeder PR einer Release-Kandidatur muss nach der Veröffentlichung im `docs/CHANGELOG.md`
  referenziert sein (`#<PR>`-Token im Eintrag) — sonst meldet
  `check-version-consistency.mjs` ein Finding.
- Ausnahmen sind ausschließlich **historische** (vor Changelog-Einführung) oder **reine
  Dokumentations-PRs** und stehen mit Typ, Begründung und Evidenz in
  `scripts/release-management/lib/changelog-exceptions.mjs`. Für tatsächliche Produktänderungen
  gibt es **keine** Ausnahme.
- Jede Kandidatur erzeugt einen Trace-Eintrag im Ledger `docs/release-management/RELEASES.json`
  (Release-ID, Datum, Basis-/Zielversion, PR-Klassifikationen, Report-Pfad, Auditlog-Zeile).
- Der Release-Report (`docs/reports/<RELEASE-ID>-RELEASE-CANDIDATE.md` bzw. der finale
  Release-Report) und der `docs/AI_AUDITLOG.md`-Eintrag sind Pflicht.

## 6. Git-Tags: nur vorwärts

- Release-Tags haben das Format `v<X.Y.Z>` und werden **nur** auf den tatsächlich freigegebenen,
  deployten Commit gesetzt.
- **Keine Retro-Tags** für vergangene Releases, kein Umsetzen/Löschen bestehender Tags, kein Tag auf
  einen nicht freigegebenen Commit.
- Ohne explizite menschliche Freigabe wird **kein** Tag erzeugt (in diesen Tasks grundsätzlich nicht).

## 7. Keine nachträglichen Versionszuordnungen

- Ein Release-Datum darf nicht älter sein als der neueste Changelog-Eintrag (forward-only,
  `prepare-release.mjs` blockiert das).
- Vergangene Changelog-Einträge werden nicht rückwirkend mit Versionen versehen; historische
  Lücken sind zulässig und dokumentiert, werden aber nicht erfunden.
- Ein bereits mit anderem Inhalt vorbereiteter Release-Identifier wird nicht überschrieben
  (Konflikt → blockiert).

## 8. Getrennte Gates

| Gate | Inhalt | Verantwortung | Automatisierung |
| --- | --- | --- | --- |
| **Vorbereitung** | Kandidat berechnen, Dateien vorschlagen, Trace schreiben | Agent/Task | `prepare-release.mjs` (read-only; `--write` nur in Fixtures) |
| **Freigabe** | Impact-Klassifikation, Changelog-Prosa, Version, Datum, Report prüfen | Mensch | keine |
| **Ausführung** | Version anwenden, Changelog committen, Tag setzen, deployen | Mensch | keine (bewusst nicht implementiert) |

`prepare-release.mjs --write` ist **ausschließlich** für isolierte Fixtures/Tests zugelassen und
verweigert in einem Git-Checkout (Exit 2). „Vorbereitet“ bedeutet nicht „freigegeben“ und nicht
„veröffentlicht“.

## 9. Idempotenz, Kandidaten-Identität und Duplikatschutz

Jede Kandidatur ist an ihren **exakten Quell-Commit** und ihre **klassifizierte PR-Menge** gebunden
(Ledger-Feld `sourceCommit`, `prs`). Die Identität umfasst Datum + Quell-Commit + PR-Klassifikationen.

- Gleiche Release-ID + identische Identität → **No-op** (Exit 0), keine Dateiänderung.
  Der No-op ist **nicht** blind: Ledger-Schema, gespeicherte Version (Basis + Impact), die
  Impact-Aggregation der gespeicherten PRs, die Zielversion gegenüber `package.json` sowie beide
  Lockfile-Felder werden erneut validiert. Jede Abweichung **blockiert**.
- Gleiche Release-ID + andere Identität (Inhalt oder Quell-Commit) → **blockiert** (Konflikt).
- Ein PR, der bereits Teil einer vorbereiteten Kandidatur ist, darf nicht erneut verwendet werden.
- Zwei Kandidaturen mit derselben Zielversion auf derselben Basisversion sind **blockiert**.
- Eine Kandidatur mit derselben Basisversion, aber **fremdem Quell-Commit**, gilt als **stale** und
  blockiert neue Kandidaturen (parallele Branches müssen zusammengeführt werden).

### Ledger-Schema (`docs/release-management/RELEASES.json`)

```json
{
  "schemaVersion": 1,
  "releases": [
    {
      "releaseId": "rel-2026-12-01",
      "date": "2026-12-01",
      "baseVersion": "2.2.0",
      "version": "2.2.1",
      "impact": "PATCH",
      "sourceCommit": "<7-40 hex oder fixture>",
      "prs": [{ "pr": 85, "impact": "PATCH", "note": null }],
      "status": "prepared",
      "trace": { "report": "docs/reports/...", "auditlog": "..." }
    }
  ]
}
```

Strukturell defekte Ledger (falsches `schemaVersion`, ungültige Werte, doppelte Release-IDs, doppelte
PRs, fehlender Trace) werden **fail-closed** mit Exit 2 abgewiesen.

`sourceCommit` ist der Repository-HEAD vor dem Version-Bump-/Release-Prep-Commit. Derselbe
Ledger-Validierungsvertrag (`lib/release-ledger.mjs`) wird von `prepare-release.mjs` und
`release:verify` (über `check-release-readiness.mjs`) verwendet. `sourceCommit` ist Pflicht;
`sourceCommit` und ein vorhandenes `releaseCommit` müssen syntaktisch gültig und in einem
Git-Checkout als Commit auflösbar sein (`fixture` ist nur außerhalb eines Git-Checkouts zulässig).
Fehlende, ungültige oder nicht nachvollziehbare Commit-Bindungen sowie inkonsistente
Impact-/Versionsangaben blockieren fail-closed. In `prepare-release.mjs` führen strukturelle
Ledger-Fehler zu Exit 2; in `release:readiness`/`release:verify` werden dieselben Ledger-Befunde
als blockierende Findings mit Exit 1 gemeldet.

## 10. Kommandos

```bash
# Vorbereitung (read-only, kein Schreibzugriff)
npm run release:prepare -- \
  --release rel-2026-12-01 \
  --pr 68:PATCH --pr 70:PATCH --pr 85:PATCH \
  --date 2026-12-01 --title "Stabilitäts-Release"

# Einheitliche Read-only-Verifikation (spawnt die bestehenden Validatoren)
npm run release:verify

# Einzelne Gates
npm run release:index        # Report-Index (read-only Drift-Check)
npm run release:check        # Version/Changelog-Konsistenz
npm run release:references   # Link-/Referenz-Integrität
npm run release:metadata     # Build-Metadaten (optional: -- --version X.Y.Z)
npm run release:readiness    # Release-Readiness
```

`--fixture` ist ein **expliziter** Fixture-Modus (fehlende dynamische Build-Metadaten werden als
dokumentierte Ausnahme toleriert) und wird in einem Git-Checkout verweigert. Repository-Gates
blockieren ohne dynamische Build-Metadaten.

Exit-Codes von `prepare-release.mjs`: `0` vorbereitet/no-op/kein Release nötig · `1` blockiert ·
`2` malformed (Argumente, JSON, ungültige Version).

## 11. Bezug zu den Findings

- **REL-F13:** Regressionstests pinnen keine konkrete Repository-Version mehr.
- **REL-F14:** ausstehende, nicht klassifizierte Änderungen sind `UNCLASSIFIED` und blockieren
  `check-release-readiness.mjs` (nie stillschweigend `NONE`).
- **REL-F15:** `check-build-metadata.mjs` ist der wiederverwendbare Prüf-Einstiegspunkt für
  Build-Identität und hypothetische Releases (nutzt dieselben Funktionen wie die Tests).
- **01H-Härtung:** fehlende/fehlschlagende dynamische Build-Metadaten blockieren Repository-Gates
  (Fixture-Ausnahme nur explizit mit `--fixture`); Kandidaten sind an Quell-Commit und PR-Set
  gebunden; idempotente No-ops validieren Ledger und Version; Ledger-Schema und Duplikatschutz sind
  fail-closed.

## 12. PR-Klassifikations-Gate

Jeder PR trägt einen Klassifikationsblock (Impact, Task ID, Report-Referenz, Changelog-Pflicht,
Test-Evidenz, Freigabestatus). Geprüft wird read-only mit
`node scripts/release-management/check-pr-classification.mjs --body-file <path> --pr <N>`:
fehlende, unbekannte oder konfliktäre Klassifikationen sowie fehlende Dokumentation blockieren.

- Vorlage: [`PR-CLASSIFICATION-TEMPLATE.md`](PR-CLASSIFICATION-TEMPLATE.md)
- CI-Integration: **installiert als read-only Workflow** (03A) — [`CI-GATE-PROPOSAL.md`](CI-GATE-PROPOSAL.md)
  (erforderlich: `fetch-depth: 0` + Fetch aller Branch-/Tag-Refs; PR-Merge-Checkout ist für das Gate
  zulässig, Release-Vorbereitung gehört nicht hinein). Kein Required-Check/Ruleset aktiviert.
