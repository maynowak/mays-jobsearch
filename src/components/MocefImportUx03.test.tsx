import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import DashboardV2, { DEMO_USER } from "./DashboardV2";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { buildPortfolioFiles } from "../lib/mocef/export";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import type { MocefApplicationDocument } from "../lib/mocef/types";
import { formatFileSize } from "../lib/fileSize";

vi.mock("../lib/mocef/export", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/mocef/export")>();
  return {
    ...actual,
    buildPortfolioFiles: vi.fn(actual.buildPortfolioFiles),
  };
});

const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

function makeApp(
  localId: string,
  title: string,
  overrides: Partial<SessionApplicationV1> = {},
): SessionApplicationV1 {
  const base = createSessionApplication({
    localId,
    now: "2026-12-08T09:00:00Z",
    job: {
      jobId: `ux03-job-${localId}`,
      title,
      companyName: "UX03 GmbH",
      location: ["Berlin"],
      source: ["manual"],
      jobOrigin: "manual",
    },
    coverLetter: `Cover letter ${title}`,
  });
  return { ...base, ...overrides };
}

const FIRST = makeApp("ux03-local-1", "First UX Job");
const SECOND = makeApp("ux03-local-2", "Second UX Job");

function changesDocument(jobId = "ux03-created-job", title = "UX03 Created Job"): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: `ux03-changes-${jobId}`,
    generatedAt: "2026-12-08T11:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations: [
      {
        operationId: `ux03-op-${jobId}`,
        op: "create",
        input: {
          job: {
            jobId,
            title,
            companyName: "UX03 GmbH",
            location: ["Berlin"],
            source: ["manual"],
            jobOrigin: "manual",
          },
        },
      },
    ],
    extensions: {},
  };
}

function renderApplications(applications: SessionApplicationV1[] = [FIRST, SECOND]) {
  const repository = createSessionApplicationRepository({ initial: applications });
  const view = render(
    <LangProvider>
      <ApplicationsSection
        repository={repository}
        storageMode="session"
        isAuthenticated
        authProfileKey="iss|sub"
      />
    </LangProvider>,
  );
  return { ...view, repository };
}

function renderWorkspace(
  applications: SessionApplicationV1[] = [FIRST, SECOND],
  options: { storageMode?: "session" | "remote"; contextKey?: string; repository?: ReturnType<typeof createSessionApplicationRepository> } = {},
) {
  const repository = options.repository ?? createSessionApplicationRepository({ initial: applications });
  const view = render(
    <LangProvider>
      <MocefExchangeWorkspace
        repository={repository}
        applications={applications}
        storageMode={options.storageMode ?? "session"}
        contextKey={options.contextKey}
      />
    </LangProvider>,
  );
  return { ...view, repository };
}

function openWorkspace(): void {
  fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
}

function chooseFile(input: HTMLInputElement, name: string, text: string): void {
  const file = {
    name,
    type: "text/markdown",
    size: text.length,
    text: async () => text,
  } as unknown as File;
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  fireEvent.change(input);
}

let blobs: Blob[] = [];
let clickSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  window.history.replaceState({}, "", "/profil?tab=applications");
  blobs = [];
  vi.mocked(buildPortfolioFiles).mockClear();
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn((blob: Blob) => {
      blobs.push(blob);
      return `blob:ux03-${blobs.length}`;
    }),
  });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
  clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, "", "/");
  clickSpy.mockRestore();
  vi.restoreAllMocks();
});

describe("JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-03 — placement and deep links", () => {
  it("places exactly one collapsed workspace directly below the area navigation with consistent numbering", async () => {
    const scrollSpy = vi.fn();
    const originalScroll = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollSpy;
    try {
      renderApplications();
      await screen.findByRole("heading", { name: "First UX Job" });

      const areaNav = screen.getByRole("navigation", { name: "Bereiche der Bewerbungsverwaltung" });
      const workspace = document.getElementById("mocef-workspace") as HTMLElement;
      const career = document.querySelector(".applications-career") as HTMLElement;
      const management = document.querySelector(".applications-management") as HTMLElement;

      // U01/U02/U04: one instance, the direct element sibling after the nav.
      expect(areaNav.nextElementSibling).toBe(workspace);
      expect(document.querySelectorAll("#mocef-workspace")).toHaveLength(1);
      expect(document.querySelectorAll(".mocef-workspace")).toHaveLength(1);
      expect(workspace.compareDocumentPosition(career) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(career.compareDocumentPosition(management) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(management.compareDocumentPosition(workspace) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(0);
      expect(screen.getAllByText("Abschnitt 1 von 3")).toHaveLength(1);
      expect(screen.getAllByText("Abschnitt 2 von 3")).toHaveLength(1);
      expect(screen.getAllByText("Abschnitt 3 von 3")).toHaveLength(1);
      expect(within(workspace).getByText("Abschnitt 1 von 3")).toBeInTheDocument();
      expect(within(career).getByText("Abschnitt 2 von 3")).toBeInTheDocument();
      expect(within(management).getByText("Abschnitt 3 von 3")).toBeInTheDocument();

      // U03: collapsed by default; only a click opens it.
      expect(document.getElementById("mocef-workspace-panel")).toHaveAttribute("hidden");
      expect(screen.queryByRole("tab", { name: "Export" })).toBeNull();
      expect(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" })).toHaveAttribute(
        "aria-expanded",
        "false",
      );

      scrollSpy.mockClear();
      fireEvent.click(within(areaNav).getByRole("button", { name: "MOCEF-Austausch" }));
      expect(await screen.findByRole("tab", { name: "Export" })).toBeInTheDocument();
      expect(document.getElementById("mocef-workspace-panel")).not.toHaveAttribute("hidden");
      expect(workspace).toHaveClass("applications-jump-target");
      await waitFor(() => expect(workspace).toHaveFocus());
      expect(scrollSpy).toHaveBeenCalledWith(expect.objectContaining({ block: "start" }));
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScroll;
    }
  });

  it("opens via existing ?mocef deep link with tab/selection, clears the query on collapse and keeps state for reopen", async () => {
    window.history.replaceState(
      {},
      "",
      "/profil?tab=applications&mocef=import&mocefSel=ux03-local-2",
    );
    const { repository } = renderApplications();
    await screen.findByRole("heading", { name: "First UX Job" });

    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    expect(screen.getByRole("checkbox", { name: "Second UX Job" })).toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: "Einklappen" }));
    expect(screen.queryByRole("tab", { name: "Export" })).toBeNull();
    await waitFor(() => expect(window.location.search).toBe("?tab=applications"));
    expect(window.location.pathname).toBe("/profil");
    expect(await repository.list()).toHaveProperty("items");

    const areaNav = screen.getByRole("navigation", { name: "Bereiche der Bewerbungsverwaltung" });
    fireEvent.click(within(areaNav).getByRole("button", { name: "MOCEF-Austausch" }));
    expect(await screen.findByRole("tab", { name: "Export" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("checkbox", { name: "Second UX Job" })).toBeChecked();
  });

  it("keeps the DashboardV2 #mocef-workspace hash jump scrolling and focusing the real collapsed workspace", async () => {
    window.history.replaceState({}, "", "/profil");
    const scrollSpy = vi.fn();
    const originalScroll = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollSpy;
    try {
      const repository = createSessionApplicationRepository({ initial: [FIRST, SECOND] });
      render(
        <LangProvider>
          <DashboardV2
            user={DEMO_USER}
            isDemo
            applicationsSection={
              <ApplicationsSection
                repository={repository}
                storageMode="session"
                isAuthenticated
                authProfileKey="iss|sub"
              />
            }
            careerSummaryRepository={repository}
          />
        </LangProvider>,
      );
      const summary = document.querySelector(".career-summary-card") as HTMLElement;
      await waitFor(() => expect(summary).toHaveAttribute("data-state", "ready"));
      const link = within(summary).getByRole("link", { name: "MOCEF-Austausch" });
      expect(link).toHaveAttribute("href", "/profil?tab=applications#mocef-workspace");

      fireEvent.click(link);
      expect(window.location.search).toBe("?tab=applications");
      expect(window.location.hash).toBe("#mocef-workspace");
      await waitFor(() =>
        expect(scrollSpy).toHaveBeenCalledWith(expect.objectContaining({ block: "start" })),
      );
      const workspace = document.getElementById("mocef-workspace") as HTMLElement;
      await waitFor(() => expect(workspace).toHaveFocus());
      expect(workspace).toHaveAttribute("tabindex", "-1");
      // Hash jump only focuses; it does not auto-open or auto-apply.
      expect(document.getElementById("mocef-workspace-panel")).toHaveAttribute("hidden");
      expect(document.getElementById("mocef-workspace-section-title")).toHaveTextContent("MOCEF-Austausch");
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScroll;
    }
  });
});

describe("JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-03 — equal export/import switch", () => {
  it("shows equal tabs with icons/hints and switches to import from the export area with focus", async () => {
    renderWorkspace();
    openWorkspace();

    const exportTab = screen.getByRole("tab", { name: "Export" });
    const importTab = screen.getByRole("tab", { name: "Import-Vorschau" });
    expect(exportTab).toHaveAttribute("aria-selected", "true");
    expect(importTab).toHaveAttribute("aria-selected", "false");
    expect(exportTab).toHaveAttribute("aria-controls", "mocef-panel-export");
    expect(importTab).toHaveAttribute("aria-controls", "mocef-panel-import");
    for (const tabButton of [exportTab, importTab]) {
      const icon = tabButton.querySelector("svg");
      expect(icon).not.toBeNull();
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(tabButton.querySelector(".mocef-tab__hint")).toHaveAttribute("aria-hidden", "true");
    }
    expect(screen.getByText("Umfang wählen, Markdown herunterladen")).toBeInTheDocument();
    expect(screen.getByText("Datei prüfen, erst bestätigt anwenden")).toBeInTheDocument();
    expect(
      screen.getByText("Schon eine MOCEF-Datei? Prüfe sie in der Import-Vorschau – nichts wird automatisch übernommen."),
    ).toBeInTheDocument();

    const fileClickSpy = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => undefined);
    fireEvent.click(screen.getByRole("button", { name: "Datei importieren" }));
    expect(importTab).toHaveAttribute("aria-selected", "true");
    expect(importTab).toHaveFocus();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(fileClickSpy).not.toHaveBeenCalled();
  });

  it("uses equal-size desktop/tablet two-column tabs and stacks on mobile via CSS", () => {
    const tabs = css.match(/\.mocef-tabs\s*\{([^}]*)\}/g)?.join("\n") ?? "";
    expect(tabs).toMatch(/display:\s*grid/);
    expect(tabs).toMatch(/grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
    expect(css).toMatch(/\.mocef-tabs button\s*\{[^}]*width:\s*100%;[^}]*min-height:\s*56px;/s);
    expect(css).toMatch(/\.mocef-tabs button:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--brand-dark\)/s);
    expect(css).toMatch(/\.mocef-tabs button\[aria-selected="true"\]\s*\{[^}]*border:\s*1px solid var\(--brand-dark\)/s);
    expect(css).toMatch(
      /@media \(max-width: 640px\)\s*\{\s*\.mocef-tabs\s*\{\s*grid-template-columns:\s*1fr;\s*grid-auto-rows:\s*1fr;\s*\}\s*\.mocef-tabs button\s*\{\s*min-height:\s*76px;\s*\}/s,
    );
    expect(css).toMatch(/\.mocef-export-status__summary\s*\{[^}]*display:\s*grid;[^}]*gap:\s*8px;/s);
    expect(css).toMatch(/\.mocef-export__import-action\s*\{[^}]*min-height:\s*44px;/s);
    expect(css).toMatch(/\.mocef-export-status__reimport\s*\{[^}]*min-height:\s*44px;/s);
    expect(css).toMatch(/\.mocef-workspace__panel\[hidden\]\s*\{\s*display:\s*none;\s*\}/);
  });
});

describe("JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-03 — export status and re-import", () => {
  it("shows inline file status after export without navigation and re-imports into the read-only portfolio comparison", async () => {
    const { repository } = renderApplications();
    await screen.findByRole("heading", { name: "First UX Job" });
    fireEvent.click(
      within(screen.getByRole("navigation", { name: "Bereiche der Bewerbungsverwaltung" })).getByRole(
        "button",
        { name: "MOCEF-Austausch" },
      ),
    );
    expect(await screen.findByRole("tab", { name: "Export" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Second UX Job" }));

    const hrefBefore = window.location.href;
    const selectionBefore = window.location.search;
    const exportButton = screen.getByRole("button", { name: "Auswahl exportieren" });
    exportButton.focus();
    fireEvent.click(exportButton);
    await waitFor(() => expect(blobs).toHaveLength(1));
    const markdown = await blobs[0].text();
    const size = new TextEncoder().encode(markdown).length;

    // U09: no tab/route/focus navigation; inline status only.
    expect(screen.getByRole("tab", { name: "Export" })).toHaveAttribute("aria-selected", "true");
    expect(window.location.href).toBe(hrefBefore);
    expect(window.location.search).toBe(selectionBefore);
    expect(exportButton).toHaveFocus();

    const status = document.querySelector("[data-export-status]") as HTMLElement;
    expect(status).not.toBeNull();
    expect(status).not.toHaveAttribute("role");
    const liveStatus = within(status).getByRole("status");
    expect(liveStatus).toHaveTextContent("Export abgeschlossen");
    expect(liveStatus).toHaveTextContent("Prüfe die heruntergeladene Datei im Importbereich");
    // N3: no interactive controls inside the live region.
    expect(liveStatus.querySelectorAll("button, a, input, select, textarea")).toHaveLength(0);
    expect(status.querySelector("[role='status'] button")).toBeNull();
    expect(within(status).getByText("mocef-session-1-of-1.md")).toBeInTheDocument();
    expect(within(status).getByText(formatFileSize(size, "de-DE"))).toBeInTheDocument();
    // F3: no duplicate legacy success message next to the export status.
    expect(screen.queryByText("1 MOCEF-Datei(en) heruntergeladen.")).toBeNull();
    const reimport = within(status).getByRole("button", { name: "Datei wieder importieren" });
    expect(liveStatus.contains(reimport)).toBe(false);

    fireEvent.click(reimport);
    const region = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(
      within(region).getByText("Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen."),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);
    expect(
      screen.getByText(
        `Ausgewählte Datei: mocef-session-1-of-1.md (${formatFileSize(size, "de-DE")})`,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();

    // Nothing was applied automatically or written.
    const stored = await repository.list();
    expect(stored.items).toHaveLength(2);
    expect(stored.items.every((item) => item.version === 1)).toBe(true);

    // Status survives tab switching.
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    expect(document.querySelector("[data-export-status]")).not.toBeNull();
  });

  it("re-imports an exported template only as a template hint without preview or apply", async () => {
    const { repository } = renderWorkspace();
    openWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "KI-Vorlage herunterladen" }));
    await waitFor(() => expect(blobs).toHaveLength(1));
    const markdown = await blobs[0].text();
    const status = document.querySelector("[data-export-status]") as HTMLElement;
    expect(within(status).getByText("mocef-ai-template.md")).toBeInTheDocument();

    fireEvent.click(within(status).getByRole("button", { name: "Datei wieder importieren" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/MOCEF-Autorenvorlage/);
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect((await repository.list()).items).toHaveLength(2);
  });

  it("lists every exported part with its own re-import action and re-imports the chosen part", async () => {
    const [firstFile] = buildPortfolioFiles([FIRST], "session", "selected_fields", {});
    const [secondFile] = buildPortfolioFiles([SECOND], "session", "selected_fields", {});
    vi.mocked(buildPortfolioFiles).mockImplementationOnce(() => [
      { ...firstFile, fileName: "mocef-session-1-of-2.md" },
      { ...secondFile, fileName: "mocef-session-2-of-2.md" },
    ]);
    renderWorkspace();
    openWorkspace();
    fireEvent.click(screen.getByRole("checkbox", { name: "First UX Job" }));
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    const status = document.querySelector("[data-export-status]") as HTMLElement;
    expect(await within(status).findByText("mocef-session-1-of-2.md")).toBeInTheDocument();
    expect(within(status).getByText("mocef-session-2-of-2.md")).toBeInTheDocument();
    const buttons = within(status).getAllByRole("button", { name: "Datei wieder importieren" });
    expect(buttons).toHaveLength(2);

    fireEvent.click(buttons[1]);
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(secondFile.markdown);
  });

  it("does not show a success status when an export fails", async () => {
    const invalid = makeApp("ux03-invalid-date", "Invalid Date Job", {
      applicationDate: "2026-02-30",
    } as Partial<SessionApplicationV1>);
    renderWorkspace([invalid], {
      repository: createSessionApplicationRepository({ initial: [invalid] }),
    });
    openWorkspace();
    fireEvent.click(screen.getByRole("checkbox", { name: "Invalid Date Job" }));
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/ungültiges Bewerbungsdatum/);
    expect(document.querySelector("[data-export-status]")).toBeNull();
    expect(blobs).toHaveLength(0);
  });

  it("clears the export status and message when repository/identity context changes", async () => {
    const repoA = createSessionApplicationRepository({ initial: [FIRST, SECOND] });
    const repoB = createSessionApplicationRepository({ initial: [FIRST, SECOND] });
    const view = renderWorkspace([FIRST, SECOND], { repository: repoA, contextKey: "identity-a" });
    openWorkspace();
    fireEvent.click(screen.getByRole("checkbox", { name: "First UX Job" }));
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    const statusBefore = document.querySelector("[data-export-status]") as HTMLElement;
    expect(statusBefore).not.toBeNull();
    expect(within(statusBefore).getByRole("status")).toHaveTextContent("Export abgeschlossen");
    expect(screen.queryByText("1 MOCEF-Datei(en) heruntergeladen.")).toBeNull();

    view.rerender(
      <LangProvider>
        <MocefExchangeWorkspace
          repository={repoB}
          applications={[FIRST, SECOND]}
          storageMode="session"
          contextKey="identity-b"
        />
      </LangProvider>,
    );
    await waitFor(() => expect(document.querySelector("[data-export-status]")).toBeNull());
    expect(screen.queryByText("1 MOCEF-Datei(en) heruntergeladen.")).toBeNull();
  });

  it("keeps export status and dirty import input when re-import is cancelled, and replaces only after confirm without auto-apply", async () => {
    const { repository } = renderWorkspace();
    openWorkspace();

    // Existing dirty import input with a preview.
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    const originalMarkdown = serializeApplicationDocument(
      changesDocument("ux03-existing-job", "Existing Draft Job"),
    );
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
      target: { value: originalMarkdown },
    });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    expect(screen.getByText("Existing Draft Job")).toBeInTheDocument();

    // Export to get the inline status with the re-import action.
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "First UX Job" }));
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    await waitFor(() => expect(blobs).toHaveLength(1));
    const exportedMarkdown = await blobs[0].text();
    const status = document.querySelector("[data-export-status]") as HTMLElement;
    expect(status).not.toBeNull();

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(within(status).getByRole("button", { name: "Datei wieder importieren" }));
    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining("Import-Eingabe"));
    // Cancel: export tab, status, dirty input and preview stay unchanged.
    expect(screen.getByRole("tab", { name: "Export" })).toHaveAttribute("aria-selected", "true");
    expect(document.querySelector("[data-export-status]")).toBe(status);
    expect(within(status).getByRole("status")).toHaveTextContent("Export abgeschlossen");
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(originalMarkdown);
    expect(screen.getByText(/Neu: 1/)).toBeInTheDocument();
    expect(screen.getByText("Existing Draft Job")).toBeInTheDocument();
    expect((await repository.list()).items).toHaveLength(2);

    // Confirm: input is replaced, no auto-apply and no write.
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    const statusAfter = document.querySelector("[data-export-status]") as HTMLElement;
    expect(statusAfter).not.toBeNull();
    confirmSpy.mockReturnValue(true);
    fireEvent.click(within(statusAfter).getByRole("button", { name: "Datei wieder importieren" }));
    const region = await screen.findByRole("region", {
      name: "Portfolio-Vergleich (schreibgeschützt)",
    });
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(exportedMarkdown);
    expect(
      within(region).getByText("Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Neu: 1/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(blobs).toHaveLength(1);
    const stored = await repository.list();
    expect(stored.items).toHaveLength(2);
    expect(stored.items.every((item) => item.version === 1)).toBe(true);
  });

  it("guards re-import while the workflow form is dirty using the workflow discard prompt", async () => {
    const { repository } = renderWorkspace();
    openWorkspace();
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    const markdown = serializeApplicationDocument(changesDocument());
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), { target: { value: markdown } });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kontrollierten Workflow öffnen" }));
    fireEvent.click(await screen.findByRole("button", { name: "Workflow starten" }));
    fireEvent.click(await screen.findByRole("button", { name: "Bestehendes Formular öffnen" }));
    const description = await screen.findByLabelText(/Stellenbeschreibung|Job description/i);
    fireEvent.change(description, { target: { value: "Ungespeicherte Workflow-Eingabe" } });

    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "First UX Job" }));
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    await waitFor(() => expect(blobs).toHaveLength(1));
    const exportedMarkdown = await blobs[0].text();
    const status = document.querySelector("[data-export-status]") as HTMLElement;
    expect(status).not.toBeNull();

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(within(status).getByRole("button", { name: "Datei wieder importieren" }));
    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining("Workflow"));
    expect(screen.getByRole("tab", { name: "Export" })).toHaveAttribute("aria-selected", "true");
    expect(document.querySelector("[data-export-status]")).toBe(status);

    // The dirty workflow state still guards a second re-import attempt.
    fireEvent.click(within(status).getByRole("button", { name: "Datei wieder importieren" }));
    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(confirmSpy).toHaveBeenLastCalledWith(expect.stringContaining("Workflow"));
    expect(screen.getByRole("tab", { name: "Export" })).toHaveAttribute("aria-selected", "true");
    expect(document.querySelector("[data-export-status]")).toBe(status);

    // Confirm replaces the preview with the read-only comparison, never applying.
    confirmSpy.mockReturnValue(true);
    fireEvent.click(within(status).getByRole("button", { name: "Datei wieder importieren" }));
    const region = await screen.findByRole("region", {
      name: "Portfolio-Vergleich (schreibgeschützt)",
    });
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(exportedMarkdown);
    expect(
      within(region).getByText("Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Neu: 1/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(blobs).toHaveLength(1);
    expect((await repository.list()).items).toHaveLength(2);
  });

  it("uses English labels for the equal switch, import action, status and re-import", async () => {
    localStorage.setItem("mj-lang", "en");
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "Open MOCEF workspace" }));
    expect(screen.getByRole("tab", { name: "Export" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Import preview" })).toBeInTheDocument();
    expect(screen.getByText("Choose scope, download Markdown")).toBeInTheDocument();
    expect(screen.getByText("Review a file, apply only confirmed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Import file" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "First UX Job" }));
    fireEvent.click(screen.getByRole("button", { name: "Export selected" }));
    const status = document.querySelector("[data-export-status]") as HTMLElement;
    expect(status).not.toBeNull();
    expect(within(status).getByText("Export complete")).toBeInTheDocument();
    expect(within(status).getByRole("button", { name: "Import file again" })).toBeInTheDocument();
  });
});

describe("JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-03 — collapse and area switch without data loss", () => {
  it("keeps selection, export options, import text, preview and workflow input across collapse/reopen without confirm", async () => {
    const { repository } = renderApplications();
    await screen.findByRole("heading", { name: "First UX Job" });
    fireEvent.click(
      within(screen.getByRole("navigation", { name: "Bereiche der Bewerbungsverwaltung" })).getByRole(
        "button",
        { name: "MOCEF-Austausch" },
      ),
    );
    await screen.findByRole("tab", { name: "Export" });

    fireEvent.click(screen.getByRole("checkbox", { name: "Second UX Job" }));
    fireEvent.click(screen.getByLabelText("Kontaktdaten"));
    fireEvent.click(screen.getByLabelText("Gehaltsvorstellung und -angebot"));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    const markdown = serializeApplicationDocument(changesDocument());
    const textarea = screen.getByLabelText("MOCEF-Markdown einfügen");
    fireEvent.change(textarea, { target: { value: markdown } });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Kontrollierten Workflow öffnen" }));
    fireEvent.click(await screen.findByRole("button", { name: "Workflow starten" }));
    fireEvent.click(await screen.findByRole("button", { name: "Bestehendes Formular öffnen" }));
    const description = await screen.findByLabelText(/Stellenbeschreibung|Job description/i);
    fireEvent.change(description, { target: { value: "Ungespeicherte UX03 Formulareingabe" } });

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Einklappen" }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.queryByRole("tab", { name: "Import-Vorschau" })).toBeNull();
    expect(document.getElementById("mocef-workspace-panel")).toHaveAttribute("hidden");
    expect(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" })).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);
    expect(screen.getByText(/Neu: 1/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Stellenbeschreibung|Job description/i)).toHaveValue(
      "Ungespeicherte UX03 Formulareingabe",
    );
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    expect(screen.getByRole("checkbox", { name: "Second UX Job" })).toBeChecked();
    expect((screen.getByLabelText("Kontaktdaten") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("Gehaltsvorstellung und -angebot") as HTMLInputElement).checked).toBe(true);
    expect(confirmSpy).not.toHaveBeenCalled();
    expect((await repository.list()).items).toHaveLength(2);
  });

  it("collapses on area switch, performs the target jump and keeps all state for reopening", async () => {
    window.history.replaceState({}, "", "/profil?tab=applications");
    renderApplications();
    await screen.findByRole("heading", { name: "First UX Job" });
    const areaNav = screen.getByRole("navigation", { name: "Bereiche der Bewerbungsverwaltung" });
    fireEvent.click(within(areaNav).getByRole("button", { name: "MOCEF-Austausch" }));
    await screen.findByRole("tab", { name: "Export" });
    fireEvent.click(screen.getByRole("checkbox", { name: "Second UX Job" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    const draft = "Eigener ungespeicherter UX03-Entwurf";
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), { target: { value: draft } });

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(within(areaNav).getByRole("button", { name: "Career Dashboard" }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(document.getElementById("mocef-workspace-panel")).toHaveAttribute("hidden");
    await waitFor(() => expect(document.getElementById("applications-career-title")).toHaveFocus());

    fireEvent.click(within(areaNav).getByRole("button", { name: "MOCEF-Austausch" }));
    expect(await screen.findByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(draft);
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    expect(screen.getByRole("checkbox", { name: "Second UX Job" })).toBeChecked();

    // Area switch back to applications also collapses without discarding.
    fireEvent.click(within(areaNav).getByRole("button", { name: "Meine Bewerbungen" }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(document.getElementById("mocef-workspace-panel")).toHaveAttribute("hidden");
    await waitFor(() => expect(document.getElementById("applications-title")).toHaveFocus());
    expect(await screen.findByRole("heading", { name: "First UX Job" })).toBeInTheDocument();

    // MOCEF click while already open only jumps, never collapses.
    fireEvent.click(within(areaNav).getByRole("button", { name: "MOCEF-Austausch" }));
    expect(await screen.findByRole("tab", { name: "Export" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("checkbox", { name: "Second UX Job" })).toBeChecked();
    fireEvent.click(within(areaNav).getByRole("button", { name: "MOCEF-Austausch" }));
    expect(document.getElementById("mocef-workspace-panel")).not.toHaveAttribute("hidden");
    expect(screen.getByRole("tab", { name: "Export" })).toBeInTheDocument();
    await waitFor(() => expect(document.getElementById("mocef-workspace")).toHaveFocus());
  });
});

describe("JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-03 — existing dialog and privacy behavior preserved", () => {
  it("keeps the shared import dialog flow with collapsed raw Markdown and explicit preview without auto-apply", async () => {
    const { repository } = renderWorkspace([], { repository: createSessionApplicationRepository({ initial: [] }) });
    openWorkspace();
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    const markdown = serializeApplicationDocument(changesDocument());
    chooseFile(screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement, "changes.md", markdown);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-kind", "changes");
    const raw = dialog.querySelector("details.exchange-import-dialog__raw") as HTMLDetailsElement;
    expect(raw).not.toBeNull();
    expect(raw.open).toBe(false);
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(screen.queryByText(/Neu: 1/)).toBeNull();

    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bestätigten Import anwenden" })).toBeDisabled();
    expect((await repository.list()).items).toHaveLength(0);

    // Optional personal data export stays excluded by default.
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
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

  it("keeps remote MOCEF writes blocked with the existing read-only warning", async () => {
    const repository = createSessionApplicationRepository({ initial: [FIRST] });
    renderWorkspace([FIRST], { storageMode: "remote", repository });
    openWorkspace();
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    expect(screen.getByText(/Remote-Schreiboperationen blockiert/)).toBeInTheDocument();
  });
});
