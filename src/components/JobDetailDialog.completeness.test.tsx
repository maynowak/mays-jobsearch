import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LangProvider } from "../i18n";
import JobDetailDialog from "./JobDetailDialog";
import type { Job } from "../types";

vi.mock("../api", () => ({
  fetchJobDetails: vi.fn(),
}));

import { fetchJobDetails } from "../api";

type DetailsResult = Awaited<ReturnType<typeof fetchJobDetails>>;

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

interface DialogProps {
  onAtsEvaluate?: (value: Job, origin?: "original" | "reloaded") => void;
}

function renderDialog(value: Job, props: DialogProps = {}) {
  return render(
    <LangProvider>
      <JobDetailDialog job={value} onClose={() => undefined} {...props} />
    </LangProvider>,
  );
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function loadedDetails(text: string): DetailsResult {
  return { jobs: { "jd-1": job({ description: `<p>${text}</p>`, descriptionPlain: text }) } };
}

describe("JM-UX-JOB-DETAIL-COMPLETENESS-02", () => {
  beforeEach(() => { localStorage.setItem("mj-lang", "de"); vi.mocked(fetchJobDetails).mockReset(); });
  afterEach(() => { cleanup(); localStorage.clear(); });

  it("auto-loads the full description exactly once on open and shows start, middle and end", async () => {
    // The automatic load is in flight: no user action, one request, loading state.
    const pending = deferred<DetailsResult>();
    vi.mocked(fetchJobDetails).mockReturnValue(pending.promise);
    renderDialog(job());

    await waitFor(() => expect(fetchJobDetails).toHaveBeenCalledTimes(1));
    expect(screen.getByText(/Vollständige Beschreibung wird geladen/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Vollständige Stellenbeschreibung laden/i })).toBeDisabled();
    expect(screen.getByText(/Kurzer Teaser\./)).toBeTruthy();
    expect(screen.queryByText(/Anfang der Stellenbeschreibung/)).toBeNull();

    pending.resolve(loadedDetails(LONG));

    await waitFor(() => expect(screen.getByText(/Anfang der Stellenbeschreibung/)).toBeTruthy());
    const body = screen.getByText(/Anfang der Stellenbeschreibung/).closest(".job-detail__description");
    expect(body?.textContent).toMatch(/Anfang der Stellenbeschreibung/);
    expect(body?.textContent).toMatch(/MITTE/);
    expect(body?.textContent).toMatch(/ENDE der Stellenbeschreibung/);
    expect(screen.queryByText(/Vollständige Beschreibung wird geladen/)).toBeNull();
    expect(screen.queryAllByRole("button", { name: /Vollständige Stellenbeschreibung laden/i })).toHaveLength(0);
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  it("auto-loads an empty Arbeitsagentur description on open", async () => {
    vi.mocked(fetchJobDetails).mockResolvedValue(loadedDetails(LONG));
    renderDialog(job({ description: "", descriptionPlain: "" }));

    await waitFor(() => expect(fetchJobDetails).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/Anfang der Stellenbeschreibung/)).toBeTruthy();
    expect(screen.queryByText(/keine vollständige Beschreibung verfügbar/)).toBeNull();
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  it("ADZUNA-TRUNCATED: requests nothing, offers no load action, one hint and the original link", () => {
    // Regression: an Adzuna AWS training posting ends with "rund um die Uhr …"
    const truncated = `${"Aufgaben: Du betreust AWS-Umgebungen und entwickelst Schulungen. ".repeat(4)}Anforderungen: Erfahrung mit Cloud-Technologien. Der Betrieb erfolgt rund um die Uhr …`;
    renderDialog(job({ source: ["adzuna"], description: `<p>${truncated}</p>`, descriptionPlain: truncated }));

    expect(fetchJobDetails).not.toHaveBeenCalled();
    expect(screen.queryAllByRole("button", { name: /Vollständige Stellenbeschreibung laden/i })).toHaveLength(0);
    expect(screen.getAllByText(/liefert keine weitere Beschreibung/)).toHaveLength(1);
    expect(screen.queryAllByText(/nur eine gekürzte Beschreibung/)).toHaveLength(0);
    expect(screen.getByRole("link", { name: /Original-Anzeige ansehen/i })).toHaveAttribute(
      "href",
      "https://example.invalid/job/1",
    );
  });

  it("hands the automatically reloaded description to ATS with origin reloaded", async () => {
    vi.mocked(fetchJobDetails).mockResolvedValue(loadedDetails(LONG));
    const onAtsEvaluate = vi.fn();
    renderDialog(job(), { onAtsEvaluate });

    // No load click: the open itself triggers the single reload.
    await waitFor(() => expect(screen.getByText(/Anfang der Stellenbeschreibung/)).toBeTruthy());
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);

    const ats = screen.getByRole("button", { name: /ATS/i });
    expect(ats).toBeEnabled();
    fireEvent.click(ats);

    await waitFor(() => expect(onAtsEvaluate).toHaveBeenCalledTimes(1));
    const [passedJob, origin] = onAtsEvaluate.mock.calls[0] as [Job, string];
    expect(origin).toBe("reloaded");
    expect(passedJob.descriptionPlain).toContain("ENDE der Stellenbeschreibung");
    // The ATS handoff reuses the already loaded text instead of requesting again.
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  it("offers only the original link when the provider has no detail access", () => {
    renderDialog(job({ source: ["arbeitnow"] }));

    // No automatic request for providers without a detail endpoint.
    expect(fetchJobDetails).not.toHaveBeenCalled();
    expect(screen.queryAllByRole("button", { name: /Vollständige Stellenbeschreibung laden/i })).toHaveLength(0);
    expect(screen.getAllByText(/liefert keine weitere Beschreibung/)).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Original-Anzeige ansehen/i })).toHaveAttribute(
      "href",
      "https://example.invalid/job/1",
    );
  });

  it("shows the unavailable failure state instead of inventing text when the detail request fails", async () => {
    // Transport failure without a code keeps the historic "no further description" outcome.
    vi.mocked(fetchJobDetails).mockRejectedValue(new Error("detail down"));
    renderDialog(job());

    await waitFor(() => expect(screen.getAllByText(/liefert keine weitere Beschreibung/)).toHaveLength(1));
    expect(screen.getByText(/Kurzer Teaser\./)).toBeTruthy();
    expect(screen.queryByText(/Anfang der Stellenbeschreibung/)).toBeNull();
    expect(screen.queryByText(/Vollständige Beschreibung wird geladen/)).toBeNull();
    expect(screen.queryAllByRole("button", { name: /Vollständige Stellenbeschreibung laden/i })).toHaveLength(0);
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  it("shows the generic load error for a coded failure without inventing text", async () => {
    vi.mocked(fetchJobDetails).mockRejectedValue(Object.assign(new Error("busy"), { code: "busy" }));
    renderDialog(job());

    await waitFor(() => expect(screen.getAllByText(/konnte gerade nicht geladen werden/)).toHaveLength(1));
    expect(screen.queryAllByText(/liefert keine weitere Beschreibung/)).toHaveLength(0);
    expect(screen.getByText(/Kurzer Teaser\./)).toBeTruthy();
    expect(screen.queryByText(/Anfang der Stellenbeschreibung/)).toBeNull();
    expect(screen.queryAllByRole("button", { name: /Vollständige Stellenbeschreibung laden/i })).toHaveLength(0);
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });
});
