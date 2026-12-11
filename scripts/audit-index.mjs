#!/usr/bin/env node
/**
 * Generate docs/AI_AUDITINDEX.md from docs/AI_AUDITLOG.md.
 *
 *   node scripts/audit-index.mjs            # write the index
 *   node scripts/audit-index.mjs --check    # verify only, exit 1 on problems
 *   node scripts/audit-index.mjs --stdout   # print instead of writing
 *
 * The index is a derivation, never a second truth: it is rebuilt from the log on every
 * run, so it cannot drift. Reports that no log entry references are listed separately
 * instead of being silently dropped.
 */

import { existsSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const argv = process.argv.slice(2);
const CHECK = argv.includes("--check");
const STDOUT = argv.includes("--stdout");
const UPDATE_BASELINE = argv.includes("--update-baseline");

const ROOT = process.cwd();
const LOG = join(ROOT, "docs", "AI_AUDITLOG.md");
const INDEX = join(ROOT, "docs", "AI_AUDITINDEX.md");
const REPORTS = join(ROOT, "docs", "reports");

if (!existsSync(LOG)) {
  console.error("missing docs/AI_AUDITLOG.md");
  process.exit(2);
}

const entryRe = /^(\d{4}-\d{2}-\d{2}) · (.+)$/;
const pathRe = /(docs\/reports\/[A-Za-z0-9._/-]+\.(?:md|json))/g;
const statusRe = /^-\s*Status:\s*(.+)$/m;
const typeRe = /^-\s*Typ:\s*(.+)$/m;

const lines = readFileSync(LOG, "utf8").split("\n");
const entries = [];

for (let i = 0; i < lines.length; i += 1) {
  const m = entryRe.exec(lines[i]);
  if (!m) continue;
  let end = i + 1;
  while (end < lines.length && !entryRe.test(lines[end])) end += 1;
  const block = lines.slice(i, end).join("\n");
  const title = m[2].trim();
  const taskId = title.split(/\s+—\s+|\s+-\s+/)[0].trim();
  entries.push({
    date: m[1],
    title,
    taskId,
    status: (statusRe.exec(block)?.[1] ?? "").trim() || "NOT_STATED",
    type: (typeRe.exec(block)?.[1] ?? "").trim() || "NOT_STATED",
    refs: [...new Set(block.match(pathRe) ?? [])],
  });
}

const allReports = existsSync(REPORTS)
  ? readdirSync(REPORTS).filter((f) => f.endsWith(".md") || f.endsWith(".json")).sort()
  : [];

const problems = [];
const keys = []; // stable identifiers for the baseline
const linked = new Map(); // report -> [entry]
const deadLinks = new Map(); // report -> [entry]

for (const entry of entries) {
  if (entry.refs.length === 0) {
    problems.push(`entry without report reference: ${entry.date} · ${entry.title}`);
    keys.push(`entry-no-ref:${entry.date}|${entry.title}`);
  }
  for (const ref of entry.refs) {
    const name = ref.split("/").pop();
    if (existsSync(join(ROOT, ref))) {
      if (!linked.has(name)) linked.set(name, []);
      linked.get(name).push(entry);
    } else {
      if (!deadLinks.has(name)) deadLinks.set(name, []);
      deadLinks.get(name).push(entry);
    }
  }
}
for (const name of deadLinks.keys()) {
  problems.push(`dead report reference: docs/reports/${name}`);
  keys.push(`dead-ref:docs/reports/${name}`);
}

const orphans = allReports.filter((f) => !linked.has(f) && !deadLinks.has(f));
for (const name of orphans) keys.push(`orphan:docs/reports/${name}`);
const missingStatus = entries.filter((e) => e.status === "NOT_STATED").length;

const BASELINE = join(ROOT, "docs", "audit-baseline.json");
const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")).known ?? [] : [];
const known = new Set(baseline);
const newKeys = keys.filter((k) => !known.has(k));

if (UPDATE_BASELINE) {
  writeFileSync(BASELINE, `${JSON.stringify({ generatedAt: new Date().toISOString(), count: keys.length, known: keys }, null, 2)}\n`);
  console.log(`baseline written: docs/audit-baseline.json (${keys.length} known findings)`);
  process.exit(0);
}

if (CHECK) {
  console.log(`entries            : ${entries.length}`);
  console.log(`entries with report: ${entries.length - entries.filter((e) => e.refs.length === 0).length}`);
  console.log(`linked reports     : ${linked.size}`);
  console.log(`dead references    : ${deadLinks.size}`);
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
  out.push("Der Index ist eine Ableitung, keine zweite Wahrheit. Einträge führen das Log;");
  out.push("die Vorlage für den zugehörigen Report steht unter `docs/templates/`.", "");
  out.push("## Übersicht", "");
  out.push("| Kennzahl | Wert |");
  out.push("| --- | --- |");
  out.push(`| Log-Einträge | ${entries.length} |`);
  out.push(`| Einträge mit Report-Verweis | ${entries.length - entries.filter((e) => e.refs.length === 0).length} |`);
  out.push(`| Verknüpfte Reports | ${linked.size} |`);
  out.push(`| Tote Verweise | ${deadLinks.size} |`);
  out.push(`| Reports ohne Log-Eintrag | ${orphans.length} |`);
  out.push(`| Einträge ohne Statusangabe | ${missingStatus} |`);
  out.push("");

  out.push("## Verknüpfte Reports", "");
  out.push("| Datum | Task ID | Status | Report |");
  out.push("| --- | --- | --- | --- |");
  for (const entry of entries) {
    for (const ref of entry.refs) {
      const exists = existsSync(join(ROOT, ref));
      out.push(`| ${entry.date} | ${entry.taskId} | ${entry.status} | ${exists ? ref : `${ref} **(fehlt)**`} |`);
    }
  }
  out.push("");

  if (deadLinks.size > 0) {
    out.push("## Tote Verweise", "");
    out.push("Die Datei existiert nicht. Verweis korrigieren oder als `NOT_LINKED` kennzeichnen.", "");
    out.push("| Report | Eintrag |");
    out.push("| --- | --- |");
    for (const [name, list] of deadLinks) out.push(`| docs/reports/${name} | ${list[0].date} · ${list[0].taskId} |`);
    out.push("");
  }

  if (orphans.length > 0) {
    out.push("## Reports ohne Log-Eintrag", "");
    out.push(`Diese ${orphans.length} Dateien existieren, werden aber von keinem Eintrag referenziert.`);
    out.push("Sie sind Altbestand, solange kein Eintrag sie nennt — nicht gelöscht, nur benannt.", "");
    out.push("| Report |");
    out.push("| --- |");
    for (const name of orphans) out.push(`| docs/reports/${name} |`);
    out.push("");
  }

  const text = `${out.join("\n")}\n`;
  if (STDOUT) process.stdout.write(text);
  else writeFileSync(INDEX, text);

  console.log(`entries ${entries.length} · linked ${linked.size} · dead ${deadLinks.size} · orphans ${orphans.length}`);
  if (!STDOUT) console.log(`written ${INDEX.replace(`${ROOT}/`, "")}`);
  if (problems.length > 0) {
    console.log(`\n${problems.length} problem(s) — see the sections in the index`);
    process.exitCode = 1;
  }
}
