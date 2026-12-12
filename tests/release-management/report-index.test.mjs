// JM-REL-01B Phase D — focused tests for scripts/release-management/.
// Covers: determinism, idempotency, new/missing/duplicate/unclassified report
// detection, invalid classification, historical exceptions, preservation of
// verified metadata, drift, read-only safety, explicit write mode and
// fail-closed behavior on malformed input.
import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, appendFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  buildIndex, stableStringify, validateIndexObject, parseAuditlog,
  classifyByRules, classifyShaTokens, parseCatFileBatch, shaEvidenceHash,
  SHA_EVIDENCE_FILE, INDEX_JSON, INDEX_MD,
} from "../../scripts/release-management/lib/index-core.mjs";

const BUILD_CLI = join(process.cwd(), "scripts/release-management/build-report-index.mjs");
const VALIDATE_CLI = join(process.cwd(), "scripts/release-management/validate-report-index.mjs");

const BASELINE = {
  source: "fixture", date: "2026-01-01", classifiedReports: 1, duplicates: 0,
  missingReports: [], unresolvedShaTokens: [], unreferencedReports: 0,
  orphanAssets: 0, brokenLinks: {}, prsVerified: 0, shaTokenClasses: {},
};
const ACCOUNTED = {};

const ALPHA = "# Feature Alpha Execution\n\n- Status: COMPLETE\n\nFixture body for hashing and classification.\n";
const DEFAULT_AUDIT = "2026-01-01 · FIXTURE-01 — FIXTURE ENTRY\n- Bericht: `docs/reports/FEATURE_ALPHA_EXECUTION_LOG.md`.\n";

const roots = [];
afterEach(() => {
  while (roots.length) rmSync(roots.pop(), { recursive: true, force: true });
});

function makeFixture({ reports = { "FEATURE_ALPHA_EXECUTION_LOG.md": ALPHA }, audit = DEFAULT_AUDIT, baseline = BASELINE, accounted = ACCOUNTED } = {}) {
  const root = mkdtempSync(join(tmpdir(), "relmgmt-"));
  roots.push(root);
  mkdirSync(join(root, "docs", "reports"), { recursive: true });
  mkdirSync(join(root, "docs", "release-management"), { recursive: true });
  for (const [name, content] of Object.entries(reports)) writeFileSync(join(root, "docs", "reports", name), content);
  writeFileSync(join(root, "docs", "AI_AUDITLOG.md"), audit);
  writeFileSync(join(root, "_baseline.json"), JSON.stringify({ baseline, accounted }));
  writeFileSync(
    join(root, ...SHA_EVIDENCE_FILE.split("/")),
    `${JSON.stringify({ version: 1, shaTokenEvidenceSha256: shaEvidenceHash({}), reviewReason: "fixture" }, null, 2)}\n`
  );
  return root;
}

function runCli(script, root, args = []) {
  return spawnSync(process.execPath, [script, "--root", root, "--baseline", join(root, "_baseline.json"), ...args], { encoding: "utf8" });
}

function snapshot(root, { mtime = true } = {}) {
  const out = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else {
        const hash = createHash("sha256").update(readFileSync(p)).digest("hex");
        out.push(`${p}|${hash}${mtime ? `|${statSync(p).mtimeMs}` : ""}`);
      }
    }
  };
  walk(root);
  return out.sort();
}

function entryOf(root, suffix) {
  const idx = JSON.parse(readFileSync(join(root, INDEX_JSON), "utf8"));
  return idx.reports.find((r) => r.path.endsWith(suffix));
}

describe("deterministic output", () => {
  it("two builds of the same tree are byte-identical", () => {
    const root = makeFixture();
    const a = stableStringify(buildIndex(root, { baseline: BASELINE, accounted: ACCOUNTED }));
    const b = stableStringify(buildIndex(root, { baseline: BASELINE, accounted: ACCOUNTED }));
    expect(a).toBe(b);
  });

  it("classification rules: reliable names classify, neutral names stay unclassified", () => {
    expect(classifyByRules("JM-REL-01B-EXECUTION_LOG")).toBe("execution");
    expect(classifyByRules("FEATURE_ALPHA_EXECUTION_LOG")).toBe("execution");
    expect(classifyByRules("RANDOM_NOTES")).toBe("unclassified");
  });

  it("schema validation rejects invalid classification enums", () => {
    const root = makeFixture({
      reports: {
        "FEATURE_ALPHA_EXECUTION_LOG.md": ALPHA,
        "BETA_FEATURE_NOTES.md": "# Beta\n\n- Status: WIP\n",
      },
      audit: DEFAULT_AUDIT + "- Bericht: `docs/reports/BETA_FEATURE_NOTES.md`.\n",
    });
    const idx = JSON.parse(stableStringify(buildIndex(root, { baseline: BASELINE, accounted: ACCOUNTED })));
    expect(validateIndexObject(idx)).toEqual([]);
    idx.reports[0].category = "bogus";
    expect(validateIndexObject(idx).join(" | ")).toContain('category "bogus" not in schema enum');
    idx.reports[0].category = "execution";
    idx.reports[0].classification = "whatever";
    expect(validateIndexObject(idx).join(" | ")).toContain('classification "whatever" not in schema enum');
    idx.reports[0].classification = "auto";
    const unsorted = { ...idx, reports: [...idx.reports].reverse() };
    expect(validateIndexObject(unsorted).join(" | ")).toContain("reports must be sorted by path");
  });
});

describe("read-only mode and explicit write mode", () => {
  it("default mode never mutates the filesystem", () => {
    const root = makeFixture();
    const before = snapshot(root);
    const r = runCli(BUILD_CLI, root);
    expect(r.status).toBe(1); // index missing => drift
    expect(r.stdout).toContain("missing");
    expect(snapshot(root)).toEqual(before);
    expect(existsSync(join(root, INDEX_JSON))).toBe(false);
    expect(existsSync(join(root, INDEX_MD))).toBe(false);
  });

  it("--write creates the index artifacts and leaves no drift", () => {
    const root = makeFixture();
    const w = runCli(BUILD_CLI, root, ["--write"]);
    expect(w.status).toBe(0);
    expect(existsSync(join(root, INDEX_JSON))).toBe(true);
    expect(existsSync(join(root, INDEX_MD))).toBe(true);
    const before = snapshot(root);
    const ro = runCli(BUILD_CLI, root);
    expect(ro.status).toBe(0);
    expect(ro.stdout).toContain("drift: none");
    expect(snapshot(root)).toEqual(before);
  });

  it("second generation produces no diff (idempotency)", () => {
    const root = makeFixture();
    expect(runCli(BUILD_CLI, root, ["--write"]).status).toBe(0);
    const before = snapshot(root, { mtime: false });
    const second = runCli(BUILD_CLI, root, ["--write"]);
    expect(second.status).toBe(0);
    expect(snapshot(root, { mtime: false })).toEqual(before);
  });
});

describe("detection", () => {
  it("detects new reports as drift and as unaccounted regression", () => {
    const root = makeFixture();
    expect(runCli(BUILD_CLI, root, ["--write"]).status).toBe(0);
    writeFileSync(join(root, "docs/reports/NEW_TASK_EXECUTION_LOG.md"), "# New Task\n\n- Status: WIP\n");
    const ro = runCli(BUILD_CLI, root);
    expect(ro.status).toBe(1);
    expect(ro.stdout).toContain("new report not in index: docs/reports/NEW_TASK_EXECUTION_LOG.md");
    const v = runCli(VALIDATE_CLI, root);
    expect(v.status).toBe(1);
    expect(v.stdout).toContain("new report without explicit accounting: docs/reports/NEW_TASK_EXECUTION_LOG.md");
  });

  it("accepts an auditlog entry as the single manual report registration", () => {
    const root = makeFixture();
    expect(runCli(BUILD_CLI, root, ["--write"]).status).toBe(0);
    writeFileSync(join(root, "docs/reports/NEW_AUDITED_REPORT.md"), "# Audited\n\n- Status: WIP\n");
    appendFileSync(join(root, "docs/AI_AUDITLOG.md"), "- Bericht: `docs/reports/NEW_AUDITED_REPORT.md`.\n");
    const ro = runCli(BUILD_CLI, root);
    expect(ro.status).toBe(1); // drift until the index is regenerated
    expect(ro.stdout).not.toContain("new report without explicit accounting");
    expect(runCli(BUILD_CLI, root, ["--write"]).status).toBe(0);
    const v = runCli(VALIDATE_CLI, root);
    expect(v.status).toBe(0);
  });

  it("detects missing report references outside the historical baseline", () => {
    const root = makeFixture();
    expect(runCli(BUILD_CLI, root, ["--write"]).status).toBe(0);
    appendFileSync(join(root, "docs/AI_AUDITLOG.md"), "- Bericht: `docs/reports/GHOST_REPORT.md`.\n");
    const ro = runCli(BUILD_CLI, root);
    expect(ro.status).toBe(1);
    expect(ro.stdout).toContain("missing report reference not in 01A baseline: docs/reports/GHOST_REPORT.md");
  });

  it("detects duplicate report content", () => {
    const audit = DEFAULT_AUDIT + "- Bericht: `docs/reports/AAA_COPY_EXECUTION_LOG.md`.\n";
    const root = makeFixture({
      reports: {
        "FEATURE_ALPHA_EXECUTION_LOG.md": ALPHA,
        "AAA_COPY_EXECUTION_LOG.md": ALPHA,
      },
      audit,
    });
    const w = runCli(BUILD_CLI, root, ["--write"]);
    expect(w.status).toBe(1); // duplicates are a regression even on first write
    expect(w.stdout).toContain("duplicate report content");
    expect(w.stdout).toContain("docs/reports/AAA_COPY_EXECUTION_LOG.md");
    expect(runCli(VALIDATE_CLI, root).status).toBe(1);
  });

  it("marks newly discovered reports without reliable classification as unclassified", () => {
    const audit = DEFAULT_AUDIT + "- Bericht: `docs/reports/RANDOM_NOTES.md`.\n";
    const root = makeFixture({
      reports: {
        "FEATURE_ALPHA_EXECUTION_LOG.md": ALPHA,
        "RANDOM_NOTES.md": "# Notes\n\nSome neutral content.\n",
      },
      audit,
    });
    const w = runCli(BUILD_CLI, root, ["--write"]);
    expect(w.status).toBe(0); // unclassified is reported, not a regression
    expect(w.stdout).toContain("unclassified=1");
    const entry = entryOf(root, "RANDOM_NOTES.md");
    expect(entry.category).toBe("unclassified");
    expect(entry.classification).toBe("unclassified");
    const idx = JSON.parse(readFileSync(join(root, INDEX_JSON), "utf8"));
    expect(idx.validation.unclassified).toContain("docs/reports/RANDOM_NOTES.md");
  });

  it("detects report index drift after content change", () => {
    const root = makeFixture();
    expect(runCli(BUILD_CLI, root, ["--write"]).status).toBe(0);
    appendFileSync(join(root, "docs/reports/FEATURE_ALPHA_EXECUTION_LOG.md"), "\nMore content.\n");
    const ro = runCli(BUILD_CLI, root);
    expect(ro.status).toBe(1);
    expect(ro.stdout).toContain("changed report: docs/reports/FEATURE_ALPHA_EXECUTION_LOG.md");
    expect(runCli(VALIDATE_CLI, root).status).toBe(1);
  });
});

describe("historical exceptions and verified metadata", () => {
  it("acknowledges baseline exceptions without flagging regressions", () => {
    const baseline = {
      ...BASELINE,
      missingReports: [{ path: "docs/reports/GHOST_REPORT.md", evidence: "01A test evidence" }],
    };
    const root = makeFixture({
      audit: DEFAULT_AUDIT + "- Bericht: `docs/reports/GHOST_REPORT.md`.\n",
      baseline,
    });
    const w = runCli(BUILD_CLI, root, ["--write"]);
    expect(w.status).toBe(0); // historical missing report is not a regression
    expect(w.stdout).toContain("historical exceptions=");
    const v = runCli(VALIDATE_CLI, root);
    expect(v.status).toBe(0);
    expect(v.stdout).toContain("missing report (01A): docs/reports/GHOST_REPORT.md");
    expect(v.stdout).toContain("PASS");
  });

  it("preserves manually verified classification metadata", () => {
    const root = makeFixture();
    expect(runCli(BUILD_CLI, root, ["--write"]).status).toBe(0);
    const indexPath = join(root, INDEX_JSON);
    const idx = JSON.parse(readFileSync(indexPath, "utf8"));
    const e = idx.reports.find((r) => r.path.endsWith("FEATURE_ALPHA_EXECUTION_LOG.md"));
    e.classification = "verified";
    e.category = "docs";
    e.status = "KEEP-ME";
    e.note = "manual verification note";
    writeFileSync(indexPath, stableStringify(idx));

    // Rules would classify this file as "execution" — verified metadata must win.
    const ro = runCli(BUILD_CLI, root);
    expect(ro.status).toBe(0);
    expect(ro.stdout).toContain("drift: none");

    expect(runCli(BUILD_CLI, root, ["--write"]).status).toBe(0);
    const kept = entryOf(root, "FEATURE_ALPHA_EXECUTION_LOG.md");
    expect(kept.classification).toBe("verified");
    expect(kept.category).toBe("docs");
    expect(kept.status).toBe("KEEP-ME");
    expect(kept.note).toBe("manual verification note");
  });
});

describe("fail-closed behavior", () => {
  it("malformed index JSON exits 2 and is never overwritten", () => {
    const root = makeFixture();
    expect(runCli(BUILD_CLI, root, ["--write"]).status).toBe(0);
    writeFileSync(join(root, INDEX_JSON), "{not valid json");
    const ro = runCli(BUILD_CLI, root);
    expect(ro.status).toBe(2);
    expect(ro.stderr).toContain("malformed");
    expect(readFileSync(join(root, INDEX_JSON), "utf8")).toBe("{not valid json");
    expect(runCli(VALIDATE_CLI, root).status).toBe(2);
  });

  it("schema-invalid index exits 2 (invalid classification)", () => {
    const root = makeFixture();
    expect(runCli(BUILD_CLI, root, ["--write"]).status).toBe(0);
    const idx = JSON.parse(readFileSync(join(root, INDEX_JSON), "utf8"));
    idx.reports[0].category = "bogus";
    writeFileSync(join(root, INDEX_JSON), JSON.stringify(idx));
    expect(runCli(BUILD_CLI, root).status).toBe(2);
    expect(runCli(VALIDATE_CLI, root).stderr).toContain("malformed");
    expect(runCli(VALIDATE_CLI, root).status).toBe(2);
  });

  it("unknown arguments exit 2", () => {
    const r = spawnSync(process.execPath, [BUILD_CLI, "--nope"], { encoding: "utf8" });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("unknown argument");
  });

  it("validate without an index exits 2 (fail-closed)", () => {
    const root = makeFixture();
    const v = runCli(VALIDATE_CLI, root);
    expect(v.status).toBe(2);
    expect(v.stderr).toContain("not found");
  });

  it("malformed baseline override exits 2", () => {
    const root = makeFixture();
    const r = spawnSync(process.execPath, [BUILD_CLI, "--root", root, "--baseline", join(root, "_missing.json")], { encoding: "utf8" });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("malformed");
  });
});

describe("SHA token determinism (JM-REL-REPORT-INDEX-DETERMINISM-01)", () => {
  const RIS_CONTEXT = [
    "2026-11-08 · JM-RIS-FIXTURE-01 — FIXTURE",
    "- branch `feature/jm-ris-vercel-test-env-05-integration @ e5716f1`; public evidence.",
  ].join("\n");

  function makeGitFixture() {
    const root = makeFixture({ audit: RIS_CONTEXT });
    spawnSync("git", ["init", "-q"], { cwd: root });
    spawnSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "--allow-empty", "-q", "-m", "fixture"], { cwd: root });
    return root;
  }

  it("treats missing and ambiguous cat-file lines as unresolved evidence", () => {
    const commitLine = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa commit";
    expect(parseCatFileBatch(["aaaaaaaa"], commitLine).get("aaaaaaaa")).toBe("commit");
    expect(parseCatFileBatch(["1111111"], "1111111 missing").get("1111111")).toBeNull();
    expect(parseCatFileBatch(["2222222"], "2222222 ambiguous").get("2222222")).toBeNull();
  });

  it("keeps the historical cross-repo class independent of ref/object reachability", () => {
    const reachable = classifyShaTokens(RIS_CONTEXT, process.cwd());
    const isolated = classifyShaTokens(RIS_CONTEXT, makeGitFixture());
    expect(reachable.crossRepoRis.map((x) => x.token)).toContain("e5716f1");
    expect(isolated.crossRepoRis.map((x) => x.token)).toContain("e5716f1");
    expect(stableStringify(reachable.crossRepoRis)).toBe(stableStringify(isolated.crossRepoRis));
    expect(reachable.unresolved).toEqual([]);
    expect(isolated.unresolved).toEqual([]);
  });

  it("still reports a new unknown SHA token as unresolved", () => {
    const unknown = "1234567890abcdef1234567890abcdef12345678";
    const text = `2026-12-01 · FIXTURE-01 — UNKNOWN\n- Commit \`${unknown}\` is not in any context class.`;
    const result = classifyShaTokens(text, makeGitFixture());
    expect(result.unresolved.map((x) => x.token)).toContain(unknown);
    expect(result.crossRepoRis.map((x) => x.token)).not.toContain(unknown);
  });

  it("still classifies a new cross-repository SHA as crossRepoRis", () => {
    const ris = "abcdef1234567890abcdef1234567890abcdef12";
    const text = `2026-12-01 · FIXTURE-02 — CROSS REPO\n- RIS commit \`${ris}\` reviewed read-only.`;
    const result = classifyShaTokens(text, makeGitFixture());
    expect(result.crossRepoRis.map((x) => x.token)).toContain(ris);
  });
});

describe("SHA evidence trust anchor", () => {
  const token = "deadbeefdeadbeefdeadbeefdeadbeefdeadbeef";

  function tamperedFixture() {
    const root = makeFixture();
    expect(runCli(BUILD_CLI, root, ["--write"]).status).toBe(0);
    appendFileSync(join(root, "docs/AI_AUDITLOG.md"), `- Commit \`${token}\`.\n`);
    const idx = JSON.parse(readFileSync(join(root, INDEX_JSON), "utf8"));
    idx.reconciliation.shaTokenEvidence[token] = "verified";
    writeFileSync(join(root, INDEX_JSON), JSON.stringify(idx));
    return root;
  }

  it("fails closed when a snapshot entry is manually marked verified", () => {
    const root = tamperedFixture();
    const ro = runCli(BUILD_CLI, root);
    expect(ro.status).toBe(1);
    expect(ro.stdout).toContain("SHA EVIDENCE: FAIL — evidence hash mismatch");
  });

  it("refuses --accept-evidence without --write and leaves the anchor unchanged", () => {
    const root = tamperedFixture();
    const anchorPath = join(root, ...SHA_EVIDENCE_FILE.split("/"));
    const before = readFileSync(anchorPath, "utf8");
    const r = runCli(BUILD_CLI, root, ["--accept-evidence", "dry-run probe"]);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("requires --write");
    expect(readFileSync(anchorPath, "utf8")).toBe(before);
  });

  it("accepts a reviewed evidence change only with an explicit reason", () => {
    const root = tamperedFixture();
    const accepted = runCli(BUILD_CLI, root, ["--write", "--accept-evidence", "fixture review"]);
    expect(accepted.status).toBe(0);
    expect(accepted.stdout).toContain("SHA evidence: accepted");
    const ro = runCli(BUILD_CLI, root);
    expect(ro.status).toBe(0);
    expect(ro.stdout).not.toContain("SHA EVIDENCE: FAIL");
  });
});

describe("real repository integration", () => {
  it("committed index is in sync with the repository and validates PASS", () => {
    const ro = spawnSync(process.execPath, [BUILD_CLI], { encoding: "utf8" });
    expect(ro.stdout).toContain("drift: none");
    expect(ro.status).toBe(0);
    const v = spawnSync(process.execPath, [VALIDATE_CLI], { encoding: "utf8" });
    expect(v.stdout).toContain("PASS");
    expect(v.status).toBe(0);
  }, 30000);
});

describe("auditlog entry parsing (security regression: ENTRY_RE character class)", () => {
  it("parses task ids with hyphen, underscore, en dash and em dash", () => {
    const text = [
      "2026-12-01 · JM-REL-03D-SEC — hyphen",
      "2026-12-01 · JM_REL_03D — underscore",
      "2026-12-01 · JM–REL—03D — dashes",
    ].join("\n");
    const parsed = parseAuditlog(text);
    expect(parsed.entryCount).toBe(3);
    expect(parsed.firstDate).toBe("2026-12-01");
  });

  it("does not parse a task id containing a space", () => {
    const parsed = parseAuditlog("2026-12-01 · JM REL 03D — invalid");
    expect(parsed.entryCount).toBe(0);
  });

  // JM-47: date-prefixed legacy/freiform headers must keep their references
  // (auditlog corpus: `TASK/GROUP`, `TASK (G03)`, free-text titles) without
  // entering entryCount — ENTRY_RE stays the format gate.
  it("counts refs and PRs from loose date headers but not as entries", () => {
    const text = [
      "2026-12-01 · JM-RELEASE-CONSOLIDATION-01/G05-A — CHECKPOINT C1 (PR #89 integriert)",
      "- Integrierter Stand via PR #89.",
      "- Bericht: `docs/reports/LEGACY-LOOSE-EXAMPLE.md`",
      "2026-11-30 · JM-ACCOUNT-MANAGEMENT-01 (G03) — BEREICH",
      "- Bericht: `docs/reports/LEGACY-LOOSE-EXAMPLE-2.md`",
      "2026-12-01 · JM-REL-03D-SEC — valid",
      "- Bericht: `docs/reports/WELLFORMED-EXAMPLE.md`",
    ].join("\n");
    const parsed = parseAuditlog(text);
    expect(parsed.entryCount).toBe(1);
    expect(parsed.refs.has("docs/reports/LEGACY-LOOSE-EXAMPLE.md")).toBe(true);
    expect(parsed.refs.has("docs/reports/LEGACY-LOOSE-EXAMPLE-2.md")).toBe(true);
    expect(parsed.refs.has("docs/reports/WELLFORMED-EXAMPLE.md")).toBe(true);
    expect(parsed.prs).toContain(89);
  });
});
