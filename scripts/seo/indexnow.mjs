#!/usr/bin/env node
// JM-SEO-MULTI-ENGINE-INDEXING-01 — IndexNow preparation.
//
// Default is a dry run. Live submission requires the explicit `--submit` flag
// and the canonical production host. Only public, indexable pages are accepted;
// preview and alternative Vercel hosts are rejected. Submission success is not
// indexing success: the search engine decides if/when a URL is indexed.

import { closeSync, constants, openSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import {
  PUBLIC_INDEXABLE_ROUTES,
  SITE_HOST,
  SITE_ORIGIN,
  getCampaignAssetRouteMap,
  getApprovedCampaignRoutes,
  getPublicIndexableRoutes,
} from "./public-routes.mjs";

export { PUBLIC_INDEXABLE_ROUTES, SITE_HOST, SITE_ORIGIN };
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const HTTP_STATUS_MIN = 100;
const HTTP_STATUS_MAX = 599;

function validateHttpStatus(value) {
  const status = Number(value);
  if (!Number.isInteger(status) || status < HTTP_STATUS_MIN || status > HTTP_STATUS_MAX) {
    throw new Error("IndexNow returned an invalid HTTP status");
  }
  return status;
}

function classifyHttpStatus(status) {
  if (status === 200) return "accepted";
  if (status === 202) return "processing";
  return "not_accepted";
}

const LEGAL_ROUTES = ["/datenschutz", "/impressum", "/datenschutzprinzipien"];

export function canonicalUrl(route) {
  return `${SITE_ORIGIN}${route}`;
}

/** Exact canonical production host, not a prefix/subdomain match. */
export function isCanonicalProductionHost(value) {
  let url;
  try {
    url = new URL(String(value));
  } catch {
    return false;
  }
  return (
    url.protocol === "https:" &&
    url.hostname === SITE_HOST &&
    (url.port === "" || url.port === "443") &&
    (url.pathname === "/" || url.pathname === "") &&
    !url.search &&
    !url.hash &&
    !url.username &&
    !url.password
  );
}

export function isPublicIndexableUrl(value, routes = PUBLIC_INDEXABLE_ROUTES) {
  let url;
  try {
    url = new URL(String(value));
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  // Exact canonical string only: reject uppercase hosts, explicit :443 and
  // percent-encoded traversal that WHATWG otherwise normalizes to an allowed path.
  if (url.href !== String(value)) return false;
  if (url.hostname !== SITE_HOST) return false;
  if (url.search || url.hash) return false;
  const pathname = url.pathname;
  if (pathname.length > 1 && pathname.endsWith("/")) return false;
  return routes.includes(pathname);
}

/**
 * Maps changed repository files to the public pages they can affect.
 * Private routes and technical files deliberately produce no URL.
 * Campaign routes are only mapped after all gates + release approval make
 * them publicly eligible; drafts produce no IndexNow URL.
 */
export function mapChangedFilesToUrls(files, { routesRegistry = null } = {}) {
  const urls = new Set();
  const approvedCampaignRoutes = getApprovedCampaignRoutes(routesRegistry || undefined);
  const campaignAssetMap = getCampaignAssetRouteMap(routesRegistry || undefined);
  for (const raw of files) {
    const file = String(raw).trim().replace(/^\.\//, "");
    if (!file) continue;
    // Fail closed on path-like input from a changed-file list. URL
    // normalization would otherwise turn "a/../b" into an allowlisted route.
    if (isAbsolute(file) || file.split("/").some((segment) => segment === "" || segment === "." || segment === "..")) {
      throw new Error(`refusing unsafe changed-file path: ${file}`);
    }
    if (file === "index.html" || file === "vite.config.ts") {
      urls.add(canonicalUrl("/"));
      continue;
    }
    if (file === "src/App.tsx" || file === "src/main.tsx" || file === "src/i18n.tsx") {
      urls.add(canonicalUrl("/"));
      continue;
    }
    if (file === "src/styles.css" || file === "src/landingpage2.css") {
      urls.add(canonicalUrl("/"));
      continue;
    }
    if (
      file.startsWith("src/components/LandingPage2") ||
      file.startsWith("src/components/Hero") ||
      file.startsWith("src/components/Navbar") ||
      file.startsWith("src/components/Footer")
    ) {
      urls.add(canonicalUrl("/"));
      continue;
    }
    if (file.startsWith("public/legal/")) {
      for (const route of LEGAL_ROUTES) urls.add(canonicalUrl(route));
      continue;
    }
    if (file.startsWith("public/ki-jobsuche/")) {
      urls.add(canonicalUrl("/ki-jobsuche"));
      continue;
    }
    if (file.startsWith("public/job-matching/")) {
      urls.add(canonicalUrl("/job-matching"));
      continue;
    }
    if (file.startsWith("public/bewerbungsverwaltung/")) {
      urls.add(canonicalUrl("/bewerbungsverwaltung"));
      continue;
    }
    if (file.startsWith("public/lebenslauf-analyse/")) {
      urls.add(canonicalUrl("/lebenslauf-analyse"));
      continue;
    }
    if (file.startsWith("public/ats-analyse/")) {
      urls.add(canonicalUrl("/ats-analyse"));
      continue;
    }
    if (file.startsWith("public/berufsfelder/") || file.startsWith("public/regionen/")) {
      const parts = file.split("/");
      if (parts.length >= 3 && parts[2]) {
        urls.add(canonicalUrl(`/${parts[1]}/${parts[2]}`));
      }
      continue;
    }
    if (file === "public/product-pages.css") {
      const shared = PUBLIC_INDEXABLE_ROUTES.filter((route) =>
        route.startsWith("/berufsfelder/") ||
        route.startsWith("/regionen/") ||
        ["/ki-jobsuche", "/job-matching", "/bewerbungsverwaltung", "/lebenslauf-analyse", "/ats-analyse"].includes(route)
      );
      for (const route of shared) urls.add(canonicalUrl(route));
      continue;
    }
    // Campaign pages: only approved/eligible routes; unapproved drafts map to nothing.
    if (file === "public/campaign/campaign.css") {
      for (const route of approvedCampaignRoutes) urls.add(canonicalUrl(route.path));
      continue;
    }
    if (file.startsWith("public/campaign-assets/")) {
      const parts = file.split("/");
      const folder = parts[2] || "";
      const language = parts[3] || "";
      for (const entry of campaignAssetMap) {
        if (entry.assetFolder && entry.assetFolder === folder && entry.language === language) {
          urls.add(canonicalUrl(entry.path));
        }
      }
      continue;
    }
    if (file.startsWith("public/wehe-du-benutzt-es/") || file.startsWith("public/en/wehe-du-benutzt-es/")) {
      const matched = [...approvedCampaignRoutes]
        .sort((a, b) => b.path.length - a.path.length)
        .find((route) => file === `public${route.path}/index.html` || file.startsWith(`public${route.path}/`));
      if (matched) urls.add(canonicalUrl(matched.path));
      continue;
    }
    if (file.startsWith("public/images/") || /^public\/[^/]+\.(webp|png|jpg|jpeg|svg|css|js)$/.test(file)) {
      urls.add(canonicalUrl("/"));
      continue;
    }
    if (file.startsWith("public/datenschutz/")) urls.add(canonicalUrl("/datenschutz"));
    else if (file.startsWith("public/impressum/")) urls.add(canonicalUrl("/impressum"));
    else if (file.startsWith("public/datenschutzprinzipien/")) {
      urls.add(canonicalUrl("/datenschutzprinzipien"));
    }
  }
  return [...urls].sort();
}

export function loadIndexNowKey(root = process.cwd()) {
  const publicDir = resolve(root, "public");
  const candidates = readdirSync(publicDir).filter((name) => /^[a-f0-9]{32}\.txt$/i.test(name));
  if (candidates.length !== 1) {
    throw new Error(
      `expected exactly one IndexNow key file public/<32-hex>.txt, found ${candidates.length}`
    );
  }
  const file = candidates[0];
  const key = readFileSync(resolve(publicDir, file), "utf8").trim();
  if (!/^[a-f0-9]{32}$/i.test(key)) throw new Error("IndexNow key is not 32 hex characters");
  if (`${key}.txt` !== file) throw new Error("IndexNow key file name does not match its content");
  return { key, keyFile: `public/${file}`, keyLocation: `${SITE_ORIGIN}/${file}` };
}

export function buildPayload(keyInfo, urls, routes = PUBLIC_INDEXABLE_ROUTES) {
  if (!Array.isArray(urls) || urls.some((url) => !isPublicIndexableUrl(url, routes))) {
    throw new Error("refusing non-canonical or non-public URL in payload");
  }
  return {
    host: SITE_HOST,
    key: keyInfo.key,
    keyLocation: keyInfo.keyLocation,
    urlList: urls,
  };
}

/**
 * Persists only a fixed, non-network-derived result schema. The raw HTTP status
 * is validated at the network boundary and classified into a fixed status; the
 * file never receives arbitrary response headers or bodies.
 */
export function buildResultFile(result, routes = PUBLIC_INDEXABLE_ROUTES) {
  const urls = Array.isArray(result.urls) ? result.urls : [];
  if (urls.some((url) => !isPublicIndexableUrl(url, routes))) {
    throw new Error("refusing to persist a non-public URL");
  }
  const status = result.statusClass === "processing" ? 202 : result.statusClass === "accepted" ? 200 : 0;
  return {
    submitted: result.submitted === true,
    accepted: result.accepted === true,
    status,
    urls: [...new Set(urls)].sort(),
    indexingStatus: "not verified",
  };
}

export function writeResultFile(root, resultFile, result, routes = PUBLIC_INDEXABLE_ROUTES) {
  if (!resultFile) return null;
  if (typeof resultFile !== "string" || !resultFile.trim() || resultFile.includes("\0") || isAbsolute(resultFile)) {
    throw new Error("result-file must be a relative path inside the repository root");
  }
  const rootReal = realpathSync(root);
  const candidate = resolve(rootReal, resultFile);
  if (dirname(candidate) !== rootReal) {
    throw new Error("result-file must be directly inside the repository root");
  }
  const name = candidate.slice(rootReal.length + sep.length);
  if (!/^[A-Za-z0-9._-]{1,128}$/.test(name)) {
    throw new Error("result-file name contains unsupported characters");
  }
  if (typeof constants.O_NOFOLLOW !== "number") {
    throw new Error("result-file writes require O_NOFOLLOW support");
  }
  // Atomic open with O_NOFOLLOW avoids a check-then-open symlink race.
  let fd;
  try {
    fd = openSync(candidate, constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_NOFOLLOW, 0o600);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ELOOP") {
      throw new Error("result-file must not be a symbolic link");
    }
    throw error;
  }
  try {
    writeFileSync(fd, `${JSON.stringify(buildResultFile(result, routes), null, 2)}\n`, "utf8");
  } finally {
    closeSync(fd);
  }
  return candidate;
}

export async function runIndexNow({
  changedFiles = [],
  urls = [],
  allPublic = false,
  submit = false,
  fetchImpl = globalThis.fetch,
  root = process.cwd(),
  log = console.log,
  routesRegistry = null,
} = {}) {
  const indexableRoutes = getPublicIndexableRoutes(routesRegistry || undefined);
  const explicit = urls.map((value) => {
    if (!isPublicIndexableUrl(value, indexableRoutes)) {
      throw new Error(`refusing non-canonical or non-public URL: ${value}`);
    }
    return value;
  });
  const initial = allPublic ? indexableRoutes.map(canonicalUrl) : [];
  const mapped = mapChangedFilesToUrls(changedFiles, { routesRegistry });
  for (const url of mapped) {
    if (!isPublicIndexableUrl(url, indexableRoutes)) {
      throw new Error(`refusing non-canonical or non-public URL: ${url}`);
    }
  }
  const all = [...new Set([...explicit, ...initial, ...mapped])].sort();

  if (all.length === 0) {
    log("IndexNow: no changed public indexable URLs; nothing to submit.");
    return { urls: [], submitted: false, status: null, accepted: false };
  }

  const keyInfo = loadIndexNowKey(root);
  const payload = buildPayload(keyInfo, all, indexableRoutes);

  if (!submit) {
    log(`IndexNow dry-run: ${all.length} URL(s); no network request.`);
    for (const url of all) log(`- ${url}`);
    log(`Key location: ${keyInfo.keyLocation}`);
    log("Submission: skipped (dry-run). Indexing status: not verified.");
    return { urls: all, submitted: false, status: null, accepted: false, payload };
  }

  const response = await fetchImpl(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });
  const status = validateHttpStatus(response.status);
  const statusClass = classifyHttpStatus(status);
  const accepted = statusClass !== "not_accepted";
  const statusLabel =
    status === 200
      ? "HTTP 200: accepted"
      : status === 202
        ? "HTTP 202: accepted for processing"
        : `HTTP ${status}: failed`;
  log(`IndexNow submission: ${statusLabel}`);
  for (const url of all) log(`- ${url}`);
  log("Indexing status: not verified; check Bing Webmaster / Search Console separately.");
  return { urls: all, submitted: true, status, statusClass, accepted, payload };
}

export function parseArgs(argv) {
  const opts = { changedFiles: [], urls: [], submit: false, json: false, resultFile: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--submit") opts.submit = true;
    else if (arg === "--all-public") opts.allPublic = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--result-file") {
      const file = argv[++i];
      if (!file) throw new Error("--result-file requires a path");
      opts.resultFile = file;
    }
    else if (arg === "--changed-file") {
      const file = argv[++i];
      if (!file) throw new Error("--changed-file requires a path");
      opts.changedFiles.push(
        ...readFileSync(resolve(process.cwd(), file), "utf8")
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
      );
    } else if (arg === "--url") {
      const url = argv[++i];
      if (!url) throw new Error("--url requires a value");
      opts.urls.push(url);
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      "Usage: node scripts/seo/indexnow.mjs [--changed-file <path>] [--url <canonical-url>] [--all-public] [--submit] [--json] [--result-file <path>]"
    );
    return 0;
  }
  try {
    const result = await runIndexNow({
      changedFiles: opts.changedFiles,
      urls: opts.urls,
      allPublic: opts.allPublic,
      submit: opts.submit,
    });
    if (opts.resultFile) writeResultFile(process.cwd(), opts.resultFile, result);
    if (opts.json) console.log(JSON.stringify(result, null, 2));
    return result.submitted && !result.accepted ? 1 : 0;
  } catch (error) {
    console.error(`IndexNow: ${error.message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((code) => process.exit(code));
}
