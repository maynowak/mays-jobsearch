import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import DashboardV2, { DEMO_USER } from "./DashboardV2";
import MocefHelpDialog from "./MocefHelpDialog";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { CareerContextExchange } from "./CareerContextExchange";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { createCareerContext } from "../lib/career/knowledge";

const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

const JOB = {
  jobId: "contract-job-1",
  title: "Contract Engineer",
  companyName: "Contract GmbH",
  location: ["Berlin"],
  source: ["manual"],
  jobOrigin: "manual" as const,
};

function draft(): SessionApplicationV1 {
  return createSessionApplication({
    localId: "contract-local-1",
    now: "2026-11-02T10:00:00.000Z",
    coverLetter: "Dear team,\n\nI am interested.",
    job: JOB,
  });
}

function contrastRatio(a: string, b: string): number {
  const luminance = (hex: string) => {
    const value = hex.replace("#", "");
    const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255);
    const linear = channels.map((channel) =>
      channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    );
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

beforeEach(() => localStorage.setItem("mj-lang", "de"));
afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState({}, "", "/");
  vi.restoreAllMocks();
});

describe("MOCEF_COCKPIT_CONTRACT — package 1: contrast tokens", () => {
  it("uses explicit high-contrast colours for the mobile switcher, options and mobile links", () => {
    expect(css).toMatch(/\.dashboard-section-switcher__label\s*\{\s*color:\s*#1b2333;/);
    expect(css).toMatch(/\.dashboard-section-switcher select\s*\{\s*color:\s*#1b2333;\s*background-color:\s*#ffffff;/);
    expect(css).toMatch(/\.dashboard-section-switcher select option,\s*\.layout-profile-command \.dashboard-section-switcher select option\s*\{\s*color:\s*#1b2333;\s*background-color:\s*#ffffff;/);
    expect(css).toMatch(/\.mobile-link\s*\{\s*color:\s*#1b2333;/);
    expect(css).toMatch(/\.mobile-link\.nav-link-active,\s*\.mobile-link\[aria-current="page"\]\s*\{\s*color:\s*#0f766e;/);
    expect(css).toMatch(/\.mobile-link:hover,\s*\.mobile-link:focus-visible\s*\{\s*color:\s*#0f766e;/);

    expect(contrastRatio("#1b2333", "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#0f766e", "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#dffbff", "#041a2b")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("MOCEF_COCKPIT_CONTRACT — package 2: editor minimum height", () => {
  it("declares min-height >= 220px and vertical resize for both markdown editors", () => {
    const block = css.match(/\.mocef-import__paste textarea,\s*\.jm-cockpit-markdown-editor\s*\{([^}]*)\}/);
    expect(block).not.toBeNull();
    const minHeight = block?.[1].match(/min-height:\s*(\d+)px/);
    expect(Number(minHeight?.[1])).toBeGreaterThanOrEqual(220);
    expect(block?.[1]).toMatch(/resize:\s*vertical/);
  });

  it("applies the editor class to the MOCEF import textarea and the career-context editor", () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveClass("jm-cockpit-markdown-editor");
    cleanup();

    render(
      <LangProvider>
        <CareerContextExchange baseContext={createCareerContext({ documentId: "editor", language: "de", asOf: "2026-12-08" })} />
      </LangProvider>
    );
    expect(screen.getByLabelText("Markdown-Import")).toHaveClass("jm-cockpit-markdown-editor");
  });
});

describe("MOCEF_COCKPIT_CONTRACT — package 3: infographic zoom/pan", () => {
  it("supports zoom buttons, keyboard +/-, reset and arrow pan while keeping Escape and focus trap", () => {
    const onClose = vi.fn();
    render(
      <LangProvider>
        <MocefHelpDialog onClose={onClose} />
      </LangProvider>
    );
    const close = screen.getByRole("button", { name: "Hilfe schließen" });
    expect(document.activeElement).toBe(close);
    // Focus trap: shift+Tab from the first focusable wraps to the last one.
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Bild im Vollbild öffnen" }));

    const stage = screen.getByRole("group", { name: /Infografik-Ansicht/ });
    const image = screen.getByAltText(/MOCEF-Infografik/);
    expect(stage).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("status")).toHaveTextContent("Zoom 100%");

    stage.focus();
    fireEvent.keyDown(stage, { key: "+" });
    expect(screen.getByRole("status")).toHaveTextContent("Zoom 125%");
    expect(image.style.transform).toContain("scale(1.25)");

    fireEvent.keyDown(stage, { key: "ArrowRight" });
    expect(image.style.transform).toContain("translate(24px, 0px)");

    fireEvent.click(screen.getByRole("button", { name: "Vergrößern" }));
    expect(screen.getByRole("status")).toHaveTextContent("Zoom 150%");
    fireEvent.click(screen.getByRole("button", { name: "Verkleinern" }));
    expect(screen.getByRole("status")).toHaveTextContent("Zoom 125%");
    fireEvent.keyDown(stage, { key: "0" });
    expect(screen.getByRole("status")).toHaveTextContent("Zoom 100%");
    expect(image.style.transform).toContain("translate(0px, 0px) scale(1)");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps reduced-motion handling for the zoom stage in CSS", () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.mocef-help-dialog__stage img\s*\{\s*transition:\s*none;/);
  });

  it("exposes English zoom labels", () => {
    localStorage.setItem("mj-lang", "en");
    render(
      <LangProvider>
        <MocefHelpDialog onClose={() => undefined} />
      </LangProvider>
    );
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset zoom" })).toBeInTheDocument();
  });
});

describe("MOCEF_COCKPIT_CONTRACT — package 4: heading hierarchy and position", () => {
  it("renders one h1, no skipped heading levels, visible section headings and position indicators", async () => {
    window.history.replaceState({}, "", "/profil?tab=applications");
    const repository = createSessionApplicationRepository({ initial: [draft()] });
    const { container } = render(
      <LangProvider>
        <DashboardV2
          user={DEMO_USER}
          isDemo
          applicationsSection={
            <ApplicationsSection repository={repository} storageMode="session" isAuthenticated authProfileKey="iss|sub" />
          }
        />
      </LangProvider>
    );
    await screen.findByRole("heading", { name: "Contract Engineer" });
    expect(screen.getByRole("heading", { level: 3, name: "Karriere & Kontext" })).toBeInTheDocument();
    expect(screen.getByText("Abschnitt 1 von 3")).toBeInTheDocument();
    expect(screen.getByText("Abschnitt 2 von 3")).toBeInTheDocument();
    expect(screen.getByText("Abschnitt 3 von 3")).toBeInTheDocument();

    const headings = [...container.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6")];
    expect(headings.filter((heading) => heading.tagName === "H1")).toHaveLength(1);
    let previous = 0;
    for (const heading of headings) {
      const level = Number(heading.tagName.slice(1));
      if (previous > 0) expect(level - previous).toBeLessThanOrEqual(1);
      if (level > previous) previous = level;
    }
    expect(screen.getByRole("heading", { level: 4, name: "Karriere-Kontext austauschen" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 4, name: "Career Intelligence" })).toBeInTheDocument();
  });

  it("provides the English heading and position keys", async () => {
    localStorage.setItem("mj-lang", "en");
    const repository = createSessionApplicationRepository({ initial: [draft()] });
    render(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="session" isAuthenticated authProfileKey="iss|sub" />
      </LangProvider>
    );
    await screen.findByRole("heading", { name: "Contract Engineer" });
    expect(screen.getByRole("heading", { level: 3, name: "Career & context" })).toBeInTheDocument();
    expect(screen.getByText("Section 1 of 3")).toBeInTheDocument();
  });
});

describe("MOCEF_COCKPIT_CONTRACT — package 5: save feedback", () => {
  it("shows busy and role=status on version save and prevents double submit", async () => {
    const base = createSessionApplicationRepository({ initial: [draft()] });
    const original = base.addCoverLetterVersion.bind(base);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolveGate) => { release = resolveGate; });
    const addCoverLetterVersion = vi.fn(async (...args: Parameters<typeof base.addCoverLetterVersion>) => {
      await gate;
      return original(...args);
    });
    const repository = { ...base, addCoverLetterVersion };
    render(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="session" isAuthenticated authProfileKey="iss|sub" />
      </LangProvider>
    );
    await screen.findByRole("heading", { name: "Contract Engineer" });
    fireEvent.click(screen.getByRole("tab", { name: "Dokumente" }));
    const save = screen.getByRole("button", { name: "Aktuellen Entwurf als Version speichern" });
    fireEvent.click(save);
    expect(await screen.findByRole("status")).toHaveTextContent("Wird gespeichert…");
    expect(screen.getByRole("button", { name: "Aktuellen Entwurf als Version speichern" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Aktuellen Entwurf als Version speichern" }));
    expect(addCoverLetterVersion).toHaveBeenCalledTimes(1);
    release();
    expect(await screen.findByText("Anschreiben-Version gespeichert.")).toBeInTheDocument();
  });

  it("shows role=status for edit and follow-up saves", async () => {
    const repository = createSessionApplicationRepository({ initial: [draft()] });
    render(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="session" isAuthenticated authProfileKey="iss|sub" />
      </LangProvider>
    );
    await screen.findByRole("heading", { name: "Contract Engineer" });
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "Gespeichert" } });
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));
    expect(await screen.findByText("Änderungen gespeichert.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Kommunikation" }));
    fireEvent.change(screen.getByLabelText("Wiedervorlagedatum"), { target: { value: "2026-12-20" } });
    fireEvent.click(screen.getByRole("button", { name: "Wiedervorlage speichern" }));
    expect(await screen.findByText("Wiedervorlage gespeichert.")).toBeInTheDocument();
  });
});

describe("MOCEF_COCKPIT_CONTRACT — package 6: KPI regrouping without removal", () => {
  it("keeps every metric with a unique label and grouped sections", async () => {
    const submitted = createSessionApplication({
      localId: "contract-local-2",
      now: "2026-11-02T10:00:00.000Z",
      coverLetter: "",
      job: { ...JOB, jobId: "contract-job-2", title: "Second Job" },
    });
    const repository = createSessionApplicationRepository({ initial: [draft(), { ...submitted, status: "submitted" }] });
    render(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="session" isAuthenticated authProfileKey="iss|sub" />
      </LangProvider>
    );
    await screen.findByRole("heading", { name: "Contract Engineer" });

    for (const label of [
      "Bewerbungen gesamt",
      "Entwürfe",
      "Versendet",
      "Gespräche",
      "Offene Wiedervorlagen",
      "Aktiv",
      "Rückmeldungsquote",
      "Interviews (Status/Termine)",
      "Angebote",
      "Überfällige Wiedervorlagen",
      "Wiedervorlagen 7 Tage",
      "Interviews 7 Tage",
      "Veraltete Entwürfe",
    ]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(screen.getByText("Status & Bestand")).toBeInTheDocument();
    expect(screen.getByText("Wiedervorlagen", { selector: "h4" })).toBeInTheDocument();
    expect(screen.getByText("Fristen", { selector: "h5" })).toBeInTheDocument();

    const labels = [
      ...document.querySelectorAll<HTMLElement>(".applications-metric-card span"),
      ...document.querySelectorAll<HTMLElement>(".career-dashboard__label"),
    ].map((element) => element.textContent?.trim() ?? "");
    expect(labels.length).toBeGreaterThanOrEqual(13);
    expect(new Set(labels).size).toBe(labels.length);
  });
});

describe("MOCEF_COCKPIT_CONTRACT — package 7: MOCEF entry reachable from dashboard navigation", () => {
  it("links from the dashboard to the applications MOCEF workspace without removing its button", async () => {
    const repository = createSessionApplicationRepository({ initial: [draft()] });
    render(
      <LangProvider>
        <DashboardV2
          user={DEMO_USER}
          isDemo
          applicationsSection={
            <ApplicationsSection repository={repository} storageMode="session" isAuthenticated authProfileKey="iss|sub" />
          }
        />
      </LangProvider>
    );
    const nav = screen.getByRole("navigation", { name: "MOCEF-Navigation" });
    const link = within(nav).getByRole("link", { name: "MOCEF-Bewerbungsaustausch" });
    expect(link).toHaveAttribute("href", "/profil?tab=applications#mocef-workspace");
    fireEvent.click(link);
    expect(await screen.findByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" })).toBeInTheDocument();
    expect(document.getElementById("mocef-workspace")).not.toBeNull();
  });

  it("offers an English navigation label", () => {
    localStorage.setItem("mj-lang", "en");
    render(
      <LangProvider>
        <DashboardV2 user={DEMO_USER} isDemo applicationsSection={<section aria-label="Applications">Content</section>} />
      </LangProvider>
    );
    expect(screen.getByRole("link", { name: "MOCEF application exchange" })).toBeInTheDocument();
  });
});
