// Reference & link integrity checks (JM-REL-01C).
// Reuses index-core scanners (collectMarkdownFiles, scanLinks, parseAuditlog,
// prFacts) — no duplicated link extraction. Read-only: filesystem and git are
// only inspected, never modified. Network access happens exclusively through
// verifyExternal() when the CLI is invoked with --external.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname, basename, relative } from "node:path";
import { execSync } from "node:child_process";
import {
  collectMarkdownFiles, scanLinks, parseAuditlog, prFacts, AUDITLOG,
} from "./index-core.mjs";
import { exceptionFor, FOREIGN_REPOSITORIES } from "./refexceptions.mjs";

export const OUR_REPO = "maynowak/mays-jobsearch";

const relPath = (root, p) => relative(root, p).split("\\").join("/");

function gitOk(root, args) {
  try {
    execSync(`git ${args}`, { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
    return true;
  } catch {
    return false;
  }
}

/* --------------------------------------------------- path & asset mentions */

function addTo(map, key, source) {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(source);
}

// Backtick/path mentions of reports and assets across all scanned markdown.
export function scanMentions(root, files = collectMarkdownFiles(root)) {
  const pathMentions = new Map();
  const assetMentions = new Map();
  for (const f of files) {
    const file = relPath(root, f);
    let text;
    try { text = readFileSync(f, "utf8"); } catch { continue; }
    for (const m of text.matchAll(/\b((?:docs\/)?reports\/[A-Za-z0-9._\-/]+\.md)\b/g)) {
      const p = m[1].startsWith("docs/") ? m[1] : `docs/${m[1]}`;
      addTo(pathMentions, p, file);
    }
    for (const m of text.matchAll(/docs\/reports\/assets\/[A-Za-z0-9._\-/]+|\]\((?:\.\/)?(assets\/[^)\s]+)\)/g)) {
      const p = m[1] ? `docs/reports/${m[1]}` : m[0];
      addTo(assetMentions, p, file);
    }
  }
  const sortMap = (m) => new Map([...m.entries()].sort());
  return { pathMentions: sortMap(pathMentions), assetMentions: sortMap(assetMentions) };
}

// Fuzzy candidate files for a missing target — used to label findings as
// "ambiguous" instead of plain missing.
export function missingCandidates(root, path) {
  const dirRel = dirname(path);
  const stem = basename(path).replace(/\.md$/i, "");
  const dirAbs = join(root, dirRel);
  if (!existsSync(dirAbs)) return [];
  let entries;
  try { entries = readdirSync(dirAbs); } catch { return []; }
  const low = stem.toLowerCase();
  const prefix = low.slice(0, Math.min(14, low.length));
  const tokens = stem.split(/[-_.]/).filter((t) => t.length >= 3);
  const out = [];
  for (const e of entries) {
    const el = e.toLowerCase();
    if (el === low) continue;
    if (prefix.length >= 10 && el.startsWith(prefix)) { out.push(`${dirRel}/${e}`); continue; }
    const et = e.split(/[-_.]/);
    const common = tokens.filter((t) => et.some((x) => x.toLowerCase() === t.toLowerCase()));
    if (tokens.length >= 3 && common.length >= 3) out.push(`${dirRel}/${e}`);
  }
  return [...new Set(out)].sort().slice(0, 5);
}

/* ------------------------------------------------------------------ anchors */

export function githubSlug(heading) {
  return heading
    .replace(/[`*_]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-");
}

export function collectAnchorSet(mdText) {
  const anchors = new Set();
  const counts = new Map();
  for (const line of mdText.split("\n")) {
    const m = line.match(/^#{1,6}\s+(.+)$/);
    if (!m) continue;
    let slug = githubSlug(m[1]);
    if (!slug) continue;
    const n = counts.get(slug) || 0;
    counts.set(slug, n + 1);
    if (n > 0) slug = `${slug}-${n}`;
    anchors.add(slug);
  }
  return anchors;
}

export function missingAnchors(root, scanned = scanLinks(root)) {
  const issues = [];
  const anchorCache = new Map();
  for (const l of scanned) {
    if (l.kind !== "local-ok" || !l.anchor || !l.target || !l.target.endsWith(".md")) continue;
    if (!anchorCache.has(l.target)) {
      let text = "";
      try { text = readFileSync(l.target, "utf8"); } catch { /* unreadable -> no anchors */ }
      anchorCache.set(l.target, collectAnchorSet(text));
    }
    let wanted = l.anchor;
    try { wanted = decodeURIComponent(l.anchor); } catch { /* keep raw */ }
    if (!anchorCache.get(l.target).has(wanted)) {
      issues.push({ file: l.file, link: l.link, target: relPath(root, l.target), anchor: wanted });
    }
  }
  return issues;
}

/* ------------------------------------------------------- github references */

export function scanGithubRefs(root, files = collectMarkdownFiles(root)) {
  const refs = new Map();
  const re = /\b(?:https?:\/\/)?github\.com\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)((?:\/[^\s)\]"'<>`]*)?)/g;
  for (const f of files) {
    const file = relPath(root, f);
    let text;
    try { text = readFileSync(f, "utf8"); } catch { continue; }
    for (const m of text.matchAll(re)) {
      const url = m[0].replace(/[.,;:]+$/, "");
      const owner = m[1];
      const repo = m[2];
      const rest = (m[3] || "").replace(/[.,;:]+$/, "");
      let type = "other";
      let number = null;
      let ref = null;
      let path = null;
      const pm = rest.match(/^\/(pull|issues)\/(\d+)/);
      const bm = rest.match(/^\/(blob|tree)\/([^/]+)(\/.*)?$/);
      if (pm) {
        type = pm[1] === "pull" ? "pull" : "issue";
        number = Number(pm[2]);
      } else if (bm) {
        type = bm[1] === "blob" ? "blob" : "tree";
        ref = bm[2];
        path = (bm[3] || "").replace(/^\//, "").split("#")[0];
      }
      const key = `${owner}/${repo}`;
      if (!refs.has(key)) refs.set(key, { owner, repo, entries: new Map() });
      const repoEntry = refs.get(key);
      if (!repoEntry.entries.has(url)) {
        repoEntry.entries.set(url, { url, type, number, ref, path, sources: new Set() });
      }
      repoEntry.entries.get(url).sources.add(file);
    }
  }
  return [...refs.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([repoKey, v]) => ({
      repoKey,
      entries: [...v.entries.values()]
        .sort((a, b) => a.url.localeCompare(b.url))
        .map((e) => ({ ...e, sources: [...e.sources].sort() })),
    }));
}

function gitRefExists(root, ref) {
  if (!/^[A-Za-z0-9._/-]+$/.test(ref)) return null; // invalid ref syntax -> unverifiable
  return gitOk(root, `rev-parse --verify -q "${ref}^{commit}"`);
}

function gitPathExists(root, ref, path) {
  if (!/^[A-Za-z0-9._/-]+$/.test(ref) || !/^[A-Za-z0-9._/-]+$/.test(path)) return null;
  return gitOk(root, `cat-file -e "${ref}:${path}"`);
}

/* --------------------------------------------------------------- external */

// Optional network verification. Distinguishes:
//   missing      -> server answered 404/410 (genuinely missing target)
//   unreachable  -> network failure (DNS/timeout/connection) — NOT a missing target
//   errors       -> server answered 5xx
//   excluded     -> repositories behind the RIS boundary (never fetched)
export async function verifyExternal(urls, { excludeRepos = FOREIGN_REPOSITORIES, timeoutMs = 8000, fetchImpl = globalThis.fetch } = {}) {
  const out = { checked: [], ok: [], missing: [], unreachable: [], errors: [], excluded: [] };
  for (const url of urls) {
    if ([...excludeRepos].some((r) => url.includes(`github.com/${r}/`))) {
      out.excluded.push(url);
      continue;
    }
    const headers = { "user-agent": "mays-release-management-linkcheck" };
    try {
      let res = await fetchImpl(url, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(timeoutMs), headers });
      if (res.status === 405 || res.status === 501) {
        res = await fetchImpl(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(timeoutMs), headers });
      }
      out.checked.push(url);
      if (res.status === 404 || res.status === 410) out.missing.push({ url, status: res.status });
      else if (res.status >= 500) out.errors.push({ url, status: res.status });
      else out.ok.push({ url, status: res.status });
    } catch (e) {
      out.checked.push(url);
      const reason = (e && (e.cause?.code || e.name)) || "error";
      out.unreachable.push({ url, reason });
    }
  }
  return out;
}

export function uniqueExternalUrls(root, files = collectMarkdownFiles(root)) {
  const urls = new Set();
  for (const l of scanLinks(root)) {
    if (l.kind === "external" && /^https?:\/\//.test(l.link)) urls.add(l.link);
  }
  for (const repo of scanGithubRefs(root, files)) {
    for (const e of repo.entries) {
      if (!/^https?:\/\//.test(e.url)) urls.add(`https://${e.url}`);
    }
  }
  return [...urls].sort();
}

/* ------------------------------------------------------ main classification */

export function buildReferenceReport(root, { index }) {
  const findings = [];
  const historical = [];
  const info = [];
  const files = collectMarkdownFiles(root);
  const scanned = scanLinks(root);

  // 1) Markdown links vs the stored historical set (REPORT_INDEX.json).
  const storedBroken = new Set(((index.linkCheck || {}).broken || []).map((b) => `${b.file}|${b.link}`));
  const freshBroken = new Set();
  let brokenCount = 0;
  for (const l of scanned) {
    if (l.kind !== "local-broken") continue;
    brokenCount++;
    const key = `${l.file}|${l.link}`;
    freshBroken.add(key);
    if (!storedBroken.has(key)) findings.push(`new broken documentation link: ${key}`);
  }
  const historicalBroken = [...storedBroken].filter((k) => freshBroken.has(k)).length;
  const resolvedBroken = [...storedBroken].filter((k) => !freshBroken.has(k));
  historical.push(`broken documentation links (stored in REPORT_INDEX / 01A baseline): ${historicalBroken}`);
  for (const k of resolvedBroken) info.push(`broken link resolved since index store: ${k}`);

  // 2) Auditlog-to-report references.
  const audit = parseAuditlog(readFileSync(join(root, AUDITLOG), "utf8"));
  const storedMissing = new Set(((index.reconciliation || {}).missingReports || []).map((m) => m.path));
  const handledMissing = new Set();
  const refPaths = new Set([...audit.refs.keys(), ...audit.linkTargets]);
  let auditRefs = refPaths.size;
  let auditMissing = 0;
  for (const p of [...refPaths].sort()) {
    if (existsSync(join(root, p))) continue;
    auditMissing++;
    handledMissing.add(p);
    if (storedMissing.has(p)) historical.push(`missing auditlog report reference (historical): ${p}`);
    else findings.push(`new missing auditlog report reference: ${p}`);
  }

  // 3) Report-to-report path mentions.
  const { pathMentions, assetMentions } = scanMentions(root, files);
  let pathChecked = 0;
  let pathMissing = 0;
  for (const [p, sources] of pathMentions) {
    pathChecked++;
    if (existsSync(join(root, p))) continue;
    pathMissing++;
    if (handledMissing.has(p)) continue;
    handledMissing.add(p);
    const sourceList = [...sources].sort().join(", ");
    const exc = exceptionFor(p);
    if (storedMissing.has(p)) {
      historical.push(`missing report reference (historical baseline): ${p} — sources: ${sourceList}`);
    } else if (exc) {
      historical.push(`missing report reference (${exc.type}): ${p} — ${exc.evidence}`);
    } else {
      const cands = missingCandidates(root, p);
      findings.push(
        `missing report reference: ${p} — sources: ${sourceList}` +
          (cands.length ? `; ambiguous, candidates: ${cands.join(", ")}` : "")
      );
    }
  }

  // 4) Report-to-asset mentions.
  let assetChecked = 0;
  let assetMissing = 0;
  for (const [p, sources] of assetMentions) {
    assetChecked++;
    if (existsSync(join(root, p))) continue;
    assetMissing++;
    const sourceList = [...sources].sort().join(", ");
    const exc = exceptionFor(p);
    if (exc) historical.push(`missing asset reference (${exc.type}): ${p} — ${exc.evidence}`);
    else findings.push(`missing asset reference: ${p} — sources: ${sourceList}`);
  }

  // 5) Anchors on resolvable local links.
  const anchorIssues = missingAnchors(root, scanned);
  for (const a of anchorIssues) {
    findings.push(`missing anchor: ${a.file} -> ${a.target}#${a.anchor}`);
  }

  // 6) GitHub repository references (local verification only).
  const { mergeCommitPrs, mentionedInMain } = prFacts(root);
  const knownPrs = new Set([...mergeCommitPrs, ...mentionedInMain]);
  const ghRefs = scanGithubRefs(root, files);
  let prVerified = 0;
  let prUnverifiable = 0;
  let blobVerified = 0;
  let blobMissing = 0;
  let blobUnverifiable = 0;
  const foreignRepos = new Set();
  for (const repo of ghRefs) {
    if (repo.repoKey === OUR_REPO) {
      for (const e of repo.entries) {
        if (e.type === "pull") {
          if (knownPrs.has(e.number)) prVerified++;
          else { prUnverifiable++; info.push(`PR link not verifiable locally (open/other-branch): ${e.url}`); }
        } else if (e.type === "issue") {
          prUnverifiable++;
          info.push(`issue link not verifiable locally: ${e.url}`);
        } else if ((e.type === "blob" || e.type === "tree") && e.ref && e.path) {
          const refOk = gitRefExists(root, e.ref);
          if (refOk === null) { blobUnverifiable++; info.push(`github ref not verifiable: ${e.url}`); continue; }
          if (!refOk) { blobUnverifiable++; info.push(`github ref unknown locally: ${e.url}`); continue; }
          const pathOk = gitPathExists(root, e.ref, e.path);
          if (pathOk === null) { blobUnverifiable++; info.push(`github path not verifiable: ${e.url}`); continue; }
          if (pathOk) blobVerified++;
          else { blobMissing++; findings.push(`github blob path missing on ${e.ref}: ${e.path} (${e.url})`); }
        }
      }
    } else {
      foreignRepos.add(repo.repoKey);
      info.push(`foreign repository reference (not fetched here): ${repo.repoKey}`);
    }
  }

  return {
    stats: {
      markdownFiles: files.length,
      links: scanned.length,
      localLinks: scanned.filter((l) => l.kind === "local-ok" || l.kind === "local-broken").length,
      externalLinks: scanned.filter((l) => l.kind === "external").length,
      broken: brokenCount,
      auditRefs,
      auditMissing,
      pathMentions: pathChecked,
      pathMentionsMissing: pathMissing,
      assetMentions: assetChecked,
      assetMentionsMissing: assetMissing,
      anchorsChecked: scanned.filter((l) => l.kind === "local-ok" && l.anchor && l.target && l.target.endsWith(".md")).length,
      anchorsMissing: anchorIssues.length,
      prVerified,
      prUnverifiable,
      blobVerified,
      blobMissing,
      blobUnverifiable,
      foreignRepos: [...foreignRepos].sort(),
    },
    findings,
    historical,
    info,
    foreignRepositories: FOREIGN_REPOSITORIES,
  };
}
