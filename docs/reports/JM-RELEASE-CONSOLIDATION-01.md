# JM-RELEASE-CONSOLIDATION-01 — Konsolidierung G05-A (JM-44)

- **Task-ID:** JM-RELEASE-CONSOLIDATION-01 · Gruppe **G05-A** · JM-44
- **Integrationsbranch:** `integration/jm-release-consolidation-01`
- **Ausgangs-Main:** `9c5b3b8` (Merge PR #88, unverändert — kein Main-Merge in diesem Auftrag)
- **Modus:** kontrollierte Integration von fünf PR-HEADs, STOP am Release-Gate
- **Status (laufend):** Integration läuft

## 1. Ausgangslage (Phase A — Preflight)

| PR | Gruppe | Arbeitspakete | Erwartet | Verifiziert | CI |
|---|---|---|---|---|---|
| #89 | G01 | Mobile CV Upload | `417ca27` | ✓ exakt | CodeQL pass · Vercel pass |
| #90 | G01 | Profil Loading UX | `5fed573` | ✓ exakt | CodeQL pass · Vercel pass |
| #91 | G01 (Base = #90) | Consent Mobile UX | `96e5c8d` | ✓ exakt, Base `feature/jm-profile-loading-ux-01` | Vercel pass |
| #92 | G03 | Account Management | `971830e` | ✓ exakt | CodeQL pass · Vercel pass |
| #93 | G04 | Responsive UX + Demo | `02e5166` | ✓ exakt | CodeQL pass · Vercel pass |

- Keine unerwarteten fachlichen Änderungen; offene PRs sonst nur #29/#32/#34/#35
  (Docs, ausgeschlossen) und #1 (ausgeschlossen) → kein STOP.
- 15 bestehende Worktrees und der Haupt-Worktree
  (`/home/dci-student/projects/mays-jobsearch`, untracked Dateien) unberührt;
  eigener Integrationsworktree `/tmp/opencode/mays-jobsearch-integration-01`.
- Bestehende Release-Management-Regeln berücksichtigt (Branch
  `feature/jm-release-management-01`, JM-REL-01H): **keine** eigene
  Versionsverwaltung, `package.json`-Version **2.2.0 unverändert**, PR-Klassifikations-Block
  und `docs/CHANGELOG.md`-Eintrag werden genutzt. `API_VERSIONING_STANDARD.md`
  (URL-Versionierung) nicht einschlägig — keine API-Änderung.

## 2. Integrationsmatrix (Phase B)

Überschneidungen (5 PRs, `git diff --name-only origin/main...<head>`):

| Datei | #89 | #90 | #91 | #92 | #93 | Maßnahme |
|---|---|---|---|---|---|---|
| `docs/AI_AUDITLOG.md` | ✓ | ✓ | ✓ | ✓ | ✓ | Konflikt an der Spitze → **alle Einträge** behalten |
| `package.json` | ✓ | ✓ | ✓ | ✓ | ✓ | Konflikt benachbarter Scriptzeilen → **Verein aller Skripte** |
| `src/App.tsx` | ✓ | ✓ | ✓ | – | ✓ | regionsweise auflösen, alle Features erhalten |
| `src/i18n.tsx` | ✓ | ✓ | ✓ | ✓ | – | Schlüsselblöcke vereinigen (DE **und** EN) |
| `src/styles.css` | – | ✓ | ✓ | ✓ | ✓ | Regelblöcke vereinigen |
| `DashboardV2.tsx` / `.test.tsx` | – | ✓ | ✓ | ✓ | – | Statusübersicht (#90/#91) **und** Kontobereich (#92) erhalten |
| `tests/e2e/profile-storage-consent.mjs` | – | ✓ | ✓ | ✓ | ✓ | **identischer `_lib`-Bypass → genau einmal** (JM-41-Teil) |
| `jm-profile-loading-ux-01.mjs` + Report/Assets | – | ✓ | ✓ | – | – | gestapelt, identischer Inhalt |
| übrige Dateien | nur 89 | nur 90/91 | nur 91 | nur 92 | nur 93 | keine Überschneidung |

Fachlich notwendige Reihenfolge: **#90 → #91** (Stapel-Abhängigkeit);
#91 nicht zusätzlich cherry-picken (Merge-Base = #90-Head).

Relevante Regressionen je Schritt: s. Abschnitt „Funktions- und Testmatrix".

## 3. Integrationsverlauf (Phase C)

| Schritt | Quelle | Merge | Konflikte | Fokussierte Tests | Status |
|---|---|---|---|---|---|
| C1 | PR #89 `417ca27` | Merge-C1 | keine | `tsc` PASS · Unit 142/142 (cvFileRead, pdf, CvBuilderImportDialog/-Navigator, App) · E2E `cv-mobile-upload-02` (0 Failures) · `guest-cv` grün | ✅ |
| C2 | PR #90 `5fed573` | `bc92abf` | **nur** `docs/AI_AUDITLOG.md` (Verein aller Einträge) | `tsc` PASS · Unit **162/162** (profileStatus, ProfileStatusOverview, DashboardV2, App, i18n) · E2E `profile-loading-ux-01` grün · `profile-storage-consent` grün | ✅ |
| C3 | PR #91 `96e5c8d` | `c3b7428` | **nur** `docs/AI_AUDITLOG.md` (Verein) | `tsc` PASS · Unit **169/169** (Consent-Satz + DashboardV2/App) · E2E `consent-mobile-ux-01` 0 Failures · `profile-storage-consent` grün | ✅ |
| C4 | PR #92 `971830e` | `b9256c4` | **5 Dateien**: Auditlog (Verein), i18n EN+DE (`profileStatus/consent` + `account`), styles.css (2 Blöcke semantisch rekonstruiert), DashboardV2-Imports (Verein), `profile-storage-consent` (Bypass 1×) | `tsc` PASS · Unit **79/79** (Account-Satz + DashboardV2) · E2E `account-management-01` 0 Failures · `account-erasure` PASS | ✅ |
| C5 | PR #93 `02e5166` | `cff9e77` | Auditlog (Verein), `styles.css` 1 Block (Consent/Account + G04-Blöcke vereint), `profile-storage-consent` (Doppel-Bypass → 1×) | `tsc` PASS · Unit **117/117** (App, i18n) · E2E `mobile-responsive-01` 15/15 · `nav-scroll` grün · `demo` ALL PASSED | ✅ |

*(wird je Schritt aktualisiert)*

## 4. Funktions- und Testmatrix (Phase D)

*(nach C5)*

## 5. CI- und CodeQL-Evidenz

*(nach C5)*

## 6. Verbleibende Blocker

*(nach C5)*

## 7. Gemeinsame Geräteabnahme — Checkliste

*(nach C5)*
