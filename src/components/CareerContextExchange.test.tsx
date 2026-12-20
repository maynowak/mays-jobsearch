import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CareerContextExchange } from "./CareerContextExchange";
import { exportCareerContextMarkdown } from "../lib/career/contextExchange";
import { formatFileSize } from "../lib/fileSize";
import { createCareerContext, type CareerContextV1 } from "../lib/career/knowledge";
import { LangProvider } from "../i18n";

function context(language: "de" | "en" = "de"): CareerContextV1 {
  const base = createCareerContext({ documentId: "career-ui-1", language, asOf: "2026-12-08" });
  return {
    ...base,
    sources: [
      { id: "src-user", type: "user_statement", label: "Synthetic user", synthetic: true, sensitivity: "personal" },
    ],
    facts: [
      {
        id: "fact-1",
        category: "skill",
        statement: "TypeScript",
        evidenceStatus: "self_reported",
        sourceIds: ["src-user"],
        reviewStatus: "pending_user_review",
        synthetic: true,
      },
    ],
  };
}

function openWorkspace(name = "Arbeitsbereich öffnen"): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

function chooseFile(input: HTMLInputElement, file: File): void {
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  fireEvent.change(input);
}

function markdownFile(name: string, text: string, options?: { type?: string; size?: number; fail?: boolean }): File {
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

function deferredMarkdownFile(name: string, text: string): { file: File; resolve: () => void } {
  let resolveText: (value: string) => void = () => {};
  const promise = new Promise<string>((resolve) => {
    resolveText = resolve;
  });
  const file = {
    name,
    type: "text/markdown",
    size: text.length,
    text: () => promise,
  } as unknown as File;
  return { file, resolve: () => resolveText(text) };
}

describe("CareerContextExchange", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });
  it("shows a preview, requires confirmation and forwards the merged context", () => {
    const base = context();
    const applied: CareerContextV1[] = [];
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} onApply={(value) => applied.push(value)} />
      </LangProvider>,
    );
    openWorkspace();
    const markdown = exportCareerContextMarkdown(base);
    fireEvent.change(screen.getByLabelText("Markdown-Import"), { target: { value: markdown } });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
    const confirm = screen.getByRole("checkbox");
    expect(screen.getByRole("button", { name: "Import übernehmen" })).toBeDisabled();
    fireEvent.click(confirm);
    expect(screen.getByRole("button", { name: "Import übernehmen" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Import übernehmen" }));
    expect(screen.getByRole("status")).toHaveTextContent("pending_user_review");
    expect(applied).toHaveLength(1);
    expect(applied[0].reviewStatus).toBe("pending_user_review");
  });

  it("FA04: a second import after apply must not reuse the stale preview", () => {
    const base = context();
    const applied: CareerContextV1[] = [];
    const make = (value: CareerContextV1) => (
      <LangProvider>
        <CareerContextExchange baseContext={value} onApply={(next) => applied.push(next)} />
      </LangProvider>
    );
    const { rerender } = render(make(base));

    openWorkspace();
    fireEvent.change(screen.getByLabelText(/Markdown-Import/i), { target: { value: exportCareerContextMarkdown(base) } });
    fireEvent.click(screen.getByRole("button", { name: /Vorschau erstellen/i }));
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /Import übernehmen/i }));
    expect(applied).toHaveLength(1);

    // The cockpit updates baseContext after onApply.
    rerender(make(applied[0]));

    // The stale preview must be gone: no apply button, no second application.
    expect(screen.queryByRole("button", { name: /Import übernehmen/i })).toBeNull();
    expect(applied).toHaveLength(1);

    // The success status survives the parent update (F2).
    expect(screen.getByRole("status").textContent).toMatch(/Import übernommen/);
  });

  it("exports the current context and supports an import roundtrip", () => {
    const base = context();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} />
      </LangProvider>,
    );
    openWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "Aktuellen Kontext exportieren" }));
    const textarea = screen.getByLabelText("Markdown-Import") as HTMLTextAreaElement;
    expect(textarea.value).toContain("mays.career-context");
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
  });

  it("renders English labels and clears the session context", () => {
    localStorage.setItem("mj-lang", "en");
    let reset = 0;
    render(
      <LangProvider>
        <CareerContextExchange baseContext={context("en")} onReset={() => { reset += 1; }} />
      </LangProvider>,
    );
    expect(screen.getByRole("heading", { name: "Exchange career context" })).toBeInTheDocument();
    openWorkspace("Open workspace");
    fireEvent.click(screen.getByRole("button", { name: "Export current context" }));
    expect((screen.getByLabelText("Markdown import") as HTMLTextAreaElement).value).toContain("Schema version");
    expect(screen.getByLabelText("Career context Markdown file")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose career-context file" })).toBeInTheDocument();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Clear session context" }));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(reset).toBe(1);
  });

  it("loads a selected local Markdown file into the editor and preview without network calls", async () => {
    const fetchSpy = vi.fn(() => { throw new Error("network should not be used"); });
    vi.stubGlobal("fetch", fetchSpy);
    try {
      const base = context();
      render(
        <LangProvider>
          <CareerContextExchange baseContext={base} />
        </LangProvider>,
      );
      openWorkspace();
      const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
      expect(input).toHaveAttribute("accept", ".md,text/markdown,text/plain");
      expect(input).toHaveClass("visually-hidden");
      const markdown = exportCareerContextMarkdown(base);
      chooseFile(input, markdownFile("context.md", markdown));
      expect(input.value).toBe("");

      // Two-stage selection: the file only opens the shared review dialog;
      // the editor and preview stay untouched until the explicit action.
      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("context.md")).toBeInTheDocument();
      expect(screen.getByLabelText("Markdown-Import")).toHaveValue("");
      expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
      expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();

      fireEvent.click(within(dialog).getByRole("button", { name: "Im Karriere-Kontext prüfen" }));
      expect(await screen.findByText(`Ausgewählte Datei: context.md (${formatFileSize(markdown.length, "de-DE")})`)).toBeInTheDocument();
      expect(screen.getByLabelText("Markdown-Import")).toHaveValue(markdown);
      fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));
      expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(sessionStorage.length).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("shows localized errors for invalid, too large, empty and unreadable files and resets the input", async () => {
    render(
      <LangProvider>
        <CareerContextExchange baseContext={context()} />
      </LangProvider>,
    );
    openWorkspace();
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;

    chooseFile(input, markdownFile("context.txt", "x", { type: "application/pdf" }));
    // No name/MIME prefilter: the invalid content opens the shared dialog
    // with a role=alert explanation and no target action; the editor stays
    // untouched.
    const invalidDialog = await screen.findByRole("dialog");
    expect(invalidDialog).toHaveAttribute("data-import-status", "invalid");
    expect(within(invalidDialog).getByRole("alert")).toHaveTextContent(
      "Erwartet wird genau ein JSON-Block im Markdown.",
    );
    expect(invalidDialog.querySelector("[data-import-action]")).toBeNull();
    expect(within(invalidDialog).getByText("context.txt")).toBeInTheDocument();
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("");
    expect(input.value).toBe("");
    fireEvent.click(within(invalidDialog).getByRole("button", { name: "Abbrechen" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    chooseFile(input, markdownFile("big.md", "x", { size: 1024 * 1024 + 1 }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Die Datei überschreitet das Limit von 1 MiB.");
    expect(input.value).toBe("");

    chooseFile(input, markdownFile("broken.md", "x", { fail: true }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Die Datei konnte nicht gelesen werden.");
    expect(input.value).toBe("");

    chooseFile(input, markdownFile("empty.md", "   "));
    expect(await screen.findByRole("alert")).toHaveTextContent("Die ausgewählte Datei ist leer.");
    expect(input.value).toBe("");
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
  });

  it("detects a valid career export by content even with a misleading name, extension and MIME type", async () => {
    const base = context();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} />
      </LangProvider>,
    );
    openWorkspace();
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    const markdown = exportCareerContextMarkdown(base, { includeLocator: false });
    chooseFile(input, markdownFile("export.bin", markdown, { type: "application/octet-stream" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-status", "valid");
    expect(dialog).toHaveAttribute("data-import-kind", "career-context");
    expect(dialog).toHaveAttribute("data-import-target", "career-context");
    expect(within(dialog).getByText("export.bin")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("");
  });

  it("shows an invalid dialog with role=alert and no action for binary junk", async () => {
    render(
      <LangProvider>
        <CareerContextExchange baseContext={context()} />
      </LangProvider>,
    );
    openWorkspace();
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    chooseFile(input, markdownFile("bild.png", "\u0000\u0001PK\u0003binary junk", { type: "image/png" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-status", "invalid");
    expect(dialog.querySelector("[data-import-action]")).toBeNull();
    expect(within(dialog).getByRole("alert")).toBeInTheDocument();
    expect(within(dialog).getByText("bild.png")).toBeInTheDocument();
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("");
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
  });

  it("discards a delayed file read when the context changes before it resolves", async () => {
    const base = context();
    const markdown = exportCareerContextMarkdown(base);
    const view = render(
      <LangProvider>
        <CareerContextExchange baseContext={base} contextKey="scope-a" />
      </LangProvider>,
    );
    openWorkspace();
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    const deferred = deferredMarkdownFile("slow.md", markdown);
    chooseFile(input, deferred.file);
    expect(screen.queryByRole("dialog")).toBeNull();

    view.rerender(
      <LangProvider>
        <CareerContextExchange baseContext={base} contextKey="scope-b" />
      </LangProvider>,
    );
    await act(async () => {
      deferred.resolve();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("");
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
  });

  it("keeps only the newest selection when an older delayed read resolves later", async () => {
    const base = context();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} />
      </LangProvider>,
    );
    openWorkspace();
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    const firstMarkdown = exportCareerContextMarkdown(base, { includeLocator: false });
    const secondMarkdown = exportCareerContextMarkdown(base, { includeLocator: true });
    const deferred = deferredMarkdownFile("first-slow.md", firstMarkdown);
    chooseFile(input, deferred.file);
    chooseFile(input, markdownFile("second.md", secondMarkdown));

    let dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("second.md")).toBeInTheDocument();

    await act(async () => {
      deferred.resolve();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("second.md")).toBeInTheDocument();
    expect(within(dialog).queryByText("first-slow.md")).toBeNull();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("guards unsaved Markdown on file selection, export and reset; cancel keeps text/errors", async () => {
    const base = context();
    const onReset = vi.fn();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} onReset={onReset} />
      </LangProvider>,
    );
    openWorkspace();
    const textarea = screen.getByLabelText("Markdown-Import") as HTMLTextAreaElement;
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    fireEvent.change(textarea, { target: { value: "Unsaved Markdown" } });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Der Import konnte nicht gelesen werden.");

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    chooseFile(input, markdownFile("context.md", exportCareerContextMarkdown(base)));
    // Two-stage: selection opens the dialog without any prompt; the unsaved
    // text, the previous error and the file input all stay untouched.
    const dialog = await screen.findByRole("dialog");
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(textarea).toHaveValue("Unsaved Markdown");
    expect(screen.getByRole("alert")).toHaveTextContent("Der Import konnte nicht gelesen werden.");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
    expect(input.value).toBe("");

    // The dirty guard fires only on the explicit replace action in the dialog.
    fireEvent.click(within(dialog).getByRole("button", { name: "Im Karriere-Kontext prüfen" }));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(confirmSpy).toHaveBeenLastCalledWith(expect.stringContaining("ungespeicherte Eingaben"));
    // Cancelling keeps the dialog open and changes nothing.
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(textarea).toHaveValue("Unsaved Markdown");
    expect(screen.getByRole("alert")).toHaveTextContent("Der Import konnte nicht gelesen werden.");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();

    // Aborting the dialog (X) keeps everything as well.
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Importdialog schließen" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(textarea).toHaveValue("Unsaved Markdown");
    expect(screen.getByRole("alert")).toHaveTextContent("Der Import konnte nicht gelesen werden.");

    fireEvent.click(screen.getByRole("button", { name: "Aktuellen Kontext exportieren" }));
    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(textarea).toHaveValue("Unsaved Markdown");
    expect(screen.getByRole("alert")).toHaveTextContent("Der Import konnte nicht gelesen werden.");
    expect(screen.queryByText("Kontext exportiert. Markdown vor dem Teilen prüfen.")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Sitzungskontext löschen" }));
    expect(confirmSpy).toHaveBeenCalledTimes(3);
    expect(textarea).toHaveValue("Unsaved Markdown");
    expect(onReset).not.toHaveBeenCalled();

    confirmSpy.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Sitzungskontext löschen" }));
    expect(confirmSpy).toHaveBeenCalledTimes(4);
    expect(textarea).toHaveValue("");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(input.value).toBe("");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
  });

  it("guards replacing a loaded file and preview; cancel keeps filename/preview and confirm replaces", async () => {
    const base = context();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} />
      </LangProvider>,
    );
    openWorkspace();
    const textarea = screen.getByLabelText("Markdown-Import") as HTMLTextAreaElement;
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    const firstMarkdown = exportCareerContextMarkdown(base);
    chooseFile(input, markdownFile("first.md", firstMarkdown));
    // Stage 1: the dialog opens; the editor is untouched.
    let dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/first\.md/)).toBeInTheDocument();
    expect(textarea).toHaveValue("");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
    // Stage 2: the explicit action loads the file and builds the preview.
    fireEvent.click(within(dialog).getByRole("button", { name: "Im Karriere-Kontext prüfen" }));
    expect(await screen.findByText(/Ausgewählte Datei: first\.md/)).toBeInTheDocument();
    expect(textarea).toHaveValue(firstMarkdown);
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    chooseFile(input, markdownFile("second.md", firstMarkdown));
    // Stage 1: the dialog opens without prompting and without touching the
    // loaded file, the text or the preview.
    dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/second\.md/)).toBeInTheDocument();
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(input.value).toBe("");
    expect(textarea).toHaveValue(firstMarkdown);
    expect(screen.getByText(/Ausgewählte Datei: first\.md/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();

    // Stage 2: the explicit replace triggers the dirty guard.
    fireEvent.click(within(dialog).getByRole("button", { name: "Im Karriere-Kontext prüfen" }));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(confirmSpy).toHaveBeenLastCalledWith(expect.stringContaining("ungespeicherte Eingaben"));
    // Cancelling keeps the dialog, the filename, the text and the preview.
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(textarea).toHaveValue(firstMarkdown);
    expect(screen.getByText(/Ausgewählte Datei: first\.md/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();

    confirmSpy.mockReturnValue(true);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Im Karriere-Kontext prüfen" }));
    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(input.value).toBe("");
    expect(await screen.findByText(/Ausgewählte Datei: second\.md/)).toBeInTheDocument();
    await waitFor(() => expect(textarea).toHaveValue(firstMarkdown));
    // The confirmed replacement produces a preview but is never applied
    // without the separate explicit confirmation step.
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
    expect(screen.queryByText(/Import übernommen/)).toBeNull();
    expect(screen.getByRole("button", { name: "Import übernehmen" })).toBeDisabled();
  });

  it("export and reset proceed after confirmation and clear state/filename/errors", () => {
    const base = context();
    const onReset = vi.fn();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} onReset={onReset} />
      </LangProvider>,
    );
    openWorkspace();
    const textarea = screen.getByLabelText("Markdown-Import") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "Unsaved Markdown" } });
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Aktuellen Kontext exportieren" }));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(textarea.value).toContain("mays.career-context");
    expect(screen.getByRole("status")).toHaveTextContent("Kontext exportiert. Markdown vor dem Teilen prüfen.");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Sitzungskontext löschen" }));
    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(textarea).toHaveValue("");
    expect(screen.queryByText("Kontext exportiert. Markdown vor dem Teilen prüfen.")).toBeNull();
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});

describe("CareerContextExchange — 01M collapsible workspace defaults and state preservation", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("is collapsed by default with heading and toggle, opens explicitly and has no hidden focusable controls", () => {
    const { container, unmount } = render(
      <LangProvider>
        <CareerContextExchange baseContext={context()} />
      </LangProvider>,
    );
    const section = container.querySelector("section.career-context-exchange") as HTMLElement;
    expect(section).toHaveAttribute("aria-labelledby", "career-context-exchange-title");
    const heading = screen.getByRole("heading", { level: 4, name: "Karriere-Kontext austauschen" });
    expect(heading).toHaveAttribute("id", "career-context-exchange-title");
    expect(heading).toBeVisible();

    const toggle = screen.getByRole("button", { name: "Arbeitsbereich öffnen" });
    expect(toggle).toBeVisible();
    expect(toggle).toHaveAttribute("type", "button");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAttribute("aria-controls", "career-context-exchange-workspace");

    const workspace = document.getElementById("career-context-exchange-workspace");
    expect(workspace).not.toBeNull();
    expect(workspace).toHaveAttribute("hidden");
    expect(workspace?.children.length).toBe(0);
    expect(document.getElementById("career-context-markdown")).toBeNull();
    expect(document.getElementById("career-context-markdown-file")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    const focusable = section.querySelectorAll('button, input, textarea, select, a[href], [tabindex]');
    expect([...focusable]).toEqual([toggle]);

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Arbeitsbereich schließen" })).toBe(toggle);
    expect(workspace).not.toHaveAttribute("hidden");
    expect(screen.getByText(/Markdown wird ausschließlich als nicht vertrauenswürdiger Datenaustausch gelesen/)).toBeInTheDocument();
    const textarea = screen.getByLabelText("Markdown-Import");
    expect(textarea).toHaveClass("jm-cockpit-markdown-editor");
    expect(textarea.closest(".career-context-exchange")).not.toBeNull();
    expect(screen.getByLabelText("Karriere-Kontext-Markdown-Datei")).toHaveClass("visually-hidden");
    expect(screen.getByRole("button", { name: "Aktuellen Kontext exportieren" })).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("button", { name: "Arbeitsbereich öffnen" })).toBe(toggle);
    expect(workspace).toHaveAttribute("hidden");
    expect(workspace?.children.length).toBe(0);
    expect(screen.queryByLabelText("Markdown-Import")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(sessionStorage.length).toBe(0);

    // A fresh mount (e.g. page refresh) always starts collapsed again.
    unmount();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={context()} />
      </LangProvider>,
    );
    expect(screen.getByRole("button", { name: "Arbeitsbereich öffnen" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByLabelText("Markdown-Import")).toBeNull();
  });

  it("retains markdown, selected file, preview and confirmation across collapse/reopen without confirmDiscard or onReset", async () => {
    const base = context();
    const onReset = vi.fn();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} onReset={onReset} />
      </LangProvider>,
    );
    openWorkspace();
    const textarea = screen.getByLabelText("Markdown-Import") as HTMLTextAreaElement;
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    const markdown = exportCareerContextMarkdown(base);
    chooseFile(input, markdownFile("context.md", markdown));
    // Two-stage selection: dialog first, editor untouched, no prompt.
    const dialog = await screen.findByRole("dialog");
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(textarea).toHaveValue("");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "Im Karriere-Kontext prüfen" }));
    expect(await screen.findByText(/Ausgewählte Datei: context\.md/)).toBeInTheDocument();
    expect(textarea).toHaveValue(markdown);
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("checkbox")).toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: "Arbeitsbereich schließen" }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(onReset).not.toHaveBeenCalled();
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();
    expect(screen.queryByLabelText("Markdown-Import")).toBeNull();

    openWorkspace();
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue(markdown);
    expect(screen.getByText(/Ausgewählte Datei: context\.md/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(screen.getByRole("button", { name: "Import übernehmen" })).toBeEnabled();
    expect(confirmSpy).not.toHaveBeenCalled();

    // Dirty guards keep working after reopen: cancel keeps all state.
    fireEvent.click(screen.getByRole("button", { name: "Sitzungskontext löschen" }));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(confirmSpy).toHaveBeenLastCalledWith(expect.stringContaining("ungespeicherte Eingaben"));
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue(markdown);
    expect(screen.getByText(/Ausgewählte Datei: context\.md/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
    expect(onReset).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Aktuellen Kontext exportieren" }));
    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue(markdown);
    expect(screen.queryByText("Kontext exportiert. Markdown vor dem Teilen prüfen.")).toBeNull();
    expect(onReset).not.toHaveBeenCalled();
  });

  it("retains validation errors and unsaved input across collapse/reopen", () => {
    render(
      <LangProvider>
        <CareerContextExchange baseContext={context()} />
      </LangProvider>,
    );
    openWorkspace();
    fireEvent.change(screen.getByLabelText("Markdown-Import"), { target: { value: "Unsaved Markdown" } });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Der Import konnte nicht gelesen werden.");

    fireEvent.click(screen.getByRole("button", { name: "Arbeitsbereich schließen" }));
    expect(screen.queryByRole("alert")).toBeNull();
    openWorkspace();
    expect(screen.getByRole("alert")).toHaveTextContent("Der Import konnte nicht gelesen werden.");
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("Unsaved Markdown");
  });

  it("retains exported, preview and applied import state across collapse/reopen", () => {
    const base = context();
    const applied: CareerContextV1[] = [];
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} onApply={(value) => applied.push(value)} />
      </LangProvider>,
    );
    openWorkspace();
    fireEvent.click(screen.getByRole("button", { name: "Aktuellen Kontext exportieren" }));
    expect(screen.getByRole("status")).toHaveTextContent("Kontext exportiert. Markdown vor dem Teilen prüfen.");
    const exportedMarkdown = (screen.getByLabelText("Markdown-Import") as HTMLTextAreaElement).value;
    expect(exportedMarkdown).toContain("mays.career-context");

    fireEvent.click(screen.getByRole("button", { name: "Arbeitsbereich schließen" }));
    openWorkspace();
    expect(screen.getByRole("status")).toHaveTextContent("Kontext exportiert. Markdown vor dem Teilen prüfen.");
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue(exportedMarkdown);

    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Import übernehmen" }));
    expect(applied).toHaveLength(1);
    expect(screen.getByText(/Import übernommen/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Arbeitsbereich schließen" }));
    openWorkspace();
    expect(screen.getByText(/Import übernommen/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Import übernehmen" })).toBeDisabled();
    expect(applied).toHaveLength(1);
  });

  it("uses localized English toggle labels and native button activation semantics", () => {
    localStorage.setItem("mj-lang", "en");
    render(
      <LangProvider>
        <CareerContextExchange baseContext={context("en")} />
      </LangProvider>,
    );
    expect(screen.getByRole("heading", { level: 4, name: "Exchange career context" })).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "Open workspace" });
    expect(toggle.tagName).toBe("BUTTON");
    expect(toggle).toHaveAttribute("type", "button");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAttribute("aria-controls", "career-context-exchange-workspace");

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Close workspace" })).toBe(toggle);
    expect(screen.getByLabelText("Markdown import")).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("button", { name: "Open workspace" })).toBe(toggle);
    expect(screen.queryByLabelText("Markdown import")).toBeNull();
  });

  it("ships scoped collapsible CSS with 44px toggle, visible focus and reduced-motion support", () => {
    const css = readFileSync(resolve(process.cwd(), "src/career-context-collapsible.css"), "utf8");
    const toggle = css.match(/\.career-context-exchange__toggle\s*\{([^}]*)\}/);
    expect(toggle).not.toBeNull();
    expect(toggle?.[1]).toMatch(/min-height:\s*44px/);
    expect(toggle?.[1]).toMatch(/display:\s*inline-flex/);
    expect(css).toMatch(/\.career-context-exchange__toggle:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--brand-dark\)/);
    expect(css).toMatch(/\.career-context-exchange__toggle:focus-visible\s*\{[^}]*outline-offset:\s*2px/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^@]*transition:\s*none/);
    expect(css).toMatch(/\.career-context-exchange__workspace\[hidden\]\s*\{[^}]*display:\s*none/);
    expect(css).toMatch(/@media \(max-width: 640px\)/);
    expect(css).not.toMatch(/:focus\s*\{[^}]*outline:\s*(none|0)/);
    expect(css).not.toMatch(/(^|\n)\s*\*\s*\{/);

    const source = readFileSync(resolve(process.cwd(), "src/components/CareerContextExchange.tsx"), "utf8");
    expect(source).not.toContain("localStorage");
    expect(source).not.toContain("sessionStorage");
    expect(source).toContain("useState(false)");
  });
});

describe("CareerContextExchange — 01B cross-format hints, grouped errors and CR-only parsing", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("shows one targeted MOCEF hint instead of repeated generic structure errors", () => {
    render(
      <LangProvider>
        <CareerContextExchange baseContext={context()} />
      </LangProvider>,
    );
    openWorkspace();
    const mocefMarkdown = readFileSync(
      resolve(process.cwd(), "docs/architecture/career-intelligence/examples/02-single-application.md"),
      "utf8",
    );
    fireEvent.change(screen.getByLabelText("Markdown-Import"), { target: { value: mocefMarkdown } });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "Diese Datei enthält MOCEF-Bewerbungsdaten. Bitte verwende den MOCEF-Bewerbungsaustausch.",
    );
    expect(alert).not.toHaveTextContent("Der Import konnte nicht gelesen werden.");
    expect(alert).not.toHaveTextContent("Der Import wurde durch die Validierung abgelehnt.");
    expect(alert).not.toHaveTextContent("Unbekanntes Kontextformat.");
    expect(within(alert).queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Import übernehmen" })).toBeNull();
  });

  it("groups structural issues with count and affected field names instead of generic repeats", () => {
    render(
      <LangProvider>
        <CareerContextExchange baseContext={context()} />
      </LangProvider>,
    );
    openWorkspace();
    const incomplete = {
      format: "mays.career-context",
      schemaVersion: 1,
      kind: "context-draft",
      documentId: "career-incomplete-ui",
      language: "de",
      asOf: "2026-12-08",
      reviewStatus: "pending_user_review",
    };
    const markdown = `# Incomplete\n\n\`\`\`json\n${JSON.stringify(incomplete, null, 2)}\n\`\`\`\n`;
    fireEvent.change(screen.getByLabelText("Markdown-Import"), { target: { value: markdown } });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "Der Karriere-Kontext ist strukturell unvollständig oder ungültig; es wurde nichts übernommen.",
    );
    const items = within(alert).getAllByRole("listitem");
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent("Strukturfelder fehlen oder sind ungültig. (13 Meldungen)");
    expect(items[0]).toHaveTextContent("Betroffene Felder:");
    expect(items[0]).toHaveTextContent("sources");
    expect(items[0]).toHaveTextContent("openQuestions");
    expect(alert).not.toHaveTextContent("Der Import wurde durch die Validierung abgelehnt.");
  });

  it("distinguishes unknown format/schema version from unreadable input", () => {
    render(
      <LangProvider>
        <CareerContextExchange baseContext={context()} />
      </LangProvider>,
    );
    openWorkspace();
    const markdown = `# Wrong\n\n\`\`\`json\n${JSON.stringify({ format: "mays.unknown", schemaVersion: 99 }, null, 2)}\n\`\`\`\n`;
    fireEvent.change(screen.getByLabelText("Markdown-Import"), { target: { value: markdown } });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "Dateiformat oder Schema-Version wird für einen Karriere-Kontext nicht unterstützt.",
    );
    expect(alert).toHaveTextContent("Unbekanntes Kontextformat.");
    expect(alert).toHaveTextContent("Unbekannte Schema-Version.");
    expect(alert).not.toHaveTextContent("Der Import konnte nicht gelesen werden.");
    expect(alert).not.toHaveTextContent("Der Import wurde durch die Validierung abgelehnt.");
  });

  it("previews a CR-only exported context file", () => {
    const base = context();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} />
      </LangProvider>,
    );
    openWorkspace();
    const crOnly = exportCareerContextMarkdown(base).replace(/\n/g, "\r");
    fireEvent.change(screen.getByLabelText("Markdown-Import"), { target: { value: crOnly } });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
