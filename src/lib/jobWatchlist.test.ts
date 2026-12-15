// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Job } from "../types";
import {
  JOB_WATCHLIST_ENTRY_MAX_LENGTH,
  JOB_WATCHLIST_MAX_ENTRIES,
  buildWatchlistSnapshot,
  decodeWatchlist,
  decodeWatchlistEntry,
  encodeWatchlist,
  encodeWatchlistEntry,
  isJobWatchlisted,
  removeWatchlistEntry,
  snapshotToJob,
  toggleWatchlistEntry,
  type WatchlistJobSnapshot,
} from "./jobWatchlist";
import {
  SESSION_RECOVERY_TTL_MS,
  clearOtherSessionRecoveries,
  clearSessionRecovery,
  clearSessionRecoveryForProfile,
  clearSessionRecoveryForPurpose,
  readSessionRecovery,
  saveSessionRecovery,
  sessionRecoveryKey,
  type SessionRecoveryDataV1,
} from "./sessionRecovery";

const AUTHORITY = "https://issuer.example.invalid";
const USER_A_KEY = JSON.stringify([AUTHORITY, "user-a"]);
const USER_B_KEY = JSON.stringify([AUTHORITY, "user-b"]);

function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    slug: "job-1",
    title: "Frontend Engineer",
    company_name: "Example GmbH",
    location: ["Berlin", "Potsdam"],
    remote: false,
    tags: ["react", "typescript"],
    url: "https://example.invalid/jobs/1",
    source: ["arbeitnow"],
    description: "<p>HTML description</p>",
    descriptionPlain: "Plain description for the job",
    ...overrides,
  };
}

function watchlistData(entries: WatchlistJobSnapshot[]): SessionRecoveryDataV1 {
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
    watchlist: encodeWatchlist(entries),
  };
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

afterEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

describe("JOB_WATCHLIST_CONTRACT — unit", () => {
  it("adds, removes and prevents duplicate bookmarks without mutating the previous list", () => {
    const job = makeJob();
    const empty: WatchlistJobSnapshot[] = [];
    const added = toggleWatchlistEntry(empty, job);
    expect(empty).toEqual([]);
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({
      slug: "job-1",
      title: "Frontend Engineer",
      company_name: "Example GmbH",
      location: ["Berlin", "Potsdam"],
      url: "https://example.invalid/jobs/1",
      source: ["arbeitnow"],
      descriptionPlain: "Plain description for the job",
    });
    expect(isJobWatchlisted(added, "job-1")).toBe(true);

    // Same slug again removes the bookmark (toggle), never duplicates it.
    const removed = toggleWatchlistEntry(added, job);
    expect(removed).toEqual([]);
    expect(isJobWatchlisted(removed, "job-1")).toBe(false);

    const two = toggleWatchlistEntry(added, makeJob({ slug: "job-2", title: "Second" }));
    expect(two.map((entry) => entry.slug)).toEqual(["job-2", "job-1"]);
    expect(removeWatchlistEntry(two, "job-1").map((entry) => entry.slug)).toEqual(["job-2"]);
    expect(removeWatchlistEntry(two, "missing")).toBe(two);
  });

  it("stores only the minimal allowlisted snapshot fields and never raw CV/letter/tokens", () => {
    const job = makeJob() as Job & Record<string, unknown>;
    job.letterText = "CV SECRET TEXT";
    job.access_token = "secret-token";
    job.file = "PDFBYTES";
    const snapshot = buildWatchlistSnapshot(job);
    expect(snapshot).not.toBeNull();
    const encoded = encodeWatchlistEntry(snapshot as WatchlistJobSnapshot) ?? "";
    expect(encoded.length).toBeLessThanOrEqual(JOB_WATCHLIST_ENTRY_MAX_LENGTH);
    const parsed = JSON.parse(encoded) as Record<string, unknown>;
    expect(Object.keys(parsed).sort()).toEqual([
      "company_name",
      "descriptionPlain",
      "location",
      "slug",
      "source",
      "title",
      "url",
    ]);
    expect(encoded).not.toContain("CV SECRET TEXT");
    expect(encoded).not.toContain("secret-token");
    expect(encoded).not.toContain("PDFBYTES");
    expect(encoded).not.toContain("letterText");
    expect(encoded).not.toContain("access_token");
    // When no plain description exists, the HTML variant is the best available.
    const htmlOnly = buildWatchlistSnapshot(
      makeJob({ descriptionPlain: undefined, description: "<p>Only HTML</p>" })
    );
    expect(htmlOnly?.description).toBe("<p>Only HTML</p>");
    expect(htmlOnly?.descriptionPlain).toBeUndefined();
  });

  it("bounds long descriptions and rejects malformed or extended snapshot entries", () => {
    const longJob = makeJob({
      descriptionPlain: "x".repeat(5000),
      title: "T".repeat(500),
    });
    const snapshot = buildWatchlistSnapshot(longJob);
    expect(snapshot).not.toBeNull();
    const encoded = encodeWatchlistEntry(snapshot as WatchlistJobSnapshot) ?? "";
    expect(encoded.length).toBeLessThanOrEqual(JOB_WATCHLIST_ENTRY_MAX_LENGTH);
    const decoded = decodeWatchlistEntry(encoded);
    expect(decoded?.descriptionPlain?.length).toBeLessThanOrEqual(600);

    expect(decodeWatchlistEntry("not-json")).toBeNull();
    expect(decodeWatchlistEntry(JSON.stringify({ slug: "x", token: "bad" }))).toBeNull();
    expect(decodeWatchlistEntry(JSON.stringify({ slug: "", title: "x" }))).toBeNull();
    expect(decodeWatchlist(["not-json", encoded, encoded]).map((entry) => entry.slug)).toEqual([
      snapshot?.slug,
    ]);
  });

  it("caps the watchlist and rebuilds a display-only Job for existing actions", () => {
    let entries: WatchlistJobSnapshot[] = [];
    for (let i = 0; i < JOB_WATCHLIST_MAX_ENTRIES + 5; i += 1) {
      entries = toggleWatchlistEntry(entries, makeJob({ slug: `job-${i}`, title: `Job ${i}` }));
    }
    expect(entries).toHaveLength(JOB_WATCHLIST_MAX_ENTRIES);
    expect(entries[0].slug).toBe(`job-${JOB_WATCHLIST_MAX_ENTRIES + 4}`);
    const job = snapshotToJob(entries[0]);
    expect(job).toMatchObject({
      slug: entries[0].slug,
      title: entries[0].title,
      company_name: "Example GmbH",
      location: ["Berlin", "Potsdam"],
      url: "https://example.invalid/jobs/1",
      source: ["arbeitnow"],
      remote: false,
      tags: [],
    });
  });

  it("round-trips through the approved session recovery watchlist field (string[]) in sessionStorage only", () => {
    const now = 1_800_000_000_000;
    const entries = [buildWatchlistSnapshot(makeJob()) as WatchlistJobSnapshot];
    const data = watchlistData(entries);
    expect(Array.isArray(data.watchlist)).toBe(true);
    expect(typeof data.watchlist?.[0]).toBe("string");
    expect(saveSessionRecovery(null, data, now)).toBe(true);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(1);
    expect(sessionStorage.key(0)).toBe(sessionRecoveryKey(null));
    const restored = readSessionRecovery(null, now + 1000);
    expect(decodeWatchlist(restored?.data.watchlist)).toEqual(entries);
    expect(restored?.createdAt).toBe(now);
    expect(restored?.expiresAt).toBe(now + SESSION_RECOVERY_TTL_MS);
  });

  it("honors the absolute 12h TTL for watchlist recovery data", () => {
    const now = 1_800_000_000_000;
    saveSessionRecovery(null, watchlistData([buildWatchlistSnapshot(makeJob()) as WatchlistJobSnapshot]), now);
    expect(readSessionRecovery(null, now + SESSION_RECOVERY_TTL_MS - 1)).not.toBeNull();
    expect(readSessionRecovery(null, now + SESSION_RECOVERY_TTL_MS)).toBeNull();
    expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).toBeNull();
  });

  it("isolates guest/account watchlists and purges per logout and purpose-scoped consent rules", () => {
    const now = 1_800_000_000_000;
    const entries = [buildWatchlistSnapshot(makeJob()) as WatchlistJobSnapshot];
    saveSessionRecovery(null, watchlistData(entries), now);
    saveSessionRecovery(USER_A_KEY, watchlistData(entries), now);
    saveSessionRecovery(USER_B_KEY, watchlistData(entries), now);

    // Guest and account keys stay separate; foreign keys are removed on switch.
    clearOtherSessionRecoveries(USER_A_KEY);
    expect(readSessionRecovery(USER_A_KEY, now + 1000)).not.toBeNull();
    expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).toBeNull();
    expect(sessionStorage.getItem(sessionRecoveryKey(USER_B_KEY) ?? "")).toBeNull();

    // Purpose-scoped consent withdrawal keeps the watchlist slice per contract.
    expect(clearSessionRecoveryForPurpose("cv-storage")).toBe(1);
    expect(decodeWatchlist(readSessionRecovery(USER_A_KEY, now + 1000)?.data.watchlist)).toHaveLength(1);
    saveSessionRecovery(
      USER_A_KEY,
      { ...watchlistData(entries), selectedSavedSearchId: null },
      now
    );
    expect(clearSessionRecoveryForPurpose("search-profile-storage")).toBe(1);
    expect(decodeWatchlist(readSessionRecovery(USER_A_KEY, now + 1000)?.data.watchlist)).toHaveLength(1);
    expect(clearSessionRecoveryForPurpose("application-storage")).toBe(0);
    expect(decodeWatchlist(readSessionRecovery(USER_A_KEY, now + 1000)?.data.watchlist)).toHaveLength(1);

    // Logout/identity switch clears the watchlist recovery key.
    clearSessionRecoveryForProfile(USER_A_KEY);
    expect(readSessionRecovery(USER_A_KEY, now + 1000)).toBeNull();
    clearSessionRecovery();
    expect(sessionStorage.length).toBe(0);
  });
});
