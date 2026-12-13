import { vi, afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { previewMocefImport } from "../lib/mocef/preview";
import type { ApplicationRepository } from "../lib/applications/repositoryTypes";
import type { MocefApplicationDocument, MocefOperation } from "../lib/mocef/types";
import MocefWorkflowPanel from "./MocefWorkflowPanel";

const JOB = {
  jobId: "workflow-job-1",
  title: "Workflow Engineer",
  companyName: "Workflow GmbH",
  location: ["Berlin"],
  source: ["manual"],
  jobOrigin: "manual" as const,
};

function document(operations: MocefOperation[]): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: "workflow-ui-document",
    generatedAt: "2026-12-07T12:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations,
  };
}

describe("MOCEF workflow existing-form integration", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => { cleanup(); localStorage.removeItem("mj-lang"); });

  it("opens the existing create form, prefills it and saves through the workflow", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const doc = document([{ operationId: "create-ui", op: "create", input: { job: JOB } }]);
    const preview = await previewMocefImport(doc, repository, "session");
    render(
      <LangProvider>
        <MocefWorkflowPanel preview={preview} repository={repository} storageMode="session" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Workflow starten" }));
    fireEvent.click(await screen.findByRole("button", { name: "Bestehendes Formular öffnen" }));
    expect(await screen.findByDisplayValue("Workflow Engineer")).toBeInTheDocument();
    expect(screen.getAllByDisplayValue(/Workflow GmbH/).length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText(/Stellenbeschreibung|Job description/i), { target: { value: "Vollständige Stellenbeschreibung für den Workflow-Test." } });
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    await waitFor(() => expect(screen.getByText(/Bewerbungen: 1\/1/)).toBeInTheDocument());
    expect(await repository.findByJob(JOB.jobId)).not.toBeNull();
  });

  it("FA02 review 2 HIGH: a second application in the queue is not blocked by the first write", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const second = { ...JOB, jobId: "workflow-job-2", title: "Second Engineer" };
    const doc = document([
      { operationId: "create-1", op: "create", input: { job: JOB } },
      { operationId: "create-2", op: "create", input: { job: second } },
    ]);
    const preview = await previewMocefImport(doc, repository, "session");
    render(
      <LangProvider>
        <MocefWorkflowPanel preview={preview} repository={repository} storageMode="session" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Workflow starten" }));
    for (const [index, label] of ["Erste", "Zweite"].entries()) {
      const open = await screen.findByRole("button", { name: "Bestehendes Formular öffnen" });
      fireEvent.click(open);
      fireEvent.change(screen.getByLabelText(/Stellenbeschreibung|Job description/i), {
        target: { value: `${label} Beschreibung für den Ketten-Test.` },
      });
      fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
      // Wait for the exact queue completion, not a partial 1/2 state.
      await waitFor(() => expect(screen.getByText(new RegExp(`Bewerbungen: ${index + 1}\\/2`))).toBeInTheDocument());
    }
    expect(await repository.findByJob(JOB.jobId)).not.toBeNull();
    expect(await repository.findByJob(second.jobId)).not.toBeNull();
  });

  it("FA02 closure: reports dirty while a form with unsaved input is open", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const doc = document([{ operationId: "create-dirty", op: "create", input: { job: JOB } }]);
    const preview = await previewMocefImport(doc, repository, "session");
    const onDirtyChange = vi.fn();
    render(
      <LangProvider>
        <MocefWorkflowPanel preview={preview} repository={repository} storageMode="session" onDirtyChange={onDirtyChange} />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Workflow starten" }));
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    fireEvent.click(await screen.findByRole("button", { name: "Bestehendes Formular öffnen" }));
    // A prefilled but untouched form is clean; typing makes it dirty.
    fireEvent.change(await screen.findByLabelText(/Stellenbeschreibung|Job description/i), {
      target: { value: "Neue Eingabe" },
    });
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));
  });

  it("FA02 review F1: does not offer the existing form for remote storage", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const doc = document([{ operationId: "create-remote", op: "create", input: { job: JOB } }]);
    const preview = await previewMocefImport(doc, repository, "session");
    render(
      <LangProvider>
        <MocefWorkflowPanel preview={preview} repository={repository} storageMode="remote" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Workflow starten" }));
    expect(screen.queryByRole("button", { name: "Bestehendes Formular öffnen" })).toBeNull();
  });

  it("W30 shows a local workflow error without unmounting the panel", async () => {
    const base = createSessionApplicationRepository({ initial: [] });
    const failing: ApplicationRepository = {
      ...base,
      create: async () => { throw new Error("simulated repository failure"); },
    };
    const doc = document([{ operationId: "create-error", op: "create", input: { job: JOB } }]);
    const preview = await previewMocefImport(doc, base, "session");
    render(
      <LangProvider>
        <MocefWorkflowPanel preview={preview} repository={failing} storageMode="session" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Workflow starten" }));
    fireEvent.click(await screen.findByRole("button", { name: "Bestehendes Formular öffnen" }));
    fireEvent.change(screen.getByLabelText(/Stellenbeschreibung|Job description/i), { target: { value: "Vollständige Stellenbeschreibung für den Workflow-Test." } });
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
    expect(await screen.findByText(/simulated repository failure/)).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Kontrollierter Application Workflow" })).toBeInTheDocument();
  });

  it("guards unsaved edit-form changes before closing", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const seeded = await repository.create({
      job: { ...JOB, jobId: "workflow-edit-job" },
      coverLetter: "",
    });
    const doc = document([{
      operationId: "update-ui",
      op: "update",
      target: { storage: "session", id: seeded.localId },
      expectedVersion: seeded.version,
      changes: { notes: "prefilled" },
    }]);
    const preview = await previewMocefImport(doc, repository, "session");
    render(
      <LangProvider>
        <MocefWorkflowPanel preview={preview} repository={repository} storageMode="session" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Workflow starten" }));
    fireEvent.click(await screen.findByRole("button", { name: "Bestehendes Formular öffnen" }));
    expect(await screen.findByRole("button", { name: "Änderungen speichern" })).toBeInTheDocument();
    const notes = screen.getByLabelText("Persönliche Notizen");
    fireEvent.change(notes, { target: { value: "changed locally" } });
    fireEvent.click(screen.getByRole("button", { name: "Formular schließen" }));
    expect(screen.getByText(/Ungespeicherte Änderungen verwerfen/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Weiter bearbeiten" }));
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("changed locally");
  });
});
