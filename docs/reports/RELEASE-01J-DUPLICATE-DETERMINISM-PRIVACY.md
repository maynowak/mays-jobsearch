# RELEASE-01J — Duplikatprüfung, Ref-Unabhängigkeit, Datenschutz-Rest

| Feld | Wert |
|---|---|
| Task | MAYS-AUDIT-REPORTING-RELEASE-01J |
| Branch | `release/audit-reporting-02` |
| Worktree | `worktrees/mays-jobsearch/integration-02` |
| Basis | `origin/main` = `2a69f0c8`, Head `0b59bff9` |
| Datum | 2026-12-12 |

## 1. Doppelte Report-Registrierung — vier Prüfungen, kein Fund

| Prüfung | Ergebnis |
|---|---|
| Schnittmenge `ACCOUNTED_REPORTS` ∩ `ACCOUNTED_REPORTS_POST_01A` | **0** von 67 bzw. 19 Einträgen |
| doppelte Schlüssel innerhalb einer Map | **0** |
| doppelte Pfade in `REPORT_INDEX.json` | **0** von 711 |
| doppelte Log-Titel | **0** |
| Validator-Hinweis auf Duplikate | keiner |

Damit ist **keine doppelte Registrierung nachweisbar**. Der Befund wird nicht als erledigt
gemeldet, sondern als offen zurückgegeben: es fehlt die konkrete Beobachtung, auf die er sich
bezieht (Datei, Zeile oder Meldung). Eine „Korrektur" ohne Befund wäre geraten.

## 2. Ref-unabhängiger Determinismus — Ursache beseitigt

`lastCommitMap()` las den letzten Commit je Report aus Git und schrieb ihn in den Index. Damit
hing die serialisierte Datei vom **Checkout-Zustand** ab: jeder neue Commit verschob die Werte,
und ein committeter Index konnte nie mit dem nächsten HEAD übereinstimmen. Genau das erzwang
bisher den zweiten „Index-Commit".

**Änderung:** Git-Metadaten sind jetzt **opt-in** (`MAYS_INDEX_GIT_META=1`). Ohne die Variable
liefert `lastCommitMap()` eine leere Map; `lastCommit` ist `null`, der Index ist eine reine
Funktion des Baums. Das Verhalten für Nicht-Git-Checkouts war bereits so dokumentiert.

Nachweis: Index nach dem Commit regeneriert und die Serialisierung gegen eine Neuerzeugung
verglichen — siehe § 4.

## 3. Datenschutz-Rest im Release-Scope

`<ACCOUNT-ID-B>` stand wieder in `docs/AI_AUDITLOG.md:4421`. Ursache ist nicht diese Arbeit,
sondern die Historie: `8d6cf38e fix(merge): restore full auditlog and changelog after union
resolution` hat den vollständigen Log wiederhergestellt und damit die zuvor ersetzte Kennung
zurückgebracht — in `8edcd85a` und in `origin/main` je **1×** vorhanden.

Ersetzt durch `<ACCOUNT-ID-B>`, konsistent zur ersten Redaktionsrunde. Nachsuche über alle
Release-Dateien: **0 Treffer** für alle ersetzten Muster. Der abgeleitete Schlüssel im
`REPORT_INDEX.json` (`"<ACCOUNT-ID-B>": "numericRunOrDeploymentIds"`) verschwindet mit der
Neuerzeugung, weil er aus dem Log stammt.

## 4. Verifikation

| Prüfung | Ergebnis |
|---|---|
| `node --check index-core.mjs` | OK |
| `npm run release:verify` | **5/5 PASS** |
| `npm run audit:check` | **PASS** |
| Version | `2.12.3` unverändert |
| Tag | keiner |

## 5. Offen

1. **Duplikat:** ohne konkrete Beobachtung nicht auflösbar (§ 1).
2. `lastCommit` ist jetzt `null`; wer die Git-Herkunft je Report braucht, muss
   `MAYS_INDEX_GIT_META=1` setzen. Das ist eine bewusste Verhaltensänderung.
3. Der alte Branch `release/audit-reporting-01` und PR #135 bleiben unverändert.
