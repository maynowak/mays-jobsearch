import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import SourcesChart, { type SourcesChartCopy } from "./career/SourcesChart";
import type { CareerChartInteractions } from "./career/CareerTooltip";
import { buildCareerDashboardChartData } from "../lib/career/dashboardAnalytics";
import { buildPortfolioFiles } from "../lib/mocef/export";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";

function makeApplication(
  localId: string,
  title: string,
  companyName: string,
  options: { applicationDate?: string; status?: SessionApplicationV1["status"]; source?: string[] } = {},
): SessionApplicationV1 {
  const base = createSessionApplication({
    localId,
    now: "2026-12-18T09:00:00Z",
    coverLetter: "",
    job: {
      jobId: `job-${localId}`,
      title,
      companyName,
      location: ["Darmstadt"],
      source: ["manual"],
      jobOrigin: "manual",
    },
  });
  return {
    ...base,
    job: { ...base.job, source: options.source ?? ["manual"] },
    status: options.status ?? "submitted",
    ...(options.applicationDate ? { applicationDate: options.applicationDate } : {}),
  };
}

function openWorkspace(): void {
  fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
}

describe("JM-MOCEF-AND-CAREER-USABILITY-POLISH-01 — P1 infographic help", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => {
    cleanup();
    localStorage.removeItem("mj-lang");
    vi.restoreAllMocks();
  });

  it("A01/A02/A03: serves the 2.17.4 graphic with stable placeholder, zoom, keyboard and fullscreen", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
      </LangProvider>,
    );
    openWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "Hey, guck mal!" }));
    const dialog = await screen.findByRole("dialog", { name: /Hey, guck mal/i });
    const image = within(dialog).getByAltText(/KI-generierte MOCEF-Infografik \(Stand 2\.17\.4/i) as HTMLImageElement;
    expect(image).toHaveAttribute("src", "/images/mocef/mocef-career-intelligence-overview.webp");
    expect(image).toHaveAttribute("width", "1672");
    expect(image).toHaveAttribute("height", "941");
    expect(image.getAttribute("alt")).toContain("Stand 2.17.4");
    expect(image).toHaveAttribute("data-illustration-version", "2.17.4");
    expect(dialog.querySelector(".mocef-help-dialog__placeholder")).toHaveTextContent("Infografik wird geladen");
    const stage = dialog.querySelector<HTMLElement>(".mocef-help-dialog__stage")!;
    expect(stage).toHaveAttribute("data-image-state", "loading");
    expect(stage).toHaveAttribute("aria-busy", "true");
    expect(stage).toHaveAttribute("data-illustration-language", "de");

    fireEvent.load(image);
    expect(stage).toHaveAttribute("data-image-state", "loaded");
    expect(stage).toHaveAttribute("aria-busy", "false");
    expect(within(dialog).queryByText("Infografik wird geladen")).toBeNull();
    expect(dialog.querySelector("figcaption")?.textContent).toContain("2.17.4");
    expect(dialog.querySelector("figcaption")?.textContent).toContain("KI-generierte Produktillustration");
    expect(dialog.textContent).toMatch(/eine englischsprachige Bildfassung ist nicht vorhanden/i);

    // A02: keyboard zoom/reset and fullscreen action stay wired.
    stage.focus();
    fireEvent.keyDown(stage, { key: "+" });
    expect(screen.getByText("Zoom 125%")).toBeInTheDocument();
    fireEvent.keyDown(stage, { key: "0" });
    expect(screen.getByText("Zoom 100%")).toBeInTheDocument();
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(image, "requestFullscreen", {
      value: requestFullscreen,
      configurable: true,
    });
    fireEvent.click(screen.getByRole("button", { name: "Bild im Vollbild öffnen" }));
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
  });

  it("A10: English UI keeps the original German graphic and discloses it instead of faking a translation", async () => {
    localStorage.setItem("mj-lang", "en");
    const repository = createSessionApplicationRepository({ initial: [] });
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
      </LangProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open MOCEF workspace" }));
    fireEvent.click(screen.getByRole("button", { name: "Hey, take a look!" }));
    const dialog = await screen.findByRole("dialog");
    const image = within(dialog).getByRole("img") as HTMLImageElement;
    expect(image).toHaveAttribute("src", "/images/mocef/mocef-career-intelligence-overview.webp");
    expect(image.getAttribute("alt")).toContain("German-language");
    expect(image.getAttribute("alt")).toContain("This is the original German-language illustration");
    expect(dialog.querySelector("figcaption")?.textContent).toContain("no English-language graphic is available");
    expect(dialog.textContent).not.toMatch(/English-language illustration\)/);
  });
});

describe("JM-MOCEF-AND-CAREER-USABILITY-POLISH-01 — P2 dirty state and export metadata", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => {
    cleanup();
    localStorage.removeItem("mj-lang");
    vi.restoreAllMocks();
  });

  it("A05/A06/A07: unchanged portfolio no-op does not block filter navigation, keeps preview on area switch, and real dirty input is guarded without duplicate confirm", async () => {
    const apps = [
      makeApplication("polish-a", "Alpha Analyst", "Doppel GmbH", {
        applicationDate: "2026-12-01T10:00:00Z",
        status: "submitted",
      }),
      makeApplication("polish-b", "Beta Analyst", "Doppel GmbH", {
        status: "draft",
      }),
    ];
    const repository = createSessionApplicationRepository({ initial: apps });
    localStorage.setItem("mj-lang", "de");
    render(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="session" isAuthenticated />
      </LangProvider>,
    );
    await waitFor(() => expect(document.querySelectorAll(".applications-list__item")).toHaveLength(2));
    fireEvent.click(document.querySelector<HTMLButtonElement>('.applications-area-button[data-area="mocef"]')!);
    await screen.findByRole("tab", { name: "Export" });

    // A08: each export row distinguishes same-company entries with title,
    // company, status, and application date or "Erstellt am" fallback.
    const rowA = document.querySelector<HTMLElement>('.mocef-selection__item[data-application-id="polish-a"]')!;
    const rowB = document.querySelector<HTMLElement>('.mocef-selection__item[data-application-id="polish-b"]')!;
    expect(rowA.textContent).toContain("Alpha Analyst");
    expect(rowA.textContent).toContain("Doppel GmbH");
    expect(rowA.textContent).toContain("Beworben / Antwort ausstehend");
    expect(rowA.textContent).toContain("Bewerbungsdatum:");
    expect(rowA).toHaveAttribute("data-application-status", "submitted");
    expect(rowB.textContent).toContain("Beta Analyst");
    expect(rowB.textContent).toContain("Doppel GmbH");
    expect(rowB.textContent).toContain("Entwurf");
    expect(rowB.textContent).toContain("Erstellt am:");
    expect(rowB).toHaveAttribute("data-application-status", "draft");

    // Re-import the own unchanged full export as read-only comparison.
    const exported = buildPortfolioFiles(apps, "session", "full_authorized", {})[0].markdown;
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), { target: { value: exported } });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    const portfolio = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(portfolio.textContent).toContain("Unveränderter MOCEF-Export");
    expect(document.querySelector(".mocef-workspace--open")).not.toBeNull();

    // A05: filter change applies immediately, no dirty dialog, preview kept.
    const search = screen.getByLabelText("Bewerbungen durchsuchen") as HTMLInputElement;
    fireEvent.change(search, { target: { value: "Beta" } });
    await waitFor(() => expect(document.querySelectorAll(".applications-list__item")).toHaveLength(1));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" })).toBeInTheDocument();

    // Normal area switch collapses but preserves the open read-only preview.
    fireEvent.click(document.querySelector<HTMLButtonElement>('.applications-area-button[data-area="applications"]')!);
    expect(document.querySelector(".mocef-workspace--open")).toBeNull();
    expect(document.querySelector(".mocef-portfolio")).not.toBeNull();
    fireEvent.click(document.querySelector<HTMLButtonElement>('.applications-area-button[data-area="mocef"]')!);
    await waitFor(() => expect(document.querySelector(".mocef-workspace--open")).not.toBeNull());
    expect(screen.getByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" })).toBeVisible();

    // A06/A07: a real edited import draft is still guarded; discard in the
    // custom dialog applies the view without a duplicate native confirm.
    const confirmSpy = vi.spyOn(window, "confirm");
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
      target: { value: "Echter ungespeicherter Importentwurf" },
    });
    fireEvent.change(search, { target: { value: "Alpha" } });
    const guard = await screen.findByRole("alertdialog", { name: "Ungespeicherte MOCEF-Eingabe" });
    fireEvent.click(within(guard).getByRole("button", { name: "Weiter bearbeiten" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(search.value).toBe("Beta");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("Echter ungespeicherter Importentwurf");

    fireEvent.change(search, { target: { value: "Alpha" } });
    const guard2 = await screen.findByRole("alertdialog", { name: "Ungespeicherte MOCEF-Eingabe" });
    fireEvent.click(within(guard2).getByRole("button", { name: "Änderungen verwerfen" }));
    await waitFor(() => expect(document.querySelectorAll(".applications-list__item")).toHaveLength(1));
    expect(search.value).toBe("Alpha");
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(document.querySelector(".mocef-workspace--open")).toBeNull();
  });
});

describe("JM-MOCEF-AND-CAREER-USABILITY-POLISH-01 — P4 unified source percentages", () => {
  it("uses the displayed filtered stock as denominator for every source share (11/10/8/3 of 32)", () => {
    const counts = [
      ["manual", 11],
      ["arbeitsagentur", 10],
      ["arbeitnow", 8],
      [null, 3],
    ] as const;
    const apps: SessionApplicationV1[] = [];
    for (const [source, count] of counts) {
      for (let index = 0; index < count; index += 1) {
        apps.push(
          makeApplication(`source-${apps.length}`, `Job ${apps.length}`, "Co", {
            applicationDate: "2026-12-10",
            source: source ? [source] : [],
          }),
        );
      }
    }
    const result = buildCareerDashboardChartData({
      applications: apps,
      scope: { asOf: "2026-12-23", timezone: "Europe/Berlin", population: "authorized-snapshot" },
    });
    expect(result.filteredApplications).toBe(32);
    expect(result.unknownSourceApplications).toBe(3);
    expect(result.sources.map((entry) => [entry.id, entry.count, entry.share])).toEqual([
      ["manual", 11, 11 / 32],
      ["arbeitsagentur", 10, 10 / 32],
      ["arbeitnow", 8, 8 / 32],
    ]);

    const copy: SourcesChartCopy = {
      empty: "Keine Quellenangaben im Zeitraum.",
      unknownLabel: "Ohne Quellenangabe",
      knownTotalLabel: "Mit Quellenangabe",
      withoutSourceLabel: "ohne Quellenangabe",
      roundingNote: "Prozente auf eine Dezimalstelle gerundet; die Summe kann rundungsbedingt geringfügig von 100 % abweichen.",
    };
    const interactions: CareerChartInteractions = {
      enter: vi.fn(), leave: vi.fn(), focus: vi.fn(), blur: vi.fn(),
      activate: vi.fn(), keyActivate: vi.fn(), escape: vi.fn(),
    };
    const tooltipFor = vi.fn((id, label, _count, share, denominator) => ({
      title: label, chip: id, statusKey: null, count: "", share: `${share}`, rows: [], foot: `${denominator}`,
    }));
    const { container } = render(
      <SourcesChart
        sources={result.sources}
        unknownSourceApplications={result.unknownSourceApplications}
        filteredApplications={result.filteredApplications}
        lang="de"
        copy={copy}
        naLabel="k. A."
        tooltipFor={tooltipFor}
        interactions={interactions}
      />,
    );
    expect(container.querySelector(".career-dashboard__source-row[aria-label^='Manuell erfasst: 11']")?.getAttribute("aria-label"))
      .toBe("Manuell erfasst: 11 · 34,4 %");
    expect(container.querySelector(".career-dashboard__source-row[aria-label^='Bundesagentur für Arbeit: 10']")?.getAttribute("aria-label"))
      .toBe("Bundesagentur für Arbeit: 10 · 31,3 %");
    expect(container.querySelector(".career-dashboard__source-row[aria-label^='Arbeitnow: 8']")?.getAttribute("aria-label"))
      .toBe("Arbeitnow: 8 · 25,0 %");
    expect(container.querySelector(".career-dashboard__source-row[aria-label^='Ohne Quellenangabe: 3']")?.getAttribute("aria-label"))
      .toBe("Ohne Quellenangabe: 3 · 9,4 %");
    for (const call of tooltipFor.mock.calls) expect(call[4]).toBe(32);
    expect(container.querySelector(".career-dashboard__source-rounding")?.textContent).toContain("geringfügig von 100 % abweichen");
    expect(container.querySelector(".career-dashboard__donut-note")?.textContent)
      .toContain("alle Anteile von 32 gefilterten Bewerbungen");
  });
});
