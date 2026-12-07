import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import type { MocefApplicationDocument } from "../lib/mocef/types";

describe("MOCEF workspace and help", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => { cleanup(); localStorage.removeItem("mj-lang"); vi.restoreAllMocks(); });

  it("opens the workspace and help dialog only on explicit action", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
      </LangProvider>
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    expect(screen.getByRole("tab", { name: "Export" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hey, guck mal!" }));
    expect(await screen.findByRole("dialog", { name: /Hey, guck mal/i })).toBeInTheDocument();
    expect(screen.getByAltText(/MOCEF-Infografik/i)).toHaveAttribute("src", "/images/mocef/mocef-career-intelligence-overview.webp");
    const close = screen.getByRole("button", { name: "Hilfe schließen" });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Bild im Vollbild öffnen" }));
    fireEvent.click(close);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Hey, guck mal!" }));
  });
});


describe("MOCEF preview invalidation", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => { cleanup(); localStorage.removeItem("mj-lang"); });

  it("drops preview and confirmation when the imported Markdown changes", async () => {
    const document: MocefApplicationDocument = {
      format: "mays.application-exchange",
      schemaVersion: 1,
      kind: "changes",
      documentId: "ui-preview",
      generatedAt: "2026-12-07T10:00:00Z",
      language: "de",
      exportScope: "changes_only",
      snapshot: [],
      operations: [{
        operationId: "ui-create",
        op: "create",
        input: {
          job: {
            jobId: "ui-job", title: "UI Job", companyName: "UI Company",
            location: ["Berlin"], source: ["manual"], jobOrigin: "manual",
          },
        },
      }],
      extensions: {},
    };
    const markdown = serializeApplicationDocument(document);
    const repository = createSessionApplicationRepository({ initial: [] });
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    const input = screen.getByLabelText("MOCEF-Markdown einfügen");
    fireEvent.change(input, { target: { value: markdown } });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    fireEvent.change(input, { target: { value: `${markdown}
` } });
    await waitFor(() => expect(screen.queryByText(/Neu: 1/)).toBeNull());
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
  });
});
