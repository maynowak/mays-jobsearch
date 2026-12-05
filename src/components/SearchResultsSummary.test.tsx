import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LangProvider } from "../i18n";
import SearchResultsSummary from "./SearchResultsSummary";

function renderSummary(count: number, overrides: Partial<React.ComponentProps<typeof SearchResultsSummary>> = {}) {
  const onJump = vi.fn();
  const onMatch = vi.fn();
  const view = render(
    <LangProvider>
      <SearchResultsSummary count={count} matching={false} onJump={onJump} onMatch={onMatch} {...overrides} />
    </LangProvider>
  );
  return { view, onJump, onMatch };
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("SEARCH-RESULTS-MOBILE-UX-04 summary", () => {
  it("uses the singular count and action for one job", () => {
    const { onJump, onMatch } = renderSummary(1);
    expect(screen.getByText("1 Stelle gefunden")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Zu der Stelle" }));
    fireEvent.click(screen.getByRole("button", { name: "Mit KI bewerten" }));
    expect(onJump).toHaveBeenCalledTimes(1);
    expect(onMatch).toHaveBeenCalledTimes(1);
    expect(document.getElementById("match-btn")).toBeInTheDocument();
  });

  it("uses the plural count and action for many jobs", () => {
    renderSummary(12);
    expect(screen.getByText("12 Stellen gefunden")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Zu den 12 Stellen" })).toBeInTheDocument();
  });

  it("disables the AI action while matching and exposes loading state", () => {
    const { onMatch } = renderSummary(4, { matching: true });
    const button = screen.getByRole("button", { name: "Stellen werden bewertet …" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(document.querySelector(".spinner")).not.toBeNull();
    fireEvent.click(button);
    expect(onMatch).not.toHaveBeenCalled();
  });

  it("renders English labels without translating user-facing data", () => {
    localStorage.setItem("mj-lang", "en");
    renderSummary(2);
    expect(screen.getByText("2 jobs found")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View all 2 jobs" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Evaluate with AI" })).toBeInTheDocument();
  });
  it("uses state-aware labels for partial and complete evaluation", () => {
    const { view } = renderSummary(4, { scoredCount: 2, unscoredCount: 2 });
    expect(screen.getByRole("button", { name: "Weitere Stellen bewerten" })).toBeInTheDocument();
    view.rerender(
      <LangProvider>
        <SearchResultsSummary count={4} scoredCount={4} unscoredCount={0} matching={false} onJump={() => {}} onMatch={() => {}} />
      </LangProvider>
    );
    expect(screen.getByRole("button", { name: "Erneut mit KI bewerten" })).toBeInTheDocument();
  });

  it("shows animated activity dots during matching without another live status", () => {
    renderSummary(4, { matching: true });
    expect(document.querySelectorAll(".activity-dots i").length).toBe(3);
    expect(document.querySelector(".activity-dots")?.getAttribute("aria-hidden")).toBe("true");
  });

});
