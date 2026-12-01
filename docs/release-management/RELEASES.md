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

## 9. Idempotenz und Duplikatschutz

- Gleiche Release-ID + identische Eingaben → **No-op** (Exit 0), keine Dateiänderung.
- Gleiche Release-ID + andere Eingaben → **blockiert** (Konflikt).
- Ein PR, der bereits Teil einer vorbereiteten Kandidatur ist, darf nicht erneut verwendet werden.
- Zwei Kandidaturen mit derselben Zielversion auf derselben Basisversion sind **blockiert** —
  Kandidaten müssen zusammengeführt werden.

## 10. Kommandos

```bash
# Vorbereitung (read-only, kein Schreibzugriff)
node scripts/release-management/prepare-release.mjs \
  --release rel-2026-12-01 \
  --pr 68:PATCH --pr 70:PATCH --pr 85:PATCH \
  --date 2026-12-01 --title "Stabilitäts-Release"

# Begleitende, unabhängige Gates
node scripts/release-management/check-version-consistency.mjs
node scripts/release-management/check-release-readiness.mjs
node scripts/release-management/check-build-metadata.mjs [--version X.Y.Z]
node scripts/release-management/check-reference-integrity.mjs
node scripts/release-management/validate-report-index.mjs
```

Exit-Codes von `prepare-release.mjs`: `0` vorbereitet/no-op/kein Release nötig · `1` blockiert ·
`2` malformed (Argumente, JSON, ungültige Version).

## 11. Bezug zu den Findings

- **REL-F13:** Regressionstests pinnen keine konkrete Repository-Version mehr.
- **REL-F14:** ausstehende, nicht klassifizierte Änderungen sind `UNCLASSIFIED` und blockieren
  `check-release-readiness.mjs` (nie stillschweigend `NONE`).
- **REL-F15:** `check-build-metadata.mjs` ist der wiederverwendbare Prüf-Einstiegspunkt für
  Build-Identität und hypothetische Releases (nutzt dieselben Funktionen wie die Tests).
