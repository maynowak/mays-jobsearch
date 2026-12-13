import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { LangProvider } from "../i18n";
import CareerPlanningPanel from "./CareerPlanningPanel";

describe("CareerPlanningPanel", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));

  it("separates deadlines, follow-ups and interviews", () => {
    render(<LangProvider><CareerPlanningPanel planning={{
      asOf: "2026-12-08", timezone: "Europe/Berlin",
      counts: { deadlines: 1, followUps: 1, interviews: 1, overdue: 0, next7Days: 2 },
      warnings: [],
      items: [
        { id: "d", applicationId: "1", kind: "deadline", dueOn: "2026-12-09", title: "Deadline job", priority: "high", overdue: false, status: "open", source: "planning-extension" },
        { id: "f", applicationId: "1", kind: "followUp", dueOn: "2026-12-10", title: "Follow-up job", priority: "high", overdue: false, status: "open", source: "application" },
        { id: "i", applicationId: "1", kind: "interview", dueOn: "2026-12-11", title: "Interview job", priority: "high", overdue: false, status: "open", source: "application" },
      ],
    }} /></LangProvider>);
    expect(screen.getByRole("heading", { name: "Fristen & Kalender" })).toBeInTheDocument();
    expect(screen.getByText("Frist: 1")).toBeInTheDocument();
    expect(screen.getByText("Wiedervorlage: 1")).toBeInTheDocument();
    expect(screen.getByText("Interview: 1")).toBeInTheDocument();
  });
});
