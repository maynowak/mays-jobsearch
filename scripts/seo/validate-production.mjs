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
import { isCampaignRoutePath, validateCampaignPage } from "../campaign/lib/validate-page.mjs";
import { loadCampaignRegistries } from "../campaign/lib/registry.mjs";
import { evaluateRoute } from "../campaign/lib/gates.mjs";
import { getApprovedHreflangLinks } from "./public-routes.mjs";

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

/** C00-C: crawler-visible SEO truth of one deployed HTML document. */
export function assertSeoHead(html, label = "document") {
  if (!/<meta[^>]+charset=["']?utf-8/i.test(html)) throw new Error(`${label} is missing a utf-8 charset declaration`);
  if (/[\u00c3\u00a2][\u0080-\u00bf]/.test(html)) throw new Error(`${label} contains mojibake byte sequences`);
  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  if (h1s.length !== 1) throw new Error(`${label} must expose exactly one h1 (found ${h1s.length})`);
  const h1Text = h1s[0][1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (h1Text.length < 5) throw new Error(`${label} h1 is empty`);
  for (const prop of ["og:title", "og:description", "og:site_name"]) {
    const tag = html.match(new RegExp(`<meta[^>]*property="${prop}"[^>]*>`, "i"))?.[0];
    if (!tag) throw new Error(`${label} is missing ${prop}`);
    const content = tag.match(/content="([^"]*)"/i)?.[1] ?? "";
    if (!content.trim()) throw new Error(`${label} ${prop} is empty`);
    if (/&amp;(amp|#[0-9]+|[a-z]+);/i.test(content)) throw new Error(`${label} ${prop} is double-encoded`);
  }
  return { h1: h1Text };
}

export async function validateProduction({
  url = `${SITE_ORIGIN}/`,
  sha,
  fetchImpl = globalThis.fetch,
  root = process.cwd(),
  routes = PUBLIC_INDEXABLE_ROUTES,
  campaign = null,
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

  assertSeoHead(html, "landing");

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
  const expectedSitemapUrls = routes.map(canonicalUrl);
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
  for (const route of routes) {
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
    if (!/<h1\b[^>]*>[\s\S]*?<\/h1>/i.test(pageHtml)) {
      throw new Error(`public page ${route} is missing its h1`);
    }
    if (isCampaignRoutePath(route)) {
      const bundle = campaign || loadCampaignRegistries({ root });
      const routeRecord = bundle.routes.routes.find((candidate) => candidate.path === route);
      if (!routeRecord) throw new Error(`public campaign route ${route} is not registered`);
      const eligibility = evaluateRoute(routeRecord, bundle.routes.releaseApproval);
      if (!eligibility.eligibleForPublication) {
        throw new Error(`public campaign route ${route} is not publication-eligible: ${eligibility.excludedReasons.join(" | ")}`);
      }
      const hreflangLinks = getApprovedHreflangLinks(routeRecord, bundle.routes);
      const check = validateCampaignPage({
        html: pageHtml,
        route: routeRecord,
        content: bundle.content,
        assets: bundle.assets,
        routes: bundle.routes,
        mode: "public",
        expectedIndexable: true,
        hreflangLinks,
        candidateHrefs: {},
      });
      if (!check.ok) throw new Error(`public campaign page ${route} failed validation: ${check.findings.join(" | ")}`);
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
  const opts = { url: `${SITE_ORIGIN}/`, sha: undefined, json: false, also: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      console.log("Usage: node scripts/seo/validate-production.mjs [--url <canonical-url>] [--sha <deployment-sha>] [--json]");
      return 0;
    }
    if (arg === "--url") opts.url = argv[++i];
    else if (arg === "--sha") opts.sha = argv[++i];
    else if (arg === "--json") opts.json = true;
    else if (arg === "--also") opts.also.push(argv[++i]);
    else throw new Error(`unknown argument: ${arg}`);
  }
  try {
    const result = await validateProduction(opts);
    // C00-C: both production projects must satisfy the same head contract.
    for (const extra of opts.also) {
      const res = await globalThis.fetch(extra);
      if (res.status !== 200) throw new Error(`${extra} returned HTTP ${res.status}`);
      assertSeoHead(await res.text(), extra);
    }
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
