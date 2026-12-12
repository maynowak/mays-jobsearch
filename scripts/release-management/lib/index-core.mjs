// Report classification core for scripts/release-management/.
// Deterministic: output depends only on repository content (no timestamps, no HEAD sha).
// Read-only unless a caller explicitly writes the rendered artifacts.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { join, relative, dirname, basename, resolve } from "node:path";
import { BASELINE_01A, ACCOUNTED_REPORTS, ACCOUNTED_ASSETS } from "./baseline-01a.mjs";

// v3 (JM-REL-03D-POST-MERGE): the auditlog reconciliation no longer stores
// merge-dependent git facts (mergeCommitPrs / prsUnverified). Those values
// change with every merge commit, which made the committed index go stale at
// merge time and turned the "index in sync" gate red even though no content
// changed. They stay available as live diagnostics (computed from prFacts).
export const SCHEMA_VERSION = 3;
export const GENERATOR = "scripts/release-management/build-report-index.mjs";

export const CATEGORIES = [
  "bugfix", "design", "diagnosis", "docs", "execution", "feature",
  "privacy-ris", "release", "security", "ux", "verification", "unclassified",
];
export const CLASSIFICATIONS = ["baseline", "auto", "verified", "unclassified"];
export const ERAS = ["auditlog-era", "pre-auditlog"];
export const LINK_CLASSES = [
  "absolute-path-github-valid", "absolute-path-missing", "missing-target",
  "root-relative-written-in-docs", "wiki-style-unpublished",
];

export const REPORTS_DIR = "docs/reports";
export const INDEX_JSON = "docs/release-management/REPORT_INDEX.json";
export const INDEX_MD = "docs/release-management/REPORT_INDEX.md";
export const AUDITLOG = "docs/AI_AUDITLOG.md";

export class MalformedError extends Error {
  constructor(message) { super(message); this.name = "MalformedError"; }
}

// Loads a {"baseline": ..., "accounted": ...} JSON override (tests / alternate roots).
export function loadBaselineOverride(file) {
  let obj;
  try {
    obj = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    throw new MalformedError(`baseline file not valid JSON: ${e.message}`);
  }
  if (!obj || typeof obj !== "object" || typeof obj.baseline !== "object" || typeof obj.accounted !== "object") {
    throw new MalformedError('baseline file must be an object {"baseline": {...}, "accounted": {...}}');
  }
  return { baseline: obj.baseline, accounted: obj.accounted };
}

/* ------------------------------------------------------------------ utils */

export function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

export function sha16(text) {
  return createHash("sha256").update(text).digest("hex").slice(0, 16);
}

export function stableStringify(obj) {
  return JSON.stringify(obj, null, 2) + "\n";
}

// Trusted anchor for the SHA evidence snapshot. The generated REPORT_INDEX.json
// is an artifact; this separate file records the reviewed evidence hash so a
// manual edit of a snapshot entry (for example marking an unknown token as
// "verified") fails the gate instead of being silently trusted.
export const SHA_EVIDENCE_FILE = "docs/release-management/SHA_EVIDENCE.json";

export function shaEvidenceHash(evidence) {
  const canonical = Object.fromEntries(
    Object.entries(evidence && typeof evidence === "object" ? evidence : {}).sort(([a], [b]) => a.localeCompare(b))
  );
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

export function loadShaEvidence(root) {
  const path = join(root, ...SHA_EVIDENCE_FILE.split("/"));
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

function rel(root, p) {
  return relative(root, p).split("\\").join("/");
}

function readText(path) {
  return readFileSync(path, "utf8");
}

/* ---------------------------------------------------------------- auditlog */

const ENTRY_RE = /^(\d{4}-\d{2}-\d{2}) · ([A-Z0-9][A-Za-z0-9_–—-]*)(?: — (.*))?$/;
// JM-47/JM-MAINTENANCE-ACCEPTANCE-01: fallback for date-prefixed headers whose
// id segment uses characters outside the (security-tested) ENTRY_RE class —
// the committed corpus contains e.g. `TASK/GROUP`, `TASK (G03)` and free-text
// legacy titles. ENTRY_RE stays the format gate (entryCount semantics and the
// space-rejection security regression test are unchanged); loose headers only
// keep their Bericht references and PR mentions from being silently dropped
// (previously: 35 of 302 date-headers unparsed on the index basis, live
// false "report without auditlog reference" regression after merges).
const LOOSE_RE = /^(\d{4}-\d{2}-\d{2}) · (.+)$/;

export function parseAuditlog(text) {
  const lines = text.split("\n");
  const entries = [];
  let cur = null;
  // Reference counting matches the 01A definition exactly: only `docs/reports/...`
  // substrings count as Bericht references. Docs-less markdown links
  // (`](reports/...)`) feed missing-report detection only (see linkTargets).
  for (const line of lines) {
    const m = line.match(ENTRY_RE);
    if (m) {
      cur = { date: m[1], id: m[2], refs: new Set(), prs: new Set() };
      entries.push(cur);
      continue;
    }
    const loose = line.match(LOOSE_RE);
    if (loose) {
      cur = {
        date: loose[1],
        id: loose[2].split(" — ")[0],
        refs: new Set(),
        prs: new Set(),
        loose: true,
      };
      entries.push(cur);
      continue;
    }
    if (cur) {
      for (const x of line.matchAll(/docs\/reports\/[A-Za-z0-9._\-/]+\.md/g)) cur.refs.add(x[0]);
      for (const x of line.matchAll(/PR ?#(\d+)|pull\/(\d+)/g)) cur.prs.add(Number(x[1] || x[2]));
    }
  }
  const refs = new Map();
  for (const e of entries) {
    for (const r of e.refs) {
      if (!refs.has(r)) refs.set(r, []);
      const label = `${e.date} · ${e.id}`;
      if (!refs.get(r).includes(label)) refs.get(r).push(label);
    }
  }
  const linkTargets = new Set();
  for (const line of lines) {
    for (const x of line.matchAll(/\]\(((?:docs\/)?reports\/[A-Za-z0-9._\-/]+\.md)\)/g)) {
      linkTargets.add(x[1].startsWith("docs/") ? x[1] : `docs/${x[1]}`);
    }
  }
  const prs = [...new Set(entries.flatMap((e) => [...e.prs]))].sort((a, b) => a - b);
  // Dates stay bound to well-formed entries so entryCount and the reported
  // entry era remain one consistent metric; loose headers contribute refs/PRs.
  const dates = entries.filter((e) => !e.loose).map((e) => e.date).sort();
  return {
    entryCount: entries.filter((e) => !e.loose).length,
    refs,
    linkTargets,
    prs,
    firstDate: dates[0] || null,
    lastDate: dates.length ? dates[dates.length - 1] : null,
    raw: text,
  };
}

/* --------------------------------------------------------- classification */

const CATEGORY_RULES = [
  ["execution", /execution_log|exec-log|gesamtbericht/],
  ["release", /release|changelog|version/],
  ["security", /security|codeql|sec-/],
  ["docs", /docs|documentation|consolidation|matrix/],
  ["design", /design-system/],
  ["diagnosis", /diagnosis|root-cause|assessment|audit|extraction/],
  ["ux", /e2e|mobile|visual|ux|nav|landing|polish|glass|spotlight|mays-ui|ui-/],
  ["privacy-ris", /ris|consent|erasure|privacy|datenschutz/],
  ["bugfix", /fix|hotfix|regression|bug/],
  ["verification", /test|gate|verification|qa/],
];

// Rule-derived category. Returns "unclassified" when no rule matches reliably.
export function classifyByRules(name) {
  const n = name.toLowerCase();
  for (const [category, re] of CATEGORY_RULES) {
    if (re.test(n)) return category;
  }
  return "unclassified";
}

const STATUS_RE = /(?:^|\n)\s*(?:[-*]\s*)?(?:\*\*)?(?:Aktueller Status|Status|Final Status|CURRENT STATUS)(?:\*\*)?\s*[:：]\s*(.{0,160})/i;
const PR_RE = /(?:PR|pull request)\s*#(\d+)|github\.com\/[^)\s]+\/pull\/(\d+)/gi;
const SUPERSEDED_RE = /\b(superseded|obsolete|abgelöst|ersetzt durch|veraltet|historisch(?:e)? (?:fassung|version)|retired)\b/i;
const DATE_RE = /\b(20\d{2}-\d{2}-\d{2})\b/;
const DEPLOY_RE = /\bdpl_[A-Za-z0-9]+\b|PRODUCTION VERIFIED|Production `|Production-Stand/i;

export function extractReportMeta(text) {
  const title = ((text.match(/^#\s+(.{1,140})/) || [])[1] || "").trim();
  const statusM = text.match(STATUS_RE);
  const prs = [...new Set([...text.matchAll(PR_RE)].map((x) => Number(x[1] || x[2])))];
  const firstDate = ((text.match(DATE_RE) || [])[1]) || null;
  return {
    title,
    status: statusM ? statusM[1].replace(/\s+/g, " ").trim().slice(0, 120) : null,
    prs,
    firstDate,
    hasDeployEvidence: DEPLOY_RE.test(text),
    selfDeclaredHistorical: SUPERSEDED_RE.test(text.slice(0, 4000)),
  };
}

export function collectAssetRefs(root) {
  const mdFiles = [
    ...walk(join(root, "docs")).filter((f) => f.endsWith(".md")),
    ...readdirSync(root).filter((f) => f.endsWith(".md")).map((f) => join(root, f)),
  ];
  const refs = new Set();
  for (const f of mdFiles) {
    let text;
    try { text = readText(f); } catch { continue; }
    for (const m of text.matchAll(/docs\/reports\/assets\/[A-Za-z0-9._\-/]+|\]\((?:\.\/)?(assets\/[^)\s]+)\)/g)) {
      refs.add(m[1] ? `docs/reports/${m[1]}` : m[0]);
    }
  }
  return refs;
}

/* ------------------------------------------------------------------- links */

export function collectMarkdownFiles(root) {
  const indexMd = join(root, ...INDEX_MD.split("/"));
  return [
    ...walk(join(root, "docs")).filter((f) => f.endsWith(".md")),
    ...readdirSync(root).filter((f) => f.endsWith(".md")).map((f) => join(root, f)),
  ].filter((f) => f !== indexMd).sort();
}

// Extracts every markdown link of the scanned markdown files.
// kind: "external" (http/https/mailto), "fragment" (#anchor-only),
// "local-ok", "local-broken". Order is stable (sorted file list, file order).
export function scanLinks(root) {
  const out = [];
  for (const f of collectMarkdownFiles(root)) {
    let text;
    try { text = readText(f); } catch { continue; }
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const link = m[1];
      const file = rel(root, f);
      if (/^(https?:|mailto:)/.test(link)) {
        out.push({ file, link, kind: "external" });
        continue;
      }
      if (link.startsWith("#")) {
        out.push({ file, link, kind: "fragment" });
        continue;
      }
      const parts = link.split("#");
      const pathPart = parts[0];
      const anchor = parts.length > 1 ? parts.slice(1).join("#") : "";
      const target = resolve(dirname(f), pathPart);
      const exists = Boolean(pathPart) && existsSync(target);
      out.push({ file, link, kind: exists ? "local-ok" : "local-broken", path: pathPart, anchor, target });
    }
  }
  return out;
}

export function checkLinks(root) {
  const scanned = scanLinks(root);
  const broken = [];
  for (const l of scanned) {
    if (l.kind !== "local-broken") continue;
    let cls;
    if (l.file.includes("/wiki/")) cls = "wiki-style-unpublished";
    else if (l.path.startsWith("/")) cls = existsSync(join(root, l.path)) ? "absolute-path-github-valid" : "absolute-path-missing";
    else if (existsSync(join(root, l.path))) cls = "root-relative-written-in-docs";
    else cls = "missing-target";
    broken.push({ file: l.file, link: l.link, class: cls });
  }
  broken.sort((a, b) => `${a.file}|${a.link}`.localeCompare(`${b.file}|${b.link}`));
  return {
    files: collectMarkdownFiles(root).length,
    links: scanned.length,
    localLinks: scanned.filter((l) => l.kind === "local-ok" || l.kind === "local-broken").length,
    broken,
  };
}

/* ------------------------------------------------------------ git helpers */

function git(args, root, opts = {}) {
  return execSync(`git ${args}`, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
    ...opts,
  });
}

export function lastCommitMap(root) {
  // The serialized index must be a function of the tree, not of the checkout's
  // refs. A commit-derived field changes with every commit, so a committed index
  // could never be consistent with the next HEAD. Git metadata is therefore
  // opt-in and absent from the default output.
  const map = new Map();
  if (process.env.MAYS_INDEX_GIT_META !== "1") return map;
  try {
    let cur = null;
    // Fixed abbreviation length: `%h` otherwise depends on the object count of
    // the checkout and makes the committed index drift between local worktrees
    // and CI even when the history is identical.
    for (const line of git(`-c core.abbrev=7 log --format="COMMIT %h %cs" --name-only -- ${REPORTS_DIR}`, root).split("\n")) {
      if (line.startsWith("COMMIT ")) {
        cur = line.slice(7).trim();
      } else if (line.trim() && cur && !map.has(line.trim())) {
        map.set(line.trim(), cur);
      }
    }
  } catch { /* not a git checkout: lastCommit stays null (deterministic for a given tree) */ }
  return map;
}

export function prFacts(root) {
  try {
    const merges = git("log --merges --oneline", root);
    const mergePrs = [...new Set([...merges.matchAll(/#(\d+)/g)].map((x) => Number(x[1])))].sort((a, b) => a - b);
    const full = git("log --format=%B%n---", root);
    const mentioned = new Set([...full.matchAll(/#(\d+)\b/g)].map((x) => Number(x[1])));
    return { mergeCommitPrs: mergePrs, mentionedInMain: [...mentioned].sort((a, b) => a - b) };
  } catch {
    return { mergeCommitPrs: [], mentionedInMain: [] };
  }
}

// Commit hashes reachable from any ref (branches, tags, remote refs).
function reachableCommitHashes(root) {
  try {
    // Canonical reachability: refs that exist on the remote (remote-tracking
    // branches + tags). Local-only branches/stashes are not verifiable by other
    // checkouts and would make the index non-portable (e.g. CI drift).
    // Repositories without remotes (fixtures) fall back to all refs.
    const hasRemotes = git("remote", root).trim() !== "";
    const range = hasRemotes ? "--remotes --tags" : "--all";
    return git(`rev-list ${range}`, root)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  } catch {
    return null;
  }
}

// JM-REL-REPORT-INDEX-DETERMINISM-01: historical cross-repository tokens whose
// evidence context is fixed but whose git reachability is not. `e5716f1` is a
// jobsearch docs commit cited as `feature/jm-ris-vercel-test-env-05-integration
// @ e5716f1`. While that branch was local-only the token was classified as
// crossRepoRis, which is what the 2.12.3 index and the 01A baseline record (26).
// Pushing the branch later made the commit reachable from origin and silently
// reclassified it as verified (25), drifting main and failing the index gate.
// Keep the historical class deterministic instead of deriving it from whatever
// remote refs a checkout happens to have fetched.
export const PINNED_CROSS_REPO_SHA_TOKENS = Object.freeze({
  e5716f1: "feature/jm-ris-vercel-test-env-05-integration @ e5716f1 (historical cross-repo/branch evidence)",
});

// Parse `git cat-file --batch-check` output. Missing and ambiguous prefixes are
// both treated as unresolved evidence (fail closed); only an unambiguous object
// type counts as resolved.
export function parseCatFileBatch(tokens, raw) {
  const lines = raw.split("\n");
  const types = new Map();
  tokens.forEach((token, index) => {
    const line = (lines[index] || "").trim();
    if (!line || line.endsWith(" missing") || line.endsWith(" ambiguous")) {
      types.set(token, null);
      return;
    }
    const parts = line.split(" ");
    types.set(token, parts.length >= 2 ? parts[1] : null);
  });
  return types;
}

export const SHA_EVIDENCE_CLASSES = Object.freeze([
  "verified",
  "numericRunOrDeploymentIds",
  "uuidFragments",
  "crossRepoRis",
  "crossRepoMaysOrders",
  "contentHashAbbreviations",
  "unresolved",
]);

// Match a token on an exact token boundary. A plain substring lookup would
// attach the wrong auditlog context when one SHA is a prefix of another.
function tokenContext(lines, token) {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(^|[^0-9a-f])${escaped}(?![0-9a-f])`, "i");
  const idx = lines.findIndex((line) => re.test(line));
  return { idx, context: idx >= 0 ? lines[idx].trim().slice(0, 160) : "" };
}

export function classifyShaTokens(auditText, root, { evidence = null } = {}) {
  const tokens = [...new Set([...auditText.matchAll(/\b[0-9a-f]{7,40}\b/gi)].map((x) => x[0].toLowerCase()))]
    .filter((s) => !/^(ffffff|0000000)/.test(s))
    .sort();
  const out = {
    tokens: tokens.length,
    verified: false,
    numericRunOrDeploymentIds: [],
    uuidFragments: [],
    crossRepoRis: [],
    crossRepoMaysOrders: [],
    contentHashAbbreviations: [],
    unresolved: [],
    evidence: {},
  };
  const lines = auditText.split("\n");
  const historical = evidence && typeof evidence === "object" && !Array.isArray(evidence) ? evidence : {};
  const add = (token, cls, contextOverride) => {
    const safeClass = SHA_EVIDENCE_CLASSES.includes(cls) ? cls : "unresolved";
    out.evidence[token] = safeClass;
    if (safeClass === "verified") return;
    const context = contextOverride ?? tokenContext(lines, token).context;
    out[safeClass].push({ token, context });
  };

  // Historical evidence is authoritative. It is the deterministic snapshot of
  // a reviewed classification; live git reachability must not reclassify it.
  for (const token of tokens) {
    if (Object.prototype.hasOwnProperty.call(historical, token)) {
      add(token, historical[token], tokenContext(lines, token).context);
    }
  }
  if (!tokens.length) { out.verified = true; return out; }
  const needsGit = tokens.filter((token) => !Object.prototype.hasOwnProperty.call(historical, token));
  if (!needsGit.length) { out.verified = true; return out; }

  let missing = null;
  try {
    const raw = git("cat-file --batch-check='%(objectname) %(objecttype)'", root, {
      input: needsGit.join("\n") + "\n",
      stdio: ["pipe", "pipe", "pipe"],
    });
    const types = parseCatFileBatch(needsGit, raw);
    // A commit is only "resolved" when it is reachable from a ref. A dangling
    // object exists in one clone but not in a fresh checkout — treating it as
    // resolved would make the index non-deterministic across checkouts (and
    // break the CI gate). Unreachable commits are therefore classified like
    // missing ones (JM-REL-02 acceptance fix).
    const reachable = reachableCommitHashes(root);
    missing = needsGit.filter((token) => {
      const type = types.get(token);
      if (!type) return true;
      if (type !== "commit") return false; // blobs/trees/tags: existence is enough
      if (!reachable) return false; // reachability not verifiable: keep existence semantics
      return !reachable.some((hash) => hash.startsWith(token));
    });
    out.verified = true;
  } catch {
    return out; // no git available: historical evidence stays, new tokens unclassified
  }

  // Historical classifications pinned by evidence context, independent of the
  // current ref/object state (see PINNED_CROSS_REPO_SHA_TOKENS).
  for (const token of needsGit) {
    if (!Object.prototype.hasOwnProperty.call(PINNED_CROSS_REPO_SHA_TOKENS, token)) continue;
    const { idx, context } = tokenContext(lines, token);
    add(token, "crossRepoRis", idx >= 0 ? context : PINNED_CROSS_REPO_SHA_TOKENS[token]);
  }
  for (const token of missing) {
    if (Object.prototype.hasOwnProperty.call(PINNED_CROSS_REPO_SHA_TOKENS, token)) continue;
    if (/^[0-9]+$/.test(token)) { add(token, "numericRunOrDeploymentIds"); continue; }
    if (token.length === 8 || token.length === 12) { add(token, "uuidFragments"); continue; }
    const { idx } = tokenContext(lines, token);
    const wide = idx >= 0 ? `${idx > 0 ? lines[idx - 1] : ""} ${lines[idx]}` : "";
    const context = idx >= 0 ? lines[idx].trim().slice(0, 160) : "";
    if (/Mays-Orders|Orders revision/i.test(wide)) add(token, "crossRepoMaysOrders", context);
    else if (/SHA-256|Applied (saved )?plan|plans:|plan hash|[0-9a-f]{64}/i.test(wide)) add(token, "contentHashAbbreviations", context);
    else if (/RIS|xrepo|XREPO|Partner/i.test(wide)) add(token, "crossRepoRis", context);
    else add(token, "unresolved", context);
  }
  for (const token of needsGit) {
    if (!Object.prototype.hasOwnProperty.call(out.evidence, token)) out.evidence[token] = "verified";
  }
  return out;
}

/* -------------------------------------------------------- existing index */

// Human-readable diff between the committed and the freshly computed index.
// Used by the drift check to distinguish content drift from checkout-specific
// metadata without dumping the whole JSON.
export function diffIndex(committed, fresh, { limit = 20 } = {}) {
  if (!committed) return ["index missing"];
  committed = stripMergeDependent(committed);
  fresh = stripMergeDependent(fresh);
  const lines = [];
  for (const key of Object.keys(fresh)) {
    if (key === "reports") continue;
    if (stableStringify(committed[key] ?? null) === stableStringify(fresh[key])) continue;
    const left = committed[key];
    const right = fresh[key];
    const fields = [];
    if (left && right && typeof left === "object" && typeof right === "object" && !Array.isArray(left)) {
      for (const field of new Set([...Object.keys(left), ...Object.keys(right)])) {
        if (stableStringify(left[field] ?? null) !== stableStringify(right[field] ?? null)) fields.push(field);
      }
    }
    lines.push(`section differs: ${key}${fields.length ? ` (fields: ${fields.join(", ")})` : ""}`);
  }
  const freshMap = new Map((fresh.reports || []).map((report) => [report.path, report]));
  const committedPaths = new Set();
  for (const report of committed.reports || []) {
    committedPaths.add(report.path);
    const other = freshMap.get(report.path);
    if (!other) {
      lines.push(`report removed: ${report.path}`);
      continue;
    }
    for (const field of Object.keys(report)) {
      if (stableStringify(report[field]) !== stableStringify(other[field])) {
        lines.push(`report differs: ${report.path} (${field})`);
      }
    }
  }
  for (const report of fresh.reports || []) {
    if (!committedPaths.has(report.path)) lines.push(`report added: ${report.path}`);
  }
  return lines.slice(0, limit);
}

// JM-REL-03D-POST-MERGE: removes the merge-dependent auditlog snapshot fields
// (git-HEAD-derived: they change with every merge commit) so that both the
// serialized artifact and the drift comparison are merge-invariant. Content
// regressions (inventory, hashes, auditlog text, sha tokens, baseline rules)
// are unaffected and stay strictly checked.
export function stripMergeDependent(index) {
  if (!index || typeof index !== "object") return index;
  const auditlog = index.reconciliation && index.reconciliation.auditlog;
  if (!auditlog || typeof auditlog !== "object") return index;
  const { mergeCommitPrs, prsUnverified, ...rest } = auditlog;
  void mergeCommitPrs;
  void prsUnverified;
  return {
    ...index,
    reconciliation: { ...index.reconciliation, auditlog: rest },
  };
}

export function parseIndexJson(raw, sourceLabel) {
  let obj;
  try {
    obj = JSON.parse(raw);
  } catch (e) {
    throw new MalformedError(`${sourceLabel} is not valid JSON: ${e.message}`);
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    throw new MalformedError(`${sourceLabel} must contain a JSON object`);
  }
  return normalizeExisting(obj, sourceLabel);
}

// Accepts a schemaVersion 3 index, migrates a schemaVersion 2 index (drops the
// merge-dependent auditlog snapshot fields) or the 01A v1 ad-hoc index.
// Anything else is malformed.
export function normalizeExisting(obj, sourceLabel) {
  if (Array.isArray(obj.reports) && obj.schemaVersion === SCHEMA_VERSION) {
    const errors = validateIndexObject(obj);
    if (errors.length) throw new MalformedError(`${sourceLabel} fails schema validation: ${errors[0]}`);
    return { version: SCHEMA_VERSION, index: obj };
  }
  if (Array.isArray(obj.reports) && obj.schemaVersion === 2) {
    // v2 -> v3: drop the merge-dependent auditlog snapshot fields; the live
    // values remain available via prFacts()/buildIndex() diagnostics.
    const migrated = stripMergeDependent(obj);
    migrated.schemaVersion = SCHEMA_VERSION;
    const errors = validateIndexObject(migrated);
    if (errors.length) throw new MalformedError(`${sourceLabel} fails schema validation after v2->v3 migration: ${errors[0]}`);
    return { version: SCHEMA_VERSION, index: migrated };
  }
  if (Array.isArray(obj.reports) && obj.meta && obj.reports.every((r) => r.path && (r.hash || r.contentHash))) {
    // v1 (01A ad-hoc): migrate metadata, preserve accepted classifications.
    const reports = obj.reports.map((r) => ({
      path: r.path,
      bytes: r.bytes,
      contentHash: r.hash || r.contentHash,
      title: r.title || "",
      category: CATEGORIES.includes(r.category) ? r.category : "unclassified",
      classification: "baseline",
      status: r.status ?? null,
      firstDate: r.firstDate ?? null,
      era: ERAS.includes(r.era) ? r.era : "auditlog-era",
      lastCommit: r.lastCommit ?? null,
      prs: Array.isArray(r.prs) ? r.prs : [],
      auditlogReferenced: Boolean(r.auditlogReferenced),
      auditlogEntries: Array.isArray(r.auditlogEntries) ? r.auditlogEntries : [],
      assetRefCount: Number.isFinite(r.assetRefCount) ? r.assetRefCount : (Array.isArray(r.assetRefs) ? r.assetRefs.length : 0),
      hasDeployEvidence: Boolean(r.hasDeployEvidence),
      flags: Array.isArray(r.flags) ? r.flags : [],
    }));
    const index = {
      schemaVersion: SCHEMA_VERSION,
      generator: GENERATOR,
      scope: "docs/reports/** (recursive) + outside-scope artifacts + docs link check",
      counts: obj.totals || {},
      reconciliation: {
        auditlog: {},
        missingReports: [],
        // v1 stored only a sample of unreferenced paths: null forces count-mode vs baseline.
        unreferencedReports: null,
        unreferencedCount: obj.reconciliation?.unreferencedReportCount ?? null,
        duplicates: [],
        shaTokenClasses: {},
        prs: {},
      },
      historicalBaseline: BASELINE_01A,
      validation: { status: "unknown", regressions: [], historicalExceptions: [], unclassified: [] },
      linkCheck: obj.linkCheck || {},
      nestedReports: [],
      outsideScopeArtifacts: { root: obj.rootLevelReports || [], docs: obj.docsLevelReportLike || [] },
      reports,
      assets: [],
    };
    return { version: 1, index, v1: obj };
  }
  throw new MalformedError(`${sourceLabel} is not a recognized report index (schema unknown)`);
}

/* -------------------------------------------------------- schema validation */

export function validateIndexObject(obj) {
  const errors = [];
  const add = (m) => errors.push(m);
  if (obj.schemaVersion !== SCHEMA_VERSION) add(`schemaVersion must be ${SCHEMA_VERSION}`);
  if (typeof obj.generator !== "string" || !obj.generator) add("generator must be a non-empty string");
  for (const key of ["counts", "reconciliation", "validation", "linkCheck"]) {
    if (!obj[key] || typeof obj[key] !== "object" || Array.isArray(obj[key])) add(`${key} must be an object`);
  }
  if (!Array.isArray(obj.reports)) add("reports must be an array");
  else {
    const seen = new Set();
    obj.reports.forEach((r, i) => {
      const at = `reports[${i}]${r && r.path ? ` (${r.path})` : ""}`;
      if (!r || typeof r !== "object") { add(`${at}: must be an object`); return; }
      if (typeof r.path !== "string" || !r.path.startsWith("docs/reports/")) add(`${at}: invalid path`);
      if (seen.has(r.path)) add(`${at}: duplicate path in index`);
      seen.add(r.path);
      if (!Number.isFinite(r.bytes)) add(`${at}: bytes must be a number`);
      if (typeof r.contentHash !== "string" || !/^[0-9a-f]{16}$/.test(r.contentHash)) add(`${at}: contentHash must be 16 hex chars`);
      if (!CATEGORIES.includes(r.category)) add(`${at}: category "${r.category}" not in schema enum`);
      if (!CLASSIFICATIONS.includes(r.classification)) add(`${at}: classification "${r.classification}" not in schema enum`);
      if (!ERAS.includes(r.era)) add(`${at}: era "${r.era}" not in schema enum`);
      if (!Array.isArray(r.flags)) add(`${at}: flags must be an array`);
      if (!Array.isArray(r.prs)) add(`${at}: prs must be an array`);
      if (typeof r.auditlogReferenced !== "boolean") add(`${at}: auditlogReferenced must be boolean`);
      if (r.status !== null && typeof r.status !== "string") add(`${at}: status must be string or null`);
    });
    const paths = obj.reports.map((r) => r.path);
    const sorted = [...paths].sort();
    if (JSON.stringify(paths) !== JSON.stringify(sorted)) add("reports must be sorted by path");
  }
  if (!obj.historicalBaseline || typeof obj.historicalBaseline !== "object") add("historicalBaseline must be an object");
  if (!obj.validation || !Array.isArray(obj.validation.regressions)) add("validation.regressions must be an array");
  const evidence = obj.reconciliation && obj.reconciliation.shaTokenEvidence;
  if (
    evidence !== undefined &&
    (!evidence || typeof evidence !== "object" || Array.isArray(evidence))
  ) {
    add("reconciliation.shaTokenEvidence must be an object");
  }
  return errors;
}

/* ------------------------------------------------------------ git / prs */

function computeReconciliation(root, audit, current, shaEvidence = null) {
  const missing = [];
  const candidateRefs = new Map();
  for (const [path, labels] of audit.refs) candidateRefs.set(path, labels);
  for (const path of audit.linkTargets) {
    if (!candidateRefs.has(path)) candidateRefs.set(path, []);
  }
  for (const [path, entryLabels] of [...candidateRefs.entries()].sort()) {
    if (!existsSync(join(root, path))) {
      missing.push({
        path,
        evidence: entryLabels.length
          ? `referenced by auditlog entries: ${entryLabels.slice(0, 3).join(", ")}`
          : "referenced by markdown link in docs/AI_AUDITLOG.md",
      });
    }
  }
  const unreferenced = current.reports.filter((r) => !r.auditlogReferenced).map((r) => r.path).sort();
  const byHash = new Map();
  for (const r of current.reports) {
    if (!byHash.has(r.contentHash)) byHash.set(r.contentHash, []);
    byHash.get(r.contentHash).push(r.path);
  }
  const duplicates = [...byHash.entries()]
    .filter(([, paths]) => paths.length > 1)
    .map(([contentHash, paths]) => ({ contentHash, paths }))
    .sort((a, b) => a.paths[0].localeCompare(b.paths[0]));
  const sha = classifyShaTokens(audit.raw, root, { evidence: shaEvidence });
  const { mergeCommitPrs, mentionedInMain } = prFacts(root);
  const prsUnverified = audit.prs.filter((p) => !mergeCommitPrs.includes(p) && !mentionedInMain.includes(p));
  return { missing, unreferenced, duplicates, sha, auditPrs: audit.prs, mergeCommitPrs, prsUnverified };
}

/* ---------------------------------------------------------------- validation */

function computeValidation(current, existingIndexData, baseline, accounted) {
  const regressions = [];
  const historicalExceptions = [];
  const resolvedSinceBaseline = [];

  // Missing report references: baseline set = historical exception, anything new = regression.
  const baselineMissing = new Set(baseline.missingReports.map((m) => m.path));
  for (const m of current.reconciliation.missingReports) {
    if (!baselineMissing.has(m.path)) {
      regressions.push(`missing report reference not in 01A baseline: ${m.path} (${m.evidence})`);
    }
  }
  for (const b of baseline.missingReports) {
    const stillMissing = current.reconciliation.missingReports.some((m) => m.path === b.path);
    if (stillMissing) historicalExceptions.push(`missing report (01A): ${b.path} — ${b.evidence}`);
    else resolvedSinceBaseline.push(`missing report resolved since 01A: ${b.path}`);
  }

  // Unresolved SHA tokens.
  const baselineSha = new Set(baseline.unresolvedShaTokens.map((s) => s.token));
  const currentSha = current.reconciliation.shaTokenClasses.unresolved || [];
  for (const s of currentSha) {
    if (!baselineSha.has(s.token)) regressions.push(`unresolved auditlog SHA token not in 01A baseline: ${s.token} (${s.context.slice(0, 90)})`);
  }
  for (const b of baseline.unresolvedShaTokens) {
    if (currentSha.some((s) => s.token === b.token)) {
      historicalExceptions.push(`unresolved SHA token (01A): ${b.token} — ${b.evidence}`);
    } else {
      resolvedSinceBaseline.push(`SHA token resolved since 01A: ${b.token}`);
    }
  }

  // New / disappeared reports relative to the previously stored index.
  // Skipped on the very first generation (no prior state exists to compare against).
  let accountedPresent = [];
  if (existingIndexData) {
    const existingByPath = new Map((existingIndexData.reports || []).map((r) => [r.path, r]));
    const currentPaths = new Set(current.reports.map((r) => r.path));
    const accountedExisting = Object.entries(accounted).filter(([p]) => currentPaths.has(p));
    // One manual registration is sufficient: an auditlog entry is the primary
    // evidence. Only reports without either explicit accounting or an auditlog
    // reference are unaccounted regressions.
    const auditAccounted = new Set(
      current.reports.filter((r) => r.auditlogReferenced === true).map((r) => r.path)
    );
    for (const r of current.reports) {
      if (
        !existingByPath.has(r.path) &&
        !accountedExisting.some(([p]) => p === r.path) &&
        !auditAccounted.has(r.path)
      ) {
        regressions.push(`new report without explicit accounting: ${r.path}`);
      }
    }
    for (const [path] of existingByPath) {
      if (!currentPaths.has(path)) regressions.push(`indexed report disappeared from repository: ${path}`);
    }
    accountedPresent = accountedExisting.map(([p]) => p).sort();
  } else {
    const currentPaths = new Set(current.reports.map((r) => r.path));
    accountedPresent = Object.entries(accounted).filter(([p]) => currentPaths.has(p)).map(([p]) => p).sort();
  }

  // Duplicate reports.
  const existingDups = new Set(((existingIndexData?.reconciliation || {}).duplicates || []).flatMap((d) => d.paths));
  for (const d of current.reconciliation.duplicates) {
    if (!d.paths.every((p) => existingDups.has(p))) {
      regressions.push(`duplicate report content: ${d.paths.join(" = ")}`);
    }
  }

  // Unreferenced reports: precise set-diff against a v2 index, count-check against baseline for v1/first build.
  const prevUnref = existingIndexData && existingIndexData.reconciliation
    ? existingIndexData.reconciliation.unreferencedReports
    : null;
  if (Array.isArray(prevUnref)) {
    const prevSet = new Set(prevUnref);
    for (const p of current.reconciliation.unreferencedReports) {
      if (!prevSet.has(p)) regressions.push(`report without auditlog reference added: ${p}`);
    }
  } else if (current.reconciliation.unreferencedReports.length !== baseline.unreferencedReports) {
    regressions.push(
      `unreferenced report count changed vs 01A baseline: ${baseline.unreferencedReports} -> ${current.reconciliation.unreferencedReports.length}`
    );
  }

  // Orphaned assets: precise set-diff against a v2 index, count-check against baseline otherwise.
  const prevAssets = existingIndexData?.assets;
  const currentOrphans = current.assets.filter((a) => !a.referenced).map((a) => a.path);
  // A present-but-empty asset list IS a prior state (same rule as prevUnref):
  // set-diff against it flags every new orphan precisely, instead of falling
  // back to the 01A baseline count (which is meaningless for asset-less roots).
  if (Array.isArray(prevAssets)) {
    const prevOrphans = new Set(prevAssets.filter((a) => !a.referenced).map((a) => a.path));
    for (const p of currentOrphans) {
      if (!prevOrphans.has(p) && !ACCOUNTED_ASSETS.includes(p)) regressions.push(`orphaned asset added: ${p}`);
    }
  } else if (currentOrphans.length !== baseline.orphanAssets) {
    regressions.push(`orphaned asset count changed vs 01A baseline: ${baseline.orphanAssets} -> ${currentOrphans.length}`);
  }

  // Broken links: set-diff against previously stored index (v1 stored the full list).
  const prevBroken = existingIndexData?.linkCheck?.broken;
  const currentBrokenKeys = new Set(current.linkCheck.broken.map((b) => `${b.file}|${b.link}`));
  if (Array.isArray(prevBroken)) {
    const prevSet = new Set(prevBroken.map((b) => `${b.file}|${b.link}`));
    for (const key of currentBrokenKeys) {
      if (!prevSet.has(key)) regressions.push(`new broken documentation link: ${key}`);
    }
  }
  const baselineLinks = baseline.brokenLinks;
  const classCounts = {};
  for (const b of current.linkCheck.broken) classCounts[b.class] = (classCounts[b.class] || 0) + 1;
  for (const [cls, n] of Object.entries(baselineLinks)) {
    if ((classCounts[cls] || 0) > n) {
      regressions.push(`broken links of class "${cls}" grew beyond 01A baseline: ${n} -> ${classCounts[cls] || 0}`);
    }
  }
  const baseLinkTotal = Object.values(baselineLinks).reduce((a, b) => a + b, 0);
  historicalExceptions.push(
    `broken documentation links (01A): ${baseLinkTotal} across classes ${Object.entries(baselineLinks).map(([c, n]) => `${c}:${n}`).join(", ")}`
  );
  historicalExceptions.push(
    `unreferenced reports (01A baseline): ${baseline.unreferencedReports} pre-auditlog-era reports without Bericht reference`
  );
  historicalExceptions.push(
    `orphaned assets (01A baseline): ${baseline.orphanAssets} evidence files referenced by no markdown`
  );
  historicalExceptions.push(
    `report inventory baseline (01A): ${baseline.classifiedReports} classified reports; current inventory is computed, never hardcoded`
  );

  const unclassified = current.reports.filter((r) => r.classification === "unclassified").map((r) => r.path);

  return {
    status: regressions.length === 0 ? "pass" : "fail",
    regressions,
    historicalExceptions,
    resolvedSinceBaseline,
    unclassified,
    accountedReportsPresent: accountedPresent,
  };
}

/* --------------------------------------------------------------- buildIndex */

export function buildIndex(root, { existing = null, baseline = BASELINE_01A, accounted = ACCOUNTED_REPORTS } = {}) {
  const reportsDir = join(root, ...REPORTS_DIR.split("/"));
  if (!existsSync(reportsDir)) throw new MalformedError(`missing reports directory: ${REPORTS_DIR}`);
  const auditPath = join(root, ...AUDITLOG.split("/"));
  if (!existsSync(auditPath)) throw new MalformedError(`missing auditlog: ${AUDITLOG}`);
  const audit = parseAuditlog(readText(auditPath));

  const files = walk(reportsDir).sort();
  const mdTop = files.filter((f) => f.endsWith(".md") && dirname(f) === reportsDir);
  const mdNested = files.filter((f) => f.endsWith(".md") && dirname(f) !== reportsDir).map((f) => rel(root, f));
  const assetFiles = files.filter((f) => !f.endsWith(".md"));
  const assetRefs = collectAssetRefs(root);
  const lastCommits = lastCommitMap(root);

  const existingEntries = new Map(((existing || {}).reports || []).map((r) => [r.path, r]));
  const reports = mdTop.map((f) => {
    const text = readText(f);
    const path = rel(root, f);
    const meta = extractReportMeta(text);
    const computedCategory = classifyByRules(basename(f, ".md"));
    const contentHash = sha16(text);
    const prev = existingEntries.get(path) || null;

    let category;
    let classification;
    let status = meta.status;
    let era = null;
    const flags = [];
    if (meta.status === null) flags.push("no-status-marker");
    if (statSync(f).size < 400) flags.push("very-small");
    if (meta.selfDeclaredHistorical) flags.push("self-declared-superseded-or-historical");

    if (prev && prev.classification === "verified") {
      // Never overwrite manually verified historical metadata.
      category = prev.category;
      classification = "verified";
      status = prev.status;
      era = prev.era;
    } else if (prev) {
      // Preserve accepted (baseline/auto) classification of existing entries.
      category = prev.category;
      classification = prev.classification === "unclassified" ? "unclassified" : prev.classification;
      if (computedCategory !== prev.category) flags.push("category-preserved-from-index");
      if (prev.contentHash && prev.contentHash !== contentHash) flags.push("changed-since-index");
      era = null; // recomputed below from lastCommit
    } else {
      category = computedCategory;
      classification = computedCategory === "unclassified" ? "unclassified" : "auto";
    }

    const lastCommit = lastCommits.get(path) || null;
    if (era === null) {
      const cutoff = audit.firstDate;
      const commitDate = lastCommit ? lastCommit.split(" ")[1] : null;
      era = cutoff && commitDate && commitDate < cutoff ? "pre-auditlog" : "auditlog-era";
    }
    if (prev && prev.classification === "verified" && prev.contentHash && prev.contentHash !== contentHash) {
      flags.push("changed-since-index");
    }

    const assetRefsInReport = [
      ...new Set([
        ...[...text.matchAll(/\]\((?:\.\/)?(assets\/[^)\s]+)\)/g)].map((x) => `docs/reports/${x[1]}`),
        ...[...text.matchAll(/docs\/reports\/assets\/[A-Za-z0-9._\-/]+/g)].map((x) => x[0]),
      ]),
    ];

    return {
      ...(prev && prev.classification === "verified" ? { note: prev.note } : {}),
      path,
      bytes: statSync(f).size,
      contentHash,
      title: meta.title,
      category,
      classification,
      status,
      firstDate: meta.firstDate,
      era,
      lastCommit,
      prs: meta.prs,
      auditlogReferenced: audit.refs.has(path),
      auditlogEntries: (audit.refs.get(path) || []).slice(0, 5),
      assetRefCount: assetRefsInReport.length,
      hasDeployEvidence: meta.hasDeployEvidence,
      flags,
    };
  });

  const priorShaEvidence = existing && existing.reconciliation
    ? existing.reconciliation.shaTokenEvidence ?? null
    : null;
  const reconciliation = computeReconciliation(root, audit, { reports }, priorShaEvidence);
  const linkCheck = checkLinks(root);
  const assets = assetFiles.map((f) => ({
    path: rel(root, f),
    bytes: statSync(f).size,
    referenced: assetRefs.has(rel(root, f)),
  }));

  const counts = {
    reportFilesTotal: files.length,
    topLevelReports: reports.length,
    nestedReports: mdNested.length,
    assets: assets.length,
    orphanedAssets: assets.filter((a) => !a.referenced).length,
    bytes: files.reduce((s, f) => s + statSync(f).size, 0),
  };

  const index = {
    schemaVersion: SCHEMA_VERSION,
    generator: GENERATOR,
    scope: "docs/reports/** (recursive) + outside-scope artifacts + docs link check",
    counts,
    reconciliation: {
      auditlog: {
        entries: audit.entryCount,
        firstEntry: audit.firstDate,
        lastEntry: audit.lastDate,
        reportRefs: audit.refs.size,
        prs: reconciliation.auditPrs,
        mergeCommitPrs: reconciliation.mergeCommitPrs,
        prsUnverified: reconciliation.prsUnverified,
      },
      missingReports: reconciliation.missing,
      unreferencedReports: reconciliation.unreferenced,
      unreferencedCount: reconciliation.unreferenced.length,
      duplicates: reconciliation.duplicates,
      shaTokenClasses: {
        tokens: reconciliation.sha.tokens,
        verified: reconciliation.sha.verified,
        numericRunOrDeploymentIds: reconciliation.sha.numericRunOrDeploymentIds.length,
        uuidFragments: reconciliation.sha.uuidFragments.length,
        crossRepoRis: reconciliation.sha.crossRepoRis.length,
        crossRepoMaysOrders: reconciliation.sha.crossRepoMaysOrders.length,
        contentHashAbbreviations: reconciliation.sha.contentHashAbbreviations.length,
        unresolved: reconciliation.sha.unresolved,
      },
      // Deterministic evidence snapshot: reviewed token classes are reused for
      // already-known tokens so a different remote-ref namespace cannot
      // reclassify them. New tokens are classified against git and then added.
      shaTokenEvidence: Object.fromEntries(
        Object.entries(reconciliation.sha.evidence || {}).sort(([a], [b]) => a.localeCompare(b))
      ),
    },
    historicalBaseline: baseline,
    validation: computeValidation(
      {
        reports,
        assets,
        linkCheck,
        reconciliation: {
          missingReports: reconciliation.missing,
          unreferencedReports: reconciliation.unreferenced,
          duplicates: reconciliation.duplicates,
          shaTokenClasses: { unresolved: reconciliation.sha.unresolved },
        },
      },
      existing || null,
      baseline,
      accounted
    ),
    linkCheck,
    nestedReports: mdNested,
    outsideScopeArtifacts: {
      root: readdirSync(root).filter((f) => /report|assessment|git_log|step24g/i.test(f) && (f.endsWith(".md") || f.endsWith(".txt"))).sort(),
      docs: readdirSync(join(root, "docs")).filter((f) => /report|matrix|consistency/i.test(f) && f.endsWith(".md")).sort(),
    },
    reports,
    assets,
  };
  return index;
}

/* ------------------------------------------------------------------- drift */

// Recursively sorts object keys so equality checks are key-order invariant.
export function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    const out = {};
    for (const k of Object.keys(value).sort()) out[k] = canonicalize(value[k]);
    return out;
  }
  return value;
}

export function compareIndex(existingIndex, currentIndex) {
  const existingByPath = new Map((existingIndex.reports || []).map((r) => [r.path, r]));
  const currentByPath = new Map((currentIndex.reports || []).map((r) => [r.path, r]));
  const added = [...currentByPath.keys()].filter((p) => !existingByPath.has(p)).sort();
  const removed = [...existingByPath.keys()].filter((p) => !currentByPath.has(p)).sort();
  const changed = [];
  for (const [path, cur] of currentByPath) {
    const prev = existingByPath.get(path);
    if (!prev) continue;
    const fields = ["contentHash", "category", "classification", "status", "era", "lastCommit", "auditlogReferenced", "bytes"];
    if (fields.some((k) => JSON.stringify(prev[k]) !== JSON.stringify(cur[k]))) changed.push(path);
  }
  // Merge-invariant (JM-REL-03D-POST-MERGE): volatile git-derived auditlog
  // fields are excluded from the equality check on BOTH sides (stored v3
  // already lacks them; stripping keeps legacy inputs and fresh in-memory
  // builds comparable) while content fields keep driving drift detection.
  const jsonEqual =
    JSON.stringify(canonicalize(stripMergeDependent(existingIndex))) ===
    JSON.stringify(canonicalize(stripMergeDependent(currentIndex)));
  return { drift: !jsonEqual || added.length > 0 || removed.length > 0, jsonEqual, added, removed, changed };
}

/* ---------------------------------------------------------------- markdown */

export function renderMarkdown(index) {
  const L = [];
  const c = index.counts;
  // Derived summaries — computed at render time, never stored (keeps the JSON
  // free of stale-state-prone derived values; entry edits stay authoritative).
  const byCategory = {};
  for (const cat of CATEGORIES) byCategory[cat] = 0;
  for (const r of index.reports) byCategory[r.category] = (byCategory[r.category] || 0) + 1;
  const byClassification = {};
  for (const cl of CLASSIFICATIONS) byClassification[cl] = 0;
  for (const r of index.reports) byClassification[r.classification] = (byClassification[r.classification] || 0) + 1;
  const byEra = { "auditlog-era": 0, "pre-auditlog": 0 };
  for (const r of index.reports) byEra[r.era] = (byEra[r.era] || 0) + 1;
  L.push("# REPORT_INDEX — generated representation");
  L.push("");
  L.push("> Generated by `node scripts/release-management/build-report-index.mjs --write`.");
  L.push("> Do not edit manually. To verify a classification, set `classification: \"verified\"` on its entry in `REPORT_INDEX.json`.");
  L.push("> Machine-readable source of truth: `docs/release-management/REPORT_INDEX.json`.");
  L.push("> This file intentionally contains no markdown links (it is excluded from the link scan as a derived artifact).");
  L.push("");
  L.push("## Inventory (computed from repository state)");
  L.push("");
  L.push("| Metric | Count |");
  L.push("| --- | ---: |");
  L.push(`| Report files (docs/reports, recursive) | ${c.reportFilesTotal} |`);
  L.push(`| Top-level reports (classified) | ${c.topLevelReports} |`);
  L.push(`| Nested reports | ${c.nestedReports} |`);
  L.push(`| Assets | ${c.assets} |`);
  L.push(`| Orphaned assets (referenced by no markdown) | ${c.orphanedAssets} |`);
  L.push(`| Bytes | ${c.bytes} |`);
  L.push("");
  L.push("## Classification by category");
  L.push("");
  L.push("| Category | Reports |");
  L.push("| --- | ---: |");
  for (const [k, v] of Object.entries(byCategory).sort()) L.push(`| ${k} | ${v} |`);
  L.push("");
  L.push("## Classification states & era");
  L.push("");
  L.push("| State | Reports | | Era | Reports |");
  L.push("| --- | ---: | --- | --- | ---: |");
  const stateEntries = Object.entries(byClassification);
  const eraEntries = Object.entries(byEra);
  const rows = Math.max(stateEntries.length, eraEntries.length);
  for (let i = 0; i < rows; i++) {
    const s = stateEntries[i] ? `${stateEntries[i][0]} | ${stateEntries[i][1]}` : " | ";
    const e = eraEntries[i] ? `${eraEntries[i][0]} | ${eraEntries[i][1]}` : " | ";
    L.push(`| ${s} | | ${e} |`);
  }
  L.push("");
  L.push("## Reconciliation vs 01A historical baseline");
  L.push("");
  L.push("| Check | Current | 01A baseline | Result |");
  L.push("| --- | ---: | ---: | --- |");
  const b = index.historicalBaseline;
  const r = index.reconciliation;
  const rows2 = [
    ["Missing report references", r.missingReports.length, b.missingReports.length, "historical exception (listed below)"],
    ["Unreferenced reports", r.unreferencedCount, b.unreferencedReports, r.unreferencedCount === b.unreferencedReports ? "unchanged" : "delta"],
    ["Orphaned assets", c.orphanedAssets, b.orphanAssets, c.orphanedAssets === b.orphanAssets ? "unchanged" : "delta"],
    ["Duplicate report content", r.duplicates.length, b.duplicates, r.duplicates.length === b.duplicates ? "unchanged" : "REGRESSION"],
    ["Broken documentation links", index.linkCheck.broken.length, Object.values(b.brokenLinks).reduce((x, y) => x + y, 0), "historical exceptions (by class below)"],
    ["Unresolved SHA tokens", r.shaTokenClasses.unresolved.length, b.unresolvedShaTokens.length, "historical exception (listed below)"],
    ["Top-level reports", c.topLevelReports, b.classifiedReports, `live count; baseline ${b.classifiedReports} is historical evidence only`],
  ];
  for (const row of rows2) L.push(`| ${row[0]} | ${row[1]} | ${row[2]} | ${row[3]} |`);
  L.push("");
  L.push("### Missing report references (historical, 01A)");
  L.push("");
  for (const m of r.missingReports) L.push(`- \`${m.path}\` — ${m.evidence}`);
  L.push("");
  L.push("### Unresolved SHA tokens (historical, 01A)");
  L.push("");
  for (const s of r.shaTokenClasses.unresolved) L.push(`- \`${s.token}\` — ${s.context}`);
  L.push("");
  L.push("### Broken links by class");
  L.push("");
  L.push("| Class | Current | 01A baseline |");
  L.push("| --- | ---: | ---: |");
  const classCounts = {};
  for (const bk of index.linkCheck.broken) classCounts[bk.class] = (classCounts[bk.class] || 0) + 1;
  for (const cls of LINK_CLASSES) L.push(`| ${cls} | ${classCounts[cls] || 0} | ${b.brokenLinks[cls] || 0} |`);
  L.push("");
  L.push("## Validation");
  L.push("");
  L.push(`- Status: **${index.validation.status.toUpperCase()}**`);
  L.push(`- Regressions (must be empty): ${index.validation.regressions.length}`);
  for (const g of index.validation.regressions) L.push(`  - ${g}`);
  L.push(`- Historical exceptions acknowledged: ${index.validation.historicalExceptions.length}`);
  L.push(`- Resolved since 01A baseline: ${index.validation.resolvedSinceBaseline.length}`);
  for (const x of index.validation.resolvedSinceBaseline) L.push(`  - ${x}`);
  L.push(`- Unclassified reports (need reliable evidence): ${index.validation.unclassified.length}`);
  for (const p of index.validation.unclassified) L.push(`  - ${p}`);
  L.push(`- Accounted reports from release-management tasks: ${index.validation.accountedReportsPresent.length}`);
  for (const p of index.validation.accountedReportsPresent) L.push(`  - ${p}`);
  L.push("");
  L.push("## Source files");
  L.push("");
  L.push("- Machine-readable index: `docs/release-management/REPORT_INDEX.json`");
  L.push("- Module usage: `docs/release-management/README.md`");
  L.push("- Module design & plan: `docs/release-management/IMPLEMENTATION_PLAN.md`");
  L.push("- Generator: `scripts/release-management/`");
  L.push("- 01A baseline evidence: `docs/reports/JM-RELEASE-MANAGEMENT-01A-EXECUTION_LOG.md`");
  L.push("");
  return L.join("\n");
}
