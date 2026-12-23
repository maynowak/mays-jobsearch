import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import type { CareerDashboardChartData } from "../../lib/career/dashboardAnalytics";
import SourcesChart, { type SourcesChartCopy } from "./SourcesChart";
import type {
  CareerChartInteractions,
  CareerTooltipModel,
} from "./CareerTooltip";

const SOURCES: CareerDashboardChartData["sources"] = [
  { id: "arbeitsagentur", label: "arbeitsagentur", count: 12, share: 12 / 36 },
  { id: "manual", label: "manual", count: 11, share: 11 / 36 },
  { id: "arbeitnow", label: "arbeitnow", count: 9, share: 9 / 36 },
];

const COPY_DE: SourcesChartCopy = {
  empty: "Keine Quellenangaben im Zeitraum.",
  unknownLabel: "Ohne Quellenangabe",
  knownTotalLabel: "Mit Quellenangabe",
  withoutSourceLabel: "ohne Quellenangabe",
  roundingNote: "Prozente auf eine Dezimalstelle gerundet; die Summe kann rundungsbedingt geringfügig von 100 % abweichen.",
};

const COPY_EN: SourcesChartCopy = {
  empty: "No source information in this period.",
  unknownLabel: "No source given",
  knownTotalLabel: "With source",
  withoutSourceLabel: "without source",
  roundingNote: "Percentages rounded to one decimal place; the sum can deviate slightly from 100% due to rounding.",
};

function interactions(): CareerChartInteractions {
  return {
    enter: vi.fn(),
    leave: vi.fn(),
    focus: vi.fn(),
    blur: vi.fn(),
    activate: vi.fn(),
    keyActivate: vi.fn(),
    escape: vi.fn(),
  };
}

function renderChart(overrides: Partial<ComponentProps<typeof SourcesChart>> = {}) {
  const tooltipFor = vi.fn(
    (
      id: string,
      label: string,
      count: number,
      share: number | null,
      denominator: number,
    ): CareerTooltipModel => ({
      title: label,
      chip: id,
      statusKey: null,
      count: String(count),
      share: share === null ? "N/A" : `${(share * 100).toFixed(1)}%`,
      rows: [],
      foot: `${id}:${denominator}`,
    }),
  );
  const chartInteractions = overrides.interactions ?? interactions();
  const view = render(
    <SourcesChart
      sources={SOURCES}
      unknownSourceApplications={4}
      filteredApplications={36}
      lang="de"
      copy={COPY_DE}
      naLabel="k. A."
      tooltipFor={tooltipFor}
      interactions={chartInteractions}
      {...overrides}
    />,
  );
  return { ...view, tooltipFor, chartInteractions };
}

describe("SourcesChart — localized source presentation", () => {
  it("renders German human source labels, kinds and exact shares without raw ids", () => {
    const { container, tooltipFor } = renderChart();
    const rows = Array.from(
      container.querySelectorAll<HTMLElement>(".career-dashboard__source-row"),
    );
    expect(rows).toHaveLength(4);
    expect(
      rows.map((row) => [
        row.getAttribute("data-source"),
        row.getAttribute("data-source-id"),
        row.getAttribute("data-source-kind"),
        row.getAttribute("aria-label"),
        row.querySelector(".career-dashboard__source-name")?.textContent,
        row.querySelector(".career-dashboard__source-val")?.textContent,
      ]),
    ).toEqual([
      ["1", "arbeitsagentur", "external", "Bundesagentur für Arbeit: 12 · 33,3 %", "Bundesagentur für Arbeit", "12"],
      ["2", "manual", "manual", "Manuell erfasst: 11 · 30,6 %", "Manuell erfasst", "11"],
      ["3", "arbeitnow", "external", "Arbeitnow: 9 · 25,0 %", "Arbeitnow", "9"],
      [null, null, "unknown", "Ohne Quellenangabe: 4 · 11,1 %", "Ohne Quellenangabe", "4"],
    ]);
    expect(
      rows.map(
        (row) =>
          row.querySelector<HTMLElement>(".career-dashboard__source-fill")?.getAttribute("style") ?? "",
      ),
    ).toEqual([
      expect.stringContaining("--cd-source-width: 33.33%"),
      expect.stringContaining("--cd-source-width: 30.56%"),
      expect.stringContaining("--cd-source-width: 25.00%"),
      expect.stringContaining("--cd-source-width: 11.11%"),
    ]);
    expect(container.textContent).not.toContain("arbeitsagentur");
    expect(container.textContent).not.toContain("manual");
    expect(container.textContent).not.toContain("arbeitnow");

    expect(tooltipFor).toHaveBeenCalledWith(
      "arbeitsagentur",
      "Bundesagentur für Arbeit",
      12,
      12 / 36,
      36,
    );
    expect(tooltipFor).toHaveBeenCalledWith("manual", "Manuell erfasst", 11, 11 / 36, 36);
    expect(tooltipFor).toHaveBeenCalledWith("arbeitnow", "Arbeitnow", 9, 9 / 36, 36);
    expect(tooltipFor).toHaveBeenCalledWith("unknown", "Ohne Quellenangabe", 4, 4 / 36, 36);
    expect(container.querySelector(".career-dashboard__donut-note")?.textContent).toBe(
      "Mit Quellenangabe: 32 · ohne Quellenangabe: 4 · alle Anteile von 36 gefilterten Bewerbungen",
    );
    expect(container.querySelector(".career-dashboard__source-rounding")?.textContent).toBe(
      "Prozente auf eine Dezimalstelle gerundet; die Summe kann rundungsbedingt geringfügig von 100 % abweichen.",
    );
  });

  it("renders English human source labels and the English known/unknown note", () => {
    const { container } = renderChart({ lang: "en", copy: COPY_EN, naLabel: "N/A" });
    const rows = Array.from(
      container.querySelectorAll<HTMLElement>(".career-dashboard__source-row"),
    );
    expect(
      rows.map((row) => [
        row.getAttribute("data-source-kind"),
        row.querySelector(".career-dashboard__source-name")?.textContent,
        row.getAttribute("aria-label"),
      ]),
    ).toEqual([
      ["external", "Federal Employment Agency", "Federal Employment Agency: 12 · 33.3%"],
      ["manual", "Manual entry", "Manual entry: 11 · 30.6%"],
      ["external", "Arbeitnow", "Arbeitnow: 9 · 25.0%"],
      ["unknown", "No source given", "No source given: 4 · 11.1%"],
    ]);
    expect(container.querySelector(".career-dashboard__donut-note")?.textContent).toBe(
      "With source: 32 · without source: 4 · all shares based on 36 filtered applications",
    );
    expect(container.textContent).not.toContain("arbeitsagentur");
  });

  it("uses an external fallback label for unknown provider ids and keeps provenance in data attributes", () => {
    const { container } = renderChart({
      sources: [{ id: "stepstone", label: "stepstone", count: 2, share: 1 }],
      unknownSourceApplications: 0,
      filteredApplications: 2,
    });
    const row = container.querySelector<HTMLElement>(".career-dashboard__source-row");
    expect(row).not.toBeNull();
    expect(row?.getAttribute("data-source-id")).toBe("stepstone");
    expect(row?.getAttribute("data-source-kind")).toBe("external");
    expect(row?.querySelector(".career-dashboard__source-name")?.textContent).toBe(
      "Externe Quelle",
    );
    expect(row?.getAttribute("aria-label")).toBe("Externe Quelle: 2 · 100,0 %");
    expect(container.textContent).not.toContain("stepstone");
  });

  it("keeps keyboard/click tooltip wiring and accessible names for rows", () => {
    const { container, tooltipFor, chartInteractions } = renderChart();
    const row = container.querySelector<HTMLElement>(".career-dashboard__source-row");
    expect(row).not.toBeNull();
    expect(row?.getAttribute("role")).toBe("button");
    expect(row?.getAttribute("tabindex")).toBe("0");
    expect(row?.querySelector(".career-dashboard__source-track")?.getAttribute("aria-hidden")).toBe(
      "true",
    );

    fireEvent.mouseEnter(row as HTMLElement);
    expect(chartInteractions.enter).toHaveBeenCalledTimes(1);
    expect(chartInteractions.enter).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Bundesagentur für Arbeit" }),
      expect.anything(),
    );

    fireEvent.keyDown(row as HTMLElement, { key: "Enter" });
    expect(chartInteractions.keyActivate).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Bundesagentur für Arbeit" }),
      undefined,
      expect.anything(),
    );
    expect(chartInteractions.escape).toHaveBeenCalledTimes(1);
    expect(tooltipFor).toHaveBeenCalledTimes(4);
  });
});
