import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LangProvider } from "./i18n";
import type { ModelsResponse, Profile, SuggestedProfile } from "./types";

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
  const extractPdfText = vi.fn(
    async (_file: File) => "React Developer with five years of experience in Berlin"
  );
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
import { anonymizeText } from "./lib/anonymize";
import { readCareerContextSession, writeCareerContextSession } from "./lib/career/contextSession";
import { createCareerContext } from "./lib/career/knowledge";
import { deleteCvProfileBucket, readCvProfileLists, resetCvProfileLists, saveCvSearchProfile } from "./lib/cvProfileStore";
import { isDemoMode, setDemoMode } from "./lib/demoMode";
import {
  SESSION_RECOVERY_KEY_PREFIX,
  SESSION_RECOVERY_TTL_MS,
  readSessionRecovery,
  saveSessionRecovery,
  sessionRecoveryKey,
  type SessionRecoveryDataV1,
} from "./lib/sessionRecovery";
import { usePersistentSearchProfiles } from "./lib/usePersistentSearchProfiles";

const CV_TEXT = "React Developer with five years of experience in Berlin";
const AUTH_ISSUER = "https://issuer.example.invalid";
const USER_A_KEY = JSON.stringify([AUTH_ISSUER, "user-a"]);
const USER_B_KEY = JSON.stringify([AUTH_ISSUER, "user-b"]);

const sampleProfile: Profile = {
  skills: "React, TypeScript",
  targetRoles: ["Frontend"],
  city: "Berlin",
  radiusKm: 25,
  workModes: [],
  employmentTypes: ["full_time"],
};

function manualProfileFixture(id = "manual-1") {
  return {
    id,
    schemaVersion: 1 as const,
    name: "Manual",
    origin: "manual" as const,
    searchConfig: sampleProfile,
    matchingPreferences: { requiredSkills: [], preferredSkills: [], excludedTerms: [] },
    createdAt: "2026-12-15T10:00:00.000Z",
    updatedAt: "2026-12-15T10:00:00.000Z",
  };
}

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

function jsonResponse(status: number, body: unknown): Response {
  return { ok: status < 400, status, json: async () => body } as unknown as Response;
}

function cvConsentState(status: "GRANTED" | "WITHDRAWN" | "NOT_GRANTED") {
  return {
    consent: {
      purpose: "cv-storage",
      status,
      noticeVersion: "1.0",
      grantedAt: status === "GRANTED" ? "2026-12-15T10:00:00Z" : null,
      withdrawnAt: status === "WITHDRAWN" ? "2026-12-15T11:00:00Z" : null,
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
  };
}

function searchConsentState(status: "GRANTED" | "WITHDRAWN" | "NOT_GRANTED") {
  return {
    consent: {
      purpose: "search-profile-storage",
      status,
      noticeVersion: "1.0",
      grantedAt: status === "GRANTED" ? "2026-12-15T10:00:00Z" : null,
      withdrawnAt: status === "WITHDRAWN" ? "2026-12-15T11:00:00Z" : null,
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
    textSyntheticAllowed: true,
    textReason: null,
    specialCategoriesConsent: false,
    specialCategories: [],
    externalTextVersion: null,
    externalTextSha256: null,
  };
}

function recoveryKeys(): string[] {
  return Object.keys(sessionStorage).filter((key) => key.startsWith(SESSION_RECOVERY_KEY_PREFIX));
}

function localStorageKeys(): string[] {
  return Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? "");
}

const singleModel: ModelsResponse = {
  models: [{ id: "model-x", name: "Model X" }],
  defaultModel: "model-x",
  fallbackModel: null,
  recommendedModel: null,
};

const suggested: SuggestedProfile = {
  skills: ["React", "TypeScript"],
  experienceLevel: "Senior",
  targetRoles: ["Frontend"],
  location: "Berlin",
};

function renderApp() {
  return render(
    <LangProvider>
      <App />
    </LangProvider>
  );
}

async function uploadToModelSelection() {
  fireEvent.click(screen.getByRole("tab", { name: "Lebenslauf hochladen" }));
  const file = new File([CV_TEXT], "cv.pdf", { type: "application/pdf" });
  fireEvent.change(document.querySelector('input[type="file"]') as HTMLInputElement, {
    target: { files: [file] },
  });
  await screen.findByText("CV-Verarbeitung erlauben?");
  fireEvent.click(
    screen.getByRole("checkbox", {
      name: "Ich stimme der Verarbeitung meiner CV-Daten wie beschrieben zu.",
    })
  );
  fireEvent.click(screen.getByRole("button", { name: "Verarbeitung erlauben" }));
  await waitFor(() => expect(document.querySelector(".cv-anonymization-choice")).toBeTruthy());
  fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
  await waitFor(() => expect(document.getElementById("cv-model-selection-title")).toBeTruthy());
}

function dispatchMobileLifecycle() {
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
  document.dispatchEvent(new Event("visibilitychange"));
  window.dispatchEvent(new Event("blur"));
  window.dispatchEvent(new Event("pagehide"));
  window.dispatchEvent(new Event("freeze"));
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  window.dispatchEvent(new Event("resume"));
  const pageShow = new Event("pageshow");
  Object.defineProperty(pageShow, "persisted", { value: true });
  window.dispatchEvent(pageShow);
  window.dispatchEvent(new Event("focus"));
  document.dispatchEvent(new Event("visibilitychange"));
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function savedSearchProfileHash(): Promise<string> {
  const normalized = anonymizeText(CV_TEXT).replace(/\s+/g, " ").trim();
  return sha256Hex(normalized);
}

async function confirmProfileAndReturnToDocumentList() {
  const card = document.querySelector(".cv-processing-card") as HTMLElement;
  fireEvent.click(
    Array.from(card.querySelectorAll("button")).find((button) =>
      button.textContent?.includes("Speichern")
    ) as HTMLButtonElement
  );
  await waitFor(() => expect(document.getElementById("cv-goal-execution-title")).toBeTruthy());
  fireEvent.click(screen.getByRole("button", { name: "Zurück zum Profil" }));
  await waitFor(() => expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy());
  fireEvent.click(screen.getByRole("button", { name: "Zurück zum Bearbeiten" }));
  await screen.findByText("Deine Lebensläufe");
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
  vi.mocked(createProfile).mockReset().mockResolvedValue(suggested);
  vi.mocked(analyzeATS).mockReset();
  Object.defineProperty(window, "scrollTo", { value: vi.fn(), configurable: true });
  globalThis.fetch = vi.fn(() => new Promise<Response>(() => undefined));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  Object.defineProperty(window, "opener", { configurable: true, value: null });
  sessionStorage.clear();
  localStorage.clear();
  resetCvProfileLists();
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
});

describe("SESSION_CONTINUITY_CONTRACT", () => {
  it("background/foreground, freeze/resume and pagehide/pageshow keep valid CV state and never trigger a second AI call", async () => {
    renderApp();
    await uploadToModelSelection();
    fireEvent.click(screen.getByRole("button", { name: "Verarbeiten" }));
    await waitFor(() => expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy());
    expect(vi.mocked(createProfile)).toHaveBeenCalledTimes(1);

    const sessionSnapshot = JSON.stringify(Object.entries(sessionStorage));
    expect(sessionSnapshot).not.toContain(CV_TEXT);
    expect(localStorageKeys().filter((key) => key.startsWith("mj-cv-lists:"))).toEqual([]);
    expect(JSON.stringify(Object.entries(localStorage))).not.toContain(CV_TEXT);

    act(() => dispatchMobileLifecycle());

    expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy();
    expect(vi.mocked(createProfile)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetchJobs)).not.toHaveBeenCalled();
    expect(vi.mocked(fetchMatches)).not.toHaveBeenCalled();
  });

  it("prevents duplicate /api/profile AI calls from a rapid double activation", async () => {
    renderApp();
    await uploadToModelSelection();
    const processButton = screen.getByRole("button", { name: "Verarbeiten" });
    await act(async () => {
      processButton.click();
      processButton.click();
    });
    await waitFor(() => expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy());
    expect(vi.mocked(createProfile)).toHaveBeenCalledTimes(1);
  });

  it("restores approved derived recovery data on reload without reprocessing the CV or any extra AI call", async () => {
    writeCareerContextSession("anonymous", {
      ...createCareerContext({ documentId: "reload-check", asOf: "2026-12-15" }),
      sources: [{ id: "src-user", type: "user_statement", label: "Synthetic", synthetic: true, sensitivity: "personal" }],
      facts: [{
        id: "fact-1",
        category: "skill",
        statement: "TypeScript",
        evidenceStatus: "self_reported",
        sourceIds: ["src-user"],
        reviewStatus: "pending_user_review",
        synthetic: true,
      }],
    } as never);
    setDemoMode(true);

    const first = renderApp();
    await uploadToModelSelection();
    fireEvent.click(screen.getByRole("button", { name: "Verarbeiten" }));
    await waitFor(() => expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy());
    expect(vi.mocked(createProfile)).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(readSessionRecovery(null)?.data.documents).toHaveLength(1));
    const stored = readSessionRecovery(null);
    expect(stored?.data.documents[0]).toMatchObject({ name: "cv.pdf" });
    const rawRecovery = sessionStorage.getItem(sessionRecoveryKey(null) ?? "") ?? "";
    expect(rawRecovery).not.toContain(CV_TEXT);
    expect(rawRecovery).not.toContain('"letterText"');
    expect(rawRecovery).not.toContain('"file"');
    expect(rawRecovery).not.toContain('"access_token"');
    expect(localStorageKeys().filter((key) => key.startsWith("mj-cv-lists:"))).toEqual([]);
    expect(JSON.stringify(Object.entries(localStorage))).not.toContain(CV_TEXT);
    first.unmount();

    // Simulate mobile page discard/reload: module memory is gone, tab sessionStorage remains.
    resetCvProfileLists();
    __resetModelsCacheForTests();
    renderApp();

    await waitFor(() => expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy());
    expect(vi.mocked(createProfile)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetchJobs)).not.toHaveBeenCalled();
    expect(vi.mocked(fetchMatches)).not.toHaveBeenCalled();
    expect(readCareerContextSession("anonymous")?.facts[0]?.statement).toBe("TypeScript");
    expect(isDemoMode()).toBe(true);
    // Absolute TTL survives the reload and is never extended.
    const restored = readSessionRecovery(null);
    expect(restored?.createdAt).toBe(stored?.createdAt);
    expect(restored?.expiresAt).toBe(stored?.expiresAt);
  });

  it("discards an expired recovery payload on reload instead of restoring or extending it", async () => {
    const expiredAt = Date.now() - SESSION_RECOVERY_TTL_MS - 60_000;
    expect(saveSessionRecovery(null, recoveryData(), expiredAt)).toBe(true);
    expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).not.toBeNull();
    renderApp();
    await waitFor(() => expect(readSessionRecovery(null)).toBeNull());
    expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).toBeNull();
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
    expect(vi.mocked(createProfile)).not.toHaveBeenCalled();
  });

  it("reload restores named derived search profiles without an /api/profile or job AI call", async () => {
    const view = renderApp();
    await uploadToModelSelection();
    fireEvent.click(screen.getByRole("button", { name: "Verarbeiten" }));
    await waitFor(() => expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy());
    await confirmProfileAndReturnToDocumentList();
    const hash = await savedSearchProfileHash();
    expect(readCvProfileLists(hash).searchProfiles).toHaveLength(1);
    await waitFor(() =>
      expect(readSessionRecovery(null)?.data.cvBuckets[hash]?.searchProfiles).toHaveLength(1)
    );
    const stored = readSessionRecovery(null);
    view.unmount();

    resetCvProfileLists();
    __resetModelsCacheForTests();
    renderApp();
    await waitFor(() => expect(readCvProfileLists(hash).searchProfiles).toHaveLength(1));
    expect(readCvProfileLists(hash).searchProfiles[0].name).toContain("Frontend");
    expect(vi.mocked(createProfile)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetchJobs)).not.toHaveBeenCalled();
    expect(vi.mocked(fetchMatches)).not.toHaveBeenCalled();
    expect(readSessionRecovery(null)?.createdAt).toBe(stored?.createdAt);
    expect(readSessionRecovery(null)?.expiresAt).toBe(stored?.expiresAt);
  });

  it("discards corrupt recovery payloads fail-safe on app start", async () => {
    sessionStorage.setItem(sessionRecoveryKey(null) ?? "", "{corrupt");
    renderApp();
    await waitFor(() => expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).toBeNull());
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
    expect(vi.mocked(createProfile)).not.toHaveBeenCalled();
  });

  it("does not restore copied recovery data in an opener/duplicated tab context", async () => {
    saveSessionRecovery(null, recoveryData(), Date.now());
    expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).not.toBeNull();
    Object.defineProperty(window, "opener", { configurable: true, value: {} });
    renderApp();
    await waitFor(() => expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).toBeNull());
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
    expect(vi.mocked(createProfile)).not.toHaveBeenCalled();
  });

  it("restored recovery buckets never outlive the record expiry (min-expiry cap)", async () => {
    const base = Date.now();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(base);
    const data = recoveryData({
      cvBuckets: {
        "hash-1": {
          ...recoveryData().cvBuckets["hash-1"],
          expiresAt: base + SESSION_RECOVERY_TTL_MS * 2,
        },
      },
    });
    sessionStorage.setItem(
      sessionRecoveryKey(null) ?? "",
      JSON.stringify({
        schemaVersion: 1,
        createdAt: base,
        expiresAt: base + SESSION_RECOVERY_TTL_MS,
        identityKey: "guest",
        data,
      })
    );
    renderApp();
    await waitFor(() => expect(readCvProfileLists("hash-1").searchProfiles).toHaveLength(1));
    vi.setSystemTime(base + SESSION_RECOVERY_TTL_MS + 1);
    expect(readCvProfileLists("hash-1").searchProfiles).toEqual([]);
  });

  it("M6: filters restored selection IDs against the restored search/ATS lists", async () => {
    const now = Date.now();
    const buckets = {
      "hash-1": {
        expiresAt: now + SESSION_RECOVERY_TTL_MS,
        searchProfiles: [
          { id: "sp-1", name: "Frontend", savedAt: 1000, profile: sampleProfile },
        ],
        atsProfiles: [
          {
            id: "ats-1",
            name: "ATS",
            savedAt: 1000,
            targetRoles: ["Frontend"],
            skills: ["React"],
            searchProfileId: "sp-1",
          },
        ],
      },
    };
    saveSessionRecovery(
      null,
      recoveryData({
        suggestedProfile: null,
        selectedSavedSearchId: "dangling-search",
        activeAtsEntryId: "dangling-ats",
        cvBuckets: buckets,
      }),
      now
    );
    const first = renderApp();
    await waitFor(() => expect(readCvProfileLists("hash-1").searchProfiles).toHaveLength(1));
    const searchSelect = document.getElementById("cv-saved-search-profile") as HTMLSelectElement | null;
    expect(searchSelect).not.toBeNull();
    expect(searchSelect?.value).toBe("");
    expect(document.getElementById("cv-saved-ats-profile")).toBeNull();
    first.unmount();

    resetCvProfileLists();
    sessionStorage.clear();
    saveSessionRecovery(
      null,
      recoveryData({
        suggestedProfile: null,
        selectedSavedSearchId: "sp-1",
        activeAtsEntryId: "ats-1",
        cvBuckets: buckets,
      }),
      Date.now()
    );
    renderApp();
    await waitFor(() => expect(document.getElementById("cv-saved-search-profile")).not.toBeNull());
    expect((document.getElementById("cv-saved-search-profile") as HTMLSelectElement).value).toBe("sp-1");
    await waitFor(() => expect(document.getElementById("cv-saved-ats-profile")).not.toBeNull());
    expect((document.getElementById("cv-saved-ats-profile") as HTMLSelectElement).value).toBe("ats-1");
    cleanup();

    // A selection pointing into an expired bucket is dropped as well.
    resetCvProfileLists();
    sessionStorage.clear();
    const expiredNow = Date.now();
    sessionStorage.setItem(
      sessionRecoveryKey(null) ?? "",
      JSON.stringify({
        schemaVersion: 1,
        createdAt: expiredNow,
        expiresAt: expiredNow + SESSION_RECOVERY_TTL_MS,
        identityKey: "guest",
        data: recoveryData({
          suggestedProfile: null,
          selectedSavedSearchId: "sp-1",
          activeAtsEntryId: "ats-1",
          cvBuckets: {
            "hash-1": {
              ...buckets["hash-1"],
              expiresAt: expiredNow - 1,
            },
          },
        }),
      })
    );
    renderApp();
    await waitFor(() => expect(readCvProfileLists("hash-1").searchProfiles).toEqual([]));
    expect(document.getElementById("cv-saved-search-profile")).toBeNull();
    expect(document.getElementById("cv-saved-ats-profile")).toBeNull();
  });

  it("recovered CV metadata cannot be reprocessed without re-uploading the PDF", async () => {
    saveSessionRecovery(
      null,
      recoveryData({
        suggestedProfile: null,
        cvBuckets: {},
      }),
      Date.now()
    );
    renderApp();
    await screen.findByText("cv.pdf");
    fireEvent.click(screen.getByRole("button", { name: "Ausgewählte CVs verarbeiten" }));
    fireEvent.click(await screen.findByRole("button", { name: "Weiter" }));
    await waitFor(() => expect(document.getElementById("cv-model-selection-title")).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: "Verarbeiten" }));
    expect(await screen.findAllByText(/PDF selbst wird nie gespeichert/)).not.toHaveLength(0);
    expect(vi.mocked(createProfile)).not.toHaveBeenCalled();
  });

  it("revalidates server consent before restoring or displaying consent-gated recovery data", async () => {
    vi.stubEnv("VITE_RIS_CV_STORAGE_ENABLED", "true");
    authState.current = {
      isAuthenticated: true,
      user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };

    // Pending consent fetch: nothing consent-gated is restored or displayed,
    // and the stored record is not overwritten/removed while undecided.
    globalThis.fetch = vi.fn(() => new Promise<Response>(() => undefined));
    saveSessionRecovery(USER_A_KEY, recoveryData(), Date.now());
    const pending = renderApp();
    await act(async () => {
      await Promise.resolve();
    });
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
    expect(screen.queryByText("cv.pdf")).toBeNull();
    expect(readCvProfileLists("hash-1").searchProfiles).toEqual([]);
    expect(sessionStorage.getItem(sessionRecoveryKey(USER_A_KEY) ?? "")).not.toBeNull();
    pending.unmount();
    cleanup();
    resetCvProfileLists();
    sessionStorage.clear();

    // Consent fetch failure: unknown consent prunes the CV slice fail-safe.
    globalThis.fetch = vi.fn(async () => {
      throw new Error("consent endpoint unavailable");
    });
    saveSessionRecovery(
      USER_A_KEY,
      recoveryData({
        manualProfiles: [
          {
            id: "manual-1",
            schemaVersion: 1,
            name: "Manual",
            origin: "manual",
            searchConfig: sampleProfile,
            matchingPreferences: { requiredSkills: [], preferredSkills: [], excludedTerms: [] },
            createdAt: "2026-12-15T10:00:00.000Z",
            updatedAt: "2026-12-15T10:00:00.000Z",
          },
        ],
      }),
      Date.now()
    );
    renderApp();
    await waitFor(() =>
      expect(readSessionRecovery(USER_A_KEY)?.data.documents ?? []).toEqual([])
    );
    expect(readCvProfileLists("hash-1").searchProfiles).toEqual([]);
    expect(screen.queryByText("cv.pdf")).toBeNull();
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
    expect(readSessionRecovery(USER_A_KEY)?.data.manualProfiles).toHaveLength(1);
    cleanup();
    resetCvProfileLists();
    sessionStorage.clear();

    // Already withdrawn consent at reload: matching slice is purged, not restored.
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
    saveSessionRecovery(USER_A_KEY, recoveryData(), Date.now());
    renderApp();
    await waitFor(() => expect(readSessionRecovery(USER_A_KEY)).toBeNull());
    expect(readCvProfileLists("hash-1").searchProfiles).toEqual([]);
    expect(screen.queryByText("cv.pdf")).toBeNull();
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
  });

  it("F2: NOT_GRANTED cv-storage consent on restore prunes only the CV slice", async () => {
    vi.stubEnv("VITE_RIS_CV_STORAGE_ENABLED", "true");
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("/api/ris/cv-consents")) {
        return jsonResponse(200, cvConsentState("NOT_GRANTED"));
      }
      if (url.includes("/api/ris/cvs?")) {
        return jsonResponse(200, { items: [], nextCursor: null });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    authState.current = {
      isAuthenticated: true,
      user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };
    const now = Date.now();
    saveSessionRecovery(
      USER_A_KEY,
      recoveryData({ manualProfiles: [manualProfileFixture()] }),
      now
    );
    renderApp();
    await waitFor(() =>
      expect(readSessionRecovery(USER_A_KEY)?.data.documents ?? []).toEqual([])
    );
    const record = readSessionRecovery(USER_A_KEY);
    expect(record?.createdAt).toBe(now);
    expect(record?.expiresAt).toBe(now + SESSION_RECOVERY_TTL_MS);
    expect(record?.data.cvBuckets).toEqual({});
    expect(record?.data.cvProfile).toBeNull();
    expect(record?.data.suggestedProfile).toBeNull();
    expect(record?.data.manualProfiles).toHaveLength(1);
    expect(readCvProfileLists("hash-1").searchProfiles).toEqual([]);
    expect(screen.queryByText("cv.pdf")).toBeNull();
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
  });

  it("F2: NOT_GRANTED search-profile-storage consent on restore prunes only the profile slice", async () => {
    vi.stubEnv("VITE_RIS_SEARCH_PROFILE_STORAGE_ENABLED", "true");
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("/api/ris/search-profile-consents")) {
        return jsonResponse(200, searchConsentState("NOT_GRANTED"));
      }
      if (url.startsWith("/api/ris/search-profiles?")) {
        return jsonResponse(200, { items: [], nextCursor: null });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    authState.current = {
      isAuthenticated: true,
      user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };
    const now = Date.now();
    saveSessionRecovery(USER_A_KEY, recoveryData(), now);
    renderApp();
    await waitFor(() =>
      expect(readSessionRecovery(USER_A_KEY)?.data.cvBuckets ?? {}).toEqual({})
    );
    const record = readSessionRecovery(USER_A_KEY);
    expect(record?.createdAt).toBe(now);
    expect(record?.expiresAt).toBe(now + SESSION_RECOVERY_TTL_MS);
    expect(record?.data.manualProfiles).toEqual([]);
    expect(record?.data.cvProfile).toBeNull();
    expect(record?.data.selectedSavedSearchId).toBeNull();
    expect(record?.data.documents).toHaveLength(1);
    expect(record?.data.suggestedProfile).not.toBeNull();
    expect(readCvProfileLists("hash-1").searchProfiles).toEqual([]);
  });
});

describe("CV_PROFILE_LIFECYCLE_CONTRACT", () => {
  it("single-CV deletion clears its named search profiles and derived workflow state", async () => {
    renderApp();
    await uploadToModelSelection();
    fireEvent.click(screen.getByRole("button", { name: "Verarbeiten" }));
    await waitFor(() => expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy());
    await confirmProfileAndReturnToDocumentList();
    const hash = await savedSearchProfileHash();
    expect(readCvProfileLists(hash).searchProfiles).toHaveLength(1);

    await waitFor(() =>
      expect(readSessionRecovery(null)?.data.cvBuckets[hash]?.searchProfiles).toHaveLength(1)
    );
    fireEvent.click(document.querySelector(".cv-document-list__remove") as HTMLButtonElement);
    await waitFor(() => expect(screen.queryByText("cv.pdf")).toBeNull());
    expect(readCvProfileLists(hash).searchProfiles).toEqual([]);
    expect(readCvProfileLists(hash).atsProfiles).toEqual([]);
    await waitFor(() => {
      const record = readSessionRecovery(null);
      expect(record?.data.documents ?? []).toEqual([]);
      expect(record?.data.cvBuckets ?? {}).toEqual({});
    });
  });

  it("explicit 'CV-Daten entfernen' clears documents, named profile buckets and recovery data", async () => {
    renderApp();
    await uploadToModelSelection();
    fireEvent.click(screen.getByRole("button", { name: "Verarbeiten" }));
    await waitFor(() => expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy());
    await confirmProfileAndReturnToDocumentList();
    const hash = await savedSearchProfileHash();
    expect(readCvProfileLists(hash).searchProfiles).toHaveLength(1);
    await waitFor(() => expect(readSessionRecovery(null)?.data.documents).toHaveLength(1));

    fireEvent.click(screen.getByRole("button", { name: "CV-Daten entfernen" }));
    await screen.findByRole("alertdialog", { name: "CV-Daten entfernen" });
    fireEvent.click(screen.getByRole("button", { name: "Aus dieser Sitzung entfernen" }));
    await waitFor(() => expect(document.querySelector(".cv-dropzone")).toBeTruthy());
    expect(readCvProfileLists(hash).searchProfiles).toEqual([]);
    expect(deleteCvProfileBucket(hash)).toBe(false);
    await waitFor(() => expect(readSessionRecovery(null)).toBeNull());
  });

  it("CV storage consent withdrawal purges CV recovery and caches and invalidates a stale in-flight profile creation", async () => {
    vi.stubEnv("VITE_RIS_CV_STORAGE_ENABLED", "true");
    let cvConsentStatus: "GRANTED" | "WITHDRAWN" = "GRANTED";
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      const method = String(init.method ?? "GET").toUpperCase();
      if (url.startsWith("/api/ris/cv-consents")) {
        return jsonResponse(200, cvConsentState(cvConsentStatus));
      }
      if (url.includes("/api/ris/cvs?") && method === "GET") {
        return jsonResponse(200, { items: [], nextCursor: null });
      }
      throw new Error(`unexpected fetch ${method} ${url}`);
    });
    authState.current = {
      isAuthenticated: true,
      user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };
    let resolveProfile!: (value: SuggestedProfile) => void;
    vi.mocked(createProfile).mockImplementation(
      () => new Promise<SuggestedProfile>((resolve) => { resolveProfile = resolve; })
    );
    renderApp();
    await uploadToModelSelection();
    fireEvent.click(screen.getByRole("button", { name: "Verarbeiten" }));
    await waitFor(() => expect(vi.mocked(createProfile)).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(readSessionRecovery(USER_A_KEY)?.data.documents[0]?.hash).toBeTruthy()
    );
    const hash = readSessionRecovery(USER_A_KEY)?.data.documents[0]?.hash ?? "";
    saveCvSearchProfile(hash, "Frontend", sampleProfile);
    await waitFor(() =>
      expect(readSessionRecovery(USER_A_KEY)?.data.cvBuckets[hash]?.searchProfiles).toHaveLength(1)
    );

    cvConsentStatus = "WITHDRAWN";
    act(() => {
      window.dispatchEvent(new CustomEvent("mj:consent-changed"));
    });
    await waitFor(() => expect(readSessionRecovery(USER_A_KEY)).toBeNull());
    expect(readCvProfileLists(hash).searchProfiles).toEqual([]);
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();

    await act(async () => {
      resolveProfile(suggested);
      await Promise.resolve();
    });
    expect(vi.mocked(createProfile)).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
    expect(readSessionRecovery(USER_A_KEY)).toBeNull();
    expect(readCvProfileLists(hash).searchProfiles).toEqual([]);
  });

  it("search-profile-storage consent withdrawal purges only the profile slice and keeps CV metadata", async () => {
    vi.stubEnv("VITE_RIS_SEARCH_PROFILE_STORAGE_ENABLED", "true");
    let searchConsentStatus: "GRANTED" | "WITHDRAWN" = "GRANTED";
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("/api/ris/search-profile-consents")) {
        return jsonResponse(200, searchConsentState(searchConsentStatus));
      }
      if (url.startsWith("/api/ris/search-profiles?")) {
        return jsonResponse(200, { items: [], nextCursor: null });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    authState.current = {
      isAuthenticated: true,
      user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };
    const now = Date.now();
    saveSessionRecovery(
      USER_A_KEY,
      recoveryData({
        selectedSavedSearchId: "sp-1",
        manualProfiles: [
          {
            id: "manual-1",
            schemaVersion: 1,
            name: "Manual",
            origin: "manual",
            searchConfig: sampleProfile,
            matchingPreferences: { requiredSkills: [], preferredSkills: [], excludedTerms: [] },
            createdAt: "2026-12-15T10:00:00.000Z",
            updatedAt: "2026-12-15T10:00:00.000Z",
          },
        ],
      }),
      now
    );
    renderApp();
    await waitFor(() => expect(readCvProfileLists("hash-1").searchProfiles).toHaveLength(1));
    expect(readSessionRecovery(USER_A_KEY)?.data.manualProfiles).toHaveLength(1);

    searchConsentStatus = "WITHDRAWN";
    act(() => {
      window.dispatchEvent(new CustomEvent("mj:consent-changed"));
    });
    await waitFor(() =>
      expect(readSessionRecovery(USER_A_KEY)?.data.cvBuckets).toEqual({})
    );
    const record = readSessionRecovery(USER_A_KEY);
    expect(record?.createdAt).toBe(now);
    expect(record?.expiresAt).toBe(now + SESSION_RECOVERY_TTL_MS);
    expect(record?.data.manualProfiles).toEqual([]);
    expect(record?.data.cvProfile).toBeNull();
    expect(record?.data.selectedSavedSearchId).toBeNull();
    expect(record?.data.documents).toHaveLength(1);
    expect(record?.data.suggestedProfile).not.toBeNull();
    expect(readCvProfileLists("hash-1").searchProfiles).toEqual([]);
  });

  it("explicit search-profile consent withdrawal purges the profile recovery slice and invokes the app callback", async () => {
    vi.stubEnv("VITE_RIS_SEARCH_PROFILE_STORAGE_ENABLED", "true");
    let consentStatus: "GRANTED" | "WITHDRAWN" = "GRANTED";
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      if (url.startsWith("/api/ris/search-profile-consents")) {
        if (url.includes("action=withdraw")) {
          consentStatus = "WITHDRAWN";
          return jsonResponse(200, { consent: searchConsentState("WITHDRAWN").consent });
        }
        return jsonResponse(200, searchConsentState(consentStatus));
      }
      if (url.startsWith("/api/ris/search-profiles?")) {
        return jsonResponse(200, { items: [], nextCursor: null });
      }
      throw new Error(`unexpected fetch ${String(init.method ?? "GET")} ${url}`);
    });
    const now = Date.now();
    saveSessionRecovery(
      null,
      recoveryData({
        manualProfiles: [
          {
            id: "manual-1",
            schemaVersion: 1,
            name: "Manual",
            origin: "manual",
            searchConfig: sampleProfile,
            matchingPreferences: { requiredSkills: [], preferredSkills: [], excludedTerms: [] },
            createdAt: "2026-12-15T10:00:00.000Z",
            updatedAt: "2026-12-15T10:00:00.000Z",
          },
        ],
      }),
      now
    );
    const onConsentWithdrawn = vi.fn();
    const { result, unmount } = renderHook(() =>
      usePersistentSearchProfiles("token", true, { onConsentWithdrawn })
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.withdrawConsent();
    });
    expect(onConsentWithdrawn).toHaveBeenCalledTimes(1);
    const record = readSessionRecovery(null, now + 1);
    expect(record?.createdAt).toBe(now);
    expect(record?.expiresAt).toBe(now + SESSION_RECOVERY_TTL_MS);
    expect(record?.data.cvBuckets).toEqual({});
    expect(record?.data.manualProfiles).toEqual([]);
    expect(record?.data.documents).toHaveLength(1);
    unmount();
    sessionStorage.clear();
  });

  it("F1: cross-tab consent-changed event purges an already-WITHDRAWN cv-storage tab immediately", async () => {
    vi.stubEnv("VITE_RIS_CV_STORAGE_ENABLED", "true");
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
    authState.current = {
      isAuthenticated: true,
      user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };
    renderApp();
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledTimes(2));
    await act(async () => {
      await Promise.resolve();
    });
    saveSessionRecovery(USER_A_KEY, recoveryData(), Date.now());
    expect(readSessionRecovery(USER_A_KEY)).not.toBeNull();

    act(() => {
      window.dispatchEvent(new CustomEvent("mj:consent-changed"));
    });
    await waitFor(() => expect(readSessionRecovery(USER_A_KEY)).toBeNull());
    expect(recoveryKeys()).toEqual([]);
  });

  it("F1: cross-tab consent-changed event purges an already-WITHDRAWN search-profile-storage tab immediately", async () => {
    vi.stubEnv("VITE_RIS_SEARCH_PROFILE_STORAGE_ENABLED", "true");
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("/api/ris/search-profile-consents")) {
        return jsonResponse(200, searchConsentState("WITHDRAWN"));
      }
      if (url.startsWith("/api/ris/search-profiles?")) {
        return jsonResponse(200, { items: [], nextCursor: null });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    authState.current = {
      isAuthenticated: true,
      user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };
    saveSessionRecovery(
      USER_A_KEY,
      recoveryData({ manualProfiles: [manualProfileFixture()] }),
      Date.now()
    );
    renderApp();
    await waitFor(() =>
      expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy()
    );
    await waitFor(() =>
      expect(readSessionRecovery(USER_A_KEY)?.data.manualProfiles ?? []).toEqual([])
    );
    // Re-inject a profile slice after the initial restore, then prove the
    // cross-tab event purges that slice immediately while keeping CV metadata.
    saveSessionRecovery(
      USER_A_KEY,
      recoveryData({ manualProfiles: [manualProfileFixture()] }),
      Date.now()
    );
    expect(readSessionRecovery(USER_A_KEY)?.data.manualProfiles).toHaveLength(1);

    act(() => {
      window.dispatchEvent(new CustomEvent("mj:consent-changed"));
    });
    await waitFor(() =>
      expect(readSessionRecovery(USER_A_KEY)?.data.manualProfiles ?? []).toEqual([])
    );
    const record = readSessionRecovery(USER_A_KEY);
    expect(record?.data.cvBuckets).toEqual({});
    expect(record?.data.documents).toHaveLength(1);
  });

  it("F6: restore commit skip does not swallow the next legitimate persistence write", async () => {
    vi.stubEnv("VITE_RIS_CV_STORAGE_ENABLED", "true");
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("/api/ris/cv-consents")) {
        return jsonResponse(200, cvConsentState("GRANTED"));
      }
      if (url.includes("/api/ris/cvs?")) {
        return jsonResponse(200, { items: [], nextCursor: null });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    authState.current = {
      isAuthenticated: true,
      user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };
    const now = Date.now();
    const rawRecord = {
      schemaVersion: 1,
      createdAt: now,
      expiresAt: now + SESSION_RECOVERY_TTL_MS,
      identityKey: USER_A_KEY,
      data: recoveryData({
        cvBuckets: {
          "hash-expired": { expiresAt: now - 1, searchProfiles: [], atsProfiles: [] },
        },
      }),
    };
    sessionStorage.setItem(sessionRecoveryKey(USER_A_KEY) ?? "", JSON.stringify(rawRecord));
    renderApp();
    await waitFor(() =>
      expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy()
    );
    await waitFor(() =>
      expect(readSessionRecovery(USER_A_KEY)?.data.cvBuckets).toEqual({})
    );
    expect(readSessionRecovery(USER_A_KEY)?.data.documents).toHaveLength(1);
  });
});

describe("AUTH_IDENTITY_ISOLATION_CONTRACT", () => {
  it("identity change clears in-memory CV profile lists and workflow state", async () => {
    authState.current = {
      isAuthenticated: true,
      user: { profile: { sub: "user-a", iss: "https://issuer.example.invalid" } },
    };
    const view = renderApp();
    await uploadToModelSelection();
    fireEvent.click(screen.getByRole("button", { name: "Verarbeiten" }));
    await waitFor(() => expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy());
    await confirmProfileAndReturnToDocumentList();
    const hash = await savedSearchProfileHash();
    expect(readCvProfileLists(hash).searchProfiles).toHaveLength(1);
    await waitFor(() => expect(readSessionRecovery(USER_A_KEY)?.data.documents).toHaveLength(1));

    authState.current = {
      isAuthenticated: true,
      user: { profile: { sub: "user-b", iss: AUTH_ISSUER } },
    };
    view.rerender(
      <LangProvider>
        <App />
      </LangProvider>
    );

    await waitFor(() => expect(document.querySelector(".cv-document-list")).toBeNull());
    expect(readCvProfileLists(hash).searchProfiles).toEqual([]);
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
    await waitFor(() => expect(recoveryKeys()).toEqual([]));
    expect(readSessionRecovery(USER_A_KEY)).toBeNull();
    expect(readSessionRecovery(USER_B_KEY)).toBeNull();
  });

  it("separates guest and account recovery with no guest-to-account carry-over or foreign restore", async () => {
    saveSessionRecovery(null, recoveryData(), Date.now());
    authState.current = {
      isAuthenticated: true,
      user: { profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };
    const accountView = renderApp();
    await waitFor(() =>
      expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).toBeNull()
    );
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
    expect(vi.mocked(createProfile)).not.toHaveBeenCalled();
    accountView.unmount();

    sessionStorage.clear();
    saveSessionRecovery(USER_A_KEY, recoveryData(), Date.now());
    authState.current = { isAuthenticated: false, user: undefined };
    const guestView = renderApp();
    await waitFor(() =>
      expect(sessionStorage.getItem(sessionRecoveryKey(USER_A_KEY) ?? "")).toBeNull()
    );
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
    expect(vi.mocked(createProfile)).not.toHaveBeenCalled();
    guestView.unmount();

    saveSessionRecovery(USER_A_KEY, recoveryData(), Date.now());
    authState.current = {
      isAuthenticated: true,
      user: { profile: { sub: "user-b", iss: AUTH_ISSUER } },
    };
    renderApp();
    await waitFor(() =>
      expect(sessionStorage.getItem(sessionRecoveryKey(USER_A_KEY) ?? "")).toBeNull()
    );
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
    expect(vi.mocked(createProfile)).not.toHaveBeenCalled();
  });

  it("renders the session recovery transparency notice on the privacy route", async () => {
    window.history.pushState({}, "", "/datenschutz");
    renderApp();
    expect(await screen.findByText(/Sitzungswiederherstellung:/)).toBeInTheDocument();
  });

  it("F5: verification completing after auth:unverified re-arms restore and revalidates", async () => {
    authState.current = {
      isAuthenticated: true,
      isLoading: false,
      user: { profile: { iss: AUTH_ISSUER } },
    };
    const view = renderApp();
    await waitFor(() => expect(recoveryKeys()).toEqual([]));
    saveSessionRecovery(
      USER_A_KEY,
      recoveryData({ selectedSavedSearchId: null, activeAtsEntryId: null }),
      Date.now()
    );
    expect(readSessionRecovery(USER_A_KEY)).not.toBeNull();

    authState.current = {
      isAuthenticated: true,
      isLoading: false,
      user: { access_token: "token", profile: { sub: "user-a", iss: AUTH_ISSUER } },
    };
    view.rerender(
      <LangProvider>
        <App />
      </LangProvider>
    );
    await waitFor(() =>
      expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy()
    );
    expect(readCvProfileLists("hash-1").searchProfiles).toHaveLength(1);
    expect(readSessionRecovery(USER_A_KEY)?.data.manualProfiles ?? []).toEqual([]);
    expect(vi.mocked(createProfile)).not.toHaveBeenCalled();
  });

  it("auth:unverified bootstrap clears every recovery key and restores nothing", async () => {
    saveSessionRecovery(null, recoveryData(), Date.now());
    saveSessionRecovery(USER_A_KEY, recoveryData(), Date.now());
    authState.current = {
      isAuthenticated: true,
      user: { access_token: "token", profile: { iss: AUTH_ISSUER } },
    };
    renderApp();
    await waitFor(() => expect(recoveryKeys()).toEqual([]));
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
    expect(screen.queryByText("cv.pdf")).toBeNull();
    expect(vi.mocked(createProfile)).not.toHaveBeenCalled();
  });
});
