import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { formatFileSize } from "../lib/fileSize";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import type { MocefApplicationDocument } from "../lib/mocef/types";

function changesDocument(jobId = "markdown-01l-job", title = "Markdown Job"): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: `markdown-01l-${jobId}`,
    generatedAt: "2026-12-08T11:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations: [{
      operationId: `markdown-01l-op-${jobId}`,
      op: "create",
      input: {
        job: {
          jobId,
          title,
          companyName: "Markdown GmbH",
          location: ["Berlin"],
          source: ["manual"],
          jobOrigin: "manual",
        },
      },
    }],
    extensions: {},
  };
}

function markdownFile(
  name: string,
  text: string,
  options?: { type?: string; size?: number; fail?: boolean },
): File {
  return {
    name,
    type: options?.type ?? "text/markdown",
    size: options?.size ?? text.length,
    text: async () => {
      if (options?.fail) throw new Error("read failed");
      return text;
    },
  } as unknown as File;
}

function chooseFile(input: HTMLInputElement, file: File): void {
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  fireEvent.change(input);
}

function renderWorkspace(
  repository: ReturnType<typeof createSessionApplicationRepository>,
  onDirtyChange = vi.fn(),
  extra: { closeRequest?: number; onCloseResult?: (closed: boolean) => void } = {},
) {
  return {
    onDirtyChange,
    view: render(
      <LangProvider>
        <MocefExchangeWorkspace
          repository={repository}
          applications={[]}
          storageMode="session"
          onDirtyChange={onDirtyChange}
          closeRequest={extra.closeRequest}
          onCloseResult={extra.onCloseResult}
        />
      </LangProvider>
    ),
  };
}

function openImportTab(): void {
  fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
  fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
}

describe("JM-CAREER-DASHBOARD-ANALYTICS-01L — MOCEF Markdown file selection and dirty guards", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => {
    cleanup();
    localStorage.removeItem("mj-lang");
    vi.restoreAllMocks();
  });

  it("reads a valid Markdown file, shows filename/size, builds a preview, marks dirty and resets the input", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const { onDirtyChange } = renderWorkspace(repository);
    openImportTab();
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);

    const input = screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement;
    expect(input).toHaveAttribute("accept", ".md,text/markdown,text/plain");
    expect(input).toHaveClass("visually-hidden");
    const markdown = serializeApplicationDocument(changesDocument());
    chooseFile(input, markdownFile("changes.md", markdown));

    expect(input.value).toBe("");
    // Two-stage selection: the file only opens the shared review dialog; the
    // import input stays untouched and the workspace stays clean.
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("changes.md")).toBeInTheDocument();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);

    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));
    expect(await screen.findByText(`Ausgewählte Datei: changes.md (${formatFileSize(markdown.length, "de-DE")})`)).toBeInTheDocument();
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));
  });

  it("resets the input and shows localized errors for invalid type, too large, read failure and empty files", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    renderWorkspace(repository);
    openImportTab();
    const input = screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement;

    chooseFile(input, markdownFile("notes.txt", "x", { type: "application/pdf" }));
    // No name/MIME prefilter: invalid content opens the shared dialog with a
    // role=alert explanation and no target action; the import input stays empty.
    const invalidDialog = await screen.findByRole("dialog");
    expect(invalidDialog).toHaveAttribute("data-import-status", "invalid");
    expect(within(invalidDialog).getByRole("alert")).toHaveTextContent(
      "Die Datei enthält keinen MOCEF-Maschinenblock. Bitte verwende eine unveränderte MOCEF-Markdown-Datei.",
    );
    expect(invalidDialog.querySelector("[data-import-action]")).toBeNull();
    expect(within(invalidDialog).getByText("notes.txt")).toBeInTheDocument();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(input.value).toBe("");
    fireEvent.click(within(invalidDialog).getByRole("button", { name: "Abbrechen" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    chooseFile(input, markdownFile("big.md", "x", { size: 1024 * 1024 + 1 }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Die Datei überschreitet das MOCEF-Limit von 1 MiB.");
    expect(input.value).toBe("");

    chooseFile(input, markdownFile("broken.md", "x", { fail: true }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Die Datei konnte nicht gelesen werden.");
    expect(input.value).toBe("");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");

    chooseFile(input, markdownFile("empty.md", "   "));
    expect(await screen.findByRole("alert")).toHaveTextContent("Die ausgewählte Datei ist leer.");
    expect(input.value).toBe("");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
  });

  it("detects valid MOCEF content by content despite a misleading name, extension and MIME type", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    renderWorkspace(repository);
    openImportTab();
    const input = screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement;
    const markdown = serializeApplicationDocument(changesDocument());
    chooseFile(input, markdownFile("export.bin", markdown, { type: "application/octet-stream" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-status", "valid");
    expect(dialog).toHaveAttribute("data-import-kind", "changes");
    expect(dialog).toHaveAttribute("data-import-target", "mocef");
    expect(within(dialog).getByText("export.bin")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
  });

  it("shows an invalid dialog with role=alert and no action for binary junk", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    renderWorkspace(repository);
    openImportTab();
    const input = screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement;
    chooseFile(input, markdownFile("bild.png", "\u0000\u0001PK\u0003binary junk", { type: "image/png" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-status", "invalid");
    expect(dialog.querySelector("[data-import-action]")).toBeNull();
    expect(within(dialog).getByRole("alert")).toBeInTheDocument();
    expect(within(dialog).getByText("bild.png")).toBeInTheDocument();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(screen.queryByText(/Neu:|Update:/)).toBeNull();
  });

  it("marks typing dirty without prompting per keystroke and guards replacing a dirty file", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const { onDirtyChange } = renderWorkspace(repository);
    openImportTab();
    const textarea = screen.getByLabelText("MOCEF-Markdown einfügen");
    const input = screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement;
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);

    fireEvent.change(textarea, { target: { value: "eigener Entwurf" } });
    expect(confirmSpy).not.toHaveBeenCalled();
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));

    const firstMarkdown = serializeApplicationDocument(changesDocument("first-job", "First Job"));
    const secondMarkdown = serializeApplicationDocument(changesDocument("second-job", "Second Job"));
    chooseFile(input, markdownFile("first.md", firstMarkdown));
    // Stage 1: selection opens the dialog without prompting; the draft and
    // the file input stay untouched.
    let dialog = await screen.findByRole("dialog");
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(textarea).toHaveValue("eigener Entwurf");
    expect(input.value).toBe("");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();

    // Stage 2: the explicit replace triggers the dirty guard.
    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(confirmSpy).toHaveBeenLastCalledWith(expect.stringContaining("Verwerfen"));
    expect(textarea).toHaveValue("eigener Entwurf");
    expect(input.value).toBe("");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    confirmSpy.mockReturnValue(true);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));
    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    expect(textarea).toHaveValue(firstMarkdown);
    expect(await screen.findByText(/Ausgewählte Datei: first\.md/)).toBeInTheDocument();

    confirmSpy.mockReturnValue(false);
    chooseFile(input, markdownFile("second.md", secondMarkdown));
    // Selection alone never prompts.
    dialog = await screen.findByRole("dialog");
    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(input.value).toBe("");
    expect(textarea).toHaveValue(firstMarkdown);
    expect(screen.getByText(/Ausgewählte Datei: first\.md/)).toBeInTheDocument();
    expect(screen.getByText(/Neu: 1/)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));
    expect(confirmSpy).toHaveBeenCalledTimes(3);
    // Cancelling the guard keeps the dialog, the input, the file and preview.
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(textarea).toHaveValue(firstMarkdown);
    expect(screen.getByText(/Ausgewählte Datei: first\.md/)).toBeInTheDocument();
    expect(screen.getByText(/Neu: 1/)).toBeInTheDocument();

    confirmSpy.mockReturnValue(true);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));
    expect(confirmSpy).toHaveBeenCalledTimes(4);
    expect(await screen.findByText(/Ausgewählte Datei: second\.md/)).toBeInTheDocument();
    expect(textarea).toHaveValue(secondMarkdown);
    expect(input.value).toBe("");
  });

  it("prompts when closing a dirty import, keeps input on cancel and clears state on confirm; same file can be reselected", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const { onDirtyChange } = renderWorkspace(repository);
    openImportTab();
    const input = screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement;
    const markdown = serializeApplicationDocument(changesDocument());
    const file = markdownFile("changes.md", markdown);
    chooseFile(input, file);
    // Two-stage: selection opens the dialog, the explicit action loads it.
    let dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    expect(await screen.findByText(/Ausgewählte Datei: changes\.md/)).toBeInTheDocument();
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Zurück zu den Bewerbungen" }));
    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining("Import-Eingabe"));
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toBeInTheDocument();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);
    expect(screen.getByText(/Ausgewählte Datei: changes\.md/)).toBeInTheDocument();
    expect(screen.getByText(/Neu: 1/)).toBeInTheDocument();
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);

    confirmSpy.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Zurück zu den Bewerbungen" }));
    expect(screen.queryByRole("tab", { name: "Import-Vorschau" })).toBeNull();
    expect(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" })).toBeInTheDocument();
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(false));

    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
    expect(screen.queryByText(/Neu: 1/)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();

    const freshInput = screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement;
    chooseFile(freshInput, file);
    expect(freshInput.value).toBe("");
    dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    expect(await screen.findByText(/Ausgewählte Datei: changes\.md/)).toBeInTheDocument();
  });

  it("preserves closeRequest behavior with cancel and confirm", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const onDirtyChange = vi.fn();
    const onCloseResult = vi.fn();
    const { view } = renderWorkspace(repository, onDirtyChange, { closeRequest: 0, onCloseResult });
    openImportTab();
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), { target: { value: "Entwurf" } });
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    view.rerender(
      <LangProvider>
        <MocefExchangeWorkspace
          repository={repository}
          applications={[]}
          storageMode="session"
          onDirtyChange={onDirtyChange}
          closeRequest={1}
          onCloseResult={onCloseResult}
        />
      </LangProvider>
    );
    await waitFor(() => expect(onCloseResult).toHaveBeenLastCalledWith(false));
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toBeInTheDocument();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("Entwurf");

    confirmSpy.mockReturnValue(true);
    view.rerender(
      <LangProvider>
        <MocefExchangeWorkspace
          repository={repository}
          applications={[]}
          storageMode="session"
          onDirtyChange={onDirtyChange}
          closeRequest={2}
          onCloseResult={onCloseResult}
        />
      </LangProvider>
    );
    await waitFor(() => expect(onCloseResult).toHaveBeenLastCalledWith(true));
    expect(screen.queryByRole("tab", { name: "Import-Vorschau" })).toBeNull();
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(false));
  });

  it("clears dirty state, text, selected file and preview after a successful apply", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const { onDirtyChange } = renderWorkspace(repository);
    openImportTab();
    const markdown = serializeApplicationDocument(changesDocument());
    chooseFile(screen.getByLabelText("MOCEF-Markdown-Datei"), markdownFile("changes.md", markdown));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));

    fireEvent.click(screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."));
    fireEvent.click(screen.getByRole("button", { name: "Bestätigten Import anwenden" }));
    expect(await screen.findByText("Der Import wurde atomar im Session-Repository angewendet.")).toBeInTheDocument();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(false));
    expect((await repository.list()).items).toHaveLength(1);
  });

  it("combines workflow form dirty and import dirty state", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const { onDirtyChange } = renderWorkspace(repository);
    openImportTab();
    const markdown = serializeApplicationDocument(changesDocument());
    const textarea = screen.getByLabelText("MOCEF-Markdown einfügen");
    fireEvent.change(textarea, { target: { value: markdown } });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));

    fireEvent.click(screen.getByRole("button", { name: "Kontrollierten Workflow öffnen" }));
    fireEvent.click(await screen.findByRole("button", { name: "Workflow starten" }));
    fireEvent.click(await screen.findByRole("button", { name: "Bestehendes Formular öffnen" }));
    const description = await screen.findByLabelText(/Stellenbeschreibung|Job description/i);
    fireEvent.change(description, { target: { value: "Ungespeicherte Formulareingabe" } });
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Zurück zu den Bewerbungen" }));
    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining("ungespeicherte Eingaben"));
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toBeInTheDocument();
    expect(textarea).toHaveValue(markdown);
    expect(description).toHaveValue("Ungespeicherte Formulareingabe");

    confirmSpy.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Zurück zu den Bewerbungen" }));
    expect(screen.queryByRole("tab", { name: "Import-Vorschau" })).toBeNull();
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(false));
  });
});
