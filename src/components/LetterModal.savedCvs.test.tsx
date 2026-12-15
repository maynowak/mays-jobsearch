import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import LetterModal from "./LetterModal";
import { generateCoverLetter, isModelUnavailable, withModelFallback } from "../api";
import { extractPdfText } from "../lib/pdf";
import type { PersistentCv } from "../lib/cvStorageApi";
import type { Job, Profile } from "../types";

const authState = vi.hoisted(() => ({
  current: undefined as
    | {
        isAuthenticated?: boolean;
        user?: {
          access_token?: string;
          expired?: boolean;
          profile?: { sub?: string; iss?: string };
        } | null;
      }
    | undefined,
}));

vi.mock("react-oidc-context", () => ({
  useAuth: () => authState.current,
}));

vi.mock("../api", () => ({
  generateCoverLetter: vi.fn(),
  withModelFallback: vi.fn(),
  isFreeQuotaExceeded: vi.fn(() => false),
  isModelUnavailable: vi.fn(() => false),
}));

vi.mock("../lib/pdf", () => ({
  extractPdfText: vi.fn(async () => "Synthetic CV with React and TypeScript"),
}));

const job: Job = {
  slug: "saved-cvs-job",
  title: "Frontend Engineer",
  company_name: "Example GmbH",
  location: ["Berlin"],
  remote: true,
  tags: ["React"],
  url: "https://example.com/saved-cvs-job",
  source: ["arbeitnow"],
};

const profile: Profile = {
  skills: "React, TypeScript",
  targetRoles: ["Frontend Engineer"],
  city: "Berlin",
  radiusKm: 25,
  workModes: ["remote"],
  employmentTypes: ["full_time"],
};

const defaultProps: React.ComponentProps<typeof LetterModal> = {
  job,
  prepare: "",
  profile,
  model: "model-x",
  modelsState: "ready",
  models: [{ id: "model-x", name: "Model X" }],
  defaultModel: "model-x",
  availableModels: ["model-x"],
  recommendedModel: "model-x",
  cvDocuments: [],
  onClose: vi.fn(),
};

const PDF_BYTES = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55]);

function makeSavedCv(overrides: Partial<PersistentCv> = {}): PersistentCv {
  const now = "2026-12-15T10:00:00.000Z";
  return {
    cvId: "cv-1",
    filename: "Lebenslauf.pdf",
    contentType: "application/pdf",
    processingStatus: "ready",
    sizeBytes: PDF_BYTES.length,
    createdAt: now,
    updatedAt: now,
    version: 1,
    ...overrides,
  };
}

function signInAs(
  user: {
    access_token?: string;
    expired?: boolean;
    profile?: { sub?: string; iss?: string };
  } = {
    access_token: "token-a",
    expired: false,
    profile: { iss: "https://issuer.example.invalid", sub: "user-a" },
  }
) {
  authState.current = { isAuthenticated: true, user };
}

function jsonResponse(status: number, body: unknown): Response {
  return { ok: status < 400, status, json: async () => body } as unknown as Response;
}

function mockCvFetch(options: {
  items: PersistentCv[];
  downloadStatuses?: number[];
  onDocumentRequest?: (input: RequestInfo | URL, init?: RequestInit) => void;
}) {
  const downloadStatuses = [...(options.downloadStatuses ?? [])];
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.includes("/api/ris/cvs?") && url.includes("action=document")) {
      options.onDocumentRequest?.(input, init);
      const status = downloadStatuses.shift() ?? 200;
      if (status !== 200) {
        return jsonResponse(status === 401 ? 401 : 500, {
          error: status === 401 ? "unauthorized" : "cv_storage_request_failed",
        });
      }
      return jsonResponse(200, { downloadUrl: "https://s3.example/get/cv-1" });
    }
    if (url.includes("/api/ris/cvs?")) {
      return jsonResponse(200, { items: options.items, nextCursor: null });
    }
    if (url.startsWith("https://s3.example/get/")) {
      return {
        ok: true,
        status: 200,
        blob: async () => new Blob([PDF_BYTES], { type: "application/pdf" }),
      } as unknown as Response;
    }
    throw new Error(`unexpected fetch ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return { fetchMock, calls };
}

function renderModal(
  overrides: Partial<React.ComponentProps<typeof LetterModal>> = {},
  lang: "de" | "en" = "de"
) {
  try {
    localStorage.setItem("mj-lang", lang);
  } catch {
    /* ignore */
  }
  return render(
    <LangProvider>
      <LetterModal {...defaultProps} {...overrides} />
    </LangProvider>
  );
}

async function generateLetter() {
  fireEvent.click(screen.getByRole("button", { name: "Anschreiben generieren" }));
  return screen.findByRole("textbox", { name: "Bearbeitbares Anschreiben" });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("VITE_RIS_CV_STORAGE_ENABLED", "true");
  authState.current = undefined;
  try {
    localStorage.setItem("mj-lang", "de");
  } catch {
    /* ignore */
  }
  vi.mocked(extractPdfText).mockResolvedValue("Synthetic CV with React and TypeScript");
  vi.mocked(isModelUnavailable).mockReturnValue(false);
  vi.mocked(generateCoverLetter).mockResolvedValue({ letter: "Dear hiring team," });
  vi.mocked(withModelFallback).mockImplementation(async ({ initialModel, request }) => ({
    data: await request(initialModel ?? "model-x", 1),
    usedFallback: false,
    attempts: [],
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  authState.current = undefined;
  try {
    localStorage.clear();
  } catch {
    /* ignore */
  }
});

describe("JM-APPLICATION-DOCUMENT-HANDOFF-01: saved CV downloads in LetterModal", () => {
  it("shows saved CVs for authenticated users below the cover-letter actions with one button per CV", async () => {
    signInAs();
    const { calls } = mockCvFetch({
      items: [
        makeSavedCv({ cvId: "cv-1", filename: "Lebenslauf-A.pdf" }),
        makeSavedCv({ cvId: "cv-2", filename: "Lebenslauf-B.pdf" }),
      ],
    });

    renderModal({ isAuthenticated: true, onAdoptAsApplication: vi.fn() });
    const editor = await generateLetter();
    const heading = await screen.findByRole("heading", { name: "Ihre gespeicherten Lebensläufe" });
    expect(editor).toHaveValue("Dear hiring team,");

    const downloadLetter = screen.getByRole("button", { name: "Download .txt" });
    expect(
      downloadLetter.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    const section = screen.getByRole("region", { name: "Ihre gespeicherten Lebensläufe" });
    expect(within(section).getByText("Lebenslauf-A.pdf")).toBeInTheDocument();
    expect(within(section).getByText("Lebenslauf-B.pdf")).toBeInTheDocument();
    expect(within(section).getAllByRole("button", { name: "Herunterladen" })).toHaveLength(2);

    const listCall = calls.find(
      ({ url }) => url.includes("/api/ris/cvs?") && !url.includes("action=document")
    );
    expect(listCall?.init?.headers).toMatchObject({ Authorization: "Bearer token-a" });
  });

  it("keeps the cover-letter download and hides the CV section in guest mode without querying RIS", async () => {
    authState.current = { isAuthenticated: false, user: null };
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    renderModal({ isAuthenticated: false, onSignIn: vi.fn() });
    await generateLetter();

    expect(screen.getByRole("button", { name: "Download .txt" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Ihre gespeicherten Lebensläufe" })
    ).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("hides the section when no CVs are saved or the identity is unverified", async () => {
    signInAs();
    const { fetchMock } = mockCvFetch({ items: [] });
    const view = renderModal({ isAuthenticated: true, onAdoptAsApplication: vi.fn() });
    await generateLetter();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(
      screen.queryByRole("heading", { name: "Ihre gespeicherten Lebensläufe" })
    ).not.toBeInTheDocument();
    view.unmount();
    cleanup();
    vi.unstubAllGlobals();

    signInAs({ access_token: "token-a", profile: { sub: "user-a" } });
    const unverifiedFetch = vi.fn();
    vi.stubGlobal("fetch", unverifiedFetch);
    renderModal({ isAuthenticated: true, onAdoptAsApplication: vi.fn() });
    await generateLetter();
    expect(
      screen.queryByRole("heading", { name: "Ihre gespeicherten Lebensläufe" })
    ).not.toBeInTheDocument();
    expect(unverifiedFetch).not.toHaveBeenCalled();
  });

  it("downloads the unchanged file through the existing authorized routine without closing the popup", async () => {
    signInAs();
    const { fetchMock, calls } = mockCvFetch({
      items: [makeSavedCv({ cvId: "cv-1", filename: "Lebenslauf.pdf" })],
    });
    const createObjectURL = vi.fn((_blob: Blob) => "blob:saved-cv");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });
    const clicked: Array<{ download: string; href: string }> = [];
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        clicked.push({ download: this.download, href: this.href });
      });
    const onClose = vi.fn();

    renderModal({ isAuthenticated: true, onAdoptAsApplication: vi.fn(), onClose });
    const editor = await generateLetter();
    await screen.findByRole("heading", { name: "Ihre gespeicherten Lebensläufe" });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Herunterladen" }));
    await waitFor(() => expect(clickSpy).toHaveBeenCalledTimes(1));

    const downloadRequest = calls.find(({ url }) => url.includes("action=document"));
    expect(downloadRequest?.url).toContain("/api/ris/cvs?id=cv-1&action=document");
    expect(downloadRequest?.init).toMatchObject({ method: "GET" });
    expect(downloadRequest?.init?.headers).toMatchObject({ Authorization: "Bearer token-a" });

    const presignedRequest = calls.find(({ url }) => url.startsWith("https://s3.example/get/"));
    expect(presignedRequest?.init).toMatchObject({ cache: "no-store", credentials: "omit" });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(
      calls.filter(
        ({ url }) => url.includes("/api/ris/cvs?") && !url.includes("action=document")
      )
    ).toHaveLength(1);
    expect(generateCoverLetter).toHaveBeenCalledTimes(1);

    const savedFile = createObjectURL.mock.calls[0][0] as File;
    expect(savedFile.name).toBe("Lebenslauf.pdf");
    expect(new Uint8Array(await savedFile.arrayBuffer())).toEqual(PDF_BYTES);
    expect(clicked[0]).toMatchObject({
      download: "Lebenslauf.pdf",
      href: "blob:saved-cv",
    });
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:saved-cv");

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Bearbeitbares Anschreiben" })).toBe(editor);
    expect(editor).toHaveValue("Dear hiring team,");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("shows a targeted error with retry when a CV download fails", async () => {
    signInAs();
    const { calls } = mockCvFetch({
      items: [makeSavedCv()],
      downloadStatuses: [500],
    });
    const createObjectURL = vi.fn((_blob: Blob) => "blob:saved-cv");
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    renderModal({ isAuthenticated: true, onAdoptAsApplication: vi.fn() });
    await generateLetter();
    await screen.findByRole("heading", { name: "Ihre gespeicherten Lebensläufe" });

    fireEvent.click(screen.getByRole("button", { name: "Herunterladen" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Der Lebenslauf konnte nicht heruntergeladen werden. Bitte versuchen Sie es erneut."
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(clickSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    await waitFor(() => expect(clickSpy).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    expect(
      calls.filter(({ url }) => url.includes("action=document"))
    ).toHaveLength(2);
    expect(generateCoverLetter).toHaveBeenCalledTimes(1);
  });

  it("stops using stale CV references after authentication expires or the identity changes", async () => {
    signInAs();
    const first = mockCvFetch({
      items: [makeSavedCv({ cvId: "cv-a", filename: "CV-A.pdf" })],
    });
    const view = renderModal({ isAuthenticated: true, onAdoptAsApplication: vi.fn() });
    await generateLetter();
    await screen.findByRole("heading", { name: "Ihre gespeicherten Lebensläufe" });
    expect(screen.getByText("CV-A.pdf")).toBeInTheDocument();
    const callsBeforeExpiry = first.fetchMock.mock.calls.length;
    view.unmount();
    cleanup();
    vi.unstubAllGlobals();

    // Expired session: old document references must disappear and no new RIS query fires.
    authState.current = {
      isAuthenticated: false,
      user: {
        access_token: "token-a",
        expired: true,
        profile: { iss: "https://issuer.example.invalid", sub: "user-a" },
      },
    };
    const expiredFetch = vi.fn();
    vi.stubGlobal("fetch", expiredFetch);
    const expiredView = renderModal({
      isAuthenticated: true,
      onAdoptAsApplication: vi.fn(),
    });
    await generateLetter();
    expect(
      screen.queryByRole("heading", { name: "Ihre gespeicherten Lebensläufe" })
    ).not.toBeInTheDocument();
    expect(screen.queryByText("CV-A.pdf")).not.toBeInTheDocument();
    expect(expiredFetch).not.toHaveBeenCalled();
    expiredView.unmount();
    cleanup();
    vi.unstubAllGlobals();

    // Different identity: only the new account's list may be displayed/fetched.
    signInAs({
      access_token: "token-b",
      expired: false,
      profile: { iss: "https://issuer.example.invalid", sub: "user-b" },
    });
    const second = mockCvFetch({
      items: [makeSavedCv({ cvId: "cv-b", filename: "CV-B.pdf" })],
    });
    renderModal({ isAuthenticated: true, onAdoptAsApplication: vi.fn() });
    await generateLetter();
    await screen.findByRole("heading", { name: "Ihre gespeicherten Lebensläufe" });
    expect(screen.getByText("CV-B.pdf")).toBeInTheDocument();
    expect(screen.queryByText("CV-A.pdf")).not.toBeInTheDocument();
    const authorizationOf = (init?: RequestInit) =>
      (init?.headers as Record<string, string> | undefined)?.Authorization;
    expect(second.calls.every(({ init }) => authorizationOf(init) === "Bearer token-b")).toBe(
      true
    );
    expect(second.calls.some(({ init }) => authorizationOf(init) === "Bearer token-a")).toBe(
      false
    );
    expect(callsBeforeExpiry).toBeGreaterThan(0);
  });

  it("shows the error without retry when authorization is rejected and does not repeat unauthorized queries", async () => {
    signInAs();
    const { fetchMock } = mockCvFetch({
      items: [makeSavedCv()],
      downloadStatuses: [401],
    });

    renderModal({ isAuthenticated: true, onAdoptAsApplication: vi.fn() });
    await generateLetter();
    await screen.findByRole("heading", { name: "Ihre gespeicherten Lebensläufe" });

    fireEvent.click(screen.getByRole("button", { name: "Herunterladen" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Ihre Anmeldung ist abgelaufen. Bitte melden Sie sich erneut an, um den Lebenslauf herunterzuladen."
    );
    expect(screen.queryByRole("button", { name: "Erneut versuchen" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Herunterladen" })).toBeDisabled();
    expect(
      fetchMock.mock.calls.filter(([input]) => String(input).includes("action=document"))
    ).toHaveLength(1);
  });

  it("uses the English copy and labels for the saved CV section", async () => {
    signInAs();
    mockCvFetch({ items: [makeSavedCv()] });

    renderModal({ isAuthenticated: true, onAdoptAsApplication: vi.fn() }, "en");
    fireEvent.click(screen.getByRole("button", { name: "Generate cover letter" }));
    await screen.findByRole("textbox", { name: "Editable cover letter" });
    expect(
      await screen.findByRole("heading", { name: "Your saved CVs" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download" })).toBeInTheDocument();
  });
});
