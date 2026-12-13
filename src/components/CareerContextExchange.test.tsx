import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CareerContextExchange } from "./CareerContextExchange";
import { exportCareerContextMarkdown } from "../lib/career/contextExchange";
import { createCareerContext, type CareerContextV1 } from "../lib/career/knowledge";

function context(): CareerContextV1 {
  const base = createCareerContext({ documentId: "career-ui-1", asOf: "2026-12-08" });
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
  it("shows a preview, requires confirmation and forwards the merged context", () => {
    const base = context();
    const applied: CareerContextV1[] = [];
    render(<CareerContextExchange baseContext={base} onApply={(value) => applied.push(value)} />);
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
});
