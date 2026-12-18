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

describe("MOCEF workspace C13 — back keeps current work state", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => { cleanup(); localStorage.removeItem("mj-lang"); vi.restoreAllMocks(); });

  it("returns to applications without redirecting and keeps selection while discarding dirty import input on confirm", async () => {
    const app = {
      schemaVersion: 1 as const,
      localId: "back-local-1",
      job: {
        jobId: "back-job-1", title: "Back Engineer", companyName: "Back GmbH",
        location: ["Berlin"], source: ["manual"], jobOrigin: "manual" as const,
      },
      documents: { coverLetterDraft: "", coverLetterVersions: [], documentStatus: "missing" as const },
      createdAt: "2026-12-08T09:00:00Z",
      updatedAt: "2026-12-08T09:00:00Z",
      status: "draft" as const,
      statusHistory: [{ at: "2026-12-08T09:00:00Z", from: null, to: "draft" as const }],
      history: [],
      version: 1,
    };
    const repository = createSessionApplicationRepository({ initial: [app] });
    const hrefBefore = window.location.href;
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[app]} storageMode="session" />
      </LangProvider>
    );
    const openButton = screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" });
    fireEvent.click(openButton);
    fireEvent.click(screen.getByRole("checkbox", { name: "Back Engineer" }));
    fireEvent.click(screen.getByLabelText("Kontaktdaten"));
    fireEvent.click(screen.getByLabelText("Gehaltsvorstellung und -angebot"));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    const draft = "Entwurf bleibt erhalten";
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), { target: { value: draft } });

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Zurück zu den Bewerbungen" }));
    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining("Import-Eingabe"));
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toBeInTheDocument();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(draft);
    expect(window.location.href).toBe(hrefBefore);

    confirmSpy.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Zurück zu den Bewerbungen" }));
    expect(screen.queryByRole("tab", { name: "Import-Vorschau" })).toBeNull();
    expect(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" })).toHaveFocus();
    expect(window.location.href).toBe(hrefBefore);

    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    expect((screen.getByRole("checkbox", { name: "Back Engineer" }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("Gehaltsvorstellung und -angebot") as HTMLInputElement).checked).toBe(true);
    expect(window.location.href).toBe(hrefBefore);
  });
});
