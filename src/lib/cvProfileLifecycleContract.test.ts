import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "../types";
import {
  CV_LISTS_TTL_MS,
  deleteCvProfileBucket,
  readCvProfileLists,
  resetCvProfileLists,
  saveCvAtsProfile,
  saveCvSearchProfile,
} from "./cvProfileStore";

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
});
