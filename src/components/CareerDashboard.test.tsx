import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { LangProvider } from "../i18n";
import { computeCareerDashboard } from "../lib/career/dashboard";
import CareerDashboard from "./CareerDashboard";
import type { SessionApplicationV1 } from "../lib/applications/sessionApplications";

const app: SessionApplicationV1 = {
  schemaVersion: 1,
  localId: "career-dashboard-1",
  job: { jobId: "job-1", title: "Engineer", companyName: "Synthetic", location: ["Berlin"], source: ["manual"], jobOrigin: "manual" },
  documents: { coverLetterDraft: "", coverLetterVersions: [], documentStatus: "missing" },
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  status: "draft",
  statusHistory: [],
  history: [],
  version: 1,
};

describe("CareerDashboard", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));

  it("renders scoped metrics and N/A for zero denominators", () => {
    const model = computeCareerDashboard([app], { asOf: "2026-12-08T12:00:00Z", timezone: "Europe/Berlin", population: "authorized-snapshot" });
    render(<LangProvider><CareerDashboard dashboard={model} /></LangProvider>);
    expect(screen.getByRole("heading", { name: "Career Intelligence" })).toBeInTheDocument();
    expect(screen.getAllByText("Bewerbungen").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/k\. A\./).length).toBeGreaterThan(0);
    expect(screen.getByText(/Berechtigter Snapshot/)).toBeInTheDocument();
  });
});
