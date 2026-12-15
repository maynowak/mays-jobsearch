import type { ComponentProps } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LangProvider } from "./i18n";
import Results, { type JobApplyResult } from "./components/Results";
import App, {
  applyJobToApplicationRepository,
  buildApplicationJobReference,
  normalizeApplicationDateInput,
  remoteJobReferenceCompatibilityProblem,
} from "./App";
import type { Job, ModelsResponse } from "./types";
import type { ApplicationRepository, SessionCreateInput } from "./lib/applications/repositoryTypes";
import { ApplicationRepositoryError } from "./lib/applications/repositoryTypes";
import { createSessionApplicationRepository } from "./lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "./lib/applications/sessionApplications";

const authState = vi.hoisted(() => ({
  current: {
    isAuthenticated: false,
    user: undefined,
  } as {
    isAuthenticated: boolean;
    isLoading?: boolean;
    user?: { access_token?: string; profile?: { sub?: string; iss?: string } };
  },
}));

vi.mock("react-oidc-context", () => ({
  useAuth: () => authState.current,
}));

vi.mock("./api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./api")>();
  return {
    ...actual,
    fetchJobs: vi.fn(),
    fetchMatches: vi.fn(),
    fetchModels: vi.fn(),
    fetchModel: vi.fn(),
    createProfile: vi.fn(),
    analyzeATS: vi.fn(),
  };
});

vi.mock("./lib/pdf", async () => {
  const { documentFromText } = await import("./lib/cvBuilder/documentStructure");
  return {
    extractPdfText: vi.fn(async () => "CV text"),
    extractPdfDocument: vi.fn(async () => documentFromText("CV text")),
  };
});

import { fetchJobs, fetchModels } from "./api";
import { __resetModelsCacheForTests } from "./hooks/useAvailableModels";
import { resetCvProfileLists } from "./lib/cvProfileStore";

const AUTH_ISSUER = "https://issuer.example.invalid";

const singleModel: ModelsResponse = {
  models: [{ id: "model-x", name: "Model X" }],
  defaultModel: "model-x",
  fallbackModel: null,
  recommendedModel: null,
};

const jobA: Job = {
  slug: "handoff-job-a",
  title: "Frontend Engineer",
  company_name: "Handoff GmbH",
  location: ["Berlin"],
  remote: false,
  tags: ["react"],
  url: "https://example.invalid/jobs/handoff-job-a",
  source: ["arbeitnow"],
  descriptionPlain: "Frontend role description",
};

const jobB: Job = {
  slug: "handoff-job-b",
  title: "Backend Engineer",
  company_name: "Other GmbH",
  location: ["Hamburg"],
  remote: false,
  tags: ["java"],
  url: "https://example.invalid/jobs/handoff-job-b",
  source: ["arbeitnow"],
};

function localJobReference(job: Job = jobA) {
  return buildApplicationJobReference(job);
}

function wrapRepository(
  inner: ApplicationRepository,
  overrides: Partial<ApplicationRepository> = {}
): ApplicationRepository {
  return {
    list: (query) => inner.list(query),
    get: (localId, signal) => inner.get(localId, signal),
    findByJob: (jobId, signal) => inner.findByJob(jobId, signal),
    create: (input) => inner.create(input),
    update: (localId, input) => inner.update(localId, input),
    transitionStatus: (localId, input) => inner.transitionStatus(localId, input),
    addHistory: (localId, input) => inner.addHistory(localId, input),
    addCoverLetterVersion: (localId, input) => inner.addCoverLetterVersion(localId, input),
    adoptCoverLetter: (localId, input) => inner.adoptCoverLetter(localId, input),
    export: (localId, signal) => inner.export(localId, signal),
    delete: (localId, input) => inner.delete(localId, input),
    invalidate: () => inner.invalidate(),
    ...overrides,
  };
}

function makeSessionApplication(
  job: Job = jobA,
  overrides: Partial<SessionApplicationV1> = {}
): SessionApplicationV1 {
  const base = createSessionApplication({
    localId: `local-${job.slug}`,
    now: "2026-12-15T10:00:00.000Z",
    job: localJobReference(job),
    coverLetter: "",
  });
  return { ...base, ...overrides };
}

function renderResults(props: Partial<ComponentProps<typeof Results>> = {}) {
  const matches = [{ score: 88, why: "a.", prepare: "", job: jobA }];
  const jobs = [jobA, jobB];
  return render(
    <LangProvider>
      <Results
        matches={matches}
        foundJobs={jobs}
        onGenerateLetter={() => {}}
        {...props}
      />
    </LangProvider>
  );
}

function renderApp() {
  return render(
    <LangProvider>
      <App />
    </LangProvider>
  );
}

async function modelReady() {
  await waitFor(() => {
    const trigger = document.querySelector(".model-trigger") as HTMLButtonElement | null;
    expect(trigger && !trigger.disabled).toBe(true);
  });
}

async function runSearch(skills: string, jobs: Job[]) {
  vi.mocked(fetchJobs).mockResolvedValueOnce({ jobs, meta: { totalFiltered: jobs.length } });
  fireEvent.change(screen.getByLabelText("Skills"), { target: { value: skills } });
  fireEvent.click(screen.getByText("Meine Treffer finden"));
  await waitFor(() => {
    expect(document.querySelectorAll(".remaining-card, .match-card").length).toBeGreaterThan(0);
  });
}

function resultCard(title: string): HTMLElement {
  const cards = Array.from(document.querySelectorAll(".match-card, .remaining-card")) as HTMLElement[];
  const card = cards.find((element) => element.textContent?.includes(title));
  if (!card) throw new Error(`result card not found: ${title}`);
  return card;
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  localStorage.removeItem("mj-demo-mode-open");
  sessionStorage.clear();
  window.history.pushState({}, "", "/search");
  authState.current = { isAuthenticated: false, user: undefined };
  resetCvProfileLists();
  __resetModelsCacheForTests();
  vi.mocked(fetchModels).mockResolvedValue(singleModel);
  vi.mocked(fetchJobs).mockReset();
  vi.stubEnv("VITE_RIS_APPLICATION_STORAGE_ENABLED", "false");
  Object.defineProperty(window, "scrollTo", { value: vi.fn(), configurable: true });
  globalThis.fetch = vi.fn(() => new Promise<Response>(() => undefined));
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  sessionStorage.clear();
  localStorage.clear();
  resetCvProfileLists();
  window.history.pushState({}, "", "/");
});

describe("JOB_APPLICATION_HANDOFF_CONTRACT — D4 create / confirm / duplicate / conflict / guest", () => {
  it("builds ApplicationJobReferenceV1 from the found job without inventing manual IDs", () => {
    const reference = buildApplicationJobReference(jobA);
    expect(reference).toEqual({
      jobId: "handoff-job-a",
      title: "Frontend Engineer",
      companyName: "Handoff GmbH",
      location: ["Berlin"],
      source: ["arbeitnow"],
      originalUrl: "https://example.invalid/jobs/handoff-job-a",
    });
    expect(reference.jobId).not.toMatch(/^manual:/);
    expect(reference.jobOrigin).toBeUndefined();
  });

  it("creates a draft through the existing repository with apply:<jobId> and explicit application date", async () => {
    const inner = createSessionApplicationRepository({ now: () => "2026-12-15T10:00:00.000Z" });
    const createSpy = vi.fn((input: SessionCreateInput) => inner.create(input));
    const repo = wrapRepository(inner, { create: createSpy });
    const confirmed = vi.fn();

    const result = await applyJobToApplicationRepository(
      jobA,
      { applicationDate: "2026-12-01", markSubmitted: false },
      {
        repository: repo,
        isAuthenticated: true,
        storageMode: "session",
        remoteWriteAllowed: true,
        onConfirmed: confirmed,
      }
    );

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok result");
    expect(result.outcome).toBe("created");
    expect(result.application.status).toBe("draft");
    expect(result.application.applicationDate).toBe("2026-12-01T00:00:00.000Z");
    expect(result.application.job.jobId).toBe(jobA.slug);
    expect(result.application.job.source).toEqual(["arbeitnow"]);
    expect(result.application.job.originalUrl).toBe(jobA.url);
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: "apply:handoff-job-a",
        applicationDate: "2026-12-01T00:00:00.000Z",
        coverLetter: "",
      })
    );
    expect(confirmed).toHaveBeenCalledTimes(1);
    expect(confirmed).toHaveBeenCalledWith(expect.objectContaining({ status: "draft" }));

    const stored = await inner.findByJob(jobA.slug);
    expect(stored?.status).toBe("draft");
    expect(stored?.applicationDate).toBe("2026-12-01T00:00:00.000Z");
    expect(stored?.statusHistory).toEqual([
      { at: "2026-12-15T10:00:00.000Z", from: null, to: "draft" },
    ]);
  });

  it("runs transitionStatus(to: submitted, confirmed: true) only on explicit confirmation and keeps the application date", async () => {
    const inner = createSessionApplicationRepository({ now: () => "2026-12-15T10:00:00.000Z" });
    const transitionSpy = vi.fn((localId: string, input: Parameters<ApplicationRepository["transitionStatus"]>[1]) =>
      inner.transitionStatus(localId, input)
    );
    const repo = wrapRepository(inner, { transitionStatus: transitionSpy });
    const confirmed = vi.fn();

    const result = await applyJobToApplicationRepository(
      jobA,
      { applicationDate: "2026-12-01", markSubmitted: true },
      {
        repository: repo,
        isAuthenticated: true,
        storageMode: "session",
        remoteWriteAllowed: true,
        now: () => "2026-12-15T12:00:00.000Z",
        onConfirmed: confirmed,
      }
    );

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok result");
    expect(result.application.status).toBe("submitted");
    expect(result.application.applicationDate).toBe("2026-12-01T00:00:00.000Z");
    expect(transitionSpy).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        to: "submitted",
        confirmed: true,
        at: "2026-12-15T12:00:00.000Z",
      })
    );
    expect(result.application.statusHistory.map((entry) => entry.to)).toEqual(["draft", "submitted"]);
    expect(confirmed).toHaveBeenLastCalledWith(expect.objectContaining({ status: "submitted" }));
  });

  it("returns the existing application without creating when findByJob already finds the job", async () => {
    const inner = createSessionApplicationRepository();
    const existing = await inner.create({
      job: localJobReference(jobA),
      coverLetter: "",
    });
    const createSpy = vi.fn((input: SessionCreateInput) => inner.create(input));
    const repo = wrapRepository(inner, { create: createSpy });
    const confirmed = vi.fn();

    const result = await applyJobToApplicationRepository(
      jobA,
      { applicationDate: "2026-12-01", markSubmitted: true },
      {
        repository: repo,
        isAuthenticated: true,
        storageMode: "session",
        remoteWriteAllowed: true,
        onConfirmed: confirmed,
      }
    );

    expect(result).toMatchObject({ ok: true, outcome: "existing" });
    if (!result.ok) throw new Error("expected ok result");
    expect(result.application.localId).toBe(existing.localId);
    expect(createSpy).not.toHaveBeenCalled();
    expect(confirmed).toHaveBeenCalledWith(expect.objectContaining({ localId: existing.localId }));
  });

  it("re-reads and opens the existing application on idempotency_conflict", async () => {
    const inner = createSessionApplicationRepository();
    const existing = await inner.create({
      job: localJobReference(jobA),
      coverLetter: "",
    });
    let lookups = 0;
    const repo = wrapRepository(inner, {
      findByJob: async (jobId, signal) => {
        lookups += 1;
        if (lookups === 1) return null;
        return inner.findByJob(jobId, signal);
      },
      create: async () => {
        throw new ApplicationRepositoryError("Idempotency key was reused", "idempotency_conflict");
      },
    });
    const confirmed = vi.fn();

    const result = await applyJobToApplicationRepository(
      jobA,
      { applicationDate: "2026-12-01", markSubmitted: false },
      {
        repository: repo,
        isAuthenticated: true,
        storageMode: "session",
        remoteWriteAllowed: true,
        onConfirmed: confirmed,
      }
    );

    expect(result).toMatchObject({ ok: true, outcome: "existing" });
    if (!result.ok) throw new Error("expected ok result");
    expect(result.application.localId).toBe(existing.localId);
    expect(lookups).toBe(2);
    expect(confirmed).toHaveBeenCalledWith(expect.objectContaining({ localId: existing.localId }));
  });

  it("fails closed when the duplicate check is unavailable and performs no create", async () => {
    const createSpy = vi.fn(async (_input: SessionCreateInput) => {
      throw new Error("create must not be called");
    });
    const repo = wrapRepository(createSessionApplicationRepository(), {
      findByJob: async () => {
        throw new ApplicationRepositoryError("RIS is unavailable", "unavailable");
      },
      create: createSpy,
    });
    const confirmed = vi.fn();

    const result = await applyJobToApplicationRepository(
      jobA,
      { applicationDate: "2026-12-01", markSubmitted: false },
      {
        repository: repo,
        isAuthenticated: true,
        storageMode: "session",
        remoteWriteAllowed: true,
        onConfirmed: confirmed,
      }
    );

    expect(result).toEqual({ ok: false, errorKey: "applications.error.unavailable" });
    expect(createSpy).not.toHaveBeenCalled();
    expect(confirmed).not.toHaveBeenCalled();
  });

  it("does nothing for guests (no duplicate lookup, no create)", async () => {
    const findSpy = vi.fn(async () => null);
    const createSpy = vi.fn(async (_input: SessionCreateInput) => {
      throw new Error("create must not be called");
    });
    const repo = wrapRepository(createSessionApplicationRepository(), {
      findByJob: findSpy,
      create: createSpy,
    });

    const result = await applyJobToApplicationRepository(
      jobA,
      { applicationDate: "2026-12-01", markSubmitted: true },
      {
        repository: repo,
        isAuthenticated: false,
        storageMode: "session",
        remoteWriteAllowed: true,
      }
    );

    expect(result).toEqual({ ok: false, errorKey: "applications.new.authRequired" });
    expect(findSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("rejects invalid application dates before any repository access", async () => {
    const findSpy = vi.fn(async () => null);
    const repo = wrapRepository(createSessionApplicationRepository(), { findByJob: findSpy });
    const result = await applyJobToApplicationRepository(
      jobA,
      { applicationDate: "2026-02-30", markSubmitted: false },
      {
        repository: repo,
        isAuthenticated: true,
        storageMode: "session",
        remoteWriteAllowed: true,
      }
    );
    expect(result).toEqual({ ok: false, errorKey: "applications.apply.invalidDate" });
    expect(findSpy).not.toHaveBeenCalled();
    expect(normalizeApplicationDateInput("2026-02-30")).toBeNull();
    expect(normalizeApplicationDateInput("2026-12-01")).toBe("2026-12-01T00:00:00.000Z");
  });

  it("blocks RIS-unsupported combinations clearly before any remote write", async () => {
    const findSpy = vi.fn(async () => null);
    const createSpy = vi.fn(async (_input: SessionCreateInput) => {
      throw new Error("create must not be called");
    });
    const repo = wrapRepository(createSessionApplicationRepository(), {
      findByJob: findSpy,
      create: createSpy,
    });
    const base = {
      repository: repo,
      isAuthenticated: true,
      storageMode: "remote" as const,
      remoteWriteAllowed: true,
    };
    const cases: Array<[Job, string]> = [
      [{ ...jobA, location: ["Berlin", "Hamburg"] }, "applications.migration.reasons.location_not_single"],
      [{ ...jobA, location: [] }, "applications.migration.reasons.location_empty"],
      [{ ...jobA, source: ["arbeitnow", "arbeitsagentur"] }, "applications.migration.reasons.source_not_single"],
      [{ ...jobA, source: ["manual"] }, "applications.migration.reasons.manual_job_unsupported"],
      [{ ...jobA, url: "" }, "applications.migration.reasons.missing_original_url"],
    ];
    for (const [job, errorKey] of cases) {
      const result = await applyJobToApplicationRepository(
        job,
        { applicationDate: "2026-12-01", markSubmitted: false },
        base
      );
      expect(result).toEqual({ ok: false, errorKey });
    }
    expect(remoteJobReferenceCompatibilityProblem({ ...jobA, location: ["Berlin"] })).toBeNull();
    expect(findSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();

    const consent = await applyJobToApplicationRepository(
      jobA,
      { applicationDate: "2026-12-01", markSubmitted: false },
      { ...base, remoteWriteAllowed: false }
    );
    expect(consent).toEqual({ ok: false, errorKey: "applications.error.storage_consent_required" });
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("keeps the confirmed draft state when the optional submitted transition fails", async () => {
    const inner = createSessionApplicationRepository();
    const repo = wrapRepository(inner, {
      transitionStatus: async () => {
        throw new ApplicationRepositoryError("Application version conflict", "version_conflict");
      },
    });
    const confirmed = vi.fn();
    const result = await applyJobToApplicationRepository(
      jobA,
      { applicationDate: "2026-12-01", markSubmitted: true },
      {
        repository: repo,
        isAuthenticated: true,
        storageMode: "session",
        remoteWriteAllowed: true,
        onConfirmed: confirmed,
      }
    );
    expect(result).toEqual({ ok: false, errorKey: "applications.error.version_conflict" });
    expect(confirmed).toHaveBeenCalledTimes(1);
    expect(confirmed.mock.calls[0][0].status).toBe("draft");
    expect((await inner.findByJob(jobA.slug))?.status).toBe("draft");
  });
});

describe("JOB_APPLICATION_HANDOFF_CONTRACT — D5 adoption never marks applied", () => {
  it("attaches a new cover-letter version only on exact jobId match, keeps status draft and preserves history", async () => {
    const repo = createSessionApplicationRepository({ now: () => "2026-12-15T10:00:00.000Z" });
    const created = await repo.create({
      job: localJobReference(jobA),
      coverLetter: "Erste Fassung",
      coverLetterVersion: {
        versionId: "letter-v1",
        jobId: jobA.slug,
        createdAt: "2026-12-15T10:00:00.000Z",
        content: "Erste Fassung",
        source: "generated",
        language: "de",
      },
    });
    expect(created.status).toBe("draft");
    expect(created.statusHistory).toHaveLength(1);

    const updated = await repo.adoptCoverLetter(created.localId, {
      expectedVersion: created.version,
      version: {
        versionId: "letter-v2",
        jobId: jobA.slug,
        createdAt: "2026-12-15T11:00:00.000Z",
        content: "Zweite Fassung",
        source: "revised",
        language: "de",
      },
    });

    expect(updated.status).toBe("draft");
    expect(updated.statusHistory).toEqual(created.statusHistory);
    expect(updated.documents.coverLetterVersions).toHaveLength(2);
    expect(updated.documents.coverLetterVersions[0]).toMatchObject({
      versionId: "letter-v1",
      content: "Erste Fassung",
    });
    expect(updated.documents.coverLetterVersions[1]).toMatchObject({
      versionId: "letter-v2",
      content: "Zweite Fassung",
    });
    expect(updated.documents.coverLetterDraft).toBe("Zweite Fassung");

    await expect(
      repo.adoptCoverLetter(updated.localId, {
        expectedVersion: updated.version,
        version: {
          versionId: "letter-foreign",
          jobId: jobB.slug,
          createdAt: "2026-12-15T12:00:00.000Z",
          content: "Falsche Stelle",
          source: "manual",
        },
      })
    ).rejects.toMatchObject({ code: "validation_error" });

    const afterRejectedAdoption = await repo.get(updated.localId);
    expect(afterRejectedAdoption?.status).toBe("draft");
    expect(afterRejectedAdoption?.documents.coverLetterVersions).toHaveLength(2);
  });
});

describe("JOB_APPLICATION_HANDOFF_CONTRACT — D6 badge / open / refresh / after-failure", () => {
  it("shows status badges from repository state and opens the existing application from both card types", () => {
    const onOpenApplication = vi.fn();
    renderResults({
      applicationStatuses: {
        [jobA.slug]: { localId: "local-a", status: "draft", version: 1 },
        [jobB.slug]: { localId: "local-b", status: "submitted", version: 2 },
      },
      applicationStatusReadState: "ready",
      onOpenApplication,
      isAuthenticated: true,
      onApplyJob: vi.fn(),
    });

    const cardA = resultCard(jobA.title);
    const badgeA = within(cardA).getByRole("button", {
      name: "Bewerbung öffnen: Frontend Engineer (Entwurf)",
    });
    expect(badgeA).toHaveTextContent("Entwurf");
    expect(within(cardA).queryByRole("button", { name: "Als beworben eintragen" })).toBeNull();
    fireEvent.click(badgeA);
    expect(onOpenApplication).toHaveBeenCalledWith(jobA.slug, "local-a");

    const cardB = resultCard(jobB.title);
    const badgeB = within(cardB).getByRole("button", {
      name: "Bewerbung öffnen: Backend Engineer (Beworben / Antwort ausstehend)",
    });
    fireEvent.click(badgeB);
    expect(onOpenApplication).toHaveBeenCalledWith(jobB.slug, "local-b");
  });

  it("shows unknown status instead of 'not applied' when the repository read is unavailable", () => {
    renderResults({
      applicationStatuses: {},
      applicationStatusReadState: "unavailable",
      isAuthenticated: true,
      onApplyJob: vi.fn(),
    });
    const cardA = resultCard(jobA.title);
    expect(within(cardA).getByText("Bewerbungsstatus unbekannt")).toBeInTheDocument();
    expect(within(cardA).queryByText("Beworben / Antwort ausstehend")).toBeNull();
    // The action stays available; the explicit confirmation fails closed in the handler.
    expect(within(cardA).getByRole("button", { name: "Als beworben eintragen" })).toBeInTheDocument();
  });

  it("renders no apply action for guests", () => {
    renderResults({
      isAuthenticated: false,
      onApplyJob: vi.fn(),
      applicationStatusReadState: "ready",
    });
    expect(screen.queryByRole("button", { name: "Als beworben eintragen" })).toBeNull();
  });

  it("confirms explicitly with date and optional submitted flag, and shows success only after the repository result", async () => {
    let resolveApply!: (result: JobApplyResult) => void;
    const onApplyJob = vi.fn(
      () =>
        new Promise<JobApplyResult>((resolve) => {
          resolveApply = resolve;
        })
    );
    renderResults({
      isAuthenticated: true,
      onApplyJob,
      applicationStatusReadState: "ready",
    });

    fireEvent.click(
      within(resultCard(jobA.title)).getByRole("button", { name: "Als beworben eintragen" })
    );
    const dialog = screen.getByRole("dialog", { name: "Als beworben eintragen" });
    expect(within(dialog).getByText("Wird nur für diese Sitzung gespeichert.")).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/Bewerbungsdatum/), {
      target: { value: "2026-12-01" },
    });
    fireEvent.click(within(dialog).getByLabelText(/Bereits abgeschickt/));
    fireEvent.click(within(dialog).getByRole("button", { name: "Eintragen" }));

    expect(onApplyJob).toHaveBeenCalledWith(jobA, {
      applicationDate: "2026-12-01",
      markSubmitted: true,
    });
    expect(within(dialog).getByRole("button", { name: "Wird eingetragen…" })).toBeDisabled();
    expect(screen.queryByText("Bewerbung gespeichert und als beworben markiert.")).toBeNull();

    resolveApply({
      ok: true,
      outcome: "created",
      jobId: jobA.slug,
      application: makeSessionApplication(jobA, { status: "submitted" }),
    });

    await waitFor(() =>
      expect(screen.getByText("Bewerbung gespeichert und als beworben markiert.")).toBeInTheDocument()
    );
    expect(screen.queryByRole("dialog", { name: "Als beworben eintragen" })).toBeNull();
  });

  it("rejects an invalid date without calling the repository handler", async () => {
    const onApplyJob = vi.fn();
    renderResults({ isAuthenticated: true, onApplyJob, applicationStatusReadState: "ready" });
    fireEvent.click(
      within(resultCard(jobA.title)).getByRole("button", { name: "Als beworben eintragen" })
    );
    const dialog = screen.getByRole("dialog", { name: "Als beworben eintragen" });
    fireEvent.change(within(dialog).getByLabelText(/Bewerbungsdatum/), { target: { value: "" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Eintragen" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Bitte ein gültiges Bewerbungsdatum angeben."
    );
    expect(onApplyJob).not.toHaveBeenCalled();
    expect(screen.queryByText("Bewerbung als Entwurf gespeichert.")).toBeNull();
  });

  it("keeps the old status and shows an error when the save fails", async () => {
    const onApplyJob = vi.fn().mockResolvedValue({
      ok: false,
      errorKey: "applications.error.unavailable",
    });
    renderResults({
      isAuthenticated: true,
      onApplyJob,
      applicationStatusReadState: "ready",
      applicationStatuses: {
        [jobB.slug]: { localId: "local-b", status: "draft", version: 1 },
      },
    });
    fireEvent.click(
      within(resultCard(jobA.title)).getByRole("button", { name: "Als beworben eintragen" })
    );
    const dialog = screen.getByRole("dialog", { name: "Als beworben eintragen" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Eintragen" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Die Bewerbungsaktion konnte nicht abgeschlossen werden. Bitte erneut versuchen."
    );
    expect(screen.getByRole("dialog", { name: "Als beworben eintragen" })).toBeInTheDocument();
    expect(within(resultCard(jobA.title)).queryByText("Entwurf")).toBeNull();
    expect(within(resultCard(jobB.title)).getByText("Entwurf")).toBeInTheDocument();
    expect(screen.queryByText("Bewerbung als Entwurf gespeichert.")).toBeNull();
  });

  it("refreshes the visible badge when the derived status changes", () => {
    const matches = [{ score: 88, why: "a.", prepare: "", job: jobA }];
    const first = render(
      <LangProvider>
        <Results
          matches={matches}
          foundJobs={[jobA, jobB]}
          onGenerateLetter={() => {}}
          applicationStatuses={{
            [jobA.slug]: { localId: "local-a", status: "draft", version: 1 },
          }}
          applicationStatusReadState="ready"
        />
      </LangProvider>
    );
    expect(within(resultCard(jobA.title)).getByText("Entwurf")).toBeInTheDocument();
    first.rerender(
      <LangProvider>
        <Results
          matches={matches}
          foundJobs={[jobA, jobB]}
          onGenerateLetter={() => {}}
          applicationStatuses={{
            [jobA.slug]: { localId: "local-a", status: "submitted", version: 2 },
          }}
          applicationStatusReadState="ready"
        />
      </LangProvider>
    );
    expect(
      within(resultCard(jobA.title)).getByText("Beworben / Antwort ausstehend")
    ).toBeInTheDocument();
  });
});

describe("JOB_APPLICATION_HANDOFF_CONTRACT — App integration", () => {
  it("D4/D6: logged-in user adds a found job, sees the badge, opens it, and status refreshes from applications", async () => {
    authState.current = {
      isAuthenticated: true,
      user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };
    renderApp();
    await modelReady();
    await runSearch("react", [jobA, jobB]);

    // Guest-only sign-in path does not apply: logged-in user has the action.
    const card = resultCard(jobA.title);
    fireEvent.click(within(card).getByRole("button", { name: "Als beworben eintragen" }));
    const dialog = await screen.findByRole("dialog", { name: "Als beworben eintragen" });
    fireEvent.change(within(dialog).getByLabelText(/Bewerbungsdatum/), {
      target: { value: "2026-12-01" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Eintragen" }));

    expect(await screen.findByText("Bewerbung als Entwurf gespeichert.")).toBeInTheDocument();
    const badge = await within(resultCard(jobA.title)).findByRole("button", {
      name: "Bewerbung öffnen: Frontend Engineer (Entwurf)",
    });
    expect(within(resultCard(jobA.title)).queryByRole("button", { name: "Als beworben eintragen" })).toBeNull();

    fireEvent.click(badge);
    await waitFor(() => expect(window.location.pathname).toBe("/profil"));
    expect(window.location.search).toBe("?tab=applications");
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Frontend Engineer" })).toBeInTheDocument()
    );

    // Existing ApplicationsSection transition updates the shared search badge.
    const statusSection = screen.getByRole("heading", { name: "Statusverwaltung" }).closest("section");
    if (!statusSection) throw new Error("status section not found");
    fireEvent.click(
      within(statusSection).getByRole("button", { name: "Beworben / Antwort ausstehend" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Ja, als versendet markieren" }));
    await waitFor(() =>
      expect(screen.getAllByText("Beworben / Antwort ausstehend").length).toBeGreaterThan(0)
    );

    window.history.replaceState({}, "", "/search");
    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() =>
      expect(
        within(resultCard(jobA.title)).getByRole("button", {
          name: "Bewerbung öffnen: Frontend Engineer (Beworben / Antwort ausstehend)",
        })
      ).toBeInTheDocument()
    );
  });

  it("D4: guest sees no apply action in live search results", async () => {
    renderApp();
    await modelReady();
    await runSearch("react", [jobA]);
    expect(screen.queryByRole("button", { name: "Als beworben eintragen" })).toBeNull();
  });
});
