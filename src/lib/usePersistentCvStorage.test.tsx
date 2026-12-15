import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CvStorageApiError } from "./cvStorageApi";
import { cvStorageErrorMessage, usePersistentCvStorage } from "./usePersistentCvStorage";
import {
  SESSION_RECOVERY_TTL_MS,
  readSessionRecovery,
  saveSessionRecovery,
  type SessionRecoveryDataV1,
} from "./sessionRecovery";

function jsonResponse(status: number, body: unknown): Response {
  return { ok: status < 400, status, json: async () => body } as unknown as Response;
}

function readyCv() {
  return {
    cvId: "cv-1",
    filename: "Lebenslauf.pdf",
    contentType: "application/pdf",
    processingStatus: "ready",
    sizeBytes: 2048,
    documentId: "doc-1",
    createdAt: "2026-11-08T10:00:00Z",
    updatedAt: "2026-11-08T10:00:00Z",
    version: 2,
  };
}

function consentState() {
  return {
    consent: {
      purpose: "cv-storage",
      status: "GRANTED",
      noticeVersion: "1.0",
      grantedAt: "2026-11-08T10:00:00Z",
      withdrawnAt: null,
      version: 1,
      specialCategoriesConsent: true,
      specialCategories: ["health"],
      externalTextVersion: "cv-storage-consent-2026-11-08-v1",
      externalTextSha256: "test",
    },
    noticeVersion: "1.0",
    noticeState: "DRAFT",
    noticeApproved: false,
    acceptedForNewGrant: true,
    grantAllowed: true,
    noticeReason: null,
    textVersion: "cv-storage-consent-2026-11-08-v1",
    textHash: "test",
    textState: "APPROVED",
    textMapped: true,
    textApproved: true,
    textReason: null,
  };
}

let fetchMock: ReturnType<typeof vi.fn>;
let documents: ReturnType<typeof readyCv>[];
let completeStarted: boolean;

beforeEach(() => {
  documents = [];
  completeStarted = false;
  fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    const method = String(init.method ?? "GET").toUpperCase();
    if (url.includes("/api/ris/cv-consents")) {
      if (url.includes("action=withdraw")) {
        return jsonResponse(200, { consent: { ...consentState().consent, status: "WITHDRAWN" } });
      }
      return jsonResponse(200, consentState());
    }
    if (url.includes("action=document")) {
      return jsonResponse(200, { downloadUrl: "https://s3.example/get" });
    }
    if (url.includes("/api/ris/cvs?") && method === "GET") {
      return jsonResponse(200, { items: documents, nextCursor: null });
    }
    if (url.endsWith("/api/ris/cvs") && method === "POST") {
      return jsonResponse(201, {
        cvId: "cv-1", filename: "Lebenslauf.pdf", processingStatus: "pending",
        createdAt: "2026-11-08T10:00:00Z", updatedAt: "2026-11-08T10:00:00Z", version: 1,
      });
    }
    if (url.includes("action=upload")) {
      return jsonResponse(200, {
        cvId: "cv-1", documentId: "doc-1", uploadUrl: "https://s3.example/put",
        expiresAt: "2026-11-08T10:15:00Z", requiredHeaders: { "Content-Type": "application/pdf" },
      });
    }
    if (url === "https://s3.example/put") {
      return jsonResponse(200, {});
    }
    if (url.includes("action=complete")) {
      completeStarted = true;
      documents = [readyCv()];
      return jsonResponse(200, readyCv());
    }
    if (url.includes("/api/ris/cvs?id=cv-1") && method === "DELETE") {
      documents = [];
      return jsonResponse(200, { cvId: "cv-1", deleted: true, physicalPurge: false });
    }
    throw new Error(`unexpected fetch ${method} ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(window, "open").mockImplementation(() => null);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("usePersistentCvStorage", () => {
  it("loads consent and the durable CV list, uploads, downloads and deletes", async () => {
    const { result } = renderHook(() => usePersistentCvStorage("token", true));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.consent?.consent?.status).toBe("GRANTED");
    expect(result.current.documents).toEqual([]);
    const listCall = fetchMock.mock.calls.find(([input]) => String(input).includes("/api/ris/cvs?limit="));
    expect(String(listCall?.[0])).toContain("limit=50");

    expect(result.current.documents).toEqual([]);

    const file = new File([new Uint8Array([1, 2, 3])], "Lebenslauf.pdf", { type: "application/pdf" });
    let uploaded = false;
    await act(async () => { uploaded = await result.current.upload(file); });
    expect(uploaded).toBe(true);
    expect(completeStarted).toBe(true);
    await waitFor(() => expect(result.current.documents).toHaveLength(1));
    expect(result.current.documents[0].filename).toBe("Lebenslauf.pdf");

    await act(async () => { await result.current.download("cv-1"); });
    expect(window.open).toHaveBeenCalledWith("https://s3.example/get", "_blank", "noopener,noreferrer");

    let removed = false;
    await act(async () => { removed = await result.current.remove("cv-1"); });
    expect(removed).toBe(true);
    await waitFor(() => expect(result.current.documents).toHaveLength(0));
  });

  it("does not upload without an explicit GRANTED consent", async () => {
    const { result } = renderHook(() => usePersistentCvStorage("", false));
    const file = new File([new Uint8Array([1])], "x.pdf", { type: "application/pdf" });
    await act(async () => {
      expect(await result.current.upload(file)).toBe(false);
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fails closed when the upload ticket, S3 PUT or complete step fails", async () => {
    for (const failAt of ["ticket", "put", "complete"] as const) {
      fetchMock.mockImplementation(async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const url = String(input);
        const method = String(init.method ?? "GET").toUpperCase();
        if (url.includes("/api/ris/cv-consents")) return jsonResponse(200, consentState());
        if (url.includes("/api/ris/cvs?") && method === "GET") {
          return jsonResponse(200, { items: [], nextCursor: null });
        }
        if (url.endsWith("/api/ris/cvs") && method === "POST") {
          return jsonResponse(201, {
            cvId: "cv-1", filename: "Lebenslauf.pdf", processingStatus: "pending",
            createdAt: "2026-11-08T10:00:00Z", updatedAt: "2026-11-08T10:00:00Z", version: 1,
          });
        }
        if (url.includes("action=upload")) {
          if (failAt === "ticket") return jsonResponse(500, { error: "ticket failed" });
          return jsonResponse(200, {
            cvId: "cv-1", documentId: "doc-1", uploadUrl: "https://s3.example/put",
            expiresAt: "2026-11-08T10:15:00Z", requiredHeaders: { "Content-Type": "application/pdf" },
          });
        }
        if (url === "https://s3.example/put") {
          return failAt === "put" ? jsonResponse(500, {}) : jsonResponse(200, {});
        }
        if (url.includes("action=complete")) {
          return failAt === "complete" ? jsonResponse(500, { error: "complete failed" }) : jsonResponse(200, readyCv());
        }
        throw new Error(`unexpected fetch ${method} ${url}`);
      });
      const { result, unmount } = renderHook(() => usePersistentCvStorage("token", true));
      await waitFor(() => expect(result.current.loading).toBe(false));
      const file = new File([new Uint8Array([1])], "Lebenslauf.pdf", { type: "application/pdf" });
      let uploaded = true;
      await act(async () => { uploaded = await result.current.upload(file); });
      expect(uploaded).toBe(false);
      expect(result.current.error).toBeTruthy();
      unmount();
    }
  });

  it("shows a retryable timeout message instead of a generic outage", async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/ris/cv-consents")) return jsonResponse(200, consentState());
      if (url.includes("/api/ris/cvs?")) {
        return jsonResponse(503, { error: "RIS is unavailable", code: "unavailable" });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    const { result } = renderHook(() => usePersistentCvStorage("token", true));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toContain("nicht rechtzeitig");
  });

  it("erklärt ein fehlendes CV-PDF und aktualisiert die Liste statt Daten zu löschen", async () => {
    let listCalls = 0;
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      const method = String(init.method ?? "GET").toUpperCase();
      if (url.includes("/api/ris/cv-consents")) return jsonResponse(200, consentState());
      if (url.includes("action=document")) {
        return jsonResponse(404, { error: "CV document not found", code: "not_found" });
      }
      if (url.includes("/api/ris/cvs?") && method === "GET") {
        listCalls += 1;
        return jsonResponse(200, { items: [readyCv()], nextCursor: null });
      }
      throw new Error(`unexpected fetch ${method} ${url}`);
    });

    const { result } = renderHook(() => usePersistentCvStorage("token", true));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await result.current.download("cv-1"); });

    expect(result.current.error).toContain("nicht mehr vorhanden");
    expect(listCalls).toBeGreaterThanOrEqual(2);
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining("method=DELETE"),
      expect.anything()
    );
  });

  it("removes the affected recovery slice on CV storage consent withdrawal and keeps manual profiles", async () => {
    sessionStorage.clear();
    const now = 5_000_000;
    const data: SessionRecoveryDataV1 = {
      documents: [
        { id: "cv-1", name: "cv.pdf", size: 100, selected: true, hash: "hash-1", processedAt: 1 },
      ],
      selectedDocumentIds: ["cv-1"],
      consentGiven: true,
      anonymizationMode: "anonymized",
      processingGoal: "ats",
      selectedSkills: ["React"],
      suggestedProfile: null,
      cvProfile: null,
      selectedProfile: null,
      selectedSavedSearchId: "sp-1",
      activeAtsEntryId: null,
      cvBuckets: {
        "hash-1": {
          expiresAt: now + SESSION_RECOVERY_TTL_MS,
          searchProfiles: [
            {
              id: "sp-1",
              name: "Frontend",
              savedAt: now,
              profile: {
                skills: "React",
                targetRoles: ["Frontend"],
                city: "Berlin",
                radiusKm: null,
                workModes: [],
                employmentTypes: ["full_time"],
              },
            },
          ],
          atsProfiles: [],
        },
      },
      manualProfiles: [
        {
          id: "manual-1",
          schemaVersion: 1,
          name: "Manual",
          origin: "manual",
          searchConfig: {
            skills: "React",
            targetRoles: ["Frontend"],
            city: "Berlin",
            radiusKm: null,
            workModes: [],
            employmentTypes: ["full_time"],
          },
          matchingPreferences: { requiredSkills: [], preferredSkills: [], excludedTerms: [] },
          createdAt: "2026-12-15T10:00:00.000Z",
          updatedAt: "2026-12-15T10:00:00.000Z",
        },
      ],
    };
    expect(saveSessionRecovery(null, data, now)).toBe(true);
    const onConsentWithdrawn = vi.fn();
    const { result } = renderHook(() =>
      usePersistentCvStorage("token", true, { onConsentWithdrawn })
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    let withdrawn = false;
    await act(async () => {
      withdrawn = await result.current.withdrawConsent();
    });
    expect(withdrawn).toBe(true);
    expect(onConsentWithdrawn).toHaveBeenCalledTimes(1);
    const record = readSessionRecovery(null, now + 1);
    expect(record?.createdAt).toBe(now);
    expect(record?.expiresAt).toBe(now + SESSION_RECOVERY_TTL_MS);
    expect(record?.data.documents).toEqual([]);
    expect(record?.data.cvBuckets).toEqual({});
    expect(record?.data.suggestedProfile).toBeNull();
    expect(record?.data.manualProfiles).toHaveLength(1);
    expect(record?.data.manualProfiles[0].id).toBe("manual-1");
    sessionStorage.clear();
  });

  it("does not purge recovery when the consent withdrawal request fails", async () => {
    sessionStorage.clear();
    const now = 5_000_000;
    saveSessionRecovery(
      null,
      {
        documents: [{ id: "cv-1", name: "cv.pdf", size: 100, selected: true, hash: "hash-1" }],
        selectedDocumentIds: ["cv-1"],
        consentGiven: true,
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
      },
      now
    );
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      const method = String(init.method ?? "GET").toUpperCase();
      if (url.includes("/api/ris/cv-consents")) {
        if (url.includes("action=withdraw")) return jsonResponse(500, { error: "failed" });
        return jsonResponse(200, consentState());
      }
      if (url.includes("/api/ris/cvs?") && method === "GET") {
        return jsonResponse(200, { items: [], nextCursor: null });
      }
      throw new Error(`unexpected fetch ${method} ${url}`);
    });
    const onConsentWithdrawn = vi.fn();
    const { result } = renderHook(() =>
      usePersistentCvStorage("token", true, { onConsentWithdrawn })
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    let withdrawn = true;
    await act(async () => {
      withdrawn = await result.current.withdrawConsent();
    });
    expect(withdrawn).toBe(false);
    expect(onConsentWithdrawn).not.toHaveBeenCalled();
    expect(readSessionRecovery(null, now + 1)?.data.documents).toHaveLength(1);
    sessionStorage.clear();
  });

  it("formuliert den CV-404-Fehler verständlich", () => {
    expect(
      cvStorageErrorMessage(new CvStorageApiError("CV not found", 404, "not_found"))
    ).toContain("nicht mehr vorhanden");
  });

  it("erklärt Kindprofile statt eines irreführenden Versionskonflikts", () => {
    expect(
      cvStorageErrorMessage(
        new CvStorageApiError("CV has child profiles", 409, "CV_HAS_CHILD_PROFILES")
      )
    ).toContain("Such- oder ATS-Profilen");
  });

  it("aktualisiert die Liste bei einem Delete-Konflikt und behält den CV", async () => {
    let listCalls = 0;
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      const method = String(init.method ?? "GET").toUpperCase();
      if (url.includes("/api/ris/cv-consents")) return jsonResponse(200, consentState());
      if (url.includes("/api/ris/cvs?") && method === "GET") {
        listCalls += 1;
        return jsonResponse(200, { items: [readyCv()], nextCursor: null });
      }
      if (url.includes("/api/ris/cvs?id=cv-1") && method === "DELETE") {
        return jsonResponse(409, {
          error: "CV has child search profiles; delete refused",
          code: "CV_HAS_CHILD_PROFILES",
          s3Touched: false,
        });
      }
      throw new Error(`unexpected fetch ${method} ${url}`);
    });

    const { result } = renderHook(() => usePersistentCvStorage("token", true));
    await waitFor(() => expect(result.current.loading).toBe(false));
    let removed = true;
    await act(async () => { removed = await result.current.remove("cv-1"); });

    expect(removed).toBe(false);
    expect(result.current.error).toContain("Such- oder ATS-Profilen");
    expect(result.current.documents).toHaveLength(1);
    expect(listCalls).toBeGreaterThanOrEqual(2);
  });

  it("behandelt einen echten Versionskonflikt ohne automatischen Delete-Retry", async () => {
    let listCalls = 0;
    let deleteCalls = 0;
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      const method = String(init.method ?? "GET").toUpperCase();
      if (url.includes("/api/ris/cv-consents")) return jsonResponse(200, consentState());
      if (url.includes("/api/ris/cvs?") && method === "GET") {
        listCalls += 1;
        return jsonResponse(200, { items: [readyCv()], nextCursor: null });
      }
      if (url.includes("/api/ris/cvs?id=cv-1") && method === "DELETE") {
        deleteCalls += 1;
        return jsonResponse(409, { error: "version conflict", code: "conflict" });
      }
      throw new Error(`unexpected fetch ${method} ${url}`);
    });

    const { result } = renderHook(() => usePersistentCvStorage("token", true));
    await waitFor(() => expect(result.current.loading).toBe(false));
    let removed = true;
    await act(async () => { removed = await result.current.remove("cv-1"); });

    expect(removed).toBe(false);
    expect(deleteCalls).toBe(1);
    expect(result.current.error).toContain("zwischenzeitlich geändert");
    expect(result.current.error).toContain("Liste wird aktualisiert");
    expect(result.current.documents).toHaveLength(1);
    expect(listCalls).toBeGreaterThanOrEqual(2);
  });
});
