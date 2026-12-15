import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { Job, Match } from "../types";
import { LangProvider } from "../i18n";
import Results, { RESULTS_GRID_MIN_WIDTH } from "./Results";

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  localStorage.removeItem("mj-results-view");
});

afterEach(() => {
  cleanup();
  localStorage.removeItem("mj-results-view");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mockResultsContainerWidth(initialWidth: number) {
  let width = initialWidth;
  const callbacks = new Set<ResizeObserverCallback>();
  const rectFor = (w: number) => ({
    x: 0, y: 0, top: 0, left: 0, right: w, bottom: 0, width: w, height: 0,
    toJSON: () => ({}),
  }) as DOMRect;
  class MockResizeObserver {
    private readonly callback: ResizeObserverCallback;
    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
      callbacks.add(callback);
    }
    observe() { /* measured explicitly by the test */ }
    unobserve() { /* noop */ }
    disconnect() { callbacks.delete(this.callback); }
  }
  vi.stubGlobal("ResizeObserver", MockResizeObserver);
  const originalRect = HTMLElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("results")) return rectFor(width);
    return originalRect.call(this);
  });
  return {
    setWidth(nextWidth: number) {
      width = nextWidth;
      act(() => {
        callbacks.forEach((callback) => {
          callback(
            [{ target: document.querySelector(".results") as Element, contentRect: { width: nextWidth } } as ResizeObserverEntry],
            {} as ResizeObserver
          );
        });
      });
    },
  };
}

function makeJobs(n: number): Job[] {
  return Array.from({ length: n }, (_, i) => ({
    slug: `job-${i}`,
    title: `Job ${i}`,
    company_name: `Company ${i}`,
    location: ["Berlin"],
    remote: false,
    tags: ["react"],
    url: `https://example.com/${i}`,
    source: ["arbeitnow"],
  }));
}

function renderResults(
  matches: Match[],
  foundJobs: Job[],
  onGenerateLetter = () => {},
  onAtsEvaluate?: (job: Job, origin?: "original" | "reloaded") => void
) {
  return render(
    <LangProvider>
      <Results
        matches={matches}
        foundJobs={foundJobs}
        onGenerateLetter={onGenerateLetter}
        onAtsEvaluate={onAtsEvaluate}
      />
    </LangProvider>
  );
}

describe("Results: gefunden / bewertet / angezeigt", () => {
  it("Test A: 66 found / 3 scored → unified first page with pagination", () => {
    const jobs = makeJobs(66);
    const matches = jobs.slice(0, 3).map((job) => ({
      score: 90,
      why: "a. b.",
      prepare: "q?",
      job,
    }));
    renderResults(matches, jobs);

    expect(document.querySelectorAll(".match-card").length).toBe(3);
    expect(document.querySelectorAll(".remaining-card").length).toBe(17);
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("1–20 von 66");
    expect(within(screen.getByTestId("results-pagination-top")).getByText("Seite 1 von 4")).toBeInTheDocument();

    fireEvent.change(within(screen.getByTestId("results-pagination-top")).getByLabelText("Pro Seite"), { target: { value: "50" } });
    expect(document.querySelectorAll(".match-card, .remaining-card").length).toBe(50);
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("1–50 von 66");

    fireEvent.change(within(screen.getByTestId("results-pagination-top")).getByLabelText("Pro Seite"), { target: { value: "all" } });
    expect(document.querySelectorAll(".match-card, .remaining-card").length).toBe(66);
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("1–66 von 66");
  });

  it("Test B: 66 found / 0 scored → toolbar and paginated grid remain available", () => {
    const jobs = makeJobs(66);
    renderResults([], jobs);

    expect(document.querySelectorAll(".match-card").length).toBe(0);
    expect(document.querySelectorAll(".remaining-card").length).toBe(20);
    expect(screen.getByRole("heading", { name: "Gefundene Stellen" })).toBeInTheDocument();
    expect(screen.getByLabelText("Geladene Treffer durchsuchen")).toBeInTheDocument();
    expect(screen.getByLabelText("Sortieren")).toBeInTheDocument();
    expect(within(screen.getByTestId("results-pagination-top")).getByLabelText("Pro Seite")).toBeInTheDocument();
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("1–20 von 66");
    expect(screen.queryByText(/konnten aber gerade nicht per KI bewertet werden/)).toBeNull();
  });

  it("shows found/scored/unscored counts and score filters in the unified toolbar", () => {
    const jobs = makeJobs(5);
    const matches = jobs.slice(0, 2).map((job, index) => ({ score: 90 - index, why: "a.", prepare: "", job }));
    renderResults(matches, jobs);
    expect(screen.getByText("5 gefunden")).toBeInTheDocument();
    expect(screen.getByText("2 bewertet")).toBeInTheDocument();
    expect(screen.getByText("3 unbewertet")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Bewertet" }));
    expect(screen.getByText("2 von 5 Stellen")).toBeInTheDocument();
    expect(document.querySelectorAll(".match-card").length).toBe(2);
    expect(document.querySelectorAll(".remaining-card").length).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "Unbewertet" }));
    expect(document.querySelectorAll(".match-card").length).toBe(0);
    expect(document.querySelectorAll(".remaining-card").length).toBe(3);
  });

  it.each([5, 20, 50, 100, 250])("pages a synthetic result set of %i jobs", (count) => {
    const jobs = makeJobs(count);
    renderResults([], jobs);
    expect(document.querySelectorAll(".match-card, .remaining-card").length).toBe(Math.min(20, count));
    expect(screen.getByTestId("results-range-top")).toHaveTextContent(`1–${Math.min(20, count)} von ${count}`);
    const pages = Math.ceil(count / 20);
    if (pages === 1) {
      expect(within(screen.getByTestId("results-pagination-top")).queryByText("Seite 1 von 1")).toBeNull();
    } else {
      expect(within(screen.getByTestId("results-pagination-top")).getByText(`Seite 1 von ${pages}`)).toBeInTheDocument();
    }
  });

  it("offers 10/20/50/100/250/all page sizes", () => {
    const jobs = makeJobs(250);
    renderResults([], jobs);
    const size = within(screen.getByTestId("results-pagination-top")).getByLabelText("Pro Seite");
    for (const option of ["10", "20", "50", "100", "250", "all"]) {
      expect(within(size).getByRole("option", { name: option === "all" ? "Alle" : `${option} pro Seite` })).toBeInTheDocument();
    }
    fireEvent.change(size, { target: { value: "100" } });
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("1–100 von 250");
    fireEvent.change(size, { target: { value: "250" } });
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("1–250 von 250");
  });

  it("renders the compact horizontal score header and card body on scored entries", () => {
    const jobs = makeJobs(1);
    const matches = [{ score: 88, why: "a.", prepare: "Vorbereitung", job: jobs[0] }];
    renderResults(matches, jobs);
    const card = document.querySelector(".match-card");
    expect(card?.querySelector(".match-card__scorebar")).not.toBeNull();
    expect(card?.querySelector(".match-card__scorebar .score")).not.toBeNull();
    expect(card?.querySelector(".match-body")).not.toBeNull();
    expect(card?.querySelector(".prepare")).not.toBeNull();
    expect(card?.querySelector(".job-actions")).not.toBeNull();
  });

  it("bietet Raster-/Listenansicht und eine Sortierung ohne Datenverlust", () => {
    const jobs = makeJobs(3);
    const matches = jobs.map((job, index) => ({
      score: 90 - index,
      why: "a.",
      prepare: "",
      job: { ...job, title: index === 0 ? "Zeta" : index === 1 ? "Alpha" : "Beta" },
    }));
    renderResults(matches, jobs);
    const list = document.querySelector(".match-list");
    expect(list).toHaveClass("match-list--grid");
    fireEvent.click(screen.getByRole("button", { name: "Liste" }));
    expect(document.querySelector(".match-list")).not.toHaveClass("match-list--grid");
    fireEvent.change(screen.getByLabelText("Sortieren"), { target: { value: "title" } });
    const cards = Array.from(document.querySelectorAll(".match-card h3")).map((node) => node.textContent);
    expect(cards).toEqual(["Alpha", "Beta", "Zeta"]);
    expect(document.querySelectorAll(".rank")).toHaveLength(0);
  });

  it("filters already-loaded results locally with chips, highlight and reset", () => {
    const jobs = makeJobs(3);
    const matches = jobs.map((job, index) => ({
      score: 90 - index,
      why: "a.",
      prepare: "",
      job: { ...job, title: index === 0 ? "Alpha Engineer" : index === 1 ? "Beta Engineer" : "Gamma Nurse" },
    }));
    renderResults(matches, jobs);
    fireEvent.change(screen.getByLabelText("Geladene Treffer durchsuchen"), { target: { value: "alpha" } });
    expect(screen.getAllByText(/Alpha/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Beta Engineer/)).not.toBeInTheDocument();
    expect(document.querySelector(".search-highlight")).toHaveTextContent("Alpha");
    expect(screen.getByRole("button", { name: "Stichwort alpha entfernen" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Stichwort alpha entfernen" }));
    expect(screen.getAllByText(/Beta/).length).toBeGreaterThan(0);
  });

  it("combines multiple terms, is case-insensitive and handles regex special characters safely", () => {
    const jobs = makeJobs(2).map((job, index) => ({
      ...job,
      title: index === 0 ? "C++ Alpha Engineer" : "Beta Nurse",
    }));
    const matches = jobs.map((job, index) => ({ score: 90 - index, why: "a.", prepare: "", job }));
    renderResults(matches, jobs);
    fireEvent.change(screen.getByLabelText("Geladene Treffer durchsuchen"), { target: { value: "ALPHA c++" } });
    expect(screen.getAllByText(/C\+\+/).length).toBeGreaterThan(0);
    expect(screen.getByText("1 von 2 Stellen")).toBeInTheDocument();
    expect(document.querySelector(".search-highlight")).toHaveTextContent("C++");
    fireEvent.change(screen.getByLabelText("Geladene Treffer durchsuchen"), { target: { value: "   " } });
    expect(screen.getByText("2 gefunden")).toBeInTheDocument();
    expect(document.querySelector(".results-keyword__chips")).toBeNull();
  });

  it("filters both scored and unscored entries with consistent counts", () => {
    const jobs = makeJobs(4);
    const matches = [{ score: 90, why: "a.", prepare: "", job: jobs[0] }];
    renderResults(matches, jobs);
    fireEvent.change(screen.getByLabelText("Geladene Treffer durchsuchen"), { target: { value: "job 1" } });
    expect(screen.getByText("1 von 4 Stellen")).toBeInTheDocument();
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("1–1 von 1");
    expect(document.querySelector('[data-radar-job-id="job-1"]')).not.toBeNull();
    expect(document.querySelector('[data-radar-job-id="job-2"]')).toBeNull();
  });

  it("shows a local-filter empty state and resets the original result set", () => {
    const jobs = makeJobs(2);
    const matches = jobs.map((job, index) => ({ score: 90 - index, why: "a.", prepare: "", job }));
    renderResults(matches, jobs);
    fireEvent.change(screen.getByLabelText("Geladene Treffer durchsuchen"), { target: { value: "zzz-no-match" } });
    expect(screen.getByText("Kein geladener Treffer passt zu diesen Stichwörtern")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Stichwortfilter zurücksetzen" }));
    expect(screen.getAllByText("Job 0").length).toBeGreaterThan(0);
  });

  it("opens a full job detail dialog as a body portal without losing loaded results", () => {
    const jobs = makeJobs(1);
    const matches = [{ score: 90, why: "Gute Passung.", prepare: "Vorbereitung.", job: { ...jobs[0], description: "Vollständige Beschreibung" } }];
    renderResults(matches, jobs);
    const details = screen.getByRole("button", { name: /Details:/ });
    details.focus();
    fireEvent.click(details);
    const dialog = screen.getByRole("dialog", { name: "Job 0" });
    expect(dialog).toBeInTheDocument();
    expect(dialog.closest(".job-detail-overlay")?.parentElement).toBe(document.body);
    // JM-UX-JOB-DESCRIPTION-COMPLETENESS-01: the card shows the description too,
    // so the dialog assertion is scoped to the dialog.
    expect(within(dialog).getByText("Vollständige Beschreibung")).toBeInTheDocument();
    expect(within(document.querySelector(".match-card") as HTMLElement).getByText("Vollständige Beschreibung")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.click(screen.getByRole("button", { name: "Stellendetails schließen" }));
    expect(screen.queryByRole("dialog", { name: "Job 0" })).toBeNull();
    expect(screen.getAllByText("Job 0").length).toBeGreaterThan(0);
    expect(document.body.style.overflow).not.toBe("hidden");
    expect(details).toHaveFocus();
  });

  it("closes the detail dialog on Escape and restores the trigger focus", () => {
    const jobs = makeJobs(1);
    const matches = [{ score: 90, why: "a.", prepare: "", job: jobs[0] }];
    renderResults(matches, jobs);
    const details = screen.getByRole("button", { name: /Details:/ });
    details.focus();
    fireEvent.click(details);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(details).toHaveFocus();
  });

  it("keeps Tab focus inside the dialog when focus escaped to the page", () => {
    const jobs = makeJobs(1);
    const matches = [{ score: 90, why: "a.", prepare: "", job: jobs[0] }];
    renderResults(matches, jobs);
    fireEvent.click(screen.getByRole("button", { name: /Details:/ }));
    const dialog = screen.getByRole("dialog", { name: "Job 0" });
    document.body.tabIndex = -1;
    document.body.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(within(dialog).getByRole("button", { name: "Stellendetails schließen" })).toHaveFocus();
  });

  it("closes the detail dialog before starting the letter and ATS actions", async () => {
    const jobs = makeJobs(1);
    const matches = [{ score: 90, why: "a.", prepare: "Vorbereitung.", job: jobs[0] }];
    const onGenerateLetter = vi.fn();
    const onAtsEvaluate = vi.fn();
    renderResults(matches, jobs, onGenerateLetter, onAtsEvaluate);
    fireEvent.click(screen.getByRole("button", { name: /Details:/ }));
    let dialog = screen.getByRole("dialog", { name: "Job 0" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Anschreiben erstellen" }));
    expect(onGenerateLetter).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Details:/ }));
    dialog = screen.getByRole("dialog", { name: "Job 0" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Mit ATS bewerten" }));
    await waitFor(() => expect(onAtsEvaluate).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("marks missing and shortened descriptions transparently", () => {
    const jobs = makeJobs(2);
    const matches = [
      { score: 90, why: "a.", prepare: "", job: jobs[0] },
      { score: 80, why: "b.", prepare: "", job: { ...jobs[1], description: "Kurz." } },
    ];
    renderResults(matches, jobs);
    fireEvent.click(screen.getAllByRole("button", { name: /Details:/ })[0]);
    // The card behind the dialog also carries a hint. Scope to the dialog so
    // this asserts the dialog's own surface, not "any element on the page".
    const missingDialog = screen.getByRole("dialog");
    expect(within(missingDialog).getAllByRole("note")).toHaveLength(1);
    expect(within(missingDialog).getByText(/keine vollständige Beschreibung/)).toBeInTheDocument();
    fireEvent.click(within(missingDialog).getByRole("button", { name: "Stellendetails schließen" }));
    fireEvent.click(screen.getAllByRole("button", { name: /Details:/ })[1]);
    // This source cannot be enriched, so the dialog names its own limitation
    // instead of repeating the card's "shortened" hint.
    const shortenedDialog = screen.getByRole("dialog");
    expect(within(shortenedDialog).getAllByRole("note")).toHaveLength(1);
    expect(within(shortenedDialog).getByText(/keine weitere Beschreibung/)).toBeInTheDocument();
    // The shortened hint appears once on the card and never duplicates.
    expect(screen.getAllByText(/nur eine gekürzte Beschreibung/)).toHaveLength(1);
  });

  it("exposes pagination 10/20/50/all and clamps the page after filtering", () => {
    const jobs = makeJobs(25);
    renderResults([], jobs);
    fireEvent.change(within(screen.getByTestId("results-pagination-top")).getByLabelText("Pro Seite"), { target: { value: "10" } });
    expect(within(screen.getByTestId("results-pagination-top")).getByText("Seite 1 von 3")).toBeInTheDocument();
    fireEvent.click(within(screen.getByTestId("results-pagination-top")).getByRole("button", { name: "Nächste Seite" }));
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("11–20 von 25");
    fireEvent.change(screen.getByLabelText("Geladene Treffer durchsuchen"), { target: { value: "Job 12" } });
    expect(within(screen.getByTestId("results-pagination-top")).queryByText("Seite 1 von 1")).toBeNull();
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("1–1 von 1");
  });

  it("hides the score sort when no scores exist and shows it after enrichment", () => {
    const jobs = makeJobs(3);
    const { rerender } = renderResults([], jobs);
    expect(screen.queryByRole("option", { name: "Beste Übereinstimmung" })).toBeNull();
    expect(screen.getByRole("option", { name: "Titel A-Z" })).toBeInTheDocument();
    rerender(
      <LangProvider>
        <Results
          matches={jobs.map((job, index) => ({ score: 90 - index, why: "a.", prepare: "", job }))}
          foundJobs={jobs}
          onGenerateLetter={() => {}}
        />
      </LangProvider>
    );
    expect(screen.getByRole("option", { name: "Beste Übereinstimmung" })).toBeInTheDocument();
  });

  it("opens the detail dialog from an unscored card", () => {
    const jobs = makeJobs(1);
    renderResults([], jobs);
    fireEvent.click(screen.getByRole("button", { name: /Details:/ }));
    expect(screen.getByRole("dialog", { name: "Job 0" })).toBeInTheDocument();
  });

  it("preserves query, view and page while scoring enriches the same result set", () => {
    const jobs = makeJobs(25);
    const { rerender } = renderResults([], jobs);
    fireEvent.change(screen.getByLabelText("Geladene Treffer durchsuchen"), { target: { value: "job" } });
    fireEvent.change(within(screen.getByTestId("results-pagination-top")).getByLabelText("Pro Seite"), { target: { value: "10" } });
    fireEvent.click(within(screen.getByTestId("results-pagination-top")).getByRole("button", { name: "Nächste Seite" }));
    fireEvent.click(screen.getByRole("button", { name: "Liste" }));
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("11–20 von 25");
    rerender(
      <LangProvider>
        <Results
          matches={jobs.slice(0, 3).map((job, index) => ({ score: 90 - index, why: "a.", prepare: "", job }))}
          foundJobs={jobs}
          onGenerateLetter={() => {}}
        />
      </LangProvider>
    );
    expect(screen.getByLabelText("Geladene Treffer durchsuchen")).toHaveValue("job");
    expect(screen.getByRole("button", { name: "Liste" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("11–20 von 25");
  });

  it("WG-D D2: container-width boundary, hidden grid choice and automatic restore", () => {
    const container = mockResultsContainerWidth(RESULTS_GRID_MIN_WIDTH - 1);
    const jobs = makeJobs(3);
    renderResults([], jobs);

    expect(document.querySelector(".results")).toHaveAttribute("data-effective-view", "list");
    expect(document.querySelector(".results")).toHaveAttribute("data-grid-available", "false");
    expect(screen.getByRole("button", { name: "Liste" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: "Raster" })).toBeNull();
    expect(document.querySelector(".match-list")).not.toHaveClass("match-list--grid");
    expect(screen.getByText("Die Rasteransicht benötigt mehr Breite. Die Listenansicht wird angezeigt.")).toBeInTheDocument();

    container.setWidth(RESULTS_GRID_MIN_WIDTH);
    expect(document.querySelector(".results")).toHaveAttribute("data-grid-available", "true");
    expect(screen.getByRole("button", { name: "Raster" })).toHaveAttribute("aria-pressed", "true");
    expect(document.querySelector(".match-list")).toHaveClass("match-list--grid");

    container.setWidth(RESULTS_GRID_MIN_WIDTH - 1);
    expect(document.querySelector(".match-list")).not.toHaveClass("match-list--grid");
    expect(screen.queryByRole("button", { name: "Raster" })).toBeNull();
  });

  it("WG-D D2: preserves the stored grid preference across narrow fallback and restores it on widen", () => {
    localStorage.setItem("mj-results-view", "grid");
    const container = mockResultsContainerWidth(420);
    const jobs = makeJobs(2);
    renderResults([], jobs);

    expect(document.querySelector(".match-list")).not.toHaveClass("match-list--grid");
    expect(localStorage.getItem("mj-results-view")).toBe("grid");

    container.setWidth(1000);
    expect(document.querySelector(".match-list")).toHaveClass("match-list--grid");
    expect(screen.getByRole("button", { name: "Raster" })).toHaveAttribute("aria-pressed", "true");
    expect(localStorage.getItem("mj-results-view")).toBe("grid");
  });

  it("WG-D D2: explicit list preference survives a wide-narrow-wide cycle", () => {
    const container = mockResultsContainerWidth(1000);
    const jobs = makeJobs(2);
    renderResults([], jobs);
    fireEvent.click(screen.getByRole("button", { name: "Liste" }));
    expect(localStorage.getItem("mj-results-view")).toBe("list");

    container.setWidth(400);
    container.setWidth(1100);
    expect(document.querySelector(".match-list")).not.toHaveClass("match-list--grid");
    expect(screen.getByRole("button", { name: "Liste" })).toHaveAttribute("aria-pressed", "true");
    expect(localStorage.getItem("mj-results-view")).toBe("list");
  });

  it("WG-D D2: layout switches and container resizes do not trigger search/API calls or lose toolbar state", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const container = mockResultsContainerWidth(1000);
    const jobs = makeJobs(25);
    renderResults([], jobs);

    fireEvent.change(screen.getByLabelText("Geladene Treffer durchsuchen"), { target: { value: "job" } });
    fireEvent.change(within(screen.getByTestId("results-pagination-top")).getByLabelText("Pro Seite"), { target: { value: "10" } });
    fireEvent.click(within(screen.getByTestId("results-pagination-top")).getByRole("button", { name: "Nächste Seite" }));
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("11–20 von 25");

    container.setWidth(500);
    expect(screen.getByLabelText("Geladene Treffer durchsuchen")).toHaveValue("job");
    expect(screen.getByTestId("results-range-top")).toHaveTextContent("11–20 von 25");
    fireEvent.click(screen.getByRole("button", { name: "Liste" }));
    container.setWidth(1000);
    fireEvent.click(screen.getByRole("button", { name: "Raster" }));
    fireEvent.click(screen.getByRole("button", { name: "Liste" }));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("gibt die Anschreiben-Aktion an RemainingCards weiter", () => {
    const jobs = makeJobs(1);
    const onGenerateLetter = vi.fn();
    renderResults([], jobs, onGenerateLetter);

    fireEvent.click(screen.getByText("Anschreiben erstellen"));

    expect(onGenerateLetter).toHaveBeenCalledTimes(1);
    expect(onGenerateLetter).toHaveBeenCalledWith(jobs[0], "");
  });
  it("JM-UX-55/56: alphabetical range and A-Z/Z-A use a decoration-insensitive key", () => {
    const jobs = makeJobs(0);
    const titles = ["(Zebra) Engineer", "Alpha Engineer", "• Beta Engineer", ".NET Developer"];
    const custom = titles.map((title, index) => ({ ...jobs[0], slug: `alpha-${index}`, title }));
    renderResults([], custom);
    const range = screen.getByLabelText("Alphabetischer Bereich");
    fireEvent.change(range, { target: { value: "A" } });
    expect(document.querySelectorAll(".remaining-card").length).toBe(1);
    expect(screen.getByText("Alpha Engineer")).toBeInTheDocument();
    fireEvent.change(range, { target: { value: "F–Z" } });
    expect(document.querySelectorAll(".remaining-card").length).toBe(2);
    fireEvent.change(range, { target: { value: "abc" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.change(range, { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Sortieren"), { target: { value: "title-desc" } });
    const cardTitles = Array.from(document.querySelectorAll(".remaining-card h4")).map((node) => node.textContent);
    expect(cardTitles[0]).toContain("Zebra");
    expect(cardTitles.at(-1)).toContain("Alpha");
  });

});
