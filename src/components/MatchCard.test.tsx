import { describe, expect, it, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/react";
import MatchCard from "./MatchCard";
import { LangProvider } from "../i18n";
import { fetchJobDetails } from "../api";
import type { Match, Job } from "../types";

vi.mock("../api", () => ({ fetchJobDetails: vi.fn() }));

const createTestJob = (overrides = {}): Job => ({
  slug: "test-job",
  title: "Software Engineer",
  company_name: "Test Company",
  location: ["Berlin"],
  remote: false,
  tags: ["JavaScript", "React"],
  url: "https://example.com/job",
  source: ["arbeitnow"],
  ...overrides,
});

const createTestMatch = (overrides = {}): Match => ({
  score: 85,
  why: "This job matches your skills in JavaScript and React.",
  prepare: "Prepare questions about React hooks.",
  job: createTestJob(),
  ...overrides,
});

function renderMatchCard(props: any, lang: "en" | "de" = "de") {
  try { localStorage.setItem("mj-lang", lang); } catch {}
  return render(
    <LangProvider>
      <MatchCard {...props} />
    </LangProvider>
  );
}

describe("MatchCard - ATS Evaluation Button", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders ATS evaluate button when onAtsEvaluate is provided", () => {
    const match = createTestMatch();
    const onAtsEvaluate = vi.fn();

    renderMatchCard({
      match,
      index: 0,
      onGenerateLetter: () => {},
      onAtsEvaluate,
    });

    expect(screen.getByText("Mit ATS bewerten")).toBeInTheDocument();
  });

  it("does not render ATS evaluate button when onAtsEvaluate is not provided", () => {
    const match = createTestMatch();

    renderMatchCard({
      match,
      index: 0,
      onGenerateLetter: () => {},
    });

    expect(screen.queryByText("Mit ATS bewerten")).not.toBeInTheDocument();
  });

  it("calls onAtsEvaluate with the correct job when ATS button is clicked", () => {
    const match = createTestMatch();
    const onAtsEvaluate = vi.fn();

    renderMatchCard({
      match,
      index: 0,
      onGenerateLetter: () => {},
      onAtsEvaluate,
    });

    fireEvent.click(screen.getByText("Mit ATS bewerten"));

    expect(onAtsEvaluate).toHaveBeenCalledTimes(1);
    expect(onAtsEvaluate).toHaveBeenCalledWith(match.job);
  });

  it("renders both ATS and Letter buttons when both handlers provided", () => {
    const match = createTestMatch();

    renderMatchCard({
      match,
      index: 0,
      onGenerateLetter: () => {},
      onAtsEvaluate: () => {},
    });

    expect(screen.getByText("Anschreiben erstellen")).toBeInTheDocument();
    expect(screen.getByText("Mit ATS bewerten")).toBeInTheDocument();
  });

  it("renders ATS button alongside Letter button when both handlers provided", () => {
    const match = createTestMatch();

    renderMatchCard({
      match,
      index: 0,
      onGenerateLetter: () => {},
      onAtsEvaluate: () => {},
    });

    expect(screen.getByText("Anschreiben erstellen")).toBeInTheDocument();
    expect(screen.getByText("Mit ATS bewerten")).toBeInTheDocument();
  });

  it("loads short Arbeitsagentur details before ATS", async () => {
    const job = createTestJob({
      source: ["arbeitsagentur"],
      description: "",
      descriptionPlain: "",
    });
    const match = createTestMatch({ job });
    const enriched = {
      ...job,
      description: "<p>Vollständige Beschreibung</p>",
      descriptionPlain:
        "Vollständige Beschreibung mit AWS. Wir entwickeln Systeme und suchen Erfahrung mit Requirements.",
    };
    const onAtsEvaluate = vi.fn();
    vi.mocked(fetchJobDetails).mockReset();
    vi.mocked(fetchJobDetails).mockResolvedValue({ jobs: { [job.slug]: enriched } });

    renderMatchCard({ match, index: 0, onGenerateLetter: () => {}, onAtsEvaluate });
    fireEvent.click(screen.getByText("Mit ATS bewerten"));

    await waitFor(() =>
      expect(onAtsEvaluate).toHaveBeenCalledWith(
        expect.objectContaining({ descriptionPlain: enriched.descriptionPlain }),
        "reloaded"
      )
    );
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  it("keeps the original posting link in the shared action bar", () => {
    const match = createTestMatch();

    renderMatchCard({
      match,
      index: 0,
      onGenerateLetter: () => {},
      onAtsEvaluate: () => {},
    });

    const link = screen.getByRole("link", { name: /Original-Anzeige ansehen/ });
    expect(link).toHaveAttribute("href", "https://example.com/job");
    expect(link.closest(".job-actions")).not.toBeNull();
  });

  it("passes the selected job and prepare text to the letter callback", () => {
    const match = createTestMatch();
    const onGenerateLetter = vi.fn();

    renderMatchCard({
      match,
      index: 0,
      onGenerateLetter,
      onAtsEvaluate: () => {},
    });

    fireEvent.click(screen.getByText("Anschreiben erstellen"));

    expect(onGenerateLetter).toHaveBeenCalledTimes(1);
    expect(onGenerateLetter).toHaveBeenCalledWith(match.job, match.prepare);
  });
});
describe("MatchCard - Match Radar identity", () => {
  afterEach(() => cleanup());

  it("exposes the stable job slug and title for the result radar", () => {
    const { container } = renderMatchCard({
      match: createTestMatch(),
      index: 3,
      onGenerateLetter: () => {},
    });
    const card = container.querySelector("[data-radar-job-id]");
    expect(card).toHaveAttribute("data-radar-job-id", "test-job");
    expect(card).toHaveAttribute("data-radar-job-title", "Software Engineer");
  });
});

describe("MatchCard - compact description overview", () => {
  afterEach(() => cleanup());

  const LONG_DESCRIPTION =
    "Wir entwickeln und betreuen zuverlässige Cloud-Systeme für unser Produkt. " +
    "Du bringst Erfahrung mit TypeScript, React und Node.js mit und unterstützt unser Team bei der Weiterentwicklung der Plattform. " +
    "Wir bieten abwechslungsreiche Aufgaben, moderne Technologien und die Möglichkeit, die Architektur selbst mitzugestalten.";

  const longDescriptionMatch = () =>
    createTestMatch({
      job: createTestJob({
        description: `<p>${LONG_DESCRIPTION}</p>`,
        descriptionPlain: LONG_DESCRIPTION,
      }),
    });

  it("shows a short plain-text preview collapsed by default", () => {
    const { container } = renderMatchCard({
      match: longDescriptionMatch(),
      index: 0,
      onGenerateLetter: () => {},
    });

    const details = container.querySelector("details.match-description") as HTMLDetailsElement | null;
    expect(details).not.toBeNull();
    expect(details?.open).toBe(false);

    const summaryText = details?.querySelector("summary")?.textContent ?? "";
    expect(summaryText.startsWith("Stellenbeschreibung: ")).toBe(true);
    const preview = summaryText.slice("Stellenbeschreibung: ".length);
    expect(preview.length).toBeLessThanOrEqual(240);
    expect(preview.endsWith("…")).toBe(true);
    expect(preview).toMatch(/\s…$/);
    expect(preview).not.toContain("Architektur selbst mitzugestalten");
    // Plain text only — the summary never contains markup.
    expect(summaryText).not.toContain("<");
    // A sufficient description shows no hint.
    expect(screen.queryAllByRole("note")).toHaveLength(0);
    // The full sanitized HTML is already rendered in the body.
    expect(details?.querySelector(".html-content")).toHaveTextContent(
      "Architektur selbst mitzugestalten"
    );
  });

  it("reveals the full rendered HTML after expanding the summary", () => {
    const { container } = renderMatchCard({
      match: longDescriptionMatch(),
      index: 0,
      onGenerateLetter: () => {},
    });

    const details = container.querySelector("details.match-description") as HTMLDetailsElement;
    const summary = details.querySelector("summary") as HTMLElement;

    expect(details.open).toBe(false);
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    expect(details.querySelector(".html-content p")).toHaveTextContent(
      "Wir entwickeln und betreuen"
    );
  });

  it("shows exactly one no-description hint when the description is empty", () => {
    const match = createTestMatch({
      job: createTestJob({ description: "", descriptionPlain: "" }),
    });
    const { container } = renderMatchCard({
      match,
      index: 0,
      onGenerateLetter: () => {},
    });

    const hints = screen.getAllByRole("note");
    expect(hints).toHaveLength(1);
    expect(hints[0]).toHaveTextContent(
      "Von dieser Quelle ist keine vollständige Beschreibung verfügbar."
    );
    expect(container.querySelector("details.match-description")).toBeNull();
    expect(screen.queryByText(/nur eine gekürzte Beschreibung/)).not.toBeInTheDocument();
  });

  it("shows exactly one partial-description hint for a shortened source copy", () => {
    const match = createTestMatch({
      job: createTestJob({ description: "<p>Kurz.</p>", descriptionPlain: "Kurz." }),
    });
    const { container } = renderMatchCard({
      match,
      index: 0,
      onGenerateLetter: () => {},
    });

    const hints = screen.getAllByRole("note");
    expect(hints).toHaveLength(1);
    expect(hints[0]).toHaveTextContent("Diese Quelle liefert nur eine gekürzte Beschreibung.");
    expect(screen.queryByText(/keine vollständige Beschreibung/)).not.toBeInTheDocument();
    const details = container.querySelector("details.match-description") as HTMLDetailsElement;
    expect(details).not.toBeNull();
    expect(details.open).toBe(false);
    expect(details.querySelector("summary")?.textContent).toBe("Stellenbeschreibung: Kurz.");
  });

  it("keeps exactly one primary action and subordinate secondary actions", () => {
    renderMatchCard({
      match: createTestMatch(),
      index: 0,
      onGenerateLetter: () => {},
      onAtsEvaluate: () => {},
      onOpenDetail: () => {},
    });

    const bar = document.querySelector(".job-actions");
    expect(bar).not.toBeNull();
    expect(bar?.querySelectorAll(".job-action--primary")).toHaveLength(1);
    expect(bar?.querySelectorAll(".job-action--secondary")).toHaveLength(3);
    expect(screen.getByRole("button", { name: /Details:/ }).className).toContain(
      "job-action--primary"
    );
    expect(screen.getByText("Anschreiben erstellen").className).toContain(
      "job-action--secondary"
    );
    expect(screen.getByText("Mit ATS bewerten").className).toContain("job-action--secondary");
    expect(
      screen.getByRole("link", { name: /Original-Anzeige ansehen/ }).className
    ).toContain("job-action--secondary");
  });
});
