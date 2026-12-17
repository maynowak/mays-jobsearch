// Adapter 8: release ledger record and release verification summary.
import { validateRecord } from "../../release-management/lib/release-ledger.mjs";
import { CollectorError } from "../errors.mjs";
import { isNonNegativeInteger, makeCheck, makeReference } from "./common.mjs";

export const metadata = Object.freeze({
  adapterId: "release-readiness",
  format: "json",
  supportedSourceFormat: "Structured release summary {version, latestRelease, verification:{exitCode}}. latestRelease uses existing release-ledger fields; validateRecord is reused.",
  requiredProvenance: "Version/label consistency and existing release-ledger record validation; no raw release logs.",
  actuallyTestedSha: "Collector manifest testedSha binds the reference; release record carries sourceCommit/releaseCommit.",
  freshness: "Snapshot at collection time; no historical narrative converted to PASS.",
  trustClassification: "reused existing release-ledger validator + structured verification summary.",
  statusMapping: {
    "verification.exitCode=0 and latestRelease.status=released": "PASS",
    "verification.exitCode=0 and latestRelease.status=prepared": "PARTIAL",
    "non-zero verification or other non-released state": "FAIL",
    "missing latestRelease/verification": "NO_DATA",
  },
  unsupportedCategories: ["No release tags, deployments or ledger mutations are performed."],
  missingDataBehavior: "Missing verification/ledger maps to NO_DATA; malformed ledger record fails closed.",
});

export function collect(payload, context) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new CollectorError("RELEASE_READINESS_MALFORMED", "Release readiness input must be an object");
  }
  const references = [
    makeReference({
      id: "ref-release-ledger",
      label: "Release ledger and verification reference",
      reference: payload.latestRelease?.releaseId
        ? `docs/release-management/RELEASES.json#${payload.latestRelease.releaseId}`
        : "docs/release-management/RELEASES.json",
      context,
    }),
  ];
  let status = "NO_DATA";
  let details = "Release ledger/verification evidence not supplied";
  const metrics = [];
  if (payload.latestRelease) {
    const record = payload.latestRelease;
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      throw new CollectorError("RELEASE_LEDGER_INVALID", "latestRelease must be an object");
    }
    for (const field of ["baseVersion", "version", "impact", "prs"]) {
      if (!(field in record)) throw new CollectorError("RELEASE_LEDGER_INVALID", `latestRelease.${field} is required`);
    }
    const problems = validateRecord(record);
    if (problems.length > 0) {
      throw new CollectorError("RELEASE_LEDGER_INVALID", `Release ledger record failed validation: ${problems[0]}`);
    }
    if (payload.version !== undefined && payload.version !== record.version) {
      throw new CollectorError("RELEASE_VERSION_MISMATCH", "latestRelease.version does not match supplied version");
    }
    metrics.push({ label: "Release ledger version", value: record.version });
    if (payload.verification === undefined || payload.verification === null) {
      status = "NO_DATA";
      details = `Release ledger ${record.version} status ${record.status}; verification missing`;
    } else if (
      typeof payload.verification !== "object" ||
      Array.isArray(payload.verification) ||
      !Number.isInteger(payload.verification.exitCode) ||
      !isNonNegativeInteger(payload.verification.exitCode)
    ) {
      throw new CollectorError("RELEASE_READINESS_MALFORMED", "verification.exitCode must be a non-negative integer");
    } else if (payload.verification.exitCode !== 0) {
      status = "FAIL";
      details = `Release verification exit ${payload.verification.exitCode}; ledger status ${record.status}`;
    } else if (record.status === "released") {
      status = "PASS";
      details = `Release ${record.version} released; release verification exit 0`;
    } else if (record.status === "prepared") {
      status = "PARTIAL";
      details = `Release ${record.version} prepared; release verification exit 0`;
    } else {
      status = "FAIL";
      details = `Release ${record.version} status ${record.status}; release verification exit 0`;
    }
  }
  return {
    checks: [
      makeCheck({
        context,
        id: "release-readiness",
        name: "Release ledger and verification",
        category: "release",
        status,
        details,
        evidenceRef: "ref-release-ledger",
      }),
    ],
    references,
    metrics,
  };
}
