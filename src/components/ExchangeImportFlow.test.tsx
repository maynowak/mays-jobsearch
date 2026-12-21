import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import { CareerContextExchange } from "./CareerContextExchange";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import ApplicationsSection from "./ApplicationsSection";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { buildPortfolioFiles } from "../lib/mocef/export";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import type { MocefApplicationDocument } from "../lib/mocef/types";
import { exportCareerContextMarkdown } from "../lib/career/contextExchange";
import { createCareerContext } from "../lib/career/knowledge";
import { formatFileSize } from "../lib/fileSize";

// JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F: shared two-stage import UX across both
// exchange areas — selection opens the review dialog, only the explicit
// dialog action reaches the target area, dirty input stays protected and an
// incoming handoff never applies automatically.

function careerBase(documentId = "flow-career") {
  return createCareerContext({ documentId, language: "de", asOf: "2026-12-08" });
}

function changesMarkdown(jobId = "flow-job", title = "Flow Job"): string {
  const document: MocefApplicationDocument = {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: `flow-${jobId}`,
    generatedAt: "2026-12-08T11:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations: [
      {
        operationId: `flow-op-${jobId}`,
        op: "create",
        input: {
          job: {
            jobId,
            title,
            companyName: "Flow GmbH",
            location: ["Berlin"],
            source: ["manual"],
            jobOrigin: "manual",
          },
        },
      },
    ],
    extensions: {},
  };
  return serializeApplicationDocument(document);
}

function markdownFile(name: string, text: string): File {
  return {
    name,
    type: "text/markdown",
    size: text.length,
    text: async () => text,
  } as unknown as File;
}

function chooseFile(input: HTMLInputElement, file: File): void {
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  fireEvent.change(input);
}

function careerInput(): HTMLInputElement {
  return screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
}

function openCareerWorkspace(): void {
  fireEvent.click(screen.getByRole("button", { name: "Arbeitsbereich öffnen" }));
}

describe("01F — two-stage import flow across both exchange areas", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("opens the dialog on selection with content-derived metadata and aborts via Escape without changes", async () => {
    const base = careerBase();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} />
      </LangProvider>,
    );
    openCareerWorkspace();

    const markdown = exportCareerContextMarkdown(base, { includeLocator: false });
    chooseFile(careerInput(), markdownFile("context.md", markdown));
    expect(careerInput().value).toBe("");

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("id", "exchange-import-dialog");
    expect(dialog).toHaveAttribute("data-import-status", "valid");
    expect(dialog).toHaveAttribute("data-import-kind", "career-context");
    expect(dialog).toHaveAttribute("data-import-target", "career-context");
    expect(dialog).toHaveAttribute("data-import-current-target", "career-context");
    expect(within(dialog).getByText("context.md")).toBeInTheDocument();
    expect(within(dialog).getByText(`(${formatFileSize(markdown.length, "de-DE")})`)).toBeInTheDocument();
    // Raw Markdown is collapsed by default.
    const raw = dialog.querySelector("details.exchange-import-dialog__raw") as HTMLDetailsElement;
    expect(raw.open).toBe(false);
    // The editor and preview are untouched until the explicit action.
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("");
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("");
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
  });

  it("hands a MOCEF file from the career area over only on the explicit dialog action", async () => {
    const base = careerBase();
    const onOpenExternalImport = vi.fn();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} onOpenExternalImport={onOpenExternalImport} />
      </LangProvider>,
    );
    openCareerWorkspace();
    const textarea = screen.getByLabelText("Markdown-Import") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "Eigener Karriere-Entwurf" } });

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    const changes = changesMarkdown();
    chooseFile(careerInput(), markdownFile("changes.md", changes));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-target", "mocef");
    expect(confirmSpy).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    expect(onOpenExternalImport).toHaveBeenCalledTimes(1);
    expect(onOpenExternalImport).toHaveBeenCalledWith(
      "mocef",
      expect.objectContaining({ name: "changes.md", markdown: changes }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    // The career draft is never overwritten or applied by the handoff.
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("Eigener Karriere-Entwurf");
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
    expect(screen.queryByText(/Import übernommen/)).toBeNull();
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("hands a career file from the MOCEF area over only on the explicit dialog action", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const onOpenExternalImport = vi.fn();
    render(
      <LangProvider>
        <MocefExchangeWorkspace
          repository={repository}
          applications={[]}
          storageMode="session"
          onOpenExternalImport={onOpenExternalImport}
        />
      </LangProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    const textarea = screen.getByLabelText("MOCEF-Markdown einfügen") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "Eigener MOCEF-Entwurf" } });

    const career = exportCareerContextMarkdown(careerBase("flow-handoff-career"), { includeLocator: false });
    chooseFile(screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement, markdownFile("career.md", career));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-kind", "career-context");
    fireEvent.click(within(dialog).getByRole("button", { name: "Karriere-Kontext öffnen" }));

    expect(onOpenExternalImport).toHaveBeenCalledTimes(1);
    expect(onOpenExternalImport).toHaveBeenCalledWith(
      "career-context",
      expect.objectContaining({ name: "career.md", markdown: career }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("Eigener MOCEF-Entwurf");
    expect(screen.queryByText(/Neu:|Update:/)).toBeNull();
    expect((await repository.list()).items).toHaveLength(0);
  });

  it("consumes a career incoming import as a preview only and acknowledges the handoff", async () => {
    const base = careerBase("flow-incoming-career");
    const handled = vi.fn();
    const career = exportCareerContextMarkdown(base, { includeLocator: false });
    render(
      <LangProvider>
        <CareerContextExchange
          baseContext={base}
          incomingImport={{ id: 7, target: "career-context", file: { name: "handoff.md", size: career.length, markdown: career } }}
          onIncomingImportHandled={handled}
        />
      </LangProvider>,
    );

    expect(await screen.findByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue(career);
    expect(screen.getByRole("button", { name: "Import übernehmen" })).toBeDisabled();
    expect(screen.queryByText(/Import übernommen/)).toBeNull();
    expect(handled).toHaveBeenCalledTimes(1);
    expect(handled).toHaveBeenCalledWith(7);
  });

  it("protects unsaved career input when an incoming import is cancelled", async () => {
    const base = careerBase("flow-incoming-cancel");
    const handled = vi.fn();
    const career = exportCareerContextMarkdown(base, { includeLocator: false });
    const view = render(
      <LangProvider>
        <CareerContextExchange baseContext={base} onIncomingImportHandled={handled} />
      </LangProvider>,
    );
    openCareerWorkspace();
    const textarea = screen.getByLabelText("Markdown-Import") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "Ungespeicherter Entwurf" } });

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    view.rerender(
      <LangProvider>
        <CareerContextExchange
          baseContext={base}
          incomingImport={{ id: 9, target: "career-context", file: { name: "handoff.md", size: career.length, markdown: career } }}
          onIncomingImportHandled={handled}
        />
      </LangProvider>,
    );

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining("ungespeicherte Eingaben"));
    expect(handled).toHaveBeenCalledWith(9);
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("Ungespeicherter Entwurf");
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
    expect(screen.queryByText(/Import übernommen/)).toBeNull();
  });

  it("consumes a MOCEF incoming import as a preview only and acknowledges the handoff", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const handled = vi.fn();
    const changes = changesMarkdown("incoming-job", "Incoming Job");
    render(
      <LangProvider>
        <MocefExchangeWorkspace
          repository={repository}
          applications={[]}
          storageMode="session"
          incomingImport={{ id: 3, target: "mocef", file: { name: "incoming.md", size: changes.length, markdown: changes } }}
          onIncomingImportHandled={handled}
        />
      </LangProvider>,
    );

    expect(await screen.findByRole("tab", { name: "Import-Vorschau" })).toBeInTheDocument();
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(changes);
    expect(screen.queryByText("Der Import wurde atomar im Session-Repository angewendet.")).toBeNull();
    expect((await repository.list()).items).toHaveLength(0);
    expect(handled).toHaveBeenCalledTimes(1);
    expect(handled).toHaveBeenCalledWith(3);
  });

  it("discards a pending career dialog on a contextKey change without applying anything", async () => {
    const base = careerBase("flow-context");
    const view = render(
      <LangProvider>
        <CareerContextExchange baseContext={base} contextKey="scope-a" />
      </LangProvider>,
    );
    openCareerWorkspace();
    const career = exportCareerContextMarkdown(base, { includeLocator: false });
    chooseFile(careerInput(), markdownFile("pending.md", career));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    view.rerender(
      <LangProvider>
        <CareerContextExchange baseContext={base} contextKey="scope-b" />
      </LangProvider>,
    );

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("");
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
    expect(screen.queryByText(/Import übernommen/)).toBeNull();
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
  });

  it("discards a pending MOCEF dialog on a contextKey change without applying anything", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const view = render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" contextKey="scope-a" />
      </LangProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    chooseFile(screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement, markdownFile("pending.md", changesMarkdown()));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    view.rerender(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" contextKey="scope-b" />
      </LangProvider>,
    );

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(screen.queryByText(/Neu:|Update:/)).toBeNull();
    expect(screen.queryByText("Der Import wurde atomar im Session-Repository angewendet.")).toBeNull();
    expect((await repository.list()).items).toHaveLength(0);
  });

  it("cross-import: opens, focuses and highlights the target area only on the explicit action and applies nothing", async () => {
    const scrollSpy = vi.fn();
    const originalScroll = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollSpy;
    try {
    const sectionApp: SessionApplicationV1 = createSessionApplication({
      localId: "cross-local-1",
      now: "2026-12-08T09:00:00Z",
      job: {
        jobId: "cross-job-1",
        title: "Cross Import Job",
        companyName: "Cross GmbH",
        location: ["Berlin"],
        source: ["manual"],
        jobOrigin: "manual",
      },
      coverLetter: "Cross cover letter",
    });
    const repository = createSessionApplicationRepository({ initial: [sectionApp] });
    render(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="session" />
      </LangProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Arbeitsbereich öffnen" }));
    const input = await screen.findByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    const [portfolio] = buildPortfolioFiles([sectionApp], "session", "full_authorized");
    chooseFile(input, markdownFile(portfolio.fileName, portfolio.markdown));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-target", "mocef");
    // Before the explicit click the MOCEF target area is still closed.
    expect(screen.queryByRole("tab", { name: "Import-Vorschau" })).toBeNull();

    scrollSpy.mockClear();
    fireEvent.click(within(dialog).getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));

    const target = document.getElementById("mocef-workspace") as HTMLElement;
    expect(target).not.toBeNull();
    // The jump waits for the target area to consume the incoming import; it
    // never starts while the dialog is still unmounting or scroll is locked.
    expect(target).not.toHaveClass("applications-jump-target");
    expect(scrollSpy).not.toHaveBeenCalled();

    // The jump briefly highlights, scrolls and focuses the target section.
    await waitFor(() => expect(target).toHaveClass("applications-jump-target"));
    await waitFor(() => expect(document.activeElement).toBe(target));
    expect(scrollSpy).toHaveBeenCalledWith(
      expect.objectContaining({ block: "start", behavior: "smooth" }),
    );
    expect(await screen.findByRole("tab", { name: "Import-Vorschau" })).toBeInTheDocument();
    // The handed-over portfolio arrives as a read-only comparison only.
    expect(await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" })).toBeInTheDocument();
    // Cross-import highlight stays longer than the regular 1000ms area jump.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    expect(target).toHaveClass("applications-jump-target");
    await waitFor(() => expect(target).not.toHaveClass("applications-jump-target"), { timeout: 1500 });

    // The career area is untouched; nothing was applied automatically.
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("");
    expect(screen.queryByText("Der Import wurde atomar im Session-Repository angewendet.")).toBeNull();
    const stored = await repository.list();
    expect(stored.items).toHaveLength(1);
    expect(stored.items[0].version).toBe(sectionApp.version);
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScroll;
    }
  });

  it("cross-import: opens, focuses and highlights the career area only on the explicit action and applies nothing", async () => {
    const scrollSpy = vi.fn();
    const originalScroll = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollSpy;
    try {
    const sectionApp: SessionApplicationV1 = createSessionApplication({
      localId: "cross-local-2",
      now: "2026-12-08T09:00:00Z",
      job: {
        jobId: "cross-job-2",
        title: "Cross Career Job",
        companyName: "Cross GmbH",
        location: ["Berlin"],
        source: ["manual"],
        jobOrigin: "manual",
      },
      coverLetter: "Cross career cover letter",
    });
    const repository = createSessionApplicationRepository({ initial: [sectionApp] });
    render(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="session" />
      </LangProvider>,
    );

    await screen.findByRole("heading", { name: "Cross Career Job" });
    const areaNav = screen.getByRole("navigation", { name: "Bereiche der Bewerbungsverwaltung" });
    fireEvent.click(within(areaNav).getByRole("button", { name: "MOCEF-Austausch" }));
    fireEvent.click(await screen.findByRole("tab", { name: "Import-Vorschau" }));

    const mocefInput = screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement;
    const mocefTextarea = screen.getByLabelText("MOCEF-Markdown einfügen") as HTMLTextAreaElement;
    fireEvent.change(mocefTextarea, { target: { value: "Eigener MOCEF-Entwurf" } });
    const career = exportCareerContextMarkdown(
      createCareerContext({ documentId: "cross-career", language: "de", asOf: "2026-12-08" }),
      { includeLocator: false },
    );
    chooseFile(mocefInput, markdownFile("career-note.md", career));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-target", "career-context");
    expect(dialog).toHaveAttribute("data-import-current-target", "mocef");

    // Before the explicit click the career area is still collapsed and untouched.
    const careerSection = document.getElementById("career-context-exchange") as HTMLElement;
    expect(careerSection).not.toBeNull();
    expect(careerSection).not.toHaveClass("applications-jump-target");
    expect(screen.queryByLabelText("Markdown-Import")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();

    scrollSpy.mockClear();
    fireEvent.click(within(dialog).getByRole("button", { name: "Karriere-Kontext öffnen" }));
    // The jump starts only after the handoff is handled by the target area.
    expect(careerSection).not.toHaveClass("applications-jump-target");
    expect(scrollSpy).not.toHaveBeenCalled();

    // The jump briefly highlights, scrolls, focuses and opens the career area.
    await waitFor(() => expect(careerSection).toHaveClass("applications-jump-target"));
    await waitFor(() => expect(document.activeElement).toBe(careerSection));
    expect(scrollSpy).toHaveBeenCalledWith(
      expect.objectContaining({ block: "start", behavior: "smooth" }),
    );
    expect(await screen.findByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue(career);
    expect(screen.getByRole("button", { name: "Import übernehmen" })).toBeDisabled();
    expect(screen.queryByText(/Import übernommen/)).toBeNull();

    // The MOCEF draft is untouched; nothing was applied automatically.
    expect(mocefTextarea).toHaveValue("Eigener MOCEF-Entwurf");
    expect(screen.queryByText("Der Import wurde atomar im Session-Repository angewendet.")).toBeNull();
    const stored = await repository.list();
    expect(stored.items).toHaveLength(1);
    expect(stored.items[0].version).toBe(sectionApp.version);
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScroll;
    }
  });

  it("shows a clear unavailable message when MOCEF hands a career file to an unavailable target", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const onOpenExternalImport = vi.fn(() => false);
    render(
      <LangProvider>
        <MocefExchangeWorkspace
          repository={repository}
          applications={[]}
          storageMode="session"
          onOpenExternalImport={onOpenExternalImport}
        />
      </LangProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    const textarea = screen.getByLabelText("MOCEF-Markdown einfügen") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "Eigener MOCEF-Entwurf" } });
    const career = exportCareerContextMarkdown(careerBase("flow-unavailable-career"), { includeLocator: false });
    chooseFile(screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement, markdownFile("career.md", career));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-target", "career-context");
    fireEvent.click(within(dialog).getByRole("button", { name: "Karriere-Kontext öffnen" }));

    expect(onOpenExternalImport).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(await screen.findByRole("alert")).toHaveTextContent(/Zielbereich ist noch nicht verfügbar/);
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("Eigener MOCEF-Entwurf");
    expect(screen.queryByText(/Neu:|Update:/)).toBeNull();
    expect((await repository.list()).items).toHaveLength(0);
  });

  it("rejects a MOCEF→career handoff without applications, keeps no pending handoff and never opens it after an application is added", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const view = render(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="session" />
      </LangProvider>,
    );
    expect(await screen.findByText("Noch keine Bewerbungen")).toBeInTheDocument();

    const areaNav = screen.getByRole("navigation", { name: "Bereiche der Bewerbungsverwaltung" });
    fireEvent.click(within(areaNav).getByRole("button", { name: "MOCEF-Austausch" }));
    fireEvent.click(await screen.findByRole("tab", { name: "Import-Vorschau" }));
    const career = exportCareerContextMarkdown(careerBase("flow-zero-career"), { includeLocator: false });
    chooseFile(
      screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement,
      markdownFile("career.md", career),
    );

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-target", "career-context");
    fireEvent.click(within(dialog).getByRole("button", { name: "Karriere-Kontext öffnen" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent(/Zielbereich ist noch nicht verfügbar/);
    expect(document.getElementById("career-context-exchange")).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.getElementById("career-context-exchange")).toBeNull();

    await repository.create({
      job: {
        jobId: "flow-zero-job",
        title: "Nachträglich angelegt",
        companyName: "Flow GmbH",
        location: ["Berlin"],
        source: ["manual"],
        jobOrigin: "manual",
      } as SessionApplicationV1["job"],
      coverLetter: "",
      idempotencyKey: "flow-zero-draft",
    });
    view.rerender(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="session" refreshToken={1} />
      </LangProvider>,
    );

    await waitFor(() => expect(document.getElementById("career-context-exchange")).not.toBeNull());
    const careerSection = document.getElementById("career-context-exchange") as HTMLElement;
    expect(careerSection).not.toHaveClass("applications-jump-target");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
    expect(screen.queryByLabelText("Markdown-Import")).toBeNull();
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(careerSection).not.toHaveClass("applications-jump-target");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect((await repository.list()).items).toHaveLength(1);
  });

  async function triggerCareerToMocefHandoff(app: SessionApplicationV1): Promise<void> {
    fireEvent.click(await screen.findByRole("button", { name: "Arbeitsbereich öffnen" }));
    const input = (await screen.findByLabelText("Karriere-Kontext-Markdown-Datei")) as HTMLInputElement;
    const [portfolio] = buildPortfolioFiles([app], "session", "full_authorized");
    chooseFile(input, markdownFile(portfolio.fileName, portfolio.markdown));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
  }

  async function handoffAndCaptureJumpTimer(app: SessionApplicationV1): Promise<unknown> {
    const setTimeoutSpy = vi.spyOn(window, "setTimeout");
    await triggerCareerToMocefHandoff(app);
    const jumpCallIndex = setTimeoutSpy.mock.calls.findIndex((call) => call[1] === 60);
    expect(jumpCallIndex).toBeGreaterThanOrEqual(0);
    const jumpTimerId = setTimeoutSpy.mock.results[jumpCallIndex]?.value;
    setTimeoutSpy.mockRestore();
    return jumpTimerId;
  }

  it("clears a pending cross-import jump timer and handoff on repository switch", async () => {
    const app = createSessionApplication({
      localId: "flow-switch-repo-app",
      now: "2026-12-08T09:00:00Z",
      job: {
        jobId: "flow-switch-repo-job",
        title: "Switch Repo Job",
        companyName: "Flow GmbH",
        location: ["Berlin"],
        source: ["manual"],
        jobOrigin: "manual",
      },
      coverLetter: "Switch repo cover letter",
    });
    const repoA = createSessionApplicationRepository({ initial: [app] });
    const repoB = createSessionApplicationRepository({ initial: [app] });
    const view = render(
      <LangProvider>
        <ApplicationsSection repository={repoA} storageMode="session" />
      </LangProvider>,
    );

    const jumpTimerId = await handoffAndCaptureJumpTimer(app);
    expect(jumpTimerId).toBeDefined();

    const clearSpy = vi.spyOn(window, "clearTimeout");
    view.rerender(
      <LangProvider>
        <ApplicationsSection repository={repoB} storageMode="session" />
      </LangProvider>,
    );
    expect(clearSpy).toHaveBeenCalledWith(jumpTimerId);
    clearSpy.mockRestore();

    await waitFor(() => expect(document.getElementById("career-context-exchange")).not.toBeNull());
    expect(document.getElementById("mocef-workspace")).not.toHaveClass("applications-jump-target");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
    expect(screen.queryByLabelText("Markdown-Import")).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(document.getElementById("mocef-workspace")).not.toHaveClass("applications-jump-target");
    expect((await repoB.list()).items).toHaveLength(1);
  });

  it("clears a pending cross-import jump timer and handoff on identity switch", async () => {
    const app = createSessionApplication({
      localId: "flow-switch-id-app",
      now: "2026-12-08T09:00:00Z",
      job: {
        jobId: "flow-switch-id-job",
        title: "Switch Identity Job",
        companyName: "Flow GmbH",
        location: ["Berlin"],
        source: ["manual"],
        jobOrigin: "manual",
      },
      coverLetter: "Switch identity cover letter",
    });
    const repository = createSessionApplicationRepository({ initial: [app] });
    const view = render(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="session" authProfileKey="identity-a" />
      </LangProvider>,
    );

    const jumpTimerId = await handoffAndCaptureJumpTimer(app);
    expect(jumpTimerId).toBeDefined();

    const clearSpy = vi.spyOn(window, "clearTimeout");
    view.rerender(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="session" authProfileKey="identity-b" />
      </LangProvider>,
    );
    expect(clearSpy).toHaveBeenCalledWith(jumpTimerId);
    clearSpy.mockRestore();

    await waitFor(() => expect(document.getElementById("career-context-exchange")).not.toBeNull());
    expect(document.getElementById("mocef-workspace")).not.toHaveClass("applications-jump-target");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(document.getElementById("mocef-workspace")).not.toHaveClass("applications-jump-target");
  });
});
