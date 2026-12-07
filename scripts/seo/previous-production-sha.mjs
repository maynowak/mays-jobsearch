#!/usr/bin/env node
// JM-SEO-MULTI-ENGINE-INDEXING-02 — previous successful production deployment.
//
// Reads GitHub Deployments for the actual Vercel environment name
// `Production – mays-job-matcher` and returns the previous successful SHA.
// This avoids diffing only the last commit and prevents a false "no changes"
// result after a merge/squash.

import { pathToFileURL } from "node:url";

const PRODUCTION_ENV = /^Production\s*[–-]\s*mays-job-matcher$/;

export async function findPreviousProductionSha({
  token,
  repository,
  currentSha,
  apiBase = "https://api.github.com",
  fetchImpl = globalThis.fetch,
} = {}) {
  if (!token || !repository || !currentSha) {
    throw new Error("token, repository and currentSha are required");
  }
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const deploymentsResponse = await fetchImpl(
    `${apiBase}/repos/${repository}/deployments?per_page=50`,
    { headers }
  );
  if (deploymentsResponse.status !== 200) {
    throw new Error(`deployments API returned HTTP ${deploymentsResponse.status}`);
  }
  const deployments = await deploymentsResponse.json();
  for (const deployment of deployments) {
    if (!PRODUCTION_ENV.test(String(deployment.environment ?? ""))) continue;
    if (deployment.sha === currentSha) continue;
    const statusesResponse = await fetchImpl(
      `${apiBase}/repos/${repository}/deployments/${deployment.id}/statuses?per_page=20`,
      { headers }
    );
    if (statusesResponse.status !== 200) continue;
    const statuses = await statusesResponse.json();
    if (statuses.some((status) => status.state === "success")) return deployment.sha;
  }
  return null;
}

async function main() {
  const argv = process.argv.slice(2);
  let currentSha = process.env.CURRENT_SHA ?? "";
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--current") currentSha = argv[++i];
    else if (argv[i] === "--help" || argv[i] === "-h") {
      console.log("Usage: CURRENT_SHA=<sha> GITHUB_TOKEN=<token> GITHUB_REPOSITORY=<owner/repo> node scripts/seo/previous-production-sha.mjs [--current <sha>]");
      return 0;
    } else throw new Error(`unknown argument: ${argv[i]}`);
  }
  try {
    const sha = await findPreviousProductionSha({
      token: process.env.GITHUB_TOKEN,
      repository: process.env.GITHUB_REPOSITORY,
      currentSha,
      apiBase: process.env.GITHUB_API_URL || "https://api.github.com",
    });
    if (sha) process.stdout.write(`${sha}\n`);
    return 0;
  } catch (error) {
    console.error(`previous production deployment: ${error.message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((code) => process.exit(code));
}
