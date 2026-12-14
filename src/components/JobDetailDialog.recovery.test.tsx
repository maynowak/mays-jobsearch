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

function emptyBaJob(overrides: Partial<Job> = {}): Job {
  return job({ description: "", descriptionPlain: "", ...overrides });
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

function loadedDetails(slug: string, text: string): DetailsResult {
  return { jobs: { [slug]: job({ slug, description: `<p>${text}</p>`, descriptionPlain: text }) } };
}

describe("JM-UX-JOB-DETAIL-RECOVERY-03", () => {
  beforeEach(() => {
    localStorage.setItem("mj-lang", "de");
    vi.mocked(fetchJobDetails).mockReset();
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("auto-loads an empty Arbeitsagentur description on open", async () => {
    vi.mocked(fetchJobDetails).mockResolvedValue(loadedDetails("jd-1", LONG));
    renderDialog(emptyBaJob());

    expect(await screen.findByText(/Anfang der Stellenbeschreibung/)).toBeTruthy();
    expect(screen.getByText(/ENDE der Stellenbeschreibung/)).toBeTruthy();
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
    // The empty state must not be claimed next to the loaded description.
    expect(screen.queryByText(/keine vollständige Beschreibung verfügbar/i)).toBeNull();
  });

  it("requests the detail exactly once per open", async () => {
    vi.mocked(fetchJobDetails).mockResolvedValue(loadedDetails("jd-1", LONG));
    const view = renderDialog(emptyBaJob());
    await waitFor(() => expect(screen.getByText(/ENDE der Stellenbeschreibung/)).toBeTruthy());
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);

    view.rerender(
      <LangProvider>
        <JobDetailDialog job={emptyBaJob({ title: "Frontend Engineer (updated)" })} onClose={() => undefined} />
      </LangProvider>,
    );
    expect(screen.getByRole("heading", { name: "Frontend Engineer (updated)" })).toBeTruthy();
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  it("shows a loading indicator while the detail request runs", async () => {
    const pending = deferred<DetailsResult>();
    vi.mocked(fetchJobDetails).mockReturnValue(pending.promise);
    renderDialog(emptyBaJob());

    expect(screen.getByText(/Vollständige Beschreibung wird geladen/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Vollständige Stellenbeschreibung laden/i })).toBeDisabled();

    pending.resolve(loadedDetails("jd-1", LONG));
    expect(await screen.findByText(/Anfang der Stellenbeschreibung/)).toBeTruthy();
  });

  it("uses a quota message for quota exhaustion", async () => {
    vi.mocked(fetchJobDetails).mockRejectedValue(
      Object.assign(new Error("quota"), { code: "quota_exceeded" }),
    );
    renderDialog(emptyBaJob());

    expect(await screen.findByText(/Detaildienst dieser Quelle hat sein Limit erreicht/)).toBeTruthy();
    expect(screen.queryByText(/konnte gerade nicht geladen werden/)).toBeNull();
    expect(screen.queryByText(/liefert keine weitere Beschreibung/)).toBeNull();
  });

  it("uses a generic error message for an unmapped failure code", async () => {
    vi.mocked(fetchJobDetails).mockRejectedValue(
      Object.assign(new Error("busy"), { code: "busy" }),
    );
    renderDialog(emptyBaJob());

    expect(await screen.findByText(/konnte gerade nicht geladen werden/)).toBeTruthy();
    expect(screen.queryByText(/Detaildienst dieser Quelle hat sein Limit erreicht/)).toBeNull();
    expect(screen.queryByText(/liefert keine weitere Beschreibung/)).toBeNull();
  });

  it("offers no load action, one hint and the original link for Adzuna", async () => {
    const truncated = `${"Aufgaben: Du betreust AWS-Umgebungen und entwickelst Schulungen. ".repeat(4)}Anforderungen: Erfahrung mit Cloud-Technologien. Der Betrieb erfolgt rund um die Uhr …`;
    renderDialog(job({ source: ["adzuna"], description: `<p>${truncated}</p>`, descriptionPlain: truncated }));

    expect(screen.queryAllByRole("button", { name: /Vollständige Stellenbeschreibung laden/i })).toHaveLength(0);
    expect(fetchJobDetails).not.toHaveBeenCalled();
    // Exactly one hint: the partial-description and load-unavailable texts never stack.
    expect(screen.getAllByText(/liefert keine weitere Beschreibung/)).toHaveLength(1);
    expect(screen.queryAllByText(/nur eine gekürzte Beschreibung/)).toHaveLength(0);
    expect(screen.getByRole("link", { name: /Original-Anzeige ansehen/i })).toHaveAttribute(
      "href",
      "https://example.invalid/job/1",
    );
  });

  it("never renders the partial and unavailable warnings together", async () => {
    vi.mocked(fetchJobDetails).mockRejectedValue(
      Object.assign(new Error("missing"), { code: "missing_config" }),
    );
    const truncated = `${"Aufgaben: Du betreust AWS-Umgebungen und entwickelst Schulungen. ".repeat(4)}Der Betrieb erfolgt rund um die Uhr …`;
    renderDialog(job({ description: `<p>${truncated}</p>`, descriptionPlain: truncated }));

    await waitFor(() => expect(screen.getByText(/liefert keine weitere Beschreibung/)).toBeTruthy());
    expect(screen.getAllByText(/liefert keine weitere Beschreibung/)).toHaveLength(1);
    expect(screen.queryAllByText(/nur eine gekürzte Beschreibung/)).toHaveLength(0);
  });

  it("hands the reloaded description to ATS with origin reloaded", async () => {
    vi.mocked(fetchJobDetails).mockResolvedValue(loadedDetails("jd-1", LONG));
    const onAtsEvaluate = vi.fn();
    renderDialog(emptyBaJob(), { onAtsEvaluate });

    await waitFor(() => expect(screen.getByText(/ENDE der Stellenbeschreibung/)).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: /ATS/i }));

    expect(onAtsEvaluate).toHaveBeenCalledTimes(1);
    const [passedJob, origin] = onAtsEvaluate.mock.calls[0] as [Job, string];
    expect(origin).toBe("reloaded");
    expect(passedJob.descriptionPlain).toContain("ENDE der Stellenbeschreibung");
  });

  it("hands the original description to ATS when the load already failed", async () => {
    vi.mocked(fetchJobDetails).mockRejectedValue(
      Object.assign(new Error("quota"), { code: "quota_exceeded" }),
    );
    const onAtsEvaluate = vi.fn();
    renderDialog(job({ description: "<p>Kurzer Teaser.</p>", descriptionPlain: "Kurzer Teaser." }), { onAtsEvaluate });

    await waitFor(() => expect(screen.getByText(/Detaildienst dieser Quelle hat sein Limit erreicht/)).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: /ATS/i }));

    expect(onAtsEvaluate).toHaveBeenCalledTimes(1);
    const [passedJob, origin] = onAtsEvaluate.mock.calls[0] as [Job, string];
    expect(origin).toBe("original");
    expect(passedJob.descriptionPlain).toBe("Kurzer Teaser.");
    // No second request after the failed automatic load.
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  // JM-UX-JOB-DETAIL-POLISH-04 (C03): a failed detail load is a load error,
  // not a data-quality verdict — the two never share a visual treatment.
  it("separates a load error from the description data quality", async () => {
    vi.mocked(fetchJobDetails).mockRejectedValue(
      Object.assign(new Error("busy"), { code: "busy" }),
    );
    renderDialog(job());

    const loadError = await screen.findByText(/konnte gerade nicht geladen werden/);
    expect(loadError.className).toContain("job-detail__missing--error");

    // The two-word teaser cannot be judged: neutral `unknown`, no truncation
    // claim, and never the red load-error treatment.
    const quality = document.querySelector(".job-detail__quality");
    expect(quality?.getAttribute("data-description-integrity")).toBe("unknown");
    expect(quality?.className).toContain("job-detail__quality--unknown");
    expect(document.querySelector('.job-detail__quality[data-description-integrity="truncated"]')).toBeNull();
    expect(quality?.className).not.toContain("job-detail__missing");
    expect(quality?.className).not.toContain("job-detail__missing--error");
  });

  it("ignores a late detail response after the job changes", async () => {
    const first = deferred<DetailsResult>();
    const second = deferred<DetailsResult>();
    vi.mocked(fetchJobDetails)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const view = renderDialog(emptyBaJob({ slug: "jd-old", title: "Old Role" }));
    view.rerender(
      <LangProvider>
        <JobDetailDialog job={emptyBaJob({ slug: "jd-new", title: "New Role" })} onClose={() => undefined} />
      </LangProvider>,
    );
    await waitFor(() => expect(fetchJobDetails).toHaveBeenCalledTimes(2));

    first.resolve(loadedDetails("jd-old", LONG));
    second.resolve(loadedDetails("jd-new", "Neue Beschreibung."));

    expect(await screen.findByText("Neue Beschreibung.")).toBeTruthy();
    expect(screen.queryByText(/Anfang der Stellenbeschreibung/)).toBeNull();
  });
});
