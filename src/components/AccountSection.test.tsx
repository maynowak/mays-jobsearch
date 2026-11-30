// JM-ACCOUNT-MANAGEMENT-01 / JM-16 — Tests für den Bereich "Mein Konto".
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { LangProvider } from "../i18n";
import AccountSection from "./AccountSection";

// Das Passwortformular (JM-17) nutzt die OIDC-Sitzung; hier ohne Provider.
vi.mock("react-oidc-context", () => ({
  useAuth: () => ({ user: { access_token: "test-token" } }),
}));

const user = {
  email: "konto@example.invalid",
  name: "Ada Lovelace",
  sub: "0f9c2b7a-account-sub",
};

const scrollSpy = vi.fn();

function renderSection(props: Partial<React.ComponentProps<typeof AccountSection>> = {}) {
  localStorage.setItem("mj-lang", "de");
  return render(
    <LangProvider>
      <AccountSection user={user} identityVerified {...props} />
      <div id="privacy-consent" tabIndex={-1} />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  scrollSpy.mockReset();
  (
    Element.prototype as unknown as { scrollIntoView?: (options?: unknown) => void }
  ).scrollIntoView = scrollSpy;
});

afterEach(() => {
  cleanup();
  localStorage.removeItem("mj-lang");
  delete (Element.prototype as unknown as { scrollIntoView?: unknown }).scrollIntoView;
});

describe("AccountSection (JM-16)", () => {
  it("zeigt den Bereich Mein Konto mit den vorhandenen Kontodaten", () => {
    renderSection();
    expect(screen.getByRole("heading", { name: "Mein Konto" })).toBeInTheDocument();
    expect(screen.getByTestId("account-email")).toHaveTextContent("konto@example.invalid");
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("0f9c2b7a-account-sub")).toBeInTheDocument();
    expect(screen.getByText(/Deine Kontodaten und die für dieses Konto verfügbaren/)).toBeInTheDocument();
  });

  it("unterscheidet bestätigte und nicht bestätigte Identität", () => {
    const { unmount } = renderSection({ identityVerified: true });
    expect(screen.getByText("Identität bestätigt")).toBeInTheDocument();
    unmount();

    renderSection({ identityVerified: false });
    expect(screen.getByText("Identität nicht bestätigt")).toBeInTheDocument();
  });

  it("führt zur Datenschutz- und Einwilligungsfläche statt sie zu duplizieren", () => {
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: "Datenschutz & Einwilligungen" }));
    expect(scrollSpy).toHaveBeenCalledTimes(1);
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
    expect(document.activeElement).toBe(document.getElementById("privacy-consent"));
    // Die Consent-Flächen selbst bleiben unverändert unterhalb des Bereichs.
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("blendet das Passwortformular nur auf Klick ein (JM-17)", () => {
    renderSection();
    const button = screen.getByRole("button", { name: "Passwort ändern" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("heading", { name: "Passwort ändern", level: 3 })
    ).toBeNull();

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("heading", { name: "Passwort ändern", level: 3 })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Aktuelles Passwort")).toBeInTheDocument();

    fireEvent.click(button);
    expect(
      screen.queryByRole("heading", { name: "Passwort ändern", level: 3 })
    ).toBeNull();
  });

  it("blendet Passwort-Reset ein und schließt das andere Formular (JM-18)", () => {
    renderSection();
    const resetButton = screen.getByRole("button", { name: "Passwort vergessen" });
    expect(resetButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(resetButton);
    expect(resetButton).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("heading", { name: "Passwort zurücksetzen", level: 3 })
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Passwort ändern", level: 3 })).toBeNull();

    // Öffnen der Passwortänderung schließt den Reset — nie beide offen.
    fireEvent.click(screen.getByRole("button", { name: "Passwort ändern" }));
    expect(
      screen.queryByRole("heading", { name: "Passwort zurücksetzen", level: 3 })
    ).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Passwort ändern", level: 3 })
    ).toBeInTheDocument();

    fireEvent.click(resetButton);
    expect(
      screen.queryByRole("heading", { name: "Passwort ändern", level: 3 })
    ).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Passwort zurücksetzen", level: 3 })
    ).toBeInTheDocument();
  });

  it("blendet die E-Mail-Verwaltung ein und schließt die anderen Formulare (JM-21)", () => {
    renderSection();
    const emailButton = screen.getByRole("button", { name: "E-Mail-Adresse ändern" });
    expect(emailButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(emailButton);
    expect(emailButton).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("heading", { name: "E-Mail-Adresse verwalten", level: 3 })
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Passwort ändern", level: 3 })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Passwort vergessen" }));
    expect(
      screen.queryByRole("heading", { name: "E-Mail-Adresse verwalten", level: 3 })
    ).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Passwort zurücksetzen", level: 3 })
    ).toBeInTheDocument();
  });

  it("fasst die Einwilligungen zusammen und führt zum Datenschutzbereich (JM-22)", () => {
    renderSection({
      cvStorageEnabled: true,
      cvStorageConsentStatus: "GRANTED",
      searchProfileStorageEnabled: true,
      searchProfileConsentStatus: "NOT_GRANTED",
      applicationConsent: { status: "GRANTED", loaded: true, error: false },
    });

    const privacy = screen.getByRole("region", { name: "Deine Einwilligungen" });
    expect(within(privacy).getByText("CV-Speicherung")).toBeInTheDocument();
    expect(within(privacy).getAllByText("Erteilt")).toHaveLength(2);
    expect(within(privacy).getByText("Suchprofil-Speicherung")).toBeInTheDocument();
    expect(within(privacy).getByText("Zustimmung erforderlich")).toBeInTheDocument();
    // Der Live-Status der Bewerbungsspeicherung wird ohne eigene Abfrage übernommen.
    expect(within(privacy).getByText("Bewerbungsspeicherung")).toBeInTheDocument();

    fireEvent.click(within(privacy).getByRole("button", { name: "Datenschutz & Einwilligungen" }));
    expect(scrollSpy).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(document.getElementById("privacy-consent"));
  });

  it("stellt unbekannte, prüfende und nicht freigegebene Zustände nicht als fehlend dar (JM-22)", () => {
    // Noch keine Antwort (status null): "Noch nicht geprüft" statt "fehlend".
    const { unmount } = renderSection({
      cvStorageEnabled: true,
      cvStorageConsentStatus: null,
      searchProfileStorageEnabled: false,
    });
    expect(screen.getAllByText("Noch nicht geprüft").length).toBeGreaterThan(0);
    expect(screen.queryByText("Zustimmung erforderlich")).toBeNull();
    // CV aktiv (Status unbekannt), Suche nicht freigegeben: eigener Zustand,
    // kein Consent-Zwang für eine nicht freigegebene Funktion.
    expect(screen.getAllByText("Nicht freigegeben").length).toBe(1);
    unmount();

    // Bewerbungsspeicherung: Lade- und Fehlerzustand, Zeile fehlt ohne Status.
    renderSection({ applicationConsent: { status: "NOT_GRANTED", loaded: false, error: false } });
    expect(screen.getByText("Wird geprüft")).toBeInTheDocument();
    cleanup();

    renderSection({ applicationConsent: { status: "NOT_GRANTED", loaded: true, error: true } });
    expect(screen.getAllByText("Noch nicht geprüft").length).toBeGreaterThan(0);
    cleanup();

    renderSection();
    expect(screen.queryByText("Bewerbungsspeicherung")).toBeNull();
  });

  it("liefert die englischen Übersetzungen der Einwilligungszusammenfassung", () => {
    localStorage.setItem("mj-lang", "en");
    render(
      <LangProvider>
        <AccountSection
          user={user}
          cvStorageEnabled
          cvStorageConsentStatus="GRANTED"
        />
      </LangProvider>
    );
    expect(screen.getByRole("region", { name: "Your consents" })).toBeInTheDocument();
    expect(screen.getByText("CV storage")).toBeInTheDocument();
    expect(screen.getByText("Granted")).toBeInTheDocument();
  });

  it("bereitet die Kontolöschung vor, ohne sie falsch darzustellen (JM-19)", () => {
    // Ohne Freigabe: kein Sprung-Button, klare Verfügbarkeitsaussage.
    renderSection({ identityVerified: true });
    const unavailable = screen.getByRole("region", { name: "Kontolöschung" });
    expect(
      within(unavailable).getByText(
        "Die Kontolöschung ist für dieses Konto derzeit nicht verfügbar."
      )
    ).toBeInTheDocument();
    expect(within(unavailable).queryByRole("button")).toBeNull();
    // Kein Vollversprechen über eine vollständige Löschung.
    expect(unavailable.textContent).not.toMatch(/endgültig.*gelöscht|alles gelöscht/i);
    cleanup();

    // Mit Freigabe: Sprung zur EINZIGEN bestehenden Löschfläche (mit Zielen).
    vi.stubEnv("VITE_RIS_ACCOUNT_ERASURE_ENABLED", "true");
    vi.stubEnv("VITE_RIS_CONSENT_UI_ENABLED", "true");
    render(
      <LangProvider>
        <AccountSection user={user} identityVerified />
        <div id="account-erasure" tabIndex={-1} />
      </LangProvider>
    );
    const available = screen.getByRole("region", { name: "Kontolöschung" });
    expect(within(available).getByText(/bestätigten Prozess/)).toBeInTheDocument();
    fireEvent.click(
      within(available).getByRole("button", { name: "Zur Kontolöschung gehen" })
    );
    expect(scrollSpy).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(document.getElementById("account-erasure"));
    cleanup();

    // Identität nicht verifiziert: trotz Flags nicht verfügbar.
    renderSection({ identityVerified: false });
    expect(screen.queryByRole("button", { name: "Zur Kontolöschung gehen" })).toBeNull();
    vi.unstubAllEnvs();
  });

  it("behauptet keinen verfügbaren Datenexport", () => {
    renderSection();
    expect(screen.getByTestId("account-export-status")).toHaveTextContent(
      "Der personenbezogene Datenexport wird derzeit vorbereitet und steht noch nicht zur Verfügung."
    );
    expect(screen.queryByRole("button", { name: /exportieren/i })).toBeNull();
  });

  it("liefert die englischen Übersetzungen", () => {
    localStorage.setItem("mj-lang", "en");
    render(
      <LangProvider>
        <AccountSection user={user} />
      </LangProvider>
    );
    expect(screen.getByRole("heading", { name: "My account" })).toBeInTheDocument();
    expect(screen.getByText("Email address")).toBeInTheDocument();
    expect(screen.getByText("Identity not confirmed")).toBeInTheDocument();
  });

  it("nutzt responsive, touch-freundliche Regeln", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
    expect(css).toContain(".account-section__details");
    expect(css).toMatch(/\.account-section__actions > button \{[^}]*min-height: 44px/s);
    expect(css).toMatch(/@media \(max-width: 560px\) \{[^}]*\.account-section__details/s);
    expect(css).toContain(".account-form");
    expect(css).toContain(".account-section__erasure");
    expect(css).toMatch(/\.account-form \.field input \{[^}]*min-height: 44px/s);
  });
});
