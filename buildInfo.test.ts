import { afterEach, describe, expect, it, vi } from "vitest";
import { buildInfo } from "./buildInfo";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("buildInfo (explicit CLI deployment identity)", () => {
  it("uses BUILD_COMMIT_SHA and BUILD_BRANCH before Vercel/Git fallbacks", () => {
    vi.stubEnv("BUILD_COMMIT_SHA", "abc1234def5678");
    vi.stubEnv("BUILD_BRANCH", "release/preview-test");
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "ffffffffffff");
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "wrong-branch");

    const info = buildInfo();

    expect(info.__APP_COMMIT_SHA__).toBe(JSON.stringify("abc1234"));
    expect(info.__APP_BRANCH__).toBe(JSON.stringify("release/preview-test"));
  });

  it("keeps the Vercel identity when no explicit override is set", () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "1234567890abcdef");
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "main");

    const info = buildInfo();

    expect(info.__APP_COMMIT_SHA__).toBe(JSON.stringify("1234567"));
    expect(info.__APP_BRANCH__).toBe(JSON.stringify("main"));
  });
});
