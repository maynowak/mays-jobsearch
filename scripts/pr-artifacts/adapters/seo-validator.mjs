// Adapter 9: SEO validator structured results (local/mock JSON; no live network in C).
import { CollectorError } from "../errors.mjs";
import { ensureSha, isNonNegativeInteger, makeCheck, makeReference } from "./common.mjs";

export const metadata = Object.freeze({
  adapterId: "seo-validator",
  format: "json",
  supportedSourceFormat: "Structured SEO validator JSON {ok, sha, sitemapUrls, optional canonical url}; mirrors validate-production --json summary subset.",
  requiredProvenance: "Tested SHA equal to context.testedSha, canonical production host when url is present, non-empty sitemap URL count, ok boolean.",
  actuallyTestedSha: "sha must equal context.testedSha.",
  freshness: "Snapshot bound to tested commit; no live network call by Workstream C collector.",
  trustClassification: "structured validator summary (no raw HTML or external assets).",
  statusMapping: {
    "ok=true + sitemapUrls>0": "PASS",
    "ok=false": "FAIL",
    "ok=true + sitemapUrls=0": "NO_DATA",
  },
  unsupportedCategories: ["No HTML snapshots, images, external links or live SEO network probes are published."],
  missingDataBehavior: "Zero sitemap URLs maps to NO_DATA; malformed/mismatched SHA or host fails closed.",
});

const CANONICAL_HOST_URL = "https://www.mays-job-matcher.app";

export function collect(payload, context) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new CollectorError("SEO_VALIDATOR_MALFORMED", "SEO validator result must be an object");
  }
  if (typeof payload.ok !== "boolean") {
    throw new CollectorError("SEO_VALIDATOR_MALFORMED", "ok must be a boolean");
  }
  if (payload.url !== undefined && payload.url !== CANONICAL_HOST_URL && payload.url !== `${CANONICAL_HOST_URL}/`) {
    throw new CollectorError("SEO_VALIDATOR_UNTRUSTED_HOST", "SEO validator url is not the canonical production host");
  }
  ensureSha(payload.sha, context, "sha");
  if (!isNonNegativeInteger(payload.sitemapUrls)) {
    throw new CollectorError("SEO_VALIDATOR_MALFORMED", "sitemapUrls must be a non-negative integer");
  }
  let status;
  if (!payload.ok) status = "FAIL";
  else if (payload.sitemapUrls > 0) status = "PASS";
  else status = "NO_DATA";
  return {
    checks: [
      makeCheck({
        context,
        id: "seo-validator",
        name: "SEO validator acceptance",
        category: "seo",
        status,
        details: `SEO validator ok=${payload.ok}; sitemap URLs=${payload.sitemapUrls}`,
        evidenceRef: "ref-seo-validator",
      }),
    ],
    references: [
      makeReference({
        id: "ref-seo-validator",
        label: "SEO validator structured result",
        reference: "seo validator json summary",
        context,
      }),
    ],
    metrics: [{ label: "SEO sitemap URLs", value: payload.sitemapUrls }],
  };
}
