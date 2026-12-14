import { render, screen, cleanup, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, expect, it, afterEach, vi } from "vitest";
import type { ComponentProps } from "react";
import RemainingCard from "./RemainingCard";
import { fetchJobDetails, fetchModels, translateJobDescription } from "../api";
import { LangProvider } from "../i18n";
import { __resetModelsCacheForTests } from "../hooks/useAvailableModels";
import "@testing-library/jest-dom";

vi.mock("../api", async () => {
  const actual = await vi.importActual<typeof import("../api")>("../api");
  return {
    ...actual,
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
  };
});

const createTestJob = (overrides = {}) => ({
  slug: "test-job",
  title: "Software Engineer",
  company_name: "Test Company",
  location: ["Berlin"],
  remote: false,
  tags: ["JavaScript", "React"],
  url: "https://example.com/job",
  created_at: Date.now(),
  source: ["arbeitnow"],
  description: "<p><strong>About Sony Music Entertainment</strong></p><p>At Sony Music Entertainment, we fuel the creative journey...</p>",
  descriptionPlain: "About Sony Music Entertainment At Sony Music Entertainment, we fuel the creative journey... ".repeat(10), // Long enough for toggle
  jobTypes: ["full_time"],
  contractType: "UNBEFRISTET",
  salary: "60000",
  ...overrides,
});

function renderWithProvider(
  job: ReturnType<typeof createTestJob>,
  lang: "en" | "de" = "de",
  props: Partial<ComponentProps<typeof RemainingCard>> = {}
) {
  // Force language by setting localStorage before render
  try {
    localStorage.setItem("mj-lang", lang);
  } catch {}
  return render(
    <LangProvider>
      <RemainingCard job={job as any} {...props} />
    </LangProvider>
  );
}

describe("RemainingCard - canonical HTML rendering", () => {
  afterEach(() => {
    cleanup();
    try { localStorage.clear(); } catch {}
  });

  it("renders collapsed preview as plain text (no HTML tags visible)", () => {
    const { container } = renderWithProvider(createTestJob());
    // JM-UX-JOB-DETAIL-RECOVERY-03: the summary carries label + plain-text
    // preview as one text node; the full HTML body stays collapsed below it.
    const summary = container.querySelector("details.remaining-description-wrap summary");
    expect(summary).not.toBeNull();
    expect(summary?.textContent).toContain("About Sony Music Entertainment");
    expect(summary?.textContent).toContain("fuel the creative journey");
    // Should NOT contain literal HTML tags as text
    expect(screen.queryByText(/<p>/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/<strong>/i)).not.toBeInTheDocument();
  });

it("renders expanded description as actual HTML (DOM elements) when expanded", () => {
    const { container } = renderWithProvider(createTestJob());

    // JM-UX-JOB-DETAIL-RECOVERY-03: collapsed by default, expanded on click.
    const details = container.querySelector("details.remaining-description-wrap") as HTMLDetailsElement;
    expect(details.open).toBe(false);
    fireEvent.click(details.querySelector("summary") as HTMLElement);
    expect(details.open).toBe(true);

    // Should render actual HTML elements via renderSanitizedHtml
    const strongElement = container.querySelector("strong");
    expect(strongElement).toBeInTheDocument();
    expect(strongElement?.tagName).toBe("STRONG");
    expect(strongElement?.textContent).toContain("About Sony Music Entertainment");

    // Should NOT contain literal HTML tags as visible text
    expect(screen.queryByText(/<p>/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/<strong>/i)).not.toBeInTheDocument();
  });

  it("keeps a short description collapsed behind the preview", () => {
    // Short description — still collapsed by default with a plain preview.
    const shortJob = createTestJob({
      description: "<p>Short description</p>",
      descriptionPlain: "Short description",
    });
    const { container } = renderWithProvider(shortJob);

    // No extra "show more" button — the preview disclosure is native.
    expect(screen.queryByRole("button", { name: /mehr anzeigen/i })).not.toBeInTheDocument();

    const details = container.querySelector("details.remaining-description-wrap") as HTMLDetailsElement;
    expect(details.open).toBe(false);
    expect(details.querySelector("summary")?.textContent).toBe(
      "Stellenbeschreibung: Short description"
    );

    fireEvent.click(details.querySelector("summary") as HTMLElement);
    expect(details.open).toBe(true);
    expect(details.querySelector(".html-content")).toHaveTextContent("Short description");
  });

  it("removes dangerous markup in expanded view", () => {
    const maliciousJob = createTestJob({
      description: '<p>Hello</p><img src=x onerror="alert(1)"><script>alert(1)</script>',
      descriptionPlain: "Hello ".repeat(50), // Long enough for a preview
    });
    const { unmount } = renderWithProvider(maliciousJob);

    // JM-UX-JOB-DETAIL-RECOVERY-03: collapsed by default; DOMPurify must strip
    // the payload from the rendered body regardless of the open state.
    expect(document.querySelector("details.remaining-description-wrap")?.hasAttribute("open")).toBe(false);
    expect(document.querySelector("img")).toBeNull();
    expect(document.querySelector("script")).toBeNull();
    expect(screen.queryByText(/onerror/i)).not.toBeInTheDocument();
    unmount();
  });

  it("uses already loaded Arbeitsagentur details for the letter without another detail request", async () => {
    const job = createTestJob({
      source: ["arbeitsagentur"],
      description: "",
      descriptionPlain: "",
    });
    const enriched = {
      ...job,
      title: "Changed detail title",
      company_name: "Changed detail company",
      description: "<p>Full detail text</p>",
      descriptionPlain: "Full detail text",
    };
    vi.mocked(fetchJobDetails).mockResolvedValue({ jobs: { [job.slug]: enriched } });
    const onGenerateLetter = vi.fn();

    renderWithProvider(job, "de", { onGenerateLetter });
    fireEvent.click(screen.getByRole("button", { name: "Mehr anzeigen" }));
    await waitFor(() => expect(fetchJobDetails).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByText("Anschreiben erstellen"));
    expect(onGenerateLetter).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: job.slug,
        title: job.title,
        company_name: job.company_name,
        source: job.source,
        description: "<p>Full detail text</p>",
      }),
      ""
    );
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  it("formats plain-text BA detail descriptions when expanded", async () => {
    const job = createTestJob({
      source: ["arbeitsagentur"],
      description: "",
      descriptionPlain: "",
    });
    const enriched = {
      ...job,
      description: "Ihre Aufgaben:\n\n- AWS-Infrastruktur\n- Fullstack-Entwicklung\n\nIhr Profil:\nTypeScript und Node.js",
      descriptionPlain: "Ihre Aufgaben: AWS-Infrastruktur Fullstack-Entwicklung Ihr Profil: TypeScript und Node.js",
    };
    vi.mocked(fetchJobDetails).mockClear();
    vi.mocked(fetchJobDetails).mockResolvedValue({ jobs: { [job.slug]: enriched } });

    const { container } = renderWithProvider(job);
    fireEvent.click(screen.getByRole("button", { name: "Mehr anzeigen" }));
    await waitFor(() => expect(fetchJobDetails).toHaveBeenCalledTimes(1));

    const content = container.querySelector(".html-content");
    expect(content?.querySelector("p")).toHaveTextContent("Ihre Aufgaben:");
    expect(content?.querySelectorAll("li")).toHaveLength(2);
    expect(content?.querySelector("li")).toHaveTextContent("AWS-Infrastruktur");
    expect(content).toHaveTextContent("TypeScript und Node.js");
  });

  it("formats BA Markdown detail text including links and bullet lists", async () => {
    const job = createTestJob({
      source: ["arbeitsagentur"],
      description: "",
      descriptionPlain: "",
    });
    const enriched = {
      ...job,
      description: "**Was wir dir bieten:**\n\nEin attraktives Vergütungspaket- Attraktive Altersvorsorge- Zugang zu Aktienplänen\n\n[hier](https://example.com/benefits) weitere Informationen.",
      descriptionPlain: "Was wir dir bieten: Ein attraktives Vergütungspaket Attraktive Altersvorsorge Zugang zu Aktienplänen hier weitere Informationen.",
    };
    vi.mocked(fetchJobDetails).mockClear();
    vi.mocked(fetchJobDetails).mockResolvedValue({ jobs: { [job.slug]: enriched } });

    const { container } = renderWithProvider(job);
    fireEvent.click(screen.getByRole("button", { name: "Mehr anzeigen" }));
    await waitFor(() => expect(fetchJobDetails).toHaveBeenCalledTimes(1));

    expect(container.querySelector(".html-content strong")).toHaveTextContent("Was wir dir bieten:");
    expect(container.querySelector(".html-content a")).toHaveAttribute("href", "https://example.com/benefits");
    expect(container.querySelectorAll(".html-content li")).toHaveLength(2);
    expect(screen.queryByText(/\*\*/)).not.toBeInTheDocument();
  });

  it("uses enriched BA detail fields with the same display scope", async () => {
    const job = createTestJob({
      source: ["arbeitsagentur"],
      description: "",
      descriptionPlain: "",
      salary: "",
      contractType: "",
    });
    const enriched = {
      ...job,
      description: "<p>Vollständige Beschreibung</p>",
      descriptionPlain: "Vollständige Beschreibung",
      salary: "70.000 EUR",
      contractType: "UNBEFRISTET",
    };
    vi.mocked(fetchJobDetails).mockClear();
    vi.mocked(fetchJobDetails).mockResolvedValue({ jobs: { [job.slug]: enriched } });

    renderWithProvider(job);
    fireEvent.click(screen.getByRole("button", { name: "Mehr anzeigen" }));
    await waitFor(() => expect(fetchJobDetails).toHaveBeenCalledTimes(1));

    expect(screen.getByText("70.000 EUR")).toBeInTheDocument();
    expect(screen.getByText("Unbefristet")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Originalanzeige bei der Arbeitsagentur öffnen" })
    ).not.toBeInTheDocument();
  });

  it("reuses loaded BA details when collapsing and expanding again", async () => {
    const job = createTestJob({
      source: ["arbeitsagentur"],
      description: "",
      descriptionPlain: "",
    });
    const enriched = {
      ...job,
      description: "<p>Bereits geladene Details</p>",
      descriptionPlain: "Bereits geladene Details ".repeat(20),
    };
    vi.mocked(fetchJobDetails).mockClear();
    vi.mocked(fetchJobDetails).mockResolvedValue({ jobs: { [job.slug]: enriched } });

    renderWithProvider(job);
    // AA jobs without a description load details through the explicit control.
    fireEvent.click(screen.getByRole("button", { name: "Mehr anzeigen" }));
    await waitFor(() => expect(fetchJobDetails).toHaveBeenCalledTimes(1));

    // Collapsing and reopening the description must not fetch again.
    const detailsEl = document.querySelector("details.remaining-description-wrap") as HTMLDetailsElement;
    expect(detailsEl).not.toBeNull();
    detailsEl.open = false;
    detailsEl.open = true;
    expect(screen.getByText("Bereits geladene Details")).toBeInTheDocument();
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  it("shows a visible BA original-posting fallback directly on detail errors", async () => {
    const job = createTestJob({
      source: ["arbeitsagentur"],
      description: "",
      descriptionPlain: "",
      url: "https://www.arbeitsagentur.de/jobsuche/suche?id=10001-1002716922-S",
    });
    vi.mocked(fetchJobDetails).mockClear();
    vi.mocked(fetchJobDetails).mockRejectedValueOnce(new Error("detail down"));

    renderWithProvider(job);
    fireEvent.click(screen.getByRole("button", { name: "Mehr anzeigen" }));

    expect(await screen.findByText(/vollständigen Details konnten nicht geladen werden/i)).toBeInTheDocument();
    const fallback = screen.getByRole("link", {
      name: "Originalanzeige bei der Arbeitsagentur öffnen",
    });
    expect(fallback).toHaveAttribute(
      "href",
      "https://www.arbeitsagentur.de/jobsuche/suche?id=10001-1002716922-S"
    );
    expect(fallback).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: /Original-Anzeige ansehen/ })).toBeInTheDocument();
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  it("shows the loading state before falling back without another request", async () => {
    const job = createTestJob({
      source: ["arbeitsagentur"],
      description: "",
      descriptionPlain: "",
    });
    let resolveDetails: (value: { jobs: Record<string, never> }) => void = () => {};
    const pending = new Promise<{ jobs: Record<string, never> }>((resolve) => {
      resolveDetails = resolve;
    });
    vi.mocked(fetchJobDetails).mockClear();
    vi.mocked(fetchJobDetails).mockImplementationOnce(() => pending);

    renderWithProvider(job);
    fireEvent.click(screen.getByRole("button", { name: "Mehr anzeigen" }));
    expect(screen.getByRole("status")).toHaveTextContent(/Details werden geladen/i);

    resolveDetails({ jobs: {} });
    expect(await screen.findByText(/vollständigen Details konnten nicht geladen werden/i)).toBeInTheDocument();
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  it("loads a short Arbeitsagentur description before opening ATS", async () => {
    const job = createTestJob({
      source: ["arbeitsagentur"],
      description: "",
      descriptionPlain: "",
      language: "de",
    });
    const enriched = {
      ...job,
      description: "<p>Vollständige Beschreibung mit AWS und TypeScript.</p>",
      descriptionPlain:
        "Vollständige Beschreibung mit AWS und TypeScript. Wir entwickeln zuverlässige Systeme und suchen Erfahrung mit Requirements.",
    };
    const onAtsEvaluate = vi.fn();
    vi.mocked(fetchJobDetails).mockReset();
    vi.mocked(fetchJobDetails).mockResolvedValue({ jobs: { [job.slug]: enriched } });

    renderWithProvider(job, "de", { onAtsEvaluate });
    fireEvent.click(screen.getByRole("button", { name: "Mit ATS bewerten" }));

    expect(await screen.findByRole("button", { name: /Vollständige Stellenbeschreibung wird geladen/i })).toBeInTheDocument();
    await waitFor(() =>
      expect(onAtsEvaluate).toHaveBeenCalledWith(
        expect.objectContaining({
          slug: job.slug,
          descriptionPlain: enriched.descriptionPlain,
        }),
        "reloaded"
      )
    );
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  it("does not fetch details again when ATS is clicked twice while loading", async () => {
    const job = createTestJob({
      source: ["arbeitsagentur"],
      description: "",
      descriptionPlain: "",
    });
    let resolveDetails: (value: { jobs: Record<string, never> }) => void = () => {};
    const pending = new Promise<{ jobs: Record<string, never> }>((resolve) => {
      resolveDetails = resolve;
    });
    vi.mocked(fetchJobDetails).mockReset();
    vi.mocked(fetchJobDetails).mockImplementationOnce(() => pending);
    const onAtsEvaluate = vi.fn();

    renderWithProvider(job, "de", { onAtsEvaluate });
    const atsButton = screen.getByRole("button", { name: "Mit ATS bewerten" });
    fireEvent.click(atsButton);
    fireEvent.click(atsButton);

    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
    resolveDetails({ jobs: {} });
    await waitFor(() => expect(onAtsEvaluate).toHaveBeenCalledWith(job));
  });

  it("opens ATS with the short original when detail loading fails", async () => {
    const job = createTestJob({
      source: ["arbeitsagentur"],
      description: "",
      descriptionPlain: "",
    });
    const onAtsEvaluate = vi.fn();
    vi.mocked(fetchJobDetails).mockReset();
    vi.mocked(fetchJobDetails).mockRejectedValueOnce(new Error("detail down"));

    renderWithProvider(job, "de", { onAtsEvaluate });
    fireEvent.click(screen.getByRole("button", { name: "Mit ATS bewerten" }));

    await waitFor(() => expect(onAtsEvaluate).toHaveBeenCalledWith(job));
    expect(fetchJobDetails).toHaveBeenCalledTimes(1);
  });

  it("offers a German reading view only for English descriptions and caches it", async () => {
    const job = createTestJob({
      language: "en",
      description: "<p>English job description with AWS and TypeScript.</p>",
      descriptionPlain: "English job description with AWS and TypeScript. ".repeat(12),
    });
    vi.mocked(translateJobDescription).mockReset();
    vi.mocked(translateJobDescription).mockResolvedValue({
      translation: "Deutsche Übersetzung mit AWS und TypeScript.",
      sourceLanguage: "en",
      targetLanguage: "de",
      translated: true,
    });

    const { container } = renderWithProvider(job);
    const descriptionBody = () =>
      container.querySelector(".remaining-description__body") as HTMLElement;

    expect(within(descriptionBody()).getByText(/English job description/i)).toBeInTheDocument();
    expect(translateJobDescription).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Deutsch lesen" }));

    expect(await screen.findByText("Deutsche Übersetzung mit AWS und TypeScript.")).toBeInTheDocument();
    expect(screen.getByText(/Maßgeblich ist die Originalanzeige/i)).toBeInTheDocument();
    expect(translateJobDescription).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Original anzeigen" }));
    expect(within(descriptionBody()).getByText(/English job description/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Deutsch lesen" }));

    expect(screen.getByText("Deutsche Übersetzung mit AWS und TypeScript.")).toBeInTheDocument();
    expect(translateJobDescription).toHaveBeenCalledTimes(1);
  });

  it("shows a free fallback notice on an evaluated/unrated card", async () => {
    const job = createTestJob({
      language: "en",
      description: "<p>English job description with AWS and TypeScript.</p>",
      descriptionPlain: "English job description with AWS and TypeScript. ".repeat(12),
    });
    vi.mocked(translateJobDescription).mockReset();
    vi.mocked(translateJobDescription).mockResolvedValue({
      translation: "Deutsche Fallback-Fassung.",
      sourceLanguage: "en",
      targetLanguage: "de",
      translated: true,
      diagnostics: {
        requestId: "req-card",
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

    renderWithProvider(job);
    fireEvent.click(screen.getByRole("button", { name: "Deutsch lesen" }));

    expect(await screen.findByText("Deutsche Fallback-Fassung.")).toBeInTheDocument();
    expect(await screen.findByText(/kostenlosen Ersatzmodell/i)).toBeInTheDocument();
  });

  it("does not offer translation for German descriptions", () => {
    vi.mocked(translateJobDescription).mockReset();
    renderWithProvider(createTestJob({ language: "de" }));

    expect(screen.queryByRole("button", { name: "Deutsch lesen" })).not.toBeInTheDocument();
    expect(translateJobDescription).not.toHaveBeenCalled();
  });

  it("does not offer translation before short Arbeitsagentur details are loaded", () => {
    vi.mocked(translateJobDescription).mockReset();
    const job = createTestJob({
      source: ["arbeitsagentur"],
      language: "en",
      description: "<p>Short provider text.</p>",
      descriptionPlain: "Short provider text.",
    });

    renderWithProvider(job);

    expect(screen.queryByRole("button", { name: "Deutsch lesen" })).not.toBeInTheDocument();
    expect(translateJobDescription).not.toHaveBeenCalled();
  });

  it("keeps the original visible and reports a translation error", async () => {
    const job = createTestJob({
      language: "en",
      description: "<p>English original description.</p>",
      descriptionPlain: "English original description. ".repeat(12),
    });
    vi.mocked(translateJobDescription).mockReset();
    vi.mocked(translateJobDescription).mockRejectedValueOnce(new Error("provider down"));

    const { container } = renderWithProvider(job);
    fireEvent.click(screen.getByRole("button", { name: "Deutsch lesen" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/Übersetzung ist derzeit nicht verfügbar/i);
    expect(
      within(container.querySelector(".remaining-description__body") as HTMLElement).getByText(
        /English original description/i
      )
    ).toBeInTheDocument();
  });

  it("rejects an unprocessed translation wrapper and keeps the original", async () => {
    const job = createTestJob({
      language: "en",
      description: "<p>English original description.</p>",
      descriptionPlain: "English original description. ".repeat(12),
    });
    vi.mocked(translateJobDescription).mockReset();
    vi.mocked(translateJobDescription).mockResolvedValueOnce({
      translation: '{"translation":"Deutsche Fassung."}',
      sourceLanguage: "en",
      targetLanguage: "de",
      translated: true,
    });

    const { container } = renderWithProvider(job);
    fireEvent.click(screen.getByRole("button", { name: "Deutsch lesen" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/Übersetzung ist derzeit nicht verfügbar/i);
    expect(
      within(container.querySelector(".remaining-description__body") as HTMLElement).getByText(
        /English original description/i
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(/\{"translation"/i)).not.toBeInTheDocument();
  });

  it("sanitizes translated HTML and does not create an XSS path", async () => {
    const job = createTestJob({
      language: "en",
      description: "<p>English original description.</p>",
      descriptionPlain: "English original description. ".repeat(12),
    });
    vi.mocked(translateJobDescription).mockReset();
    vi.mocked(translateJobDescription).mockResolvedValueOnce({
      translation: '<p>Deutsche Fassung mit <strong>HTML</strong>.</p><img src=x onerror="window.__xss=1"><script>window.__xss=2</script>',
      sourceLanguage: "en",
      targetLanguage: "de",
      translated: true,
    });

    const { container } = renderWithProvider(job);
    fireEvent.click(screen.getByRole("button", { name: "Deutsch lesen" }));

    expect(
      await within(container.querySelector(".remaining-description__body") as HTMLElement).findByText(
        /Deutsche Fassung mit/i
      )
    ).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("script")).toBeNull();
    expect(container.innerHTML).not.toContain("window.__xss");
  });

  it("allows selecting another supported model after model_unavailable", async () => {
    __resetModelsCacheForTests();
    vi.mocked(fetchModels).mockResolvedValue({
      models: [
        { id: "model-one", name: "Model One", provider: { id: "openrouter", name: "OpenRouter" } },
        { id: "model-two", name: "Model Two", provider: { id: "openrouter", name: "OpenRouter" } },
      ],
      defaultModel: "model-one",
      fallbackModel: "model-one",
      recommendedModel: "model-one",
      fallbackMaxAttempts: 3,
    });
    const job = createTestJob({
      language: "en",
      description: "<p>English original description.</p>",
      descriptionPlain: "English original description. ".repeat(12),
    });
    vi.mocked(translateJobDescription).mockReset();
    const modelError = Object.assign(new Error("model unavailable"), { code: "model_unavailable" });
    vi.mocked(translateJobDescription)
      .mockRejectedValueOnce(modelError)
      .mockResolvedValueOnce({
        translation: "Deutsche Fassung.",
        sourceLanguage: "en",
        targetLanguage: "de",
        translated: true,
      });

    renderWithProvider(job);
    fireEvent.click(screen.getByRole("button", { name: "Deutsch lesen" }));

    expect(await screen.findByText(/Dieses KI-Modell ist für die Übersetzung/i)).toBeInTheDocument();
    expect(await screen.findByText("Übersetzungsmodell")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("combobox"));
    fireEvent.click(screen.getByRole("option", { name: /Model Two/ }));
    fireEvent.click(screen.getByRole("button", { name: "Übersetzung erneut versuchen" }));

    expect(await screen.findByText("Deutsche Fassung.")).toBeInTheDocument();
    expect(translateJobDescription).toHaveBeenLastCalledWith(
      expect.any(String),
      "en",
      "model-two",
      "de"
    );
  });

  it("passes the unchanged original job to ATS after translation", async () => {
    const job = createTestJob({
      language: "en",
      description: "<p>English original for ATS.</p>",
      descriptionPlain: "English original for ATS. ".repeat(12),
    });
    const onAtsEvaluate = vi.fn();
    vi.mocked(translateJobDescription).mockReset();
    vi.mocked(translateJobDescription).mockResolvedValue({
      translation: "Deutsche Fassung.",
      sourceLanguage: "en",
      targetLanguage: "de",
      translated: true,
    });

    renderWithProvider(job, "de", { onAtsEvaluate });
    fireEvent.click(screen.getByRole("button", { name: "Deutsch lesen" }));
    await screen.findByText("Deutsche Fassung.");

    fireEvent.click(screen.getByText("Mit ATS bewerten"));
    expect(onAtsEvaluate).toHaveBeenCalledWith(job);
    expect(job.description).toBe("<p>English original for ATS.</p>");
    expect(job.descriptionPlain).toBe("English original for ATS. ".repeat(12));
  });

  it("offers original posting, ATS and letter actions in one action bar", () => {
    const job = createTestJob();
    const onAtsEvaluate = vi.fn();
    const onGenerateLetter = vi.fn();

    renderWithProvider(job, "de", { onAtsEvaluate, onGenerateLetter });

    expect(screen.getByText("Mit ATS bewerten")).toBeInTheDocument();
    expect(screen.getByText("Anschreiben erstellen")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Original-Anzeige ansehen/ });
    expect(link.closest(".job-actions")).not.toBeNull();

    fireEvent.click(screen.getByText("Mit ATS bewerten"));
    expect(onAtsEvaluate).toHaveBeenCalledWith(job);

    fireEvent.click(screen.getByText("Anschreiben erstellen"));
    expect(onGenerateLetter).toHaveBeenCalledWith(job, "");
  });
});
describe("RemainingCard - Match Radar identity", () => {
  afterEach(() => cleanup());

  it("exposes the stable job slug and title for the result radar", () => {
    const { container } = renderWithProvider(createTestJob());
    const card = container.querySelector("[data-radar-job-id]");
    expect(card).toHaveAttribute("data-radar-job-id", "test-job");
    expect(card).toHaveAttribute("data-radar-job-title", "Software Engineer");
  });
});

describe("RemainingCard - compact description overview", () => {
  afterEach(() => {
    cleanup();
    try { localStorage.clear(); } catch {}
  });

  const LONG_DESCRIPTION =
    "Wir entwickeln und betreuen zuverlässige Cloud-Systeme für unser Produkt. " +
    "Du bringst Erfahrung mit TypeScript, React und Node.js mit und unterstützt unser Team bei der Weiterentwicklung der Plattform. " +
    "Wir bieten abwechslungsreiche Aufgaben, moderne Technologien und die Möglichkeit, die Architektur selbst mitzugestalten.";

  const longDescriptionJob = () =>
    createTestJob({
      description: `<p>${LONG_DESCRIPTION}</p>`,
      descriptionPlain: LONG_DESCRIPTION,
    });

  it("shows a short plain-text preview collapsed by default for a full description", () => {
    const { container } = renderWithProvider(longDescriptionJob());

    const details = container.querySelector(
      "details.remaining-description-wrap"
    ) as HTMLDetailsElement | null;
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
    const { container } = renderWithProvider(longDescriptionJob());

    const details = container.querySelector(
      "details.remaining-description-wrap"
    ) as HTMLDetailsElement;
    const summary = details.querySelector("summary") as HTMLElement;

    expect(details.open).toBe(false);
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    expect(details.querySelector(".html-content p")).toHaveTextContent(
      "Wir entwickeln und betreuen"
    );
  });

  it("shows exactly one no-description hint and no preview when the description is empty", () => {
    const job = createTestJob({ description: "", descriptionPlain: "" });
    const { container } = renderWithProvider(job);

    const hints = screen.getAllByRole("note");
    expect(hints).toHaveLength(1);
    expect(hints[0]).toHaveTextContent(
      "Von dieser Quelle ist keine vollständige Beschreibung verfügbar."
    );
    expect(container.querySelector("details.remaining-description-wrap")).toBeNull();
    expect(screen.queryByText(/nur eine gekürzte Beschreibung/)).not.toBeInTheDocument();
  });

  it("shows exactly one partial-description hint for a shortened source copy", () => {
    const job = createTestJob({ description: "<p>Kurz.</p>", descriptionPlain: "Kurz." });
    const { container } = renderWithProvider(job);

    const hints = screen.getAllByRole("note");
    expect(hints).toHaveLength(1);
    expect(hints[0]).toHaveTextContent("Diese Quelle liefert nur eine gekürzte Beschreibung.");
    expect(screen.queryByText(/keine vollständige Beschreibung/)).not.toBeInTheDocument();
    const details = container.querySelector(
      "details.remaining-description-wrap"
    ) as HTMLDetailsElement;
    expect(details).not.toBeNull();
    expect(details.open).toBe(false);
    expect(details.querySelector("summary")?.textContent).toBe("Stellenbeschreibung: Kurz.");
  });

  it("keeps exactly one primary action and subordinate secondary actions", () => {
    renderWithProvider(createTestJob(), "de", {
      onOpenDetail: () => {},
      onGenerateLetter: () => {},
      onAtsEvaluate: () => {},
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
