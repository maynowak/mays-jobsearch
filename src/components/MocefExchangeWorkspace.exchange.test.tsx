import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { buildConflictReport, buildPortfolioFiles } from "../lib/mocef/export";
import { parseMocefMarkdown } from "../lib/mocef/parser";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import type { MocefApplicationDocument } from "../lib/mocef/types";

vi.mock("../lib/mocef/export", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/mocef/export")>();
  return {
    ...actual,
    buildPortfolioFiles: vi.fn(actual.buildPortfolioFiles),
  };
});

const JOB = {
  jobId: "ui-synthetic-job-1",
  title: "Synthetic Job",
  companyName: "Synthetic GmbH",
  location: ["Berlin"],
  source: ["manual"],
  jobOrigin: "manual" as const,
};

function syntheticApplication(): SessionApplicationV1 {
  const base = createSessionApplication({
    localId: "ui-synthetic-local-1",
    now: "2026-12-08T09:00:00Z",
    job: JOB,
    coverLetter: "Synthetic cover letter draft",
    cvReference: { cvId: "cv-1", documentId: "doc-1", label: "Synthetic CV", cvSource: "uploaded" },
  });
  return {
    ...base,
    applicationDate: "2026-12-08T09:30:00Z",
    applicationChannel: "portal",
    contact: { name: "Synthetic Contact", email: "contact@example.test", phone: "+49 000 000" },
    notes: "Synthetic free note",
    salary: { expectation: { amount: 65000, currency: "EUR", period: "year" } },
    followUp: { dueOn: "2026-12-20", status: "open", note: "Synthetic follow-up note" },
    documents: {
      ...base.documents,
      documentStatus: "draft",
      coverLetterVersions: [{
        versionId: "clv-1",
        jobId: JOB.jobId,
        createdAt: "2026-12-08T09:05:00Z",
        content: "Synthetic version content",
        source: "manual",
        language: "de",
      }],
    },
  };
}

function changesDocument(operations: MocefApplicationDocument["operations"]): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: "ui-changes-document",
    generatedAt: "2026-12-08T11:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations,
    extensions: {},
  };
}

function chooseFile(input: HTMLInputElement, file: File): void {
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  fireEvent.change(input);
}

function renderWorkspace(
  repository: ReturnType<typeof createSessionApplicationRepository>,
  applications: SessionApplicationV1[],
  storageMode: "session" | "remote" = "session",
) {
  return render(
    <LangProvider>
      <MocefExchangeWorkspace repository={repository} applications={applications} storageMode={storageMode} />
    </LangProvider>
  );
}

let createdBlobs: Blob[] = [];
let clickSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  createdBlobs = [];
  vi.clearAllMocks();
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn((blob: Blob) => {
      createdBlobs.push(blob);
      return `blob:test-${createdBlobs.length}`;
    }),
  });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
  clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  localStorage.removeItem("mj-lang");
  clickSpy.mockRestore();
  vi.unstubAllGlobals();
});

describe("MOCEF workspace C10 — salary opt-in", () => {
  it("keeps salary off by default and puts includeSalary into the export payload only when explicitly ticked", () => {
    const app = syntheticApplication();
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderWorkspace(repository, [app]);

    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    const salaryBox = screen.getByLabelText("Gehaltsvorstellung und -angebot") as HTMLInputElement;
    expect(salaryBox.checked).toBe(false);
    expect(screen.getByText(/nur exportiert, solange dieses Kästchen ausdrücklich angehakt ist/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: "Synthetic Job" }));
    vi.mocked(buildPortfolioFiles).mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    expect(vi.mocked(buildPortfolioFiles)).toHaveBeenCalledTimes(1);
    const [, , scope, selection] = vi.mocked(buildPortfolioFiles).mock.calls[0];
    expect(scope).toBe("selected_fields");
    expect(selection?.includeSalary).toBeUndefined();

    fireEvent.click(screen.getByLabelText("Kontaktdaten"));
    vi.mocked(buildPortfolioFiles).mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    expect(vi.mocked(buildPortfolioFiles).mock.calls[0][3]?.includeSalary).toBeUndefined();

    fireEvent.click(salaryBox);
    expect(salaryBox.checked).toBe(true);
    vi.mocked(buildPortfolioFiles).mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    expect(vi.mocked(buildPortfolioFiles).mock.calls[0][3]).toMatchObject({ includeSalary: true });

    fireEvent.click(salaryBox);
    vi.mocked(buildPortfolioFiles).mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    expect(vi.mocked(buildPortfolioFiles).mock.calls[0][3]?.includeSalary).toBeUndefined();

    fireEvent.click(salaryBox);
    vi.mocked(buildPortfolioFiles).mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Kompakte Übersicht exportieren" }));
    const summarySelection = vi.mocked(buildPortfolioFiles).mock.calls[0][3];
    expect(summarySelection?.summaryOnly).toBe(true);
    expect(summarySelection?.includeSalary).toBeUndefined();
  });
});

describe("MOCEF workspace C11 — conflict report and warnings", () => {
  it("renders blocking conflicts, explains them, prevents silent overwrite and downloads the contract conflict report", async () => {
    const app = syntheticApplication();
    const base = createSessionApplicationRepository({ initial: [app] });
    const update = vi.fn(base.update.bind(base));
    const repository = { ...base, update };
    renderWorkspace(repository, [app]);

    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    const document = changesDocument([{
      operationId: "stale-update",
      op: "update",
      target: { storage: "session", id: app.localId },
      expectedVersion: app.version + 1,
      changes: { notes: "SHOULD NOT OVERWRITE" },
    }]);
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
      target: { value: serializeApplicationDocument(document) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));

    expect(await screen.findByText(/Versionskonflikt: 1/)).toBeInTheDocument();
    const conflicts = screen.getByRole("region", { name: "Konflikte" });
    expect(within(conflicts).getByText(/Blockierende Konflikte verhindern den Import/)).toBeInTheDocument();
    expect(within(conflicts).getByText(/Die Bewerbung wurde nach dem Export geändert/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bestätigten Import anwenden" })).toBeDisabled();
    expect(update).not.toHaveBeenCalled();
    const stored = await base.list();
    expect(stored.items[0].notes).toBe("Synthetic free note");

    fireEvent.click(within(conflicts).getByRole("button", { name: "Konfliktbericht herunterladen" }));
    await waitFor(() => expect(createdBlobs).toHaveLength(1));
    const markdown = await createdBlobs[0].text();
    const parsed = parseMocefMarkdown(markdown);
    expect(parsed.kind).toBe("conflict");
    const conflictDocument = parsed.document as MocefApplicationDocument;
    expect(conflictDocument.exportScope).toBe("conflict_report");
    expect(conflictDocument.conflict?.target).toEqual({ storage: "session", id: app.localId });
    expect(conflictDocument.conflict?.expectedVersion).toBe(app.version + 1);
    expect(conflictDocument.conflict?.actualVersion).toBe(app.version);
    expect(conflictDocument.conflict?.operationId).toBe("stale-update");
    expect(markdown).not.toContain("SHOULD NOT OVERWRITE");
    expect(markdown).not.toContain("Synthetic free note");
    expect(await screen.findByText("Konfliktbericht heruntergeladen.")).toBeInTheDocument();
  });

  it("shows an imported conflict report as read-only without an apply action", async () => {
    const app = syntheticApplication();
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderWorkspace(repository, [app]);
    const report = buildConflictReport({
      storage: "session",
      targetId: app.localId,
      expectedVersion: 2,
      actualVersion: 1,
      operationId: "op-1",
      safeReason: "Import blocked (version_conflict)",
    });

    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), { target: { value: report.markdown } });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));

    const section = await screen.findByRole("region", { name: "MOCEF-Konfliktbericht" });
    expect(within(section).getByText(/schreibgeschützter Konfliktbericht/)).toBeInTheDocument();
    expect(within(section).getByText(/Import blocked \(version_conflict\)/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
  });

  it("explains planning-only warnings in German instead of silently dropping them", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    renderWorkspace(repository, []);
    const document = changesDocument([{
      operationId: "planned-create",
      op: "create",
      input: { job: { ...JOB, jobId: "ui-planned-job" } },
      planning: { applicationDeadline: "2026-12-31" },
    }]);

    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
      target: { value: serializeApplicationDocument(document) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));

    expect(await screen.findByText("Hinweise")).toBeInTheDocument();
    expect(screen.getByText(/nur Planung und wird nicht gespeichert/)).toBeInTheDocument();
    expect(screen.queryByText(/planning-only and will not be persisted/)).toBeNull();
  });
});

describe("MOCEF workspace C12 — export scope, documents and local roundtrip", () => {
  it("shows the intended data categories and export scopes", () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    renderWorkspace(repository, []);
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));

    expect(screen.getByText("Exportumfang und Datenkategorien")).toBeInTheDocument();
    expect(screen.getByText(/Stellenreferenz, Bewerbungsstatus/)).toBeInTheDocument();
    expect(screen.getByText(/Kontaktdaten, Freitextnotizen/)).toBeInTheDocument();
    expect(screen.getByText(/Eigentümer-ID, Tokens, Cookies, Secrets/)).toBeInTheDocument();
    expect(screen.getByText(/Aktivierte optionale Kategorien: keine/)).toBeInTheDocument();
    expect(screen.getAllByText(/selected_fields/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/full_authorized/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/summaryOnly/).length).toBeGreaterThan(0);
  });

  it("wires cover letters and the CV reference into the documents block", async () => {
    const app = syntheticApplication();
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderWorkspace(repository, [app]);
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Synthetic Job" }));
    fireEvent.click(screen.getByLabelText("Anschreiben"));
    fireEvent.click(screen.getByLabelText("CV-Referenz (keine PDF- oder CV-Rohdaten)"));

    vi.mocked(buildPortfolioFiles).mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    const selection = vi.mocked(buildPortfolioFiles).mock.calls[0][3];
    expect(selection).toMatchObject({
      includeCoverLetters: true,
      includeCvReference: true,
      includeDocuments: true,
    });
    await waitFor(() => expect(createdBlobs).toHaveLength(1));
    const parsed = parseMocefMarkdown(await createdBlobs[0].text());
    const snapshot = (parsed.document as MocefApplicationDocument).snapshot[0];
    expect(snapshot.documents?.coverLetterDraft).toBe("Synthetic cover letter draft");
    expect(snapshot.documents?.coverLetterVersions?.[0]?.versionId).toBe("clv-1");
    expect(snapshot.documents?.cvReference).toEqual({
      cvId: "cv-1",
      documentId: "doc-1",
      label: "Synthetic CV",
      cvSource: "uploaded",
    });
    expect(snapshot.documents?.documentStatus).toBe("draft");
  });

  it("shows understandable messages for missing, empty and corrupt files", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    renderWorkspace(repository, []);
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));

    const dropZone = screen.getByText(/MOCEF-Markdown-Datei hier ablegen/).closest(".mocef-drop") as HTMLElement;
    fireEvent.drop(dropZone, { dataTransfer: { files: [] } });
    expect(await screen.findByRole("alert")).toHaveTextContent("Bitte wähle zuerst eine MOCEF-Markdown-Datei aus.");

    const input = screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement;
    chooseFile(input, {
      name: "kaputt.md",
      type: "text/markdown",
      size: 16,
      text: async () => "kein MOCEF-Inhalt",
    } as unknown as File);
    // Corrupt content opens the shared dialog with a role=alert explanation,
    // never offers a target action and never touches the import input. In the
    // MOCEF area the message names the missing MOCEF machine block.
    const corruptDialog = await screen.findByRole("dialog");
    expect(within(corruptDialog).getByRole("alert")).toHaveTextContent(
      "Die Datei enthält keinen MOCEF-Maschinenblock. Bitte verwende eine unveränderte MOCEF-Markdown-Datei.",
    );
    expect(corruptDialog).toHaveAttribute("data-import-status", "invalid");
    expect(corruptDialog).toHaveAttribute("data-import-kind", "unknown");
    expect(corruptDialog.querySelector("[data-import-action]")).toBeNull();
    expect(within(corruptDialog).getByRole("button", { name: "Abbrechen" })).toBeInTheDocument();
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(screen.queryByText(/No Maschinendaten section/)).toBeNull();

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    try {
      chooseFile(input, {
        name: "leer.md",
        type: "text/markdown",
        size: 0,
        text: async () => "",
      } as unknown as File);
      await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Die ausgewählte Datei ist leer."));
      // Two-stage selection: neither the corrupt nor the empty file prompts
      // or replaces the import input on selection alone.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    } finally {
      confirmSpy.mockRestore();
    }

    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
      target: { value: "## Maschinendaten\n\n```json\n{bad\n```" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Der MOCEF-Maschinenblock enthält ungültiges JSON."));
  });

  it("performs export → preview → apply locally in the UI without network calls", async () => {
    const fetchSpy = vi.fn(() => { throw new Error("network should not be used"); });
    vi.stubGlobal("fetch", fetchSpy);
    const app = syntheticApplication();
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderWorkspace(repository, [app]);

    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Synthetic Job" }));
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    await waitFor(() => expect(createdBlobs).toHaveLength(1));
    const exported = parseMocefMarkdown(await createdBlobs[0].text());
    expect(exported.kind).toBe("portfolio");
    const snapshot = (exported.document as MocefApplicationDocument).snapshot[0];
    expect(snapshot.applicationId).toBe(app.localId);
    expect(snapshot.job.title).toBe("Synthetic Job");

    const updateDocument = changesDocument([{
      operationId: "ui-roundtrip-update",
      op: "update",
      target: { storage: "session", id: snapshot.applicationId },
      expectedVersion: snapshot.version,
      changes: { notes: "Roundtrip note from UI" },
    }]);
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
      target: { value: serializeApplicationDocument(updateDocument) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    expect(await screen.findByText(/Update: 1/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."));
    fireEvent.click(screen.getByRole("button", { name: "Bestätigten Import anwenden" }));

    expect(await screen.findByText("Der Import wurde atomar im Session-Repository angewendet.")).toBeInTheDocument();
    const stored = await repository.list();
    expect(stored.items[0].notes).toBe("Roundtrip note from UI");
    expect(stored.items[0].version).toBe(app.version + 1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
