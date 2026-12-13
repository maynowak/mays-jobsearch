import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LangProvider } from "../i18n";
import JobDetailDialog from "./JobDetailDialog";
import type { Job } from "../types";

vi.mock("../api", () => ({
  fetchJobDetails: vi.fn(),
}));

import { fetchJobDetails } from "../api";

const LONG = `${"Anfang der Stellenbeschreibung. ".repeat(40)}MITTE ${"Mittlerer Abschnitt. ".repeat(60)}ENDE der Stellenbeschreibung.`;

function job(overrides: Partial<Job> = {}): Job {
  return {
    slug: "jd-1",
    title: "Frontend Engineer",
    company_name: "Nordlicht GmbH",
    location: ["Berlin"],
    remote: true,
    tags: ["react"],
    url: "https://example.invalid/job/1",
    source: ["arbeitsagentur"],
    description: "<p>Kurzer Teaser.</p>",
    descriptionPlain: "Kurzer Teaser.",
    ...overrides,
  } as Job;
}

function renderDialog(value: Job) {
  return render(
    <LangProvider>
      <JobDetailDialog job={value} onClose={() => undefined} onGenerateLetter={() => undefined} />
    </LangProvider>,
  );
}

describe("JM-UX-JOB-DETAIL-COMPLETENESS-02", () => {
  beforeEach(() => { localStorage.setItem("mj-lang", "de"); vi.mocked(fetchJobDetails).mockReset(); });
  afterEach(() => { localStorage.clear(); });

  it("loads the full description through the existing endpoint and shows start, middle and end", async () => {
    vi.mocked(fetchJobDetails).mockResolvedValue({
      jobs: { "jd-1": job({ description: `<p>${LONG}</p>`, descriptionPlain: LONG }) },
    });
    renderDialog(job());

    expect(screen.getByText(/unvollständig|Teaser|Kurzer/i)).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: /Vollständige Stellenbeschreibung laden/i })[0]);

    await waitFor(() => expect(screen.getByText(/Anfang der Stellenbeschreibung/)).toBeTruthy());
    const body = screen.getByText(/Anfang der Stellenbeschreibung/).closest(".job-detail__description");
    expect(body?.textContent).toMatch(/Anfang der Stellenbeschreibung/);
    expect(body?.textContent).toMatch(/MITTE/);
    expect(body?.textContent).toMatch(/ENDE der Stellenbeschreibung/);
    expect(screen.queryAllByRole("button", { name: /Vollständige Stellenbeschreibung laden/i })).toHaveLength(0);
  });

  it("keeps the partial note and offers the original link when the source has no more data", async () => {
    renderDialog(job({ source: ["arbeitnow"] }));
    fireEvent.click(screen.getAllByRole("button", { name: /Vollständige Stellenbeschreibung laden/i })[0]);
    await waitFor(() => expect(screen.getAllByText(/liefert keine weitere Beschreibung/i).length).toBeGreaterThan(0));
    expect(fetchJobDetails).not.toHaveBeenCalled();
  });

  it("shows an error state instead of inventing text when the detail request fails", async () => {
    vi.mocked(fetchJobDetails).mockRejectedValue(new Error("detail down"));
    renderDialog(job());
    fireEvent.click(screen.getAllByRole("button", { name: /Vollständige Stellenbeschreibung laden/i })[0]);
    await waitFor(() => expect(screen.getAllByText(/liefert keine weitere Beschreibung/i).length).toBeGreaterThan(0));
    expect(screen.getAllByText(/Kurzer Teaser/i).length).toBeGreaterThan(0);
  });
});
