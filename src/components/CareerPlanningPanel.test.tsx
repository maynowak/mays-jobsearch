import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import CareerPlanningPanel from "./CareerPlanningPanel";
import type { CareerPlanningV1 } from "../lib/career/planning";

const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
const collapsibleCss = readFileSync(
  resolve(process.cwd(), "src/career-planning-collapsible.css"),
  "utf8"
);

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
    expect(screen.getByText("Fristen: 1")).toBeInTheDocument();
    expect(screen.getByText("Wiedervorlagen: 1")).toBeInTheDocument();
    expect(screen.getByText("Interviews: 1")).toBeInTheDocument();
    expect(screen.getByText("Überfällig: 0")).toBeInTheDocument();
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveTextContent("Terminübersicht anzeigen");

    fireEvent.click(buttons[0]);
    expect(screen.getByRole("heading", { level: 5, name: "Demnächst" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 5, name: "Konkrete Termine" })).toBeInTheDocument();
    expect(screen.getByText("Deadline job")).toBeInTheDocument();
    expect(document.querySelectorAll(".career-planning__item-open")).toHaveLength(0);
  });

  it("starts collapsed while keeping the heading, counts and toggle visible", () => {
    render(
      <LangProvider>
        <CareerPlanningPanel planning={groupedPlanning} onOpenApplication={vi.fn()} />
      </LangProvider>
    );
    expect(screen.getByRole("heading", { level: 4, name: "Fristen & Kalender" })).toBeInTheDocument();
    expect(screen.getByText("Fristen: 2")).toBeInTheDocument();
    expect(screen.getByText("Wiedervorlagen: 1")).toBeInTheDocument();
    expect(screen.getByText("Interviews: 2")).toBeInTheDocument();
    expect(screen.getByText("Überfällig: 1")).toBeInTheDocument();

    const toggle = screen.getByRole("button", { name: "Terminübersicht anzeigen" });
    expect(toggle).toHaveAttribute("type", "button");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    const controls = toggle.getAttribute("aria-controls");
    expect(controls).toBeTruthy();
    const details = document.getElementById(controls as string);
    expect(details).not.toBeNull();
    expect(details).toHaveClass("career-planning__details");
    expect(details).toHaveAttribute("hidden");
    expect(screen.getAllByRole("button")).toHaveLength(1);

    expect(document.querySelector(".career-planning__groups")).toBeNull();
    expect(document.querySelector(".career-planning__group")).toBeNull();
    expect(document.querySelector(".career-planning__item")).toBeNull();
    expect(document.querySelector(".career-planning__item-open")).toBeNull();
    expect(document.querySelector(".career-planning__warnings")).toBeNull();
    expect(screen.queryByText("Overdue role")).toBeNull();
    expect(screen.queryByText("Existing warning")).toBeNull();
  });

  it("opens and closes the full schedule without leaving hidden focusable controls", () => {
    render(
      <LangProvider>
        <CareerPlanningPanel planning={groupedPlanning} onOpenApplication={vi.fn()} />
      </LangProvider>
    );
    const toggle = screen.getByRole("button", { name: "Terminübersicht anzeigen" });
    const details = document.getElementById(toggle.getAttribute("aria-controls") as string) as HTMLElement;

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveTextContent("Terminübersicht ausblenden");
    expect(details).not.toHaveAttribute("hidden");
    expect(screen.getByText("Overdue role")).toBeInTheDocument();
    expect(screen.getByText("Existing warning")).toBeInTheDocument();
    expect(document.querySelectorAll(".career-planning__group").length).toBeGreaterThan(0);

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent("Terminübersicht anzeigen");
    expect(details).toHaveAttribute("hidden");
    expect(details.innerHTML).toBe("");
    expect(screen.queryByText("Overdue role")).toBeNull();
    expect(document.querySelector(".career-planning__item-open")).toBeNull();
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("uses a native focusable button for keyboard activation", () => {
    render(
      <LangProvider>
        <CareerPlanningPanel planning={groupedPlanning} />
      </LangProvider>
    );
    const toggle = screen.getByRole("button", { name: "Terminübersicht anzeigen" });
    expect(toggle.tagName).toBe("BUTTON");
    expect(toggle).toHaveAttribute("type", "button");
    toggle.focus();
    expect(toggle).toHaveFocus();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveFocus();
  });

  it("keeps state and data intact on collapse, does not call the callback and does not persist", () => {
    const onOpenApplication = vi.fn();
    const snapshot = JSON.stringify(groupedPlanning);
    const storageKeysBefore = Object.keys(localStorage).sort();
    const sessionKeysBefore = Object.keys(sessionStorage).sort();

    const view = render(
      <LangProvider>
        <CareerPlanningPanel planning={groupedPlanning} onOpenApplication={onOpenApplication} />
      </LangProvider>
    );
    const toggle = screen.getByRole("button", { name: "Terminübersicht anzeigen" });
    fireEvent.click(toggle);
    expect(onOpenApplication).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Overdue role/ }));
    expect(onOpenApplication).toHaveBeenCalledWith("overdue-app");

    fireEvent.click(toggle);
    expect(screen.queryByText("Overdue role")).toBeNull();
    expect(JSON.stringify(groupedPlanning)).toBe(snapshot);
    expect(Object.keys(localStorage).sort()).toEqual(storageKeysBefore);
    expect(Object.keys(sessionStorage).sort()).toEqual(sessionKeysBefore);

    view.unmount();
    render(
      <LangProvider>
        <CareerPlanningPanel planning={groupedPlanning} onOpenApplication={onOpenApplication} />
      </LangProvider>
    );
    const refreshedToggle = screen.getByRole("button", { name: "Terminübersicht anzeigen" });
    expect(refreshedToggle).toHaveAttribute("aria-expanded", "false");
    expect(document.querySelector(".career-planning__groups")).toBeNull();
  });

  it("K13/K07: invokes onOpenApplication with the referenced application id", () => {
    const onOpenApplication = vi.fn();
    render(
      <LangProvider>
        <CareerPlanningPanel planning={planning} onOpenApplication={onOpenApplication} />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Terminübersicht anzeigen" }));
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
    fireEvent.click(screen.getByRole("button", { name: "Terminübersicht anzeigen" }));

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
    expect(screen.getByText("Deadlines: 0")).toBeInTheDocument();
    expect(screen.getByText("Follow-ups: 0")).toBeInTheDocument();
    expect(screen.getByText("Interviews: 0")).toBeInTheDocument();
    expect(screen.getByText("Overdue: 0")).toBeInTheDocument();
    expect(screen.queryByText("No open items.")).toBeNull();
    expect(document.querySelector(".career-planning__groups")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Show schedule" }));
    expect(screen.getByRole("button", { name: "Hide schedule" })).toBeInTheDocument();
    expect(screen.getByText("No open items.")).toBeInTheDocument();
    expect(document.querySelector(".career-planning__groups")).toBeNull();

    rerender(
      <LangProvider>
        <CareerPlanningPanel planning={groupedPlanning} />
      </LangProvider>
    );
    expect(screen.getByRole("button", { name: "Hide schedule" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("heading", { level: 5, name: "Overdue" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 5, name: "Today" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 5, name: "Upcoming" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 5, name: "Scheduled appointments" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 5, name: "Past appointments" })).toBeInTheDocument();
  });

  it("English plural labels and overdue indication are visible while collapsed", () => {
    localStorage.setItem("mj-lang", "en");
    render(
      <LangProvider>
        <CareerPlanningPanel planning={groupedPlanning} onOpenApplication={vi.fn()} />
      </LangProvider>
    );
    expect(screen.getByText("Deadlines: 2")).toBeInTheDocument();
    expect(screen.getByText("Follow-ups: 1")).toBeInTheDocument();
    expect(screen.getByText("Interviews: 2")).toBeInTheDocument();
    const overdueCount = screen.getByText("Overdue: 1");
    expect(overdueCount).toHaveClass("career-planning__count--overdue");
    expect(overdueCount).toHaveAttribute("data-overdue", "true");
    expect(screen.getByRole("button", { name: "Show schedule" })).toHaveAttribute("aria-expanded", "false");
  });

  it("N1: reserves the red border for overdue items and keeps a visible overdue text cue", () => {
    const { rerender } = render(
      <LangProvider>
        <CareerPlanningPanel planning={groupedPlanning} onOpenApplication={vi.fn()} />
      </LangProvider>
    );

    const overdueCount = screen.getByText("Überfällig: 1");
    expect(overdueCount).toHaveClass("career-planning__count--overdue");
    expect(overdueCount).toHaveAttribute("data-overdue", "true");
    expect(overdueCount.textContent).toContain("Überfällig");

    fireEvent.click(screen.getByRole("button", { name: "Terminübersicht anzeigen" }));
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

  it("declares 44px toggle, focus-visible and reduced-motion CSS contracts scoped to the panel", () => {
    expect(collapsibleCss).toMatch(/\.career-planning__toggle\s*\{[^}]*min-height:\s*44px/s);
    expect(collapsibleCss).toMatch(/\.career-planning__toggle:focus-visible\s*\{[^}]*outline:\s*3px solid/s);
    expect(collapsibleCss).toMatch(/\.career-planning__toggle:focus-visible\s*\{[^}]*outline-offset:/s);
    expect(collapsibleCss).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.career-planning__toggle[\s\S]*?transition:\s*none;[\s\S]*?animation:\s*none;[\s\S]*?\}\s*\}/
    );
    expect(collapsibleCss).not.toMatch(/(^|\n)\s*(html|body|\*|button|section)\s*\{/);
  });
});
