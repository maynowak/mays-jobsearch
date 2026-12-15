import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { Job, Profile } from "../types";
import { LangProvider } from "../i18n";
import { analyzeATS, fetchModels, type AtsAnalysisResponse } from "../api";

vi.mock("../api", async () => {
  const actual = await vi.importActual<typeof import("../api")>("../api");
  return {
    ...actual,
    analyzeATS: vi.fn(),
    fetchModels: vi.fn(),
  };
});

import AtsOverlay from "./AtsOverlay";
import { __resetBodyScrollLockForTests } from "../lib/scrollLock";

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  vi.mocked(fetchModels).mockResolvedValue({
    models: [
      { id: "model-a", name: "Model A" },
      { id: "model-b", name: "Model B" },
    ],
    recommendedModel: "model-a",
    defaultModel: "model-a",
    fallbackModel: null,
  } as unknown as Awaited<ReturnType<typeof fetchModels>>);
  __resetBodyScrollLockForTests();
});

afterEach(() => {
  cleanup();
  __resetBodyScrollLockForTests();
});

const baseJob: Job = {
  slug: "test-job-cockpit",
  title: "Frontend Developer",
  company_name: "Acme Corp",
  tags: ["React", "TypeScript"],
  location: ["Berlin"],
  remote: true,
  url: "https://example.com/job",
  description: "We are looking for a Frontend Developer with React and TypeScript experience.",
  descriptionPlain: "We are looking for a Frontend Developer with React and TypeScript experience.",
  created_at: new Date().toISOString(),
};

const baseProfile: Profile = {
  skills: "React, TypeScript",
  targetRoles: ["Frontend Developer"],
  city: "Berlin",
  radiusKm: 25,
  workModes: ["remote"],
  employmentTypes: ["full_time"],
};

function createMockAnalysis(overrides: Partial<AtsAnalysisResponse> = {}): AtsAnalysisResponse {
  const base: AtsAnalysisResponse = {
    analysis: {
      score: 75,
      keywordCoverage: { overall: 75 },
      criticalGaps: [],
      metadata: {
        title: "Frontend Developer",
        titleTokens: ["frontend", "developer"],
        language: "de",
        workMode: "remote",
        jobTypes: ["full_time"],
        contractType: null,
        contractTypeNoData: true,
      },
      requirements: [
        { id: "req-1", text: "React", category: "skill", importance: "high" },
        { id: "req-2", text: "Kubernetes", category: "skill", importance: "medium" },
        { id: "req-3", text: "5+ years", category: "experience", importance: "high" },
        { id: "req-4", text: "Bachelor", category: "education", importance: "medium" },
        { id: "req-5", text: "AWS Certified", category: "certification", importance: "low" },
      ],
      matches: [
        { requirementId: "req-1", status: "MATCHED", confidence: "HIGH" },
        { requirementId: "req-2", status: "UNKNOWN", confidence: "LOW" },
        { requirementId: "req-3", status: "UNKNOWN", confidence: "LOW" },
        { requirementId: "req-4", status: "GAP", confidence: "LOW" },
        { requirementId: "req-5", status: "GAP", confidence: "LOW" },
      ],
    },
    recommendations: [
      {
        requirementId: "req-2",
        changeType: "UNKNOWN_REVIEW",
        priority: "medium",
        proposedChange: "CV-Evidenz prüfen für Kubernetes",
        rationale: "Kein Nachweis im Profil gefunden",
        relatedCVEvidence: null,
      },
      {
        requirementId: "req-3",
        changeType: "UNKNOWN_REVIEW",
        priority: "high",
        proposedChange: "CV-Evidenz prüfen für 5+ years",
        rationale: "Kein Nachweis im Profil gefunden",
        relatedCVEvidence: null,
      },
    ],
    ai: {
      requested: false,
      executed: false,
      consentRequired: true,
      consentGiven: false,
      externalProcessing: false,
      dataMinimized: false,
      dataCategories: [],
      formulations: [],
    },
  };
  return { ...base, ...overrides };
}

async function renderOverlay(
  props: Partial<Parameters<typeof AtsOverlay>[0]> = {}
) {
  const onClose = props.onClose ?? vi.fn();
  const result = render(
    <LangProvider>
      <AtsOverlay
        job={baseJob}
        profile={baseProfile}
        onClose={onClose}
        {...props}
      />
    </LangProvider>
  );
  await screen.findByText("ATS-Bewertung");
  return { ...result, onClose };
}

describe("JM-ATS-COCKPIT-UX-01: ATS_COCKPIT_CONTRACT", () => {
  it("keeps required and result sections open, collapses optional/compact sections by default, and toggles with aria-expanded", async () => {
    vi.mocked(analyzeATS).mockResolvedValue(createMockAnalysis());
    const { container } = await renderOverlay();

    const sectionByKey = (key: string) =>
      container.querySelector(`[aria-labelledby="${key}-title"]`) as HTMLElement | null;

    // Required score section: open and not collapsible.
    const requiredSection = container.querySelector(".ats-section--required") as HTMLElement;
    expect(requiredSection).not.toBeNull();
    expect(within(requiredSection).queryByRole("button", { name: /Ein-\/ausblenden/ })).toBeNull();
    expect(requiredSection.querySelector(".ats-section-content")?.hasAttribute("hidden")).toBe(false);

    // Required requirements section: open and not collapsible.
    const requirementsSection = sectionByKey("ats.section.requirements.title");
    expect(requirementsSection).not.toBeNull();
    expect(within(requirementsSection as HTMLElement).queryByRole("button")).toBeNull();
    expect(requirementsSection?.querySelector(".ats-section-content")?.hasAttribute("hidden")).toBe(false);

    // Relevant result sections stay visible by default.
    for (const key of ["ats.section.score.title", "ats.section.matches.title", "ats.section.gaps.title"]) {
      const section = sectionByKey(key);
      expect(section, key).not.toBeNull();
      expect(section?.querySelector(".ats-section-content")?.hasAttribute("hidden")).toBe(false);
    }

    // Optional settings and compact profile data are collapsed by default.
    for (const key of [
      "ats.profileBasis.title",
      "ats.section.metadata.title",
      "ats.section.tips.title",
      "ats.label.ai",
    ]) {
      const section = sectionByKey(key);
      expect(section, key).not.toBeNull();
      const toggle = within(section as HTMLElement).getByRole("button");
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      const contentId = toggle.getAttribute("aria-controls");
      expect(contentId).toBeTruthy();
      const content = document.getElementById(contentId as string) as HTMLElement;
      expect(content, key).not.toBeNull();
      expect(content).not.toBeVisible();
      // Content stays mounted (hidden, not unmounted).
      expect(content.hidden).toBe(true);
    }

    // Profile basis shows a compact count summary while collapsed.
    const profileSection = sectionByKey("ats.profileBasis.title") as HTMLElement;
    expect(within(profileSection).getByText("2 Skills · 1 Zielrollen")).toBeInTheDocument();
    expect(within(profileSection).queryByText("Pflichtbereich")).toBeNull();

    const tipsToggle = screen.getByRole("button", {
      name: "Ein-/ausblenden: Bewerbungshinweise",
    });
    expect(tipsToggle).toHaveAttribute("aria-expanded", "false");
    const tipsContentId = tipsToggle.getAttribute("aria-controls");
    expect(tipsContentId).toBeTruthy();
    const tipsContent = document.getElementById(tipsContentId as string) as HTMLElement;
    expect(tipsContent).not.toBeNull();
    expect(tipsContent).not.toBeVisible();

    fireEvent.click(tipsToggle);
    expect(tipsToggle).toHaveAttribute("aria-expanded", "true");
    expect(tipsContent).toBeVisible();
    fireEvent.click(tipsToggle);
    expect(tipsToggle).toHaveAttribute("aria-expanded", "false");
    expect(tipsContent).not.toBeVisible();
  });

  it("keeps the AI section force-open while the consent gate is active", async () => {
    vi.mocked(analyzeATS).mockResolvedValue(createMockAnalysis());
    await renderOverlay();

    const aiToggle = screen.getByRole("button", {
      name: "Ein-/ausblenden: KI-formulierte Erläuterung",
    });
    expect(aiToggle).toHaveAttribute("aria-expanded", "false");
    const aiContent = document.getElementById(aiToggle.getAttribute("aria-controls") as string) as HTMLElement;
    expect(aiContent).not.toBeVisible();

    fireEvent.click(aiToggle);
    expect(aiToggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: "Mit KI bewerten" }));
    expect(aiToggle).toHaveAttribute("aria-expanded", "true");
    expect(aiContent).toBeVisible();
    expect(
      screen.getByRole("checkbox", { name: /Ich stimme der KI-Verarbeitung zu/i })
    ).toBeVisible();

    // While the consent flow is in progress the section cannot be hidden.
    fireEvent.click(aiToggle);
    expect(aiToggle).toHaveAttribute("aria-expanded", "true");
    expect(aiContent).toBeVisible();
  });

  it("keeps close X present with accessible name in loading/result and >=44px ATS class", async () => {
    vi.mocked(analyzeATS).mockImplementation(
      () => new Promise<AtsAnalysisResponse>(() => undefined)
    );
    const { container, unmount } = render(
      <LangProvider>
        <AtsOverlay job={baseJob} profile={baseProfile} onClose={vi.fn()} />
      </LangProvider>
    );
    const closeLoading = container.querySelector(".ats-modal-close");
    expect(closeLoading).not.toBeNull();
    expect(closeLoading).toHaveAttribute("aria-label", "Schließen");
    unmount();
    cleanup();

    vi.mocked(analyzeATS).mockResolvedValue(createMockAnalysis());
    const result = render(
      <LangProvider>
        <AtsOverlay job={baseJob} profile={baseProfile} onClose={vi.fn()} />
      </LangProvider>
    );
    await screen.findByText("ATS-Bewertung");
    const closeResult = result.container.querySelector(".ats-modal-close");
    expect(closeResult).not.toBeNull();
    expect(closeResult).toHaveAttribute("aria-label", "Schließen");
  });

  it("does not call analyzeATS without profile skills and renders an actionable no-profile state", async () => {
    vi.mocked(analyzeATS).mockClear();
    render(
      <LangProvider>
        <AtsOverlay
          job={baseJob}
          profile={{ ...baseProfile, skills: "   " }}
          onClose={vi.fn()}
        />
      </LangProvider>
    );
    await screen.findByText("Kein ATS-Profil verfügbar");
    expect(analyzeATS).not.toHaveBeenCalled();
    expect(screen.getByText("Kein Profil für die ATS-Bewertung verfügbar")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Zum Profil" })).toHaveAttribute("href", "/profil");
    expect(screen.getByText(/verarbeitet den Lebenslauf nicht neu/i)).toBeInTheDocument();
  });

  it("offers a clickable action or explanatory note for every actionable requirement, never an empty action container", async () => {
    vi.mocked(analyzeATS).mockResolvedValue(createMockAnalysis());
    const onSkillAdded = vi.fn().mockResolvedValue(undefined);
    const { container } = await renderOverlay({ onSkillAdded });

    const actionContainers = Array.from(container.querySelectorAll(".ats-requirement-action"));
    expect(actionContainers.length).toBe(4);
    for (const action of actionContainers) {
      expect((action.textContent ?? "").trim().length).toBeGreaterThan(0);
    }
    expect(screen.getByRole("button", { name: /Zum ATS-Profil hinzufügen/ })).toBeInTheDocument();
    expect(screen.getAllByText(/Keine Skill-Anforderung/i).length).toBeGreaterThanOrEqual(3);

    fireEvent.click(screen.getByRole("button", { name: /Zum ATS-Profil hinzufügen/ }));
    await waitFor(() => expect(onSkillAdded).toHaveBeenCalledWith("Kubernetes"));
    await waitFor(() => expect(analyzeATS).toHaveBeenCalledTimes(2));
    await screen.findByText("Im ATS-Profil vorhanden");

    // Last selection retained: non-selectable rows keep their explanation.
    const afterActions = Array.from(container.querySelectorAll(".ats-requirement-action"));
    expect(afterActions.length).toBeGreaterThan(0);
    for (const action of afterActions) {
      expect((action.textContent ?? "").trim().length).toBeGreaterThan(0);
    }
    expect(screen.getAllByText(/Keine Skill-Anforderung/i).length).toBeGreaterThanOrEqual(3);
  });

  it("explains selectable rows when no onSkillAdded handler is available", async () => {
    vi.mocked(analyzeATS).mockResolvedValue(createMockAnalysis());
    await renderOverlay();
    expect(screen.getByText(/In dieser Ansicht können keine Skills/i)).toBeInTheDocument();
  });

  it("shows recommendations from the API response and profile basis transparency", async () => {
    vi.mocked(analyzeATS).mockResolvedValue(createMockAnalysis());
    await renderOverlay();

    expect(screen.getByText("CV-Evidenz prüfen für Kubernetes")).toBeInTheDocument();
    expect(screen.getAllByText("Kein Nachweis im Profil gefunden").length).toBeGreaterThan(0);
    expect(screen.getByText("Datengrundlage aus Profil/Lebenslauf")).toBeInTheDocument();
    expect(screen.getByText(/keine neue Lebenslauf-Verarbeitung/i)).toBeInTheDocument();
    expect(screen.getAllByText("React").length).toBeGreaterThanOrEqual(1);
  });

  it("renders consent once inside the dialog and offers an evaluation start for the chosen model after consent (E03-B)", async () => {
    const analysis = createMockAnalysis({
      ai: {
        requested: true,
        executed: true,
        consentRequired: true,
        consentGiven: false,
        provider: "OpenRouter",
        privacyStatus: "VERIFIED",
        externalProcessing: true,
        dataMinimized: true,
        dataCategories: ["job requirement", "matched keyword"],
        formulations: [],
      },
    });
    vi.mocked(analyzeATS).mockClear();
    vi.mocked(analyzeATS).mockResolvedValue(analysis);
    await renderOverlay();

    fireEvent.click(
      screen.getByRole("button", { name: "Ein-/ausblenden: KI-formulierte Erläuterung" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Mit KI bewerten" }));
    const dialog = screen.getByRole("dialog");
    const gates = document.querySelectorAll(".consent-gate");
    expect(gates).toHaveLength(1);
    expect(dialog.contains(gates[0])).toBe(true);

    fireEvent.click(screen.getByRole("checkbox", { name: /Ich stimme der KI-Verarbeitung zu/i }));
    fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
    await waitFor(() => expect(analyzeATS).toHaveBeenCalledTimes(2));
    expect(vi.mocked(analyzeATS).mock.calls.at(-1)?.[2]).toMatchObject({
      enabled: true,
      consent: true,
      language: "de",
    });

    const modelB = await screen.findByRole("radio", { name: "Model B" });
    fireEvent.click(modelB);
    const startButton = screen.getByRole("button", {
      name: "Mit ausgewähltem Modell bewerten",
    });
    expect(startButton).toBeEnabled();
    fireEvent.click(startButton);
    await waitFor(() => expect(analyzeATS).toHaveBeenCalledTimes(3));
    expect(vi.mocked(analyzeATS).mock.calls.at(-1)?.[2]).toMatchObject({
      enabled: true,
      consent: true,
      model: "model-b",
      language: "de",
    });
  });

  it("locks body scroll, focuses the dialog control, traps Escape and restores focus on close", async () => {
    vi.mocked(analyzeATS).mockResolvedValue(createMockAnalysis());
    const trigger = document.createElement("button");
    trigger.textContent = "Trigger";
    document.body.appendChild(trigger);
    trigger.focus();

    const onClose = vi.fn();
    const { unmount } = render(
      <LangProvider>
        <AtsOverlay job={baseJob} profile={baseProfile} onClose={onClose} />
      </LangProvider>
    );
    await screen.findByText("ATS-Bewertung");
    expect(document.body.style.overflow).toBe("hidden");
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    await waitFor(() => expect(document.activeElement).toBe(dialog.querySelector(".ats-modal-close")));

    // Escape first closes the consent panel, second Escape closes the dialog.
    fireEvent.click(
      screen.getByRole("button", { name: "Ein-/ausblenden: KI-formulierte Erläuterung" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Mit KI bewerten" }));
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("checkbox", { name: /Ich stimme der KI-Verarbeitung zu/i })
      )
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    expect(document.querySelector(".consent-gate")).toBeNull();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);

    unmount();
    expect(document.body.style.overflow).not.toBe("hidden");
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    trigger.remove();
  });

  it("makes analysis errors actionable with retry", async () => {
    vi.mocked(analyzeATS).mockClear();
    vi.mocked(analyzeATS)
      .mockRejectedValueOnce(new Error("Network down"))
      .mockResolvedValueOnce(createMockAnalysis());

    render(
      <LangProvider>
        <AtsOverlay job={baseJob} profile={baseProfile} onClose={vi.fn()} />
      </LangProvider>
    );
    await screen.findByRole("alert");
    expect(screen.getByText("Network down")).toBeInTheDocument();
    expect(screen.getByText(/Prüfe dein Profil/i)).toBeInTheDocument();
    expect(screen.queryByText("Analyse fehlgeschlagen")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    await screen.findByText("ATS-Bewertung");
    expect(analyzeATS).toHaveBeenCalledTimes(2);
  });

  it("renders the single consent gate and evaluation start when the API reports consentRequired:false (E03-B)", async () => {
    const analysis = createMockAnalysis({
      ai: {
        requested: true,
        executed: true,
        consentRequired: false,
        consentGiven: false,
        provider: "OpenRouter",
        privacyStatus: "VERIFIED",
        externalProcessing: true,
        dataMinimized: true,
        dataCategories: ["job requirement", "matched keyword"],
        formulations: [],
      },
    });
    vi.mocked(analyzeATS).mockClear();
    vi.mocked(analyzeATS).mockResolvedValue(analysis);
    await renderOverlay();

    fireEvent.click(
      screen.getByRole("button", { name: "Ein-/ausblenden: KI-formulierte Erläuterung" })
    );
    // No duplicate "Mit KI bewerten" CTA while the consent gate is already shown.
    expect(screen.queryByRole("button", { name: "Mit KI bewerten" })).toBeNull();
    expect(document.querySelectorAll(".consent-gate")).toHaveLength(1);

    fireEvent.click(screen.getByRole("checkbox", { name: /Ich stimme der KI-Verarbeitung zu/i }));
    fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
    await waitFor(() => expect(analyzeATS).toHaveBeenCalledTimes(2));

    const modelB = await screen.findByRole("radio", { name: "Model B" });
    fireEvent.click(modelB);
    const startButton = screen.getByRole("button", {
      name: "Mit ausgewähltem Modell bewerten",
    });
    expect(startButton).toBeEnabled();
    fireEvent.click(startButton);
    await waitFor(() => expect(analyzeATS).toHaveBeenCalledTimes(3));
    expect(vi.mocked(analyzeATS).mock.calls.at(-1)?.[2]).toMatchObject({
      enabled: true,
      consent: true,
      model: "model-b",
      language: "de",
    });
  });

  it("wraps Tab and Shift+Tab focus inside the dialog", async () => {
    vi.mocked(analyzeATS).mockResolvedValue(createMockAnalysis());
    await renderOverlay();
    const dialog = screen.getByRole("dialog");
    const first = dialog.querySelector(".ats-modal-close") as HTMLElement;
    const last = dialog.querySelector(".ats-action-bar button") as HTMLElement;
    expect(first).not.toBeNull();
    expect(last).not.toBeNull();

    last.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(first);

    first.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
  });
});
