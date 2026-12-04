import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { Job, Match } from "../types";
import { LangProvider } from "../i18n";
import Results from "./Results";

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  localStorage.removeItem("mj-results-view");
});

afterEach(() => {
  cleanup();
  localStorage.removeItem("mj-results-view");
});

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
  it("Test A: 66 gefunden / 3 bewertet → 3 MatchCards + 63 RemainingCards", () => {
    const jobs = makeJobs(66);
    const matches = jobs.slice(0, 3).map((job) => ({
      score: 90,
      why: "a. b.",
      prepare: "q?",
      job,
    }));
    renderResults(matches, jobs);

    expect(document.querySelectorAll(".match-card").length).toBe(3);
    expect(screen.getByText("63 weitere Stellen aus deiner Suche")).toBeTruthy();

    fireEvent.click(screen.getByText("Weitere gefundene Jobs ansehen →"));
    expect(document.querySelectorAll(".remaining-card").length).toBe(63);
  });

  it("Test B: 66 gefunden / 0 bewertet → alle 66 gefundenen Jobs sichtbar", () => {
    const jobs = makeJobs(66);
    renderResults([], jobs);

    expect(document.querySelectorAll(".match-card").length).toBe(0);
    expect(document.querySelectorAll(".remaining-card").length).toBe(66);
    expect(screen.getByRole("heading", { name: "Gefundene Stellen" })).toBeInTheDocument();
    expect(screen.getByText(/konnten aber gerade nicht per KI bewertet werden/)).toBeTruthy();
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
    expect(screen.getByText("2 Stellen")).toBeInTheDocument();
    expect(document.querySelector(".results-keyword__chips")).toBeNull();
  });

  it("keeps remaining-job counts and labels aligned with the active filter", () => {
    const jobs = makeJobs(4);
    const matches = [{ score: 90, why: "a.", prepare: "", job: jobs[0] }];
    renderResults(matches, jobs);
    fireEvent.change(screen.getByLabelText("Geladene Treffer durchsuchen"), { target: { value: "job 1" } });
    expect(screen.getByText("1 weitere Stellen aus deiner Suche")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Weitere gefundene Jobs ansehen/ }));
    expect(screen.getByText("Job 1")).toBeInTheDocument();
    expect(screen.queryByText("Job 2")).not.toBeInTheDocument();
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
    const details = screen.getByRole("button", { name: "Details" });
    details.focus();
    fireEvent.click(details);
    const dialog = screen.getByRole("dialog", { name: "Job 0" });
    expect(dialog).toBeInTheDocument();
    expect(dialog.closest(".job-detail-overlay")?.parentElement).toBe(document.body);
    expect(screen.getByText("Vollständige Beschreibung")).toBeInTheDocument();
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
    const details = screen.getByRole("button", { name: "Details" });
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
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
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
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    let dialog = screen.getByRole("dialog", { name: "Job 0" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Anschreiben erstellen" }));
    expect(onGenerateLetter).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Details" }));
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
    fireEvent.click(screen.getAllByRole("button", { name: "Details" })[0]);
    expect(screen.getByText(/keine vollständige Beschreibung/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Stellendetails schließen" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Details" })[1]);
    expect(screen.getByText(/nur eine gekürzte Beschreibung/)).toBeInTheDocument();
  });

  it("gibt die Anschreiben-Aktion an RemainingCards weiter", () => {
    const jobs = makeJobs(1);
    const onGenerateLetter = vi.fn();
    renderResults([], jobs, onGenerateLetter);

    fireEvent.click(screen.getByText("Anschreiben erstellen"));

    expect(onGenerateLetter).toHaveBeenCalledTimes(1);
    expect(onGenerateLetter).toHaveBeenCalledWith(jobs[0], "");
  });
});
