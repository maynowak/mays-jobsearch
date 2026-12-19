import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCareerDashboardTheme } from "./useCareerDashboardTheme";
import {
  CAREER_DASHBOARD_DARK_SCHEME_QUERY,
  CAREER_DASHBOARD_THEME_STORAGE_KEY,
  type CareerDashboardThemeSelection,
} from "../lib/career/dashboardTheme";

type ChangeListener = (event: MediaQueryListEvent) => void;

interface MatchMediaController {
  readonly matches: () => boolean;
  readonly addEventListener: ReturnType<typeof vi.fn>;
  readonly removeEventListener: ReturnType<typeof vi.fn>;
  readonly emit: (matches: boolean) => void;
  readonly media: string;
}

const originalMatchMediaDescriptor = Object.getOwnPropertyDescriptor(window, "matchMedia");

function installMatchMedia(initialDark: boolean): MatchMediaController {
  let dark = initialDark;
  const listeners = new Set<ChangeListener>();
  const addEventListener = vi.fn((type: string, listener: ChangeListener) => {
    if (type === "change") listeners.add(listener);
  });
  const removeEventListener = vi.fn((type: string, listener: ChangeListener) => {
    if (type === "change") listeners.delete(listener);
  });
  const mediaQueryList = {
    get matches() {
      return dark;
    },
    media: CAREER_DASHBOARD_DARK_SCHEME_QUERY,
    onchange: null,
    addEventListener,
    removeEventListener,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(() => true),
  };
  const matchMedia = vi.fn((query: string) => {
    expect(query).toBe(CAREER_DASHBOARD_DARK_SCHEME_QUERY);
    return mediaQueryList;
  });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: matchMedia,
  });
  return {
    matches: () => dark,
    addEventListener,
    removeEventListener,
    media: CAREER_DASHBOARD_DARK_SCHEME_QUERY,
    emit: (next: boolean) => {
      dark = next;
      for (const listener of [...listeners]) {
        listener({ matches: next, media: CAREER_DASHBOARD_DARK_SCHEME_QUERY } as MediaQueryListEvent);
      }
    },
  };
}

function installMissingMatchMedia(): void {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: undefined,
  });
}

function restoreMatchMedia(): void {
  if (originalMatchMediaDescriptor) {
    Object.defineProperty(window, "matchMedia", originalMatchMediaDescriptor);
  } else {
    delete (window as unknown as { matchMedia?: unknown }).matchMedia;
  }
}

beforeEach(() => {
  window.localStorage.removeItem(CAREER_DASHBOARD_THEME_STORAGE_KEY);
});

afterEach(() => {
  cleanup();
  restoreMatchMedia();
  vi.restoreAllMocks();
  window.localStorage.removeItem(CAREER_DASHBOARD_THEME_STORAGE_KEY);
});

describe("useCareerDashboardTheme — auto and system scheme", () => {
  it("defaults to auto, resolves light/dark from matchMedia and follows live changes without reload", () => {
    const media = installMatchMedia(false);
    const { result, unmount } = renderHook(() => useCareerDashboardTheme());
    expect(result.current.selection).toBe("auto");
    expect(result.current.prefersDark).toBe(false);
    expect(result.current.effectiveTheme).toBe("premium-light");
    expect(media.addEventListener).toHaveBeenCalledTimes(1);
    expect(media.addEventListener).toHaveBeenCalledWith("change", expect.any(Function));

    act(() => media.emit(true));
    expect(result.current.prefersDark).toBe(true);
    expect(result.current.selection).toBe("auto");
    expect(result.current.effectiveTheme).toBe("premium-light-2.5d");

    act(() => media.emit(false));
    expect(result.current.prefersDark).toBe(false);
    expect(result.current.effectiveTheme).toBe("premium-light");

    unmount();
    expect(media.removeEventListener).toHaveBeenCalledTimes(1);
  });

  it("starts dark-aware when the OS already prefers dark", () => {
    installMatchMedia(true);
    const { result } = renderHook(() => useCareerDashboardTheme());
    expect(result.current.selection).toBe("auto");
    expect(result.current.prefersDark).toBe(true);
    expect(result.current.effectiveTheme).toBe("premium-light-2.5d");
  });
});

describe("useCareerDashboardTheme — manual selection and persistence", () => {
  it("persists manual selections, applies them immediately and keeps them over OS changes", () => {
    const media = installMatchMedia(false);
    const { result, unmount } = renderHook(() => useCareerDashboardTheme());

    act(() => result.current.setSelection("premium-indigo"));
    expect(result.current.selection).toBe("premium-indigo");
    expect(result.current.effectiveTheme).toBe("premium-indigo");
    expect(window.localStorage.getItem(CAREER_DASHBOARD_THEME_STORAGE_KEY)).toBe("premium-indigo");

    act(() => media.emit(true));
    expect(result.current.prefersDark).toBe(true);
    expect(result.current.effectiveTheme).toBe("premium-indigo");

    unmount();
    // Remount simulates a reload without the test runner reloading anything.
    const reloaded = renderHook(() => useCareerDashboardTheme());
    expect(reloaded.result.current.selection).toBe("premium-indigo");
    expect(reloaded.result.current.effectiveTheme).toBe("premium-indigo");
  });

  it("supports all four manual themes and resetToAuto follows the OS again", () => {
    const media = installMatchMedia(true);
    const { result } = renderHook(() => useCareerDashboardTheme());
    const themes = [
      "premium-light",
      "premium-indigo",
      "premium-light-2.5d",
      "premium-dark",
    ] as const;
    for (const theme of themes) {
      act(() => result.current.setSelection(theme));
      expect(result.current.selection).toBe(theme);
      expect(result.current.effectiveTheme).toBe(theme);
      expect(window.localStorage.getItem(CAREER_DASHBOARD_THEME_STORAGE_KEY)).toBe(theme);
    }

    act(() => result.current.resetToAuto());
    expect(result.current.selection).toBe("auto");
    expect(window.localStorage.getItem(CAREER_DASHBOARD_THEME_STORAGE_KEY)).toBe("auto");
    expect(result.current.effectiveTheme).toBe("premium-light-2.5d");

    act(() => media.emit(false));
    expect(result.current.effectiveTheme).toBe("premium-light");
  });

  it("treats invalid stored values as auto", () => {
    installMatchMedia(false);
    window.localStorage.setItem(CAREER_DASHBOARD_THEME_STORAGE_KEY, "not-a-theme");
    const { result } = renderHook(() => useCareerDashboardTheme());
    expect(result.current.selection).toBe("auto");
    expect(result.current.effectiveTheme).toBe("premium-light");
  });

  it("ignores invalid setSelection values without writing storage", () => {
    installMatchMedia(false);
    window.localStorage.setItem(CAREER_DASHBOARD_THEME_STORAGE_KEY, "auto");
    const { result } = renderHook(() => useCareerDashboardTheme());
    act(() => result.current.setSelection("dark" as unknown as CareerDashboardThemeSelection));
    expect(result.current.selection).toBe("auto");
    expect(result.current.effectiveTheme).toBe("premium-light");
    expect(window.localStorage.getItem(CAREER_DASHBOARD_THEME_STORAGE_KEY)).toBe("auto");
  });
});

describe("useCareerDashboardTheme — cross-tab sync and missing platform APIs", () => {
  it("syncs selection from a storage event for the theme key and ignores other keys", () => {
    installMatchMedia(false);
    const { result } = renderHook(() => useCareerDashboardTheme());
    expect(result.current.selection).toBe("auto");

    window.localStorage.setItem(CAREER_DASHBOARD_THEME_STORAGE_KEY, "premium-light-2.5d");
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CAREER_DASHBOARD_THEME_STORAGE_KEY,
          newValue: "premium-light-2.5d",
        }),
      );
    });
    expect(result.current.selection).toBe("premium-light-2.5d");
    expect(result.current.effectiveTheme).toBe("premium-light-2.5d");

    window.localStorage.setItem(CAREER_DASHBOARD_THEME_STORAGE_KEY, "premium-dark");
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: "some.unrelated.key", newValue: "premium-dark" }),
      );
    });
    expect(result.current.selection).toBe("premium-light-2.5d");

    window.localStorage.setItem(CAREER_DASHBOARD_THEME_STORAGE_KEY, "auto");
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
    });
    expect(result.current.selection).toBe("auto");
    expect(result.current.effectiveTheme).toBe("premium-light");
  });

  it("is safe when matchMedia is missing or throws", () => {
    installMissingMatchMedia();
    const first = renderHook(() => useCareerDashboardTheme());
    expect(first.result.current.selection).toBe("auto");
    expect(first.result.current.prefersDark).toBe(false);
    expect(first.result.current.effectiveTheme).toBe("premium-light");
    act(() => first.result.current.setSelection("premium-dark"));
    expect(first.result.current.effectiveTheme).toBe("premium-dark");
    first.unmount();

    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: () => {
        throw new Error("matchMedia blocked");
      },
    });
    const second = renderHook(() => useCareerDashboardTheme());
    expect(second.result.current.prefersDark).toBe(false);
    expect(second.result.current.selection).toBe("premium-dark");
    expect(second.result.current.effectiveTheme).toBe("premium-dark");
  });

  it("is safe when localStorage throws on read and write", () => {
    installMatchMedia(false);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "QuotaExceededError");
    });
    const { result } = renderHook(() => useCareerDashboardTheme());
    expect(result.current.selection).toBe("auto");
    expect(result.current.effectiveTheme).toBe("premium-light");
    act(() => result.current.setSelection("premium-indigo"));
    expect(result.current.selection).toBe("premium-indigo");
    expect(result.current.effectiveTheme).toBe("premium-indigo");
  });
});
