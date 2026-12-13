import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CareerContextExchange } from "./CareerContextExchange";
import { exportCareerContextMarkdown } from "../lib/career/contextExchange";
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

describe("CareerContextExchange", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => { cleanup(); localStorage.clear(); });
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
    fireEvent.click(screen.getByRole("button", { name: "Clear session context" }));
    expect(reset).toBe(1);
  });
});
