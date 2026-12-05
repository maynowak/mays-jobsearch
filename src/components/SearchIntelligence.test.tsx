import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LangProvider } from "../i18n";
import SearchIntelligence from "./SearchIntelligence";

/** JM-UX-54A: deterministic CSS contract for the single status indicator. */
const CSS = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
function cssBlock(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = CSS.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  if (!match) throw new Error(`CSS block for "${selector}" not found`);
  return match[1];
}

beforeEach(() => localStorage.setItem("mj-lang", "de"));
afterEach(() => cleanup());

describe("SearchIntelligence", () => {
  it("shows a generous idle core below the filters", () => {
    const { container } = render(<LangProvider><SearchIntelligence phase="idle" variant="hero" /></LangProvider>);
    expect(screen.getByText("Dein Karriere-Signal, verbunden")).toBeInTheDocument();
    expect(screen.getAllByText(/Bereit für deine nächste Suche/).length).toBeGreaterThan(0);
    expect(container.querySelector(".intelligence-core.is-hero")).not.toBeNull();
    expect(container.querySelector(".intelligence-core__label--profile")).toHaveTextContent("Profil");
  });

  it("highlights the real matching step without fabricating progress", () => {
    const { container } = render(<LangProvider><SearchIntelligence phase="matching" variant="flow" /></LangProvider>);
    expect(screen.getAllByText(/Das KI-Matching bewertet/).length).toBeGreaterThan(0);
    expect(container.querySelector('[data-step="matching"]')).toHaveClass("is-active");
    expect(container.querySelector('[data-step="jobs"]')).not.toHaveClass("is-complete");
  });

  it("does not claim matching completion when only jobs were found", () => {
    const { container } = render(<LangProvider><SearchIntelligence phase="jobs" variant="flow" /></LangProvider>);
    expect(screen.getAllByText(/Stellen gefunden/).length).toBeGreaterThan(0);
    expect(container.querySelector('[data-step="matching"]')).not.toHaveClass("is-complete");
    expect(container.querySelector('[data-step="jobs"]')).toHaveClass("is-active");
    expect(container.querySelector('[data-step="jobs"]')).not.toHaveClass("is-complete");
  });

  it("suppresses duplicate live announcements when requested", () => {
    render(<LangProvider><SearchIntelligence phase="matching" variant="flow" announce={false} /></LangProvider>);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("stops animation semantics for errors", () => {
    const { container } = render(<LangProvider><SearchIntelligence phase="error" variant="flow" /></LangProvider>);
    expect(screen.getAllByText(/konnte nicht abgeschlossen werden/).length).toBeGreaterThan(0);
    expect(container.querySelector(".intelligence-flow--error")).not.toBeNull();
  });

  it.each(["searching", "matching"] as const)("shows three dots immediately after the upper core status during %s", (phase) => {
    const { container } = render(<LangProvider><SearchIntelligence phase={phase} variant="core" /></LangProvider>);
    const state = container.querySelector(".intelligence-core__state");
    expect(state).not.toBeNull();
    expect(state?.querySelectorAll(".activity-dots i").length).toBe(3);
    expect(state?.querySelector(".activity-dots")?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelectorAll(".activity-dots").length).toBe(1);
  });

  it.each(["idle", "jobs", "complete", "error"] as const)("hides dots for inactive core phase %s", (phase) => {
    const { container } = render(<LangProvider><SearchIntelligence phase={phase} variant="core" /></LangProvider>);
    expect(container.querySelector(".intelligence-core__state")).not.toBeNull();
    expect(container.querySelector(".activity-dots")).toBeNull();
  });

  it("suppresses dots when the visible context is another status renderer", () => {
    const { container } = render(<LangProvider><SearchIntelligence phase="searching" variant="core" showActivity={false} /></LangProvider>);
    expect(container.querySelector(".activity-dots")).toBeNull();
  });

  it("keeps the orbit decoration unchanged while dots are shown", () => {
    const { container } = render(<LangProvider><SearchIntelligence phase="searching" variant="core" /></LangProvider>);
    expect(container.querySelector(".intelligence-core__orbit svg")).not.toBeNull();
    expect(container.querySelectorAll(".intelligence-core__ring").length).toBe(3);
    expect(container.querySelector(".intelligence-core__halo")).not.toBeNull();
  });

  it("anchors the dots to the visible active flow step when results are present", () => {
    const { container } = render(<LangProvider><SearchIntelligence phase="matching" variant="flow" /></LangProvider>);
    const active = container.querySelector('[data-step="matching"]');
    expect(active).toHaveClass("is-active");
    expect(active).toHaveTextContent("Stellen werden bewertet …");
    expect(active?.querySelectorAll(".activity-dots i").length).toBe(3);
    expect(container.querySelectorAll(".activity-dots").length).toBe(1);
  });

  it("styles the dots inline-flex with a fixed em box so the layout does not jump", () => {
    const block = cssBlock(".activity-dots");
    expect(block).toContain("display: inline-flex");
    expect(block).toContain("width: 1.9em");
    expect(block).toContain("height: 1em");
  });

  it("colors the dots turquoise (#22d3ee) with a glowing pulse", () => {
    const block = cssBlock(".activity-dots i");
    expect(block).toContain("background: #22d3ee");
    expect(block).toContain("animation: activity-dot-pulse");
    expect(CSS).toContain("@keyframes activity-dot-pulse");
  });

  it("pulses the three dots sequentially via staggered animation delays", () => {
    expect(cssBlock(".activity-dots i:nth-child(2)")).toContain("animation-delay: 0.16s");
    expect(cssBlock(".activity-dots i:nth-child(3)")).toContain("animation-delay: 0.32s");
  });

  it("disables dot animation under prefers-reduced-motion", () => {
    const rule = CSS.match(/@media \(prefers-reduced-motion: reduce\) \{\s*\.activity-dots i \{[^}]*\}\s*\}/);
    expect(rule?.[0]).toContain(".activity-dots i");
    expect(rule?.[0]).toContain("animation: none");
  });

  it("anchors the dots next to the visible upper status contexts only", () => {
    expect(cssBlock(".intelligence-core__state .activity-dots")).toContain("margin-left");
    expect(cssBlock(".intelligence-flow li .activity-dots")).toContain("margin-inline-start");
    expect(CSS).not.toMatch(/\.search-results-summary[^{]*\.activity-dots/);
    expect(CSS).not.toMatch(/\.search-form[^{]*\.activity-dots/);
  });
});
