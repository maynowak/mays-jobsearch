import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LangProvider } from "./i18n";
import type { ModelsResponse, Profile, SuggestedProfile } from "./types";

const authState = vi.hoisted(() => ({
  current: {
    isAuthenticated: true,
    isLoading: false,
    user: {
      profile: { sub: "nav-user", iss: "https://issuer.example.invalid" },
    },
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
  const extractPdfText = vi.fn(async (_file: File) => "React Developer with five years of experience in Berlin");
  return {
    extractPdfText,
    extractPdfDocument: vi.fn(async (file: File) =>
      documentFromText(await extractPdfText(file))
    ),
  };
});

import { analyzeATS, createProfile, fetchMatches, fetchJobs, fetchModels } from "./api";
import App from "./App";
import { __resetModelsCacheForTests } from "./hooks/useAvailableModels";
import { readCvProfileLists, resetCvProfileLists } from "./lib/cvProfileStore";
import {
  SESSION_RECOVERY_TTL_MS,
  readSessionRecovery,
  saveSessionRecovery,
  type SessionRecoveryDataV1,
} from "./lib/sessionRecovery";

const AUTH_ISSUER = "https://issuer.example.invalid";
const USER_KEY = JSON.stringify([AUTH_ISSUER, "nav-user"]);

const sampleProfile: Profile = {
  skills: "React, TypeScript",
  targetRoles: ["Frontend"],
  city: "Berlin",
  radiusKm: 25,
  workModes: [],
  employmentTypes: ["full_time"],
};

const suggested: SuggestedProfile = {
  skills: ["React", "TypeScript"],
  experienceLevel: "Senior",
  targetRoles: ["Frontend"],
  location: "Berlin",
};

const singleModel: ModelsResponse = {
  models: [{ id: "model-x", name: "Model X" }],
  defaultModel: "model-x",
  fallbackModel: null,
  recommendedModel: null,
};

function recoveryData(overrides: Partial<SessionRecoveryDataV1> = {}): SessionRecoveryDataV1 {
  return {
    documents: [
      { id: "cv-1", name: "cv.pdf", size: 1234, selected: true, hash: "hash-1", processedAt: 1000 },
    ],
    selectedDocumentIds: ["cv-1"],
    consentGiven: true,
    anonymizationMode: "anonymized",
    processingGoal: "ats",
    selectedSkills: ["React"],
    suggestedProfile: {
      skills: ["React", "TypeScript"],
      experienceLevel: "Senior",
      targetRoles: ["Frontend"],
      location: "Berlin",
    },
    cvProfile: sampleProfile,
    selectedProfile: sampleProfile,
    selectedSavedSearchId: null,
    activeAtsEntryId: null,
    cvBuckets: {
      "hash-1": {
        expiresAt: Date.now() + SESSION_RECOVERY_TTL_MS,
        searchProfiles: [
          { id: "sp-1", name: "Frontend", savedAt: 1000, profile: sampleProfile },
        ],
        atsProfiles: [],
      },
    },
    manualProfiles: [],
    ...overrides,
  };
}

function renderApp() {
  return render(
    <LangProvider>
      <App />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  localStorage.removeItem("mj-demo-mode-open");
  sessionStorage.clear();
  window.history.replaceState({}, "", "/profil?tab=applications");
  authState.current = {
    isAuthenticated: true,
    isLoading: false,
    user: { profile: { sub: "nav-user", iss: AUTH_ISSUER } },
  };
  resetCvProfileLists();
  __resetModelsCacheForTests();
  vi.mocked(fetchModels).mockReset().mockResolvedValue(singleModel);
  vi.mocked(fetchJobs).mockReset();
  vi.mocked(fetchMatches).mockReset();
  vi.mocked(createProfile).mockReset().mockResolvedValue(suggested);
  vi.mocked(analyzeATS).mockReset();
  Object.defineProperty(window, "scrollTo", { value: vi.fn(), configurable: true });
  globalThis.fetch = vi.fn(() => Promise.reject(new Error("unexpected network fetch")));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  resetCvProfileLists();
  window.history.replaceState({}, "", "/");
});

describe("C13 — navigation/back and route restoration in App", () => {
  it("restores the applications workspace on browser back/popstate without search or CV calls", async () => {
    renderApp();
    expect(await screen.findByRole("heading", { name: "Profil" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" })).toBeInTheDocument();

    // Navigate to another route and back via history/popstate.
    window.history.pushState({}, "", "/search");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" })).toBeNull()
    );
    window.history.replaceState({}, "", "/profil?tab=applications");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(await screen.findByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" })).toBeInTheDocument();

    expect(vi.mocked(fetchJobs)).not.toHaveBeenCalled();
    expect(vi.mocked(fetchMatches)).not.toHaveBeenCalled();
    expect(vi.mocked(createProfile)).not.toHaveBeenCalled();
    expect(vi.mocked(analyzeATS)).not.toHaveBeenCalled();
    expect(globalThis.fetch).not.toHaveBeenCalled();

    // Dashboard tab changes create history entries and back restores the tab.
    fireEvent.click(screen.getByRole("button", { name: "Übersicht" }));
    expect(window.location.pathname + window.location.search).toBe("/profil");
    window.history.replaceState({}, "", "/profil?tab=applications");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(await screen.findByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" })).toBeInTheDocument();
    expect(vi.mocked(fetchJobs)).not.toHaveBeenCalled();
    expect(vi.mocked(createProfile)).not.toHaveBeenCalled();
  });

  it("reload restores workspace route and approved recovery state without /api/profile or search", async () => {
    const now = Date.now();
    saveSessionRecovery(USER_KEY, recoveryData(), now);
    window.history.replaceState(
      {},
      "",
      "/profil?tab=applications&mocef=export"
    );

    const first = renderApp();
    expect(await screen.findByRole("button", { name: "MOCEF-Arbeitsbereich schließen" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Export" })).toBeInTheDocument();
    await waitFor(() => expect(readCvProfileLists("hash-1").searchProfiles).toHaveLength(1));
    const stored = readSessionRecovery(USER_KEY);
    expect(stored?.data.documents[0]).toMatchObject({ name: "cv.pdf" });
    first.unmount();

    // Simulate a reload: module memory gone, tab sessionStorage + URL stay.
    resetCvProfileLists();
    __resetModelsCacheForTests();
    renderApp();
    expect(await screen.findByRole("button", { name: "MOCEF-Arbeitsbereich schließen" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Export" })).toBeInTheDocument();
    await waitFor(() => expect(readCvProfileLists("hash-1").searchProfiles).toHaveLength(1));
    expect(readSessionRecovery(USER_KEY)?.createdAt).toBe(now);
    expect(readSessionRecovery(USER_KEY)?.expiresAt).toBe(now + SESSION_RECOVERY_TTL_MS);
    expect(vi.mocked(createProfile)).not.toHaveBeenCalled();
    expect(vi.mocked(fetchJobs)).not.toHaveBeenCalled();
    expect(vi.mocked(fetchMatches)).not.toHaveBeenCalled();
    const fetchCalls = vi.mocked(globalThis.fetch).mock.calls.map(([input]) => String(input));
    expect(fetchCalls.some((url) => url.includes("/api/profile"))).toBe(false);
    expect(fetchCalls.some((url) => url.includes("/api/jobs"))).toBe(false);
    expect(fetchCalls.some((url) => url.includes("/api/match"))).toBe(false);
  });
});
