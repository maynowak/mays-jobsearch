import { describe, expect, it } from "vitest";
import { alphaSortKey, compareAlphaTitles, parseAlphaRange } from "./alphabeticalSort";

describe("JM-UX-55/56 alphabetical intelligence", () => {
  it("strips decoration while preserving meaningful technical title parts", () => {
    expect(alphaSortKey("  (Senior) Software Engineer")).toBe("SENIORSOFTWAREENGINEER");
    expect(alphaSortKey("• AWS Cloud Architect")).toMatch(/^AWSCLOUD/);
    expect(alphaSortKey(".NET Developer")).toMatch(/^NETDEVELOPER/);
    expect(alphaSortKey("C++ Developer")).toMatch(/^C\+\+DEVELOPER/);
    expect(alphaSortKey("C# Developer")).toMatch(/^C#DEVELOPER/);
    expect(alphaSortKey("3D Software Engineer")).toMatch(/^3DSOFTWARE/);
  });

  it("normalizes umlauts/accents and compares deterministically", () => {
    expect(alphaSortKey("Ärztliche Leitung")).toBe("ARZTLICHELEITUNG");
    expect(compareAlphaTitles("Zebra", "Ärztin")).toBeGreaterThan(0);
    expect(compareAlphaTitles("Senior 2", "Senior 10")).toBeLessThan(0);
  });

  it("parses single letters, ranges, hyphen variants and invalid input", () => {
    expect(parseAlphaRange("A")).toEqual({ range: { from: "A", to: "A" }, invalid: false });
    expect(parseAlphaRange("F–H")).toEqual({ range: { from: "F", to: "H" }, invalid: false });
    expect(parseAlphaRange("m - z")).toEqual({ range: { from: "M", to: "Z" }, invalid: false });
    expect(parseAlphaRange("H-A")).toEqual({ range: { from: "A", to: "H" }, invalid: false });
    expect(parseAlphaRange("abc")).toEqual({ range: null, invalid: true });
    expect(parseAlphaRange("")).toEqual({ range: null, invalid: false });
  });
});
