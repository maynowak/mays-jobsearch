#!/usr/bin/env node
/**
 * Generate docs/AI_AUDITINDEX.md from docs/AI_AUDITLOG.md.
 *
 *   node scripts/audit-index.mjs                 # write the index
 *   node scripts/audit-index.mjs --check         # verify only, exit 1 on NEW findings
 *   node scripts/audit-index.mjs --stdout        # print instead of writing
 *   node scripts/audit-index.mjs --update-baseline
 *
 * The index is a derivation, never a second truth: it is rebuilt from the log on every
 * run. A report counts as referenced when its file name appears anywhere in the entry,
 * in whatever form it was written: full path, bare name in backticks, or a relative
 * markdown link. Known backlog is frozen in docs/audit-baseline.json so that only new
 * findings fail the check.
 */

import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const argv = process.argv.slice(2);
const CHECK = argv.includes("--check");
const STDOUT = argv.includes("--stdout");
const UPDATE_BASELINE = argv.includes("--update-baseline");

const ROOT = process.cwd();
const LOG = join(ROOT, "docs", "AI_AUDITLOG.md");
const INDEX = join(ROOT, "docs", "AI_AUDITINDEX.md");
const REPORTS = join(ROOT, "docs", "reports");
const BASELINE = join(ROOT, "docs", "audit-baseline.json");

if (!existsSync(LOG)) {
  console.error("missing docs/AI_AUDITLOG.md");
  process.exit(2);
}

const entryRe = /^(\d{4}-\d{2}-\d{2}) · (.+)$/;
const statusRe = /^[-*]\s*Status:\s*(.+)$/m;
const typeRe = /^[-*]\s*Typ:\s*(.+)$/m;
const nameRe = /[A-Za-z0-9][A-Za-z0-9 ._-]*\.(?:md|json)/g;

const reports = existsSync(REPORTS)
  ? readdirSync(REPORTS).filter((f) => f.endsWith(".md") || f.endsWith(".json")).sort()
  : [];
const reportSet = new Set(reports);

const lines = readFileSync(LOG, "utf8").split("\n");
const entries = [];

for (let i = 0; i < lines.length; i += 1) {
  const m = entryRe.exec(lines[i]);
  if (!m) continue;
  let end = i + 1;
  while (end < lines.length && !entryRe.test(lines[end])) end += 1;
  const block = lines.slice(i, end).join("\n");
  const title = m[2].trim();

  // referenced reports: any known file name appearing in the block, any quoting style
  const refs = [];
  for (const candidate of new Set(block.match(nameRe) ?? [])) {
    const name = candidate.split("/").pop();
    if (reportSet.has(name) && !refs.includes(name)) refs.push(name);
  }
  // A reference written as a docs/reports path to a file that does not exist is a dead
  // link, not a silent no-op. Bare names cannot be validated: they may be prose.
  const dead = [];
  // only an explicit log line is a reference; prose may mention a path that intentionally
  // lives on another branch
  for (const line of block.split("\n").filter((l) => l.startsWith("- Log:"))) {
    // a line may name more than one report; split it so every path is checked on its own
    for (const part of line.split(/\s+und\s+|,\s+|;\s+/)) {
      for (const path of part.match(/docs\/reports\/[A-Za-z0-9._/ -]+\.(?:md|json)/g) ?? []) {
        const name = path.trim().split("/").pop();
        if (!reportSet.has(name)) dead.push(name);
      }
    }
  }

  entries.push({
    date: m[1],
    title,
    start: i,
    end,
    taskId: title.split(/\s+—\s+|\s+-\s+/)[0].trim(),
    declared: /^\s*-\s*Log:\s*NOT_LINKED/im.test(block),
    justified: /^\s*-\s*Not-Linked-Reason:\s*\S/im.test(block),
    dead,
    status: (statusRe.exec(block)?.[1] ?? "").trim() || "NOT_STATED",
    type: (typeRe.exec(block)?.[1] ?? "").trim() || "NOT_STATED",
    refs,
  });
}

const problems = [];
const keys = [];
const linked = new Map(); // report name -> [entry]

for (const entry of entries) {
  if (entry.declared && !entry.justified) {
    problems.push(`NOT_LINKED without a reason: ${entry.date} · ${entry.title}`);
    keys.push(`notlinked-unjustified:${entry.date}|${entry.title}`);
  }
  for (const name of entry.dead) {
    problems.push(`dead report reference: docs/reports/${name}`);
    keys.push(`dead-ref:docs/reports/${name}`);
  }
  if (entry.refs.length === 0 && !entry.declared) {
    problems.push(`entry without report reference: ${entry.date} · ${entry.title}`);
    keys.push(`entry-no-ref:${entry.date}|${entry.title}`);
  }
  for (const name of entry.refs) {
    if (!linked.has(name)) linked.set(name, []);
    linked.get(name).push(entry);
  }
}

const orphans = reports.filter((f) => !linked.has(f));
for (const name of orphans) keys.push(`orphan:docs/reports/${name}`);

const missingStatus = entries.filter((e) => e.status === "NOT_STATED").length;
// Read without a separate existence check: a check-then-use on a path that is
// written later is a TOCTOU race (CodeQL js/file-system-race).
let known = new Set();
try {
  known = new Set(JSON.parse(readFileSync(BASELINE, "utf8")).known ?? []);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const newKeys = keys.filter((k) => !known.has(k));

if (UPDATE_BASELINE) {
  writeFileSync(
    BASELINE,
    `${JSON.stringify({ generatedAt: new Date().toISOString(), count: keys.length, known: keys }, null, 2)}\n`,
  );
  console.log(`baseline written: docs/audit-baseline.json (${keys.length} known findings)`);
  process.exit(0);
}

if (CHECK) {
  console.log(`entries            : ${entries.length}`);
  console.log(`entries with report: ${entries.length - entries.filter((e) => e.refs.length === 0).length}`);
  console.log(`linked reports     : ${linked.size}`);
  console.log(`orphan reports     : ${orphans.length}`);
  console.log(`entries w/o status : ${missingStatus}`);
  console.log(`known findings     : ${keys.length - newKeys.length}`);
  console.log(`new findings       : ${newKeys.length}`);
  if (newKeys.length > 0) {
    console.log(`\naudit-index: FAIL — ${newKeys.length} new finding(s)`);
    for (const k of newKeys.slice(0, 20)) console.log(`  ${k}`);
    console.log("\nfix them, or record them deliberately with --update-baseline");
    process.exitCode = 1;
  } else {
    console.log("\naudit-index: PASS (no new findings)");
  }
} else {
  const out = [];
  out.push("# mays-jobsearch — AI Audit Index", "");
  out.push("Diese Datei wird **erzeugt** aus `docs/AI_AUDITLOG.md`:", "");
  out.push("```");
  out.push("npm run audit:index      # neu erzeugen");
  out.push("npm run audit:check      # nur prüfen");
  out.push("```", "");
  out.push("Der Index ist eine Ableitung, keine zweite Wahrheit. Ein Report gilt als");
  out.push("referenziert, wenn sein Dateiname im Eintrag vorkommt — als Pfad, als nackter");
  out.push("Name oder als relativer Link. Die Vorlage steht unter `docs/templates/`.", "");
  out.push("## Übersicht", "");
  out.push("| Kennzahl | Wert |");
  out.push("| --- | --- |");
  out.push(`| Log-Einträge | ${entries.length} |`);
  out.push(`| Einträge mit Report-Verweis | ${entries.length - entries.filter((e) => e.refs.length === 0).length} |`);
  out.push(`| Verknüpfte Reports | ${linked.size} |`);
  out.push(`| Reports ohne Log-Eintrag | ${orphans.length} |`);
  out.push(`| Einträge ohne Statusangabe | ${missingStatus} |`);
  out.push("");

  out.push("## Verknüpfte Reports", "");
  out.push("| Datum | Task ID | Status | Report |");
  out.push("| --- | --- | --- | --- |");
  for (const entry of entries) {
    for (const name of entry.refs) {
      out.push(`| ${entry.date} | ${entry.taskId} | ${entry.status} | docs/reports/${name} |`);
    }
  }
  out.push("");

  if (orphans.length > 0) {
    out.push("## Reports ohne Log-Eintrag", "");
    out.push(`Diese ${orphans.length} Dateien existieren, werden aber von keinem Eintrag genannt.`);
    out.push("Sie sind Altbestand, solange kein Eintrag sie erwähnt — nicht gelöscht, nur benannt.", "");
    out.push("| Report |");
    out.push("| --- |");
    for (const name of orphans) out.push(`| docs/reports/${name} |`);
    out.push("");
  }

  const text = `${out.join("\n")}\n`;
  if (STDOUT) process.stdout.write(text);
  else writeFileSync(INDEX, text);

  console.log(`entries ${entries.length} · linked ${linked.size} · orphans ${orphans.length}`);
  if (!STDOUT) console.log(`written ${INDEX.replace(`${ROOT}/`, "")}`);
  if (newKeys.length > 0) {
    console.log(`${newKeys.length} new finding(s) against the baseline`);
    process.exitCode = 1;
  }
}
