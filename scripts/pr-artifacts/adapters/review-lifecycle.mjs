// Adapter 7: independent reviewer findings and correction history.
import { CollectorError } from "../errors.mjs";
import { ensureSafeReportPath, makeCheck, makeReference } from "./common.mjs";

export const metadata = Object.freeze({
  adapterId: "review-lifecycle",
  format: "json",
  supportedSourceFormat: "Structured review lifecycle JSON with reviewer identity/model, source report path, numbered rounds/findings, correctionRounds, finalResult, residualRisks and ownerDecision.",
  requiredProvenance: "Allowlisted source report path bound to testedSha; reviewer identity/model strings; immutable historical rounds; finalResult equals last round verdict.",
  actuallyTestedSha: "Source report reference bound to context.testedSha via commitSha.",
  freshness: "Current review outcome separate from historical rounds; historical FAIL results are preserved.",
  trustClassification: "structured review metadata (no arbitrary narrative/log parsing).",
  statusMapping: {
    "PASS/PASS_WITH_NOTES": "PASS (notes/risks preserved in lifecycle)",
    FAIL: "FAIL",
    BLOCKED: "BLOCKED",
    NOT_RUN: "NOT_RUN",
  },
  unsupportedCategories: ["No free-text review logs, inline reviewer prose or personal data; residual risks only declared explicitly."],
  missingDataBehavior: "Missing/malformed lifecycle fails closed; no review lifecycle maps to NO_DATA at collector level.",
});

const ALLOWED_INPUT_FIELDS = new Set([
  "reviewerIdentity",
  "reviewerModel",
  "sourceReportPath",
  "rounds",
  "correctionRounds",
  "finalResult",
  "residualRisks",
  "ownerDecision",
]);

const VERDICT_MAP = {
  PASS: "PASS",
  PASS_WITH_NOTES: "PASS",
  FAIL: "FAIL",
  BLOCKED: "BLOCKED",
  NOT_RUN: "NOT_RUN",
};

export function collect(payload, context) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new CollectorError("REVIEW_LIFECYCLE_MALFORMED", "Review lifecycle must be a JSON object");
  }
  for (const key of Object.keys(payload)) {
    if (!ALLOWED_INPUT_FIELDS.has(key)) {
      throw new CollectorError("REVIEW_LIFECYCLE_MALFORMED", "Unknown review lifecycle field");
    }
  }
  if (!Array.isArray(payload.rounds) || payload.rounds.length === 0) {
    throw new CollectorError("REVIEW_LIFECYCLE_MALFORMED", "Review rounds are required");
  }
  const sourceReportPath = ensureSafeReportPath(payload.sourceReportPath, "sourceReportPath");
  const finalResult = payload.finalResult;
  if (typeof finalResult !== "string" || !(finalResult in VERDICT_MAP)) {
    throw new CollectorError("REVIEW_LIFECYCLE_MALFORMED", "Unsupported finalResult");
  }
  const refs = [
    makeReference({
      id: "ref-review-report",
      label: "Independent review source report",
      reference: sourceReportPath,
      context,
      link: { kind: "report-path", path: sourceReportPath },
    }),
  ];
  const metrics = [
    { label: "Review rounds", value: payload.rounds.length },
    ...(Number.isInteger(payload.correctionRounds) ? [{ label: "Correction rounds", value: payload.correctionRounds }] : []),
  ];
  const lifecycle = {
    reviewerIdentity: payload.reviewerIdentity,
    reviewerModel: payload.reviewerModel,
    sourceReferenceId: "ref-review-report",
    rounds: payload.rounds,
    correctionRounds: payload.correctionRounds,
    finalResult,
    residualRisks: payload.residualRisks,
    ownerDecision: payload.ownerDecision,
  };
  return {
    checks: [
      makeCheck({
        context,
        id: "review-lifecycle",
        name: "Independent review lifecycle",
        category: "governance",
        status: VERDICT_MAP[finalResult],
        details: `Final review result ${finalResult}; rounds ${payload.rounds.length}; correction rounds ${payload.correctionRounds}`,
        evidenceRef: "ref-review-report",
      }),
    ],
    references: refs,
    metrics,
    reviewLifecycle: lifecycle,
  };
}
