#!/usr/bin/env node
// JM-SEO-MULTI-ENGINE-INDEXING-02 — production validation before IndexNow.
//
// Validates the canonical production host exactly, the deployed build SHA, the
// canonical landing metadata, the public IndexNow key file and the sitemap.
// Fails closed; never falls back to a preview or alternative host.

import { pathToFileURL } from "node:url";
import {
  PUBLIC_INDEXABLE_ROUTES,
  SITE_ORIGIN,
  canonicalUrl,
  isCanonicalProductionHost,
  loadIndexNowKey,
} from "./indexnow.mjs";

const PRIVATE_PATHS = [
  "/profil",
  "/search",
  "/cv-builder/workspace",
  "/auth/",
  "/anmelden",
  "/registrieren",
  "/email-bestaetigen",
  "/landingspage2",
  "/app.html",
  "/dev/",
];

export async function validateProduction({
  url = `${SITE_ORIGIN}/`,
  sha,
  fetchImpl = globalThis.fetch,
  root = process.cwd(),
} = {}) {
  if (!isCanonicalProductionHost(url)) {
    throw new Error(`not the exact canonical production host: ${url}`);
  }

  const home = await fetchImpl(url);
  if (home.status !== 200) throw new Error(`landing returned HTTP ${home.status}`);
  const html = await home.text();
  if (!html.includes(`rel="canonical" href="${SITE_ORIGIN}/"`)) {
    throw new Error("landing canonical is missing or not the canonical production URL");
  }

  if (sha) {
    const jsPath = html.match(/\/assets\/main-[A-Za-z0-9_-]+\.js/)?.[0];
    if (!jsPath) throw new Error("landing main JS asset not found");
    const jsResponse = await fetchImpl(`${SITE_ORIGIN}${jsPath}`);
    if (jsResponse.status !== 200) throw new Error(`main JS returned HTTP ${jsResponse.status}`);
    const js = await jsResponse.text();
    if (!js.includes(sha) && !js.includes(String(sha).slice(0, 7))) {
      throw new Error(`deployed build SHA ${sha} not found in the canonical bundle`);
    }
  }

  const keyInfo = loadIndexNowKey(root);
  const keyResponse = await fetchImpl(keyInfo.keyLocation);
  if (keyResponse.status !== 200) {
    throw new Error(`IndexNow key file returned HTTP ${keyResponse.status}`);
  }
  const keyText = (await keyResponse.text()).trim();
  if (keyText !== keyInfo.key) throw new Error("deployed IndexNow key content does not match");

  const sitemapResponse = await fetchImpl(`${SITE_ORIGIN}/sitemap.xml`);
  if (sitemapResponse.status !== 200) {
    throw new Error(`sitemap returned HTTP ${sitemapResponse.status}`);
  }
  const sitemap = await sitemapResponse.text();
  for (const path of PRIVATE_PATHS) {
    if (sitemap.includes(`<loc>${SITE_ORIGIN}${path}</loc>`)) {
      throw new Error(`sitemap contains private path ${path}`);
    }
  }
  const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());
  const expectedSitemapUrls = PUBLIC_INDEXABLE_ROUTES.map(canonicalUrl);
  if (sitemapUrls.length !== expectedSitemapUrls.length) {
    throw new Error(`sitemap contains ${sitemapUrls.length} URLs; expected ${expectedSitemapUrls.length}`);
  }
  for (const expectedUrl of expectedSitemapUrls) {
    if (!sitemapUrls.includes(expectedUrl)) {
      throw new Error(`sitemap is missing public URL ${expectedUrl}`);
    }
  }
  for (const sitemapUrl of sitemapUrls) {
    if (!expectedSitemapUrls.includes(sitemapUrl)) {
      throw new Error(`sitemap contains unlisted URL ${sitemapUrl}`);
    }
  }

  // Fail closed when a URL advertised in the sitemap is not actually served as
  // an indexable public page. This catches routing/rewrite regressions before
  // IndexNow can submit a 404 or a redirect to the SPA shell.
  for (const route of PUBLIC_INDEXABLE_ROUTES) {
    const publicUrl = canonicalUrl(route);
    const pageResponse = await fetchImpl(publicUrl);
    if (pageResponse.status !== 200) {
      throw new Error(`public page ${route} returned HTTP ${pageResponse.status}`);
    }
    const pageHtml = await pageResponse.text();
    if (!pageHtml.includes(`rel="canonical" href="${publicUrl}"`)) {
      throw new Error(`public page ${route} is missing its canonical URL`);
    }
    if (!pageHtml.includes('name="robots" content="index')) {
      throw new Error(`public page ${route} is not indexable`);
    }
  }

  return {
    ok: true,
    url: SITE_ORIGIN,
    sha: sha ?? null,
    keyLocation: keyInfo.keyLocation,
    sitemapUrls: sitemapUrls.length,
  };
}

async function main() {
  const argv = process.argv.slice(2);
  const opts = { url: `${SITE_ORIGIN}/`, sha: undefined, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      console.log("Usage: node scripts/seo/validate-production.mjs [--url <canonical-url>] [--sha <deployment-sha>] [--json]");
      return 0;
    }
    if (arg === "--url") opts.url = argv[++i];
    else if (arg === "--sha") opts.sha = argv[++i];
    else if (arg === "--json") opts.json = true;
    else throw new Error(`unknown argument: ${arg}`);
  }
  try {
    const result = await validateProduction(opts);
    console.log(opts.json ? JSON.stringify(result, null, 2) : `Production validation: PASS (${result.sha ?? "SHA not checked"})`);
    return 0;
  } catch (error) {
    console.error(`Production validation: FAIL — ${error.message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((code) => process.exit(code));
}
