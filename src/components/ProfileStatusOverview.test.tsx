// JM-PROFILE-LOADING-UX-01 — Tests für die Profil-Statusübersicht.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { LangProvider } from "../i18n";
import ProfileStatusOverview from "./ProfileStatusOverview";
import {
  deriveProfileStatusRows,
  type ProfileStatusRowId,
  type ProfileStatusSignals,
} from "../lib/profileStatus";

function granted() {
  return { loading: false, error: false, checked: true, status: "GRANTED" as const };
}

function signals(overrides?: (value: ProfileStatusSignals) => void): ProfileStatusSignals {
  const value: ProfileStatusSignals = {
    ownerKey: "iss|sub-1",
    activeOwnerKey: "iss|sub-1",
    auth: { loading: false, error: false, authenticated: true, profileAvailable: true },
    cvStorage: { available: true, listLoading: false, error: false, consent: granted() },
    searchProfiles: {
      available: true,
      loading: false,
      error: false,
      consent: granted(),
    },
    applicationStorage: {
      released: true,
      capabilityEnabled: true,
      probing: false,
      allowed: true,
      consent: granted(),
    },
  };
  overrides?.(value);
  return value;
}

function renderOverview(
  overrides?: (value: ProfileStatusSignals) => void,
  props: {
    onRetry?: (row: ProfileStatusRowId) => void;
    onOpenSettings?: (section?: string) => void;
  } = {}
) {
  const rows = deriveProfileStatusRows(signals(overrides));
  return render(
    <LangProvider>
      <ProfileStatusOverview rows={rows} {...props} />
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

describe("ProfileStatusOverview", () => {
  it("zeigt alle fünf Bereiche mit Symbol, Titel, Status-Label und Erklärung", () => {
    renderOverview();

    const region = screen.getByRole("region", { name: "Statusübersicht" });
    expect(region).toBeTruthy();

    const list = within(region).getByRole("list");
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(5);

    expect(within(region).getByText("Benutzerkonto")).toBeTruthy();
    expect(within(region).getByText("Angemeldet")).toBeTruthy();
    expect(within(region).getByText("Deine Anmeldung wurde bestätigt.")).toBeTruthy();
    expect(within(region).getByText("Profil")).toBeTruthy();
    expect(within(region).getByText("Deine Profilinformationen stehen bereit.")).toBeTruthy();
    expect(within(region).getByText("Datenschutz")).toBeTruthy();
    expect(
      within(region).getByText("Alle verfügbaren Speicher-Einwilligungen sind erteilt.")
    ).toBeTruthy();
    expect(within(region).getByText("Lebensläufe")).toBeTruthy();
    expect(within(region).getByText("Bewerbungen")).toBeTruthy();
  });

  it("markiert jeden Zustand mit data-state und Text-Label (keine Farbe allein)", () => {
    renderOverview();
    const region = screen.getByRole("region", { name: "Statusübersicht" });
    const states = Array.from(region.querySelectorAll("[data-state]")).map((element) =>
      element.getAttribute("data-state")
    );
    expect(states).toEqual([
      "loaded",
      "loaded",
      "consent-granted",
      "consent-granted",
      "consent-granted",
    ]);
    // Jede Zeile trägt ihr Status-Label als Text.
    expect(screen.getAllByText("Geladen")).toHaveLength(1);
    expect(screen.getAllByText("Erteilt").length).toBe(3);
  });

  it("zeigt Ladezustände mit Spinner und beendet die Animation danach", () => {
    renderOverview((value) => {
      value.auth.loading = true;
      value.auth.authenticated = false;
      value.auth.profileAvailable = false;
    });
    expect(document.querySelectorAll(".profile-status-overview__spinner")).toHaveLength(5);
    expect(screen.getAllByText("Wird geladen")).toHaveLength(5);
    cleanup();

    renderOverview();
    expect(document.querySelectorAll(".profile-status-overview__spinner")).toHaveLength(0);
  });

  it("liefert die englischen Übersetzungen", () => {
    localStorage.setItem("mj-lang", "en");
    renderOverview();
    const region = screen.getByRole("region", { name: "Status overview" });
    expect(within(region).getByText("User account")).toBeTruthy();
    expect(within(region).getByText("Signed in")).toBeTruthy();
    expect(within(region).getByText("Your sign-in has been confirmed.")).toBeTruthy();
    expect(within(region).getAllByText("Granted")).toHaveLength(3);
  });

  it("bietet 'Erneut laden' nur für betroffene Bereiche an", () => {
    const onRetry = vi.fn<(row: ProfileStatusRowId) => void>();
    renderOverview(
      (value) => {
        value.cvStorage.error = true;
        value.cvStorage.consent = { loading: false, error: false, checked: false, status: null };
      },
      { onRetry }
    );

    const buttons = screen.getAllByRole("button", { name: "Erneut laden" });
    // Datenschutz- und CV-Zeile betroffen (Consent nie beantwortet + Listenfehler).
    expect(buttons).toHaveLength(2);
    const cvsRow = document.querySelector('[data-row="cvs"]');
    expect(cvsRow).toBeTruthy();
    const retryCvs = within(cvsRow as HTMLElement).getByRole("button", { name: "Erneut laden" });
    fireEvent.click(retryCvs);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onRetry).toHaveBeenCalledWith("cvs");
  });

  it("bietet bei fehlender Einwilligung eine direkte Einstellungs-Navigation an", () => {
    const onOpenSettings = vi.fn();
    renderOverview(
      (value) => {
        value.cvStorage.consent = {
          loading: false,
          error: false,
          checked: true,
          status: "NOT_GRANTED",
        };
      },
      { onOpenSettings }
    );

    expect(screen.getAllByText("Zustimmung erforderlich").length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText("Für die dauerhafte Speicherung benötigen wir deine Zustimmung.")
    ).toBeTruthy();
    const cvsRow = document.querySelector('[data-row="cvs"]');
    expect(cvsRow).toBeTruthy();
    const button = within(cvsRow as HTMLElement).getByRole("button", {
      name: "Einstellungen öffnen",
    });
    fireEvent.click(button);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
    expect(onOpenSettings).toHaveBeenCalledWith("privacy-cv");
  });

  it("zeigt einen unbekannten Consent-Status nie als fehlende Einwilligung", () => {
    renderOverview((value) => {
      value.cvStorage.consent = { loading: false, error: false, checked: true, status: null };
    });

    expect(screen.getByText("Vorübergehend nicht verfügbar")).toBeTruthy();
    expect(
      screen.getByText("Der Zustimmungsstatus für Lebensläufe ist aktuell unbekannt. Bitte versuche es erneut.")
    ).toBeTruthy();
    // Nur die Bewerbungen laufen weiterhin auf "Zugelassen" — die
    // Lebenslauf-Zeile darf ausdrücklich KEINE Aufforderung zeigen.
    expect(screen.queryAllByText("Zustimmung erforderlich")).toHaveLength(0);
  });

  it("markiert Symbole als dekorativ und meldet eine Status-Zusammenfassung", () => {
    renderOverview();
    const icons = document.querySelectorAll(".profile-status-overview__icon");
    expect(icons.length).toBe(5);
    for (const icon of icons) {
      expect(icon.getAttribute("aria-hidden")).toBe("true");
    }
    const live = document.querySelector('.profile-status-overview [aria-live="polite"]');
    expect(live).toBeTruthy();
    expect(live?.getAttribute('aria-atomic')).toBe('true');
    expect(live?.textContent).toContain('5 bereit');
  });

  it("enthält responsive und barrierearme Regeln im Stylesheet", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
    expect(css).toContain(".profile-status-overview__list");
    expect(css).toContain("grid-template-columns: repeat(5, minmax(0, 1fr));");
    expect(css).toContain("grid-template-columns: repeat(3, minmax(0, 1fr));");
    expect(css).toContain("grid-template-columns: repeat(2, minmax(0, 1fr));");
    expect(css).toContain("grid-template-columns: 1fr;");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain(".profile-status-overview__spinner");
  });
});
