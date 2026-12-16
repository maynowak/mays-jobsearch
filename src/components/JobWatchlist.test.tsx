import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Job, Match } from "../types";
import { LangProvider } from "../i18n";
import MatchCard from "./MatchCard";
import RemainingCard from "./RemainingCard";
import Results from "./Results";
import JobWatchlist from "./JobWatchlist";
import {
  buildWatchlistSnapshot,
  type WatchlistJobSnapshot,
} from "../lib/jobWatchlist";

const job: Job = {
  slug: "watch-job-1",
  title: "Frontend Engineer",
  company_name: "Watchlist GmbH",
  location: ["Berlin"],
  remote: false,
  tags: ["react"],
  url: "https://example.invalid/jobs/watch-job-1",
  source: ["arbeitnow"],
  descriptionPlain:
    "Wir suchen eine Frontend-Entwicklerin mit React, TypeScript und Barrierefreiheitserfahrung für ein Produktteam in Berlin. Die Stelle umfasst die Entwicklung, Qualitätssicherung und Abstimmung mit Design und Backend.",
};

const snapshot = buildWatchlistSnapshot(job) as WatchlistJobSnapshot;

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("JOB_WATCHLIST_CONTRACT — component", () => {
  it("renders the central watchlist with count, job information, link and actions without API calls", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const onRemove = vi.fn();
    const onGenerateLetter = vi.fn();
    const onAtsEvaluate = vi.fn();

    render(
      <LangProvider>
        <JobWatchlist
          entries={[snapshot]}
          onRemove={onRemove}
          onGenerateLetter={onGenerateLetter}
          onAtsEvaluate={onAtsEvaluate}
        />
      </LangProvider>
    );

    const section = screen.getByRole("region", { name: "Gemerkte Stellen" });
    expect(within(section).getByText("Merkliste")).toBeInTheDocument();
    expect(within(section).getByText("1 gemerkt")).toBeInTheDocument();
    // UX-01: the list starts collapsed; opening it reveals the entries.
    const toggle = within(section).getByRole("button", { name: "Anzeigen" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const card = section.querySelector(".watchlist-card") as HTMLElement;
    expect(within(card).getByText("Frontend Engineer")).toBeInTheDocument();
    expect(within(card).getByText("Watchlist GmbH")).toBeInTheDocument();
    expect(within(card).getByText("Berlin")).toBeInTheDocument();
    expect(within(card).getByText(/Arbeitnow/)).toBeInTheDocument();
    const link = within(card).getByRole("link", { name: /Original-Anzeige ansehen/ });
    expect(link).toHaveAttribute("href", "https://example.invalid/jobs/watch-job-1");
    expect(link).toHaveAttribute("target", "_blank");
    expect(within(card).getByRole("button", { name: "Details: Frontend Engineer" })).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Anschreiben erstellen" })).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Mit ATS bewerten" })).toBeInTheDocument();

    fireEvent.click(within(card).getByRole("button", { name: "Anschreiben erstellen" }));
    expect(onGenerateLetter).toHaveBeenCalledWith(expect.objectContaining({ slug: "watch-job-1" }), "");
    fireEvent.click(within(card).getByRole("button", { name: "Mit ATS bewerten" }));
    expect(onAtsEvaluate).toHaveBeenCalledWith(expect.objectContaining({ slug: "watch-job-1" }));
    fireEvent.click(within(card).getByRole("button", { name: "Stelle von der Merkliste entfernen: Frontend Engineer" }));
    expect(onRemove).toHaveBeenCalledWith("watch-job-1");

    // Displaying and interacting with the watchlist never triggers a network call.
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("shows an empty state and the 0 count", () => {
    render(
      <LangProvider>
        <JobWatchlist entries={[]} onRemove={() => {}} />
      </LangProvider>
    );
    expect(screen.getByText("0 gemerkt")).toBeInTheDocument();
    expect(screen.getByText(/Noch keine Stellen gemerkt/)).toBeInTheDocument();
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(0);
  });

  it("offers bookmark toggles on scored and unscored cards with pressed state", () => {
    const onToggle = vi.fn();
    const match: Match = { score: 90, why: "passt", prepare: "Frage", job };

    const { unmount } = render(
      <LangProvider>
        <MatchCard
          match={match}
          index={0}
          onGenerateLetter={() => {}}
          watchlisted={false}
          onToggleWatchlist={onToggle}
        />
      </LangProvider>
    );
    const addButton = screen.getByRole("button", { name: "Stelle merken: Frontend Engineer" });
    expect(addButton).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(addButton);
    expect(onToggle).toHaveBeenCalledWith(job);
    unmount();

    const remaining = render(
      <LangProvider>
        <RemainingCard
          job={job}
          onGenerateLetter={() => {}}
          watchlisted
          onToggleWatchlist={onToggle}
        />
      </LangProvider>
    );
    const activeButton = screen.getByRole("button", {
      name: "Stelle von der Merkliste entfernen: Frontend Engineer",
    });
    expect(activeButton).toHaveAttribute("aria-pressed", "true");
    expect(activeButton).toHaveTextContent("Gemerkt");
    fireEvent.click(activeButton);
    expect(onToggle).toHaveBeenCalledTimes(2);
    remaining.unmount();
  });

  it("passes watchlist state and toggle handler through Results without losing D2 layout markers", () => {
    const onToggle = vi.fn();
    render(
      <LangProvider>
        <Results
          matches={[{ score: 88, why: "gut", prepare: "", job }]}
          foundJobs={[job, { ...job, slug: "watch-job-2", title: "Other Role" }]}
          onGenerateLetter={() => {}}
          watchlist={[snapshot]}
          onToggleWatchlist={onToggle}
        />
      </LangProvider>
    );
    expect(document.querySelector(".results")).toHaveAttribute("data-effective-view");
    const active = screen.getByRole("button", {
      name: "Stelle von der Merkliste entfernen: Frontend Engineer",
    });
    expect(active).toHaveAttribute("aria-pressed", "true");
    const idle = screen.getByRole("button", { name: "Stelle merken: Other Role" });
    expect(idle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(idle);
    expect(onToggle).toHaveBeenCalledWith(expect.objectContaining({ slug: "watch-job-2" }));
  });

  it("keeps watchlist touch targets at least 44px and responsive rules present", async () => {
    const css = await readFile(resolve(__dirname, "../styles.css"), "utf8");
    expect(css).toContain(".watchlist-toggle,\n.watchlist-remove {");
    const watchlistBlock = css.slice(css.indexOf("WG-D1 / JM-JOB-SEARCH-EXPERIENCE-01"));
    expect(watchlistBlock).toContain("min-height: 44px;");
    expect(watchlistBlock).toContain("grid-template-columns: minmax(0, 1fr);");
    expect(watchlistBlock).toContain("@media (min-width: 760px)");
    expect(watchlistBlock).toContain("@media (max-width: 430px)");
  });
});
