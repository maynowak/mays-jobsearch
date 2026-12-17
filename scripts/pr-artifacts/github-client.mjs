// Minimal GitHub REST client for PR Artifacts Preview contract.
// Injectable fetch enables offline mock tests; Workstream C never invokes
// live write mode.

export class GitHubApiError extends Error {
  constructor(status, message, { retryAfterSeconds = null, network = false, code = null } = {}) {
    super(message);
    this.name = "GitHubApiError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
    this.network = network;
    this.code = code;
  }
}

function parseRetryAfter(value) {
  if (!value) return null;
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric >= 0) return numeric;
  const date = Date.parse(value);
  if (!Number.isNaN(date)) {
    const seconds = Math.max(0, Math.ceil((date - Date.now()) / 1000));
    return seconds;
  }
  return null;
}

async function readError(response) {
  let message = `GitHub API returned HTTP ${response.status}`;
  try {
    const text = await response.text();
    if (text) {
      try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed.message === "string") message = parsed.message.slice(0, 300);
      } catch {
        // Do not echo arbitrary response bodies.
      }
    }
  } catch {
    // Ignore body read failure; status is enough.
  }
  return message;
}

export class GitHubArtifactClient {
  constructor({ token, fetchImpl = globalThis.fetch, baseUrl = "https://api.github.com", apiVersion = "2026-03-10", userAgent = "jm-pr-artifact-publisher/1" } = {}) {
    if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl is required");
    if (typeof token !== "string" || token.trim() === "") throw new TypeError("token is required");
    this.token = token;
    this.fetchImpl = fetchImpl;
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.apiVersion = apiVersion;
    this.userAgent = userAgent;
  }

  headers(extra = {}) {
    return {
      Authorization: `Bearer ${this.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": this.apiVersion,
      "User-Agent": this.userAgent,
      ...extra,
    };
  }

  async request(method, path, { body, headers } = {}) {
    const url = `${this.baseUrl}${path}`;
    let response;
    try {
      response = await this.fetchImpl(url, {
        method,
        headers: this.headers({
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...(headers ?? {}),
        }),
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
    } catch (error) {
      throw new GitHubApiError(0, error instanceof Error ? error.message : "Network error", { network: true, code: "NETWORK_ERROR" });
    }
    if (!response || typeof response.status !== "number") {
      throw new GitHubApiError(0, "Invalid fetch response", { network: true, code: "INVALID_RESPONSE" });
    }
    if (!response.ok) {
      const headerValue = response.headers && typeof response.headers.get === "function" ? response.headers.get("retry-after") : null;
      const message = await readError(response);
      throw new GitHubApiError(response.status, message, {
        retryAfterSeconds: parseRetryAfter(headerValue),
      });
    }
    return response;
  }

  async requestJson(method, path, options = {}) {
    const response = await this.request(method, path, options);
    try {
      return { status: response.status, data: await response.json() };
    } catch {
      throw new GitHubApiError(response.status, "GitHub API returned invalid JSON", { code: "INVALID_JSON" });
    }
  }

  async getPullRequest(owner, repo, pullNumber) {
    const { data } = await this.requestJson("GET", `/repos/${owner}/${repo}/pulls/${pullNumber}`);
    return data;
  }

  async getWorkflowRun(owner, repo, runId, attempt) {
    const suffix = attempt !== undefined && attempt !== null ? `/attempts/${attempt}` : "";
    const { data } = await this.requestJson("GET", `/repos/${owner}/${repo}/actions/runs/${runId}${suffix}`);
    return data;
  }

  async listArtifacts(owner, repo, pullNumber) {
    const all = [];
    for (let page = 1; page <= 10; page += 1) {
      const { data } = await this.requestJson(
        "GET",
        `/repos/${owner}/${repo}/pulls/${pullNumber}/artifacts?commit_oid=all&per_page=100&page=${page}`
      );
      if (!Array.isArray(data)) throw new GitHubApiError(0, "Unexpected artifact list response", { code: "INVALID_RESPONSE" });
      all.push(...data);
      if (data.length < 100) break;
    }
    return all;
  }

  async getArtifact(owner, repo, pullNumber, identifier) {
    const { data } = await this.requestJson(
      "GET",
      `/repos/${owner}/${repo}/pulls/${pullNumber}/artifacts/${encodeURIComponent(identifier)}`
    );
    return data;
  }

  async putArtifact(owner, repo, pullNumber, name, { type = "generic", body, commitOid }) {
    return this.requestJson("PUT", `/repos/${owner}/${repo}/pulls/${pullNumber}/artifacts/${encodeURIComponent(name)}`, {
      body: { type, body, ...(commitOid ? { commit_oid: commitOid } : {}) },
    });
  }
}
