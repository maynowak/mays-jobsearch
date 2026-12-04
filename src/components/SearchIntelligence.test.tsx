import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LangProvider } from "../i18n";
import SearchIntelligence from "./SearchIntelligence";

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
});
