// In-memory Mock GitHub REST API for local publisher tests/pilot.
// No network access. Clearly distinct from live GitHub acceptance.

function jsonResponse(status, body, headers = {}) {
  const headerMap = new Map(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), String(value)]));
  const text = JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => headerMap.get(String(name).toLowerCase()) ?? null },
    json: async () => JSON.parse(text),
    text: async () => text,
  };
}

export function createMockGitHubFetch({
  repository = "maynowak/mays-jobsearch",
  pullRequestNumber = 42,
  baseSha = "1".repeat(40),
  headSha = "2".repeat(40),
  workflowRunId = 123456789,
  workflowRunAttempt = 1,
  workflowName = "PR Artifacts Evidence",
  workflowPath = ".github/workflows/pr-artifacts-evidence.yml",
} = {}) {
  const normalizedRunId = workflowRunId !== undefined && workflowRunId !== null ? Number(workflowRunId) : 123456789;
  const normalizedAttempt = workflowRunAttempt !== undefined && workflowRunAttempt !== null ? Number(workflowRunAttempt) : 1;
  const state = {
    repository,
    pullRequest: {
      number: pullRequestNumber,
      state: "open",
      draft: true,
      base: { sha: baseSha, repo: { full_name: repository } },
      head: { sha: headSha, repo: { full_name: repository } },
    },
    workflowRun: {
      id: normalizedRunId,
      run_attempt: normalizedAttempt,
      name: workflowName,
      path: workflowPath,
      event: "pull_request",
      status: "completed",
      conclusion: "success",
      head_sha: headSha,
      head_repository: { full_name: repository },
      repository: { full_name: repository },
      pull_requests: [{ number: pullRequestNumber, head: { sha: headSha }, base: { sha: baseSha } }],
    },
    artifacts: [],
    nextId: 1,
    calls: [],
  };

  let sequence = 0;
  const timestamp = () => `2026-12-17T00:00:${String(sequence++).padStart(2, "0")}Z`;

  function latestArtifact(record) {
    return {
      id: record.id,
      number: record.number,
      name: record.name,
      type: record.type,
      body: record.body,
      creator: record.creator,
      updated_by_actor: record.updatedByActor,
      commit_oid: record.commitOid,
      created_at: record.createdAt,
      updated_at: record.updatedAt,
    };
  }

  async function fetchImpl(url, options = {}) {
    const method = (options.method ?? "GET").toUpperCase();
    const parsed = new URL(url);
    state.calls.push({ method, path: parsed.pathname, search: parsed.search });
    const match = parsed.pathname.match(/^\/repos\/([^/]+)\/([^/]+)(\/.*)$/);
    if (!match) return jsonResponse(404, { message: "Not Found" });
    const path = match[3];
    if (`${match[1]}/${match[2]}`.toLowerCase() !== String(state.repository).toLowerCase()) {
      return jsonResponse(404, { message: "Not Found" });
    }

    let m = path.match(/^\/pulls\/(\d+)$/);
    if (m && method === "GET") {
      if (Number(m[1]) !== state.pullRequest.number) return jsonResponse(404, { message: "Not Found" });
      return jsonResponse(200, state.pullRequest);
    }

    m = path.match(/^\/actions\/runs\/(\d+)(?:\/attempts\/(\d+))?$/);
    if (m && method === "GET") {
      if (Number(m[1]) !== state.workflowRun.id) return jsonResponse(404, { message: "Not Found" });
      if (m[2] !== undefined && Number(m[2]) !== state.workflowRun.run_attempt) return jsonResponse(404, { message: "Not Found" });
      return jsonResponse(200, state.workflowRun);
    }

    m = path.match(/^\/pulls\/(\d+)\/artifacts$/);
    if (m && method === "GET") {
      if (Number(m[1]) !== state.pullRequest.number) return jsonResponse(404, { message: "Not Found" });
      const commitFilter = parsed.searchParams.get("commit_oid") ?? "current";
      const perPage = Math.min(100, Number(parsed.searchParams.get("per_page") ?? 30));
      const page = Number(parsed.searchParams.get("page") ?? 1);
      let list = state.artifacts;
      if (commitFilter === "current") {
        list = state.artifacts.filter((record) => record.commitOid === state.pullRequest.head.sha || record.commitOid === null);
      } else if (commitFilter !== "all") {
        list = state.artifacts.filter((record) => record.commitOid === commitFilter || record.commitOid === null);
      }
      const start = (page - 1) * perPage;
      return jsonResponse(200, list.slice(start, start + perPage).map(latestArtifact));
    }

    m = path.match(/^\/pulls\/(\d+)\/artifacts\/([^/]+)$/);
    if (m) {
      if (Number(m[1]) !== state.pullRequest.number) return jsonResponse(404, { message: "Not Found" });
      const identifier = decodeURIComponent(m[2]);
      if (method === "GET") {
        const record = /^\d+$/.test(identifier)
          ? state.artifacts.find((entry) => entry.number === Number(identifier))
          : state.artifacts.find((entry) => entry.name === identifier);
        if (!record) return jsonResponse(404, { message: "Not Found" });
        return jsonResponse(200, {
          artifact: latestArtifact(record),
          versions: [...record.versions].reverse(),
          has_next_page: false,
        });
      }
      if (method === "PUT") {
        if (/^\d+$/.test(identifier)) return jsonResponse(422, { message: "Artifact name must not be numeric-only" });
        let body;
        try {
          body = JSON.parse(options.body);
        } catch {
          return jsonResponse(400, { message: "Invalid JSON" });
        }
        if (!body || typeof body.body !== "string" || body.body.trim() === "") {
          return jsonResponse(422, { message: "Validation failed" });
        }
        if (body.type !== undefined && body.type !== "generic" && body.type !== "embedded_html") {
          return jsonResponse(422, { message: "Invalid artifact type" });
        }
        const type = body.type ?? "generic";
        const creator = { login: "github-actions[bot]", id: 41898282 };
        const actor = { login: "github-actions[bot]", id: 41898282 };
        const commitOid = body.commit_oid ?? null;
        let record = state.artifacts.find((entry) => entry.name === identifier && entry.creator.login === creator.login);
        const now = timestamp();
        if (!record) {
          record = {
            id: 1000 + state.nextId,
            number: state.nextId,
            name: identifier,
            type,
            body: body.body,
            creator,
            updatedByActor: actor,
            commitOid,
            createdAt: now,
            updatedAt: now,
            versions: [{ version: 1, name: identifier, body: body.body, commit_oid: commitOid, actor, created_at: now }],
          };
          state.nextId += 1;
          state.artifacts.push(record);
          return jsonResponse(201, latestArtifact(record));
        }
        if (record.type !== type) return jsonResponse(409, { message: "Artifact type cannot be changed" });
        record.body = body.body;
        record.commitOid = commitOid;
        record.updatedAt = now;
        record.updatedByActor = actor;
        record.versions.push({
          version: record.versions.length + 1,
          name: identifier,
          body: body.body,
          commit_oid: commitOid,
          actor,
          created_at: now,
        });
        return jsonResponse(200, latestArtifact(record));
      }
    }
    return jsonResponse(404, { message: "Not Found" });
  }

  return { fetchImpl, state };
}
