import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import CareerPlanningPanel from "./CareerPlanningPanel";
import type { CareerPlanningV1 } from "../lib/career/planning";

const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

const planning: CareerPlanningV1 = {
  asOf: "2026-12-08",
  timezone: "Europe/Berlin",
  counts: { deadlines: 1, followUps: 1, interviews: 1, overdue: 0, next7Days: 2 },
  warnings: [],
  items: [
    { id: "d", applicationId: "1", kind: "deadline", dueOn: "2026-12-09", title: "Deadline job", priority: "high", overdue: false, status: "open", source: "planning-extension" },
    { id: "f", applicationId: "1", kind: "followUp", dueOn: "2026-12-10", title: "Follow-up job", priority: "high", overdue: false, status: "open", source: "application" },
    { id: "i", applicationId: "1", kind: "interview", dueOn: "2026-12-11", title: "Interview job", priority: "high", overdue: false, status: "open", source: "application" },
  ],
};

const groupedPlanning: CareerPlanningV1 = {
  asOf: "2026-12-08",
  timezone: "Europe/Berlin",
  counts: { deadlines: 2, followUps: 1, interviews: 2, overdue: 1, next7Days: 2 },
  warnings: ["Existing warning"],
  items: [
    { id: "past-interview", applicationId: "past-app", kind: "interview", dueOn: "2026-12-01", title: "Past interview role", priority: "low", overdue: false, status: "open", source: "application" },
    { id: "overdue", applicationId: "overdue-app", kind: "followUp", dueOn: "2026-12-05", title: "Overdue role", priority: "high", overdue: true, status: "open", source: "application" },
    { id: "today", applicationId: "today-app", kind: "deadline", dueOn: "2026-12-08", title: "Today role", priority: "high", overdue: false, status: "open", source: "planning-extension" },
    { id: "future-interview", applicationId: "future-interview-app", kind: "interview", dueOn: "2026-12-12", title: "Future interview role", priority: "medium", overdue: false, status: "open", source: "application" },
    { id: "future-followup", applicationId: "future-app", kind: "followUp", dueOn: "2026-12-20", title: "Future follow-up role", priority: "low", overdue: false, status: "open", source: "application" },
  ],
};

describe("CareerPlanningPanel", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("separates deadlines, follow-ups and interviews", () => {
    render(<LangProvider><CareerPlanningPanel planning={planning} /></LangProvider>);
    expect(screen.getByRole("heading", { name: "Fristen & Kalender" })).toBeInTheDocument();
    expect(screen.getByText("Frist: 1")).toBeInTheDocument();
    expect(screen.getByText("Wiedervorlage: 1")).toBeInTheDocument();
    expect(screen.getByText("Interview: 1")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("K13/K07: invokes onOpenApplication with the referenced application id", () => {
    const onOpenApplication = vi.fn();
    render(
      <LangProvider>
        <CareerPlanningPanel planning={planning} onOpenApplication={onOpenApplication} />
      </LangProvider>
    );
    const item = screen.getByRole("button", { name: /Deadline job/ });
    fireEvent.click(item);
    expect(onOpenApplication).toHaveBeenCalledWith("1");
  });

  it("K13: groups items honestly by status and kind with localized dates and kind labels", () => {
    const onOpenApplication = vi.fn();
    render(
      <LangProvider>
        <CareerPlanningPanel planning={groupedPlanning} onOpenApplication={onOpenApplication} />
      </LangProvider>
    );

    const groupFor = (title: string) => {
      const heading = screen.getByRole("heading", { level: 5, name: title });
      const group = heading.closest(".career-planning__group") as HTMLElement;
      expect(group).not.toBeNull();
      return group;
    };

    const overdueGroup = groupFor("Überfällig");
    expect(within(overdueGroup).getByText("Overdue role")).toBeInTheDocument();
    expect(within(overdueGroup).getByRole("button", { name: /Overdue role/ })).toBeInTheDocument();

    const todayGroup = groupFor("Heute");
    expect(within(todayGroup).getByText("Today role")).toBeInTheDocument();

    const upcomingGroup = groupFor("Demnächst");
    expect(within(upcomingGroup).getByText("Future follow-up role")).toBeInTheDocument();
    expect(within(upcomingGroup).queryByText("Future interview role")).toBeNull();
    expect(within(upcomingGroup).queryByText("Past interview role")).toBeNull();

    const scheduledGroup = groupFor("Konkrete Termine");
    expect(within(scheduledGroup).getByText("Future interview role")).toBeInTheDocument();
    expect(within(scheduledGroup).queryByText("Past interview role")).toBeNull();

    const pastGroup = groupFor("Frühere Termine");
    expect(within(pastGroup).getByText("Past interview role")).toBeInTheDocument();

    expect(within(overdueGroup).getByText("Follow-up")).toBeInTheDocument();
    expect(within(todayGroup).getByText("Frist")).toBeInTheDocument();
    expect(within(scheduledGroup).getByText("Termin")).toBeInTheDocument();

    const dates = Array.from(document.querySelectorAll("time.career-planning__date"));
    expect(dates.map((date) => date.getAttribute("dateTime"))).toEqual([
      "2026-12-05",
      "2026-12-08",
      "2026-12-20",
      "2026-12-12",
      "2026-12-01",
    ]);
    for (const date of dates) {
      expect(date.textContent?.trim().length).toBeGreaterThan(0);
      expect(date.textContent).not.toMatch(/\d{1,2}:\d{2}/);
    }

    expect(screen.getByText("Existing warning")).toBeInTheDocument();
    fireEvent.click(within(todayGroup).getByRole("button", { name: /Today role/ }));
    expect(onOpenApplication).toHaveBeenCalledWith("today-app");
  });

  it("K13: shows an honest empty state and English group labels", () => {
    localStorage.setItem("mj-lang", "en");
    const empty: CareerPlanningV1 = { ...planning, items: [], counts: { deadlines: 0, followUps: 0, interviews: 0, overdue: 0, next7Days: 0 } };
    const { rerender } = render(
      <LangProvider>
        <CareerPlanningPanel planning={empty} />
      </LangProvider>
    );
    expect(screen.getByRole("heading", { name: "Deadlines & Calendar" })).toBeInTheDocument();
    expect(screen.getByText("No open items.")).toBeInTheDocument();
    expect(document.querySelector(".career-planning__groups")).toBeNull();

    rerender(
      <LangProvider>
        <CareerPlanningPanel planning={groupedPlanning} />
      </LangProvider>
    );
    expect(screen.getByRole("heading", { level: 5, name: "Overdue" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 5, name: "Today" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 5, name: "Upcoming" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 5, name: "Scheduled appointments" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 5, name: "Past appointments" })).toBeInTheDocument();
  });

  it("N1: reserves the red border for overdue items and keeps a visible overdue text cue", () => {
    const { rerender } = render(
      <LangProvider>
        <CareerPlanningPanel planning={groupedPlanning} onOpenApplication={vi.fn()} />
      </LangProvider>
    );

    const overdueItem = screen.getByText("Overdue role").closest("li") as HTMLElement;
    expect(overdueItem).toHaveClass("career-planning__item--overdue");
    expect(overdueItem).toHaveAttribute("data-overdue", "true");
    expect(within(overdueItem).getByText("Überfällig")).toBeInTheDocument();

    // A high-priority item that is not overdue keeps the neutral border.
    const todayItem = screen.getByText("Today role").closest("li") as HTMLElement;
    expect(todayItem).toHaveClass("is-high");
    expect(todayItem).not.toHaveClass("career-planning__item--overdue");
    expect(todayItem).not.toHaveAttribute("data-overdue");
    expect(within(todayItem).queryByText("Überfällig")).toBeNull();

    // Upcoming high-priority items must not receive the overdue red marker.
    rerender(
      <LangProvider>
        <CareerPlanningPanel planning={planning} onOpenApplication={vi.fn()} />
      </LangProvider>
    );
    const upcomingHighItems = [
      screen.getByText("Deadline job").closest("li") as HTMLElement,
      screen.getByText("Follow-up job").closest("li") as HTMLElement,
      screen.getByText("Interview job").closest("li") as HTMLElement,
    ];
    for (const item of upcomingHighItems) {
      expect(item).toHaveClass("is-high");
      expect(item).not.toHaveClass("career-planning__item--overdue");
      expect(item).not.toHaveAttribute("data-overdue");
      expect(within(item).queryByText("Überfällig")).toBeNull();
    }

    expect(css).not.toMatch(/\.career-planning__item\.is-high\s*\{[^}]*border-color:\s*var\(--red\)/s);
    expect(css).toMatch(/\.career-planning__item\.is-high\s*\{[^}]*border-color:\s*var\(--border\)/s);
    expect(css).toMatch(
      /\.career-planning__item--overdue,\s*\.career-planning__item\.is-high\.career-planning__item--overdue\s*\{[^}]*border-color:\s*var\(--red\)/s
    );
  });
});
