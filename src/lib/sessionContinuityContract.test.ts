// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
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

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  clearDemoMode();
  clearCareerContextSession();
});

afterEach(() => {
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
});
