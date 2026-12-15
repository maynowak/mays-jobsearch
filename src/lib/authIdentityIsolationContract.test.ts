// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  deriveAuthProfileKey,
  isVerifiedAuthProfileKey,
  UNVERIFIED_AUTH_KEY,
} from "./authIdentity";
import { signOut } from "./authFlow";
import {
  careerContextSessionKey,
  clearCareerContextSession,
  clearOtherCareerContextSessions,
  readCareerContextSession,
  writeCareerContextSession,
} from "./career/contextSession";
import { createCareerContext } from "./career/knowledge";
import { isValidTabUserRaw, markLoginIntent, tabSessionStore } from "./tabSession";
import {
  SESSION_RECOVERY_KEY_PREFIX,
  SESSION_RECOVERY_TTL_MS,
  clearOtherSessionRecoveries,
  readSessionRecovery,
  saveSessionRecovery,
  sessionRecoveryKey,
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
  const base = createCareerContext({ documentId: "identity-contract", asOf: "2026-12-15" });
  return {
    ...base,
    sources: [{ id: "src-user", type: "user_statement" as const, label: "Synthetic", synthetic: true, sensitivity: "personal" as const }],
    facts: [{ id: "fact-1", category: "skill" as const, statement: fact, evidenceStatus: "self_reported" as const, sourceIds: ["src-user"], reviewStatus: "pending_user_review" as const, synthetic: true }],
  };
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

afterEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("AUTH_IDENTITY_ISOLATION_CONTRACT", () => {
  it("derives identity only from verified iss + sub and marks unverified auth explicitly", () => {
    expect(deriveAuthProfileKey(false, { iss: "iss", sub: "sub" })).toBeNull();
    expect(deriveAuthProfileKey(true, { iss: "iss" })).toBe(UNVERIFIED_AUTH_KEY);
    expect(deriveAuthProfileKey(true, { sub: "sub" })).toBe(UNVERIFIED_AUTH_KEY);
    expect(deriveAuthProfileKey(true, { iss: "iss", sub: "sub", email: "x@example.invalid" })).toBe(
      JSON.stringify(["iss", "sub"])
    );
    expect(isVerifiedAuthProfileKey(UNVERIFIED_AUTH_KEY)).toBe(false);
    expect(isVerifiedAuthProfileKey(null)).toBe(false);
    expect(isVerifiedAuthProfileKey(JSON.stringify(["iss", "sub"]))).toBe(true);
  });

  it("keeps auth:unverified non-persistent in sessionStorage and removes stale unverified keys", () => {
    const key = careerContextSessionKey(UNVERIFIED_AUTH_KEY);
    sessionStorage.setItem(key, JSON.stringify(context("Stale")));
    expect(readCareerContextSession(UNVERIFIED_AUTH_KEY)).toBeNull();
    expect(sessionStorage.getItem(key)).toBeNull();

    writeCareerContextSession(UNVERIFIED_AUTH_KEY, context("Blocked") as never);
    expect(sessionStorage.getItem(key)).toBeNull();
  });

  it("binds career context session keys to the exact identity", () => {
    writeCareerContextSession("identity-a", context("A fact") as never);
    expect(readCareerContextSession("identity-a")?.facts[0]?.statement).toBe("A fact");
    expect(readCareerContextSession("identity-b")).toBeNull();
    clearOtherCareerContextSessions("identity-b");
    expect(readCareerContextSession("identity-a")).toBeNull();
  });

  it("rejects malformed, foreign-issuer and empty-subject OIDC payloads in the tab user store", () => {
    expect(isValidTabUserRaw(rawUser)).toBe(true);
    expect(isValidTabUserRaw("not-json")).toBe(false);
    const foreign = JSON.parse(rawUser) as { profile: { iss: string } };
    foreign.profile.iss = "https://other.invalid";
    expect(isValidTabUserRaw(JSON.stringify(foreign))).toBe(false);
    const emptySub = JSON.parse(rawUser) as { profile: { sub: string } };
    emptySub.profile.sub = "";
    expect(isValidTabUserRaw(JSON.stringify(emptySub))).toBe(false);
  });

  it("clears every career context of the tab on local and remote logout", async () => {
    writeCareerContextSession("identity-a", context("A") as never);
    await tabSessionStore.set(USER_KEY, rawUser);
    await tabSessionStore.remove(USER_KEY);
    expect(sessionStorage.getItem(careerContextSessionKey("identity-a"))).toBeNull();

    writeCareerContextSession("identity-a", context("A") as never);
    writeCareerContextSession("identity-b", context("B") as never);
    tabSessionStore.applyRemoteLogout();
    expect(sessionStorage.getItem(careerContextSessionKey("identity-a"))).toBeNull();
    expect(sessionStorage.getItem(careerContextSessionKey("identity-b"))).toBeNull();
    expect(await tabSessionStore.get(USER_KEY)).toBeNull();
  });

  it("blocks stale writes after logout until an explicit new login intent", async () => {
    await tabSessionStore.set(USER_KEY, rawUser);
    await tabSessionStore.remove(USER_KEY);
    await tabSessionStore.set(USER_KEY, rawUser);
    expect(await tabSessionStore.get(USER_KEY)).toBeNull();
    markLoginIntent();
    await tabSessionStore.set(USER_KEY, rawUser);
    expect(await tabSessionStore.get(USER_KEY)).toBe(rawUser);
  });

  it("signOut clears the career context before the redirect and falls back to local removeUser", async () => {
    writeCareerContextSession("identity-a", context("A") as never);
    const signoutRedirect = vi.fn(async () => undefined);
    await signOut({ signoutRedirect });
    expect(sessionStorage.getItem(careerContextSessionKey("identity-a"))).toBeNull();

    writeCareerContextSession("identity-a", context("A") as never);
    const removeUser = vi.fn(async () => undefined);
    await signOut({
      signoutRedirect: vi.fn(async () => { throw new Error("offline"); }),
      removeUser,
    });
    expect(removeUser).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(careerContextSessionKey("identity-a"))).toBeNull();
  });

  it("clears the tab career context without touching unrelated storage keys", () => {
    localStorage.setItem("mj-lang", "de");
    sessionStorage.setItem("unrelated", "keep");
    writeCareerContextSession("identity-a", context("A") as never);
    clearCareerContextSession();
    expect(sessionStorage.getItem("unrelated")).toBe("keep");
    expect(localStorage.getItem("mj-lang")).toBe("de");
  });

  it("binds recovery keys to one identity and clears recovery on logout, remote logout and signOut", async () => {
    const NOW = 4_000_000;
    const profileKeyA = JSON.stringify(["https://issuer.example.invalid", "user-a"]);
    const profileKeyB = JSON.stringify(["https://issuer.example.invalid", "user-b"]);
    const data: SessionRecoveryDataV1 = {
      documents: [
        { id: "cv-1", name: "cv.pdf", size: 100, selected: true, hash: "hash-1", processedAt: 3 },
      ],
      selectedDocumentIds: ["cv-1"],
      consentGiven: true,
      anonymizationMode: "anonymized",
      processingGoal: "ats",
      selectedSkills: ["React"],
      suggestedProfile: null,
      cvProfile: {
        skills: "React",
        targetRoles: ["Frontend"],
        city: "Berlin",
        radiusKm: null,
        workModes: [],
        employmentTypes: ["full_time"],
      },
      selectedProfile: null,
      selectedSavedSearchId: null,
      activeAtsEntryId: null,
      cvBuckets: {},
      manualProfiles: [],
    };

    saveSessionRecovery(null, data, NOW);
    saveSessionRecovery(profileKeyA, data, NOW);
    // Foreign identity (B) never reads A's or the guest's record.
    expect(readSessionRecovery(profileKeyB, NOW + 1)).toBeNull();
    expect(readSessionRecovery(profileKeyA, NOW + 1)?.data.documents).toHaveLength(1);
    clearOtherSessionRecoveries(profileKeyA);
    expect(sessionStorage.getItem(sessionRecoveryKey(null) ?? "")).toBeNull();
    expect(sessionStorage.getItem(sessionRecoveryKey(profileKeyA) ?? "")).not.toBeNull();

    await tabSessionStore.set(USER_KEY, rawUser);
    saveSessionRecovery(profileKeyA, data, NOW);
    await tabSessionStore.remove(USER_KEY);
    expect(Object.keys(sessionStorage).filter((key) => key.startsWith(SESSION_RECOVERY_KEY_PREFIX))).toEqual([]);

    saveSessionRecovery(profileKeyA, data, NOW);
    tabSessionStore.applyRemoteLogout();
    expect(readSessionRecovery(profileKeyA, NOW + 1)).toBeNull();
    expect(readSessionRecovery(null, NOW + 1)).toBeNull();

    saveSessionRecovery(profileKeyA, data, NOW);
    await signOut({ signoutRedirect: vi.fn(async () => undefined) });
    expect(Object.keys(sessionStorage).filter((key) => key.startsWith(SESSION_RECOVERY_KEY_PREFIX))).toEqual([]);
    expect(SESSION_RECOVERY_TTL_MS).toBe(12 * 60 * 60 * 1000);
  });
});
