import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

function renderResults(matches: Match[], foundJobs: Job[], onGenerateLetter = () => {}) {
  return render(
    <LangProvider>
      <Results matches={matches} foundJobs={foundJobs} onGenerateLetter={onGenerateLetter} />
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

  it("gibt die Anschreiben-Aktion an RemainingCards weiter", () => {
    const jobs = makeJobs(1);
    const onGenerateLetter = vi.fn();
    renderResults([], jobs, onGenerateLetter);

    fireEvent.click(screen.getByText("Anschreiben erstellen"));

    expect(onGenerateLetter).toHaveBeenCalledTimes(1);
    expect(onGenerateLetter).toHaveBeenCalledWith(jobs[0], "");
  });
});
