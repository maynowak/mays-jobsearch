import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { LangProvider } from "../i18n";
import StorageConsentSection from "./StorageConsentSection";
import type { CvConsentState } from "../lib/cvStorageApi";
import type { SearchProfileConsentState } from "../lib/searchProfilesApi";

function cvConsent(status: "GRANTED" | "NOT_GRANTED"): CvConsentState {
  return {
    consent: {
      purpose: "cv-storage",
      status,
      noticeVersion: "1.0",
      grantedAt: status === "GRANTED" ? "2026-12-07T08:49:03Z" : null,
      withdrawnAt: null,
      version: 1,
      specialCategoriesConsent: true,
      specialCategories: [],
      externalTextVersion: "cv-storage-consent-2026-11-08-v1",
      externalTextSha256:
        "2fe65fd158a3a2953cf3869ff864aae626971012d68cfb8849db84e04579d036",
    },
    noticeVersion: "1.0",
    noticeState: "APPROVED",
    noticeApproved: true,
    acceptedForNewGrant: true,
    grantAllowed: true,
    noticeReason: null,
    textVersion: "cv-storage-consent-2026-11-08-v1",
    textHash:
      "2fe65fd158a3a2953cf3869ff864aae626971012d68cfb8849db84e04579d036",
    textState: "APPROVED",
    textMapped: true,
    textApproved: true,
    textReason: null,
    specialCategoriesConsent: true,
    specialCategories: [],
    externalTextVersion: "cv-storage-consent-2026-11-08-v1",
    externalTextSha256:
      "2fe65fd158a3a2953cf3869ff864aae626971012d68cfb8849db84e04579d036",
  };
}

function searchConsent(status: "GRANTED" | "NOT_GRANTED"): SearchProfileConsentState {
  return {
    consent: {
      purpose: "search-profile-storage",
      status,
      noticeVersion: "1.0",
      grantedAt: status === "GRANTED" ? "2026-12-07T08:49:52Z" : null,
      withdrawnAt: null,
      version: 1,
      specialCategoriesConsent: false,
      specialCategories: [],
      externalTextVersion: "search-profile-storage-consent-2026-11-08-v2",
      externalTextSha256:
        "75919c8bc219c938bdd2452a8bf02955997d1336ba2ca716bc691dd54eaa7ef6",
    },
    noticeVersion: "1.0",
    noticeState: "APPROVED",
    noticeApproved: true,
    acceptedForNewGrant: true,
    grantAllowed: true,
    noticeReason: null,
    textVersion: "search-profile-storage-consent-2026-11-08-v2",
    textHash:
      "75919c8bc219c938bdd2452a8bf02955997d1336ba2ca716bc691dd54eaa7ef6",
    textState: "APPROVED",
    textMapped: true,
    textApproved: true,
    textSyntheticAllowed: false,
    textReason: null,
    specialCategoriesConsent: false,
    specialCategories: [],
    externalTextVersion: "search-profile-storage-consent-2026-11-08-v2",
    externalTextSha256:
      "75919c8bc219c938bdd2452a8bf02955997d1336ba2ca716bc691dd54eaa7ef6",
  };
}

function renderSection(overrides: Partial<React.ComponentProps<typeof StorageConsentSection>> = {}) {
  return render(
    <LangProvider>
      <StorageConsentSection
        identityVerified
        liveConsentEnabled={false}
        cvStorageEnabled
        cvConsentStatus="GRANTED"
        cvConsent={cvConsent("GRANTED")}
        searchProfileStorageEnabled
        searchProfileConsentStatus="GRANTED"
        searchProfileConsent={searchConsent("GRANTED")}
        consentToken="token"
        {...overrides}
      />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
});

afterEach(() => {
  cleanup();
  localStorage.removeItem("mj-lang");
});

describe("StorageConsentSection — central privacy consent center", () => {
  it("renders a dedicated section for every existing consent", () => {
    renderSection();
    expect(document.getElementById("privacy-application")).toBeTruthy();
    expect(document.getElementById("privacy-cv")).toBeTruthy();
    expect(document.getElementById("privacy-search-profiles")).toBeTruthy();
    expect(document.getElementById("privacy-ai")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Bewerbungsspeicherung" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Lebenslaufspeicherung" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Such- und ATS-Profile" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Externe KI-Verarbeitung" })).toBeTruthy();
  });

  it("uses the same granted status for CV and search profiles", () => {
    renderSection();
    const cv = document.getElementById("privacy-cv") as HTMLElement;
    const search = document.getElementById("privacy-search-profiles") as HTMLElement;
    expect(cv.textContent).toContain("Erteilt");
    expect(search.textContent).toContain("Erteilt");
  });

  it("keeps loading separate from a missing consent", () => {
    renderSection({
      cvConsent: null,
      cvConsentLoading: true,
      cvConsentStatus: null,
      searchProfileConsent: null,
      searchProfileConsentLoading: true,
      searchProfileConsentStatus: null,
    });
    const cv = document.getElementById("privacy-cv") as HTMLElement;
    expect(cv.textContent).toContain("Wird geprüft");
    expect(cv.textContent).not.toContain("Zustimmung erforderlich");
  });

  it("links each section to the canonical settings anchor", () => {
    renderSection();
    const nav = screen.getByRole("navigation", { name: "Einwilligungsbereiche" });
    const hrefs = Array.from(nav.querySelectorAll("a")).map((a) =>
      a.getAttribute("href")
    );
    expect(hrefs).toEqual([
      "/profil?tab=settings#privacy-application",
      "/profil?tab=settings#privacy-cv",
      "/profil?tab=settings#privacy-search-profiles",
      "/profil?tab=settings#privacy-ai",
    ]);
  });

  it("does not invent an AI grant or withdraw action", () => {
    renderSection();
    const ai = document.getElementById("privacy-ai") as HTMLElement;
    expect(ai.textContent).toContain("Zustimmung wird pro Aktion abgefragt");
    expect(ai.querySelectorAll("button")).toHaveLength(0);
  });
});
