import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "../types";
import {
  CV_LISTS_TTL_MS,
  deleteCvProfileBucket,
  readCvProfileLists,
  resetCvProfileLists,
  restoreCvProfileBucket,
  saveCvAtsProfile,
  saveCvSearchProfile,
  snapshotCvProfileBuckets,
} from "./cvProfileStore";
import {
  SESSION_RECOVERY_TTL_MS,
  readSessionRecovery,
  saveSessionRecovery,
  removeCvFromSessionRecovery,
  type SessionRecoveryDataV1,
} from "./sessionRecovery";

const profile: Profile = {
  skills: "React, TypeScript",
  targetRoles: ["Frontend"],
  city: "Berlin",
  radiusKm: 25,
  workModes: [],
  employmentTypes: ["full_time"],
};

beforeEach(() => {
  resetCvProfileLists();
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("CV_PROFILE_LIFECYCLE_CONTRACT", () => {
  it("keeps the fixed 12h memory window without extending it on later saves", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    saveCvSearchProfile("hash-1", "Eins", profile);
    vi.setSystemTime(1_000_000 + 11 * 60 * 60 * 1000);
    saveCvSearchProfile("hash-1", "Zwei", profile);
    vi.setSystemTime(1_000_000 + CV_LISTS_TTL_MS + 1);
    expect(readCvProfileLists("hash-1").searchProfiles).toEqual([]);
    expect(readCvProfileLists("hash-1").atsProfiles).toEqual([]);
  });

  it("memory TTL is not mobile session recovery: a fresh JS heap (reload/tab discard) starts empty", async () => {
    saveCvSearchProfile("hash-1", "Eins", profile);
    saveCvAtsProfile("hash-1", "ATS Eins", ["React"], ["Frontend"]);
    expect(readCvProfileLists("hash-1").searchProfiles).toHaveLength(1);

    vi.resetModules();
    const reloaded = await import("./cvProfileStore");
    expect(reloaded.CV_LISTS_TTL_MS).toBe(CV_LISTS_TTL_MS);
    expect(reloaded.readCvProfileLists("hash-1").searchProfiles).toEqual([]);
    expect(reloaded.readCvProfileLists("hash-1").atsProfiles).toEqual([]);
  });

  it("does not write CV profile lists into localStorage or sessionStorage", () => {
    const localSet = vi.spyOn(Storage.prototype, "setItem");
    saveCvSearchProfile("hash-1", "Eins", profile, "desc");
    saveCvAtsProfile("hash-1", "ATS", ["React"], ["Frontend"]);
    expect(localSet).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("explicit single-CV deletion removes only that CV hash bucket", () => {
    saveCvSearchProfile("hash-1", "Eins", profile);
    saveCvAtsProfile("hash-1", "ATS Eins", ["React"], ["Frontend"]);
    saveCvSearchProfile("hash-2", "Zwei", profile);

    expect(deleteCvProfileBucket("hash-1")).toBe(true);
    expect(readCvProfileLists("hash-1").searchProfiles).toEqual([]);
    expect(readCvProfileLists("hash-1").atsProfiles).toEqual([]);
    expect(readCvProfileLists("hash-2").searchProfiles).toHaveLength(1);
    expect(deleteCvProfileBucket("hash-1")).toBe(false);
    expect(deleteCvProfileBucket(null)).toBe(false);
  });

  it("explicit reset clears every CV bucket immediately (CV data removal / logout)", () => {
    saveCvSearchProfile("hash-1", "Eins", profile);
    saveCvSearchProfile("hash-2", "Zwei", profile);
    resetCvProfileLists();
    expect(readCvProfileLists("hash-1").searchProfiles).toEqual([]);
    expect(readCvProfileLists("hash-2").searchProfiles).toEqual([]);
  });

  it("restores the approved derived profile buckets across a fresh heap with the absolute expiry preserved", () => {
    vi.useFakeTimers();
    vi.setSystemTime(2_000_000);
    saveCvSearchProfile("hash-1", "Eins", profile, "desc");
    saveCvAtsProfile("hash-1", "ATS Eins", ["React"], ["Frontend"], null);
    const snapshot = snapshotCvProfileBuckets(2_000_000);
    expect(snapshot["hash-1"].searchProfiles).toHaveLength(1);
    expect(snapshot["hash-1"].atsProfiles).toHaveLength(1);

    // Fresh heap after reload: memory Map is empty, recovery rehydrates it.
    resetCvProfileLists();
    expect(readCvProfileLists("hash-1").searchProfiles).toEqual([]);
    expect(
      restoreCvProfileBucket(
        "hash-1",
        snapshot["hash-1"],
        snapshot["hash-1"].expiresAt,
        2_000_000 + 1000
      )
    ).toBe(true);
    const restored = readCvProfileLists("hash-1", 2_000_000 + 1000);
    expect(restored.searchProfiles[0].name).toBe("Eins");
    expect(restored.searchProfiles[0].description).toBe("desc");
    expect(restored.atsProfiles[0].skills).toEqual(["React"]);

    // A bucket already past its absolute expiry is never restored.
    resetCvProfileLists();
    expect(
      restoreCvProfileBucket(
        "hash-1",
        snapshot["hash-1"],
        snapshot["hash-1"].expiresAt,
        2_000_000 + CV_LISTS_TTL_MS + 1
      )
    ).toBe(false);
    expect(readCvProfileLists("hash-1", 2_000_000 + CV_LISTS_TTL_MS + 1).searchProfiles).toEqual([]);
  });

  it("M4: in-memory profile caps stay representable in the recovery parse allowlist", () => {
    const now = Date.now();
    for (let index = 0; index < 10; index += 1) {
      expect(saveCvSearchProfile(`hash-${index}`, `P${index}`, profile)).not.toBeNull();
    }
    expect(saveCvSearchProfile("hash-10", "P10", profile)).toBeNull();

    resetCvProfileLists();
    const longDescription = "d".repeat(1500);
    saveCvSearchProfile("hash-1", "One", profile, longDescription);
    expect(readCvProfileLists("hash-1").searchProfiles[0].description).toHaveLength(1000);
    const manySkills = Array.from({ length: 150 }, (_, index) => `skill-${index}`);
    const ats = saveCvAtsProfile("hash-1", "ATS", manySkills, ["Frontend"], null, {
      schemaVersion: 1,
      requiredSkills: manySkills,
    });
    expect(ats?.skills).toHaveLength(100);
    expect(ats?.criteria?.requiredSkills).toHaveLength(100);

    const snapshot = snapshotCvProfileBuckets(now);
    expect(
      saveSessionRecovery(
        null,
        {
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
          cvBuckets: snapshot,
          manualProfiles: [],
        },
        now
      )
    ).toBe(true);
  });

  it("single-CV deletion also prunes only that CV's recovered session recovery slice", () => {
    const now = Date.now();
    const data: SessionRecoveryDataV1 = {
      documents: [
        { id: "cv-1", name: "one.pdf", size: 10, selected: true, hash: "hash-1", processedAt: 1 },
        { id: "cv-2", name: "two.pdf", size: 20, selected: false, hash: "hash-2", processedAt: 2 },
      ],
      selectedDocumentIds: ["cv-1"],
      consentGiven: true,
      anonymizationMode: "anonymized",
      processingGoal: "ats",
      selectedSkills: [],
      suggestedProfile: null,
      cvProfile: null,
      selectedProfile: null,
      selectedSavedSearchId: "sp-1",
      activeAtsEntryId: null,
      cvBuckets: {
        "hash-1": {
          expiresAt: now + SESSION_RECOVERY_TTL_MS,
          searchProfiles: [{ id: "sp-1", name: "One", savedAt: now, profile }],
          atsProfiles: [],
        },
        "hash-2": {
          expiresAt: now + SESSION_RECOVERY_TTL_MS,
          searchProfiles: [{ id: "sp-2", name: "Two", savedAt: now, profile }],
          atsProfiles: [],
        },
      },
      manualProfiles: [],
    };
    saveSessionRecovery(null, data, now);
    removeCvFromSessionRecovery(null, { documentId: "cv-1", hash: "hash-1" });
    const record = readSessionRecovery(null, now + 1);
    expect(record?.data.documents.map((doc) => doc.id)).toEqual(["cv-2"]);
    expect(Object.keys(record?.data.cvBuckets ?? {})).toEqual(["hash-2"]);
    expect(record?.data.selectedSavedSearchId).toBeNull();
    expect(record?.createdAt).toBe(now);
    expect(record?.expiresAt).toBe(now + SESSION_RECOVERY_TTL_MS);
    expect(deleteCvProfileBucket("hash-2")).toBe(false);
  });
});
