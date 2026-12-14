import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LangProvider } from "../i18n";
import JobDetailDialog from "./JobDetailDialog";
import MatchCard from "./MatchCard";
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

  // JM-UX-JOB-DETAIL-POLISH-04 (C01/C03/C07)
  function qualityJob(description: string) {
    return { ...job, description: `<p>${description}</p>`, descriptionPlain: description };
  }

  it("shows the source badge and the publication date in the header", () => {
    render(<LangProvider><JobDetailDialog job={job as never} match={match as never} rank={2} onClose={() => {}} /></LangProvider>);
    const sourceBadge = document.querySelector(".job-detail__head .job-detail__source-badge");
    expect(sourceBadge).not.toBeNull();
    expect(sourceBadge?.textContent).toContain("Arbeitnow");
    const dateLine = document.querySelector(".job-detail__date");
    expect(dateLine).not.toBeNull();
    expect(dateLine?.textContent).toMatch(/Veröffentlicht am \d{2}\.\d{2}\.2026/);
    expect(screen.getByText(/Veröffentlicht am \d{2}\.\d{2}\.2026/)).toBe(dateLine);
  });

  it("renders a compact suspected badge without claiming truncation", () => {
    render(<LangProvider><JobDetailDialog job={qualityJob("Der Betrieb erfolgt rund um die Uhr …") as never} onClose={() => {}} /></LangProvider>);
    const badge = document.querySelector('.job-detail__quality[data-description-integrity="suspected"]');
    expect(badge).not.toBeNull();
    expect(badge?.className).toContain("job-detail__quality--suspected");
    expect(badge?.textContent).toContain("Möglicherweise unvollständig");
    expect(badge?.textContent).toContain("Kürzung kann nicht sicher ausgeschlossen werden");
    expect(document.querySelector('.job-detail__quality[data-description-integrity="truncated"]')).toBeNull();
  });

  it("claims truncation only for a strong open-ending signal", () => {
    render(<LangProvider><JobDetailDialog job={qualityJob("Du entwickelst Spring-Services und pflegst die API. Deine Aufgaben umfassen und") as never} onClose={() => {}} /></LangProvider>);
    const badge = document.querySelector('.job-detail__quality[data-description-integrity="truncated"]');
    expect(badge).not.toBeNull();
    expect(badge?.className).toContain("job-detail__quality--truncated");
    expect(badge?.textContent).toContain("Unvollständig");
    expect(badge?.textContent).toContain("Textende deutet auf einen Abbruch hin");
  });

  it("renders an undeterminable ending neutrally, without an explanation", () => {
    render(<LangProvider><JobDetailDialog job={qualityJob("Hi") as never} onClose={() => {}} /></LangProvider>);
    const badge = document.querySelector('.job-detail__quality[data-description-integrity="unknown"]');
    expect(badge).not.toBeNull();
    expect(badge?.className).toContain("job-detail__quality--unknown");
    expect(badge?.className).not.toContain("--truncated");
    expect(badge?.textContent).toContain("Qualität nicht bestimmbar");
    expect(document.querySelector(".job-detail__quality-note")).toBeNull();
  });

  it("never claims truncation for a complete description", () => {
    render(<LangProvider><JobDetailDialog job={job as never} match={null} onClose={() => {}} /></LangProvider>);
    const badge = document.querySelector(".job-detail__quality");
    expect(badge?.getAttribute("data-description-integrity")).toBe("complete");
    expect(document.querySelector('.job-detail__quality[data-description-integrity="truncated"]')).toBeNull();
  });

  it("closes on Escape and returns focus to the triggering button", () => {
    const onClose = vi.fn();
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Stelle öffnen</button>
          {open && (
            <JobDetailDialog
              job={job as never}
              onClose={() => {
                setOpen(false);
                onClose();
              }}
            />
          )}
        </>
      );
    }
    render(<LangProvider><Harness /></LangProvider>);
    const trigger = screen.getByRole("button", { name: "Stelle öffnen" });
    trigger.focus();
    fireEvent.click(trigger);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Senior Platform Engineer" }));

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  // JM-UX-JOB-DETAIL-POLISH-04 correction 2 (F-02): the dialog reaches the same
  // verdict as the cards because both evaluate the normalised description text.
  const BODY =
    "Du entwickelst React-Anwendungen und betreust unsere Frontend-Plattform. " +
    "Du hast mindestens 3 Jahre Erfahrung mit TypeScript und React sowie Kenntnisse in CSS.";
  const CUT_HTML = `<p>${BODY} Außerdem arbeitest du mit modernen Frameworks und</p>`;
  const COMPLETE_HTML = `<p>${BODY} Bewerbung über unsere Webseite.</p>`;

  const htmlJob = (overrides: Record<string, unknown> = {}) => ({
    ...job,
    description: CUT_HTML,
    descriptionPlain: undefined,
    ...overrides,
  });

  it("F-02: evaluates HTML without descriptionPlain on its plain text", () => {
    render(<LangProvider><JobDetailDialog job={htmlJob() as never} match={null} onClose={() => {}} /></LangProvider>);
    const badge = document.querySelector(".job-detail__quality");
    expect(badge).toHaveAttribute("data-description-integrity", "truncated");
  });

  it("F-02: a natural HTML ending is complete", () => {
    render(<LangProvider><JobDetailDialog job={htmlJob({ description: COMPLETE_HTML }) as never} match={null} onClose={() => {}} /></LangProvider>);
    const badge = document.querySelector(".job-detail__quality");
    expect(badge).toHaveAttribute("data-description-integrity", "complete");
  });

  it("F-02: divergent HTML/plain representations keep the rendered HTML verdict", () => {
    render(
      <LangProvider>
        <JobDetailDialog
          job={htmlJob({
            description: CUT_HTML,
            descriptionPlain: `${BODY} Bewerbung über unsere Webseite.`,
          }) as never}
          match={null}
          onClose={() => {}}
        />
      </LangProvider>
    );
    expect(document.querySelector(".job-detail__quality")).toHaveAttribute(
      "data-description-integrity",
      "truncated"
    );
    cleanup();

    render(
      <LangProvider>
        <JobDetailDialog
          job={htmlJob({
            description: COMPLETE_HTML,
            descriptionPlain: `${BODY} Du arbeitest mit Frameworks und`,
          }) as never}
          match={null}
          onClose={() => {}}
        />
      </LangProvider>
    );
    expect(document.querySelector(".job-detail__quality")).toHaveAttribute(
      "data-description-integrity",
      "complete"
    );
  });

  it("F-02: HTML ending in a contact block or complete enumeration is complete", () => {
    render(
      <LangProvider>
        <JobDetailDialog
          job={htmlJob({
            description: `<p>${BODY}</p><p>Jetzt bewerben: <a href="mailto:jobs@example.de">jobs@example.de</a></p>`,
          }) as never}
          match={null}
          onClose={() => {}}
        />
      </LangProvider>
    );
    expect(document.querySelector(".job-detail__quality")).toHaveAttribute(
      "data-description-integrity",
      "complete"
    );
    cleanup();

    render(
      <LangProvider>
        <JobDetailDialog
          job={htmlJob({
            description:
              `<p>${BODY}</p><ul><li>React-Komponenten entwickeln</li>` +
              "<li>TypeScript-Schnittstellen pflegen</li><li>Code-Reviews durchführen</li></ul>",
          }) as never}
          match={null}
          onClose={() => {}}
        />
      </LangProvider>
    );
    expect(document.querySelector(".job-detail__quality")).toHaveAttribute(
      "data-description-integrity",
      "complete"
    );
  });

  it("F-02: explicit provider status wins over the HTML text", () => {
    render(
      <LangProvider>
        <JobDetailDialog
          job={htmlJob({ description: COMPLETE_HTML, descriptionTruncated: true }) as never}
          match={null}
          onClose={() => {}}
        />
      </LangProvider>
    );
    expect(document.querySelector(".job-detail__quality")).toHaveAttribute(
      "data-description-integrity",
      "truncated"
    );
    cleanup();

    render(
      <LangProvider>
        <JobDetailDialog
          job={htmlJob({ description: CUT_HTML, descriptionComplete: true }) as never}
          match={null}
          onClose={() => {}}
        />
      </LangProvider>
    );
    expect(document.querySelector(".job-detail__quality")).toHaveAttribute(
      "data-description-integrity",
      "complete"
    );
  });

  it("final round: card and dialog agree for empty text with an explicit provider verdict", () => {
    const providerJob = {
      ...job,
      source: ["arbeitnow"],
      description: "",
      descriptionPlain: "",
      descriptionTruncated: true,
    } as never;
    const providerMatch = { score: 80, why: "", prepare: "", job: providerJob } as never;

    const card = render(
      <LangProvider>
        <MatchCard match={providerMatch} index={0} onGenerateLetter={() => undefined} />
      </LangProvider>,
    );
    const cardIndicator = card.container.querySelector(".desc-quality");
    expect(cardIndicator).toHaveAttribute("data-description-integrity", "truncated");
    // Missing text is still reported separately; nothing is invented.
    expect(card.container.querySelector('[role="note"]')).toHaveTextContent(/keine vollständige Beschreibung/i);
    expect(card.container.querySelector("details")).toBeNull();
    cleanup();

    render(<LangProvider><JobDetailDialog job={providerJob} match={null} onClose={() => {}} /></LangProvider>);
    const dialogBadge = document.querySelector(".job-detail__quality");
    expect(dialogBadge).toHaveAttribute("data-description-integrity", "truncated");
    expect(document.querySelector('.job-detail__missing[role="note"]')).toHaveTextContent(/keine vollständige Beschreibung/i);
    expect(document.querySelector(".job-detail__description")).toBeNull();
    // Same verdict for the same inputs.
    expect(dialogBadge?.getAttribute("data-description-integrity")).toBe(
      cardIndicator?.getAttribute("data-description-integrity"),
    );
  });

  it("final round: whitespace-only HTML is missing text for card and dialog alike", () => {
    const whitespaceJob = {
      ...job,
      source: ["arbeitnow"],
      description: "<p>   \n  </p>",
      descriptionPlain: "<div>   </div>",
      descriptionTruncated: true,
    } as never;
    const whitespaceMatch = { score: 80, why: "", prepare: "", job: whitespaceJob } as never;

    const card = render(
      <LangProvider>
        <MatchCard match={whitespaceMatch} index={0} onGenerateLetter={() => undefined} />
      </LangProvider>,
    );
    const cardIndicator = card.container.querySelector(".desc-quality");
    expect(cardIndicator).toHaveAttribute("data-description-integrity", "truncated");
    expect(card.container.querySelector('[role="note"]')).toHaveTextContent(/keine vollständige Beschreibung/i);
    expect(card.container.querySelector("details")).toBeNull();
    expect(card.container.textContent).not.toContain("<p>");
    cleanup();

    render(<LangProvider><JobDetailDialog job={whitespaceJob} match={null} onClose={() => {}} /></LangProvider>);
    const dialogBadge = document.querySelector(".job-detail__quality");
    expect(dialogBadge).toHaveAttribute("data-description-integrity", "truncated");
    expect(document.querySelector('.job-detail__missing[role="note"]')).toHaveTextContent(/keine vollständige Beschreibung/i);
    expect(document.querySelector(".job-detail__description")).toBeNull();
    expect(dialogBadge?.getAttribute("data-description-integrity")).toBe(
      cardIndicator?.getAttribute("data-description-integrity"),
    );
  });

  it("final round: whitespace-only HTML falls back to the plain description without inventing text", () => {
    const plain = "Du entwickelst React-Anwendungen und betreust unsere Frontend-Plattform. Du hast mindestens 3 Jahre Erfahrung mit TypeScript und React und kennst dich mit CSS aus.";
    const fallbackJob = {
      ...job,
      source: ["arbeitnow"],
      description: "<p>   \n </p>",
      descriptionPlain: plain,
    } as never;
    const fallbackMatch = { score: 80, why: "", prepare: "", job: fallbackJob } as never;

    const card = render(
      <LangProvider>
        <MatchCard match={fallbackMatch} index={0} onGenerateLetter={() => undefined} />
      </LangProvider>,
    );
    expect(card.container.querySelector("details.match-description")).not.toBeNull();
    expect(card.container.textContent).toContain(plain);
    expect(card.container.querySelector('[role="note"]')).toBeNull();
    cleanup();

    render(<LangProvider><JobDetailDialog job={fallbackJob} match={null} onClose={() => {}} /></LangProvider>);
    expect(document.querySelector(".job-detail__description")).toHaveTextContent(plain);
    expect(document.querySelector('.job-detail__missing[role="note"]')).toBeNull();
  });

  it("F-02: translated view never mixes translation and original verdict", async () => {
    vi.mocked(translateJobDescription).mockResolvedValue({
      translation: `<p>${BODY} Außerdem arbeitest du mit modernen Frameworks und</p>`,
      sourceLanguage: "en",
      targetLanguage: "de",
      translated: true,
    });
    const translatedJob = htmlJob({
      language: "en",
      description: COMPLETE_HTML,
    });
    render(
      <LangProvider>
        <JobDetailDialog job={translatedJob as never} match={null} onClose={() => {}} />
      </LangProvider>
    );
    expect(document.querySelector(".job-detail__quality")).toHaveAttribute(
      "data-description-integrity",
      "complete"
    );
    fireEvent.click(screen.getByRole("button", { name: /Deutsch lesen/i }));
    await screen.findByText(/Außerdem arbeitest du mit modernen Frameworks und/);
    expect(document.querySelector(".job-detail__quality")).toHaveAttribute(
      "data-description-integrity",
      "complete"
    );
  });

});
