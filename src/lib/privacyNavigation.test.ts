import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PRIVACY_SECTION_EVENT,
  isPrivacySectionId,
  openPrivacySection,
  privacySectionFromHash,
  privacySectionHref,
} from "./privacyNavigation";

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("privacyNavigation", () => {
  it("accepts only the existing privacy sections", () => {
    expect(isPrivacySectionId("privacy-application")).toBe(true);
    expect(isPrivacySectionId("privacy-cv")).toBe(true);
    expect(isPrivacySectionId("privacy-search-profiles")).toBe(true);
    expect(isPrivacySectionId("privacy-ai")).toBe(true);
    expect(isPrivacySectionId("privacy-unknown")).toBe(false);
    expect(isPrivacySectionId(null)).toBe(false);
  });

  it("builds and parses the canonical settings link", () => {
    expect(privacySectionHref("privacy-cv")).toBe(
      "/profil?tab=settings#privacy-cv"
    );
    expect(privacySectionFromHash("#privacy-search-profiles")).toBe(
      "privacy-search-profiles"
    );
    expect(privacySectionFromHash("#something-else")).toBeNull();
    expect(privacySectionFromHash("")).toBeNull();
  });

  it("opens the section inside the profile route without a reload", () => {
    window.history.replaceState(null, "", "/profil?tab=settings");
    const listener = vi.fn();
    window.addEventListener(PRIVACY_SECTION_EVENT, listener);

    openPrivacySection("privacy-ai");

    expect(listener).toHaveBeenCalledTimes(1);
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toBe("privacy-ai");
    expect(window.location.hash).toBe("#privacy-ai");
    window.removeEventListener(PRIVACY_SECTION_EVENT, listener);
  });
});
