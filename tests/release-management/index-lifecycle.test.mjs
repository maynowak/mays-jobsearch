// JM-REL-03D-POST-MERGE — index lifecycle regression suite.
//
// Guards the merge-dependent index lifecycle fix (schema v3):
//  * a merge that changes no content must NOT invalidate the committed index
//    (pre-fix failure mode: the stored mergeCommitPrs/prsUnverified snapshots
//    went stale with every merge commit → "index in sync" gate red on main),
//  * content regressions must still be detected strictly after a merge,
//  * legacy v2 indexes migrate by dropping the volatile snapshot fields,
//    while live diagnostics (prFacts) keep reporting the current truth.
import { execSync, spawnSync } from "node:child_process";
import { appendFileSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createFixture } from "./fixture-root.mjs";
import {
  buildIndex,
  parseIndexJson,
  renderMarkdown,
  SCHEMA_VERSION,
  stripMergeDependent,
  shaEvidenceHash,
  SHA_EVIDENCE_FILE,
} from "../../scripts/release-management/lib/index-core.mjs";
import { BASELINE_01A } from "../../scripts/release-management/lib/baseline-01a.mjs";

const BUILD_CLI = join(process.cwd(), "scripts/release-management/build-report-index.mjs");
const REPORT = "docs/reports/LIFECYCLE-EXAMPLE.md";

const AUDITLOG = `# AI Auditlog

2026-12-01 · JM-LIFECYCLE-01 — Lifecycle
- Umsetzung von PR #7 (offen, kein Merge-Nachweis).
`;

const fixtures = [];
afterEach(() => {
  while (fixtures.length) fixtures.pop().cleanup();
});

function runBuild(root, args = []) {
  // Ohne existsSync/Write-Paar (TOCTOU, CodeQL js/file-system-race — dasselbe
  // Muster wie im Fix von JM-REL-03D-SEC): unbedingtes, idempotentes Schreiben
  // der Fixture-Datei, die ausschließlich dieser Test besitzt.
  const baselineFile = join(root, "_baseline.json");
  writeFileSync(
    baselineFile,
    JSON.stringify(
      {
        baseline: BASELINE_01A,
        accounted: { [REPORT]: "Fixture report for the JM-REL-03D-POST-MERGE lifecycle test." },
      },
      null,
      2
    ) + "\n"
  );
  return spawnSync(process.execPath, [BUILD_CLI, "--root", root, "--baseline", baselineFile, ...args], {
    encoding: "utf8",
  });
}

function gitFixture() {
  const created = createFixture({
    auditlog: AUDITLOG,
    files: { [REPORT]: "# LIFECYCLE-EXAMPLE\n\nFixture-Inhalt für den Index-Lebenszyklus-Test.\n" },
  });
  fixtures.push(created);
  // Der Default-Index ("schemaVersion": 2 ohne reports) ist kein gültiger
  // Startzustand — die CLI soll ihn selbst frisch erzeugen.
  const indexPath = join(created.root, "docs/release-management/REPORT_INDEX.json");
  rmSync(indexPath, { force: true });
  writeFileSync(
    join(created.root, ...SHA_EVIDENCE_FILE.split("/")),
    `${JSON.stringify({ version: 1, shaTokenEvidenceSha256: shaEvidenceHash({}), reviewReason: "fixture" }, null, 2)}\n`
  );
  const git = (cmd) =>
    execSync(cmd, { cwd: created.root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  git("git init -q && git config user.email test@example.test && git config user.name Test && git add -A && git commit -qm base");
  return { created, git };
}

describe("index lifecycle under merges (JM-REL-03D-POST-MERGE)", () => {
  it("a merge without content changes keeps the committed index in sync", () => {
    const { created, git } = gitFixture();

    // Index frisch erzeugen (echter CLI-Pfad). Der erste Lauf auf einer
    // frischen Fixture kann Baseline-Zählungen dokumentieren (exit 1) —
    // entscheidend ist der stabile Zustand danach.
    runBuild(created.root, ["--write"]);
    const second = runBuild(created.root, ["--write"]);
    expect(second.status).toBe(0);

    // Live-Diagnose vor dem Merge: PR #7 im Auditlog ohne Merge-Nachweis.
    const pre = buildIndex(created.root);
    expect(pre.reconciliation.auditlog.prsUnverified).toContain(7);
    expect(pre.reconciliation.auditlog.mergeCommitPrs).not.toContain(7);

    // Merge ohne Inhaltsänderung (nur Merge-Commit mit PR-#7-Nachweis).
    const branch = git("git rev-parse --abbrev-ref HEAD");
    git(`git checkout -qb feature/pr-7 && git commit -q --allow-empty -m "feat: lifecycle" && git checkout -q ${branch} && git merge -q --no-ff feature/pr-7 -m "Merge pull request #7 from example/lifecycle"`);

    // Live-Diagnose folgt dem Merge (Wahrheit bleibt aktuell) …
    const post = buildIndex(created.root);
    expect(post.reconciliation.auditlog.prsUnverified).not.toContain(7);
    expect(post.reconciliation.auditlog.mergeCommitPrs).toContain(7);

    // … und der gespeicherte Index bleibt trotzdem kompatibel (kein Drift).
    const ro = runBuild(created.root);
    expect(ro.status).toBe(0);
    expect(ro.stdout).toContain("drift: none");

    // Der Artefakt trägt die flüchtigen Fakten überhaupt nicht mehr.
    const stored = JSON.parse(readFileSync(join(created.root, "docs/release-management/REPORT_INDEX.json"), "utf8"));
    expect(stored.schemaVersion).toBe(SCHEMA_VERSION);
    expect(stored.reconciliation.auditlog.mergeCommitPrs).toBeUndefined();
    expect(stored.reconciliation.auditlog.prsUnverified).toBeUndefined();
    expect(renderMarkdown(stored)).not.toContain("Auditlog PRs unverified");
  }, 60000);

  it("content regressions stay strictly detected after a merge", () => {
    const { created, git } = gitFixture();
    runBuild(created.root, ["--write"]);
    runBuild(created.root, ["--write"]);
    const branch = git("git rev-parse --abbrev-ref HEAD");
    git(`git checkout -qb feature/pr-7 && git commit -q --allow-empty -m "feat: strict" && git checkout -q ${branch} && git merge -q --no-ff feature/pr-7 -m "Merge pull request #7 from example/strict"`);

    // (a) Report-Inhaltsänderung → Drift.
    appendFileSync(join(created.root, REPORT), "\nNachtrag nach dem Merge.\n");
    const changed = runBuild(created.root);
    expect(changed.status).toBe(1);
    expect(changed.stdout).toContain(`changed report: ${REPORT}`);

    // (b) neuer Report ohne Accounting → harte Regression.
    writeFileSync(join(created.root, "docs/reports/UNACCOUNTED-NEW.md"), "# UNACCOUNTED-NEW\n\nNeu und nicht zugeordnet.\n");
    const added = runBuild(created.root);
    expect(added.status).toBe(1);
    expect(added.stdout).toContain("REGRESSION: new report without explicit accounting: docs/reports/UNACCOUNTED-NEW.md");
  }, 60000);

  it("legacy v2 indexes migrate to v3 by dropping only the volatile fields", () => {
    const { created } = gitFixture();
    runBuild(created.root, ["--write"]);
    runBuild(created.root, ["--write"]);
    const stored = JSON.parse(readFileSync(join(created.root, "docs/release-management/REPORT_INDEX.json"), "utf8"));
    expect(stored.schemaVersion).toBe(SCHEMA_VERSION);

    // V2-Variante mit den flüchtigen Feldern nachbauen (historischer Zustand).
    const v2 = {
      ...stored,
      schemaVersion: 2,
      reconciliation: {
        ...stored.reconciliation,
        auditlog: {
          ...stored.reconciliation.auditlog,
          mergeCommitPrs: [7],
          prsUnverified: [7],
        },
      },
    };
    const parsed = parseIndexJson(JSON.stringify(v2), "v2-fixture");
    expect(parsed.version).toBe(SCHEMA_VERSION);
    expect(parsed.index.schemaVersion).toBe(SCHEMA_VERSION);
    expect(parsed.index.reconciliation.auditlog.mergeCommitPrs).toBeUndefined();
    expect(parsed.index.reconciliation.auditlog.prsUnverified).toBeUndefined();
    // Inhaltsfelder bleiben erhalten.
    expect(parsed.index.reconciliation.auditlog.prs).toEqual(stored.reconciliation.auditlog.prs);
    // Strip ist idempotent.
    expect(JSON.stringify(stripMergeDependent(stripMergeDependent(v2)))).toBe(JSON.stringify(stripMergeDependent(v2)));
  }, 60000);
});
