import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import { computeCareerDashboard } from "../lib/career/dashboard";
import type { CareerDashboard as CareerDashboardModel, CareerDashboardScope } from "../lib/career/dashboard";
import { createCareerContext, type CareerContextV1 } from "../lib/career/knowledge";
import type { ApplicationStatus } from "../lib/applications/contractTypes";
import type { SessionApplicationV1 } from "../lib/applications/sessionApplications";
import {
  CAREER_DASHBOARD_DARK_SCHEME_QUERY,
  CAREER_DASHBOARD_THEME_STORAGE_KEY,
} from "../lib/career/dashboardTheme";
import CareerDashboard, { type CareerDashboardDrillDown, type CareerDashboardMetricKey } from "./CareerDashboard";

const scope: CareerDashboardScope = {
  asOf: "2026-12-15",
  timezone: "Europe/Berlin",
  population: "authorized-snapshot",
  synthetic: true,
};

const statuses: readonly ApplicationStatus[] = [
  ...Array.from({ length: 3 }, () => "draft" as const),
  ...Array.from({ length: 7 }, () => "submitted" as const),
  ...Array.from({ length: 4 }, () => "feedback" as const),
  ...Array.from({ length: 5 }, () => "interview" as const),
  ...Array.from({ length: 2 }, () => "offer" as const),
  ...Array.from({ length: 13 }, () => "rejected" as const),
  ...Array.from({ length: 2 }, () => "withdrawn" as const),
];

const dates: Readonly<Record<number, string>> = {
  0: "2026-01-10",
  1: "2026-01-20",
  3: "2026-02-05",
  4: "2026-02-14",
  5: "2026-03-01",
  6: "2026-03-15",
  7: "2026-03-28",
  8: "2026-04-02",
  9: "2026-04-18",
  10: "2026-05-09",
  11: "2026-05-21",
  13: "2026-06-03",
  14: "2026-06-17",
  15: "2026-07-01",
  16: "2026-07-12",
  17: "2026-08-04",
  18: "2026-08-19",
  19: "2026-09-02",
  20: "2026-09-16",
  21: "2026-09-30",
  22: "2026-10-05",
  23: "2026-10-11",
  24: "2026-10-22",
  25: "2026-11-01",
  26: "2026-11-07",
  27: "2026-11-18",
  28: "2026-11-29",
  29: "2026-12-01",
  31: "2026-12-05",
  32: "2026-12-09",
  33: "2026-12-12",
  34: "2026-12-14",
  35: "2026-12-15",
};

const unknownDateIds = new Set([2, 12, 30]);
const unknownSourceIds = new Set([0, 10, 22, 34]);

function sourceFor(index: number): string[] {
  if (unknownSourceIds.has(index)) return [];
  if (index % 3 === 0) return ["manual"];
  if (index % 3 === 1) return ["arbeitnow"];
  return ["arbeitsagentur"];
}

function syntheticApp(
  overrides: Partial<SessionApplicationV1> & { localId: string },
): SessionApplicationV1 {
  const { localId, job, ...rest } = overrides;
  return {
    schemaVersion: 1,
    localId,
    job: {
      jobId: `synthetic-job-${localId}`,
      title: `Synthetic Role ${localId}`,
      companyName: `Synthetic Company ${localId}`,
      location: ["Berlin"],
      source: ["manual"],
      jobOrigin: "manual",
      ...job,
    },
    documents: { coverLetterDraft: "", coverLetterVersions: [], documentStatus: "missing" },
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    status: "submitted",
    statusHistory: [],
    history: [],
    version: 1,
    ...rest,
  };
}

function fixtureApplications(): SessionApplicationV1[] {
  return Array.from({ length: 36 }, (_, index) => {
    const unknownDate = unknownDateIds.has(index);
    const date = dates[index];
    return syntheticApp({
      localId: `synthetic-app-${String(index).padStart(2, "0")}`,
      status: statuses[index],
      createdAt: unknownDate ? "2026-12-14T10:00:00Z" : "2026-01-01T00:00:00Z",
      updatedAt: "2026-12-14T11:00:00Z",
      job: {
        jobId: `synthetic-job-${index}`,
        title: `Synthetic Role ${index}`,
        companyName: `Synthetic Company ${index}`,
        location: ["Berlin"],
        source: sourceFor(index),
        jobOrigin: "manual",
      },
      ...(unknownDate
        ? index === 12
          ? { applicationDate: "not-a-date" }
          : index === 30
            ? { applicationDate: "2026-02-30" }
            : {}
        : { applicationDate: `${date}T00:00:00Z` }),
    });
  });
}

function fixtureContext(accepted = 3, proposed = 2): CareerContextV1 {
  const context = createCareerContext({
    documentId: "synthetic-career-context",
    language: "de",
    asOf: "2026-12-15",
  });
  return {
    ...context,
    recommendations: [
      ...Array.from({ length: accepted }, (_, index) => ({
        id: `synthetic-accepted-${index}`,
        statement: `Accepted ${index}`,
        sourceIds: ["synthetic-source-1"],
        status: "accepted" as const,
        synthetic: true,
      })),
      ...Array.from({ length: proposed }, (_, index) => ({
        id: `synthetic-proposed-${index}`,
        statement: `Proposed ${index}`,
        sourceIds: ["synthetic-source-1"],
        status: "proposed" as const,
        synthetic: true,
      })),
      {
        id: "synthetic-rejected-1",
        statement: "Rejected",
        sourceIds: ["synthetic-source-1"],
        status: "rejected" as const,
        synthetic: true,
      },
    ],
  };
}

const originalMatchMediaDescriptor = Object.getOwnPropertyDescriptor(window, "matchMedia");

function installMatchMedia(initialDark: boolean) {
  let dark = initialDark;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const addEventListener = vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
    if (type === "change") listeners.add(listener);
  });
  const removeEventListener = vi.fn(
    (type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === "change") listeners.delete(listener);
    },
  );
  const mediaQueryList = {
    get matches() {
      return dark;
    },
    media: CAREER_DASHBOARD_DARK_SCHEME_QUERY,
    onchange: null,
    addEventListener,
    removeEventListener,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(() => true),
  };
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => {
      expect(query).toBe(CAREER_DASHBOARD_DARK_SCHEME_QUERY);
      return mediaQueryList;
    }),
  });
  return {
    emit: (next: boolean) => {
      dark = next;
      for (const listener of [...listeners]) {
        listener({ matches: next, media: CAREER_DASHBOARD_DARK_SCHEME_QUERY } as MediaQueryListEvent);
      }
    },
  };
}

function restoreMatchMedia(): void {
  if (originalMatchMediaDescriptor) {
    Object.defineProperty(window, "matchMedia", originalMatchMediaDescriptor);
  } else {
    delete (window as unknown as { matchMedia?: unknown }).matchMedia;
  }
}

interface RenderOptions {
  dashboard?: CareerDashboardModel;
  applications?: SessionApplicationV1[];
  careerContext?: CareerContextV1 | null;
  hiddenMetrics?: readonly CareerDashboardMetricKey[];
  onDrillDown?: (target: CareerDashboardDrillDown) => void;
}

function renderFixture(options: RenderOptions = {}) {
  const applications = options.applications ?? fixtureApplications();
  const dashboard = options.dashboard ?? computeCareerDashboard(applications, scope);
  const view = render(
    <LangProvider>
      <CareerDashboard
        dashboard={dashboard}
        applications={applications}
        careerContext={options.careerContext === undefined ? fixtureContext() : options.careerContext}
        hiddenMetrics={options.hiddenMetrics}
        onDrillDown={options.onDrillDown}
      />
    </LangProvider>,
  );
  const root = view.container.querySelector<HTMLElement>(".career-dashboard");
  if (!root) throw new Error("career dashboard root missing");
  return { ...view, root, dashboard, applications };
}

function tooltipElement(container: HTMLElement): HTMLElement {
  const tooltip = container.querySelector<HTMLElement>(".career-dashboard__tooltip");
  if (!tooltip) throw new Error("tooltip element missing");
  return tooltip;
}

const originalTest = {
  schemaVersion: 1 as const,
  localId: "career-dashboard-1",
  job: {
    jobId: "job-1",
    title: "Engineer",
    companyName: "Synthetic",
    location: ["Berlin"],
    source: ["manual"],
    jobOrigin: "manual" as const,
  },
  documents: { coverLetterDraft: "", coverLetterVersions: [], documentStatus: "missing" as const },
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  applicationDate: "2026-11-15T00:00:00Z",
  status: "draft" as const,
  statusHistory: [],
  history: [],
  version: 1,
} satisfies SessionApplicationV1;

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem("mj-lang", "de");
});

afterEach(() => {
  cleanup();
  restoreMatchMedia();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("CareerDashboard", () => {
  it("renders scoped metrics and N/A for zero denominators", () => {
    const model = computeCareerDashboard([originalTest], { asOf: "2026-12-08T12:00:00Z", timezone: "Europe/Berlin", population: "authorized-snapshot" });
    render(<LangProvider><CareerDashboard dashboard={model} /></LangProvider>);
    expect(screen.getByRole("heading", { level: 4, name: "Career Intelligence" })).toBeInTheDocument();
    expect(screen.getAllByText("Bewerbungen").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/k\. A\./).length).toBeGreaterThan(0);
    expect(screen.getByText(/Dein Bewerbungsstand/)).toBeInTheDocument();
    expect(screen.getByText(/Zeitzone: Europe\/Berlin/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 5, name: "Datenqualität" })).toBeInTheDocument();
  });
});

describe("CareerDashboard — theme selection and persistence", () => {
  it("starts on auto light theme and follows OS scheme updates without reload", () => {
    const media = installMatchMedia(false);
    const { root } = renderFixture();
    expect(root).toHaveAttribute("data-career-theme", "premium-light");
    const heading = screen.getByRole("heading", { name: "Career Intelligence" });
    expect(window.localStorage.getItem(CAREER_DASHBOARD_THEME_STORAGE_KEY)).toBeNull();

    // Emit through the mocked listener list to mimic the media query event.
    act(() => media.emit(true));
    expect(root).toHaveAttribute("data-career-theme", "premium-light-2.5d");
    act(() => media.emit(false));
    expect(root).toHaveAttribute("data-career-theme", "premium-light");
    expect(screen.getByRole("heading", { name: "Career Intelligence" })).toBe(heading);
  });

  it("starts on auto dark when the OS prefers dark", () => {
    installMatchMedia(true);
    const { root } = renderFixture();
    expect(root).toHaveAttribute("data-career-theme", "premium-light-2.5d");
  });

  it("switches through all four manual themes via the switcher, updates data attr and persists without reload", () => {
    const media = installMatchMedia(false);
    const { root } = renderFixture();
    const heading = screen.getByRole("heading", { name: "Career Intelligence" });
    const trigger = screen.getByRole("combobox");
    expect(
      screen.getByRole("combobox", {
        name: "Design-Thema des Career Dashboards Auto · Premium Light",
      }),
    ).toBe(trigger);
    const manualThemes = [
      "premium-light",
      "premium-indigo",
      "premium-light-2.5d",
      "premium-dark",
    ] as const;

    for (const theme of manualThemes) {
      fireEvent.click(trigger);
      const option = document.querySelector<HTMLElement>(
        `[data-career-theme-option="${theme}"]`,
      );
      expect(option).not.toBeNull();
      fireEvent.click(option as HTMLElement);
      expect(root).toHaveAttribute("data-career-theme", theme);
      expect(window.localStorage.getItem(CAREER_DASHBOARD_THEME_STORAGE_KEY)).toBe(theme);
      expect(screen.getByRole("heading", { name: "Career Intelligence" })).toBe(heading);
    }

    expect(
      screen.getByRole("combobox", {
        name: "Design-Thema des Career Dashboards Premium Dark",
      }),
    ).toBe(trigger);

    // Manual selection beats OS scheme changes.
    act(() => media.emit(true));
    expect(root).toHaveAttribute("data-career-theme", "premium-dark");
    act(() => media.emit(false));
    expect(root).toHaveAttribute("data-career-theme", "premium-dark");

    // Auto is reachable again and follows the OS.
    fireEvent.click(trigger);
    fireEvent.click(
      document.querySelector<HTMLElement>('[data-career-theme-option="auto"]') as HTMLElement,
    );
    expect(root).toHaveAttribute("data-career-theme", "premium-light");
    expect(window.localStorage.getItem(CAREER_DASHBOARD_THEME_STORAGE_KEY)).toBe("auto");
    act(() => media.emit(true));
    expect(root).toHaveAttribute("data-career-theme", "premium-light-2.5d");
  });

  it("groups Zeitraum, Auflösung and Design-Thema controls in order without changing behavior", () => {
    const { container } = renderFixture();
    const actions = container.querySelector(".career-dashboard__actions") as HTMLElement;
    expect(actions).not.toBeNull();

    const groups = within(actions).getAllByRole("group");
    expect(groups.map((group) => group.getAttribute("aria-label"))).toEqual([
      "Zeitraum",
      "Auflösung",
      "Design-Thema",
    ]);

    const timeframeGroup = groups[0];
    const bucketGroup = groups[1];
    const themeGroup = groups[2];

    expect(
      within(timeframeGroup).getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["30 Tage", "90 Tage", "12 Monate", "Alle"]);
    expect(
      within(bucketGroup).getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Tag", "Woche", "Monat", "Quartal", "Jahr"]);

    // Defaults and aria-pressed semantics stay unchanged.
    expect(within(timeframeGroup).getByRole("button", { name: "Zeitraum: Alle" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(bucketGroup).getByRole("button", { name: "Monat" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(timeframeGroup).getByRole("button", { name: "30 Tage" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(within(bucketGroup).getByRole("button", { name: "Tag" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    // Concise visible group headings for filters; no redundant visible theme label.
    expect(timeframeGroup.querySelector(".career-dashboard__control-heading")?.textContent).toBe(
      "Zeitraum",
    );
    expect(bucketGroup.querySelector(".career-dashboard__control-heading")?.textContent).toBe(
      "Auflösung",
    );
    expect(themeGroup.querySelector(".career-dashboard__control-heading")).toBeNull();

    // Design theme is the last DOM control and keeps its accessible combobox.
    const combobox = within(themeGroup).getByRole("combobox");
    expect(combobox).toHaveAttribute("aria-expanded", "false");
    expect(
      Boolean(
        bucketGroup.compareDocumentPosition(themeGroup) & Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);

    // Behavior is unchanged: filters still update state and dismiss tooltips.
    fireEvent.click(within(timeframeGroup).getByRole("button", { name: "30 Tage" }));
    expect(within(timeframeGroup).getByRole("button", { name: "30 Tage" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(within(bucketGroup).getByRole("button", { name: "Tag" }));
    expect(within(bucketGroup).getByRole("button", { name: "Tag" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(combobox);
    expect(combobox).toHaveAttribute("aria-expanded", "true");
  });

  it("restores a persisted manual theme on mount", () => {
    installMatchMedia(true);
    window.localStorage.setItem(CAREER_DASHBOARD_THEME_STORAGE_KEY, "premium-indigo");
    const { root } = renderFixture();
    expect(root).toHaveAttribute("data-career-theme", "premium-indigo");
    expect(screen.getByRole("combobox")).toHaveTextContent("Premium Indigo");
  });
});

describe("CareerDashboard — opportunities, proposals and data quality", () => {
  it("shows the actual accepted recommendation count instead of a hardcoded number", () => {
    renderFixture();
    const opportunity = screen.getByRole("button", { name: "Möglichkeiten: 3" });
    expect(opportunity).toHaveTextContent("3");
    expect(opportunity).toHaveTextContent("aktive Möglichkeiten");
    expect(opportunity).toHaveTextContent("Akzeptierte Empfehlungen aus deinem Career-Kontext");
    expect(opportunity).toHaveTextContent("Merkliste");
    expect(opportunity).not.toHaveTextContent("career-context-accepted-recommendations");
    expect(opportunity).toHaveAttribute("data-context-source", "career-context-accepted-recommendations");
    cleanup();

    const sevenAccepted = fixtureContext(7, 1);
    renderFixture({ careerContext: sevenAccepted });
    expect(screen.getByRole("button", { name: "Möglichkeiten: 7" })).toBeInTheDocument();
  });

  it("shows 0 opportunities when context is absent/null and never fakes watchlist entries", () => {
    renderFixture({ careerContext: null });
    const opportunity = screen.getByRole("button", { name: "Möglichkeiten: 0" });
    expect(opportunity).toHaveTextContent("0");
    expect(opportunity).toHaveTextContent("keine akzeptierten Empfehlungen");
    expect(opportunity).toHaveTextContent("Merkliste");
    cleanup();

    const applications = fixtureApplications();
    const dashboard = computeCareerDashboard(applications, scope);
    render(
      <LangProvider>
        <CareerDashboard dashboard={dashboard} applications={applications} />
      </LangProvider>,
    );
    expect(screen.getByRole("button", { name: "Möglichkeiten: 0" })).toBeInTheDocument();
  });

  it("separates confirmed applications from unconfirmed proposals and labels synthetic data", () => {
    const { container } = renderFixture();
    expect(screen.getAllByText(/Synthetisch/).length).toBeGreaterThan(0);
    const section = container.querySelector<HTMLElement>(".career-dashboard__data-quality");
    expect(section).not.toBeNull();
    expect(section?.tagName).toBe("SECTION");
    expect(section?.getAttribute("aria-labelledby")).toBe("career-dashboard-data-quality-title");
    expect(
      within(section as HTMLElement).getByRole("heading", { level: 5, name: "Datenqualität" }),
    ).toHaveAttribute("id", "career-dashboard-data-quality-title");

    const items = Array.from(section?.querySelectorAll<HTMLElement>(".career-dashboard__dq-pill") ?? []);
    expect(items).toHaveLength(5);
    expect(items.map((item) => item.getAttribute("data-tone"))).toEqual([
      "check",
      "notice",
      "warn",
      "warn",
      "neutral",
    ]);
    expect(items.map((item) => item.querySelector(".career-dashboard__dq-glyph")?.textContent)).toEqual([
      "✓",
      "○",
      "!",
      "?",
      "≡",
    ]);
    expect(
      items.every(
        (item) =>
          item.querySelector("i")?.getAttribute("aria-hidden") === "true" &&
          item.querySelector(".career-dashboard__dq-glyph")?.getAttribute("aria-hidden") === "true",
      ),
    ).toBe(true);

    const footerText = section?.textContent ?? "";
    expect(footerText).toContain("Datenqualität");
    expect(footerText).toContain("Bestätigte Bewerbungen: 36");
    expect(footerText).toContain("Unbestätigte Vorschläge: 2 · separat");
    expect(footerText).toContain("Ohne Datum: 3");
    expect(footerText).toContain("Ohne Quellenangabe: 4");
    expect(footerText).toContain("Doppelte Eingaben: 0");
    expect(footerText).toContain("Synthetisch");
    expect(footerText).toContain(
      "Als bestätigt zählen ausschließlich gespeicherte Bewerbungen; unbestätigte Vorschläge und Möglichkeiten bleiben getrennt.",
    );
    expect(footerText).not.toContain("SessionApplicationV1");
    expect(footerText).not.toContain("Opportunities");
  });

  it("renders English data quality labels and human source labels without raw ids", () => {
    window.localStorage.setItem("mj-lang", "en");
    const { container } = renderFixture();
    const section = container.querySelector<HTMLElement>(".career-dashboard__data-quality");
    expect(section).not.toBeNull();
    expect(
      within(section as HTMLElement).getByRole("heading", { level: 5, name: "Data quality" }),
    ).toBeInTheDocument();
    const sectionText = section?.textContent ?? "";
    expect(sectionText).toContain("Confirmed applications: 36");
    expect(sectionText).toContain("Unconfirmed proposals: 2 · separate");
    expect(sectionText).toContain("Without date: 3");
    expect(sectionText).toContain("Without source: 4");
    expect(sectionText).toContain("Duplicate entries: 0");
    expect(sectionText).not.toContain("SessionApplicationV1");

    const opportunity = screen.getByRole("button", { name: "Possibilities: 3" });
    expect(opportunity).toHaveTextContent("Accepted recommendations from your career context");
    expect(opportunity).toHaveTextContent("separate from your confirmed applications");
    expect(opportunity).not.toHaveTextContent("career-context-accepted-recommendations");
    expect(screen.getByText(/Your application snapshot/)).toBeInTheDocument();
    expect(screen.getByText(/Time zone: Europe\/Berlin/)).toBeInTheDocument();
    expect(screen.getByText("Offer received")).toBeInTheDocument();
    expect(container.textContent).not.toContain("Metallic Gold");
  });
});

describe("CareerDashboard — exact KPI, legend, donut, timeline, bars and source values", () => {
  it("renders exact KPI counts, shares and denominators", () => {
    renderFixture();
    expect(screen.getByRole("button", { name: "Beworben: 7 · 19,4 % von 36" })).toHaveTextContent(
      "7",
    );
    expect(screen.getByRole("button", { name: "Warten: 4 · 11,1 % von 36" })).toHaveTextContent("4");
    expect(
      screen.getByRole("button", { name: "Gespräch: 5 · 13,9 % von 36" }),
    ).toHaveTextContent("5");
    expect(screen.getByRole("button", { name: "Angebot: 2 · 5,6 % von 36" })).toHaveTextContent("2");
    expect(screen.getByRole("button", { name: "Beworben: 7 · 19,4 % von 36" })).toHaveTextContent(
      "19,4 % von 36",
    );
  });

  it("renders all 7 status legend rows with exact counts and shares", () => {
    const { container } = renderFixture();
    const legend = container.querySelector<HTMLElement>(".career-dashboard__legend-list");
    expect(legend).not.toBeNull();
    const rows = Array.from(legend?.querySelectorAll<HTMLElement>(".career-dashboard__legend-row") ?? []);
    expect(rows).toHaveLength(7);
    expect(
      rows.map((row) => [
        row.querySelector(".career-dashboard__legend-color")?.getAttribute("data-status"),
        row.querySelector(".career-dashboard__legend-label")?.textContent,
        row.querySelector(".career-dashboard__legend-count")?.textContent,
        row.querySelector(".career-dashboard__legend-pct")?.textContent,
      ]),
    ).toEqual([
      ["prep", "Vorbereitung", "3", "8,3 %"],
      ["applied", "Beworben", "7", "19,4 %"],
      ["waiting", "Warten", "4", "11,1 %"],
      ["interview", "Gespräch", "5", "13,9 %"],
      ["offer", "Angebot", "2", "5,6 %"],
      ["rejected", "Absagen", "13", "36,1 %"],
      ["withdrawn", "Zurückgezogen", "2", "5,6 %"],
    ]);
    expect(rows.map((row) => row.getAttribute("aria-label"))).toEqual([
      "Vorbereitung: 3 · 8,3 %",
      "Beworben: 7 · 19,4 %",
      "Warten: 4 · 11,1 %",
      "Gespräch: 5 · 13,9 %",
      "Angebot: 2 · 5,6 %",
      "Absagen: 13 · 36,1 %",
      "Zurückgezogen: 2 · 5,6 %",
    ]);
  });

  it("renders the donut summary aria-label and exact proportional segments", () => {
    const { container } = renderFixture();
    const donutSvg = container.querySelector<SVGElement>(".career-dashboard__donut-svg");
    expect(donutSvg).not.toBeNull();
    expect(donutSvg?.getAttribute("aria-label")).toBe(
      "Vorbereitung: 3, Beworben: 7, Warten: 4, Gespräch: 5, Angebot: 2, Absagen: 13, Zurückgezogen: 2",
    );
    const segments = Array.from(
      container.querySelectorAll<SVGCircleElement>(".career-dashboard__donut-seg"),
    );
    expect(segments).toHaveLength(7);
    expect(segments.map((segment) => segment.getAttribute("aria-label"))).toEqual([
      "Vorbereitung: 3 · 8,3 %",
      "Beworben: 7 · 19,4 %",
      "Warten: 4 · 11,1 %",
      "Gespräch: 5 · 13,9 %",
      "Angebot: 2 · 5,6 %",
      "Absagen: 13 · 36,1 %",
      "Zurückgezogen: 2 · 5,6 %",
    ]);
    const expectedCounts = [3, 7, 4, 5, 2, 13, 2];
    let cumulative = 0;
    segments.forEach((segment, index) => {
      const percent = (expectedCounts[index] / 36) * 100;
      const dash = (segment.getAttribute("stroke-dasharray") ?? "").split(/\s+/).map(Number);
      expect(dash[0]).toBeCloseTo(percent, 6);
      expect(dash[1]).toBeCloseTo(100 - percent, 6);
      expect(Number(segment.getAttribute("stroke-dashoffset"))).toBeCloseTo(-cumulative, 6);
      cumulative += percent;
      expect(
        segment.getAttribute("pathLength") ?? segment.getAttribute("pathlength"),
      ).toBe("100");
      expect(segment.getAttribute("tabindex")).toBe("0");
      expect(segment.getAttribute("role")).toBe("button");
    });
    expect(container.querySelector(".career-dashboard__donut-center strong")?.textContent).toBe("36");
    expect(container.querySelector(".career-dashboard__donut-note")?.textContent).toContain(
      "Absagen: 13 / 36 = 36,1 %",
    );
  });

  it("renders exact timeline points, cumulative sums and bars", () => {
    const { container } = renderFixture();
    const timelineSvg = container.querySelector<SVGElement>(".career-dashboard__timeline-chart");
    const barsSvg = container.querySelector<SVGElement>(".career-dashboard__bars-chart");
    expect(timelineSvg).not.toBeNull();
    expect(barsSvg).not.toBeNull();
    const expectedList =
      "Januar 2026: 2 (2), Februar 2026: 2 (4), März 2026: 3 (7), April 2026: 2 (9), Mai 2026: 2 (11), Juni 2026: 2 (13), Juli 2026: 2 (15), August 2026: 2 (17), September 2026: 3 (20), Oktober 2026: 3 (23), November 2026: 4 (27), Dezember 2026: 6 (33)";
    expect(timelineSvg?.getAttribute("aria-label")).toBe(
      `Gesamt 33 Bewerbungen · ${expectedList}`,
    );
    expect(barsSvg?.getAttribute("aria-label")).toBe(
      "Gesamt 33 Bewerbungen: Januar 2026: 2, Februar 2026: 2, März 2026: 3, April 2026: 2, Mai 2026: 2, Juni 2026: 2, Juli 2026: 2, August 2026: 2, September 2026: 3, Oktober 2026: 3, November 2026: 4, Dezember 2026: 6",
    );

    const points = Array.from(
      container.querySelectorAll<SVGGElement>(".career-dashboard__timeline-chart [data-point-index]"),
    );
    expect(points).toHaveLength(12);
    expect(points.map((point) => point.getAttribute("data-point-index"))).toEqual(
      Array.from({ length: 12 }, (_, index) => String(index)),
    );
    expect(points.map((point) => point.getAttribute("aria-label"))).toEqual([
      "Januar 2026: 2 Bewerbungen, kumuliert 2",
      "Februar 2026: 2 Bewerbungen, kumuliert 4",
      "März 2026: 3 Bewerbungen, kumuliert 7",
      "April 2026: 2 Bewerbungen, kumuliert 9",
      "Mai 2026: 2 Bewerbungen, kumuliert 11",
      "Juni 2026: 2 Bewerbungen, kumuliert 13",
      "Juli 2026: 2 Bewerbungen, kumuliert 15",
      "August 2026: 2 Bewerbungen, kumuliert 17",
      "September 2026: 3 Bewerbungen, kumuliert 20",
      "Oktober 2026: 3 Bewerbungen, kumuliert 23",
      "November 2026: 4 Bewerbungen, kumuliert 27",
      "Dezember 2026: 6 Bewerbungen, kumuliert 33",
    ]);
    expect(points.map((point) => point.getAttribute("tabindex"))).toEqual([
      "0",
      ...Array.from({ length: 11 }, () => "-1"),
    ]);
    expect(points.every((point) => point.getAttribute("role") === "button")).toBe(true);

    const bars = Array.from(
      container.querySelectorAll<SVGGElement>(".career-dashboard__bars-chart [data-bar-index]"),
    );
    expect(bars).toHaveLength(12);
    expect(bars.map((bar) => bar.getAttribute("aria-label"))).toEqual([
      "Januar 2026: 2 Bewerbungen",
      "Februar 2026: 2 Bewerbungen",
      "März 2026: 3 Bewerbungen",
      "April 2026: 2 Bewerbungen",
      "Mai 2026: 2 Bewerbungen",
      "Juni 2026: 2 Bewerbungen",
      "Juli 2026: 2 Bewerbungen",
      "August 2026: 2 Bewerbungen",
      "September 2026: 3 Bewerbungen",
      "Oktober 2026: 3 Bewerbungen",
      "November 2026: 4 Bewerbungen",
      "Dezember 2026: 6 Bewerbungen",
    ]);
    expect(bars.map((bar) => bar.getAttribute("tabindex"))).toEqual([
      "0",
      ...Array.from({ length: 11 }, () => "-1"),
    ]);

    const timelineFoot = container.querySelector(".career-dashboard__timeline-foot");
    expect(timelineFoot?.textContent).toContain("Gesamt 33 Bewerbungen");
    expect(timelineFoot?.textContent).toContain("Ø 2,8 je Auflösung");
    expect(container.querySelector(".career-dashboard__panel--bars .career-dashboard__pill")?.textContent).toBe(
      "Summe 33",
    );
  });

  it("wraps charts in horizontal scroll containers and keeps SVG touch marks >= 24px", () => {
    const { container } = renderFixture();
    const timelineSvg = container.querySelector<SVGSVGElement>(".career-dashboard__timeline-chart");
    const barsSvg = container.querySelector<SVGSVGElement>(".career-dashboard__bars-chart");
    expect(timelineSvg).not.toBeNull();
    expect(barsSvg).not.toBeNull();
    expect(timelineSvg?.parentElement?.className).toContain("career-dashboard__chart-scroll");
    expect(barsSvg?.parentElement?.className).toContain("career-dashboard__chart-scroll");

    // 12 monthly buckets: timeline max(288, 12*24) and bars max(326, 12*27).
    expect(timelineSvg?.style.minWidth).toBe("288px");
    expect(barsSvg?.style.minWidth).toBe("326px");

    const timelineScale = 288 / 640;
    const points = Array.from(
      container.querySelectorAll<SVGGElement>(".career-dashboard__timeline-chart [data-point-index]"),
    );
    expect(points).toHaveLength(12);
    for (const point of points) {
      const hit = point.querySelector<SVGCircleElement>('circle[fill="transparent"]');
      expect(hit).not.toBeNull();
      expect(hit?.getAttribute("pointer-events")).toBe("all");
      const radius = Number(hit?.getAttribute("r"));
      expect(radius * 2 * timelineScale).toBeGreaterThanOrEqual(24);
    }

    const barsScale = 326 / 420;
    const slot = (404 - 25) / 12;
    const bars = Array.from(
      container.querySelectorAll<SVGGElement>(".career-dashboard__bars-chart [data-bar-index]"),
    );
    expect(bars).toHaveLength(12);
    for (const bar of bars) {
      const hit = bar.querySelector<SVGRectElement>('rect[fill="transparent"]');
      expect(hit).not.toBeNull();
      expect(hit?.getAttribute("pointer-events")).toBe("all");
      expect(Number(hit?.getAttribute("height")) * barsScale).toBeGreaterThanOrEqual(24);
      expect(Number(hit?.getAttribute("width"))).toBeGreaterThanOrEqual(slot);
      expect(Number(hit?.getAttribute("width")) * barsScale).toBeGreaterThanOrEqual(24);
    }

    // Dense series scale their min-width with the bucket count via the scroll wrapper.
    const bucketGroup = screen.getByRole("group", { name: "Auflösung" });
    fireEvent.click(within(bucketGroup).getByRole("button", { name: "Tag" }));
    const denseCount = container.querySelectorAll(
      ".career-dashboard__timeline-chart [data-point-index]",
    ).length;
    expect(denseCount).toBeGreaterThan(12);
    expect(
      container.querySelector<SVGSVGElement>(".career-dashboard__timeline-chart")?.style.minWidth,
    ).toBe(`${Math.max(288, denseCount * 24)}px`);
    expect(
      container.querySelector<SVGSVGElement>(".career-dashboard__bars-chart")?.style.minWidth,
    ).toBe(`${Math.max(326, denseCount * 27)}px`);
    const denseBars = Array.from(
      container.querySelectorAll<SVGGElement>(".career-dashboard__bars-chart [data-bar-index]"),
    );
    expect(denseBars).toHaveLength(denseCount);
    for (const bar of denseBars) {
      const hit = bar.querySelector<SVGRectElement>('rect[fill="transparent"]');
      expect(Number(hit?.getAttribute("width"))).toBeGreaterThanOrEqual(28);
      expect(Number(hit?.getAttribute("height"))).toBe(142);
    }
  });

  it("renders exact source rows, shares, unknown source row and known total note", () => {
    const { container } = renderFixture();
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
          row
            .querySelector<HTMLElement>(".career-dashboard__source-fill")
            ?.getAttribute("style") ?? "",
      ),
    ).toEqual([
      expect.stringContaining("--cd-source-width: 33.33%"),
      expect.stringContaining("--cd-source-width: 30.56%"),
      expect.stringContaining("--cd-source-width: 25.00%"),
      expect.stringContaining("--cd-source-width: 11.11%"),
    ]);
    expect(container.querySelector(".career-dashboard__panel--sources")?.textContent).toContain(
      "Mit Quellenangabe: 32 · ohne Quellenangabe: 4 · alle Anteile von 36 gefilterten Bewerbungen",
    );
    expect(container.querySelector(".career-dashboard__panel--sources .career-dashboard__pill")?.textContent).toBe(
      "36 bestätigt",
    );
    expect(container.querySelector(".career-dashboard__panel--sources")?.textContent).not.toContain(
      "arbeitsagentur",
    );

    // Legacy source footer uses localized labels but keeps raw ids only in data attributes.
    const footer = container.querySelector<HTMLElement>(".career-dashboard__sources");
    expect(footer).not.toBeNull();
    expect(footer?.textContent).toContain(
      "Quellenverteilung (gesamter bestätigter Bestand, ohne Zeitraum-/Statusfilter)",
    );
    expect(footer?.querySelector('[data-source-kind="manual"]')?.textContent).toContain(
      "Manuell erfasst",
    );
    expect(footer?.querySelector('[data-source-id="arbeitsagentur"]')?.textContent).toContain(
      "Bundesagentur für Arbeit",
    );
    expect(footer?.querySelector('[data-source-kind="unknown"]')?.textContent).toContain(
      "Ohne Quellenangabe",
    );
    expect(footer?.textContent).not.toContain("arbeitsagentur");
    expect(footer?.textContent).not.toContain("arbeitnow");
  });

  it("updates charts when timeframe and bucket controls are used", () => {
    const { container } = renderFixture();
    const timeframeGroup = screen.getByRole("group", { name: "Zeitraum" });
    const bucketGroup = screen.getByRole("group", { name: "Auflösung" });
    expect(within(timeframeGroup).getByRole("button", { name: "Zeitraum: Alle" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(bucketGroup).getByRole("button", { name: "Monat" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.click(within(timeframeGroup).getByRole("button", { name: "30 Tage" }));
    expect(within(timeframeGroup).getByRole("button", { name: "30 Tage" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(container.querySelector(".career-dashboard__panel-head .career-dashboard__pill")?.textContent).toBe(
      "8 bestätigt",
    );
    expect(
      container.querySelector('.career-dashboard__legend-row[aria-label="Absagen: 6 · 75,0 %"]'),
    ).not.toBeNull();
    expect(
      container.querySelector(
        '.career-dashboard__legend-row[aria-label="Zurückgezogen: 2 · 25,0 %"]',
      ),
    ).not.toBeNull();
    expect(container.querySelector('[data-status="applied"].career-dashboard__kpi')?.getAttribute("aria-label")).toBe(
      "Beworben: 0 · 0,0 % von 8",
    );
    expect(
      container.querySelector<SVGElement>(".career-dashboard__timeline-chart")?.getAttribute("aria-label"),
    ).toBe(
      "Gesamt 8 Bewerbungen · November 2026: 2 (2), Dezember 2026: 6 (8)",
    );
    expect(
      container.querySelector<HTMLElement>(".career-dashboard__rejection-panel")?.getAttribute("aria-label"),
    ).toBe("Absagen · kompakt: 6 · 75,0 % · von 8");
    expect(container.querySelector(".career-dashboard__panel--sources")?.textContent).toContain(
      "Mit Quellenangabe: 7 · ohne Quellenangabe: 1 · alle Anteile von 8 gefilterten Bewerbungen",
    );
    expect(container.querySelector(".career-dashboard__panel--sources .career-dashboard__pill")?.textContent).toBe(
      "8 bestätigt",
    );

    // Bucket control: day resolution for the same 8 applications.
    fireEvent.click(within(bucketGroup).getByRole("button", { name: "Tag" }));
    expect(within(bucketGroup).getByRole("button", { name: "Tag" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      container.querySelector<SVGElement>(".career-dashboard__timeline-chart")?.getAttribute("aria-label"),
    ).toBe(
      "Gesamt 8 Bewerbungen · 18.11.2026: 1 (1), 29.11.2026: 1 (2), 01.12.2026: 1 (3), 05.12.2026: 1 (4), 09.12.2026: 1 (5), 12.12.2026: 1 (6), 14.12.2026: 1 (7), 15.12.2026: 1 (8)",
    );
    expect(
      container.querySelectorAll(".career-dashboard__timeline-chart [data-point-index]"),
    ).toHaveLength(8);
    expect(container.querySelector(".career-dashboard__timeline-foot")?.textContent).toContain(
      "Ø 1,0 je Auflösung",
    );

    // 90d and 12m controls also apply.
    fireEvent.click(within(timeframeGroup).getByRole("button", { name: "90 Tage" }));
    expect(container.querySelector(".career-dashboard__panel-head .career-dashboard__pill")?.textContent).toBe(
      "15 bestätigt",
    );
    fireEvent.click(within(timeframeGroup).getByRole("button", { name: "12 Monate" }));
    expect(container.querySelector(".career-dashboard__panel-head .career-dashboard__pill")?.textContent).toBe(
      "33 bestätigt",
    );

    // Back to all + quarter/year buckets.
    fireEvent.click(within(timeframeGroup).getByRole("button", { name: "Zeitraum: Alle" }));
    fireEvent.click(within(bucketGroup).getByRole("button", { name: "Quartal" }));
    expect(
      container.querySelector<SVGElement>(".career-dashboard__timeline-chart")?.getAttribute("aria-label"),
    ).toBe(
      "Gesamt 33 Bewerbungen · 2026 Q1: 7 (7), 2026 Q2: 6 (13), 2026 Q3: 7 (20), 2026 Q4: 13 (33)",
    );
    fireEvent.click(within(bucketGroup).getByRole("button", { name: "Jahr" }));
    expect(
      container.querySelector<SVGElement>(".career-dashboard__timeline-chart")?.getAttribute("aria-label"),
    ).toBe("Gesamt 33 Bewerbungen · 2026: 33 (33)");
    expect(
      container.querySelectorAll(".career-dashboard__timeline-chart [data-point-index]"),
    ).toHaveLength(1);
  });
});

describe("CareerDashboard — accessible tooltip", () => {
  it("shows count/share/period/source/quality/status on hover, focus, click and hides on leave/blur/Escape", () => {
    const { container } = renderFixture();
    const tooltip = tooltipElement(container);
    expect(tooltip).toHaveAttribute("role", "tooltip");
    expect(tooltip).toHaveAttribute("aria-live", "polite");
    expect(tooltip.hidden).toBe(true);

    const kpi = screen.getByRole("button", { name: "Beworben: 7 · 19,4 % von 36" });
    fireEvent.mouseEnter(kpi);
    expect(tooltip.hidden).toBe(false);
    const kpiText = tooltip.textContent ?? "";
    expect(kpiText).toContain("Beworben");
    expect(kpiText).toContain("7");
    expect(kpiText).toContain("19,4 % von 36 Bewerbungen");
    expect(kpiText).toContain("Zeitraum");
    expect(kpiText).toContain("Alle");
    expect(kpiText).toContain("Quelle");
    expect(kpiText).toContain("bestätigter Bestand");
    expect(kpiText).toContain("Datenqualität");
    expect(kpiText).toContain("bestätigt");
    expect(kpiText).toContain("Status");
    expect(kpiText).toContain("Beworben");
    expect(kpiText).not.toContain("SMARAGDGRÜN");
    expect(kpiText).not.toContain("submitted");
    expect(kpiText).toContain("Bestätigter Bestand · exakte Anzahlen, Anteile auf 1 Dezimalstelle gerundet");
    expect(tooltip.querySelector('[data-status="applied"]')).not.toBeNull();
    fireEvent.mouseLeave(kpi);
    expect(tooltip.hidden).toBe(true);

    // Keyboard focus on a legend row.
    const legendRow = container.querySelector<HTMLElement>('[aria-label="Absagen: 13 · 36,1 %"]');
    expect(legendRow).not.toBeNull();
    fireEvent.focus(legendRow as HTMLElement);
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent).toContain("Absagen");
    expect(tooltip.textContent).not.toContain("KUPFERBRAUN");
    expect(tooltip.textContent).toContain("36,1 % von 36 Bewerbungen");
    expect(tooltip.querySelector('[data-status="rejected"]')).not.toBeNull();
    fireEvent.blur(legendRow as HTMLElement);
    expect(tooltip.hidden).toBe(true);

    // Click/touch activates (pins) tooltips for elements without drill-down.
    const sourceRow = container.querySelector<HTMLElement>('[aria-label="Manuell erfasst: 11 · 30,6 %"]');
    expect(sourceRow).not.toBeNull();
    fireEvent.click(sourceRow as HTMLElement);
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent).toContain("Manuell erfasst");
    expect(tooltip.textContent).toContain("30,6 % von 36 Bewerbungen");
    expect(tooltip.textContent).not.toContain("manual");
    expect(tooltip.textContent).not.toContain("BESTÄTIGTE QUELLE");
    fireEvent.mouseLeave(sourceRow as HTMLElement);
    expect(tooltip.hidden).toBe(false); // pinned survives leave
    fireEvent.click(sourceRow as HTMLElement);
    expect(tooltip.hidden).toBe(true); // second click unpins

    // Timeline point: period/bucket/source/quality/status "alle Status".
    const firstPoint = container.querySelector<SVGGElement>('[data-point-index="0"]');
    expect(firstPoint).not.toBeNull();
    fireEvent.focus(firstPoint as SVGGElement);
    expect(tooltip.hidden).toBe(false);
    const pointText = tooltip.textContent ?? "";
    expect(pointText).toContain("Januar 2026");
    expect(pointText).toContain("2");
    expect(pointText).toContain("6,1 % von 33 Bewerbungen · kumuliert 2");
    expect(pointText).toContain("Alle · Monat");
    expect(pointText).toContain("alle Status");
    fireEvent.blur(firstPoint as SVGGElement);
    expect(tooltip.hidden).toBe(true);

    // Escape hides a pinned tooltip.
    fireEvent.click(sourceRow as HTMLElement);
    expect(tooltip.hidden).toBe(false);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(tooltip.hidden).toBe(true);
  });

  it("shows opportunity and rejection tooltip details including unconfirmed proposals", () => {
    const { container } = renderFixture();
    const tooltip = tooltipElement(container);
    const opportunity = screen.getByRole("button", { name: "Möglichkeiten: 3" });
    fireEvent.focus(opportunity);
    const oppText = tooltip.textContent ?? "";
    expect(oppText).toContain("Möglichkeiten");
    expect(oppText).toContain("3 akzeptierte Empfehlungen aus deinem Career-Kontext");
    expect(oppText).toContain("Akzeptierte Empfehlungen aus deinem Career-Kontext");
    expect(oppText).not.toContain("career-context-accepted-recommendations");
    expect(oppText).not.toContain("ELEKTRISCHES BLAU");
    expect(oppText).toContain("Unbestätigte Vorschläge: 2 separat");
    expect(oppText).toContain("Akzeptiert");
    expect(oppText).not.toContain("accepted");
    expect(oppText).toContain("Merkliste");
    fireEvent.blur(opportunity);

    const rejection = container.querySelector<HTMLElement>(".career-dashboard__rejection-panel");
    expect(rejection).not.toBeNull();
    fireEvent.focus(rejection as HTMLElement);
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent).toContain("Absagen");
    expect(tooltip.textContent).toContain("13");
    expect(tooltip.textContent).toContain("36,1 % von 36 Bewerbungen");
    expect(tooltip.textContent).not.toContain("rejected");
    expect(tooltip.querySelector('[data-status="rejected"]')).not.toBeNull();
  });
});

describe("CareerDashboard — compact rejection panel, KPI drill-down and chart keyboard access", () => {
  it("exposes exact rejection panel numbers and calls onDrillDown for rejected on click/Enter/Space", () => {
    const onDrillDown = vi.fn();
    const { container } = renderFixture({ onDrillDown });
    const panel = container.querySelector<HTMLElement>(".career-dashboard__rejection-panel");
    expect(panel).not.toBeNull();
    expect(panel?.getAttribute("role")).toBe("button");
    expect(panel?.getAttribute("tabindex")).toBe("0");
    expect(panel?.getAttribute("aria-label")).toBe(
      "Absagen · kompakt: 13 · 36,1 % · von 36",
    );
    expect(panel?.textContent).toContain("13");
    expect(panel?.textContent).toContain("36,1 %");
    expect(panel?.textContent).toContain("13 von 36 Bewerbungen");
    expect(panel?.textContent).toContain("Kompakt");
    expect(panel?.textContent).toContain("Kompakt · alle Zahlen im Tooltip");
    expect(panel?.textContent).not.toContain("~50");

    const expected = { kind: "status", status: "rejected", label: "Absagen" };
    fireEvent.click(panel as HTMLElement);
    expect(onDrillDown).toHaveBeenLastCalledWith(expected);
    fireEvent.keyDown(panel as HTMLElement, { key: "Enter" });
    expect(onDrillDown).toHaveBeenLastCalledWith(expected);
    fireEvent.keyDown(panel as HTMLElement, { key: " " });
    expect(onDrillDown).toHaveBeenLastCalledWith(expected);
    expect(onDrillDown).toHaveBeenCalledTimes(3);
  });

  it("calls onDrillDown for KPI click and keyboard activation with the exact status", () => {
    const onDrillDown = vi.fn();
    renderFixture({ onDrillDown });
    const kpi = screen.getByRole("button", { name: "Gespräch: 5 · 13,9 % von 36" });
    fireEvent.click(kpi);
    expect(onDrillDown).toHaveBeenLastCalledWith({
      kind: "status",
      status: "interview",
      label: "Gespräch",
    });
    fireEvent.keyDown(kpi, { key: "Enter" });
    expect(onDrillDown).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(kpi, { key: " " });
    expect(onDrillDown).toHaveBeenCalledTimes(3);
    expect(onDrillDown).toHaveBeenLastCalledWith({
      kind: "status",
      status: "interview",
      label: "Gespräch",
    });
  });

  it("makes timeline points and bars keyboard accessible (arrows move active item, Enter/Space show tooltip)", () => {
    const { container } = renderFixture();
    const tooltip = tooltipElement(container);
    const timeline = container.querySelector<SVGSVGElement>(".career-dashboard__timeline-chart");
    expect(timeline).not.toBeNull();
    const point0 = container.querySelector<SVGGElement>('[data-point-index="0"]');
    const point1 = container.querySelector<SVGGElement>('[data-point-index="1"]');
    expect(point0).not.toBeNull();
    expect(point1).not.toBeNull();
    (point0 as SVGGElement).focus();
    fireEvent.keyDown(point0 as SVGGElement, { key: "ArrowRight" });
    expect(point0?.getAttribute("tabindex")).toBe("-1");
    expect(point1?.getAttribute("tabindex")).toBe("0");
    fireEvent.keyDown(point1 as SVGGElement, { key: "ArrowLeft" });
    expect(point0?.getAttribute("tabindex")).toBe("0");
    expect(point1?.getAttribute("tabindex")).toBe("-1");
    fireEvent.keyDown(point0 as SVGGElement, { key: "End" });
    const lastPoint = container.querySelector<SVGGElement>('[data-point-index="11"]');
    expect(lastPoint?.getAttribute("tabindex")).toBe("0");
    expect(point0?.getAttribute("tabindex")).toBe("-1");
    fireEvent.keyDown(lastPoint as SVGGElement, { key: "Home" });
    expect(point0?.getAttribute("tabindex")).toBe("0");
    fireEvent.keyDown(point0 as SVGGElement, { key: "Enter" });
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent).toContain("Januar 2026");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(tooltip.hidden).toBe(true);

    const bar0 = container.querySelector<SVGGElement>('[data-bar-index="0"]');
    const bar1 = container.querySelector<SVGGElement>('[data-bar-index="1"]');
    expect(bar0).not.toBeNull();
    expect(bar1).not.toBeNull();
    (bar0 as SVGGElement).focus();
    fireEvent.keyDown(bar0 as SVGGElement, { key: "ArrowRight" });
    expect(bar0?.getAttribute("tabindex")).toBe("-1");
    expect(bar1?.getAttribute("tabindex")).toBe("0");
    fireEvent.keyDown(bar1 as SVGGElement, { key: "End" });
    const lastBar = container.querySelector<SVGGElement>('[data-bar-index="11"]');
    expect(lastBar?.getAttribute("tabindex")).toBe("0");
    fireEvent.keyDown(lastBar as SVGGElement, { key: "Enter" });
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent).toContain("Dezember 2026");
    expect(tooltip.textContent).toContain("6");
  });
});

describe("CareerDashboard — honest empty, unknown-date and no-input states", () => {
  it("renders honest empty states with no NaN/undefined/fake values", () => {
    const { container } = renderFixture({
      applications: [],
      careerContext: null,
    });
    expect(screen.getByRole("button", { name: "Möglichkeiten: 0" })).toHaveTextContent(
      "keine akzeptierten Empfehlungen",
    );
    expect(container.querySelector(".career-dashboard__donut-svg")).toBeNull();
    expect(container.querySelector(".career-dashboard__donut-stage")?.textContent).toContain(
      "Keine Daten",
    );
    expect(container.querySelector(".career-dashboard__panel")?.textContent).toContain("0 bestätigt");
    expect(
      container.querySelector('[data-status="applied"].career-dashboard__kpi')?.getAttribute("aria-label"),
    ).toBe("Beworben: 0 · k. A.");
    const legendRows = Array.from(
      container.querySelectorAll<HTMLElement>(".career-dashboard__legend-row"),
    );
    expect(legendRows).toHaveLength(7);
    expect(legendRows.every((row) => row.textContent?.includes("k. A."))).toBe(true);
    expect(legendRows.every((row) => row.querySelector(".career-dashboard__legend-count")?.textContent === "0")).toBe(
      true,
    );
    expect(container.textContent).toContain("Keine Bewerbungen mit bekanntem Datum im Zeitraum.");
    expect(container.textContent).toContain("Keine datierten Bewerbungen für Balken.");
    expect(container.textContent).toContain("Keine Quellenangaben im Zeitraum.");
    const rejection = container.querySelector<HTMLElement>(".career-dashboard__rejection-panel");
    expect(rejection?.getAttribute("aria-label")).toBe(
      "Absagen · kompakt: Keine Absagen im Zeitraum",
    );
    const footer = container.querySelector(".career-dashboard__data-quality");
    expect(footer?.textContent).toContain("Bestätigte Bewerbungen: 0");
    expect(footer?.textContent).toContain("Unbestätigte Vorschläge: 0 · separat");
    expect(footer?.textContent).toContain("Ohne Datum: 0");
    expect(footer?.textContent).toContain("Ohne Quellenangabe: 0");
    expect(footer?.textContent).toContain("Doppelte Eingaben: 0");
    // qualityNoChartInput note must not appear when [] was explicitly passed.
    expect(footer?.textContent).not.toContain("Keine Bewerbungsdaten für die Diagramme übergeben");
    const bodyText = container.textContent ?? "";
    expect(bodyText).not.toMatch(/\bNaN\b|\bundefined\b|\bInfinity\b/);
    expect(bodyText).not.toContain("12 aktive");
  });

  it("handles unknown/invalid application dates honestly without falling back to createdAt", () => {
    const unknownOnly = [
      syntheticApp({
        localId: "unknown-missing",
        status: "submitted",
        createdAt: "2026-12-14T10:00:00Z",
        updatedAt: "2026-12-14T10:00:00Z",
        job: { jobId: "j1", title: "T", companyName: "C", location: ["Berlin"], source: ["manual"] },
      }),
      syntheticApp({
        localId: "unknown-invalid",
        status: "rejected",
        applicationDate: "not-a-date",
        createdAt: "2026-12-14T10:00:00Z",
        updatedAt: "2026-12-14T10:00:00Z",
        job: { jobId: "j2", title: "T", companyName: "C", location: ["Berlin"], source: ["arbeitnow"] },
      }),
    ];
    const { container } = renderFixture({
      applications: unknownOnly,
      careerContext: null,
    });
    expect(container.querySelector(".career-dashboard__timeline-chart")).toBeNull();
    expect(container.querySelector(".career-dashboard__bars-chart")).toBeNull();
    expect(container.textContent).toContain("Keine Bewerbungen mit bekanntem Datum im Zeitraum.");
    expect(container.textContent).toContain("Keine datierten Bewerbungen für Balken.");
    expect(
      container.querySelector('.career-dashboard__legend-row[aria-label="Beworben: 1 · 50,0 %"]'),
    ).not.toBeNull();
    expect(
      container.querySelector('.career-dashboard__legend-row[aria-label="Absagen: 1 · 50,0 %"]'),
    ).not.toBeNull();
    expect(screen.getByRole("button", { name: "Beworben: 1 · 50,0 % von 2" })).toBeInTheDocument();
    const footer = container.querySelector(".career-dashboard__data-quality");
    expect(footer?.textContent).toContain("Ohne Datum: 2");
    expect(footer?.textContent).toContain("Bestätigte Bewerbungen: 2");
    expect(container.querySelector<HTMLElement>(".career-dashboard__rejection-panel")?.getAttribute("aria-label")).toBe(
      "Absagen · kompakt: 1 · 50,0 % · von 2",
    );
    // No December bucket was invented from createdAt.
    expect(container.querySelector(".career-dashboard__timeline-chart")).toBeNull();
  });

  it("shows the no-chart-input note when applications prop is omitted while legacy metrics still render", () => {
    const model = computeCareerDashboard([originalTest], {
      asOf: "2026-12-08T12:00:00Z",
      timezone: "Europe/Berlin",
      population: "authorized-snapshot",
    });
    const { container } = render(
      <LangProvider>
        <CareerDashboard dashboard={model} hiddenMetrics={["totalApplications", "drafts"]} />
      </LangProvider>,
    );
    const footer = container.querySelector(".career-dashboard__data-quality");
    expect(footer?.textContent).toContain(
      "Keine Bewerbungsdaten für die Diagramme übergeben — die Kennzahlen unten bleiben unverändert.",
    );
    const stockGroup = container.querySelector<HTMLElement>('[data-kpi-group="stock"]');
    expect(stockGroup).not.toBeNull();
    expect(within(stockGroup as HTMLElement).queryByText("Bewerbungen")).toBeNull();
    expect(within(stockGroup as HTMLElement).queryByText("Entwürfe")).toBeNull();
    expect(within(stockGroup as HTMLElement).getByText("Aktiv")).toBeInTheDocument();
    expect(container.querySelector('[data-kpi-group="results"]')).not.toBeNull();
    expect(container.querySelector('[data-kpi-group="due"]')).not.toBeNull();
  });
});

describe("CareerDashboard — legacy metrics, hiddenMetrics and k.A. preservation", () => {
  it("keeps legacy metric groups and values intact with and without hiddenMetrics", () => {
    const { container, dashboard } = renderFixture();
    const modelBefore = JSON.stringify(dashboard);
    const stockGroup = container.querySelector<HTMLElement>('[data-kpi-group="stock"]');
    expect(stockGroup).not.toBeNull();
    expect(within(stockGroup as HTMLElement).getByText("Bewerbungen")).toBeInTheDocument();
    expect(within(stockGroup as HTMLElement).getByText("36")).toBeInTheDocument();
    expect(within(stockGroup as HTMLElement).getByText("Aktiv")).toBeInTheDocument();
    expect(within(stockGroup as HTMLElement).getByText("18")).toBeInTheDocument();
    expect(within(stockGroup as HTMLElement).getByText("Entwürfe")).toBeInTheDocument();
    expect(within(stockGroup as HTMLElement).getByText("3")).toBeInTheDocument();

    const resultsGroup = container.querySelector<HTMLElement>('[data-kpi-group="results"]');
    expect(resultsGroup).not.toBeNull();
    expect(within(resultsGroup as HTMLElement).getByText("Rückmeldungsquote")).toBeInTheDocument();
    expect(within(resultsGroup as HTMLElement).getByText("77%")).toBeInTheDocument();
    expect(within(resultsGroup as HTMLElement).getByText("24/31")).toBeInTheDocument();
    expect(within(resultsGroup as HTMLElement).getByText("Interviews (Status/Termine)")).toBeInTheDocument();
    expect(within(resultsGroup as HTMLElement).getByText("Angebote")).toBeInTheDocument();
    expect(JSON.stringify(dashboard)).toBe(modelBefore);
  });

  it("hides only the requested metric keys/groups and shows k.A. for zero denominators", () => {
    const onDrillDown = vi.fn();
    const { container, dashboard } = renderFixture({
      hiddenMetrics: ["totalApplications", "drafts", "overdue", "next7", "interviews7", "stale"],
      onDrillDown,
    });
    const stockGroup = container.querySelector<HTMLElement>('[data-kpi-group="stock"]');
    expect(stockGroup).not.toBeNull();
    expect(within(stockGroup as HTMLElement).queryByText("Bewerbungen")).toBeNull();
    expect(within(stockGroup as HTMLElement).queryByText("Entwürfe")).toBeNull();
    expect(within(stockGroup as HTMLElement).getByText("Aktiv")).toBeInTheDocument();
    expect(container.querySelector('[data-kpi-group="due"]')).toBeNull();
    // Model still carries every legacy metric even when hidden visually.
    expect(dashboard.totalApplications.value).toBe(36);
    expect(dashboard.drafts.value).toBe(3);
    expect(dashboard.staleDrafts.value).toBe(0);
    cleanup();

    const emptyModel = computeCareerDashboard([], scope);
    const view = render(
      <LangProvider>
        <CareerDashboard dashboard={emptyModel} applications={[]} />
      </LangProvider>,
    );
    const results = view.container.querySelector<HTMLElement>('[data-kpi-group="results"]');
    expect(results).not.toBeNull();
    expect(within(results as HTMLElement).getByText("Rückmeldungsquote")).toBeInTheDocument();
    expect(within(results as HTMLElement).getAllByText("k. A.").length).toBeGreaterThan(0);
    expect(within(results as HTMLElement).getByText("zero denominator")).toBeInTheDocument();
  });
});
