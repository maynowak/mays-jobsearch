import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
    fireEvent.click(screen.getByRole("button", { name: "Export current context" }));
    expect((screen.getByLabelText("Markdown import") as HTMLTextAreaElement).value).toContain("Schema version");
    expect(screen.getByLabelText("Career context Markdown file")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose Markdown file" })).toBeInTheDocument();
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
      const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
      expect(input).toHaveAttribute("accept", ".md,text/markdown,text/plain");
      expect(input).toHaveClass("visually-hidden");
      const markdown = exportCareerContextMarkdown(base);
      chooseFile(input, markdownFile("context.md", markdown));
      expect(input.value).toBe("");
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
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;

    chooseFile(input, markdownFile("context.txt", "x", { type: "application/pdf" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Bitte wähle eine Markdown-Datei.");
    expect(input.value).toBe("");
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("");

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

  it("guards unsaved Markdown on file selection, export and reset; cancel keeps text/errors", async () => {
    const base = context();
    const onReset = vi.fn();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} onReset={onReset} />
      </LangProvider>,
    );
    const textarea = screen.getByLabelText("Markdown-Import") as HTMLTextAreaElement;
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    fireEvent.change(textarea, { target: { value: "Unsaved Markdown" } });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Der Import konnte nicht gelesen werden.");

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    chooseFile(input, markdownFile("context.md", exportCareerContextMarkdown(base)));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(confirmSpy).toHaveBeenLastCalledWith(expect.stringContaining("ungespeicherte Eingaben"));
    expect(input.value).toBe("");
    expect(textarea).toHaveValue("Unsaved Markdown");
    expect(screen.getByRole("alert")).toHaveTextContent("Der Import konnte nicht gelesen werden.");
    expect(screen.queryByText(/Ausgewählte Datei:/)).toBeNull();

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
    const textarea = screen.getByLabelText("Markdown-Import") as HTMLTextAreaElement;
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    const firstMarkdown = exportCareerContextMarkdown(base);
    chooseFile(input, markdownFile("first.md", firstMarkdown));
    expect(await screen.findByText(/Ausgewählte Datei: first\.md/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    chooseFile(input, markdownFile("second.md", firstMarkdown));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(input.value).toBe("");
    expect(textarea).toHaveValue(firstMarkdown);
    expect(screen.getByText(/Ausgewählte Datei: first\.md/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vorschau" })).toBeInTheDocument();

    confirmSpy.mockReturnValue(true);
    chooseFile(input, markdownFile("second.md", firstMarkdown));
    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(input.value).toBe("");
    expect(await screen.findByText(/Ausgewählte Datei: second\.md/)).toBeInTheDocument();
    await waitFor(() => expect(textarea).toHaveValue(firstMarkdown));
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
  });

  it("export and reset proceed after confirmation and clear state/filename/errors", () => {
    const base = context();
    const onReset = vi.fn();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} onReset={onReset} />
      </LangProvider>,
    );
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
