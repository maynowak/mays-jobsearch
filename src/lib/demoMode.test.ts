import { afterEach, describe, expect, it } from "vitest";
import { clearDemoMode, isDemoMode, setDemoMode } from "./demoMode";

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe("demo mode is a tab workspace, not shared identity", () => {
  it("migrates a legacy localStorage demo flag into the current tab and removes it", () => {
    localStorage.setItem("mj-demo-mode-open", "true");
    expect(isDemoMode()).toBe(true);
    expect(sessionStorage.getItem("mj-demo-mode-open")).toBe("true");
    expect(localStorage.getItem("mj-demo-mode-open")).toBeNull();
  });

  it("sets and clears only sessionStorage", () => {
    setDemoMode(true);
    expect(sessionStorage.getItem("mj-demo-mode-open")).toBe("true");
    expect(localStorage.getItem("mj-demo-mode-open")).toBeNull();
    clearDemoMode();
    expect(sessionStorage.getItem("mj-demo-mode-open")).toBeNull();
  });
});
