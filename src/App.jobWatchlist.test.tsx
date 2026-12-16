import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LangProvider } from "./i18n";
import type { Job, ModelsResponse } from "./types";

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

import { fetchMatches, fetchJobs, fetchModels } from "./api";
import App from "./App";
import { __resetModelsCacheForTests } from "./hooks/useAvailableModels";
import { resetCvProfileLists } from "./lib/cvProfileStore";
import {
  SESSION_RECOVERY_KEY_PREFIX,
  SESSION_RECOVERY_TTL_MS,
  readSessionRecovery,
  saveSessionRecovery,
  sessionRecoveryKey,
  type SessionRecoveryDataV1,
} from "./lib/sessionRecovery";
import {
  buildWatchlistSnapshot,
  decodeWatchlist,
  encodeWatchlist,
  snapshotToJob,
  type WatchlistJobSnapshot,
} from "./lib/jobWatchlist";

const AUTH_ISSUER = "https://issuer.example.invalid";
const USER_A_KEY = JSON.stringify([AUTH_ISSUER, "user-a"]);

const singleModel: ModelsResponse = {
  models: [{ id: "model-x", name: "Model X" }],
  defaultModel: "model-x",
  fallbackModel: null,
  recommendedModel: null,
};

const jobA: Job = {
  slug: "watch-job-a",
  title: "Frontend Engineer",
  company_name: "Watchlist GmbH",
  location: ["Berlin"],
  remote: false,
  tags: ["react"],
  url: "https://example.invalid/jobs/watch-job-a",
  source: ["arbeitnow"],
  descriptionPlain: "Plain description for the bookmarked job",
};

const jobB: Job = {
  slug: "watch-job-b",
  title: "Backend Engineer",
  company_name: "Other GmbH",
  location: ["Hamburg"],
  remote: false,
  tags: ["java"],
  url: "https://example.invalid/jobs/watch-job-b",
  source: ["arbeitnow"],
};

function recoveryData(overrides: Partial<SessionRecoveryDataV1> = {}): SessionRecoveryDataV1 {
  return {
    documents: [],
    selectedDocumentIds: [],
    consentGiven: false,
    anonymizationMode: "anonymized",
    processingGoal: "ats",
    selectedSkills: [],
    suggestedProfile: null,
    cvProfile: null,
    selectedProfile: null,
    selectedSavedSearchId: null,
    activeAtsEntryId: null,
    cvBuckets: {},
    manualProfiles: [],
    ...overrides,
  };
}

function watchlistSnapshot(job: Job = jobA): WatchlistJobSnapshot {
  return buildWatchlistSnapshot(job) as WatchlistJobSnapshot;
}

function recoveryKeys(): string[] {
  return Object.keys(sessionStorage).filter((key) => key.startsWith(SESSION_RECOVERY_KEY_PREFIX));
}

function renderApp() {
  return render(
    <LangProvider>
      <App />
    </LangProvider>
  );
}

async function runSearch(skills: string, jobs: Job[]) {
  vi.mocked(fetchJobs).mockResolvedValueOnce({ jobs, meta: { totalFiltered: jobs.length } });
  fireEvent.change(screen.getByLabelText("Skills"), { target: { value: skills } });
  fireEvent.click(screen.getByText("Meine Treffer finden"));
  await waitFor(() => {
    expect(document.querySelectorAll(".remaining-card").length).toBeGreaterThan(0);
  });
}

async function modelReady() {
  await waitFor(() => {
    const trigger = document.querySelector(".model-trigger") as HTMLButtonElement | null;
    expect(trigger && !trigger.disabled).toBe(true);
  });
}

function watchlistCard(title: string): HTMLElement {
  const cards = Array.from(document.querySelectorAll(".watchlist-card")) as HTMLElement[];
  const card = cards.find((element) => element.textContent?.includes(title));
  if (!card) throw new Error(`watchlist card not found: ${title}`);
  return card;
}

function expandWatchlist(): HTMLElement {
  const section = screen.getByRole("region", { name: "Gemerkte Stellen" });
  const toggle = within(section).getByRole("button", { name: "Anzeigen" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  return section;
}

function watchlistToggleLabel(): string {
  const section = screen.getByRole("region", { name: "Gemerkte Stellen" });
  const toggle = section.querySelector(".job-watchlist__toggle") as HTMLButtonElement;
  return toggle ? toggle.textContent?.trim() ?? "" : "";
}

function jsonResponse(status: number, body: unknown): Response {
  return { ok: status < 400, status, json: async () => body } as unknown as Response;
}

function cvConsentState(status: "WITHDRAWN") {
  return {
    consent: {
      purpose: "cv-storage",
      status,
      noticeVersion: "1.0",
      grantedAt: null,
      withdrawnAt: "2026-12-15T11:00:00Z",
      version: 1,
      specialCategoriesConsent: false,
      specialCategories: [],
      externalTextVersion: null,
      externalTextSha256: null,
    },
    noticeVersion: "1.0",
    noticeState: "DRAFT",
    noticeApproved: false,
    acceptedForNewGrant: true,
    grantAllowed: true,
    noticeReason: null,
    textVersion: "v1",
    textHash: "test",
    textState: "APPROVED",
    textMapped: true,
    textApproved: true,
    textReason: null,
    specialCategoriesConsent: false,
    specialCategories: [],
    externalTextVersion: null,
    externalTextSha256: null,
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
  vi.mocked(fetchMatches).mockReset();
  Object.defineProperty(window, "scrollTo", { value: vi.fn(), configurable: true });
  globalThis.fetch = vi.fn(() => new Promise<Response>(() => undefined));
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Object.defineProperty(window, "opener", { configurable: true, value: null });
  sessionStorage.clear();
  localStorage.clear();
  resetCvProfileLists();
});

describe("JOB_WATCHLIST_CONTRACT — App integration", () => {
  it("adds, removes, prevents duplicates, shows count/info, survives a new search and triggers no API call", async () => {
    renderApp();
    await modelReady();
    await runSearch("react", [jobA, jobB]);
    expect(vi.mocked(fetchJobs)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetchMatches)).not.toHaveBeenCalled();
    const fetchSpy = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    const fetchCallsBeforeBookmark = fetchSpy.mock.calls.length;

    const resultCards = Array.from(document.querySelectorAll(".remaining-card")) as HTMLElement[];
    const resultCard = resultCards.find((card) => card.textContent?.includes("Frontend Engineer"));
    if (!resultCard) throw new Error("Frontend result card not found");
    expect(within(resultCard).getByText("Frontend Engineer")).toBeInTheDocument();
    const bookmark = within(resultCard).getByRole("button", { name: "Stelle merken: Frontend Engineer" });
    expect(bookmark).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(bookmark);
    expect(screen.getByText("1 gemerkt")).toBeInTheDocument();
    // UX-01: bookmarking updates the count without auto-expanding the list.
    expect(watchlistToggleLabel()).toBe("Anzeigen");
    expandWatchlist();
    const card = watchlistCard("Frontend Engineer");
    expect(within(card).getByText("Watchlist GmbH")).toBeInTheDocument();
    expect(within(card).getByText("Berlin")).toBeInTheDocument();
    expect(within(card).getByText(/Arbeitnow/)).toBeInTheDocument();
    expect(within(card).getByRole("link", { name: /Original-Anzeige ansehen/ })).toHaveAttribute(
      "href",
      "https://example.invalid/jobs/watch-job-a"
    );
    expect(within(card).getByRole("button", { name: "Details: Frontend Engineer" })).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Anschreiben erstellen" })).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Mit ATS bewerten" })).toBeInTheDocument();
    expect(
      within(resultCard).getByRole("button", {
        name: "Stelle von der Merkliste entfernen: Frontend Engineer",
      })
    ).toHaveAttribute("aria-pressed", "true");

    // Persisted inside the approved session recovery watchlist field only.
    await waitFor(() => expect(readSessionRecovery(null)?.data.watchlist).toHaveLength(1));
    const stored = decodeWatchlist(readSessionRecovery(null)?.data.watchlist);
    expect(stored[0]).toMatchObject({ slug: "watch-job-a", title: "Frontend Engineer" });
    expect(JSON.stringify(sessionStorage.getItem(sessionRecoveryKey(null) ?? ""))).not.toContain("access_token");
    expect(JSON.stringify(sessionStorage.getItem(sessionRecoveryKey(null) ?? ""))).not.toContain("letterText");

    // Bookmarking triggers no provider/AI/search call.
    expect(vi.mocked(fetchJobs)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetchMatches)).not.toHaveBeenCalled();
    expect(fetchSpy.mock.calls.length).toBe(fetchCallsBeforeBookmark);

    // Toggling the same job off and on again never creates a duplicate.
    const frontendCard = () => {
      const cards = Array.from(document.querySelectorAll(".remaining-card")) as HTMLElement[];
      const found = cards.find((element) => element.textContent?.includes("Frontend Engineer"));
      if (!found) throw new Error("Frontend result card not found");
      return found;
    };
    fireEvent.click(
      within(frontendCard()).getByRole("button", {
        name: "Stelle von der Merkliste entfernen: Frontend Engineer",
      })
    );
    expect(screen.getByText("0 gemerkt")).toBeInTheDocument();
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(0);
    fireEvent.click(
      within(frontendCard()).getByRole("button", {
        name: "Stelle merken: Frontend Engineer",
      })
    );
    expect(screen.getByText("1 gemerkt")).toBeInTheDocument();
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(1);
    expect(readSessionRecovery(null)?.data.watchlist).toHaveLength(1);

    // A new search replaces results but the watchlist survives unchanged.
    await runSearch("java", [jobB]);
    await waitFor(() => expect(within(document.querySelector(".results") as HTMLElement).queryByText("Frontend Engineer")).toBeNull());
    expect(screen.getByText("1 gemerkt")).toBeInTheDocument();
    // UX-01: a genuinely new search collapses the list again.
    expect(watchlistToggleLabel()).toBe("Anzeigen");
    expandWatchlist();
    const survived = watchlistCard("Frontend Engineer");
    expect(within(survived).getByText("Watchlist GmbH")).toBeInTheDocument();
    expect(vi.mocked(fetchJobs)).toHaveBeenCalledTimes(2);
    expect(vi.mocked(fetchMatches)).not.toHaveBeenCalled();
    expect(fetchSpy.mock.calls.length).toBe(fetchCallsBeforeBookmark);

    // Removing from the central watchlist view leaves no bookmark behind.
    fireEvent.click(
      within(survived).getByRole("button", {
        name: "Stelle von der Merkliste entfernen: Frontend Engineer",
      })
    );
    expect(screen.getByText("0 gemerkt")).toBeInTheDocument();
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(0);
    await waitFor(() =>
      expect(readSessionRecovery(null)?.data.watchlist ?? []).toEqual([])
    );
    expect(vi.mocked(fetchJobs)).toHaveBeenCalledTimes(2);
    expect(vi.mocked(fetchMatches)).not.toHaveBeenCalled();
  });

  it("restores the bookmarked job from the recovery payload on reload without API calls", async () => {
    const now = Date.now();
    const snapshot = watchlistSnapshot();
    expect(
      saveSessionRecovery(null, recoveryData({ watchlist: encodeWatchlist([snapshot]) }), now)
    ).toBe(true);

    renderApp();
    await waitFor(() => expect(document.querySelectorAll(".watchlist-card")).toHaveLength(1));
    expect(screen.getByText("1 gemerkt")).toBeInTheDocument();
    expandWatchlist();
    const card = watchlistCard("Frontend Engineer");
    expect(within(card).getByText("Watchlist GmbH")).toBeInTheDocument();
    expect(within(card).getByText("Berlin")).toBeInTheDocument();
    expect(within(card).getByRole("link", { name: /Original-Anzeige ansehen/ })).toHaveAttribute(
      "href",
      "https://example.invalid/jobs/watch-job-a"
    );
    expect(snapshotToJob(snapshot)).toMatchObject({ slug: "watch-job-a" });
    expect(decodeWatchlist(readSessionRecovery(null)?.data.watchlist)).toHaveLength(1);
    expect(vi.mocked(fetchJobs)).not.toHaveBeenCalled();
    expect(vi.mocked(fetchMatches)).not.toHaveBeenCalled();
    const restored = readSessionRecovery(null);
    expect(restored?.createdAt).toBe(now);
    expect(restored?.expiresAt).toBe(now + SESSION_RECOVERY_TTL_MS);
  });

  it("discards an expired watchlist recovery payload on reload (absolute 12h TTL)", async () => {
    const expiredAt = Date.now() - SESSION_RECOVERY_TTL_MS - 60_000;
    saveSessionRecovery(
      null,
      recoveryData({ watchlist: encodeWatchlist([watchlistSnapshot()]) }),
      expiredAt
    );
    expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).not.toBeNull();
    renderApp();
    await waitFor(() => expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).toBeNull());
    expect(readSessionRecovery(null)).toBeNull();
    expect(screen.getByText("0 gemerkt")).toBeInTheDocument();
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(0);
    expect(vi.mocked(fetchJobs)).not.toHaveBeenCalled();
    expect(vi.mocked(fetchMatches)).not.toHaveBeenCalled();
  });

  it("isolates the watchlist per identity and purges it on logout/identity switch", async () => {
    const now = Date.now();
    authState.current = {
      isAuthenticated: true,
      user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };
    saveSessionRecovery(
      USER_A_KEY,
      recoveryData({ watchlist: encodeWatchlist([watchlistSnapshot()]) }),
      now
    );
    const view = renderApp();
    await waitFor(() => expect(document.querySelectorAll(".watchlist-card")).toHaveLength(1));

    // Logout / identity switch clears the in-memory watchlist and all recovery keys.
    authState.current = { isAuthenticated: false, user: undefined };
    view.rerender(
      <LangProvider>
        <App />
      </LangProvider>
    );
    await waitFor(() => expect(document.querySelectorAll(".watchlist-card")).toHaveLength(0));
    expect(screen.getByText("0 gemerkt")).toBeInTheDocument();
    await waitFor(() => expect(recoveryKeys()).toEqual([]));
    expect(readSessionRecovery(USER_A_KEY)).toBeNull();
    view.unmount();
    cleanup();

    // A foreign identity never restores user-a's watchlist.
    saveSessionRecovery(
      USER_A_KEY,
      recoveryData({ watchlist: encodeWatchlist([watchlistSnapshot()]) }),
      now
    );
    authState.current = {
      isAuthenticated: true,
      user: { profile: { sub: "user-b", iss: AUTH_ISSUER } },
    };
    renderApp();
    await waitFor(() => expect(sessionStorage.getItem(sessionRecoveryKey(USER_A_KEY) ?? "")).toBeNull());
    expect(screen.getByText("0 gemerkt")).toBeInTheDocument();
    expect(document.querySelectorAll(".watchlist-card")).toHaveLength(0);
    expect(vi.mocked(fetchJobs)).not.toHaveBeenCalled();
  });

  it("keeps the watchlist when cv-storage consent is withdrawn while purging the matching CV slice", async () => {
    vi.stubEnv("VITE_RIS_CV_STORAGE_ENABLED", "true");
    authState.current = {
      isAuthenticated: true,
      user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("/api/ris/cv-consents")) {
        return jsonResponse(200, cvConsentState("WITHDRAWN"));
      }
      if (url.includes("/api/ris/cvs?")) {
        return jsonResponse(200, { items: [], nextCursor: null });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    const now = Date.now();
    saveSessionRecovery(
      USER_A_KEY,
      recoveryData({
        documents: [
          {
            id: "cv-1",
            name: "cv.pdf",
            size: 1234,
            selected: true,
            hash: "hash-1",
            processedAt: now - 1000,
          },
        ],
        selectedDocumentIds: ["cv-1"],
        watchlist: encodeWatchlist([watchlistSnapshot()]),
      }),
      now
    );

    renderApp();
    await waitFor(() =>
      expect(readSessionRecovery(USER_A_KEY)?.data.documents ?? []).toEqual([])
    );
    const record = readSessionRecovery(USER_A_KEY);
    expect(record?.data.watchlist).toHaveLength(1);
    await waitFor(() => expect(document.querySelectorAll(".watchlist-card")).toHaveLength(1));
    expect(screen.getByText("1 gemerkt")).toBeInTheDocument();
    expect(within(watchlistCard("Frontend Engineer")).getByText("Watchlist GmbH")).toBeInTheDocument();
    expect(vi.mocked(fetchJobs)).not.toHaveBeenCalled();
    expect(vi.mocked(fetchMatches)).not.toHaveBeenCalled();
  });
});
