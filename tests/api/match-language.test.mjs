// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildPrompt } from "../../api/_lib/matching.mjs";

const jobs = [{ slug: "j1", title: "Engineer", company_name: "Example", location: ["Berlin"], tags: ["Java"], source: ["arbeitnow"] }];

describe("JM-UX-52 AI output language", () => {
  it("requests German match text when the application language is German", () => {
    const prompt = buildPrompt({ skills: "Java" }, jobs, 1, 1, "de");
    expect(prompt).toContain("Write all \"why\" and \"prepare\" text in the requested output language: German");
    expect(prompt).toContain("Preserve the job title, company, technologies and requirements");
  });

  it("requests English match text for English and keeps the existing JSON contract", () => {
    const prompt = buildPrompt({ skills: "Java" }, jobs, 1, 1, "en");
    expect(prompt).toContain("requested output language: English");
    expect(prompt).toContain('"matches"');
    expect(prompt).not.toContain("additional request");
  });
});
