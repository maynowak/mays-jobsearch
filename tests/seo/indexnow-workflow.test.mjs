// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(
  resolve(process.cwd(), ".github/workflows/indexnow-submit.yml"),
  "utf8"
);

describe("IndexNow workflow policy", () => {
  it("is prepared for production deployment status and manual dry-runs", () => {
    expect(workflow).toContain("deployment_status:");
    expect(workflow).toContain("workflow_dispatch:");
    expect(workflow).toContain("INDEXNOW_ENABLED");
    expect(workflow).toContain("--submit");
  });

  it("uses the actual production environment and exact canonical validation", () => {
    expect(workflow).toContain("Production – mays-job-matcher");
    expect(workflow).toContain("validate-production.mjs");
    expect(workflow).toContain("--sha \"$DEPLOY_SHA\"");
    expect(workflow).not.toContain(
      "startsWith(github.event.deployment_status.environment_url"
    );
    expect(workflow).toContain("deployments: read");
  });

  it("resolves a paginated, deployment-specific predecessor and fails closed", () => {
    expect(workflow).toContain("previous-production-sha.mjs");
    expect(workflow).toContain("--current-deployment-id");
    expect(workflow).toContain("--current-created-at");
    expect(workflow).toContain("git diff --name-only \"$PREVIOUS\" \"$DEPLOY_SHA\"");
    expect(workflow).toContain("BLOCKED: previous production deployment could not be resolved");
    expect(workflow).toContain("BLOCKED: predecessor commit");
    expect(workflow).toContain("allow_initial");
    expect(workflow).toContain("--all-public");
  });

  it("does not turn a missing predecessor into an automatic all-public submission", () => {
    expect(workflow).not.toMatch(/initial=true[\s\S]{0,120}PREVIOUS/);
    expect(workflow).toContain("no automatic all-public submission");
    expect(workflow).toContain("deployment id/timestamp missing");
  });

  it("only records a submission marker for an accepted submission", () => {
    expect(workflow).toContain("--result-file indexnow-result.json");
    expect(workflow).toContain("steps.submission.outputs.accepted == 'true'");
    expect(workflow).toContain("submitted=false");
    expect(workflow).toContain("accepted=false");
  });

  it("prevents duplicate submissions for the same deployment SHA", () => {
    expect(workflow).toContain("actions/cache@v4");
    expect(workflow).toContain("indexnow-submitted-${{ env.DEPLOY_SHA }}");
    expect(workflow).toContain("cache-hit != 'true'");
  });

  it("never targets preview or alternative Vercel hosts", () => {
    expect(workflow).not.toContain("mays-jobsearch.vercel.app");
    expect(workflow).not.toContain("mays-job-matcher.vercel.app");
    expect(workflow).not.toContain("--admin");
    expect(workflow).not.toContain("force-push");
  });
});
