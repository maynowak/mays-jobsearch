import { useState, type ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Job } from "../types";
import { LangProvider } from "../i18n";
import JobWatchlist, {
  WATCHLIST_INITIAL_VISIBLE_COUNT,
} from "./JobWatchlist";
import {
  buildWatchlistSnapshot,
  type WatchlistJobSnapshot,
} from "../lib/jobWatchlist";

function makeJob(index: number, overrides: Partial<Job> = {}): Job {
  return {
    slug: `watch-job-${index}`,
    title: `Role ${index}`,
    company_name: `Company ${index}`,
    location: ["Berlin"],
    remote: false,
    tags: ["react"],
    url: `https://example.invalid/jobs/watch-job-${index}`,
    source: ["arbeitnow"],
    descriptionPlain:
      "Long description that must not be rendered in the compact watchlist list because details are available in the dialog.",
    ...overrides,
  };
}

function makeSnapshots(count: number): WatchlistJobSnapshot[] {
  return Array.from({ length: count }, (_, i) =>
    buildWatchlistSnapshot(makeJob(i)) as WatchlistJobSnapshot
  );
}

function renderWatchlist(
  entries: WatchlistJobSnapshot[],
  props: Partial<ComponentProps<typeof JobWatchlist>> = {}
) {
  return render(
    <LangProvider>
      <JobWatchlist entries={entries} onRemove={() => {}} {...props} />
    </LangProvider>
  );
}

function watchlistSection(): HTMLElement {
  return screen.getByRole("region", { name: "Gemerkte Stellen" });
}

function watchlistToggle(section: HTMLElement = watchlistSection()): HTMLButtonElement {
  return section.querySelector(".job-watchlist__toggle") as HTMLButtonElement;
}

function cssColor(hex: string): { r: number; g: number; b: number } {
  const value = hex.replace("#", "");
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

function luminance(hex: string): number {
  const { r, g, b } = cssColor(hex);
  const channel = (value: number) => {
    const normalized = value / 255;
    return normalized <= 0.03928
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

function cssToken(css: string, name: string): string {
  const match = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (!match) throw new Error(`token --${name} not found`);
  return match[1];
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("WATCHLIST_PRESENTATION_CONTRACT — UX-01..UX-04", () => {
  it("is collapsed by default with a compact header, count and accessible toggle", () => {
    renderWatchlist(makeSnapshots(3));
    const section = watchlistSection();

    expect(within(section).getByText("Merkliste")).toBeInTheDocument();
    expect(within(section).getByText("3 gemerkt")).toBeInTheDocument();
    expect(section).toHaveAttribute("data-watchlist-expanded", "false");

    const toggle = watchlistToggle(section);
    expect(toggle.tagName).toBe("BUTTON");
    expect(toggle).toHaveAttribute("type", "button");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAttribute("aria-controls", "watchlist-panel");
    expect(toggle).toHaveTextContent("Anzeigen");

    const panel = section.querySelector("#watchlist-panel") as HTMLElement;
    expect(panel).not.toBeNull();
    expect(panel).toHaveAttribute("hidden");
    // Hidden content is not exposed to the accessibility tree while collapsed.
    expect(screen.queryByRole("button", { name: "Details: Role 0" })).toBeNull();

    // Native button semantics: focusable and activated by click.
    toggle.focus();
    expect(toggle).toHaveFocus();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveTextContent("Einklappen");
    expect(panel).not.toHaveAttribute("hidden");
    expect(screen.getByRole("button", { name: "Details: Role 0" })).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent("Anzeigen");
    expect(panel).toHaveAttribute("hidden");
    expect(screen.queryByRole("button", { name: "Details: Role 0" })).toBeNull();
  });

  it("updates the count without auto-expanding and collapses only on a new-search signal, not on re-render", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const first = makeSnapshots(1);
    const { rerender } = renderWatchlist(first, { collapseSignal: 1 });
    expect(watchlistToggle()).toHaveAttribute("aria-expanded", "false");

    // More bookmarks while collapsed update the count and keep it collapsed.
    rerender(
      <LangProvider>
        <JobWatchlist entries={makeSnapshots(2)} onRemove={() => {}} collapseSignal={1} />
      </LangProvider>
    );
    expect(screen.getByText("2 gemerkt")).toBeInTheDocument();
    expect(watchlistToggle()).toHaveAttribute("aria-expanded", "false");

    // Expand, then another bookmark keeps it expanded (same signal = plain rerender).
    fireEvent.click(watchlistToggle());
    expect(watchlistToggle()).toHaveAttribute("aria-expanded", "true");
    rerender(
      <LangProvider>
        <JobWatchlist entries={makeSnapshots(3)} onRemove={() => {}} collapseSignal={1} />
      </LangProvider>
    );
    expect(screen.getByText("3 gemerkt")).toBeInTheDocument();
    expect(watchlistToggle()).toHaveAttribute("aria-expanded", "true");

    // A genuinely new search increments the signal and collapses the list.
    rerender(
      <LangProvider>
        <JobWatchlist entries={makeSnapshots(3)} onRemove={() => {}} collapseSignal={2} />
      </LangProvider>
    );
    expect(watchlistToggle()).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("3 gemerkt")).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("handles 0 entries as a compact empty state without a list, toggle or empty card area", () => {
    renderWatchlist([]);
    const section = watchlistSection();
    expect(within(section).getByText("0 gemerkt")).toBeInTheDocument();
    expect(within(section).getByText(/Noch keine Stellen gemerkt/)).toBeInTheDocument();
    expect(section.querySelector(".job-watchlist__list")).toBeNull();
    expect(section.querySelector(".job-watchlist__panel")).toBeNull();
    expect(section.querySelector(".job-watchlist__toggle")).toBeNull();
    expect(section.querySelectorAll(".watchlist-card")).toHaveLength(0);
  });

  it.each([1, 3])("renders all %i entries after expanding", (count) => {
    renderWatchlist(makeSnapshots(count));
    fireEvent.click(watchlistToggle());
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(count);
    expect(screen.queryByRole("button", { name: /Weitere \d+ anzeigen/ })).toBeNull();
  });

  it("bounds large lists at 6 entries by default and reveals 10 then 20 on request without nested scroll", () => {
    const { unmount } = renderWatchlist(makeSnapshots(10));
    fireEvent.click(watchlistToggle());
    expect(WATCHLIST_INITIAL_VISIBLE_COUNT).toBe(6);
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(6);
    const more10 = screen.getByRole("button", { name: "Weitere 4 anzeigen" });
    expect(more10).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(more10);
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(10);
    expect(screen.getByRole("button", { name: "Weniger anzeigen" })).toHaveAttribute("aria-expanded", "true");
    unmount();

    renderWatchlist(makeSnapshots(20));
    fireEvent.click(watchlistToggle());
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Weitere 14 anzeigen" }));
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(20);
    fireEvent.click(screen.getByRole("button", { name: "Weniger anzeigen" }));
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(6);
  });

  it("removing the last entry leaves no empty card area", () => {
    function Harness() {
      const [entries, setEntries] = useState<WatchlistJobSnapshot[]>(makeSnapshots(1));
      return (
        <JobWatchlist
          entries={entries}
          onRemove={(slug) => setEntries((current) => current.filter((entry) => entry.slug !== slug))}
        />
      );
    }
    render(
      <LangProvider>
        <Harness />
      </LangProvider>
    );
    fireEvent.click(watchlistToggle());
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(1);
    fireEvent.click(
      screen.getByRole("button", { name: "Stelle von der Merkliste entfernen: Role 0" })
    );
    const section = watchlistSection();
    expect(within(section).getByText("0 gemerkt")).toBeInTheDocument();
    expect(section.querySelector(".job-watchlist__list")).toBeNull();
    expect(section.querySelector(".job-watchlist__panel")).toBeNull();
    expect(section.querySelector(".job-watchlist__toggle")).toBeNull();
    expect(section.querySelectorAll(".watchlist-card")).toHaveLength(0);
  });

  it("keeps compact info and all actions, omits long descriptions, and makes no API call", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const onRemove = vi.fn();
    const onGenerateLetter = vi.fn();
    const onAtsEvaluate = vi.fn();
    const onApply = vi.fn();
    const onOpenApplication = vi.fn();
    const snapshot = makeSnapshots(1)[0];

    renderWatchlist([snapshot], {
      onRemove,
      onGenerateLetter,
      onAtsEvaluate,
      onApply,
      onOpenApplication,
      applicationStatuses: {
        "watch-job-0": { localId: "local-1", status: "draft", version: 1 },
      },
      applicationStatusReadState: "ready",
    });
    fireEvent.click(watchlistToggle());
    const card = document.querySelector(".watchlist-card") as HTMLElement;
    expect(within(card).getByText("Role 0")).toBeInTheDocument();
    expect(within(card).getByText("Company 0")).toBeInTheDocument();
    expect(within(card).getByText("Berlin")).toBeInTheDocument();
    expect(within(card).getByText(/Arbeitnow/)).toBeInTheDocument();
    expect(within(card).getByText("Entwurf")).toBeInTheDocument();
    expect(within(card).queryByText(/Long description/)).toBeNull();
    expect(card.querySelector(".watchlist-card__description")).toBeNull();

    const details = within(card).getByRole("button", { name: "Details: Role 0" });
    expect(details).toHaveAttribute("aria-haspopup", "dialog");
    expect(within(card).getByRole("link", { name: /Original-Anzeige ansehen/ })).toHaveAttribute(
      "href",
      "https://example.invalid/jobs/watch-job-0"
    );
    expect(within(card).getByRole("button", { name: "Anschreiben erstellen" })).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Mit ATS bewerten" })).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Bewerbung öffnen: Role 0 (Entwurf)" })).toBeInTheDocument();
    expect(within(card).queryByRole("button", { name: "Als beworben eintragen" })).toBeNull();
    expect(within(card).getByRole("button", { name: "Stelle von der Merkliste entfernen: Role 0" })).toBeInTheDocument();

    fireEvent.click(within(card).getByRole("button", { name: "Anschreiben erstellen" }));
    expect(onGenerateLetter).toHaveBeenCalledTimes(1);
    fireEvent.click(within(card).getByRole("button", { name: "Mit ATS bewerten" }));
    expect(onAtsEvaluate).toHaveBeenCalledTimes(1);
    fireEvent.click(within(card).getByRole("button", { name: "Stelle von der Merkliste entfernen: Role 0" }));
    expect(onRemove).toHaveBeenCalledWith("watch-job-0");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("uses the neutral card surface with turquoise accents and text contrast >= 4.5:1", async () => {
    const css = await readFile(resolve(__dirname, "../styles.css"), "utf8");
    const watchlistBlock = css.slice(
      css.indexOf("WG-D1 / JM-JOB-SEARCH-EXPERIENCE-01"),
      css.indexOf("WG-D D4/D6 / JM-JOB-SEARCH-EXPERIENCE-01")
    );
    const cardRule = /\.watchlist-card\s*\{([^}]*)\}/.exec(watchlistBlock)?.[1] ?? "";
    expect(cardRule).toContain("background: var(--surface);");
    expect(cardRule).not.toContain("background: var(--bg);");
    expect(cardRule).toContain("border-left: 3px solid var(--brand);");
    expect(watchlistBlock).not.toContain(".watchlist-card__description");

    const surface = cssToken(css, "surface");
    const text = cssToken(css, "text");
    const muted = cssToken(css, "muted");
    const badgeBackground = cssToken(css, "badge-bg");
    const badgeText = cssToken(css, "badge-text");
    const sourceBackground = cssToken(css, "badge-source-bg");
    const sourceText = cssToken(css, "badge-source-text");
    const textLink = cssToken(css, "text-link");

    expect(contrastRatio(text, surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(muted, surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(textLink, surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(badgeText, badgeBackground)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(sourceText, sourceBackground)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the mobile/compact layout free of overflow and nested scroll containers", async () => {
    const css = await readFile(resolve(__dirname, "../styles.css"), "utf8");
    const watchlistBlock = css.slice(
      css.indexOf("WG-D1 / JM-JOB-SEARCH-EXPERIENCE-01"),
      css.indexOf("WG-D D4/D6 / JM-JOB-SEARCH-EXPERIENCE-01")
    );
    expect(watchlistBlock).toContain("min-width: 0;");
    expect(watchlistBlock).toContain("overflow-wrap: anywhere;");
    expect(watchlistBlock).toContain("grid-template-columns: minmax(0, 1fr);");
    expect(watchlistBlock).toContain("@media (min-width: 760px)");
    expect(watchlistBlock).toContain("@media (max-width: 800px)");
    expect(watchlistBlock).toContain("@media (max-width: 430px)");
    expect(watchlistBlock).not.toMatch(/overflow-y:\s*(auto|scroll)/);
    expect(watchlistBlock).not.toMatch(/overflow:\s*auto/);
    expect(watchlistBlock).not.toMatch(/max-height:\s*\d/);
  });
});
