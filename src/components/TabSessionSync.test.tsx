// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TabSessionSync from "./TabSessionSync";

const authState = vi.hoisted(() => ({
  current: {} as Record<string, unknown>,
}));

vi.mock("react-oidc-context", () => ({
  useAuth: () => authState.current,
}));

function makeAuth(overrides: Record<string, unknown> = {}) {
  return {
    isAuthenticated: true,
    user: { expired: false },
    clearStaleState: vi.fn(async () => undefined),
    signinSilent: vi.fn(async () => undefined),
    events: { unload: vi.fn(async () => undefined) },
    removeUser: vi.fn(async () => undefined),
    ...overrides,
  };
}

function setVisibility(state: "hidden" | "visible") {
  Object.defineProperty(document, "visibilityState", { configurable: true, value: state });
  document.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  sessionStorage.clear();
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
});

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

describe("SESSION_CONTINUITY_CONTRACT", () => {
  it("revalidates an expired user on mount after reload/bfcache restoration", async () => {
    const auth = makeAuth({ user: { expired: true } });
    authState.current = auth;
    render(<TabSessionSync />);
    expect(auth.clearStaleState).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(auth.signinSilent).toHaveBeenCalledTimes(1));
  });

  it("does not call signinSilent for a fresh user on mount or visibility events", async () => {
    const auth = makeAuth({ user: { expired: false } });
    authState.current = auth;
    render(<TabSessionSync />);
    act(() => setVisibility("hidden"));
    act(() => setVisibility("visible"));
    act(() => window.dispatchEvent(new Event("pageshow")));
    expect(auth.signinSilent).not.toHaveBeenCalled();
  });

  it("revalidates an expired user on pageshow after pagehide and visibilitychange", async () => {
    const auth = makeAuth();
    authState.current = auth;
    render(<TabSessionSync />);
    expect(auth.signinSilent).not.toHaveBeenCalled();

    act(() => {
      setVisibility("hidden");
      window.dispatchEvent(new Event("pagehide"));
    });
    auth.user = { expired: true };
    act(() => window.dispatchEvent(new Event("pageshow")));
    await waitFor(() => expect(auth.signinSilent).toHaveBeenCalledTimes(1));

    act(() => setVisibility("visible"));
    await waitFor(() => expect(auth.signinSilent).toHaveBeenCalledTimes(2));
  });

  it("never resurrects an identity when a logout tombstone survived reload", async () => {
    sessionStorage.setItem("mj-tab-session-ended-at", String(Date.now()));
    const auth = makeAuth({ user: { expired: true } });
    authState.current = auth;
    render(<TabSessionSync />);
    await waitFor(() => expect(auth.events.unload).toHaveBeenCalledTimes(1));
    expect(auth.signinSilent).not.toHaveBeenCalled();
  });
});
