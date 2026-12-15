// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "../types";
import {
  CAREER_CONTEXT_SESSION_KEY,
  careerContextSessionKey,
  clearCareerContextSession,
  clearOtherCareerContextSessions,
  readCareerContextSession,
  writeCareerContextSession,
} from "./career/contextSession";
import { createCareerContext } from "./career/knowledge";
import { clearDemoMode, isDemoMode, setDemoMode } from "./demoMode";
import { isValidTabUserRaw, markLoginIntent, isTabSessionEnded, tabSessionStore } from "./tabSession";
import { UNVERIFIED_AUTH_KEY } from "./authIdentity";
import {
  MAX_MANUAL_PROFILES,
  createManualSearchProfileRepository,
} from "./manualSearchProfiles";
import {
  SESSION_RECOVERY_KEY_PREFIX,
  SESSION_RECOVERY_TTL_MS,
  clearOtherSessionRecoveries,
  clearSessionRecovery,
  clearSessionRecoveryForProfile,
  clearSessionRecoveryForPurpose,
  isSessionRecoveryCopyContext,
  purgeExpiredSessionRecoveries,
  readSessionRecovery,
  removeCvFromSessionRecovery,
  saveSessionRecovery,
  sessionRecoveryKey,
  sessionRecoveryIdentityKey,
  type SessionRecoveryDataV1,
} from "./sessionRecovery";

const AUTHORITY = "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O";
const CLIENT_ID = "5hb3f6dj5ialg77jf4blur9g6g";
const USER_KEY = `user:${AUTHORITY}:${CLIENT_ID}`;
const rawUser = JSON.stringify({
  access_token: "synthetic-access",
  token_type: "Bearer",
  profile: { iss: AUTHORITY, sub: "synthetic-user" },
  expires_at: Math.floor(Date.now() / 1000) + 3600,
});

function context(fact: string) {
  const base = createCareerContext({ documentId: "session-continuity", asOf: "2026-12-15" });
  return {
    ...base,
    sources: [{ id: "src-user", type: "user_statement" as const, label: "Synthetic", synthetic: true, sensitivity: "personal" as const }],
    facts: [{ id: "fact-1", category: "skill" as const, statement: fact, evidenceStatus: "self_reported" as const, sourceIds: ["src-user"], reviewStatus: "pending_user_review" as const, synthetic: true }],
  };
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

const RECOVERY_NOW = Date.now();
const recoveryProfile: Profile = {
  skills: "React, TypeScript",
  targetRoles: ["Frontend"],
  city: "Berlin",
  radiusKm: 25,
  workModes: ["remote"],
  employmentTypes: ["full_time"],
};

function recoveryData(overrides: Partial<SessionRecoveryDataV1> = {}): SessionRecoveryDataV1 {
  return {
    documents: [
      {
        id: "cv-1",
        name: "cv.pdf",
        size: 1234,
        selected: true,
        hash: "hash-1",
        processedAt: RECOVERY_NOW - 1000,
      },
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
    cvProfile: recoveryProfile,
    selectedProfile: recoveryProfile,
    selectedSavedSearchId: "sp-1",
    activeAtsEntryId: "ats-1",
    cvBuckets: {
      "hash-1": {
        expiresAt: RECOVERY_NOW + SESSION_RECOVERY_TTL_MS,
        searchProfiles: [
          {
            id: "sp-1",
            name: "Frontend Berlin",
            savedAt: RECOVERY_NOW - 500,
            profile: recoveryProfile,
          },
        ],
        atsProfiles: [
          {
            id: "ats-1",
            name: "Frontend ATS",
            savedAt: RECOVERY_NOW - 400,
            targetRoles: ["Frontend"],
            skills: ["React"],
            searchProfileId: "sp-1",
          },
        ],
      },
    },
    manualProfiles: [
      {
        id: "manual-1",
        schemaVersion: 1,
        name: "Manual Berlin",
        origin: "manual",
        searchConfig: recoveryProfile,
        matchingPreferences: {
          requiredSkills: ["React"],
          preferredSkills: [],
          excludedTerms: [],
        },
        createdAt: "2026-12-15T10:00:00.000Z",
        updatedAt: "2026-12-15T10:00:00.000Z",
      },
    ],
    watchlist: ["job-1"],
    ...overrides,
  };
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  clearDemoMode();
  clearCareerContextSession();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Object.defineProperty(window, "opener", { configurable: true, value: null });
  sessionStorage.clear();
  localStorage.clear();
});

describe("SESSION_CONTINUITY_CONTRACT", () => {
  it("approved tab-local auth identity survives background/foreground, freeze/resume, pagehide/pageshow and reload reads", async () => {
    await tabSessionStore.set(USER_KEY, rawUser);
    dispatchMobileLifecycle();
    expect(await tabSessionStore.get(USER_KEY)).toBe(rawUser);
    expect(isTabSessionEnded()).toBe(false);

    // browser storage boundary: no token in localStorage, never durable.
    expect(localStorage.getItem(USER_KEY)).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
    expect(localStorage.getItem("access_token")).toBeNull();
  });

  it("approved identity-bound career context survives synthetic mobile lifecycle events and reload read", () => {
    writeCareerContextSession("[\"iss-a\",\"sub-a\"]", context("TypeScript") as never);
    dispatchMobileLifecycle();
    expect(readCareerContextSession("[\"iss-a\",\"sub-a\"]")?.facts[0]?.statement).toBe("TypeScript");
    expect(readCareerContextSession("[\"iss-b\",\"sub-b\"]")).toBeNull();
  });

  it("demo mode stays tab-local sessionStorage across lifecycle events and never leaks to localStorage", () => {
    setDemoMode(true);
    dispatchMobileLifecycle();
    expect(isDemoMode()).toBe(true);
    expect(localStorage.getItem("mj-demo-mode-open")).toBeNull();
  });

  it("approved session helpers only write the documented tab-local session keys", async () => {
    await tabSessionStore.set(USER_KEY, rawUser);
    writeCareerContextSession("anonymous", context("React") as never);
    setDemoMode(true);
    dispatchMobileLifecycle();

    const keys = Object.keys(sessionStorage).sort();
    expect(keys.every((key) =>
      key === USER_KEY
      || key === "mj-demo-mode-open"
      || key.startsWith("mays.career-context.session.v1")
    )).toBe(true);
    // No CV, profile, search-result, letter-draft or result-filter payload is
    // placed in browser storage by the approved session adapters.
    const serialized = JSON.stringify(Object.entries(sessionStorage));
    expect(serialized).not.toContain("mw-cv");
    expect(serialized).not.toContain("cvProfile");
    expect(serialized).not.toContain("letterDraft");
    expect(serialized).not.toContain("matches");
    expect(localStorage.length).toBe(0);
  });

  it("retains the legacy migration guard and drops the legacy career key on access", () => {
    sessionStorage.setItem(CAREER_CONTEXT_SESSION_KEY, JSON.stringify({ format: "mays.career-context", schemaVersion: 1 }));
    expect(readCareerContextSession("anonymous")).toBeNull();
    expect(sessionStorage.getItem(CAREER_CONTEXT_SESSION_KEY)).toBeNull();
  });

  it("logout tombstone survives synthetic mobile lifecycle and blocks stale identity resurrection until an explicit login", async () => {
    await tabSessionStore.set(USER_KEY, rawUser);
    await tabSessionStore.remove(USER_KEY);
    dispatchMobileLifecycle();
    expect(isTabSessionEnded()).toBe(true);
    expect(await tabSessionStore.get(USER_KEY)).toBeNull();
    await tabSessionStore.set(USER_KEY, rawUser);
    expect(await tabSessionStore.get(USER_KEY)).toBeNull();

    markLoginIntent();
    await tabSessionStore.set(USER_KEY, rawUser);
    dispatchMobileLifecycle();
    expect(isTabSessionEnded()).toBe(false);
    expect(await tabSessionStore.get(USER_KEY)).toBe(rawUser);
  });

  it("tab identity validation rejects empty subjects and keeps the user store identity-bound", () => {
    expect(isValidTabUserRaw(rawUser)).toBe(true);
    const emptySubject = JSON.parse(rawUser) as { profile: { sub: string } };
    emptySubject.profile.sub = "   ";
    expect(isValidTabUserRaw(JSON.stringify(emptySubject))).toBe(false);
  });

  it("approved session keys remain isolated per identity key in the same tab", () => {
    writeCareerContextSession("identity-a", context("Fact A") as never);
    writeCareerContextSession("identity-b", context("Fact B") as never);
    expect(readCareerContextSession("identity-a")?.facts[0]?.statement).toBe("Fact A");
    expect(readCareerContextSession("identity-b")?.facts[0]?.statement).toBe("Fact B");

    clearOtherCareerContextSessions("identity-a");
    expect(sessionStorage.getItem(careerContextSessionKey("identity-a"))).not.toBeNull();
    expect(sessionStorage.getItem(careerContextSessionKey("identity-b"))).toBeNull();
  });

  it("round-trips only approved recovery fields in tab-local sessionStorage and never localStorage", () => {
    expect(saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).toBe(true);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(1);
    expect(sessionStorage.key(0)).toBe("mays.session-recovery.v1:guest");

    const record = readSessionRecovery(null, RECOVERY_NOW + 1000);
    expect(record?.data.documents).toHaveLength(1);
    expect(record?.data.documents[0]).toMatchObject({ id: "cv-1", hash: "hash-1" });
    expect(record?.data.suggestedProfile?.skills).toEqual(["React", "TypeScript"]);
    expect(record?.data.cvBuckets["hash-1"].searchProfiles[0].name).toBe("Frontend Berlin");
    expect(record?.data.cvBuckets["hash-1"].atsProfiles[0].id).toBe("ats-1");
    expect(record?.data.manualProfiles[0].id).toBe("manual-1");
    expect(record?.data.watchlist).toEqual(["job-1"]);

    const raw = sessionStorage.getItem(sessionRecoveryKey(null) ?? "") ?? "";
    const parsed = JSON.parse(raw) as { data: Record<string, unknown> };
    expect(Object.keys(parsed.data).sort()).toEqual([
      "activeAtsEntryId",
      "anonymizationMode",
      "consentGiven",
      "cvBuckets",
      "cvProfile",
      "documents",
      "manualProfiles",
      "processingGoal",
      "selectedDocumentIds",
      "selectedProfile",
      "selectedSavedSearchId",
      "selectedSkills",
      "suggestedProfile",
      "watchlist",
    ]);
    expect(raw).not.toContain("letterText");
    expect(raw).not.toContain("CV full text secret");
    expect(raw).not.toContain("PDFBYTES");
    expect(raw).not.toContain("access_token");
  });

  it("rejects excluded or unknown fields and discards corrupt payloads without partial restore", () => {
    const excludedTop = {
      ...recoveryData(),
      letterText: "CV full text secret",
      file: "PDFBYTES",
      token: "secret-token",
    } as unknown as SessionRecoveryDataV1;
    expect(saveSessionRecovery(null, excludedTop, RECOVERY_NOW)).toBe(false);
    expect(sessionStorage.length).toBe(0);

    const excludedNested = recoveryData({
      documents: [
        {
          ...recoveryData().documents[0],
          file: "PDFBYTES",
        } as unknown as SessionRecoveryDataV1["documents"][number],
      ],
    });
    expect(saveSessionRecovery(null, excludedNested, RECOVERY_NOW)).toBe(false);
    expect(sessionStorage.length).toBe(0);

    const key = sessionRecoveryKey(null) ?? "";
    const validRecord = {
      schemaVersion: 1,
      createdAt: RECOVERY_NOW,
      expiresAt: RECOVERY_NOW + SESSION_RECOVERY_TTL_MS,
      identityKey: "guest",
      data: recoveryData(),
    };
    const invalidVariants = [
      "not-json",
      JSON.stringify({ ...validRecord, schemaVersion: 2 }),
      JSON.stringify({ ...validRecord, identityKey: "other" }),
      JSON.stringify({ ...validRecord, expiresAt: RECOVERY_NOW + SESSION_RECOVERY_TTL_MS + 1 }),
      JSON.stringify({ ...validRecord, createdAt: RECOVERY_NOW + 1000 }),
      JSON.stringify({
        ...validRecord,
        data: { ...validRecord.data, letterText: "CV full text secret" },
      }),
      JSON.stringify({
        ...validRecord,
        data: { ...validRecord.data, documents: [null] },
      }),
    ];
    for (const raw of invalidVariants) {
      sessionStorage.setItem(key, raw);
      expect(readSessionRecovery(null, RECOVERY_NOW + 1000)).toBeNull();
      expect(sessionStorage.getItem(key)).toBeNull();
    }
  });

  it("enforces an absolute 12h TTL without sliding extension and discards expired payloads", () => {
    expect(saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).toBe(true);
    const first = readSessionRecovery(null, RECOVERY_NOW + 1);
    expect(first?.createdAt).toBe(RECOVERY_NOW);
    expect(first?.expiresAt).toBe(RECOVERY_NOW + SESSION_RECOVERY_TTL_MS);

    // Later updates must keep the original absolute window.
    const later = RECOVERY_NOW + 11 * 60 * 60 * 1000;
    expect(
      saveSessionRecovery(
        null,
        recoveryData({ selectedSkills: ["React", "TypeScript"] }),
        later
      )
    ).toBe(true);
    const updated = readSessionRecovery(null, later + 1);
    expect(updated?.createdAt).toBe(RECOVERY_NOW);
    expect(updated?.expiresAt).toBe(RECOVERY_NOW + SESSION_RECOVERY_TTL_MS);

    // Reload read at 11h59m does not reset/expire early; at 12h it is removed.
    expect(readSessionRecovery(null, RECOVERY_NOW + SESSION_RECOVERY_TTL_MS - 1)).not.toBeNull();
    expect(readSessionRecovery(null, RECOVERY_NOW + SESSION_RECOVERY_TTL_MS)).toBeNull();
    expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).toBeNull();

    // New activity after expiry starts a fresh absolute 12h window.
    const freshNow = RECOVERY_NOW + SESSION_RECOVERY_TTL_MS + 60_000;
    expect(saveSessionRecovery(null, recoveryData(), freshNow)).toBe(true);
    expect(readSessionRecovery(null, freshNow + 1)?.createdAt).toBe(freshNow);
  });

  it("separates guest and authenticated identities and never persists unverifiable auth", () => {
    const authOnly = JSON.stringify(["https://issuer.example.invalid", "user-a"]);
    const authOnlyB = JSON.stringify(["https://issuer.example.invalid", "user-b"]);
    expect(sessionRecoveryIdentityKey(null)).toBe("guest");
    expect(sessionRecoveryIdentityKey(UNVERIFIED_AUTH_KEY)).toBeNull();
    expect(sessionRecoveryKey(authOnly)).toBe(`${SESSION_RECOVERY_KEY_PREFIX}:${authOnly}`);

    expect(saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).toBe(true);
    expect(saveSessionRecovery(authOnly, recoveryData({ selectedSkills: ["Account"] }), RECOVERY_NOW)).toBe(true);
    expect(readSessionRecovery(null, RECOVERY_NOW + 1)?.data.selectedSkills).toEqual(["React"]);
    expect(readSessionRecovery(authOnly, RECOVERY_NOW + 1)?.data.selectedSkills).toEqual(["Account"]);
    expect(readSessionRecovery(authOnlyB, RECOVERY_NOW + 1)).toBeNull();

    clearOtherSessionRecoveries(authOnly);
    expect(readSessionRecovery(null, RECOVERY_NOW + 1)).toBeNull();
    expect(readSessionRecovery(authOnly, RECOVERY_NOW + 1)).not.toBeNull();

    expect(saveSessionRecovery(UNVERIFIED_AUTH_KEY, recoveryData(), RECOVERY_NOW)).toBe(false);
    expect(readSessionRecovery(UNVERIFIED_AUTH_KEY, RECOVERY_NOW + 1)).toBeNull();
    // Fail safe: an unverifiable identity also removes existing recovery keys.
    expect(sessionStorage.length).toBe(0);
  });

  it("discards copied payloads in opener/duplicated-tab navigation contexts", () => {
    expect(saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).toBe(true);

    Object.defineProperty(window, "opener", { configurable: true, value: {} });
    expect(isSessionRecoveryCopyContext()).toBe(true);
    expect(readSessionRecovery(null, RECOVERY_NOW + 1)).toBeNull();
    expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).toBeNull();
    Object.defineProperty(window, "opener", { configurable: true, value: null });

    const navSpy = vi
      .spyOn(performance, "getEntriesByType")
      .mockReturnValue([{ type: "navigate" } as unknown as PerformanceEntry]);
    expect(saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).toBe(true);
    expect(isSessionRecoveryCopyContext()).toBe(true);
    expect(readSessionRecovery(null, RECOVERY_NOW + 1)).toBeNull();
    expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).toBeNull();

    navSpy.mockReturnValue([{ type: "reload" } as unknown as PerformanceEntry]);
    expect(saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).toBe(true);
    expect(isSessionRecoveryCopyContext()).toBe(false);
    expect(readSessionRecovery(null, RECOVERY_NOW + 1)).not.toBeNull();
    vi.restoreAllMocks();
  });

  it("keeps recovery only in tab-local sessionStorage and stores HTML as plain strings", () => {
    const xss = recoveryData({
      documents: [
        {
          ...recoveryData().documents[0],
          name: "cv\u0000<img src=x onerror=alert(1)>.pdf",
        },
      ],
      selectedProfile: {
        ...recoveryProfile,
        skills: "<script>alert(1)</script>",
      },
    });
    expect(saveSessionRecovery(null, xss, RECOVERY_NOW)).toBe(true);
    const record = readSessionRecovery(null, RECOVERY_NOW + 1);
    expect(record?.data.documents[0].name).toBe("cv<img src=x onerror=alert(1)>.pdf");
    expect(record?.data.selectedProfile?.skills).toBe("<script>alert(1)</script>");
    // Only the single tab-local sessionStorage key is written; no localStorage
    // or cross-tab transport is touched by the recovery module.
    expect(Object.keys(sessionStorage)).toEqual([sessionRecoveryKey(null) ?? ""]);
    expect(localStorage.length).toBe(0);
  });

  it("clamps a recovered bucket expiry to the record expiry (min-expiry cap)", () => {
    const longerBucket = recoveryData({
      cvBuckets: {
        "hash-1": {
          ...recoveryData().cvBuckets["hash-1"],
          expiresAt: RECOVERY_NOW + 24 * 60 * 60 * 1000,
        },
      },
    });
    expect(saveSessionRecovery(null, longerBucket, RECOVERY_NOW)).toBe(true);
    const record = readSessionRecovery(null, RECOVERY_NOW + 1);
    expect(record?.data.cvBuckets["hash-1"].expiresAt).toBe(
      RECOVERY_NOW + SESSION_RECOVERY_TTL_MS
    );
  });

  it("M4: fails closed and removes an existing record when a save violates parse caps", () => {
    const key = sessionRecoveryKey(null) ?? "";
    const bucket = recoveryData().cvBuckets["hash-1"];
    const overCapVariants: SessionRecoveryDataV1[] = [
      recoveryData({
        cvBuckets: Object.fromEntries(
          Array.from({ length: 11 }, (_, index) => [
            `hash-${index}`,
            { ...bucket, searchProfiles: [], atsProfiles: [] },
          ])
        ),
      }),
      recoveryData({
        cvBuckets: {
          "hash-1": {
            ...bucket,
            atsProfiles: [
              {
                id: "ats-1",
                name: "Over cap",
                savedAt: RECOVERY_NOW,
                targetRoles: ["Frontend"],
                skills: Array.from({ length: 101 }, (_, index) => `skill-${index}`),
              },
            ],
          },
        },
      }),
      recoveryData({
        cvBuckets: {
          "hash-1": {
            ...bucket,
            searchProfiles: [
              {
                ...bucket.searchProfiles[0],
                description: "x".repeat(1001),
              },
            ],
          },
        },
      }),
      recoveryData({
        documents: Array.from({ length: 11 }, (_, index) => ({
          ...recoveryData().documents[0],
          id: `cv-${index}`,
          name: `cv-${index}.pdf`,
        })),
      }),
      recoveryData({
        manualProfiles: Array.from({ length: 51 }, (_, index) => ({
          ...recoveryData().manualProfiles[0],
          id: `manual-${index}`,
        })),
      }),
    ];
    for (const variant of overCapVariants) {
      expect(saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).toBe(true);
      expect(sessionStorage.getItem(key)).not.toBeNull();
      expect(saveSessionRecovery(null, variant, RECOVERY_NOW)).toBe(false);
      expect(sessionStorage.getItem(key)).toBeNull();
      expect(readSessionRecovery(null, RECOVERY_NOW + 1)).toBeNull();
    }
  });

  it("F3: manual repository cap matches the recovery parser so the 51st save never wipes the record", () => {
    const key = sessionRecoveryKey(null) ?? "";
    const base = recoveryData().manualProfiles[0];
    const store = createManualSearchProfileRepository({ now: () => RECOVERY_NOW });
    for (let index = 0; index < MAX_MANUAL_PROFILES; index += 1) {
      store.save({ ...base, id: `manual-${index}`, name: `Manual ${index}` });
    }
    expect(store.list()).toHaveLength(MAX_MANUAL_PROFILES);
    expect(
      saveSessionRecovery(null, recoveryData({ manualProfiles: store.list() }), RECOVERY_NOW)
    ).toBe(true);
    expect(sessionStorage.getItem(key)).not.toBeNull();

    expect(() => store.save({ ...base, id: "manual-overflow", name: "Overflow" })).toThrow(
      /manual_profile_limit_reached/
    );
    expect(store.list()).toHaveLength(MAX_MANUAL_PROFILES);
    // The existing record and the 50 representable profiles stay intact.
    expect(
      saveSessionRecovery(null, recoveryData({ manualProfiles: store.list() }), RECOVERY_NOW)
    ).toBe(true);
    expect(readSessionRecovery(null, RECOVERY_NOW + 1)?.data.manualProfiles).toHaveLength(
      MAX_MANUAL_PROFILES
    );
  });

  it("M5: rejects and removes an existing record when the serialized payload exceeds 512 KB", () => {
    const key = sessionRecoveryKey(null) ?? "";
    expect(saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).toBe(true);
    const bigProfile = { ...recoveryProfile, skills: "x".repeat(4000) };
    const cvBuckets: SessionRecoveryDataV1["cvBuckets"] = {};
    for (let bucketIndex = 0; bucketIndex < 10; bucketIndex += 1) {
      cvBuckets[`hash-${bucketIndex}`] = {
        expiresAt: RECOVERY_NOW + SESSION_RECOVERY_TTL_MS,
        searchProfiles: Array.from({ length: 50 }, (_, profileIndex) => ({
          id: `sp-${bucketIndex}-${profileIndex}`,
          name: `P${bucketIndex}-${profileIndex}`,
          savedAt: RECOVERY_NOW - 1,
          profile: bigProfile,
        })),
        atsProfiles: [],
      };
    }
    const oversized = recoveryData({
      documents: [],
      selectedDocumentIds: [],
      cvBuckets,
      selectedSavedSearchId: null,
      activeAtsEntryId: null,
    });
    expect(saveSessionRecovery(null, oversized, RECOVERY_NOW)).toBe(false);
    expect(sessionStorage.getItem(key)).toBeNull();
    expect(readSessionRecovery(null, RECOVERY_NOW + 1)).toBeNull();
  });

  it("degrades gracefully when sessionStorage is unavailable or over quota", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("private mode");
    });
    expect(() => saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).not.toThrow();
    expect(saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).toBe(false);
    expect(readSessionRecovery(null, RECOVERY_NOW + 1)).toBeNull();
    expect(() => clearSessionRecovery()).not.toThrow();
  });

  it("purges consent purposes separately and preserves the absolute TTL envelope", () => {
    expect(saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).toBe(true);

    expect(clearSessionRecoveryForPurpose("application-storage")).toBe(0);
    expect(readSessionRecovery(null, RECOVERY_NOW + 1)?.data.documents).toHaveLength(1);

    expect(clearSessionRecoveryForPurpose("cv-storage")).toBe(1);
    const afterCv = readSessionRecovery(null, RECOVERY_NOW + 1);
    expect(afterCv?.createdAt).toBe(RECOVERY_NOW);
    expect(afterCv?.expiresAt).toBe(RECOVERY_NOW + SESSION_RECOVERY_TTL_MS);
    expect(afterCv?.data.documents).toEqual([]);
    expect(afterCv?.data.cvBuckets).toEqual({});
    expect(afterCv?.data.cvProfile).toBeNull();
    expect(afterCv?.data.suggestedProfile).toBeNull();
    expect(afterCv?.data.manualProfiles).toHaveLength(1);
    expect(afterCv?.data.watchlist).toEqual(["job-1"]);

    clearSessionRecovery();
    expect(saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).toBe(true);
    expect(clearSessionRecoveryForPurpose("search-profile-storage")).toBe(1);
    const afterSearch = readSessionRecovery(null, RECOVERY_NOW + 1);
    expect(afterSearch?.data.documents).toHaveLength(1);
    expect(afterSearch?.data.suggestedProfile).not.toBeNull();
    expect(afterSearch?.data.cvBuckets).toEqual({});
    expect(afterSearch?.data.manualProfiles).toEqual([]);
    expect(afterSearch?.data.cvProfile).toBeNull();
    expect(afterSearch?.data.selectedSavedSearchId).toBeNull();
    expect(afterSearch?.data.selectedProfile).toBeNull();

    clearSessionRecovery();
    expect(saveSessionRecovery(null, recoveryData(), RECOVERY_NOW)).toBe(true);
    expect(clearSessionRecoveryForPurpose("ai-processing")).toBe(1);
    const afterAi = readSessionRecovery(null, RECOVERY_NOW + 1);
    expect(afterAi?.data.documents).toEqual([]);
    expect(afterAi?.data.cvBuckets).toEqual({});
    expect(afterAi?.data.manualProfiles).toHaveLength(1);
    expect(afterAi?.data.watchlist).toEqual(["job-1"]);
  });

  it("removes only the deleted CV slice and keeps any earlier deletion authoritative", () => {
    const twoCv = recoveryData({
      documents: [
        { id: "cv-1", name: "one.pdf", size: 100, selected: true, hash: "hash-1", processedAt: 1 },
        { id: "cv-2", name: "two.pdf", size: 200, selected: false, hash: "hash-2", processedAt: 2 },
      ],
      selectedDocumentIds: ["cv-1"],
      cvBuckets: {
        "hash-1": recoveryData().cvBuckets["hash-1"],
        "hash-2": {
          expiresAt: RECOVERY_NOW + SESSION_RECOVERY_TTL_MS,
          searchProfiles: [
            { id: "sp-2", name: "Second", savedAt: RECOVERY_NOW, profile: recoveryProfile },
          ],
          atsProfiles: [],
        },
      },
    });
    saveSessionRecovery(null, twoCv, RECOVERY_NOW);
    expect(removeCvFromSessionRecovery(null, { documentId: "cv-1", hash: "hash-1" })).toBe(true);
    const record = readSessionRecovery(null, RECOVERY_NOW + 1);
    expect(record?.data.documents.map((doc) => doc.id)).toEqual(["cv-2"]);
    expect(record?.data.selectedDocumentIds).toEqual([]);
    expect(Object.keys(record?.data.cvBuckets ?? {})).toEqual(["hash-2"]);
    expect(record?.data.selectedSavedSearchId).toBeNull();

    clearSessionRecoveryForProfile(null);
    expect(readSessionRecovery(null, RECOVERY_NOW + 1)).toBeNull();
    expect(removeCvFromSessionRecovery(null, { documentId: "cv-2", hash: "hash-2" })).toBe(false);
    expect(purgeExpiredSessionRecoveries(RECOVERY_NOW + SESSION_RECOVERY_TTL_MS + 2)).toBe(0);
  });
});
