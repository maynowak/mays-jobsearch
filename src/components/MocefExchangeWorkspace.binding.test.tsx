import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import type { MocefApplicationDocument } from "../lib/mocef/types";

const document: MocefApplicationDocument = {
  format: "mays.application-exchange",
  schemaVersion: 1,
  kind: "changes",
  documentId: "workspace-binding-document",
  generatedAt: "2026-12-07T10:00:00Z",
  language: "de",
  exportScope: "changes_only",
  snapshot: [],
  operations: [{
    operationId: "binding-create",
    op: "create",
    input: {
      job: {
        jobId: "binding-job",
        title: "Binding Job",
        companyName: "Binding Company",
        location: ["Berlin"],
        source: ["manual"],
        jobOrigin: "manual",
      },
    },
  }],
  extensions: {},
};

function openPreview(): void {
  fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
  fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
  fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
    target: { value: serializeApplicationDocument(document) },
  });
  fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
}

describe("MOCEF workspace preview/workflow binding", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => { cleanup(); localStorage.removeItem("mj-lang"); });

  it("G1 clears preview and workflow when the repository changes", async () => {
    const repoA = createSessionApplicationRepository({ initial: [] });
    const repoB = createSessionApplicationRepository({ initial: [] });
    const view = render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repoA} applications={[]} storageMode="session" contextKey="profile-a" />
      </LangProvider>
    );
    openPreview();
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kontrollierten Workflow öffnen" }));
    expect(screen.getByRole("region", { name: "Kontrollierter Application Workflow" })).toBeInTheDocument();

    view.rerender(
      <LangProvider>
        <MocefExchangeWorkspace repository={repoB} applications={[]} storageMode="session" contextKey="profile-a" />
      </LangProvider>
    );
    await waitFor(() => expect(screen.queryByText(/Neu: 1/)).toBeNull());
    expect(screen.queryByRole("region", { name: "Kontrollierter Application Workflow" })).toBeNull();
    expect((await repoA.list()).items).toHaveLength(0);
    expect((await repoB.list()).items).toHaveLength(0);
  });

  it("G1 clears preview and workflow when the identity context changes", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const view = render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" contextKey="profile-a" />
      </LangProvider>
    );
    openPreview();
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kontrollierten Workflow öffnen" }));
    expect(screen.getByRole("region", { name: "Kontrollierter Application Workflow" })).toBeInTheDocument();

    view.rerender(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" contextKey="profile-b" />
      </LangProvider>
    );
    await waitFor(() => expect(screen.queryByText(/Neu: 1/)).toBeNull());
    expect(screen.queryByRole("region", { name: "Kontrollierter Application Workflow" })).toBeNull();
    expect((await repository.list()).items).toHaveLength(0);
  });

  it("G1 clears preview and workflow when storage mode switches to remote", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const view = render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
      </LangProvider>
    );
    openPreview();
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kontrollierten Workflow öffnen" }));
    expect(screen.getByRole("region", { name: "Kontrollierter Application Workflow" })).toBeInTheDocument();

    view.rerender(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="remote" />
      </LangProvider>
    );
    await waitFor(() => expect(screen.queryByText(/Neu: 1/)).toBeNull());
    expect(screen.queryByRole("region", { name: "Kontrollierter Application Workflow" })).toBeNull();
    expect((await repository.list()).items).toHaveLength(0);
  });

  it("keeps the open workflow when only its own application list refreshes", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const view = render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
      </LangProvider>
    );
    openPreview();
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kontrollierten Workflow öffnen" }));
    expect(screen.getByRole("region", { name: "Kontrollierter Application Workflow" })).toBeInTheDocument();

    view.rerender(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
      </LangProvider>
    );
    await waitFor(() => expect(screen.getByRole("region", { name: "Kontrollierter Application Workflow" })).toBeInTheDocument());
  });

  it("G9 generic workspace confirmation checkbox never submits a draft -> submitted change", async () => {
    const base = createSessionApplicationRepository({ initial: [] });
    const seeded = await base.create({
      job: {
        jobId: "workspace-submit-job",
        title: "Workspace Submit Job",
        companyName: "Workspace GmbH",
        location: ["Berlin"],
        source: ["manual"],
        jobOrigin: "manual",
      },
      coverLetter: "",
    });
    const repository = createSessionApplicationRepository({ initial: [seeded] });
    const submitDocument: MocefApplicationDocument = {
      ...document,
      documentId: "workspace-submit-document",
      operations: [{
        operationId: "workspace-submit-op",
        op: "transition_status",
        target: { storage: "session", id: seeded.localId },
        expectedVersion: seeded.version,
        to: "submitted",
        confirmed: true,
      }],
    };
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[seeded]} storageMode="session" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
      target: { value: serializeApplicationDocument(submitDocument) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    expect(await screen.findByText(/Bestätigung erforderlich: 1/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /Ich habe die Vorschau geprüft/ }));
    const apply = screen.getByRole("button", { name: "Bestätigten Import anwenden" });
    expect(apply).toBeEnabled();
    fireEvent.click(apply);
    expect(await screen.findByRole("alert")).toHaveTextContent("Bitte prüfe und bestätige den Import zuerst.");
    const unchanged = await repository.get(seeded.localId);
    expect(unchanged?.status).toBe("draft");
    expect(unchanged?.version).toBe(seeded.version);
  });

  it("blocks the workflow surface in remote storage", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="remote" />
      </LangProvider>
    );
    openPreview();
    expect(await screen.findByText(/Blockiert: 1/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Kontrollierten Workflow öffnen" })).toBeNull();
    expect(screen.getByRole("button", { name: "Bestätigten Import anwenden" })).toBeDisabled();
    expect((await repository.list()).items).toHaveLength(0);
  });
});
