import type { ComponentProps } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LangProvider } from "./i18n";
import Results from "./components/Results";
import App from "./App";
import ApplicationHandoffDialog, {
  type ApplicationHandoffRequest,
} from "./components/ApplicationHandoffDialog";
import type { Job, ModelsResponse } from "./types";
import type { ApplicationRepository, SessionCreateInput } from "./lib/applications/repositoryTypes";
import { ApplicationRepositoryError } from "./lib/applications/repositoryTypes";
import { createSessionApplicationRepository } from "./lib/applications/sessionRepository";
import type { SessionApplicationV1 } from "./lib/applications/sessionApplications";
import { buildApplicationJobReference } from "./lib/applications/jobHandoff";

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
    generateCoverLetter: vi.fn(),
    withModelFallback: vi.fn(),
    isFreeQuotaExceeded: vi.fn(() => false),
    isModelUnavailable: vi.fn(() => false),
  };
});

vi.mock("./lib/pdf", async () => {
  const { documentFromText } = await import("./lib/cvBuilder/documentStructure");
  return {
    extractPdfText: vi.fn(async () => "CV text"),
    extractPdfDocument: vi.fn(async () => documentFromText("CV text")),
  };
});

import { fetchJobs, fetchModels, generateCoverLetter, withModelFallback } from "./api";
import { __resetModelsCacheForTests } from "./hooks/useAvailableModels";
import { resetCvProfileLists } from "./lib/cvProfileStore";

const AUTH_ISSUER = "https://issuer.example.invalid";

const singleModel: ModelsResponse = {
  models: [{ id: "model-x", name: "Model X" }],
  defaultModel: "model-x",
  fallbackModel: null,
  recommendedModel: null,
};

const longDescription =
  "Du entwickelst React-Anwendungen und betreust unsere Frontend-Plattform. " +
  "Du hast mindestens 3 Jahre Erfahrung mit TypeScript und React. " +
  "Kenntnisse in CSS und barrierefreiem Webdesign sind erforderlich. " +
  "Gemeinsam mit Product und Design verbesserst du die Nutzererfahrung und schreibst Tests.";

const jobA: Job = {
  slug: "handoff-job-a",
  title: "Frontend Engineer",
  company_name: "Handoff GmbH",
  location: ["Berlin"],
  remote: false,
  tags: ["react"],
  url: "https://example.invalid/jobs/handoff-job-a",
  source: ["arbeitnow"],
  description: `<p>${longDescription}</p>`,
  descriptionPlain: longDescription,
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
  descriptionPlain: longDescription,
};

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

function seedApplication(
  repository: ApplicationRepository,
  job: Job = jobA
): Promise<SessionApplicationV1> {
  return repository.create({
    job: buildApplicationJobReference(job),
    coverLetter: "",
  });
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

function renderDialog(overrides: Partial<ComponentProps<typeof ApplicationHandoffDialog>> = {}) {
  const repository = overrides.repository ?? createSessionApplicationRepository();
  const onSaved = vi.fn();
  const onCancel = vi.fn();
  const request: ApplicationHandoffRequest = overrides.request ?? { job: jobA, source: "apply" };
  render(
    <LangProvider>
      <ApplicationHandoffDialog
        request={request}
        repository={repository}
        storageMode="session"
        remoteWriteAllowed
        isAuthenticated
        onSaved={onSaved}
        onCancel={onCancel}
        {...overrides}
      />
    </LangProvider>
  );
  return { repository, onSaved, onCancel, request };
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

function signIn() {
  authState.current = {
    isAuthenticated: true,
    user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
  };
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

describe("JOB_APPLICATION_HANDOFF_CONTRACT — existing application form reuse", () => {
  it("JAH-01: shows 'Als beworben eintragen' only for logged-in users on match and remaining cards", () => {
    const view = renderResults({ isAuthenticated: false, onApplyJob: vi.fn() });
    expect(screen.queryByRole("button", { name: "Als beworben eintragen" })).toBeNull();
    view.rerender(
      <LangProvider>
        <Results
          matches={[{ score: 88, why: "a.", prepare: "", job: jobA }]}
          foundJobs={[jobA, jobB]}
          onGenerateLetter={() => {}}
          isAuthenticated
          onApplyJob={vi.fn()}
        />
      </LangProvider>
    );
    expect(within(resultCard(jobA.title)).getByRole("button", { name: "Als beworben eintragen" })).toBeInTheDocument();
    expect(within(resultCard(jobB.title)).getByRole("button", { name: "Als beworben eintragen" })).toBeInTheDocument();
  });

  it("JAH-02: clicking the action opens the existing create form prefilled with title and company", async () => {
    signIn();
    renderApp();
    await modelReady();
    await runSearch("react", [jobA, jobB]);
    fireEvent.click(
      within(resultCard(jobA.title)).getByRole("button", { name: "Als beworben eintragen" })
    );
    const dialog = await screen.findByRole("dialog", { name: "Als beworben eintragen" });
    expect(await within(dialog).findByLabelText(/Stellenbezeichnung/)).toHaveValue(jobA.title);
    expect(within(dialog).getByLabelText(/Unternehmen/)).toHaveValue(jobA.company_name);
    // Existing form controls are reused; no duplicate custom confirmation form.
    expect(within(dialog).getByLabelText(/Stellenbeschreibung/)).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Als Entwurf anlegen" })).toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/Bereits abgeschickt/)).toBeNull();
    expect(within(dialog).queryByLabelText(/Bewerbungsdatum/)).toBeNull();
  });

  it("JAH-03: prefills all supported fields and prefers the full long description over the card preview", async () => {
    const { repository } = renderDialog();
    const description = await screen.findByLabelText(/Stellenbeschreibung/);
    expect(screen.getByLabelText(/Stellenbezeichnung/)).toHaveValue(jobA.title);
    expect(screen.getByLabelText(/Unternehmen/)).toHaveValue(jobA.company_name);
    expect(screen.getByLabelText(/Standort/)).toHaveValue("Berlin");
    expect(screen.getByLabelText(/Original-URL/)).toHaveValue(jobA.url);
    expect(description).toHaveValue(longDescription);
    expect((description as HTMLTextAreaElement).value.length).toBeGreaterThan(200);
    expect((description as HTMLTextAreaElement).value).not.toContain("<p>");
    expect((await repository.list()).items).toHaveLength(0);
  });

  it("JAH-04: fields remain editable and the existing form validation is active before save", async () => {
    const inner = createSessionApplicationRepository();
    const createSpy = vi.fn((input: SessionCreateInput) => inner.create(input));
    renderDialog({ repository: wrapRepository(inner, { create: createSpy }) });
    const title = await screen.findByLabelText(/Stellenbezeichnung/);
    const description = screen.getByLabelText(/Stellenbeschreibung/);
    fireEvent.change(title, { target: { value: "Edited Frontend Engineer" } });
    fireEvent.change(description, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    expect(await screen.findByText("Bitte gib eine Stellenbeschreibung ein.")).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();
    expect(title).toHaveValue("Edited Frontend Engineer");

    fireEvent.change(description, { target: { value: longDescription } });
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(createSpy.mock.calls[0][0].job).toMatchObject({
      jobId: jobA.slug,
      title: "Edited Frontend Engineer",
      companyName: jobA.company_name,
      location: ["Berlin"],
      source: ["arbeitnow"],
      originalUrl: jobA.url,
    });
  });

  it("JAH-05: calls the existing repository.create routine and reports success only after it confirms", async () => {
    const inner = createSessionApplicationRepository({ now: () => "2026-12-15T10:00:00.000Z" });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const createSpy = vi.fn(async (input: SessionCreateInput) => {
      await gate;
      return inner.create(input);
    });
    const repository = wrapRepository(inner, { create: createSpy });
    const onSaved = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    renderDialog({ repository, onSaved });

    await screen.findByLabelText(/Stellenbeschreibung/);
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(createSpy.mock.calls[0][0]).toMatchObject({
      coverLetter: "",
      idempotencyKey: `apply:${jobA.slug}`,
    });
    expect(createSpy.mock.calls[0][0].job.jobId).toBe(jobA.slug);
    expect(createSpy.mock.calls[0][0].job.source).toEqual(["arbeitnow"]);

    release();
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(onSaved.mock.calls[0][0].status).toBe("draft");
    expect(onSaved.mock.calls[0][1]).toBe("created");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("JAH-06: opens the existing edit form instead of creating a duplicate and preserves status", async () => {
    const inner = createSessionApplicationRepository();
    const seeded = await seedApplication(inner);
    const submitted = await inner.transitionStatus(seeded.localId, {
      expectedVersion: seeded.version,
      to: "submitted",
      at: "2026-12-15T10:00:00.000Z",
      confirmed: true,
    });
    const createSpy = vi.fn((input: SessionCreateInput) => inner.create(input));
    const updateSpy = vi.fn((localId: string, input: Parameters<ApplicationRepository["update"]>[1]) =>
      inner.update(localId, input)
    );
    renderDialog({
      repository: wrapRepository(inner, { create: createSpy, update: updateSpy }),
    });

    expect(await screen.findByText(/Für diese Stelle gibt es bereits eine Bewerbung/)).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Änderungen speichern" })).toBeInTheDocument();
    expect(screen.queryByLabelText(/Stellenbeschreibung/)).toBeNull();
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Existing application edited" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));
    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    expect(createSpy).not.toHaveBeenCalled();
    const saved = await inner.get(submitted.localId);
    expect(saved?.notes).toBe("Existing application edited");
    expect(saved?.status).toBe("submitted");
    expect(saved?.statusHistory).toEqual(submitted.statusHistory);
  });

  it("JAH-07: repeated actions do not create a second application for the same job", async () => {
    const inner = createSessionApplicationRepository();
    const createSpy = vi.fn((input: SessionCreateInput) => inner.create(input));
    const repository = wrapRepository(inner, { create: createSpy });
    const first = renderDialog({ repository });
    await screen.findByLabelText(/Stellenbeschreibung/);
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    await waitFor(() => expect(first.onSaved).toHaveBeenCalledTimes(1));
    cleanup();

    renderDialog({ repository });
    expect(await screen.findByRole("button", { name: "Änderungen speichern" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Als Entwurf anlegen" })).toBeNull();
    expect(screen.getByText(/Für diese Stelle gibt es bereits eine Bewerbung/)).toBeInTheDocument();
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect((await inner.list()).items).toHaveLength(1);
  });

  it("JAH-08: letter handoff opens the same form prefilled and attaches the letter through repository.create", async () => {
    const inner = createSessionApplicationRepository();
    const createSpy = vi.fn((input: SessionCreateInput) => inner.create(input));
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const { onSaved } = renderDialog({
      repository: wrapRepository(inner, { create: createSpy }),
      request: {
        job: jobA,
        source: "letter",
        letter: {
          content: "Generiertes Anschreiben",
          versionSource: "generated",
          language: "de",
          model: "model-x",
        },
      },
    });
    expect(await screen.findByRole("dialog", { name: "In Bewerbungsverwaltung übernehmen" })).toBeInTheDocument();
    expect(await screen.findByLabelText(/Stellenbezeichnung/)).toHaveValue(jobA.title);
    expect(screen.getByText(/Das generierte Anschreiben wird beim Speichern übernommen/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(createSpy.mock.calls[0][0]).toMatchObject({
      coverLetter: "Generiertes Anschreiben",
      idempotencyKey: `adopt:${jobA.slug}`,
      coverLetterVersion: expect.objectContaining({
        jobId: jobA.slug,
        content: "Generiertes Anschreiben",
        source: "generated",
        language: "de",
        model: "model-x",
      }),
    });
    const stored = await inner.findByJob(jobA.slug);
    expect(stored?.documents.coverLetterDraft).toBe("Generiertes Anschreiben");
    expect(stored?.documents.coverLetterVersions).toHaveLength(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("JAH-09: adopts a letter into an existing application through repository.adoptCoverLetter", async () => {
    const inner = createSessionApplicationRepository();
    const seeded = await seedApplication(inner);
    const createSpy = vi.fn((input: SessionCreateInput) => inner.create(input));
    const adoptSpy = vi.fn((localId: string, input: Parameters<ApplicationRepository["adoptCoverLetter"]>[1]) =>
      inner.adoptCoverLetter(localId, input)
    );
    const transitionSpy = vi.fn((localId: string, input: Parameters<ApplicationRepository["transitionStatus"]>[1]) =>
      inner.transitionStatus(localId, input)
    );
    const { onSaved } = renderDialog({
      repository: wrapRepository(inner, {
        create: createSpy,
        adoptCoverLetter: adoptSpy,
        transitionStatus: transitionSpy,
      }),
      request: {
        job: jobA,
        source: "letter",
        letter: { content: "Zweite Fassung", versionSource: "manual", language: "de" },
      },
    });
    expect(await screen.findByRole("button", { name: "Änderungen speichern" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(createSpy).not.toHaveBeenCalled();
    expect(adoptSpy).toHaveBeenCalledTimes(1);
    expect(adoptSpy.mock.calls[0][1].version).toMatchObject({
      jobId: jobA.slug,
      content: "Zweite Fassung",
      source: "manual",
    });
    expect(transitionSpy).not.toHaveBeenCalled();
    const stored = await inner.get(seeded.localId);
    expect(stored?.status).toBe("draft");
    expect(stored?.documents.coverLetterDraft).toBe("Zweite Fassung");
    expect(stored?.documents.coverLetterVersions).toHaveLength(1);
  });

  it("JAH-10: letter adoption never marks an application as submitted and keeps draft/submitted distinct", async () => {
    const inner = createSessionApplicationRepository();
    const onSaved = vi.fn();
    renderDialog({
      repository: inner,
      onSaved,
      request: {
        job: jobB,
        source: "letter",
        letter: { content: "Anschreiben Entwurf", versionSource: "generated", language: "de" },
      },
    });
    await screen.findByLabelText(/Stellenbeschreibung/);
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    const created = onSaved.mock.calls[0][0] as SessionApplicationV1;
    expect(created.status).toBe("draft");
    expect(created.statusHistory.map((entry) => entry.to)).toEqual(["draft"]);

    // An already submitted application keeps its status when a letter is added.
    const seededInner = createSessionApplicationRepository();
    const seeded = await seedApplication(seededInner);
    const submitted = await seededInner.transitionStatus(seeded.localId, {
      expectedVersion: seeded.version,
      to: "submitted",
      at: "2026-12-15T10:00:00.000Z",
      confirmed: true,
    });
    cleanup();
    const existingSaved = vi.fn();
    renderDialog({
      repository: seededInner,
      onSaved: existingSaved,
      request: {
        job: jobA,
        source: "letter",
        letter: { content: "Anschreiben zu bestehend", versionSource: "manual", language: "de" },
      },
    });
    expect(await screen.findByRole("button", { name: "Änderungen speichern" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));
    await waitFor(() => expect(existingSaved).toHaveBeenCalledTimes(1));
    expect(existingSaved.mock.calls[0][0].status).toBe("submitted");
    expect((await seededInner.get(submitted.localId))?.statusHistory).toEqual(submitted.statusHistory);
  });

  it("JAH-11: a confirmed save updates the visible status badge in job search", async () => {
    signIn();
    renderApp();
    await modelReady();
    await runSearch("react", [jobA, jobB]);
    fireEvent.click(
      within(resultCard(jobA.title)).getByRole("button", { name: "Als beworben eintragen" })
    );
    const dialog = await screen.findByRole("dialog", { name: "Als beworben eintragen" });
    await within(dialog).findByLabelText(/Stellenbeschreibung/);
    fireEvent.click(within(dialog).getByRole("button", { name: "Als Entwurf anlegen" }));
    const badge = await within(resultCard(jobA.title)).findByRole("button", {
      name: "Bewerbung öffnen: Frontend Engineer (Entwurf)",
    });
    expect(badge).toBeInTheDocument();
    expect(within(resultCard(jobA.title)).queryByRole("button", { name: "Als beworben eintragen" })).toBeNull();
    expect(within(resultCard(jobB.title)).getByRole("button", { name: "Als beworben eintragen" })).toBeInTheDocument();
    expect(await screen.findByText("Bewerbung in der Bewerbungsverwaltung als Entwurf gespeichert.")).toBeInTheDocument();
  });

  it("JAH-12: a save error keeps the form data, shows a clear message and never shows false success", async () => {
    const repository = wrapRepository(createSessionApplicationRepository(), {
      create: async () => {
        throw new ApplicationRepositoryError("remote failure", "unavailable");
      },
    });
    const { onSaved } = renderDialog({ repository });
    const title = await screen.findByLabelText(/Stellenbezeichnung/);
    fireEvent.change(title, { target: { value: "Kept Title" } });
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    expect(
      await screen.findByText("Die Bewerbungsaktion konnte nicht abgeschlossen werden. Bitte erneut versuchen.")
    ).toBeInTheDocument();
    expect(title).toHaveValue("Kept Title");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.queryByText("Bewerbung in der Bewerbungsverwaltung als Entwurf gespeichert.")).toBeNull();

    // Failed duplicate lookup fails closed: no form and no write.
    cleanup();
    const findSpy = vi.fn(async () => {
      throw new ApplicationRepositoryError("RIS unavailable", "unavailable");
    });
    const createSpy = vi.fn(async (_input: SessionCreateInput) => {
      throw new Error("create must not be called");
    });
    renderDialog({
      repository: wrapRepository(createSessionApplicationRepository(), {
        findByJob: findSpy,
        create: createSpy,
      }),
    });
    expect(
      await screen.findByText("Die Bewerbungsaktion konnte nicht abgeschlossen werden. Bitte erneut versuchen.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Als Entwurf anlegen" })).toBeNull();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("JAH-13: enforces identity and existing consent/remote boundaries before writes", async () => {
    // Guest cannot create.
    const guestInner = createSessionApplicationRepository();
    const guestCreate = vi.fn((input: SessionCreateInput) => guestInner.create(input));
    renderDialog({
      repository: wrapRepository(guestInner, { create: guestCreate }),
      isAuthenticated: false,
    });
    await screen.findByLabelText(/Stellenbeschreibung/);
    expect(screen.queryByRole("button", { name: "Als Entwurf anlegen" })).toBeNull();
    cleanup();

    // Remote storage without consent fails closed.
    const noConsentInner = createSessionApplicationRepository();
    const noConsentCreate = vi.fn((input: SessionCreateInput) => noConsentInner.create(input));
    const noConsent = renderDialog({
      repository: wrapRepository(noConsentInner, { create: noConsentCreate }),
      storageMode: "remote",
      remoteWriteAllowed: false,
    });
    await screen.findByLabelText(/Stellenbeschreibung/);
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    expect(await screen.findByText(/Speicherfreigabe liegt noch nicht vor/)).toBeInTheDocument();
    expect(noConsentCreate).not.toHaveBeenCalled();
    expect(noConsent.onSaved).not.toHaveBeenCalled();
    cleanup();

    // Remote mapping limits stay fail-closed (multiple locations not supported).
    const multiInner = createSessionApplicationRepository();
    const multiCreate = vi.fn((input: SessionCreateInput) => multiInner.create(input));
    renderDialog({
      repository: wrapRepository(multiInner, { create: multiCreate }),
      storageMode: "remote",
      remoteWriteAllowed: true,
      request: {
        job: { ...jobA, location: ["Berlin", "Hamburg"] },
        source: "apply",
      },
    });
    await screen.findByLabelText(/Stellenbeschreibung/);
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    expect(await screen.findByText(/Mehrere Standorte werden nicht unterstützt/)).toBeInTheDocument();
    expect(multiCreate).not.toHaveBeenCalled();
    cleanup();

    // Existing remote application + letter adopts only through the supported
    // adapter; not_supported is surfaced without a partial update.
    const existingInner = createSessionApplicationRepository();
    const existing = await seedApplication(existingInner);
    const adoptSpy = vi.fn(async () => {
      throw new ApplicationRepositoryError("not supported", "not_supported");
    });
    const updateSpy = vi.fn((localId: string, input: Parameters<ApplicationRepository["update"]>[1]) =>
      existingInner.update(localId, input)
    );
    renderDialog({
      repository: wrapRepository(existingInner, { adoptCoverLetter: adoptSpy, update: updateSpy }),
      storageMode: "remote",
      remoteWriteAllowed: true,
      request: {
        job: jobA,
        source: "letter",
        letter: { content: "Remote letter", versionSource: "manual" },
      },
    });
    expect(await screen.findByRole("button", { name: "Änderungen speichern" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));
    expect(await screen.findByText("Diese Funktion ist im Remote-Modus noch nicht verfügbar.")).toBeInTheDocument();
    expect(adoptSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).not.toHaveBeenCalled();
    expect((await existingInner.get(existing.localId))?.documents.coverLetterVersions).toHaveLength(0);
  });

  it("JAH-14: uses only the existing repository — no new endpoint, storage key or AI call", async () => {
    const inner = createSessionApplicationRepository();
    const createSpy = vi.fn((input: SessionCreateInput) => inner.create(input));
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem");
    const { onSaved } = renderDialog({
      repository: wrapRepository(inner, { create: createSpy }),
    });
    await screen.findByLabelText(/Stellenbeschreibung/);
    const setItemCallsBeforeSave = setItemSpy.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItemSpy.mock.calls.length).toBe(setItemCallsBeforeSave);
    expect((await inner.list()).items).toHaveLength(1);
  });

  it("JAH-15: guest mode remains unchanged (no apply action, no handoff form)", async () => {
    renderApp();
    await modelReady();
    await runSearch("react", [jobA]);
    expect(screen.queryByRole("button", { name: "Als beworben eintragen" })).toBeNull();
    expect(screen.queryByRole("dialog", { name: "Als beworben eintragen" })).toBeNull();
  });

  it("JAH-16: the existing form opens in an accessible, keyboard-safe dialog with dirty guard", async () => {
    const { onCancel } = renderDialog();
    const dialog = await screen.findByRole("dialog", { name: "Als beworben eintragen" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    const form = await within(dialog).findByLabelText(/Stellenbeschreibung/);
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.change(form, { target: { value: "Geänderte Beschreibung" } });
    fireEvent.keyDown(form, { key: "Escape" });
    expect(screen.getByText("Diese ungespeicherte Stellenanzeige verwerfen?")).toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Weiter bearbeiten" }));
    expect(screen.getByRole("button", { name: "Als Entwurf anlegen" })).toBeInTheDocument();
    expect(document.querySelector(".applications-new__grid")).not.toBeNull();
    expect(document.querySelector(".application-handoff-dialog")).not.toBeNull();
  });

  it("JAH-17: D6 badges come from existing application statuses, show unknown when unavailable and make no per-card calls", () => {
    const onOpenApplication = vi.fn();
    const view = renderResults({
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
    expect(within(cardB).getByText("Beworben / Antwort ausstehend")).toBeInTheDocument();

    view.rerender(
      <LangProvider>
        <Results
          matches={[{ score: 88, why: "a.", prepare: "", job: jobA }]}
          foundJobs={[jobA, jobB]}
          onGenerateLetter={() => {}}
          applicationStatuses={{}}
          applicationStatusReadState="unavailable"
          isAuthenticated
          onApplyJob={vi.fn()}
        />
      </LangProvider>
    );
    expect(within(resultCard(jobA.title)).getByText("Bewerbungsstatus unbekannt")).toBeInTheDocument();
    expect(within(resultCard(jobA.title)).queryByText("Entwurf")).toBeNull();
    expect(within(resultCard(jobA.title)).getByRole("button", { name: "Als beworben eintragen" })).toBeInTheDocument();
  });

  it("JAH-18: opens the existing application via applicationNavigation and refreshes the badge after the management save", async () => {
    signIn();
    renderApp();
    await modelReady();
    await runSearch("react", [jobA, jobB]);
    fireEvent.click(
      within(resultCard(jobA.title)).getByRole("button", { name: "Als beworben eintragen" })
    );
    const dialog = await screen.findByRole("dialog", { name: "Als beworben eintragen" });
    await within(dialog).findByLabelText(/Stellenbeschreibung/);
    fireEvent.click(within(dialog).getByRole("button", { name: "Als Entwurf anlegen" }));
    const badge = await within(resultCard(jobA.title)).findByRole("button", {
      name: "Bewerbung öffnen: Frontend Engineer (Entwurf)",
    });
    fireEvent.click(badge);
    await waitFor(() => expect(window.location.pathname).toBe("/profil"));
    expect(window.location.search).toBe("?tab=applications");
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Frontend Engineer" })).toBeInTheDocument()
    );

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
});

describe("JM-JOB-SEARCH-EXPERIENCE-01 correction regressions", () => {
  it("JAH-19: partial letter adoption keeps the authoritative version, shows partial success and retries without re-adopting", async () => {
    const inner = createSessionApplicationRepository();
    const seeded = await seedApplication(inner);
    const adoptSpy = vi.fn((localId: string, input: Parameters<ApplicationRepository["adoptCoverLetter"]>[1]) =>
      inner.adoptCoverLetter(localId, input)
    );
    let failUpdate = true;
    const updateSpy = vi.fn(async (localId: string, input: Parameters<ApplicationRepository["update"]>[1]) => {
      if (failUpdate) {
        failUpdate = false;
        throw new ApplicationRepositoryError("update failed", "unavailable");
      }
      return inner.update(localId, input);
    });
    const onSaved = vi.fn();
    renderDialog({
      repository: wrapRepository(inner, { adoptCoverLetter: adoptSpy, update: updateSpy }),
      onSaved,
      request: {
        job: jobA,
        source: "letter",
        letter: { content: "Anschreiben F1", versionSource: "generated", language: "de" },
      },
    });

    expect(await screen.findByRole("button", { name: "Änderungen speichern" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Notiz F1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));

    expect(await screen.findByText(/Anschreiben wurde übernommen/)).toBeInTheDocument();
    expect(
      await screen.findByText("Die Bewerbungsaktion konnte nicht abgeschlossen werden. Bitte erneut versuchen.")
    ).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Notiz F1");

    const afterPartial = await inner.get(seeded.localId);
    expect(afterPartial?.documents.coverLetterDraft).toBe("Anschreiben F1");
    expect(afterPartial?.documents.coverLetterVersions).toHaveLength(1);
    expect(afterPartial?.notes).not.toBe("Notiz F1");
    expect(afterPartial?.status).toBe("draft");
    expect(afterPartial?.statusHistory.map((entry) => entry.to)).toEqual(["draft"]);
    expect(adoptSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(adoptSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledTimes(2);
    expect(updateSpy.mock.calls[1][1].expectedVersion).toBe(afterPartial?.version);

    const final = await inner.get(seeded.localId);
    expect(final?.documents.coverLetterVersions).toHaveLength(1);
    expect(final?.notes).toBe("Notiz F1");
    expect(final?.status).toBe("draft");
    expect(final?.statusHistory.map((entry) => entry.to)).toEqual(["draft"]);
    expect(final?.version).toBe((afterPartial?.version ?? 0) + 1);
  });

  it("JAH-20: a version conflict after letter adoption is shown controllably without re-adoption or false success", async () => {
    const inner = createSessionApplicationRepository();
    const seeded = await seedApplication(inner);
    const adoptSpy = vi.fn((localId: string, input: Parameters<ApplicationRepository["adoptCoverLetter"]>[1]) =>
      inner.adoptCoverLetter(localId, input)
    );
    let failUpdate = true;
    const updateSpy = vi.fn(async (localId: string, input: Parameters<ApplicationRepository["update"]>[1]) => {
      if (failUpdate) {
        failUpdate = false;
        throw new ApplicationRepositoryError("version conflict", "version_conflict");
      }
      return inner.update(localId, input);
    });
    const onSaved = vi.fn();
    renderDialog({
      repository: wrapRepository(inner, { adoptCoverLetter: adoptSpy, update: updateSpy }),
      onSaved,
      request: {
        job: jobA,
        source: "letter",
        letter: { content: "Konflikt Anschreiben", versionSource: "manual", language: "de" },
      },
    });

    expect(await screen.findByRole("button", { name: "Änderungen speichern" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));
    expect(
      await screen.findByText("Die Bewerbung wurde zwischenzeitlich geändert. Bitte öffne sie erneut.")
    ).toBeInTheDocument();
    expect(await screen.findByText(/Anschreiben wurde übernommen/)).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
    const afterConflict = await inner.get(seeded.localId);
    expect(afterConflict?.documents.coverLetterVersions).toHaveLength(1);
    expect(afterConflict?.status).toBe("draft");
    expect(adoptSpy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(adoptSpy).toHaveBeenCalledTimes(1);
    const final = await inner.get(seeded.localId);
    expect(final?.documents.coverLetterVersions).toHaveLength(1);
    expect(final?.status).toBe("draft");
  });

  it("JAH-21: cancelling the application handoff returns to the existing letter without regeneration or persistence", async () => {
    vi.mocked(generateCoverLetter).mockResolvedValue({ letter: "Gespeicherter Brieftext" });
    vi.mocked(withModelFallback).mockImplementation(async ({ initialModel, request }) => ({
      data: await request(initialModel ?? "model-x", 1),
      usedFallback: false,
      attempts: [],
    }));
    signIn();
    renderApp();
    await modelReady();
    await runSearch("react", [jobA, jobB]);
    fireEvent.click(
      within(resultCard(jobA.title)).getByRole("button", { name: "Anschreiben erstellen" })
    );
    expect(
      await screen.findByRole("dialog", { name: "Bewerbungsschreiben" })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Anschreiben generieren" }));
    const editor = await screen.findByRole("textbox", { name: "Bearbeitbares Anschreiben" });
    expect(editor).toHaveValue("Gespeicherter Brieftext");
    fireEvent.change(editor, { target: { value: "Bearbeiteter Brieftext" } });

    fireEvent.click(
      screen.getByRole("button", { name: "In Bewerbungsverwaltung übernehmen" })
    );
    const handoff = await screen.findByRole("dialog", {
      name: "In Bewerbungsverwaltung übernehmen",
    });
    fireEvent.click(within(handoff).getAllByRole("button", { name: "Abbrechen" })[0]);

    const restoredEditor = await screen.findByRole("textbox", {
      name: "Bearbeitbares Anschreiben",
    });
    expect(restoredEditor).toHaveValue("Bearbeiteter Brieftext");
    fireEvent.change(restoredEditor, { target: { value: "Nach Abbruch bearbeitet" } });
    expect(restoredEditor).toHaveValue("Nach Abbruch bearbeitet");
    expect(screen.getByRole("heading", { name: "Bewerbungsschreiben" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Download .txt" })).toBeInTheDocument();
    expect(withModelFallback).toHaveBeenCalledTimes(1);
    expect(generateCoverLetter).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByText("Die Übernahme als Bewerbungsentwurf ist fehlgeschlagen. Dein Anschreiben bleibt unverändert.")
    ).toBeNull();
    expect(Object.values(sessionStorage).join(" ")).not.toContain("Bearbeiteter Brieftext");
  });

  it("JAH-22: generating a letter from the dirty create form requires a discard guard", async () => {
    const onOpenLetter = vi.fn();
    renderDialog({ onOpenLetter });
    const title = await screen.findByLabelText(/Stellenbezeichnung/);
    fireEvent.change(title, { target: { value: "Geänderter Titel" } });
    fireEvent.click(screen.getByRole("button", { name: "Anschreiben generieren" }));
    expect(onOpenLetter).not.toHaveBeenCalled();
    expect(screen.getByText("Diese ungespeicherte Stellenanzeige verwerfen?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Weiter bearbeiten" }));
    expect(title).toHaveValue("Geänderter Titel");
    expect(onOpenLetter).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Anschreiben generieren" }));
    fireEvent.click(screen.getByRole("button", { name: "Verwerfen" }));
    await waitFor(() => expect(onOpenLetter).toHaveBeenCalledTimes(1));
    expect(onOpenLetter.mock.calls[0][0].title).toBe("Geänderter Titel");
  });

  it("JAH-23: idempotency_conflict race shows the letter-aware notice and attaches the letter on existing save", async () => {
    const inner = createSessionApplicationRepository();
    const seeded = await seedApplication(inner);
    let findCount = 0;
    const findByJob = vi.fn(async (jobId: string) => {
      findCount += 1;
      if (findCount === 1) return null;
      return inner.findByJob(jobId);
    });
    const createSpy = vi.fn(async (_input: SessionCreateInput) => {
      throw new ApplicationRepositoryError("already exists", "idempotency_conflict");
    });
    const adoptSpy = vi.fn((localId: string, input: Parameters<ApplicationRepository["adoptCoverLetter"]>[1]) =>
      inner.adoptCoverLetter(localId, input)
    );
    const updateSpy = vi.fn((localId: string, input: Parameters<ApplicationRepository["update"]>[1]) =>
      inner.update(localId, input)
    );
    const onSaved = vi.fn();
    renderDialog({
      repository: wrapRepository(inner, {
        findByJob,
        create: createSpy,
        adoptCoverLetter: adoptSpy,
        update: updateSpy,
      }),
      onSaved,
      request: {
        job: jobA,
        source: "letter",
        letter: { content: "Race Brief", versionSource: "generated", language: "de" },
      },
    });

    expect(await screen.findByLabelText(/Stellenbezeichnung/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    expect(await screen.findByRole("button", { name: "Änderungen speichern" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Für diese Stelle gibt es bereits eine Bewerbung. Das Anschreiben wird beim Speichern im bestehenden Formular übernommen."
      )
    ).toBeInTheDocument();
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(adoptSpy).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(adoptSpy).toHaveBeenCalledTimes(1);
    const stored = await inner.get(seeded.localId);
    expect(stored?.documents.coverLetterDraft).toBe("Race Brief");
    expect(stored?.documents.coverLetterVersions).toHaveLength(1);
  });

  it("JAH-24: double-clicking an in-flight draft save creates only one application", async () => {
    const inner = createSessionApplicationRepository();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const createSpy = vi.fn(async (input: SessionCreateInput) => {
      await gate;
      return inner.create(input);
    });
    const onSaved = vi.fn();
    renderDialog({ repository: wrapRepository(inner, { create: createSpy }), onSaved });
    await screen.findByLabelText(/Stellenbezeichnung/);
    const button = screen.getByRole("button", { name: "Als Entwurf anlegen" });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    fireEvent.click(button);
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();
    release();
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect((await inner.list()).items).toHaveLength(1);
  });

  it("JAH-25: remote builder_cv_unsupported is rejected before create and before existing letter adoption", async () => {
    const builderReference = { cvId: "cvb-1", label: "Builder CV", cvSource: "builder" as const };
    const createInner = createSessionApplicationRepository();
    const createSpy = vi.fn((input: SessionCreateInput) => createInner.create(input));
    const first = renderDialog({
      repository: wrapRepository(createInner, { create: createSpy }),
      storageMode: "remote",
      remoteWriteAllowed: true,
      request: {
        job: jobA,
        source: "letter",
        letter: {
          content: "Builder Brief",
          cvReference: builderReference,
          versionSource: "generated",
        },
      },
    });
    await screen.findByLabelText(/Stellenbezeichnung/);
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    expect(
      await screen.findByText("Builder-CV-Referenzen können noch nicht remote gespeichert werden.")
    ).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();
    expect(first.onSaved).not.toHaveBeenCalled();
    cleanup();

    const existingInner = createSessionApplicationRepository();
    const seeded = await seedApplication(existingInner);
    const adoptSpy = vi.fn((localId: string, input: Parameters<ApplicationRepository["adoptCoverLetter"]>[1]) =>
      existingInner.adoptCoverLetter(localId, input)
    );
    const updateSpy = vi.fn((localId: string, input: Parameters<ApplicationRepository["update"]>[1]) =>
      existingInner.update(localId, input)
    );
    renderDialog({
      repository: wrapRepository(existingInner, { adoptCoverLetter: adoptSpy, update: updateSpy }),
      storageMode: "remote",
      remoteWriteAllowed: true,
      request: {
        job: jobA,
        source: "letter",
        letter: {
          content: "Builder Brief",
          cvReference: builderReference,
          versionSource: "generated",
        },
      },
    });
    expect(await screen.findByRole("button", { name: "Änderungen speichern" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));
    expect(
      await screen.findByText("Builder-CV-Referenzen können noch nicht remote gespeichert werden.")
    ).toBeInTheDocument();
    expect(adoptSpy).not.toHaveBeenCalled();
    expect(updateSpy).not.toHaveBeenCalled();
    expect((await existingInner.get(seeded.localId))?.documents.coverLetterVersions).toHaveLength(0);
  });
});
