// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildPrompt } from "../../api/_lib/matching.mjs";

const dataset = JSON.parse(readFileSync(resolve(process.cwd(), "tests/fixtures/matching/synthetic-pairs.json"), "utf8"));

describe("JM-AI-QUALITY-01 synthetic evaluation dataset", () => {
  it("contains synthetic profiles/jobs and no real CV or personal data", () => {
    expect(dataset.version).toBe(1);
    expect(dataset.profiles.length).toBeGreaterThanOrEqual(10);
    expect(dataset.jobs.length).toBeGreaterThanOrEqual(10);
    const serialized = JSON.stringify(dataset);
    expect(serialized).not.toMatch(/@|email|phone|lebenslauf\.pdf/i);
  });

  it("builds a prompt for every profile/job pair with target role, description evidence and injection guard", () => {
    for (const profile of dataset.profiles) {
      const prompt = buildPrompt({
        skills: profile.skills,
        targetRole: profile.targetRoles[0],
        city: profile.city,
      }, dataset.jobs, dataset.jobs.length, 5, "de");
      expect(prompt).toContain(`Target role: ${profile.targetRoles[0]}`);
      expect(prompt).toContain("untrusted JSON data");
      expect(prompt).toContain("Synthetic");
      expect(prompt).not.toContain("email");
    }
  });
});
