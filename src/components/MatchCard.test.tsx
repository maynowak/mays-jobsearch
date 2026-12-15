import { describe, expect, it, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor, act } from "@testing-library/react";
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

describe("MatchCard - compact quality indicator (JM-UX-JOB-DETAIL-POLISH-04)", () => {
  afterEach(() => cleanup());

  const TRUNCATED_DESCRIPTION =
    "Wir entwickeln zuverlässige Cloud-Systeme für unser Produkt und betreuen die Plattform bei der Weiterentwicklung und";
  const SUSPECTED_DESCRIPTION =
    "Wir bieten dir ein attraktives Gehalt, ein modernes Office und viele weitere Extras …";
  const COMPLETE_DESCRIPTION =
    "Wir entwickeln zuverlässige Cloud-Systeme für unser Produkt und suchen Erfahrung mit React.";

  const descriptionMatch = (description: string, extra: Record<string, unknown> = {}) =>
    createTestMatch({
      job: createTestJob({
        description: `<p>${description}</p>`,
        descriptionPlain: description,
        ...extra,
      }),
    });

  it("shows a small yellow indicator inline for a truncated description", () => {
    const { container } = renderMatchCard({
      match: descriptionMatch(TRUNCATED_DESCRIPTION),
      index: 0,
      onGenerateLetter: () => {},
    });

    const trigger = screen.getByRole("button", {
      name: "Die Stellenbeschreibung ist unvollständig.",
    });
    expect(trigger.closest(".desc-quality")).toHaveAttribute(
      "data-description-integrity",
      "truncated"
    );
    // Inline in the summary row: no extra block, no permanent warning note.
    expect(trigger.closest("summary")).not.toBeNull();
    expect(screen.queryAllByRole("note")).toHaveLength(0);
    expect(container.querySelector(".job-description-hint")).toBeNull();
  });

  it("says 'possibly incomplete' for an ambiguous (suspected) ending", () => {
    renderMatchCard({
      match: descriptionMatch(SUSPECTED_DESCRIPTION),
      index: 0,
      onGenerateLetter: () => {},
    });

    expect(
      screen.getByRole("button", {
        name: "Die Stellenbeschreibung ist möglicherweise unvollständig.",
      })
    ).toBeInTheDocument();
    expect(screen.queryAllByRole("note")).toHaveLength(0);
  });

  it("shows nothing for a complete description", () => {
    const { container } = renderMatchCard({
      match: descriptionMatch(COMPLETE_DESCRIPTION),
      index: 0,
      onGenerateLetter: () => {},
    });

    expect(container.querySelector(".desc-quality")).toBeNull();
    expect(screen.queryByRole("button", { name: /unvollständig/ })).toBeNull();
    expect(screen.queryAllByRole("note")).toHaveLength(0);
  });

  it("shows nothing when the ending is not determinable (unknown)", () => {
    const { container } = renderMatchCard({
      match: descriptionMatch("Kurz."),
      index: 0,
      onGenerateLetter: () => {},
    });

    expect(container.querySelector(".desc-quality")).toBeNull();
    expect(screen.queryByRole("button", { name: /unvollständig/ })).toBeNull();
    // The neutral source hint stays; the card never claims completeness.
    expect(screen.getAllByRole("note")).toHaveLength(1);
  });

  it("honours an explicit provider completeness verdict over the text", () => {
    renderMatchCard({
      match: descriptionMatch(COMPLETE_DESCRIPTION, { descriptionTruncated: true }),
      index: 0,
      onGenerateLetter: () => {},
    });

    expect(
      screen.getByRole("button", { name: "Die Stellenbeschreibung ist unvollständig." })
    ).toBeInTheDocument();
  });

  it("uses the EN accessible label in English", () => {
    renderMatchCard(
      {
        match: descriptionMatch(TRUNCATED_DESCRIPTION),
        index: 0,
        onGenerateLetter: () => {},
      },
      "en"
    );

    expect(
      screen.getByRole("button", { name: "The job description is incomplete." })
    ).toBeInTheDocument();
  });

  it("opens the tooltip on keyboard focus and dismisses it with Escape", () => {
    renderMatchCard({
      match: descriptionMatch(TRUNCATED_DESCRIPTION),
      index: 0,
      onGenerateLetter: () => {},
    });

    const trigger = screen.getByRole("button", {
      name: "Die Stellenbeschreibung ist unvollständig.",
    });
    act(() => {
      trigger.focus();
    });
    const tip = screen.getByRole("tooltip");
    expect(trigger).toHaveAttribute("aria-describedby", tip.id);
    expect(tip).toHaveTextContent("Die Stellenbeschreibung ist unvollständig.");

    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("opens the tooltip on tap and dismisses it on the next tap", () => {
    renderMatchCard({
      match: descriptionMatch(SUSPECTED_DESCRIPTION),
      index: 0,
      onGenerateLetter: () => {},
    });

    const trigger = screen.getByRole("button", {
      name: "Die Stellenbeschreibung ist möglicherweise unvollständig.",
    });
    fireEvent.mouseDown(trigger);
    act(() => {
      trigger.focus();
    });
    fireEvent.click(trigger);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    fireEvent.mouseDown(trigger);
    fireEvent.click(trigger);
    expect(screen.queryByRole("tooltip")).toBeNull();
    // The indicator never becomes the disclosure toggle itself.
    const details = document.querySelector("details.match-description") as HTMLDetailsElement;
    expect(details.open).toBe(false);
  });

  it("deduplicates identical location parts for display only (D10)", () => {
    const job = createTestJob({
      location: ["Hessen", "Deutschland", "Deutschland", "Hessen"],
    });
    renderMatchCard({
      match: createTestMatch({ job }),
      index: 0,
      onGenerateLetter: () => {},
    });

    expect(screen.getByText("Hessen, Deutschland")).toBeInTheDocument();
    expect(screen.queryByText(/Deutschland, Deutschland/)).not.toBeInTheDocument();
    // The job object itself stays untouched (display-only normalisation).
    expect(job.location).toEqual(["Hessen", "Deutschland", "Deutschland", "Hessen"]);
  });

  it("keeps genuinely different places in first-seen order (D10)", () => {
    const job = createTestJob({ location: ["Berlin", "Hamburg", "Köln"] });
    renderMatchCard({
      match: createTestMatch({ job }),
      index: 0,
      onGenerateLetter: () => {},
    });

    expect(screen.getByText("Berlin, Hamburg, Köln")).toBeInTheDocument();
    expect(job.location).toEqual(["Berlin", "Hamburg", "Köln"]);
  });

  it("keeps a long company name fully visible for wrapping (D11)", () => {
    const company =
      "International Business Machines Corporation Deutschland GmbH und Co KG Europa Vertriebsgesellschaft mbH";
    const { container } = renderMatchCard({
      match: createTestMatch({ job: createTestJob({ company_name: company }) }),
      index: 0,
      onGenerateLetter: () => {},
    });

    const el = container.querySelector(".match-card .company");
    expect(el).not.toBeNull();
    expect(el?.textContent).toBe(company);
    expect(el?.textContent).not.toContain("…");
  });
});

describe("MatchCard - correction 2: HTML verdict and preview boundary (F-02/F-01)", () => {
  afterEach(() => cleanup());

  const BODY =
    "Du entwickelst React-Anwendungen und betreust unsere Frontend-Plattform. " +
    "Du hast mindestens 3 Jahre Erfahrung mit TypeScript und React sowie Kenntnisse in CSS.";
  const CUT_HTML = `<p>${BODY} Außerdem arbeitest du mit modernen Frameworks und</p>`;
  const COMPLETE_HTML = `<p>${BODY} Bewerbung über unsere Webseite.</p>`;

  const jobWith = (overrides: Record<string, unknown>) =>
    createTestJob({
      description: CUT_HTML,
      descriptionPlain: undefined,
      ...overrides,
    });

  function hasLoneSurrogate(value: string): boolean {
    for (let i = 0; i < value.length; i += 1) {
      const code = value.charCodeAt(i);
      if (code >= 0xd800 && code <= 0xdbff) {
        const next = value.charCodeAt(i + 1);
        if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
        i += 1;
      } else if (code >= 0xdc00 && code <= 0xdfff) {
        return true;
      }
    }
    return false;
  }

  it("F-02: evaluates HTML without descriptionPlain on its plain text", () => {
    renderMatchCard({
      match: createTestMatch({ job: jobWith({}) }),
      index: 0,
      onGenerateLetter: () => {},
    });
    expect(
      screen.getByRole("button", { name: "Die Stellenbeschreibung ist unvollständig." })
    ).toBeInTheDocument();
  });

  it("F-02: a natural HTML ending is complete", () => {
    renderMatchCard({
      match: createTestMatch({ job: jobWith({ description: COMPLETE_HTML }) }),
      index: 0,
      onGenerateLetter: () => {},
    });
    expect(document.querySelector(".desc-quality")).toBeNull();
  });

  it("F-02: divergent HTML/plain representations keep the rendered HTML verdict", () => {
    const { container } = renderMatchCard({
      match: createTestMatch({
        job: jobWith({ description: CUT_HTML, descriptionPlain: `${BODY} Bewerbung über unsere Webseite.` }),
      }),
      index: 0,
      onGenerateLetter: () => {},
    });
    expect(container.querySelector(".desc-quality")).toHaveAttribute(
      "data-description-integrity",
      "truncated"
    );
    cleanup();

    renderMatchCard({
      match: createTestMatch({
        job: jobWith({ description: COMPLETE_HTML, descriptionPlain: `${BODY} Du arbeitest mit Frameworks und` }),
      }),
      index: 0,
      onGenerateLetter: () => {},
    });
    expect(document.querySelector(".desc-quality")).toBeNull();
  });

  it("F-02: HTML ending in a contact block or complete enumeration is complete", () => {
    renderMatchCard({
      match: createTestMatch({
        job: jobWith({
          description: `<p>${BODY}</p><p>Jetzt bewerben: <a href="mailto:jobs@example.de">jobs@example.de</a></p>`,
        }),
      }),
      index: 0,
      onGenerateLetter: () => {},
    });
    expect(document.querySelector(".desc-quality")).toBeNull();
    cleanup();

    renderMatchCard({
      match: createTestMatch({
        job: jobWith({
          description:
            `<p>${BODY}</p><ul><li>React-Komponenten entwickeln</li>` +
            "<li>TypeScript-Schnittstellen pflegen</li><li>Code-Reviews durchführen</li></ul>",
        }),
      }),
      index: 0,
      onGenerateLetter: () => {},
    });
    expect(document.querySelector(".desc-quality")).toBeNull();
  });

  it("F-02: explicit provider status wins over the HTML text", () => {
    renderMatchCard({
      match: createTestMatch({ job: jobWith({ description: COMPLETE_HTML, descriptionTruncated: true }) }),
      index: 0,
      onGenerateLetter: () => {},
    });
    expect(document.querySelector(".desc-quality")).toHaveAttribute(
      "data-description-integrity",
      "truncated"
    );
    cleanup();

    renderMatchCard({
      match: createTestMatch({ job: jobWith({ description: CUT_HTML, descriptionComplete: true }) }),
      index: 0,
      onGenerateLetter: () => {},
    });
    expect(document.querySelector(".desc-quality")).toBeNull();
  });

  it("F-01: the 200-unit preview boundary never splits a surrogate pair", () => {
    const original = `a${"a".repeat(198)}🚀 weitere Aufgaben und Pflichten im Team.`;
    const job = jobWith({ description: `<p>${original}</p>` });
    const { container } = renderMatchCard({
      match: createTestMatch({ job }),
      index: 0,
      onGenerateLetter: () => {},
    });

    const summary = container.querySelector("details.match-description summary");
    const preview = (summary?.childNodes[0]?.textContent ?? "").replace(
      "Stellenbeschreibung: ",
      ""
    );
    expect(preview).toMatch(/\s…$/);
    expect(preview.length).toBeLessThanOrEqual(203);
    expect(hasLoneSurrogate(preview)).toBe(false);
    expect(preview).not.toContain("\uFFFD");
    // The original description stays untouched.
    expect(job.description).toBe(`<p>${original}</p>`);
  });
});
