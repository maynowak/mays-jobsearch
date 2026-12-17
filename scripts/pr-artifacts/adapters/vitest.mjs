// Adapter 3: Vitest structured JSON results.
import { CollectorError } from "../errors.mjs";
import { isNonNegativeInteger, makeCheck, makeReference } from "./common.mjs";

export const metadata = Object.freeze({
  adapterId: "vitest",
  format: "json",
  supportedSourceFormat: "Vitest JSON reporter output (numTotalTests, numPassedTests, numFailedTests, numPendingTests/numTodoTests, success, testResults).",
  requiredProvenance: "Collector manifest testedSha/repository binding; structured counts only; no raw stdout parsing.",
  actuallyTestedSha: "Bound by package manifest/context testedSha; publisher cross-checks trusted workflow/PR head.",
  freshness: "Same evidence run/commit only; stale SHA rejected by schema/publisher.",
  trustClassification: "structured machine-readable test report.",
  statusMapping: {
    "total=0": "NO_DATA",
    "failed>0 or success=false": "FAIL",
    "pending/todo>0 and failed=0": "PARTIAL",
    "passed>0 and failed=0 with no pending": "PASS",
  },
  unsupportedCategories: ["No raw Vitest console/log parsing; no historical narrative PASS."],
  missingDataBehavior: "Zero tests or missing counts map to NO_DATA/malformed fail-closed; never inferred PASS.",
});

function num(payload, key, { required = true } = {}) {
  const value = payload[key];
  if (value === undefined && !required) return 0;
  if (!isNonNegativeInteger(value)) {
    throw new CollectorError("VITEST_MALFORMED", `${key} must be a non-negative integer`);
  }
  return value;
}

export function collect(payload, context) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new CollectorError("VITEST_MALFORMED", "Vitest JSON result must be an object");
  }
  const total = num(payload, "numTotalTests");
  const passed = num(payload, "numPassedTests");
  const failed = num(payload, "numFailedTests");
  const pending = num(payload, "numPendingTests", { required: false });
  const todo = num(payload, "numTodoTests", { required: false });
  if (passed + failed + pending + todo !== total) {
    throw new CollectorError("VITEST_MALFORMED", "Vitest result counts must sum exactly to numTotalTests");
  }
  if (payload.testResults !== undefined && !Array.isArray(payload.testResults)) {
    throw new CollectorError("VITEST_MALFORMED", "testResults must be an array when present");
  }
  let status;
  if (total === 0) status = "NO_DATA";
  else if (failed > 0 || payload.success === false) status = "FAIL";
  else if (pending + todo > 0) status = "PARTIAL";
  else if (passed > 0) status = "PASS";
  else status = "NO_DATA";

  return {
    checks: [
      makeCheck({
        context,
        id: "vitest",
        name: "Vitest structured test results",
        category: "quality",
        status,
        details: `Vitest structured result: passed ${passed}, failed ${failed}, pending ${pending}, todo ${todo}, total ${total}`,
        evidenceRef: "ref-vitest",
      }),
    ],
    references: [
      makeReference({
        id: "ref-vitest",
        label: "Vitest structured JSON result",
        reference: "vitest json reporter output",
        context,
      }),
    ],
    metrics: [
      { label: "Vitest total", value: total },
      { label: "Vitest passed", value: passed },
      { label: "Vitest failed", value: failed },
      { label: "Vitest pending", value: pending + todo },
    ],
  };
}
