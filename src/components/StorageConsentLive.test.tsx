import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import { RisConsentApiError } from "../lib/risConsentApi";
import StorageConsentLive from "./StorageConsentLive";
import {
  APPLICATION_STORAGE_CONSENT_PARAGRAPHS,
  APPLICATION_STORAGE_CONSENT_TEXT_SHA256,
  APPLICATION_STORAGE_CONSENT_TEXT_VERSION,
} from "../lib/applicationStorageConsent";

let accessToken = "test-token";

vi.mock("react-oidc-context", () => ({
  useAuth: () => ({ user: { access_token: accessToken } }),
}));

const fetchMock = vi.fn();

const SHORT_HASH = `${APPLICATION_STORAGE_CONSENT_TEXT_SHA256.slice(0, 12)}…${APPLICATION_STORAGE_CONSENT_TEXT_SHA256.slice(-8)}`;

function consentResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  } as unknown as Response;
}

function consent(status: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" = "NOT_GRANTED") {
  return {
    purpose: "application-storage",
    status,
    noticeVersion: "1.0",
    grantedAt: null,
    withdrawnAt: null,
    version: 0,
    specialCategoriesConsent: false,
    specialCategories: [],
    externalTextVersion: null,
    externalTextSha256: null,
  };
}

function consentState(overrides: Record<string, unknown> = {}) {
  return {
    consent: consent(),
    noticeVersion: "1.0",
    noticeState: "ACTIVE",
    noticeApproved: true,
    acceptedForNewGrant: true,
    grantAllowed: true,
    noticeReason: null,
    textVersion: APPLICATION_STORAGE_CONSENT_TEXT_VERSION,
    textHash: APPLICATION_STORAGE_CONSENT_TEXT_SHA256,
    textState: "APPROVED",
    textMapped: true,
    textApproved: true,
    textReason: null,
    specialCategoriesConsent: false,
    specialCategories: [],
    externalTextVersion: null,
    externalTextSha256: null,
    ...overrides,
  };
}

function mockState(state: Record<string, unknown>) {
  fetchMock.mockResolvedValue(consentResponse(state));
}

function renderLive(props: Partial<React.ComponentProps<typeof StorageConsentLive>> = {}) {
  localStorage.setItem("mj-lang", "de");
  return render(
    <LangProvider>
      <StorageConsentLive {...props} />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.removeItem("mj-lang");
  accessToken = "test-token";
});

describe("StorageConsentLive", () => {
  it("zeigt die vollständige Einwilligungserklärung vor dem Zustimmungs-Button", async () => {
    mockState(consentState());

    renderLive();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    expect(
      screen.getByRole("heading", {
        name: "Einwilligungserklärung zur dauerhaften Speicherung von Bewerbungen",
      })
    ).toBeInTheDocument();
    for (const paragraph of APPLICATION_STORAGE_CONSENT_PARAGRAPHS) {
      expect(screen.getByText(paragraph)).toBeInTheDocument();
    }
    const button = screen.getByRole("button", { name: "Speicherung zustimmen" });
    const declaration = screen.getByRole("heading", {
      name: "Einwilligungserklärung zur dauerhaften Speicherung von Bewerbungen",
    });
    expect(
      declaration.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("zeigt Textversion, SHA-256 und Textstatus an", async () => {
    mockState(consentState());

    renderLive();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    expect(screen.getByText(/application-storage-consent-2026-11-07-v4/)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(SHORT_HASH.replace("…", ".")))).toBeInTheDocument();
    expect(screen.getByText(/Textstatus: rechtlich freigegeben \(APPROVED\)/)).toBeInTheDocument();
    // The code constant is provenance only; an approved server state must not
    // be contradicted by a client-side DRAFT label.
    expect(screen.queryByText(/Entwurf \(DRAFT\)/)).toBeNull();
    expect(screen.queryByText(/Text für Betreiberfreigabe/)).toBeNull();
    // JM-CONSENT-MOBILE-UX-01: Die Erklärung öffnet als Dialog; die Seite
    // (und damit Zustand + Scrollposition) bleibt erhalten.
    const pathBefore = window.location.pathname;
    fireEvent.click(
      screen.getByRole("button", { name: "Datenschutzhinweise zur Bewerbungsspeicherung" })
    );
    expect(await screen.findByRole("dialog", { name: "Datenschutzerklärung" })).toBeInTheDocument();
    expect(window.location.pathname).toBe(pathBefore);
  });

  it("sperrt bei DRAFT-Textstatus, obwohl die Notice freigegeben ist", async () => {
    mockState(
      consentState({
        grantAllowed: false,
        textState: "DRAFT",
        textApproved: false,
        textReason: "consent_text_not_approved",
      })
    );

    renderLive();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    expect(screen.getByRole("button", { name: "Speicherung zustimmen" })).toBeDisabled();
    expect(screen.getByText(/noch nicht freigegeben/)).toBeInTheDocument();
    expect(screen.getByText(/Einwilligungs-Textfassung ist noch nicht freigegeben/)).toBeInTheDocument();
    expect(screen.getByText(/Textstatus: Entwurf \(DRAFT\)/)).toBeInTheDocument();
    expect(
      screen.getByText(/Text für Betreiberfreigabe \(Entwurf\)/)
    ).toBeInTheDocument();
  });

  it("sperrt ohne serverseitige Textzuordnung", async () => {
    mockState(
      consentState({
        grantAllowed: false,
        textVersion: null,
        textHash: null,
        textState: null,
        textMapped: false,
        textApproved: false,
        textReason: "consent_text_not_configured",
      })
    );

    renderLive();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    expect(screen.getByRole("button", { name: "Speicherung zustimmen" })).toBeDisabled();
    expect(screen.getByText(/Textstatus: nicht konfiguriert/)).toBeInTheDocument();
    expect(
      screen.getByText(/Text für Betreiberfreigabe \(Entwurf\)/)
    ).toBeInTheDocument();
    expect(screen.getByText(/keine Einwilligungs-Textfassung konfiguriert/)).toBeInTheDocument();
  });

  it("sperrt bei abweichender Textversion oder abweichendem Hash", async () => {
    mockState(
      consentState({
        grantAllowed: true,
        textVersion: "application-storage-consent-other",
        textMapped: true,
        textApproved: true,
      })
    );

    renderLive();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    expect(screen.getByRole("button", { name: "Speicherung zustimmen" })).toBeDisabled();
    expect(
      screen.getByText(/stimmt nicht mit der serverseitigen Zuordnung überein/)
    ).toBeInTheDocument();
  });

  it("zeigt serverseitig belegte Einwilligungsnachweise statt Client-Konstanten als Autorität", async () => {
    const serverHash = "abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789";
    mockState(
      consentState({
        consent: {
          ...consent("GRANTED"),
          specialCategoriesConsent: true,
          specialCategories: ["health"],
          externalTextVersion: "server-text-v9",
          externalTextSha256: serverHash,
        },
        textVersion: "server-text-v9",
        textHash: serverHash,
        textState: "APPROVED",
        textMapped: true,
        textApproved: true,
        grantAllowed: true,
      })
    );

    renderLive();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: erteilt/));
    expect(screen.getByText(/server-text-v9/)).toBeInTheDocument();
    expect(screen.getByText(/abcdef012345/)).toBeInTheDocument();
    expect(screen.getByText(/health/)).toBeInTheDocument();
    expect(screen.getByText(/Textstatus: rechtlich freigegeben \(APPROVED\)/)).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ })
    ).toBeChecked();
  });

  it("sperrt die Zustimmung, bis die Art.-9-Einwilligung ausdrücklich gesetzt ist", async () => {
    mockState(consentState());

    renderLive();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    const checkbox = screen.getByRole("checkbox", {
      name: /Art\. 9 Abs\. 2 lit\. a DSGVO/,
    });
    const button = screen.getByRole("button", { name: "Speicherung zustimmen" });
    expect(checkbox).not.toBeChecked();
    expect(button).toBeDisabled();
    expect(screen.getByText(/Textstatus: rechtlich freigegeben \(APPROVED\)/)).toBeInTheDocument();
    expect(screen.getByText(/Version\/Hash stimmen überein/)).toBeInTheDocument();
    expect(
      screen.getByText(/Bitte bestätige die Art\.-9-Einwilligung ausdrücklich/)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Die Einwilligungs-Textversion ist noch nicht freigegeben/)).toBeNull();

    checkbox.click();
    await waitFor(() => expect(button).toBeEnabled());
    expect(screen.queryByText(/noch nicht freigegeben/)).toBeNull();
    expect(
      screen.queryByText(/Bitte bestätige die Art\.-9-Einwilligung ausdrücklich/)
    ).toBeNull();
  });

  it("zeigt eine bereits erteilte Art.-9-Einwilligung nach Reload als bestätigt", async () => {
    mockState(
      consentState({
        consent: { ...consent("GRANTED"), specialCategoriesConsent: true },
      })
    );

    renderLive();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: erteilt/));
    const checkbox = screen.getByRole("checkbox", {
      name: /Art\. 9 Abs\. 2 lit\. a DSGVO/,
    });
    expect(checkbox).toBeChecked();
    expect(checkbox).toBeDisabled();
  });

  it("meldet den serverseitigen Status an die übergeordnete Ansicht", async () => {
    const onStateChange = vi.fn();
    mockState(consentState({ consent: { ...consent("GRANTED") } }));

    renderLive({ onStateChange });

    await waitFor(() =>
      expect(onStateChange).toHaveBeenLastCalledWith({
        status: "GRANTED",
        loaded: true,
        error: false,
      })
    );
  });

  it("reloads the server consent status after a cross-tab consent control event", async () => {
    mockState(consentState());
    renderLive();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    window.dispatchEvent(new CustomEvent("mj:consent-changed"));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it("sendet nur die Art.-9-Entscheidung an den BFF, nicht Version, Hash oder Kategorien", async () => {
    const granted = {
      ...consent("GRANTED"),
      specialCategoriesConsent: true,
      specialCategories: ["health", "genetic_data"],
      externalTextVersion: APPLICATION_STORAGE_CONSENT_TEXT_VERSION,
      externalTextSha256: APPLICATION_STORAGE_CONSENT_TEXT_SHA256,
    };
    fetchMock.mockImplementation(async (url: string, init?: { method?: string }) => {
      if (String(url).includes("action=withdraw")) {
        return consentResponse({ consent: consent("WITHDRAWN") });
      }
      if (String(init?.method ?? "").toUpperCase() === "POST") {
        return consentResponse({ consent: granted });
      }
      return consentResponse(consentState());
    });

    renderLive();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ }).click();
    const button = screen.getByRole("button", { name: "Speicherung zustimmen" });
    await waitFor(() => expect(button).toBeEnabled());
    button.click();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: erteilt/));
    expect(
      screen.getByText(/Deine Zustimmung wurde erfolgreich gespeichert/)
    ).toBeInTheDocument();
    const grantCall = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(init?.method ?? "").toUpperCase() === "POST" &&
        !String(url).includes("action=")
    );
    expect(grantCall).toBeDefined();
    const body = JSON.parse(grantCall![1].body as string);
    expect(body).toEqual({
      purpose: "application-storage",
      specialCategoriesConsent: true,
    });
    expect(body.specialCategories).toBeUndefined();
    expect(body.externalTextVersion).toBeUndefined();
    expect(body.externalTextSha256).toBeUndefined();

    expect(screen.getByText(/Art\.-9-Einwilligung: erteilt/)).toBeInTheDocument();
    expect(
      screen.getByText(/Nachweis-Textversion: application-storage-consent-2026-11-07-v4/)
    ).toBeInTheDocument();
    expect(screen.getByText(/Kategorien: health, genetic_data/)).toBeInTheDocument();
  });

  it("erlaubt den Widerruf weiterhin, ruft den BFF auf und setzt die Art.-9-Einwilligung zurück", async () => {
    const granted = {
      ...consent("GRANTED"),
      specialCategoriesConsent: true,
      specialCategories: ["health"],
      externalTextVersion: APPLICATION_STORAGE_CONSENT_TEXT_VERSION,
      externalTextSha256: APPLICATION_STORAGE_CONSENT_TEXT_SHA256,
    };
    fetchMock.mockImplementation(async (url: string, init?: { method?: string }) => {
      if (String(url).includes("action=withdraw")) {
        return consentResponse({ consent: consent("WITHDRAWN") });
      }
      if (String(init?.method ?? "").toUpperCase() === "POST") {
        return consentResponse({ consent: granted });
      }
      return consentResponse(consentState());
    });

    renderLive();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    const checkbox = screen.getByRole("checkbox", {
      name: /Art\. 9 Abs\. 2 lit\. a DSGVO/,
    });
    const grantButton = screen.getByRole("button", { name: "Speicherung zustimmen" });
    expect(checkbox).not.toBeChecked();
    expect(grantButton).toBeDisabled();

    // grant with an explicit Art. 9 declaration
    checkbox.click();
    await waitFor(() => expect(checkbox).toBeChecked());
    await waitFor(() => expect(grantButton).toBeEnabled());
    grantButton.click();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: erteilt/));
    expect(checkbox).toBeChecked();
    expect(checkbox).toBeDisabled();

    // withdraw: the declaration must not survive into a regrant
    const withdraw = screen.getByRole("button", { name: "Einwilligung widerrufen" });
    expect(withdraw).toBeEnabled();
    withdraw.click();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: widerrufen/));
    const withdrawCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes("action=withdraw")
    );
    expect(withdrawCall).toBeDefined();

    await waitFor(() => expect(checkbox).not.toBeChecked());
    expect(checkbox).toBeEnabled();
    expect(grantButton).toBeDisabled();

    // only a fresh explicit check enables a regrant
    checkbox.click();
    await waitFor(() => expect(checkbox).toBeChecked());
    await waitFor(() => expect(grantButton).toBeEnabled());
  });

  it("zeigt während des Speicherns einen Ladezustand und erst nach API-Erfolg eine Bestätigung", async () => {
    const granted = {
      ...consent("GRANTED"),
      specialCategoriesConsent: true,
      externalTextVersion: APPLICATION_STORAGE_CONSENT_TEXT_VERSION,
      externalTextSha256: APPLICATION_STORAGE_CONSENT_TEXT_SHA256,
    };
    let finishGrant: (() => void) | undefined;
    fetchMock.mockImplementation(async (url: string, init?: { method?: string }) => {
      if (String(init?.method ?? "").toUpperCase() === "POST" && !String(url).includes("action=")) {
        return new Promise<Response>((resolve) => {
          finishGrant = () => resolve(consentResponse({ consent: granted }));
        });
      }
      if (String(init?.method ?? "").toUpperCase() === "GET") {
        return consentResponse(consentState());
      }
      return consentResponse(consentState());
    });

    renderLive();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ }).click();
    const button = screen.getByRole("button", { name: "Speicherung zustimmen" });
    await waitFor(() => expect(button).toBeEnabled());
    button.click();

    expect(await screen.findByRole("button", { name: "Deine Zustimmung wird überprüft und gespeichert …" })).toBeDisabled();
    expect(
      await screen.findByText("Deine Zustimmung wird überprüft und gespeichert …", { selector: "p" })
    ).toBeInTheDocument();
    expect(screen.queryByText(/wurde gespeichert/)).toBeNull();
    finishGrant?.();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: erteilt/));
    expect(screen.getByText(/wurde gespeichert/)).toBeInTheDocument();
  });

  it("zeigt bei einem RIS-Fehler eine konkrete Ursache statt einer generischen Meldung", async () => {
    fetchMock.mockImplementation(async (url: string, init?: { method?: string }) => {
      if (String(init?.method ?? "").toUpperCase() === "POST" && !String(url).includes("action=")) {
        return {
          ok: false,
          status: 409,
          json: async () => ({ error: "notice not active", code: "notice_not_active" }),
        } as unknown as Response;
      }
      return consentResponse(consentState());
    });

    renderLive();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ }).click();
    screen.getByRole("button", { name: "Speicherung zustimmen" }).click();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /noch nicht für neue Zustimmungen freigegeben/
    );
    expect(screen.queryByText(/wurde gespeichert/)).toBeNull();
    expect(screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ })).toBeChecked();
  });

  it.each([
    [401, "unauthenticated", /melde dich erneut an/],
    [403, "forbidden", /steht deinem Konto derzeit nicht zur Verfügung/],
    [503, "unavailable", /nicht erreichbar/],
  ])("erklärt Status %i mit einer Handlungsmöglichkeit", async (status, code, expected) => {
    fetchMock.mockImplementation(async (url: string, init?: { method?: string }) => {
      if (String(init?.method ?? "").toUpperCase() === "POST" && !String(url).includes("action=")) {
        return {
          ok: false,
          status,
          json: async () => ({ error: "consent failed", code }),
        } as unknown as Response;
      }
      return consentResponse(consentState());
    });

    renderLive();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ }).click();
    screen.getByRole("button", { name: "Speicherung zustimmen" }).click();

    expect(await screen.findByRole("alert")).toHaveTextContent(expected);
    expect(screen.queryByText(/wurde gespeichert/)).toBeNull();
  });
  // ---- JM-CONSENT-MOBILE-UX-01: Status, Verarbeitung, Ergebnis ----

  it("zeigt den Datenschutzstatus unmittelbar als Prüfung", async () => {
    // Antwort hängt → Ladezustand bleibt sichtbar.
    fetchMock.mockImplementation(() => new Promise(() => undefined));
    renderLive();
    const line = document.querySelector(".consent-status-line");
    expect(line).toBeTruthy();
    expect(line?.getAttribute("data-status")).toBe("checking");
    expect(line).toHaveTextContent("Deine Datenschutzeinstellungen werden überprüft.");
  });

  it("zeigt nach der Statusabfrage eine klare Handlungsaufforderung", async () => {
    mockState(consentState());
    renderLive();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    const line = document.querySelector(".consent-status-line");
    expect(line?.getAttribute("data-status")).toBe("required");
    expect(line).toHaveTextContent("Für diese Funktion benötigen wir deine Zustimmung.");
  });

  it("zeigt einen unbekannten Status nicht als fehlende Zustimmung", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: "boom" }),
    } as unknown as Response);
    renderLive();
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    const line = document.querySelector(".consent-status-line");
    expect(line?.getAttribute("data-status")).toBe("unknown");
    expect(line).toHaveTextContent("Dein Datenschutzstatus konnte derzeit nicht ermittelt werden.");
    expect(line?.textContent).not.toContain("Für diese Funktion benötigen wir deine Zustimmung.");
  });

  it("blockiert Mehrfachklicks und sendet nur eine Schreiboperation", async () => {
    mockState(consentState());
    const grantHolder: { resolve?: (value: Response) => void } = {};
    fetchMock.mockImplementation(async (url: string, init?: { method?: string }) => {
      if (String(init?.method ?? "").toUpperCase() === "POST" && !String(url).includes("action=")) {
        return new Promise<Response>((resolve) => {
          grantHolder.resolve = resolve;
        });
      }
      return consentResponse(consentState());
    });

    renderLive();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ }).click();
    const button = screen.getByRole("button", { name: "Speicherung zustimmen" });
    fireEvent.click(button);
    fireEvent.click(button);

    const posts = fetchMock.mock.calls.filter(
      ([url, init]) =>
        String(init?.method ?? "").toUpperCase() === "POST" && !String(url).includes("action=")
    );
    expect(posts).toHaveLength(1);
    expect(
      await screen.findByRole("button", { name: "Deine Zustimmung wird überprüft und gespeichert …" })
    ).toBeDisabled();

    grantHolder.resolve?.(
      consentResponse({ consent: { ...consent("GRANTED"), specialCategoriesConsent: true } })
    );
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: erteilt/));
    expect(screen.getByText(/wurde erfolgreich gespeichert/)).toBeInTheDocument();
  });

  it("prüft bei einem Netzwerkfehler den Status neu, bevor erneut gesendet wird", async () => {
    let gets = 0;
    fetchMock.mockImplementation(async (url: string, init?: { method?: string }) => {
      if (String(init?.method ?? "").toUpperCase() === "POST" && !String(url).includes("action=")) {
        throw new TypeError("Failed to fetch");
      }
      gets += 1;
      return consentResponse(consentState());
    });

    renderLive();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ }).click();
    fireEvent.click(screen.getByRole("button", { name: "Speicherung zustimmen" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Verbindung konnte nicht hergestellt werden/
    );
    // Initial-Statusabfrage + Statusprüfung nach dem unklaren Schreibfehler.
    expect(gets).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(/wurde erfolgreich gespeichert/)).toBeNull();
  });

  it("prüft bei einem Timeout nach der Schreiboperation den tatsächlichen Status", async () => {
    fetchMock.mockImplementation(async (url: string, init?: { method?: string }) => {
      if (String(init?.method ?? "").toUpperCase() === "POST" && !String(url).includes("action=")) {
        throw new RisConsentApiError(
          "consent_request_timeout",
          undefined,
          "consent_request_timeout"
        );
      }
      return consentResponse(consentState());
    });

    renderLive();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ }).click();
    fireEvent.click(screen.getByRole("button", { name: "Speicherung zustimmen" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Verbindung konnte nicht hergestellt werden/
    );
    expect(screen.queryByText(/wurde erfolgreich gespeichert/)).toBeNull();
  });

  it("behauptet keinen Erfolg ohne bestätigte Speicherung", async () => {
    mockState(consentState());
    fetchMock.mockImplementation(async (url: string, init?: { method?: string }) => {
      if (String(init?.method ?? "").toUpperCase() === "POST" && !String(url).includes("action=")) {
        return consentResponse({ consent: consent("NOT_GRANTED") });
      }
      return consentResponse(consentState());
    });

    renderLive();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ }).click();
    fireEvent.click(screen.getByRole("button", { name: "Speicherung zustimmen" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/konnte nicht bestätigt werden/);
    expect(screen.queryByText(/wurde erfolgreich gespeichert/)).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/);
  });

  it("verwirft Status und Meldungen beim Kontowechsel", async () => {
    let accountBGets = 0;
    fetchMock.mockImplementation(
      async (url: string, init?: { method?: string; headers?: Record<string, string> }) => {
        if (
          String(init?.method ?? "").toUpperCase() === "POST" &&
          !String(url).includes("action=")
        ) {
          return consentResponse({
            consent: { ...consent("GRANTED"), specialCategoriesConsent: true },
          });
        }
        if (
          String(init?.method ?? "").toUpperCase() === "GET" &&
          String(init?.headers?.Authorization ?? "").includes("second-account-token")
        ) {
          accountBGets += 1;
        }
        return consentResponse(consentState());
      }
    );

    const view = renderLive();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ }).click();
    fireEvent.click(screen.getByRole("button", { name: "Speicherung zustimmen" }));
    await waitFor(() => expect(screen.getByText(/wurde erfolgreich gespeichert/)).toBeInTheDocument());

    accessToken = "second-account-token";
    view.rerender(
      <LangProvider>
        <StorageConsentLive />
      </LangProvider>
    );

    // Keine Meldungen oder Status des vorherigen Kontos: auf die zweite
    // Statusabfrage von Konto B und deren Ergebnis warten (nicht nur auf den
    // transienten 'checking'-Zustand).
    await waitFor(() => expect(accountBGets).toBe(1));
    await waitFor(() =>
      expect(document.querySelector(".consent-status-line")?.getAttribute("data-status")).toBe(
        "required"
      )
    );
    expect(screen.queryByText(/wurde erfolgreich gespeichert/)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  // ---- JM-CONSENT-REGISTRATION-RECOVERY-01: ehrliche Textfassung-Meldungen ----

  it("zeigt bei abgelehnter Statusabfrage (403) das Konto-Hint statt eines Textfassung-Hinweises", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ error: "test user not allowed", code: "test_user_not_allowed" }),
    } as unknown as Response);

    renderLive();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/steht deinem Konto derzeit nicht zur Verfügung/);
    // Keine Behauptung über die (nicht geladene) Textfassung oder Zuordnung.
    expect(screen.queryByText(/Einwilligungs-Textfassung ist noch nicht freigegeben/)).toBeNull();
    expect(screen.queryByText(/stimmt nicht mit der serverseitigen Zuordnung/)).toBeNull();
    expect(screen.queryByText(/Version\/Hash stimmen nicht überein/)).toBeNull();
    expect(screen.queryByText(/Textstatus: nicht konfiguriert/)).toBeNull();
    expect(document.querySelector(".consent-status-line")?.getAttribute("data-status")).toBe(
      "unknown"
    );
    // Fail-closed: keine Aktion wird ohne gültigen Serverstatus freigegeben.
    expect(screen.getByRole("button", { name: "Speicherung zustimmen" })).toBeDisabled();
  });

  it("zeigt bei nicht erreichbarem Dienst (503) den Servicestatus ohne falschen Textfassung-Hinweis", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ error: "consent service unavailable", code: "unavailable" }),
    } as unknown as Response);

    renderLive();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/nicht erreichbar/);
    expect(screen.queryByText(/Einwilligungs-Textfassung ist noch nicht freigegeben/)).toBeNull();
    expect(screen.queryByText(/Zustimmung ist gesperrt/)).toBeNull();
    expect(screen.queryByText(/stimmt nicht mit der serverseitigen Zuordnung/)).toBeNull();
    expect(document.querySelector(".consent-status-line")?.getAttribute("data-status")).toBe(
      "unknown"
    );
    expect(screen.getByRole("button", { name: "Speicherung zustimmen" })).toBeDisabled();
  });

  it("nennt nur die Grant-/Notice-Sperre, wenn Textfassung und Zuordnung freigegeben sind", async () => {
    mockState(
      consentState({
        grantAllowed: false,
        noticeState: "INACTIVE",
        noticeApproved: false,
        acceptedForNewGrant: false,
        noticeReason: "notice_not_active",
      })
    );

    renderLive();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    expect(screen.getByRole("button", { name: "Speicherung zustimmen" })).toBeDisabled();
    expect(
      screen.getByText(/Die Zustimmung kann derzeit nicht erteilt werden/)
    ).toBeInTheDocument();
    expect(screen.getByText(/weder freigegeben noch aktiv/)).toBeInTheDocument();
    // Die freigegebene Textfassung wird nicht fälschlich als gesperrt dargestellt.
    expect(screen.queryByText(/Einwilligungs-Textfassung ist noch nicht freigegeben/)).toBeNull();
    expect(screen.queryByText(/stimmt nicht mit der serverseitigen Zuordnung/)).toBeNull();
    expect(screen.getByText(/Textstatus: rechtlich freigegeben \(APPROVED\)/)).toBeInTheDocument();
    expect(screen.getByText(/Version\/Hash stimmen überein/)).toBeInTheDocument();
  });

  // ---- JM-CONSENT-REGISTRATION-RECOVERY-01: Kontowechsel mit fehlgeschlagener
  // Statusabfrage darf nie Zustände (Nachweis/Grant/Text) des alten Kontos
  // übrig lassen (HIGH: fail-closed statt stale GRANTED/proof/grantAllowed).

  it("verwirft nach fehlgeschlagenem Statusabruf (403) Nachweis und Aktionen des vorherigen Kontos", async () => {
    const identityAState = consentState({
      consent: {
        ...consent("GRANTED"),
        specialCategoriesConsent: true,
        externalTextVersion: APPLICATION_STORAGE_CONSENT_TEXT_VERSION,
        externalTextSha256: APPLICATION_STORAGE_CONSENT_TEXT_SHA256,
      },
      specialCategoriesConsent: true,
    });
    fetchMock.mockImplementation(
      async (_url: string, init?: { method?: string; headers?: Record<string, string> }) => {
        if (String(init?.headers?.Authorization ?? "").includes("identity-b")) {
          return {
            ok: false,
            status: 403,
            json: async () => ({ error: "test user not allowed", code: "test_user_not_allowed" }),
          } as unknown as Response;
        }
        return consentResponse(identityAState);
      }
    );

    const view = renderLive();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: erteilt/));
    // Identität A: Nachweis sichtbar, Widerruf aktiv.
    expect(screen.getByText(/Art\.-9-Einwilligung: erteilt/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Einwilligung widerrufen" })).toBeEnabled();

    accessToken = "identity-b-token";
    view.rerender(
      <LangProvider>
        <StorageConsentLive />
      </LangProvider>
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/steht deinem Konto derzeit nicht zur Verfügung/);
    // Konto B hat tatsächlich neu geladen, bevor die End-Assertions laufen.
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.filter(([, init]) =>
          String(init?.headers?.Authorization ?? "").includes("identity-b")
        )
      ).toHaveLength(1)
    );
    // Fail-Closed: kein Nachweis und keine Widerrufs-/Zustimmungsaktion des alten Kontos.
    expect(screen.queryByText(/Art\.-9-Einwilligung: erteilt/)).toBeNull();
    expect(screen.getByRole("button", { name: "Einwilligung widerrufen" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Speicherung zustimmen" })).toBeDisabled();
    expect(
      screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ })
    ).toBeDisabled();
    // Keine Textfassung-/Zuordnungsdiagnose ohne gültige Serverantwort.
    expect(screen.queryByText(/Einwilligungs-Textfassung ist noch nicht freigegeben/)).toBeNull();
    expect(screen.queryByText(/stimmt nicht mit der serverseitigen Zuordnung/)).toBeNull();
    expect(screen.queryByText(/Version\/Hash stimmen überein/)).toBeNull();
    expect(document.querySelector(".storage-consent__diagnostics")).toBeNull();
    expect(document.querySelector(".consent-status-line")?.getAttribute("data-status")).toBe(
      "unknown"
    );
  });

  it("sperrt nach fehlgeschlagenem Statusabruf (403) Checkbox und Zustimmungs-Button des neuen Kontos", async () => {
    fetchMock.mockImplementation(
      async (_url: string, init?: { method?: string; headers?: Record<string, string> }) => {
        if (String(init?.headers?.Authorization ?? "").includes("identity-b")) {
          return {
            ok: false,
            status: 403,
            json: async () => ({ error: "test user not allowed", code: "test_user_not_allowed" }),
          } as unknown as Response;
        }
        return consentResponse(consentState());
      }
    );

    const view = renderLive();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    // Identität A: freigegeben, Art.-9 gesetzt → Grant möglich.
    fireEvent.click(screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Speicherung zustimmen" })).toBeEnabled()
    );

    accessToken = "identity-b-token";
    view.rerender(
      <LangProvider>
        <StorageConsentLive />
      </LangProvider>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /steht deinem Konto derzeit nicht zur Verfügung/
    );
    // Konto B hat tatsächlich neu geladen, bevor die End-Assertions laufen.
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.filter(([, init]) =>
          String(init?.headers?.Authorization ?? "").includes("identity-b")
        )
      ).toHaveLength(1)
    );
    const checkbox = screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ });
    const grantButton = screen.getByRole("button", { name: "Speicherung zustimmen" });
    expect(checkbox).toBeDisabled();
    fireEvent.click(checkbox);
    expect(grantButton).toBeDisabled();
    // Kein Nachweis, keine Textfassungs-/Zuordnungsdiagnose ohne Serverantwort.
    expect(screen.queryByText(/Art\.-9-Einwilligung: erteilt/)).toBeNull();
    expect(screen.queryByText(/Version\/Hash stimmen überein/)).toBeNull();
    expect(document.querySelector(".storage-consent__diagnostics")).toBeNull();
    expect(document.querySelector(".consent-status-line")?.getAttribute("data-status")).toBe(
      "unknown"
    );
  });

  it("R12: ermöglicht nach Widerruf eine erneute Zustimmung mit frischem Art.-9-Haken", async () => {
    let serverStatus: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" = "NOT_GRANTED";
    const grantBodies: Array<Record<string, unknown>> = [];
    fetchMock.mockImplementation(
      async (url: string, init?: { method?: string; body?: string }) => {
        const method = String(init?.method ?? "GET").toUpperCase();
        if (String(url).includes("action=withdraw")) {
          serverStatus = "WITHDRAWN";
          return consentResponse({ consent: consent("WITHDRAWN") });
        }
        if (method === "POST") {
          grantBodies.push(JSON.parse(String(init?.body ?? "{}")));
          serverStatus = "GRANTED";
          return consentResponse({
            consent: {
              ...consent("GRANTED"),
              specialCategoriesConsent: true,
              specialCategories: ["health"],
              externalTextVersion: APPLICATION_STORAGE_CONSENT_TEXT_VERSION,
              externalTextSha256: APPLICATION_STORAGE_CONSENT_TEXT_SHA256,
            },
          });
        }
        return consentResponse(consentState({ consent: consent(serverStatus) }));
      }
    );

    renderLive();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));

    const checkbox = screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ });
    const grantButton = screen.getByRole("button", { name: "Speicherung zustimmen" });

    // Erste Zustimmung mit ausdrücklichem Art.-9-Haken.
    checkbox.click();
    await waitFor(() => expect(checkbox).toBeChecked());
    await waitFor(() => expect(grantButton).toBeEnabled());
    grantButton.click();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: erteilt/));
    expect(grantBodies).toHaveLength(1);

    // Widerruf setzt die Art.-9-Erklärung zurück.
    screen.getByRole("button", { name: "Einwilligung widerrufen" }).click();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: widerrufen/));
    await waitFor(() => expect(checkbox).not.toBeChecked());
    expect(grantButton).toBeDisabled();

    // Erneute Zustimmung verlangt einen frischen Art.-9-Haken und sendet
    // genau einen zweiten Grant-POST.
    checkbox.click();
    await waitFor(() => expect(checkbox).toBeChecked());
    await waitFor(() => expect(grantButton).toBeEnabled());
    grantButton.click();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: erteilt/));

    expect(grantBodies).toHaveLength(2);
    for (const body of grantBodies) {
      expect(body).toEqual({
        purpose: "application-storage",
        specialCategoriesConsent: true,
      });
    }
    expect(screen.getByText(/Art\.-9-Einwilligung: erteilt/)).toBeInTheDocument();
  });

  // ---- JM-CONSENT-REGRESSION-PROTECTION-01: Authentifizierung, Dienstausfall
  // und kein automatischer Schreibvorgang ohne ausdrückliche Benutzeraktion.

  it("R15: zeigt bei abgelaufener Sitzung (401) die Anmelde-Meldung ohne falsche Textfassungs-Hinweise", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: "authentication required", code: "unauthenticated" }),
    } as unknown as Response);

    renderLive();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/melde dich erneut an/);
    expect(screen.queryByText(/Einwilligungs-Textfassung ist noch nicht freigegeben/)).toBeNull();
    expect(screen.queryByText(/stimmt nicht mit der serverseitigen Zuordnung/)).toBeNull();
    expect(screen.queryByText(/Version\/Hash stimmen nicht überein/)).toBeNull();
    expect(screen.queryByText(/Zustimmung ist gesperrt/)).toBeNull();
    expect(document.querySelector(".storage-consent__diagnostics")).toBeNull();
    expect(document.querySelector(".consent-status-line")?.getAttribute("data-status")).toBe(
      "unknown"
    );

    const checkbox = screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ });
    const grant = screen.getByRole("button", { name: "Speicherung zustimmen" });
    expect(checkbox).toBeDisabled();
    expect(grant).toBeDisabled();
    fireEvent.click(checkbox);
    fireEvent.click(grant);

    const posts = fetchMock.mock.calls.filter(
      ([, init]) => String(init?.method ?? "").toUpperCase() === "POST"
    );
    expect(posts).toHaveLength(0);
  });

  it("R14/R15: zeigt bei nicht erreichbarem Dienst (503) die Dienst-Meldung ohne falsche Textfassungs-Hinweise", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ error: "consent service unavailable", code: "unavailable" }),
    } as unknown as Response);

    renderLive();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/nicht erreichbar/);
    expect(screen.queryByText(/Einwilligungs-Textfassung ist noch nicht freigegeben/)).toBeNull();
    expect(screen.queryByText(/stimmt nicht mit der serverseitigen Zuordnung/)).toBeNull();
    expect(screen.queryByText(/Version\/Hash stimmen nicht überein/)).toBeNull();
    expect(screen.queryByText(/Zustimmung ist gesperrt/)).toBeNull();
    expect(document.querySelector(".storage-consent__diagnostics")).toBeNull();
    expect(document.querySelector(".consent-status-line")?.getAttribute("data-status")).toBe(
      "unknown"
    );

    const checkbox = screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ });
    const grant = screen.getByRole("button", { name: "Speicherung zustimmen" });
    expect(checkbox).toBeDisabled();
    expect(grant).toBeDisabled();
    fireEvent.click(checkbox);
    fireEvent.click(grant);

    const posts = fetchMock.mock.calls.filter(
      ([, init]) => String(init?.method ?? "").toUpperCase() === "POST"
    );
    expect(posts).toHaveLength(0);
  });

  it("R16: sendet nach erfolgreichem Laden ohne Benutzeraktion keine POST-Anfrage", async () => {
    mockState(consentState());

    renderLive();

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/Status: nicht erteilt/));
    expect(screen.getByText(/Textstatus: rechtlich freigegeben \(APPROVED\)/)).toBeInTheDocument();
    expect(screen.getByText(/Version\/Hash stimmen überein/)).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ })).not.toBeChecked();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "GET" });
    const posts = fetchMock.mock.calls.filter(
      ([, init]) => String(init?.method ?? "").toUpperCase() === "POST"
    );
    expect(posts).toHaveLength(0);
  });

});
