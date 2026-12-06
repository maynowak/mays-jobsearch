import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LangProvider } from "../i18n";
import JobDetailDialog from "./JobDetailDialog";
import { translateJobDescription } from "../api";

vi.mock("../api", () => ({
  translateJobDescription: vi.fn(),
}));

const job = {
  slug: "detail-1",
  title: "Senior Platform Engineer",
  company_name: "Example GmbH",
  location: ["Berlin"],
  remote: true,
  source: ["arbeitnow"],
  description: "<p>Original English description.</p>",
  descriptionPlain: "Original English description.",
  language: "en",
  created_at: "2026-12-01T10:00:00Z",
  tags: ["AWS", "Java"],
};

const match = { score: 91, why: "<p>Good fit.</p>", prepare: "<p>Prepare a system design example.</p>", job };

beforeEach(() => localStorage.setItem("mj-lang", "de"));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe("JM-UX-48/50 job detail", () => {
  it("renders score, rank, source, date, employer and long title metadata", () => {
    render(<LangProvider><JobDetailDialog job={job as never} match={match as never} rank={2} onClose={() => {}} /></LangProvider>);
    expect(screen.getByRole("heading", { name: "Senior Platform Engineer" })).toBeInTheDocument();
    expect(screen.getAllByText("Example GmbH").length).toBeGreaterThan(0);
    expect(screen.getAllByText("#2").length).toBeGreaterThan(0);
    expect(screen.getAllByText("91").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/arbeitnow/i).length).toBeGreaterThan(0);
  });

  it("translates only on explicit action and preserves original access", async () => {
    vi.mocked(translateJobDescription).mockResolvedValue({
      translation: "<p>Deutsche Übersetzung.</p>",
      sourceLanguage: "en",
      targetLanguage: "de",
      translated: true,
    });
    render(<LangProvider><JobDetailDialog job={job as never} match={match as never} onClose={() => {}} /></LangProvider>);
    fireEvent.click(screen.getByRole("button", { name: /Deutsch lesen/i }));
    await waitFor(() => expect(translateJobDescription).toHaveBeenCalledTimes(1));
    expect(await screen.findByText("Deutsche Übersetzung.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Original anzeigen/i }));
    expect(screen.getByText("Original English description.")).toBeInTheDocument();
  });

  it("shows a free fallback notice and keeps the original available", async () => {
    vi.mocked(translateJobDescription).mockResolvedValue({
      translation: "Fallback auf Deutsch.",
      sourceLanguage: "en",
      targetLanguage: "de",
      translated: true,
      diagnostics: {
        requestId: "req-test",
        requestedModel: "google/gemma-4-26b-a4b-it:free",
        selectedModel: "google/gemma-4-26b-a4b-it:free",
        fallbackModel: "google/gemma-4-31b-it:free",
        attemptedModels: ["google/gemma-4-26b-a4b-it:free", "google/gemma-4-31b-it:free"],
        usedModel: "google/gemma-4-31b-it:free",
        modelConfirmed: true,
        provider: "openrouter",
        providerAttempts: 2,
        fallbackAttempted: true,
        fallbackSucceeded: true,
        errorCode: null,
        quotaStatus: "allowed",
      },
    });
    render(<LangProvider><JobDetailDialog job={job as never} match={match as never} onClose={() => {}} /></LangProvider>);
    fireEvent.click(screen.getByRole("button", { name: /Deutsch lesen/i }));
    expect(await screen.findByText("Fallback auf Deutsch.")).toBeInTheDocument();
    expect(await screen.findByText(/kostenlosen Ersatzmodell/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Original anzeigen/i }));
    expect(screen.getByText("Original English description.")).toBeInTheDocument();
  });

  it("handles missing metadata and translation errors without losing original text", async () => {
    vi.mocked(translateJobDescription).mockRejectedValue(new Error("offline"));
    render(<LangProvider><JobDetailDialog job={{ ...job, company_name: "", location: [], created_at: "" } as never} match={null} onClose={() => {}} /></LangProvider>);
    expect(screen.getByText("Original English description.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Deutsch lesen/i }));
    expect(await screen.findByText(/Übersetzung ist derzeit nicht verfügbar/i)).toBeInTheDocument();
    expect(screen.getByText("Original English description.")).toBeInTheDocument();
  });
  it("ignores a late translation response after the job changes", async () => {
    type TranslationResult = { translation: string; sourceLanguage: "en"; targetLanguage: "de"; translated: boolean };
    const deferred: { resolve?: (value: TranslationResult) => void } = {};
    vi.mocked(translateJobDescription).mockImplementation(() => new Promise((resolve) => {
      deferred.resolve = resolve as (value: TranslationResult) => void;
    }));
    const view = render(<LangProvider><JobDetailDialog job={job as never} match={match as never} onClose={() => {}} /></LangProvider>);
    fireEvent.click(screen.getByRole("button", { name: /Deutsch lesen/i }));
    const nextJob = { ...job, slug: "detail-2", title: "Next Role", description: "<p>Next original description.</p>", descriptionPlain: "Next original description." };
    view.rerender(<LangProvider><JobDetailDialog job={nextJob as never} match={null} onClose={() => {}} /></LangProvider>);
    deferred.resolve?.({ translation: "Late stale translation.", sourceLanguage: "en", targetLanguage: "de", translated: true });
    await waitFor(() => expect(screen.getByText("Next original description.")).toBeInTheDocument());
    expect(screen.queryByText("Late stale translation.")).toBeNull();
  });

});
