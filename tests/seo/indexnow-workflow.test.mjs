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

  it("gates automatic submission on the canonical production host", () => {
    expect(workflow).toContain("deployment_status.state == 'success'");
    expect(workflow).toContain(
      "startsWith(github.event.deployment_status.environment_url, 'https://www.mays-job-matcher.app')"
    );
    expect(workflow).not.toContain("mays-jobsearch.vercel.app");
    expect(workflow).not.toContain("mays-job-matcher.vercel.app");
  });

  it("keeps the workflow read-only and does not bypass controls", () => {
    expect(workflow).toContain("contents: read");
    expect(workflow).not.toContain("--admin");
    expect(workflow).not.toContain("force-push");
  });
});
