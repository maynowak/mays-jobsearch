# AUDIT ENFORCEMENT 01 — Durchsetzung des Audit-Gates, Ist-Zustand

Stand: 2026-12-11 · Branch: `release/audit-reporting-01` · Auftrag: `MAYS-AUDIT-REPORTING-RELEASE-01C`

Read-only Bestandsaufnahme. Es wurde **keine** Infrastruktur geändert, kein Workflow angelegt,
keine Repository-Einstellung verändert.

## 1. Kernaussage

Das Audit-Gate ist in beiden Repositories **lokal und freiwillig**. Es gibt in keinem der beiden
Repositories eine serverseitige Durchsetzung des Audit-, Index- oder Report-Gates.

Ein lokaler Pre-Commit-Hook ist **kein** nicht umgehbares Quality Gate. Er ist eine
Selbstverpflichtung mit guter Wirkung im Alltag und ohne Wirkung gegen `--no-verify`,
`git push --force` oder einen Klon ohne installierten Hook.

## 2. Mays-Jobsearch — serverseitig

Der Schutz von `main` läuft über **Rulesets**, nicht über klassische Branch-Protection
(`GET /branches/main/protection` → `404 Branch not protected`).

Ruleset `main-production-protection` (ID 28338835), `enforcement: active`, Ziel
`~DEFAULT_BRANCH`, zuletzt geändert 2026-12-02:

| Regel | Ausprägung |
|---|---|
| `deletion` | Löschen von `main` blockiert |
| `non_fast_forward` | Force-Push blockiert |
| `required_status_checks` | `strict: true`; verlangt `CodeQL`, `CodeQL Analysis (javascript-typescript, none)`, `PR release classification` |
| `code_scanning` | CodeQL, Schwelle `high_or_higher` |
| `pull_request` | PR verlangt; **`required_approving_review_count: 0`**; Merge/Squash/Rebase erlaubt; `require_extra_approval_for_unattributed_changes: true` |
| `required_signatures` | signierte Commits auf `main` verlangt |
| `bypass_actors` | `[]` |
| `current_user_can_bypass` | `never` |

Bewertung:

- **Positiv:** kein Force-Push, kein Löschen, signierte Commits, kein Bypass-Akteur, PR-Pflicht.
- **Lücke 1 — kein Audit-Check:** unter den verlangten Status-Checks ist **kein** Audit-, Index-
  oder Report-Check. Ein PR ohne Audit-Eintrag kann `main` erreichen, wenn CodeQL und die
  PR-Klassifikation grün sind.
- **Lücke 2 — keine Freigabe:** `required_approving_review_count: 0`. Ein unabhängiges Review
  ist organisatorisch gefordert, aber nicht durchgesetzt.
- **Lücke 3 — kein CI-Lauf:** kein Workflow in `.github/workflows/` ruft `audit:check` oder
  `audit-index` auf. `release:verify` und die Skripte unter `scripts/release-management/`
  referenzieren den Audit-Check ebenfalls nicht.

## 3. mays-opencode-agents — serverseitig

- Kein `.github`-Verzeichnis, also **keine CI**.
- `GET /branches/main/protection` → `403 Upgrade to GitHub Pro or make this repository public`.
- `GET /rulesets` → dieselbe `403`.

Bewertung: **keine serverseitige Durchsetzung**. `main` ist direkt beschreibbar, Force-Push ist
möglich, es gibt keine Pflicht-Checks und keine Signaturpflicht auf Serverseite. Ursache ist die
Tarifgrenze des privaten Repositories, nicht eine Fehlkonfiguration.

## 4. Lokale Hooks — Wirkung und Grenzen

Beide Repositories enthalten `scripts/git-hooks/pre-commit` versioniert. Aktiviert wird er über
`core.hooksPath`, und dieser Wert steht **nur in der lokalen Git-Konfiguration**
(`--global` und `--system` sind nicht gesetzt, `extensions.worktreeConfig` ist aus).

Daraus folgt:

| Situation | Wirkung des Gates |
|---|---|
| Vorhandener Klon mit gesetztem `core.hooksPath` | wirksam |
| Frischer Klon ohne `git config core.hooksPath scripts/git-hooks` | **unwirksam** — die Datei ist da, der Hook läuft nicht |
| `git commit --no-verify` | **unwirksam** |
| `git push` | **unwirksam** — kein Server-Gegenstück |
| Merge (Jobsearch-Hook, `MERGE_HEAD` vorhanden) | **bewusst ausgenommen**; Konfliktauflösung wird nicht geprüft |
| Rebase | **nicht belegt**; ein Rebase kann Commits ohne Hook-Lauf erzeugen (`--no-verify` ohnehin) |

Der Merge-Ausnahmefall ist sachlich begründet (sonst wäre jeder Merge blockiert), verschiebt die
Prüfung aber auf den Zeitpunkt vor dem Merge. Er ist kein Ersatz für einen Server-Check.

Weitere Einschränkungen, die das Gate nicht schließt:

- **Baseline-Freigabe per Umgebungsvariable** (`MAYS_BASELINE_APPROVED=1`): verhindert ein
  versehentliches Weiten, nicht ein bewusstes.
- **`LEGACY`-Ausnahme** im Jobsearch-Hook: Dateien unter `docs/reports/LEGACY` sind vom
  Report-Gate ausgenommen.
- **Branch-Pfad `feature/agent-*`**: verlangt irgendeinen neuen Report, ohne Task-ID- oder
  Inhaltsprüfung; der Branchname ist frei wählbar.
- **Arbeitsbaum statt Index**: der Index-Check liest die Arbeitsdatei, nicht den gestagten Blob.
  Eine ungestagte Änderung kann den Check daher beeinflussen.

## 5. Risikobewertung

| Risiko | Eintritt | Wirkung | Bewertung |
|---|---|---|---|
| Change ohne Audit-Eintrag erreicht `main` (Jobsearch) | möglich | Audit-Trail unvollständig | **MITTEL** |
| Change ohne Audit-Eintrag erreicht `main` (Agenten) | möglich, zusätzlich ohne CI | Audit-Trail unvollständig | **HOCH** |
| Force-Push auf Agenten-`main` | möglich | History-Verlust | **MITTEL** |
| Unbemerkter Verstoß durch `--no-verify` | möglich | Gate wirkungslos im Einzelfall | **MITTEL** |
| Verwaister/toter Verweis nach Merge | möglich | Index driftet | **NIEDRIG** |

## 6. Empfohlene Schließung — nicht ausgeführt

Diese Maßnahmen sind **Vorschläge**, keine Umsetzung. Sie erzeugen neue Infrastruktur bzw.
ändern Repository-Einstellungen und benötigen eine eigene Freigabe.

1. **Jobsearch:** CI-Job (z. B. `audit`), der `npm run audit:check` ausführt; als vierter
   Pflicht-Status-Check im Ruleset eintragen. Damit wäre das Gate serverseitig wirksam.
2. **Jobsearch:** `required_approving_review_count` auf mindestens 1 setzen, wenn unabhängiges
   Review durchgesetzt werden soll.
3. **Agenten-Repo:** CI erst nach Tarif-/Sichtbarkeitsentscheidung möglich; bis dahin bleibt nur
   die lokale Selbstverpflichtung. Ein Server-Gate ist dort derzeit **nicht** herstellbar.
4. **Beide:** Installationsschritt des Hooks dokumentieren und prüfen (eine Zeile pro Klon).
5. **Beide:** Merge-Ausnahme beibehalten, aber durch einen Server-Check flankieren.

## 7. Geltung für dieses Release

Für den Release-Nachweis gilt: die Gates sind **lokal ausgeführt und belegt**, nicht serverseitig
erzwungen. Der Release-Report darf deshalb nicht behaupten, das Audit-Gate sei nicht umgehbar.
Die Release-Branches `release/audit-reporting-01` existieren noch nicht auf dem Remote; der
Ruleset greift erst beim PR gegen `main`.
