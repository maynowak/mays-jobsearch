import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path) => readFileSync(join(process.cwd(), path), "utf8");

describe("permanent SEO gate wiring", () => {
  it("builds production artifacts before release verification on PRs", () => {
    const workflow = read(".github/workflows/release-classification.yml");
    const build = workflow.indexOf("run: npm run build");
    const verify = workflow.indexOf("run: npm run release:verify");
    expect(build).toBeGreaterThan(-1);
    expect(verify).toBeGreaterThan(build);
  });

  it("runs the build-artifact gate on main pushes", () => {
    const workflow = read(".github/workflows/seo-gates.yml");
    expect(workflow).toMatch(/push:\s*\n\s*branches:\s*\[main\]/);
    expect(workflow).toContain("run: npm run build");
    expect(workflow).toContain("run: npm run seo:build");
  });

  it("derives the build-artifact routes from the generated sitemap", () => {
    const gate = read("scripts/seo/validate-build-artifacts.mjs");
    expect(gate).toContain("readSitemapRoutes");
    expect(gate).toContain("discovery.routes");
    expect(gate).not.toContain("for (const route of PUBLIC_ROUTES)");
  });

  it("keeps production validation on the shared public route contract", () => {
    const validator = read("scripts/seo/validate-production.mjs");
    expect(validator).toContain("routes = PUBLIC_INDEXABLE_ROUTES");
    expect(validator).toContain("for (const route of routes)");
  });
});
