// Adapter 4: Playwright structured acceptance results (JSON reporter stats).
import { CollectorError } from "../errors.mjs";
import { isNonNegativeInteger, makeCheck, makeReference } from "./common.mjs";

export const metadata = Object.freeze({
  adapterId: "playwright",
  format: "json",
  supportedSourceFormat: "Playwright JSON reporter summary (stats.expected/skipped/unexpected/flaky, optional errors[]).",
  requiredProvenance: "Collector manifest testedSha/repository binding and package digest; no screenshot/video attachment upload.",
  actuallyTestedSha: "Bound by package manifest/context testedSha; publisher cross-checks trusted workflow/PR head.",
  freshness: "Same evidence run/commit only; stale SHA rejected by schema/publisher.",
  trustClassification: "structured machine-readable acceptance results.",
  statusMapping: {
    "unexpected>0 or errors>0": "FAIL",
    "skipped>0 or flaky>0 with unexpected=0": "PARTIAL",
    "expected>0 with no problems": "PASS",
    "all zero": "NO_DATA",
  },
  unsupportedCategories: ["No raw browser logs or screenshot binaries are accepted; no visual asset publication."],
  missingDataBehavior: "Zero tests or missing stats map to NO_DATA/malformed fail-closed; never inferred PASS.",
});

export function collect(payload, context) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new CollectorError("PLAYWRIGHT_MALFORMED", "Playwright result must be an object");
  }
  const stats = payload.stats;
  if (!stats || typeof stats !== "object" || Array.isArray(stats)) {
    throw new CollectorError("PLAYWRIGHT_MALFORMED", "Playwright result requires a stats object");
  }
  const expected = stats.expected;
  const unexpected = stats.unexpected;
  const skipped = stats.skipped;
  const flaky = stats.flaky;
  for (const [key, value] of Object.entries({ expected, unexpected, skipped, flaky })) {
    if (!isNonNegativeInteger(value)) {
      throw new CollectorError("PLAYWRIGHT_MALFORMED", `stats.${key} must be a non-negative integer`);
    }
  }
  const errors = payload.errors === undefined ? [] : payload.errors;
  if (!Array.isArray(errors)) {
    throw new CollectorError("PLAYWRIGHT_MALFORMED", "errors must be an array when present");
  }
  let status;
  if (unexpected > 0 || errors.length > 0) status = "FAIL";
  else if (skipped > 0 || flaky > 0) status = "PARTIAL";
  else if (expected > 0) status = "PASS";
  else status = "NO_DATA";
  return {
    checks: [
      makeCheck({
        context,
        id: "playwright",
        name: "Playwright structured acceptance results",
        category: "ux",
        status,
        details: `Playwright stats: expected ${expected}, unexpected ${unexpected}, skipped ${skipped}, flaky ${flaky}, errors ${errors.length}`,
        evidenceRef: "ref-playwright",
      }),
    ],
    references: [
      makeReference({
        id: "ref-playwright",
        label: "Playwright structured JSON result",
        reference: "playwright json reporter stats",
        context,
      }),
    ],
    metrics: [
      { label: "Playwright expected", value: expected },
      { label: "Playwright unexpected", value: unexpected },
      { label: "Playwright skipped", value: skipped },
      { label: "Playwright flaky", value: flaky },
    ],
  };
}
