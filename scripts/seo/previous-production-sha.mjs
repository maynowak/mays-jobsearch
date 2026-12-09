#!/usr/bin/env node
// JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01 — predecessor detection.
//
// Resolves the previous successful matcher Production deployment with explicit
// pagination, deployment identity and fail-closed semantics. The fixed
// per_page=50 / statuses=20 window used by the previous implementation could
// miss a predecessor after enough preview deployments; a missing predecessor
// must never silently become an all-public submission.

import { pathToFileURL } from "node:url";

const DEFAULT_API_BASE = "https://api.github.com";
const PRODUCTION_ENV = /^Production\s*[–-]\s*mays-job-matcher$/;
const DEFAULT_PER_PAGE = 100;
const DEFAULT_MAX_PAGES = 20;

export class PreviousProductionError extends Error {
  constructor(message, code = "PREVIOUS_PRODUCTION_ERROR", status = null) {
    super(message);
    this.name = "PreviousProductionError";
    this.code = code;
    this.status = status;
  }
}

function headersFor(token) {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

function apiUrl(apiBase, path) {
  return `${String(apiBase).replace(/\/$/, "")}${path}`;
}

async function fetchAllPages({
  fetchImpl,
  url,
  headers,
  perPage = DEFAULT_PER_PAGE,
  maxPages = DEFAULT_MAX_PAGES,
  label,
}) {
  const rows = [];
  for (let page = 1; page <= maxPages; page += 1) {
    const separator = url.includes("?") ? "&" : "?";
    const response = await fetchImpl(
      `${url}${separator}per_page=${perPage}&page=${page}`,
      { headers }
    );
    if (response.status !== 200) {
      throw new PreviousProductionError(
        `${label} API returned HTTP ${response.status} on page ${page}`,
        "API_ERROR",
        response.status
      );
    }
    let data;
    try {
      data = await response.json();
    } catch {
      throw new PreviousProductionError(`${label} API page ${page} was not JSON`, "API_ERROR");
    }
    if (!Array.isArray(data)) {
      throw new PreviousProductionError(`${label} API page ${page} was not an array`, "API_ERROR");
    }
    rows.push(...data);
    if (data.length < perPage) return rows;
  }
  throw new PreviousProductionError(
    `${label} pagination exceeded ${maxPages} pages; refusing to guess`,
    "PAGINATION_LIMIT"
  );
}

function isSuccessful(statuses) {
  return statuses.some((status) => status.state === "success");
}

/**
 * A deployment is a temporal predecessor only if it became successful before
 * the current deployment was created. Status rows without a usable timestamp
 * are not trusted; callers must fail closed rather than guess.
 */
function successTimestamp(statuses) {
  const successes = statuses.filter((status) => status.state === "success");
  if (successes.length === 0) return null;
  const times = successes
    .map((status) => Date.parse(status.created_at ?? status.updated_at ?? ""))
    .filter((time) => Number.isFinite(time))
    .sort((a, b) => a - b);
  // A mix of timed and untimed success rows is not trustworthy. Returning
  // null makes the caller fail closed instead of silently dropping the
  // untimed success and selecting an older predecessor.
  return times.length === successes.length ? times[0] : null;
}

function parseTime(value, label) {
  const time = Date.parse(value);
  if (!Number.isFinite(time)) {
    throw new PreviousProductionError(`${label} has no valid created_at`, "INVALID_DEPLOYMENT");
  }
  return time;
}

/**
 * Resolve the current matcher deployment and the immediately preceding
 * successful matcher production deployment.
 *
 * `currentDeploymentId` is required for automatic events; `currentSha` is
 * still required as a consistency check. For manual/legacy callers without
 * an id, the newest deployment for the SHA is used.
 *
 * Returns { status: "FOUND", sha, deploymentId, previousDeploymentId, ... }
 * or { status: "NONE" }. API/permission/pagination ambiguity throws.
 */
export async function resolvePreviousProduction({
  token,
  repository,
  currentSha,
  currentDeploymentId = null,
  currentCreatedAt = null,
  apiBase = DEFAULT_API_BASE,
  fetchImpl = globalThis.fetch,
  perPage = DEFAULT_PER_PAGE,
  maxPages = DEFAULT_MAX_PAGES,
} = {}) {
  if (!token || !repository || !currentSha) {
    throw new PreviousProductionError(
      "token, repository and currentSha are required",
      "MALFORMED_INPUT"
    );
  }

  const headers = headersFor(token);
  const deploymentUrl = apiUrl(apiBase, `/repos/${repository}/deployments`);

  // Scan pages newest-first. Stop as soon as a successful predecessor is
  // found; never fetch the whole deployment history. A full final page means
  // pagination is still incomplete and is a BLOCKED condition, not NONE.
  const productionDeployments = [];
  const evaluatedCandidates = new Set();
  let current = null;
  let currentStatusChecked = false;
  let currentTime = null;

  for (let page = 1; page <= maxPages; page += 1) {
    const response = await fetchImpl(
      `${deploymentUrl}?per_page=${perPage}&page=${page}`,
      { headers }
    );
    if (response.status !== 200) {
      throw new PreviousProductionError(
        `deployments API returned HTTP ${response.status} on page ${page}`,
        "API_ERROR",
        response.status
      );
    }
    let data;
    try {
      data = await response.json();
    } catch {
      throw new PreviousProductionError(`deployments API page ${page} was not JSON`, "API_ERROR");
    }
    if (!Array.isArray(data)) {
      throw new PreviousProductionError(`deployments API page ${page} was not an array`, "API_ERROR");
    }

    for (const deployment of data) {
      if (!PRODUCTION_ENV.test(String(deployment.environment ?? ""))) continue;
      productionDeployments.push(deployment);
      if (!current) {
        if (currentDeploymentId !== null && currentDeploymentId !== undefined && currentDeploymentId !== "") {
          if (String(deployment.id) === String(currentDeploymentId)) current = deployment;
        } else if (String(deployment.sha) === String(currentSha)) {
          current = deployment;
        }
      }
    }

    if (current) {
      if (String(current.sha) !== String(currentSha)) {
        throw new PreviousProductionError(
          `current deployment ${current.id} SHA ${current.sha} does not match ${currentSha}`,
          "CURRENT_SHA_MISMATCH"
        );
      }
      currentTime = parseTime(current.created_at, `current deployment ${current.id}`);
      if (currentCreatedAt) {
        const declaredTime = parseTime(currentCreatedAt, "currentCreatedAt");
        if (declaredTime !== currentTime) {
          throw new PreviousProductionError(
            `current deployment ${current.id} created_at does not match the event timestamp`,
            "CURRENT_TIME_MISMATCH"
          );
        }
      }
      if (!currentStatusChecked) {
        const currentStatuses = await fetchAllPages({
          fetchImpl,
          url: apiUrl(apiBase, `/repos/${repository}/deployments/${current.id}/statuses`),
          headers,
          perPage,
          maxPages,
          label: `deployment ${current.id} statuses`,
        });
        if (!isSuccessful(currentStatuses)) {
          throw new PreviousProductionError(
            `current deployment ${current.id} has no successful status`,
            "CURRENT_NOT_SUCCESSFUL"
          );
        }
        if (successTimestamp(currentStatuses) === null) {
          throw new PreviousProductionError(
            `current deployment ${current.id} has no successful-status timestamp`,
            "STATUS_TIME_MISSING"
          );
        }
        currentStatusChecked = true;
      }

      // Two distinct SHAs at the same deployment timestamp have no unambiguous
      // temporal order. Do not use GitHub id as a silent tie-breaker for a
      // production predecessor.
      const sameTime = new Map();
      for (const deployment of productionDeployments) {
        if (String(deployment.id) === String(current.id)) continue;
        const key = String(deployment.created_at ?? "");
        if (!key) continue;
        if (!sameTime.has(key)) sameTime.set(key, new Set());
        sameTime.get(key).add(String(deployment.sha));
      }
      for (const shas of sameTime.values()) {
        if (shas.size > 1) {
          throw new PreviousProductionError(
            "ambiguous production deployment timestamps with different SHAs",
            "AMBIGUOUS_ORDER"
          );
        }
      }

      const candidates = productionDeployments
        .filter((deployment) => {
          if (String(deployment.id) === String(current.id)) return false;
          const time = parseTime(deployment.created_at, `deployment ${deployment.id}`);
          return time < currentTime || (time === currentTime && Number(deployment.id) < Number(current.id));
        })
        .sort((a, b) => {
          const time = parseTime(b.created_at, `deployment ${b.id}`) - parseTime(a.created_at, `deployment ${a.id}`);
          return time !== 0 ? time : Number(b.id) - Number(a.id);
        });

      for (const candidate of candidates) {
        if (evaluatedCandidates.has(String(candidate.id))) continue;
        evaluatedCandidates.add(String(candidate.id));
        const statuses = await fetchAllPages({
          fetchImpl,
          url: apiUrl(apiBase, `/repos/${repository}/deployments/${candidate.id}/statuses`),
          headers,
          perPage,
          maxPages,
          label: `deployment ${candidate.id} statuses`,
        });
        const successfulAt = successTimestamp(statuses);
        if (successfulAt === null) {
          if (isSuccessful(statuses)) {
            throw new PreviousProductionError(
              `deployment ${candidate.id} is successful but has no status timestamp`,
              "STATUS_TIME_MISSING"
            );
          }
          continue;
        }
        if (successfulAt === currentTime) {
          throw new PreviousProductionError(
            `deployment ${candidate.id} and the current deployment share the same success timestamp`,
            "AMBIGUOUS_ORDER"
          );
        }
        if (successfulAt > currentTime) {
          // It was created earlier but only succeeded after the current
          // deployment. It was not a valid predecessor at current creation.
          continue;
        }
        return {
          status: "FOUND",
          sha: String(candidate.sha),
          deploymentId: String(current.id),
          previousDeploymentId: String(candidate.id),
          createdAt: current.created_at,
          previousCreatedAt: candidate.created_at,
          previousSuccessAt: new Date(successfulAt).toISOString(),
        };
      }
    }

    if (data.length < perPage) {
      if (!current) {
        throw new PreviousProductionError(
          currentDeploymentId
            ? `current deployment ${currentDeploymentId} was not found in canonical matcher Production history`
            : `current SHA ${currentSha} was not found in canonical matcher Production history`,
          "CURRENT_NOT_FOUND"
        );
      }
      return { status: "NONE" };
    }
  }

  if (!current) {
    throw new PreviousProductionError(
      currentDeploymentId
        ? `current deployment ${currentDeploymentId} was not found within ${maxPages} deployment pages`
        : `current SHA ${currentSha} was not found within ${maxPages} deployment pages`,
      "CURRENT_NOT_FOUND"
    );
  }
  throw new PreviousProductionError(
    `deployments pagination exceeded ${maxPages} pages before a predecessor was found; refusing to guess`,
    "PAGINATION_LIMIT"
  );
}

/** Backwards-compatible helper for callers/tests that only need the SHA. */
export async function findPreviousProductionSha(options = {}) {
  const result = await resolvePreviousProduction(options);
  return result.status === "FOUND" ? result.sha : null;
}

function parseArgs(argv) {
  const opts = {
    currentSha: process.env.CURRENT_SHA ?? "",
    currentDeploymentId: process.env.CURRENT_DEPLOYMENT_ID ?? null,
    currentCreatedAt: process.env.CURRENT_DEPLOYMENT_CREATED_AT ?? null,
    allowInitial: false,
    json: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--current") opts.currentSha = argv[++i];
    else if (arg === "--current-deployment-id") opts.currentDeploymentId = argv[++i];
    else if (arg === "--current-created-at") opts.currentCreatedAt = argv[++i];
    else if (arg === "--allow-initial") opts.allowInitial = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--help" || arg === "-h") opts.help = true;
    else throw new PreviousProductionError(`unknown argument: ${arg}`, "MALFORMED_INPUT");
  }
  return opts;
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`previous production deployment: ${error.message}`);
    return 2;
  }
  if (opts.help) {
    console.log(
      "Usage: CURRENT_SHA=<sha> CURRENT_DEPLOYMENT_ID=<id> CURRENT_DEPLOYMENT_CREATED_AT=<iso> GITHUB_TOKEN=<token> GITHUB_REPOSITORY=<owner/repo> node scripts/seo/previous-production-sha.mjs [--current <sha>] [--current-deployment-id <id>] [--current-created-at <iso>] [--allow-initial] [--json]"
    );
    return 0;
  }
  try {
    const result = await resolvePreviousProduction({
      token: process.env.GITHUB_TOKEN,
      repository: process.env.GITHUB_REPOSITORY,
      currentSha: opts.currentSha,
      currentDeploymentId: opts.currentDeploymentId,
      currentCreatedAt: opts.currentCreatedAt,
      apiBase: process.env.GITHUB_API_URL || DEFAULT_API_BASE,
    });
    if (opts.json) {
      console.log(JSON.stringify(result, null, 2));
      return result.status === "NONE" && !opts.allowInitial ? 1 : 0;
    }
    if (result.status === "FOUND") {
      process.stdout.write(`${result.sha}\n`);
      return 0;
    }
    if (opts.allowInitial) {
      console.log("INITIAL");
      return 0;
    }
    console.error(
      "previous production deployment: BLOCKED — no valid predecessor; refusing all-public submission without explicit initial approval"
    );
    return 1;
  } catch (error) {
    const code = error?.code ? ` [${error.code}]` : "";
    console.error(`previous production deployment: BLOCKED${code} — ${error.message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((code) => process.exit(code));
}
