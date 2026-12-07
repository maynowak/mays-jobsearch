import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LangProvider } from "../i18n";
import PrivacyConsentArea, {
  type PrivacyConsentAreaModel,
} from "./PrivacyConsentArea";

function model(
  overrides: Partial<PrivacyConsentAreaModel> = {}
): PrivacyConsentAreaModel {
  return {
    id: "privacy-cv",
    titleKey: "privacyCenter.cv.title",
    purposeKey: "privacyCenter.cv.purpose",
    locationKey: "privacyCenter.cv.location",
    dataKey: "privacyCenter.cv.data",
    privacyHref: "/datenschutz",
    enabled: true,
    loading: false,
    error: null,
    checked: true,
    status: "GRANTED",
    grantAllowed: true,
    noticeVersion: "1.0",
    noticeState: "APPROVED",
    noticeApproved: true,
    textVersion: "cv-storage-consent-2026-11-08-v1",
    textHash:
      "2fe65fd158a3a2953cf3869ff864aae626971012d68cfb8849db84e04579d036",
    textState: "APPROVED",
    textApproved: true,
    grantedAt: "2026-12-07T08:49:03Z",
    withdrawnAt: null,
    externalTextVersion: "cv-storage-consent-2026-11-08-v1",
    externalTextSha256:
      "2fe65fd158a3a2953cf3869ff864aae626971012d68cfb8849db84e04579d036",
    specialCategoriesConsent: true,
    token: "token",
    historyPath: "/api/ris/cv-consents",
    onGrant: vi.fn(async () => undefined),
    onWithdraw: vi.fn(async () => undefined),
    onReload: vi.fn(async () => undefined),
    ...overrides,
  };
}

function renderArea(overrides: Partial<PrivacyConsentAreaModel> = {}) {
  return render(
    <LangProvider>
      <PrivacyConsentArea model={model(overrides)} />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
});

afterEach(() => {
  cleanup();
  localStorage.removeItem("mj-lang");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("PrivacyConsentArea", () => {
  it("shows status, purpose, storage location, data and technical proof", () => {
    renderArea();
    expect(screen.getByRole("heading", { name: "Lebenslaufspeicherung" })).toBeTruthy();
    expect(screen.getByText("Zweck")).toBeTruthy();
    expect(screen.getByText(/Dauerhafte Speicherung hochgeladener/)).toBeTruthy();
    expect(screen.getByText("Speicherort")).toBeTruthy();
    expect(screen.getByText(/mandanten- und benutzergebunden/)).toBeTruthy();
    expect(screen.getByText("Betroffene Daten")).toBeTruthy();
    expect(screen.getByText("Technische Nachweise")).toBeTruthy();
    expect(screen.getByText("cv-storage-consent-2026-11-08-v1")).toBeTruthy();
  });

  it("does not offer a new grant when the consent is already granted", () => {
    renderArea();
    expect(screen.getByRole("button", { name: "Zustimmung erteilen" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Zustimmung widerrufen" })).not.toBeDisabled();
  });

  it("keeps a loading state separate from a missing consent", () => {
    renderArea({
      loading: true,
      checked: false,
      status: null,
      grantAllowed: false,
    });
    expect(screen.getByText("Wird geprüft")).toBeTruthy();
    expect(screen.queryByText("Zustimmung erforderlich")).toBeNull();
    expect(screen.getByRole("button", { name: "Zustimmung erteilen" })).toBeDisabled();
  });

  it("requires an explicit Art. 9 checkbox for the CV grant", () => {
    renderArea({
      status: "NOT_GRANTED",
      art9CheckboxKey: "cvStorage.consentCheckbox",
    });
    const grant = screen.getByRole("button", { name: "Zustimmung erteilen" });
    expect(grant).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(grant).not.toBeDisabled();
  });

  it("runs grant and reload only through the existing handlers", async () => {
    const onGrant = vi.fn(async () => undefined);
    const onReload = vi.fn(async () => undefined);
    renderArea({ status: "NOT_GRANTED", onGrant, onReload });
    fireEvent.click(screen.getByRole("button", { name: "Zustimmung erteilen" }));
    await vi.waitFor(() => expect(onGrant).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(onReload).toHaveBeenCalledTimes(1));
  });

  it("loads the read-only history from the existing BFF path", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        items: [{ eventId: "e1", event: "GRANTED", occurredAt: "2026-12-07" }],
      }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    renderArea();
    fireEvent.click(
      screen.getByRole("button", { name: "Einwilligungsverlauf anzeigen" })
    );
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      "/api/ris/cv-consents?action=history",
      expect.objectContaining({ method: "GET" })
    ));
    await vi.waitFor(() => expect(screen.getByText(/GRANTED/)).toBeTruthy());
  });
});
