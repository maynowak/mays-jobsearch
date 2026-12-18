import { describe, expect, it } from "vitest";
import {
  careerSourceDisplay,
  careerSourceKind,
  careerSourceKindLabel,
  careerSourceLabel,
} from "./sourceLabels";

describe("career source labels", () => {
  it("maps known technical source ids to localized human labels", () => {
    expect(careerSourceLabel("manual", "de")).toBe("Manuell erfasst");
    expect(careerSourceLabel("manual", "en")).toBe("Manual entry");
    expect(careerSourceLabel("arbeitsagentur", "de")).toBe("Bundesagentur für Arbeit");
    expect(careerSourceLabel("arbeitsagentur", "en")).toBe("Federal Employment Agency");
    expect(careerSourceLabel("arbeitnow", "de")).toBe("Arbeitnow");
    expect(careerSourceLabel("arbeitnow", "en")).toBe("Arbeitnow");
  });

  it("maps unknown, empty and missing source ids to an honest localized label", () => {
    for (const value of ["unknown", "", "   ", null, undefined]) {
      expect(careerSourceLabel(value, "de")).toBe("Ohne Quellenangabe");
      expect(careerSourceLabel(value, "en")).toBe("No source given");
      expect(careerSourceKind(value)).toBe("unknown");
    }
  });

  it("uses a human external fallback for other ids without exposing the raw id", () => {
    const display = careerSourceDisplay("stepstone", "de");
    expect(display).toEqual({
      id: "stepstone",
      label: "Externe Quelle",
      kind: "external",
    });
    expect(careerSourceLabel("stepstone", "en")).toBe("External source");
    expect(careerSourceLabel("stepstone", "de")).not.toContain("stepstone");
    expect(careerSourceLabel("stepstone", "en")).not.toContain("stepstone");
  });

  it("classifies manual, external and unknown sources with normalized ids", () => {
    expect(careerSourceKind("manual")).toBe("manual");
    expect(careerSourceKind(" Manual ")).toBe("manual");
    expect(careerSourceKind("arbeitsagentur")).toBe("external");
    expect(careerSourceKind("arbeitnow")).toBe("external");
    expect(careerSourceKind("stepstone")).toBe("external");
    expect(careerSourceKind("unknown")).toBe("unknown");
    expect(careerSourceKind("")).toBe("unknown");
    expect(careerSourceKind(null)).toBe("unknown");

    expect(careerSourceKindLabel("manual", "de")).toBe("Manuell erfasst");
    expect(careerSourceKindLabel("manual", "en")).toBe("Manual entry");
    expect(careerSourceKindLabel("external", "de")).toBe("Externe Quelle");
    expect(careerSourceKindLabel("external", "en")).toBe("External source");
    expect(careerSourceKindLabel("unknown", "de")).toBe("Ohne Quellenangabe");
    expect(careerSourceKindLabel("unknown", "en")).toBe("No source given");
  });

  it("preserves provenance id in the display helper while trimming whitespace", () => {
    expect(careerSourceDisplay(" arbeitsagentur ", "de")).toEqual({
      id: "arbeitsagentur",
      label: "Bundesagentur für Arbeit",
      kind: "external",
    });
    expect(careerSourceDisplay("manual", "en")).toEqual({
      id: "manual",
      label: "Manual entry",
      kind: "manual",
    });
    expect(careerSourceDisplay(null, "de").id).toBe("");
  });
});
