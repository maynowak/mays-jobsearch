import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import CareerDashboard from "./CareerDashboard";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import MocefHelpDialog from "./MocefHelpDialog";
import { CareerContextExchange } from "./CareerContextExchange";
import { computeCareerDashboard } from "../lib/career/dashboard";
import { createCareerContext } from "../lib/career/knowledge";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";

const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

function application(localId: string, jobId: string, title: string): SessionApplicationV1 {
  return createSessionApplication({
    localId,
    now: "2026-11-02T10:00:00.000Z",
    coverLetter: "Dear team,\n\nI am interested.",
    job: {
      jobId,
      title,
      companyName: "Synthetic GmbH",
      location: ["Berlin"],
      source: ["manual"],
      jobOrigin: "manual",
    },
  });
}

const FIRST = application("presentation-local-1", "presentation-job-1", "First Job");
const SECOND = application("presentation-local-2", "presentation-job-2", "Second Job");

function renderWorkspace(applications: SessionApplicationV1[] = [FIRST, SECOND]) {
  const repository = createSessionApplicationRepository({ initial: applications });
  return render(
    <LangProvider>
      <MocefExchangeWorkspace repository={repository} applications={applications} storageMode="session" />
    </LangProvider>
  );
}

function renderApplications() {
  const repository = createSessionApplicationRepository({ initial: [FIRST, SECOND] });
  return render(
    <LangProvider>
      <ApplicationsSection
        repository={repository}
        storageMode="session"
        isAuthenticated
        authProfileKey="iss|sub"
      />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  window.history.replaceState({}, "", "/profil?tab=applications");
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState({}, "", "/");
  vi.restoreAllMocks();
});

describe("MOCEF_WORKSPACE_PRESENTATION_CONTRACT — UX-06 area structure and OBS-01 heading", () => {
  it("offers the three areas, places the single workspace directly below the area navigation and preserves state", async () => {
    renderApplications();
    await screen.findByRole("heading", { name: "First Job" });

    const areaNav = screen.getByRole("navigation", { name: "Bereiche der Bewerbungsverwaltung" });
    const applicationsArea = within(areaNav).getByRole("button", { name: "Meine Bewerbungen" });
    const careerArea = within(areaNav).getByRole("button", { name: "Career Dashboard" });
    const mocefArea = within(areaNav).getByRole("button", { name: "MOCEF-Austausch" });
    // K08: jump navigation has no persistent active tab state / aria-current.
    for (const areaButton of [applicationsArea, careerArea, mocefArea]) {
      expect(areaButton).not.toHaveAttribute("aria-current");
      expect(areaButton).not.toHaveClass("applications-area-button--active");
    }

    // UX-03: the contained MOCEF workspace sits directly below the area
    // navigation, before career dashboard and applications management, with
    // exactly one instance and no duplicate at the page end.
    expect(document.querySelector(".applications-layout")).not.toBeNull();
    expect(document.querySelector(".applications-career")).not.toBeNull();
    expect(document.querySelectorAll("#mocef-workspace")).toHaveLength(1);
    expect(document.querySelectorAll(".mocef-workspace")).toHaveLength(1);
    const workspaceBeforeOpen = document.getElementById("mocef-workspace") as HTMLElement;
    expect(document.getElementById("mocef-workspace-panel")).toHaveAttribute("hidden");
    expect(areaNav.compareDocumentPosition(workspaceBeforeOpen) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    fireEvent.click(mocefArea);
    expect(await screen.findByRole("tab", { name: "Export" })).toBeInTheDocument();
    expect(mocefArea).not.toHaveAttribute("aria-current");
    expect(mocefArea).not.toHaveClass("applications-area-button--active");
    expect(document.getElementById("mocef-workspace")).toHaveClass("applications-jump-target");

    const workspace = document.getElementById("mocef-workspace") as HTMLElement;
    const layout = document.querySelector(".applications-layout") as HTMLElement;
    const career = document.querySelector(".applications-career") as HTMLElement;
    const management = document.querySelector(".applications-management") as HTMLElement;
    expect(workspace.compareDocumentPosition(career) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(workspace.compareDocumentPosition(layout) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(career.compareDocumentPosition(management) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(management.compareDocumentPosition(workspace) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(0);
    expect(document.getElementById("mocef-workspace-panel")).not.toHaveAttribute("hidden");

    // OBS-01: own workspace heading, no "Profil" label on the workspace itself.
    expect(within(workspace).getByRole("heading", { level: 3, name: "MOCEF-Austausch" })).toBeInTheDocument();
    expect(within(workspace).getByRole("heading", { level: 4, name: "MOCEF-Anwendungsaustausch" })).toBeInTheDocument();
    expect(workspace.textContent).not.toMatch(/\bProfil\b/);

    fireEvent.click(screen.getByRole("checkbox", { name: "Second Job" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));

    fireEvent.click(applicationsArea);
    await waitFor(() => expect(screen.queryByRole("tab", { name: "Import-Vorschau" })).toBeNull());
    expect(applicationsArea).not.toHaveAttribute("aria-current");
    expect(applicationsArea).not.toHaveClass("applications-area-button--active");
    expect(screen.getByRole("heading", { name: "First Job" })).toBeInTheDocument();

    // Reopening through the area navigation keeps tab and selection state.
    fireEvent.click(mocefArea);
    expect(await screen.findByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    expect((screen.getByRole("checkbox", { name: "Second Job" }) as HTMLInputElement).checked).toBe(true);
  });

  it("renders English area labels and heading", async () => {
    localStorage.setItem("mj-lang", "en");
    renderApplications();
    await screen.findByRole("heading", { name: "First Job" });
    const areaNav = screen.getByRole("navigation", { name: "Application workspace areas" });
    expect(within(areaNav).getByRole("button", { name: "My applications" })).toBeInTheDocument();
    expect(within(areaNav).getByRole("button", { name: "Career dashboard" })).toBeInTheDocument();
    expect(within(areaNav).getByRole("button", { name: "MOCEF exchange" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "MOCEF exchange" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 4, name: "MOCEF application exchange" })).toBeInTheDocument();
  });
});

describe("MOCEF_WORKSPACE_PRESENTATION_CONTRACT — UX-07 compact export layout", () => {
  it("places selection and scope side by side on desktop and stacks them on mobile via CSS", async () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    const grid = document.querySelector(".mocef-export__grid") as HTMLElement;
    expect(grid).not.toBeNull();
    expect(grid.querySelector(".mocef-export__column--selection")).not.toBeNull();
    expect(grid.querySelector(".mocef-export__column--scope")).not.toBeNull();
    expect(within(grid.querySelector(".mocef-export__column--selection") as HTMLElement).getByText("Ausgewählte Bewerbungen")).toBeInTheDocument();
    expect(within(grid.querySelector(".mocef-export__column--scope") as HTMLElement).getByText("Optionale Daten (standardmäßig ausgeschlossen)")).toBeInTheDocument();

    const desktop = css.match(/\.mocef-export__grid\s*\{([^}]*)\}/);
    expect(desktop?.[1]).toMatch(/display:\s*grid/);
    expect(desktop?.[1]).toMatch(/grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
    expect(desktop?.[1]).toMatch(/min-width:\s*0/);
    expect(css).toMatch(/@media \(max-width: 860px\)\s*\{\s*\.mocef-export__grid\s*\{[^}]*grid-template-columns:\s*1fr;/);
    expect(screen.getByRole("heading", { level: 3, name: "MOCEF-Austausch" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 4, name: "MOCEF-Anwendungsaustausch" })).toBeInTheDocument();
  });
});

describe("MOCEF_WORKSPACE_PRESENTATION_CONTRACT — UX-08 collapsible privacy details", () => {
  it("keeps essential hints visible outside the collapsible detailed background info", () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));

    const details = document.querySelector("details.mocef-privacy-details") as HTMLDetailsElement;
    expect(details).not.toBeNull();
    expect(details.open).toBe(false);
    const summary = details.querySelector("summary") as HTMLElement;
    expect(summary).toHaveTextContent("Exportumfang und Datenkategorien");

    const essentialTexts: [RegExp, string][] = [
      [/Exporte werden lokal im Browser erzeugt/, "sharing hint"],
      [/Exportumfang: Der Auswahlexport enthält nur die angehakten Bewerbungen/, "scope hint"],
      [/Kontaktdaten, Notizen, Anschreiben, CV-Inhalte, Verlauf und Gehalt sind standardmäßig ausgeschlossen/, "optional data hint"],
      [/Aktivierte optionale Kategorien: keine/, "active selection hint"],
    ];
    for (const [pattern, label] of essentialTexts) {
      const element = screen.getByText(pattern);
      expect(element.closest("details"), label).toBeNull();
    }

    // Full detailed background remains reachable inside the collapsible block.
    expect(within(details).getByText(/Stellenreferenz, Bewerbungsstatus/)).toBeInTheDocument();
    expect(within(details).getByText(/Eigentümer-ID, Tokens, Cookies, Secrets/)).toBeInTheDocument();
    expect(within(details).getByText(/summaryOnly/)).toBeInTheDocument();
    expect(css).toMatch(/\.mocef-privacy-details > summary\s*\{[^}]*min-height:\s*44px/s);

    // Consent is unchanged: optional data stays off by default.
    for (const label of [
      "Kontaktdaten",
      "Freitextnotizen",
      "Anschreiben",
      "Verlauf und Statusverlauf",
      "CV-Referenz (keine PDF- oder CV-Rohdaten)",
      "Gehaltsvorstellung und -angebot",
    ]) {
      expect((screen.getByLabelText(label) as HTMLInputElement).checked).toBe(false);
    }
  });
});

describe("MOCEF_WORKSPACE_PRESENTATION_CONTRACT — UX-09 compact selection list", () => {
  it("shows a selected count and select-all without changing application IDs or export scope", () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));

    expect(screen.getByText("Ausgewählt: 0 von 2")).toBeInTheDocument();
    const selectAll = screen.getByRole("checkbox", { name: "Alle Bewerbungen auswählen" }) as HTMLInputElement;
    expect(selectAll.checked).toBe(false);
    const first = screen.getByRole("checkbox", { name: "First Job" }) as HTMLInputElement;
    const second = screen.getByRole("checkbox", { name: "Second Job" }) as HTMLInputElement;
    expect(first.checked).toBe(false);
    expect(second.checked).toBe(false);
    expect(screen.getByRole("button", { name: "Auswahl exportieren" })).toBeDisabled();

    fireEvent.click(selectAll);
    expect(screen.getByText("Ausgewählt: 2 von 2")).toBeInTheDocument();
    expect(first.checked).toBe(true);
    expect(second.checked).toBe(true);
    expect(screen.getByRole("button", { name: "Auswahl exportieren" })).toBeEnabled();

    fireEvent.click(first);
    expect(screen.getByText("Ausgewählt: 1 von 2")).toBeInTheDocument();
    expect(selectAll.checked).toBe(false);
    expect(second.checked).toBe(true);

    fireEvent.click(selectAll);
    expect(screen.getByText("Ausgewählt: 2 von 2")).toBeInTheDocument();
    fireEvent.click(selectAll);
    expect(screen.getByText("Ausgewählt: 0 von 2")).toBeInTheDocument();
    expect(first.checked).toBe(false);
    expect(second.checked).toBe(false);
    expect(screen.getByRole("button", { name: "Auswahl exportieren" })).toBeDisabled();
  });
});

describe("MOCEF_WORKSPACE_PRESENTATION_CONTRACT — UX-10 grouped export actions", () => {
  it("groups primary, complete-portfolio and template actions with distinct labels", () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));

    const primary = screen.getByRole("group", { name: "Bewerbungen exportieren" });
    const selected = within(primary).getByRole("button", { name: "Auswahl exportieren" });
    expect(selected).toHaveClass("letter-btn");
    expect(within(primary).getByRole("button", { name: "Kompakte Übersicht exportieren" })).toBeInTheDocument();

    const complete = screen.getByRole("group", { name: "Gesamter berechtigter Bestand" });
    const all = within(complete).getByRole("button", { name: "Vollständigen berechtigten Bestand exportieren" });
    expect(all).toHaveClass("mocef-export__all");
    expect(all).not.toHaveClass("letter-btn");

    const templates = screen.getByRole("group", { name: "Vorlagen und Beispiele" });
    expect(within(templates).getByRole("button", { name: "KI-Vorlage herunterladen" })).toBeInTheDocument();
    expect(within(templates).getByRole("button", { name: "Synthetisches Beispiel herunterladen" })).toBeInTheDocument();
    expect(within(templates).getByRole("button", { name: "Changes-Vorlage herunterladen" })).toBeInTheDocument();
    expect(css).toMatch(/\.mocef-export__action-group--primary\s*\{[^}]*border-color:/);
  });

  it("exposes the new labels in English", () => {
    localStorage.setItem("mj-lang", "en");
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "Open MOCEF workspace" }));
    expect(screen.getByText("Selected: 0 of 2")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Select all applications" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Export applications" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Complete authorized portfolio" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Templates and examples" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "MOCEF exchange" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 4, name: "MOCEF application exchange" })).toBeInTheDocument();
  });
});

describe("MOCEF_WORKSPACE_PRESENTATION_CONTRACT — UX-11 career context editor", () => {
  it("styles a larger Markdown editor with scoped container and >=44px actions", () => {
    render(
      <LangProvider>
        <CareerContextExchange baseContext={createCareerContext({ documentId: "contract-editor", language: "de", asOf: "2026-12-08" })} />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Arbeitsbereich öffnen" }));
    const textarea = document.getElementById("career-context-markdown") as HTMLTextAreaElement;
    expect(textarea).not.toBeNull();
    expect(textarea).toHaveClass("jm-cockpit-markdown-editor");
    expect(textarea.closest(".career-context-exchange")).not.toBeNull();
    expect(screen.getByLabelText("Markdown-Import")).toBe(textarea);

    const container = css.match(/\.career-context-exchange\s*\{([^}]*)\}/);
    expect(container?.[1]).toMatch(/padding:\s*16px/);
    expect(container?.[1]).toMatch(/border:/);
    expect(container?.[1]).toMatch(/border-radius:\s*var\(--radius\)/);
    const editor = css.match(/\.career-context-exchange #career-context-markdown\s*\{([^}]*)\}/);
    expect(editor).not.toBeNull();
    const minHeight = Number(editor?.[1].match(/min-height:\s*(\d+)px/)?.[1]);
    expect(minHeight).toBeGreaterThanOrEqual(300);
    expect(editor?.[1]).toMatch(/width:\s*100%/);
    expect(editor?.[1]).toMatch(/resize:\s*vertical/);
    expect(editor?.[1]).toMatch(/border:\s*1px solid var\(--brand\)/);
    expect(css).toMatch(/\.career-context-exchange #career-context-markdown:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--brand-dark\)/);
    const actions = css.match(/\.career-context-exchange__actions button,\s*\.career-context-exchange__actions a\s*\{([^}]*)\}/);
    expect(actions?.[1]).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(/\.career-context-exchange__actions button:focus-visible,\s*\.career-context-exchange__actions a:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--brand-dark\)/);
    expect(css).toMatch(/@media \(max-width: 640px\)\s*\{[^@]*\.career-context-exchange #career-context-markdown\s*\{[^}]*min-height:\s*(2[6-9]\d|[3-9]\d\d)px/);
  });
});

describe("MOCEF_WORKSPACE_PRESENTATION_CONTRACT — UX-12 compact career KPIs", () => {
  it("keeps every KPI and group while organizing them compactly without overflow", () => {
    const model = computeCareerDashboard([FIRST, SECOND], {
      asOf: "2026-12-08T12:00:00Z",
      timezone: "Europe/Berlin",
      population: "authorized-snapshot",
    });
    render(<LangProvider><CareerDashboard dashboard={model} /></LangProvider>);

    const groups = document.querySelector(".career-dashboard__groups") as HTMLElement;
    expect(groups).not.toBeNull();
    expect(groups.querySelectorAll("[data-kpi-group]")).toHaveLength(3);
    expect(document.querySelectorAll(".career-dashboard__card")).toHaveLength(10);

    for (const label of [
      "Bewerbungen",
      "Aktiv",
      "Entwürfe",
      "Rückmeldungsquote",
      "Interviews (Status/Termine)",
      "Angebote",
      "Überfällige Wiedervorlagen",
      "Wiedervorlagen 7 Tage",
      "Interviews 7 Tage",
      "Veraltete Entwürfe",
      "Bestand",
      "Ergebnisse",
      "Fristen",
      "Quellenverteilung (gesamter bestätigter Bestand, ohne Zeitraum-/Statusfilter)",
    ]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }

    const groupRule = css.match(/\.career-dashboard__groups\s*\{([^}]*)\}/);
    expect(groupRule?.[1]).toMatch(/grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
    expect(groupRule?.[1]).toMatch(/min-width:\s*0/);
    expect(css).toMatch(/@media \(max-width: 900px\)\s*\{\s*\.career-dashboard__groups\s*\{[^}]*grid-template-columns:\s*1fr;/);
    expect(css).toMatch(/\.career-dashboard__card\s*\{[^}]*padding:\s*8px 10px/);

    // Infographic zoom/pan is preserved.
    render(<LangProvider><MocefHelpDialog onClose={() => undefined} /></LangProvider>);
    const zoomStatus = () => screen.getByText(/Zoom \d+%/, { selector: ".mocef-help-dialog__zoom-status" });
    expect(zoomStatus()).toHaveTextContent("Zoom 100%");
    fireEvent.click(screen.getByRole("button", { name: "Vergrößern" }));
    expect(zoomStatus()).toHaveTextContent("Zoom 125%");
    expect(css).toMatch(/\.mocef-help-dialog__zoom-toolbar button\s*\{[^}]*min-width:\s*44px;[^}]*min-height:\s*44px;/s);
  });
});

describe("MOCEF_WORKSPACE_PRESENTATION_CONTRACT — UX-03 unified collapse action", () => {
  it("offers exactly one clear collapse action and keeps focus and state", () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    const collapse = screen.getByRole("button", { name: "Einklappen" });
    expect(collapse).toBeInTheDocument();
    expect(collapse).toHaveAttribute("aria-expanded", "true");
    expect(collapse).toHaveAttribute("aria-controls", "mocef-workspace-panel");
    expect(collapse.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("button", { name: "Zurück zu den Bewerbungen" })).toBeNull();
    expect(screen.queryByRole("button", { name: "MOCEF-Arbeitsbereich schließen" })).toBeNull();
    expect(screen.getAllByRole("button", { name: /einklappen|schließen/i }).filter((button) =>
      /Einklappen|MOCEF-Arbeitsbereich schließen/.test(button.textContent ?? "")
    )).toHaveLength(1);

    fireEvent.click(screen.getByRole("checkbox", { name: "Second Job" }));
    fireEvent.click(collapse);
    expect(screen.queryByRole("tab", { name: "Export" })).toBeNull();
    const openButton = screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" });
    expect(openButton).toHaveFocus();
    expect(window.location.pathname).toBe("/profil");
    expect(window.location.search).not.toContain("mocef=");

    fireEvent.click(openButton);
    expect((screen.getByRole("checkbox", { name: "Second Job" }) as HTMLInputElement).checked).toBe(true);
  });
});
