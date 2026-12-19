import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CAREER_DASHBOARD_AUTO_DARK_THEME,
  CAREER_DASHBOARD_AUTO_LIGHT_THEME,
  CAREER_DASHBOARD_DARK_SCHEME_QUERY,
  CAREER_DASHBOARD_THEMES,
  CAREER_DASHBOARD_THEME_STORAGE_KEY,
  getCareerDashboardThemeMeta,
  isCareerDashboardTheme,
  isCareerDashboardThemeSelection,
  readCareerDashboardThemeSelection,
  resolveCareerDashboardTheme,
  writeCareerDashboardThemeSelection,
  type CareerDashboardTheme,
  type CareerDashboardThemeSelection,
} from "./dashboardTheme";

const THEME_IDS: readonly CareerDashboardTheme[] = [
  "premium-light",
  "premium-indigo",
  "premium-light-2.5d",
  "premium-dark",
];

function mockStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  const getItem = vi.fn((key: string) => map.get(key) ?? null);
  const setItem = vi.fn((key: string, value: string) => {
    map.set(key, value);
  });
  const removeItem = vi.fn((key: string) => {
    map.delete(key);
  });
  return {
    map,
    storage: { getItem, setItem, removeItem },
    getItem,
    setItem,
  };
}

describe("career dashboard theme registry", () => {
  it("exposes the exact storage key and media query (UI-only preference)", () => {
    expect(CAREER_DASHBOARD_THEME_STORAGE_KEY).toBe("mays.careerDashboard.theme");
    expect(CAREER_DASHBOARD_DARK_SCHEME_QUERY).toBe("(prefers-color-scheme: dark)");
  });

  it("lists the four approved theme IDs in stable order with complete metadata", () => {
    expect(CAREER_DASHBOARD_THEMES.map((meta) => meta.id)).toEqual(THEME_IDS);
    expect(new Set(CAREER_DASHBOARD_THEMES.map((meta) => meta.id)).size).toBe(4);
    expect(CAREER_DASHBOARD_THEMES.map((meta) => meta.pdfPage)).toEqual([2, 3, 4, 5]);
    expect(CAREER_DASHBOARD_THEMES.map((meta) => [meta.labelDe, meta.labelEn])).toEqual([
      ["Premium Light", "Premium Light"],
      ["Premium Indigo", "Premium Indigo"],
      ["Premium Light 2.5D", "Premium Light 2.5D"],
      ["Premium Dark", "Premium Dark"],
    ]);
    expect(CAREER_DASHBOARD_THEMES.map((meta) => meta.previewCssClass)).toEqual([
      "career-dashboard-theme-switcher__swatch--premium-light",
      "career-dashboard-theme-switcher__swatch--premium-indigo",
      "career-dashboard-theme-switcher__swatch--premium-light-2.5d",
      "career-dashboard-theme-switcher__swatch--premium-dark",
    ]);
    expect(CAREER_DASHBOARD_THEMES.map((meta) => meta.accent)).toEqual([
      "#0A84FF",
      "#8B5CF6",
      "#0A84FF",
      "#42ADFF",
    ]);
    for (const meta of CAREER_DASHBOARD_THEMES) {
      expect(meta.labelDe.length).toBeGreaterThan(0);
      expect(meta.labelEn.length).toBeGreaterThan(0);
      expect(meta.previewCssClass).toContain(meta.id);
      expect(meta.accent).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it("recognizes valid theme IDs and selections and rejects everything else", () => {
    for (const id of THEME_IDS) {
      expect(isCareerDashboardTheme(id)).toBe(true);
      expect(isCareerDashboardThemeSelection(id)).toBe(true);
      expect(getCareerDashboardThemeMeta(id)?.id).toBe(id);
    }
    expect(isCareerDashboardThemeSelection("auto")).toBe(true);
    const invalid: unknown[] = [
      null,
      undefined,
      0,
      "",
      "dark",
      "premium",
      "premium-light ",
      "AUTO",
      ["premium-light"],
      { id: "premium-dark" },
    ];
    for (const value of invalid) {
      expect(isCareerDashboardTheme(value)).toBe(false);
      expect(isCareerDashboardThemeSelection(value)).toBe(false);
    }
    expect(getCareerDashboardThemeMeta("premium-light-2.5d")?.pdfPage).toBe(4);
    expect(getCareerDashboardThemeMeta("unknown" as CareerDashboardTheme)).toBeNull();
  });

  it("resolves auto from the system colour scheme and lets every manual theme win", () => {
    expect(CAREER_DASHBOARD_AUTO_LIGHT_THEME).toBe("premium-light");
    expect(CAREER_DASHBOARD_AUTO_DARK_THEME).toBe("premium-light-2.5d");
    expect(resolveCareerDashboardTheme("auto", false)).toBe("premium-light");
    expect(resolveCareerDashboardTheme("auto", true)).toBe("premium-light-2.5d");

    for (const theme of THEME_IDS) {
      expect(resolveCareerDashboardTheme(theme, false)).toBe(theme);
      expect(resolveCareerDashboardTheme(theme, true)).toBe(theme);
    }
  });
});

describe("career dashboard theme storage helpers", () => {
  it("reads and writes the selection under mays.careerDashboard.theme via an injected storage", () => {
    const mock = mockStorage();
    expect(readCareerDashboardThemeSelection(mock.storage)).toBe("auto");
    expect(writeCareerDashboardThemeSelection("premium-dark", mock.storage)).toBe(true);
    expect(mock.setItem).toHaveBeenCalledTimes(1);
    expect(mock.setItem).toHaveBeenCalledWith("mays.careerDashboard.theme", "premium-dark");
    expect(mock.getItem).toHaveBeenLastCalledWith("mays.careerDashboard.theme");
    expect(readCareerDashboardThemeSelection(mock.storage)).toBe("premium-dark");
    expect(mock.map.get("mays.careerDashboard.theme")).toBe("premium-dark");
    // Only the single UI preference key was written — no personal data keys.
    expect([...mock.map.keys()]).toEqual(["mays.careerDashboard.theme"]);
  });

  it("round-trips every valid selection and maps invalid/missing values to auto", () => {
    const valid: CareerDashboardThemeSelection[] = ["auto", ...THEME_IDS];
    for (const selection of valid) {
      const mock = mockStorage();
      expect(writeCareerDashboardThemeSelection(selection, mock.storage)).toBe(true);
      expect(readCareerDashboardThemeSelection(mock.storage)).toBe(selection);
    }
    for (const raw of ["", "dark", "premium", "  premium-dark ", "null", "{bad}"]) {
      const mock = mockStorage({ "mays.careerDashboard.theme": raw });
      expect(readCareerDashboardThemeSelection(mock.storage)).toBe("auto");
      expect(mock.setItem).not.toHaveBeenCalled();
    }
  });

  it("rejects invalid selections on write without touching storage", () => {
    const mock = mockStorage();
    const invalid = ["dark", "", null, undefined, 123, { id: "premium-dark" }] as unknown[];
    for (const value of invalid) {
      expect(
        writeCareerDashboardThemeSelection(value as CareerDashboardThemeSelection, mock.storage),
      ).toBe(false);
    }
    expect(mock.setItem).not.toHaveBeenCalled();
    expect(mock.map.size).toBe(0);
  });

  it("is safe with throwing storage (read falls back to auto, write returns false)", () => {
    const throwing = {
      getItem: (): string => {
        throw new DOMException("storage blocked", "SecurityError");
      },
      setItem: (): void => {
        throw new DOMException("quota exceeded", "QuotaExceededError");
      },
    };
    expect(readCareerDashboardThemeSelection(throwing)).toBe("auto");
    expect(writeCareerDashboardThemeSelection("premium-indigo", throwing)).toBe(false);
  });

  it("persists a non-sensitive UI-only preference in window.localStorage by default", () => {
    const key = CAREER_DASHBOARD_THEME_STORAGE_KEY;
    window.localStorage.removeItem(key);
    expect(readCareerDashboardThemeSelection()).toBe("auto");
    expect(writeCareerDashboardThemeSelection("premium-light-2.5d")).toBe(true);
    expect(window.localStorage.getItem(key)).toBe("premium-light-2.5d");
    expect(window.localStorage.length).toBeGreaterThanOrEqual(1);
    window.localStorage.setItem(key, "bogus");
    expect(readCareerDashboardThemeSelection()).toBe("auto");
    window.localStorage.removeItem(key);
  });
});

describe("career dashboard theme storage helpers — blocked browser storage", () => {
  beforeEach(() => {
    window.localStorage.removeItem(CAREER_DASHBOARD_THEME_STORAGE_KEY);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("falls back to auto when window.localStorage.getItem throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    expect(readCareerDashboardThemeSelection()).toBe("auto");
  });

  it("returns false when window.localStorage.setItem throws", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    expect(writeCareerDashboardThemeSelection("premium-dark")).toBe(false);
  });
});
