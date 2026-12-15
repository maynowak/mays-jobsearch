import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LangProvider } from "./i18n";
import type { ModelsResponse, SuggestedProfile } from "./types";

const authState = vi.hoisted(() => ({
  current: {
    isAuthenticated: false,
    user: undefined,
  } as { isAuthenticated: boolean; user?: { profile?: { sub?: string; iss?: string } } },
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
import { deleteCvProfileBucket, readCvProfileLists, resetCvProfileLists } from "./lib/cvProfileStore";
import { isDemoMode, setDemoMode } from "./lib/demoMode";

const CV_TEXT = "React Developer with five years of experience in Berlin";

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
    expect(localStorage.getItem("mj-cv-lists:" + "x")).toBeNull();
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

  it("after a fresh App mount only approved session state survives; a lost CV is not silently auto-reprocessed", async () => {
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
    first.unmount();

    // Simulate mobile page discard/reload: module memory is gone, tab sessionStorage remains.
    resetCvProfileLists();
    __resetModelsCacheForTests();
    renderApp();

    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
    expect(vi.mocked(createProfile)).toHaveBeenCalledTimes(1);
    expect(readCareerContextSession("anonymous")?.facts[0]?.statement).toBe("TypeScript");
    expect(isDemoMode()).toBe(true);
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

    fireEvent.click(document.querySelector(".cv-document-list__remove") as HTMLButtonElement);
    await waitFor(() => expect(screen.queryByText("cv.pdf")).toBeNull());
    expect(readCvProfileLists(hash).searchProfiles).toEqual([]);
    expect(readCvProfileLists(hash).atsProfiles).toEqual([]);
  });

  it("explicit 'CV-Daten entfernen' clears documents and every named profile bucket", async () => {
    renderApp();
    await uploadToModelSelection();
    fireEvent.click(screen.getByRole("button", { name: "Verarbeiten" }));
    await waitFor(() => expect(document.querySelector(".cv-processing-card .cv-result")).toBeTruthy());
    await confirmProfileAndReturnToDocumentList();
    const hash = await savedSearchProfileHash();
    expect(readCvProfileLists(hash).searchProfiles).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "CV-Daten entfernen" }));
    await screen.findByRole("alertdialog", { name: "CV-Daten entfernen" });
    fireEvent.click(screen.getByRole("button", { name: "Aus dieser Sitzung entfernen" }));
    await waitFor(() => expect(document.querySelector(".cv-dropzone")).toBeTruthy());
    expect(readCvProfileLists(hash).searchProfiles).toEqual([]);
    expect(deleteCvProfileBucket(hash)).toBe(false);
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

    authState.current = {
      isAuthenticated: true,
      user: { profile: { sub: "user-b", iss: "https://issuer.example.invalid" } },
    };
    view.rerender(
      <LangProvider>
        <App />
      </LangProvider>
    );

    await waitFor(() => expect(document.querySelector(".cv-document-list")).toBeNull());
    expect(readCvProfileLists(hash).searchProfiles).toEqual([]);
    expect(document.querySelector(".cv-processing-card .cv-result")).toBeNull();
  });
});
