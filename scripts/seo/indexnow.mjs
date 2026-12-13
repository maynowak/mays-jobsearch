#!/usr/bin/env node
// JM-SEO-MULTI-ENGINE-INDEXING-01 — IndexNow preparation.
//
// Default is a dry run. Live submission requires the explicit `--submit` flag
// and the canonical production host. Only public, indexable pages are accepted;
// preview and alternative Vercel hosts are rejected. Submission success is not
// indexing success: the search engine decides if/when a URL is indexed.

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const SITE_HOST = "www.mays-job-matcher.app";
export const SITE_ORIGIN = `https://${SITE_HOST}`;
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

export const PUBLIC_INDEXABLE_ROUTES = [
  "/",
  "/ki-jobsuche",
  "/job-matching",
  "/bewerbungsverwaltung",
  "/lebenslauf-analyse",
  "/ats-analyse",
  "/berufsfelder/softwareentwicklung",
  "/berufsfelder/cloud-engineering",
  "/berufsfelder/it-administration",
  "/berufsfelder/devops",
  "/berufsfelder/it-security",
  "/berufsfelder/it-oeffentlicher-dienst",
  "/regionen/frankfurt-am-main",
  "/regionen/darmstadt",
  "/regionen/rhein-main",
  "/regionen/mainz",
  "/datenschutz",
  "/impressum",
  "/datenschutzprinzipien",
];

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

export function isPublicIndexableUrl(value) {
  let url;
  try {
    url = new URL(String(value));
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  if (url.hostname !== SITE_HOST) return false;
  if (url.search || url.hash) return false;
  const pathname = url.pathname;
  if (pathname.length > 1 && pathname.endsWith("/")) return false;
  return PUBLIC_INDEXABLE_ROUTES.includes(pathname);
}

/**
 * Maps changed repository files to the public pages they can affect.
 * Private routes and technical files deliberately produce no URL.
 */
export function mapChangedFilesToUrls(files) {
  const urls = new Set();
  for (const raw of files) {
    const file = String(raw).trim().replace(/^\.\//, "");
    if (!file) continue;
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

export function buildPayload(keyInfo, urls) {
  return {
    host: SITE_HOST,
    key: keyInfo.key,
    keyLocation: keyInfo.keyLocation,
    urlList: urls,
  };
}

export async function runIndexNow({
  changedFiles = [],
  urls = [],
  allPublic = false,
  submit = false,
  fetchImpl = globalThis.fetch,
  root = process.cwd(),
  log = console.log,
} = {}) {
  const explicit = urls.map((value) => {
    if (!isPublicIndexableUrl(value)) {
      throw new Error(`refusing non-canonical or non-public URL: ${value}`);
    }
    return value;
  });
  const initial = allPublic ? PUBLIC_INDEXABLE_ROUTES.map(canonicalUrl) : [];
  const all = [...new Set([...explicit, ...initial, ...mapChangedFilesToUrls(changedFiles)])].sort();

  if (all.length === 0) {
    log("IndexNow: no changed public indexable URLs; nothing to submit.");
    return { urls: [], submitted: false, status: null, accepted: false };
  }

  const keyInfo = loadIndexNowKey(root);
  const payload = buildPayload(keyInfo, all);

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
  const accepted = response.status === 200 || response.status === 202;
  const statusLabel =
    response.status === 200
      ? "HTTP 200: accepted"
      : response.status === 202
        ? "HTTP 202: accepted for processing"
        : `HTTP ${response.status}: failed`;
  log(`IndexNow submission: ${statusLabel}`);
  for (const url of all) log(`- ${url}`);
  log("Indexing status: not verified; check Bing Webmaster / Search Console separately.");
  return { urls: all, submitted: true, status: response.status, accepted, payload };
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
    if (opts.resultFile) {
      writeFileSync(
        resolve(process.cwd(), opts.resultFile),
        JSON.stringify({
          submitted: result.submitted,
          accepted: result.accepted,
          status: result.status,
          urls: result.urls,
          indexingStatus: "not verified",
        }, null, 2) + "\n",
        "utf8"
      );
    }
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
