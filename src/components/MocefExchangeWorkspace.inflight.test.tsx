import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import type { MocefApplicationDocument } from "../lib/mocef/types";
import { previewMocefImport, type MocefPreview } from "../lib/mocef/preview";

vi.mock("../lib/mocef/preview", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/mocef/preview")>();
  return { ...actual, previewMocefImport: vi.fn() };
});

const document: MocefApplicationDocument = {
  format: "mays.application-exchange",
  schemaVersion: 1,
  kind: "changes",
  documentId: "in-flight-preview",
  generatedAt: "2026-12-07T10:00:00Z",
  language: "de",
  exportScope: "changes_only",
  snapshot: [],
  operations: [{
    operationId: "inflight-create",
    op: "create",
    input: {
      job: {
        jobId: "inflight-job", title: "In-flight Job", companyName: "Company",
        location: ["Berlin"], source: ["manual"], jobOrigin: "manual",
      },
    },
  }],
  extensions: {},
};

describe("MOCEF preview invalidation while in flight", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => { cleanup(); localStorage.removeItem("mj-lang"); vi.clearAllMocks(); });

  it("releases the preview busy lock when the result is invalidated", async () => {
    let resolvePreview: (value: MocefPreview) => void = () => undefined;
    vi.mocked(previewMocefImport).mockImplementation(() => new Promise<MocefPreview>((resolve) => {
      resolvePreview = resolve;
    }));
    const repository = createSessionApplicationRepository({ initial: [] });
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    const textarea = screen.getByLabelText("MOCEF-Markdown einfügen");
    fireEvent.change(textarea, { target: { value: serializeApplicationDocument(document) } });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    expect(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" })).toBeDisabled();
    fireEvent.change(textarea, { target: { value: "changed while preview loads" } });
    resolvePreview({
      document,
      storageMode: "session",
      items: [],
      fingerprint: "stale",
      canApply: true,
      warnings: [],
    });
    await waitFor(() => expect(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" })).not.toBeDisabled());
  });
});
