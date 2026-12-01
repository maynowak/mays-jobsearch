# JM-MAINTENANCE-VERCEL-02B — Execution Log (Deployment Batching & Branch Filter)

**Status: `READY FOR CONTROLLED PUSH`** — Implementierung und lokale Verifikation abgeschlossen;
**kein Push, keine Konfigurationsmutation außerhalb des Repos, kein Deployment.**

- **Datum:** 2026-12-01
- **Repository:** `maynowak/mays-jobsearch` · **Branch:** `feature/jm-maintenance-01`
- **Basis-HEAD:** `6cf8a37c675fd4b8d01c2db1c9201505ff125065` (= `origin`, Working Tree clean)
- **Freigegebene Policy:** P1 (Batching), P2 (Docs-Branch-Filter), P5 (Production-Auto-Deploy)
- **Nicht umgesetzt (nicht freigegeben):** Matcher-Preview-Deaktivierung (P3), Ignored Build Step (P4),
  Projekt-Settings-Mutation, Löschungen, Paid-Upgrade, Main-Merge, Version-Bump,
  Release-Management-Branch, manuelles Deployment/Retry.

## 1. Preflight

| Prüfung | Ergebnis |
| --- | --- |
| Branch/HEAD | `feature/jm-maintenance-01`, `6cf8a37` = `origin` |
| Working Tree | clean · projektlokales `node_modules` (Hardlink-Kopie im Worktree) |
| Basis | 8 Commits vor `origin/main` (`9c5b3b8`) |
| Bestand `vercel.json` | `git.deploymentEnabled: { "main": true }`; functions/crons/headers/redirects/rewrites vorhanden |

## 2. Implementierung (3 Schritte, lokal committet)

| Commit | Inhalt |
| --- | --- |
| `7c3923c` | `docs(workflow)`: §05 auf „Commit pro Step, Push pro Arbeitspaket/Phase“; neuer Abschnitt 2b (P1/P2, Quota-Semantik, Docs-Branch-Regel); AGENTS.md Development-Workflow ergänzt |
| `d3295a2` | `chore(vercel)`: `git.deploymentEnabled` um `docs/**` und `release-notes/**` (= false) erweitert; `main: true` und alle anderen Sektionen unverändert |
| `ba2fe2f` | `test(maintenance)`: 10 Tests für Filter-Map, Config-Integrität und Branch-Auflösung (Vercel-Semantik inkl. Overlap „true gewinnt“) |

**`vercel.json`-Diff (minimal):**

```diff
   "deploymentEnabled": {
-      "main": true
+      "main": true,
+      "docs/**": false,
+      "release-notes/**": false
   }
```

## 3. Verifikation

| Prüfung | Ergebnis |
| --- | --- |
| JSON-Validität | `vercel.json` parst |
| Filter-Tests | **10/10 PASS** (`tests/maintenance/deployment-config.test.mjs`) |
| Branch-Auflösung | main → deploy; `feature/**` → deploy; `docs/<name>`/`docs/x/y` → skip; `release-notes/<name>` → skip; `docs`/`release-notes` ohne Slash → deploy; Overlap: `true` gewinnt |
| Fokussierte Regressionstests | **21/21 PASS** (Filter 10 + Footer 4 + appInfo 7) |
| Vollsuite | **2206 PASS / 5 SKIP / 1 bekannter Flake** (`CvBuilderEditorPdf.test.tsx`, isoliert 4/4 PASS, zweimal bestätigt; bereits im Auditlog dokumentiert) |
| Build | `npm run build` (tsc + vite) **PASS** (nur bekannte Chunk-Warnung) |
| `git diff --check` | PASS |

## 4. Unverändert (P5 / Footer / Previews)

- Production-Auto-Deployments auf `main` bleiben für **beide** Projekte aktiv.
- Previews für Feature-Branches bleiben aktiv; reine Docs-Branches erhalten absichtlich kein Preview.
- Footer-Vertrag `Version {version} · {environment} · {branch} · {shortCommitSha}` unverändert;
  die eingefrorene Deployment-Identität entspricht dem tatsächlich deployten Commit (bei gebatchten
  Pushes der Head-Commit).
- Kein Ignored Build Step, keine Projekt-Settings-Änderung, keine Preview-Deaktivierung.

## 5. Dokumentierte Regel für Dokumentations-Branches

`docs/**` und `release-notes/**` sind ausschließlich für Dokumentation, Berichte und Auditlog
bestimmt. **Keine Produktänderungen** (`src/`, `api/`, Konfiguration, Paketdateien) auf diesen
Branches; Produktarbeit gehört auf einen Feature-Branch, damit Preview und Abnahme möglich bleiben.

## 6. Ausstehender Push

Die Commits sind **lokal** vorhanden. Ein konsolidierter Push erfolgt erst nach ausdrücklicher
Freigabe und verfügbarem Vercel-Kontingent:

```bash
git push origin feature/jm-maintenance-01
```

Erwartung: **ein** Push → ein Preview-Deployment pro Projekt (2 insgesamt) für den Head-Commit.

**STOP — READY FOR CONTROLLED PUSH.**
