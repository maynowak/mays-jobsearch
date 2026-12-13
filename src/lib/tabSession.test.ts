import { afterEach, describe, expect, it } from "vitest";
import { isValidTabUserRaw, markLoginIntent, tabSessionStore } from "./tabSession";
import { CAREER_CONTEXT_SESSION_KEY } from "./career/contextSession";

const AUTHORITY = "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O";
const KEY = `user:${AUTHORITY}:5hb3f6dj5ialg77jf4blur9g6g`;
const raw = JSON.stringify({
  access_token: "synthetic-access",
  token_type: "Bearer",
  profile: { iss: AUTHORITY, sub: "synthetic-user" },
  expires_at: Math.floor(Date.now() / 1000) + 3600,
});

afterEach(() => {
  sessionStorage.clear();
});

describe("tab session store guards", () => {
  it("accepts a complete user payload and rejects malformed/foreign payloads", () => {
    expect(isValidTabUserRaw(raw)).toBe(true);
    expect(isValidTabUserRaw(JSON.stringify({ access_token: "x", token_type: "Bearer", profile: { iss: "other", sub: "x" }, expires_at: 1 }))).toBe(false);
    expect(isValidTabUserRaw(JSON.stringify({ profile: { iss: AUTHORITY, sub: "x" } }))).toBe(false);
    expect(isValidTabUserRaw("not-json")).toBe(false);
  });

  it("does not write or expose non-user keys", async () => {
    await tabSessionStore.set("not-an-oidc-key", "secret");
    expect(await tabSessionStore.get("not-an-oidc-key")).toBeNull();
    expect(await tabSessionStore.getAllKeys()).toEqual([]);
  });

  it("clears the user after a local logout and blocks stale reads", async () => {
    await tabSessionStore.set(KEY, raw);
    expect(await tabSessionStore.get(KEY)).toBe(raw);
    await tabSessionStore.remove(KEY);
    expect(await tabSessionStore.get(KEY)).toBeNull();
    expect(await tabSessionStore.getAllKeys()).not.toContain(KEY);

    // A stale refresh must not resurrect a revoked session.
    await tabSessionStore.set(KEY, raw);
    expect(await tabSessionStore.get(KEY)).toBeNull();

    // An explicit new login may start a new tab session.
    markLoginIntent();
    await tabSessionStore.set(KEY, raw);
    expect(await tabSessionStore.get(KEY)).toBe(raw);
  });

  it("clears the career session context on local and remote logout", async () => {
    sessionStorage.setItem(CAREER_CONTEXT_SESSION_KEY, "personal-context");
    await tabSessionStore.set(KEY, raw);
    await tabSessionStore.remove(KEY);
    expect(sessionStorage.getItem(CAREER_CONTEXT_SESSION_KEY)).toBeNull();

    sessionStorage.setItem(CAREER_CONTEXT_SESSION_KEY, "personal-context");
    tabSessionStore.applyRemoteLogout();
    expect(sessionStorage.getItem(CAREER_CONTEXT_SESSION_KEY)).toBeNull();
  });

});
