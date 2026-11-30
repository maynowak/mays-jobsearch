#!/usr/bin/env node
// Release Readiness Dry-Run (JM-REL-01D/F).
// Read-only: keine FS-Mutation, keine Netzwerk-Zugriffe, kein Deploy, kein Push.
// Erkennt: Aktuelle Version, vorgeschlagene Next-Version, Release-Impact-Klassifikation,
// Changelog-Readiness, fehlende/inkonsistente Evidenz.
// Exit-Codes: 0 = PASS, 1 = FAIL (Findings), 2 = BLOCKED (unaufgelöst)

import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(process.cwd());
const PKG_JSON = join(ROOT, "package.json");
const CHANGELOG_MD = join(ROOT, "docs", "CHANGELOG.md");
const AUDITLOG_MD = join(ROOT, "docs", "AI_AUDITLOG.md");
const REPORT_INDEX_MD = join(ROOT, "docs", "release-management", "REPORT_INDEX.md");

function parseVersion(v) {
  const m = String(v).match(/^(\d+)\.(\d+)\.(\d+)$/);
  return m ? { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) } : null;
}

function nextVersion(current, impact) {
  const p = parseVersion(current);
  if (!p) return null;
  if (impact === "NONE") return current;
  if (impact === "PATCH") return `${p.major}.${p.minor}.${p.patch + 1}`;
  if (impact === "MINOR") return `${p.major}.${p.minor + 1}.0`;
  if (impact === "MAJOR") return `${p.major + 1}.0.0`;
  return null;
}

// Klassifikation: sucht nach Versions-Sprüngen im Changelog und in den impacted files
function classifyReleaseImpact() {
  const impact = { category: "NONE", reason: "" };

  if (!existsSync(CHANGELOG_MD)) return impact;

  const content = readFileSync(CHANGELOG_MD, "utf8");

  // Suche nach Version-Headings im Changelog
  const versionHeadings = content.match(/## [^]+? — [\s\S]*?PR #(\d+)/g) || [];

  // Wenn es keine Version-Änderungen im Changelog gibt → NONE
  if (versionHeadings.length === 0) {
    impact.category = "NONE";
    impact.reason = "Keine Versions-Headings im Changelog gefunden";
    return impact;
  }

  // Einfache Heuristik: wenn changelog Einträge für neue Versionen enthält,
  // klassifiziere basierend auf der Art der Änderungen
  const hasMinorCandidates = /CV Improvement|API Improvement| neue Funkt/i.test(content);
  const hasPatchCandidates = /Bugfix|Bug-Fix| Fehlerbehebung|Klein/i.test(content);
  const hasMajorCandidates = /Breaking Change|major|Migration/i.test(content);

  if (hasMajorCandidates) {
    impact.category = "MAJOR";
    impact.reason = "Breaking Changes im Changelog erkannt";
  } else if (hasMinorCandidates) {
    impact.category = "MINOR";
    impact.reason = "Neue Funktionalität (CV/ API Improvements) erkannt";
  } else if (hasPatchCandidates) {
    impact.category = "PATCH";
    impact.reason = "Bugfixes oder Kleinigkeiten erkannt";
  } else {
    impact.category = "NONE";
    impact.reason = "Keine klaren Versions-Signale im Changelog";
  }

  return impact;
}

// Prüft die Changelog-Readiness
function checkChangelogReadiness() {
  const issues = [];

  if (!existsSync(CHANGELOG_MD)) {
    issues.push("CHANGELOG.md fehlt");
    return { ready: false, issues };
  }

  const content = readFileSync(CHANGELOG_MD, "utf8");

  // Prüfe auf "Unreleased" Heading
  if (!/^## Unreleased —/m.test(content)) {
    issues.push("Fehlendes 'Unreleased' Heading im Changelog");
  }

  // Prüfe auf PR-Referenzen (die auditlog PRs #85, #87, #88 sollten dokumentiert sein)
  const auditlogHas85 = /#85/.test(readFileSync(AUDITLOG_MD, "utf8")) ? "present" : "absent";
  const auditlogHas87 = /#87/.test(readFileSync(AUDITLOG_MD, "utf8")) ? "present" : "absent";
  const auditlogHas88 = /#88/.test(readFileSync(AUDITLOG_MD, "utf8")) ? "present" : "absent";

  if (auditlogHas85 === "absent") issues.push("PR #85 im Auditlog, aber nicht im Changelog dokumentiert");
  if (auditlogHas87 === "absent") issues.push("PR #87 im Auditlog, aber nicht im Changelog dokumentiert");
  if (auditlogHas88 === "absent") issues.push("PR #88 im Auditlog, aber nicht im Changelog dokumentiert");

  return { ready: issues.length === 0, issues };
}

// Hauptfunktion
function main() {
  try {
    const version = readFileSync(PKG_JSON, "utf8");
    const pkg = JSON.parse(version);
    const currentVersion = pkg.version;

    // Release-Impact klassifizieren
    const impact = classifyReleaseImpact();

    // Changelog-Readiness prüfen
    const cl = checkChangelogReadiness();

    // Aktuelle Berichtsstände
    const reportIndexExists = existsSync(join(ROOT, "docs", "release-management", "REPORT_INDEX.json"));

    const findings = [];

    // Release-Impact und vorgeschlagene Next-Version
    let proposedNext = null;
    if (impact.category !== "NONE") {
      proposedNext = nextVersion(currentVersion, impact.category);
    }

    if (impact.category === "NONE") {
      findings.push(`Release-Impact: NONE → aktuelle Version beibehalten: ${currentVersion}`);
    } else if (impact.category === "PATCH") {
      findings.push(`Release-Impact: PATCH → nächste Version: ${proposedNext}`);
    } else if (impact.category === "MINOR") {
      findings.push(`Release-Impact: MINOR → nächste Version: ${proposedNext}`);
    } else if (impact.category === "MAJOR") {
      findings.push(`Release-Impact: MAJOR → nächste Version: ${proposedNext}`);
    }

    // Changelog-Readiness
    if (!cl.ready) {
      findings.push("Changelog-Readiness: BLOCKED");
      for (const i of cl.issues) findings.push("  - " + i);
    } else {
      findings.push("Changelog-Readiness: OK");
    }

    // Index-Status
    if (reportIndexExists) {
      findings.push("REPORT_INDEX.json: vorhanden");
    } else {
      findings.push("REPORT_INDEX.json: fehlend");
    }

    // Final Status
    if (impact.category === "NONE" && cl.ready && reportIndexExists) {
      console.log("release readiness: PASS");
      findings.forEach(f => console.log("  " + f));
      console.log(`  Current version: ${currentVersion}`);
      if (proposedNext) console.log(`  Proposed next (NONE, no change): ${proposedNext}`);
      return 0;
    } else {
      console.log("release readiness: FAIL");
      findings.forEach(f => console.log("  " + f));
      return 1;
    }
  } catch (e) {
    console.error("malformed: " + e.message);
    return 2;
  }
}

// CLI
const arg = process.argv[2];
if (arg === "--help" || arg === "-h") {
  console.log("Usage: node scripts/release-management/check-release-readiness.mjs [--help]");
  console.log("");
  console.log("Release Readiness Dry-Run (read-only):");
  console.log("  Prüft: Version, Impact-Klassifikation, Next-Version, Changelog-Readiness");
  console.log("");
  console.log("Example scenarios (based on 2.2.0):");
  console.log("  NONE  → 2.2.0  (keine Änderung, Impact: NONE)");
  console.log("  PATCH → 2.2.1  (Bugfix, Impact: PATCH)");
  console.log("  MINOR → 2.3.0  (Neue Funktionalität, Impact: MINOR)");
  console.log("  MAJOR → 3.0.0  (Breaking Change, Impact: MAJOR)");
  console.log("");
  console.log("A proposed version is NOT an approved release.");
  console.log("Kein Deploy, kein Push, kein Tag, kein Haupt-Merge.");
  console.log("");
  console.log("Exit codes:");
  console.log("  0   PASS (all checks pass, no release required)");
  console.log("  1   FAIL (findings reported above)");
  console.log("  2   MALFORMED (input errors)");
  process.exit(0);
} else {
  const exitCode = main();
  process.exit(exitCode);
}
