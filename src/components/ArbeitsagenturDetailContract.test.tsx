/**
 * JM-UX-JOB-DETAIL-POLISH-04 — Arbeitsagentur (BA) detail-fetch contract on the
 * result cards. Closes only the matrix gaps: BA-01 (no fetch while rendering),
 * BA-15 (job isolation) and BA-19 (translation handoff uses the loaded text).
 *
 * Assumptions (see docs/reports/JM-UX-JOB-DETAIL-POLISH-04-COVERAGE-MATRIX.md):
 * - `src/api.ts#fetchJobDetails` is the single detail entry point; it is mocked
 *   here, so these tests prove the *call contract* (when / with which slugs) and
 *   the rendering contract, not the HTTP layer. The HTTP layer is covered by
 *   tests/api/job-details.test.mjs and tests/api/detail-enrich.test.mjs.
 * - No live provider call is made; all fixtures are local and deterministic.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { Job, Match } from "../types";
import { LangProvider } from "../i18n";
import RemainingCard from "./RemainingCard";
import MatchCard from "./MatchCard";

vi.mock("../api", () => ({
  fetchJobDetails: vi.fn(),
  translateJobDescription: vi.fn(),
  fetchModels: vi.fn().mockResolvedValue({
    models: [],
    defaultModel: null,
    fallbackModel: null,
    recommendedModel: null,
    fallbackMaxAttempts: 3,
  }),
  setFallbackMaxAttempts: vi.fn(),
}));

import { fetchJobDetails, translateJobDescription } from "../api";

function baJob(slug: string, overrides: Partial<Job> = {}): Job {
  return {
    slug,
    title: `Fachkraft ${slug}`,
    company_name: "Agentur Betrieb",
    location: ["Berlin"],
    remote: false,
    tags: ["React"],
    url: `https://www.arbeitsagentur.de/jobsuche/suche?id=${slug}`,
    source: ["arbeitsagentur"],
    description: "",
    descriptionPlain: "",
    ...overrides,
  } as Job;
}

function renderRemaining(job: Job) {
  try {
    localStorage.setItem("mj-lang", "de");
  } catch {
    /* noop */
  }
  return render(
    <LangProvider>
      <RemainingCard job={job} />
    </LangProvider>,
  );
}

beforeEach(() => {
  vi.mocked(fetchJobDetails).mockReset();
  vi.mocked(translateJobDescription).mockReset();
  try {
    localStorage.setItem("mj-lang", "de");
  } catch {
    /* noop */
  }
});

afterEach(() => {
  cleanup();
  try {
    localStorage.clear();
  } catch {
    /* noop */
  }
});

describe("JM-UX-JOB-DETAIL-POLISH-04 BA-01: rendering a card never loads details", () => {
  it("a MatchCard with an empty Arbeitsagentur description issues no request", () => {
    const job = baJob("ba-render-match");
    const match = { score: 70, why: "", prepare: "", job } as unknown as Match;

    render(
      <LangProvider>
        <MatchCard match={match} index={0} onGenerateLetter={() => undefined} onAtsEvaluate={() => undefined} />
      </LangProvider>,
    );

    expect(fetchJobDetails).not.toHaveBeenCalled();
  });

  it("a RemainingCard with an empty Arbeitsagentur description issues no request", () => {
    renderRemaining(baJob("ba-render-remaining"));

    expect(fetchJobDetails).not.toHaveBeenCalled();
    // The explicit control is the only trigger.
    expect(screen.getByRole("button", { name: "Mehr anzeigen" })).toBeInTheDocument();
  });
});

describe("JM-UX-JOB-DETAIL-POLISH-04 BA-15: a detail response stays with its job", () => {
  it("requests only its own slug and never displays another job's text", async () => {
    const own = baJob("ba-own");
    const other = baJob("ba-other");
    const OTHER_SECRET = "FREMDE-BESCHREIBUNG-DIE-NICHT-ANGEZEIGT-WERDEN-DARF";

    vi.mocked(fetchJobDetails).mockResolvedValue({
      jobs: {
        // The endpoint answers with a DIFFERENT job than the one that asked.
        [other.slug]: {
          ...other,
          description: `<p>${OTHER_SECRET}</p>`,
          descriptionPlain: OTHER_SECRET,
        },
      },
    });

    const { container } = render(
      <LangProvider>
        <>
          <RemainingCard job={own} />
          <RemainingCard job={other} />
        </>
      </LangProvider>,
    );
    const cards = container.querySelectorAll("li.remaining-card");
    expect(cards).toHaveLength(2);

    // Only the first card is triggered.
    fireEvent.click(within(cards[0] as HTMLElement).getByRole("button", { name: "Mehr anzeigen" }));

    // The card reports its own load failure instead of borrowing foreign text.
    expect(
      await within(cards[0] as HTMLElement).findByText(/vollständigen Details konnten nicht geladen werden/i),
    ).toBeInTheDocument();
    expect(container.textContent).not.toContain(OTHER_SECRET);
    // The untouched card did not become a consumer of the response either.
    expect(within(cards[1] as HTMLElement).getByRole("button", { name: "Mehr anzeigen" })).toBeInTheDocument();
    expect(within(cards[1] as HTMLElement).queryByText(/vollständigen Details konnten nicht geladen werden/i)).toBeNull();

    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
    expect(fetchJobDetails).toHaveBeenCalledWith([own.slug]);
  });

  it("keeps an already loaded card untouched when the same endpoint answers for another slug", async () => {
    const loaded = baJob("ba-loaded");
    const asked = baJob("ba-asked");
    vi.mocked(fetchJobDetails).mockResolvedValue({
      jobs: {
        [loaded.slug]: {
          ...loaded,
          description: "<p>Eigene geladene Beschreibung mit React und TypeScript.</p>",
          descriptionPlain: "Eigene geladene Beschreibung mit React und TypeScript.",
        },
      },
    });

    const { container } = render(
      <LangProvider>
        <>
          <RemainingCard job={loaded} />
          <RemainingCard job={asked} />
        </>
      </LangProvider>,
    );
    const cards = container.querySelectorAll("li.remaining-card");

    fireEvent.click(within(cards[0] as HTMLElement).getByRole("button", { name: "Mehr anzeigen" }));
    expect(await within(cards[0] as HTMLElement).findAllByText(/Eigene geladene Beschreibung/)).toHaveLength(2);
    expect(
      (cards[0] as HTMLElement).querySelector(".remaining-description__body"),
    ).toHaveTextContent("Eigene geladene Beschreibung");

    fireEvent.click(within(cards[1] as HTMLElement).getByRole("button", { name: "Mehr anzeigen" }));
    expect(
      await within(cards[1] as HTMLElement).findByText(/vollständigen Details konnten nicht geladen werden/i),
    ).toBeInTheDocument();

    // The first card still shows exactly its own text, once per surface (summary
    // preview + expanded body), and no foreign text.
    expect(within(cards[0] as HTMLElement).getAllByText(/Eigene geladene Beschreibung/)).toHaveLength(2);
    expect(
      within(cards[0] as HTMLElement).queryByText(/vollständigen Details konnten nicht geladen werden/i),
    ).toBeNull();
    expect(fetchJobDetails).toHaveBeenNthCalledWith(1, [loaded.slug]);
    expect(fetchJobDetails).toHaveBeenNthCalledWith(2, [asked.slug]);
  });
});

describe("JM-UX-JOB-DETAIL-POLISH-04 BA-19: translation hands over the loaded text", () => {
  it("translates the reloaded description, not the short provider teaser", async () => {
    const TEASER = "Short provider teaser.";
    const LOADED =
      "Loaded English description with all responsibilities and requirements. " +
      "You will build React components and maintain the design system.";
    const job = baJob("ba-translate", {
      language: "en",
      description: `<p>${TEASER}</p>`,
      descriptionPlain: TEASER,
    });

    vi.mocked(fetchJobDetails).mockResolvedValue({
      jobs: {
        [job.slug]: {
          ...job,
          description: `<p>${LOADED}</p>`,
          descriptionPlain: LOADED,
        },
      },
    });
    vi.mocked(translateJobDescription).mockResolvedValue({
      translation: "Geladene deutsche Fassung.",
      sourceLanguage: "en",
      targetLanguage: "de",
      translated: true,
    });

    const { container } = renderRemaining(job);
    // No translation offer before the details are there (the teaser is not enough).
    expect(screen.queryByRole("button", { name: "Deutsch lesen" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Mehr anzeigen" }));
    await waitFor(() => expect(fetchJobDetails).toHaveBeenCalledTimes(1));
    expect(await screen.findAllByText(/Loaded English description/)).toHaveLength(2);

    fireEvent.click(await screen.findByRole("button", { name: "Deutsch lesen" }));

    await waitFor(() => expect(translateJobDescription).toHaveBeenCalledTimes(1));
    expect(translateJobDescription).toHaveBeenCalledWith(LOADED, "en", null, "de");
    expect(translateJobDescription).not.toHaveBeenCalledWith(TEASER, expect.anything(), expect.anything(), expect.anything());
    // Handing over the text never triggers a second detail request.
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
    expect(container.querySelectorAll(".remaining-description-wrap details, details.remaining-description-wrap")).toHaveLength(1);
  });
});
