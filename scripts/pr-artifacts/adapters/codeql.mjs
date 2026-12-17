// Adapter 5: CodeQL analysis status and open-alert summary.
import { CollectorError } from "../errors.mjs";
import { ensureRepository, ensureSha, isNonNegativeInteger, makeCheck, makeReference } from "./common.mjs";

export const metadata = Object.freeze({
  adapterId: "codeql",
  format: "json",
  supportedSourceFormat: "Structured CodeQL status JSON {repository, commitSha, analysisStatus, alerts:{open}}.",
  requiredProvenance: "Repository identity, actually tested commit SHA, analysis status, open alert count.",
  actuallyTestedSha: "commitSha must equal context.testedSha.",
  freshness: "Same commit/run only; stale SHA is rejected fail-closed.",
  trustClassification: "structured security-analysis status (no raw SARIF/log upload).",
  statusMapping: {
    "success/completed + open=0": "PASS",
    "success/completed + open>0": "FAIL",
    "failed/failure/error": "FAIL",
    "pending/queued/in_progress": "NOT_RUN",
    "missing alerts": "NO_DATA",
  },
  unsupportedCategories: ["No raw SARIF, source snippets or alert locations are published."],
  missingDataBehavior: "Missing/unknown analysis or alert counts map to NO_DATA; malformed metadata fails closed.",
});

export function collect(payload, context) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new CollectorError("CODEQL_MALFORMED", "CodeQL status must be a JSON object");
  }
  ensureRepository(payload.repository, context, "repository");
  ensureSha(payload.commitSha, context, "commitSha");
  if (typeof payload.analysisStatus !== "string" || payload.analysisStatus.trim() === "") {
    throw new CollectorError("CODEQL_MALFORMED", "analysisStatus is required");
  }
  const analysisStatus = payload.analysisStatus.toLowerCase();
  const alerts = payload.alerts;
  let open = null;
  if (alerts !== undefined) {
    if (!alerts || typeof alerts !== "object" || Array.isArray(alerts) || !isNonNegativeInteger(alerts.open)) {
      throw new CollectorError("CODEQL_MALFORMED", "alerts.open must be a non-negative integer when alerts are supplied");
    }
    open = alerts.open;
  }
  let status;
  if (["pending", "queued", "in_progress"].includes(analysisStatus)) status = "NOT_RUN";
  else if (["failed", "failure", "error"].includes(analysisStatus)) status = "FAIL";
  else if (["success", "completed"].includes(analysisStatus)) {
    if (open === null) status = "NO_DATA";
    else status = open === 0 ? "PASS" : "FAIL";
  } else status = "NO_DATA";

  return {
    checks: [
      makeCheck({
        context,
        id: "codeql",
        name: "CodeQL security analysis",
        category: "security",
        status,
        details: `CodeQL analysisStatus ${analysisStatus}; open alerts ${open === null ? "NO_DATA" : open}`,
        evidenceRef: "ref-codeql",
      }),
    ],
    references: [
      makeReference({
        id: "ref-codeql",
        label: "CodeQL structured status",
        reference: "codeql structured status output",
        context,
      }),
    ],
    metrics: open === null ? [] : [{ label: "CodeQL open alerts", value: open }],
  };
}
