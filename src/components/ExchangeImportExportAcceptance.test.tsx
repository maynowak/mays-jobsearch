import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { CareerContextExchange } from "./CareerContextExchange";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { buildConflictReport, buildPortfolioFiles, buildTemplate } from "../lib/mocef/export";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import type { MocefApplicationDocument } from "../lib/mocef/types";
import { exportCareerContextMarkdown } from "../lib/career/contextExchange";
import { createCareerContext } from "../lib/career/knowledge";

// JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F: owner acceptance — every supported file
// this system exports must be routed to the right import procedure in the UI,
// strictly through the two-stage dialog. Portfolio, template, conflict and
// career-context fixtures come from the production export functions. There is
// no dedicated changes exporter, so the changes document is synthetic and
// manually built; it references a real application ID/version and is validated
// by the production parser/serializer.

function realApplication(localId = "acceptance-local-1"): SessionApplicationV1 {
  return createSessionApplication({
    localId,
    now: "2026-12-08T09:00:00Z",
    job: {
      jobId: `acceptance-job-${localId}`,
      title: "Acceptance Job",
      companyName: "Acceptance GmbH",
      location: ["Berlin"],
      source: ["manual"],
      jobOrigin: "manual",
    },
    coverLetter: "Acceptance cover letter draft",
  });
}

function markdownFile(name: string, text: string): File {
  return {
    name,
    type: "text/markdown",
    size: text.length,
    text: async () => text,
  } as unknown as File;
}

function chooseFile(input: HTMLInputElement, file: File): void {
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  fireEvent.change(input);
}

function renderMocef(
  repository: ReturnType<typeof createSessionApplicationRepository>,
  applications: SessionApplicationV1[],
) {
  return render(
    <LangProvider>
      <MocefExchangeWorkspace repository={repository} applications={applications} storageMode="session" />
    </LangProvider>,
  );
}

function openImportTab(): void {
  fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
  fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
}

function mocefInput(): HTMLInputElement {
  return screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement;
}

describe("01F acceptance — self-exported files map to the right import procedure in the UI", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("routes a portfolio export to the read-only comparison without any apply path", async () => {
    const app = realApplication();
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderMocef(repository, [app]);
    openImportTab();

    const [portfolio] = buildPortfolioFiles([app], "session", "full_authorized");
    chooseFile(mocefInput(), markdownFile(portfolio.fileName, portfolio.markdown));

    // Two-stage: the dialog identifies the content; raw Markdown stays collapsed.
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-kind", "portfolio");
    expect(dialog).toHaveAttribute("data-import-target", "mocef");
    const raw = dialog.querySelector("details.exchange-import-dialog__raw") as HTMLDetailsElement;
    expect(raw.open).toBe(false);

    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));

    // The procedure is a read-only comparison — never an apply or write path.
    const section = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(
      within(section).getByText("Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen."),
    ).toBeInTheDocument();
    expect(within(section).getByText(/Portfolio-Snapshots sind schreibgeschützt/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(screen.queryByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen.")).toBeNull();

    const stored = await repository.list();
    expect(stored.items).toHaveLength(1);
    expect(stored.items[0].version).toBe(app.version);
    expect(stored.items[0].notes).toBe(app.notes);
  });

  it("routes a synthetic changes document for a stored application to the preview and applies only after explicit confirmation", async () => {
    const app = realApplication();
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderMocef(repository, [app]);
    openImportTab();

    // Synthetic changes document: no dedicated changes exporter exists, so it
    // is built manually with the stored application's real ID and version and
    // serialized/validated through the production functions.
    const changes: MocefApplicationDocument = {
      format: "mays.application-exchange",
      schemaVersion: 1,
      kind: "changes",
      documentId: "acceptance-changes",
      generatedAt: "2026-12-08T11:00:00Z",
      language: "de",
      producer: { kind: "human" },
      exportScope: "changes_only",
      snapshot: [],
      operations: [
        {
          operationId: "acceptance-update-op",
          op: "update",
          target: { storage: "session", id: app.localId },
          expectedVersion: app.version,
          changes: { notes: "Acceptance controlled update" },
        },
      ],
      extensions: {},
    };
    chooseFile(mocefInput(), markdownFile("update.md", serializeApplicationDocument(changes)));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-kind", "changes");
    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));

    expect(await screen.findByText(/Update: 1/)).toBeInTheDocument();
    // Controlled takeover: the apply path stays blocked until the explicit
    // confirmation, and a blocked apply writes nothing.
    const apply = screen.getByRole("button", { name: "Bestätigten Import anwenden" });
    expect(apply).toBeDisabled();
    let stored = await repository.list();
    expect(stored.items[0].version).toBe(app.version);

    fireEvent.click(screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."));
    expect(screen.getByRole("button", { name: "Bestätigten Import anwenden" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Bestätigten Import anwenden" }));

    expect(await screen.findByText("Der Import wurde atomar im Session-Repository angewendet.")).toBeInTheDocument();
    stored = await repository.list();
    expect(stored.items[0].version).toBe(app.version + 1);
    expect(stored.items[0].notes).toBe("Acceptance controlled update");
  });

  it("routes the authoring template to the template hint without preview or apply", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const view = renderMocef(repository, []);
    openImportTab();

    const file = buildTemplate("de");
    chooseFile(mocefInput(), markdownFile(file.fileName, file.markdown));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-kind", "template");
    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/MOCEF-Autorenvorlage/);
    expect(view.container.querySelector(".mocef-preview")).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect((await repository.list()).items).toHaveLength(0);
  });

  it("routes the conflict report to the read-only view without apply", async () => {
    const app = realApplication();
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderMocef(repository, [app]);
    openImportTab();

    const report = buildConflictReport({
      storage: "session",
      targetId: app.localId,
      expectedVersion: 2,
      actualVersion: 1,
      operationId: "acceptance-op-1",
      safeReason: "Import blocked (version_conflict)",
    });
    chooseFile(mocefInput(), markdownFile(report.fileName, report.markdown));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-kind", "conflict");
    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));

    const section = await screen.findByRole("region", { name: "MOCEF-Konfliktbericht" });
    expect(within(section).getByText(/schreibgeschützter Konfliktbericht/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();

    const stored = await repository.list();
    expect(stored.items[0].version).toBe(app.version);
  });

  it("offers the career target for a career export in the MOCEF area and overwrites nothing without a handoff", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    renderMocef(repository, []);
    openImportTab();

    const career = exportCareerContextMarkdown(
      createCareerContext({ documentId: "acceptance-career", language: "de", asOf: "2026-12-08" }),
      { includeLocator: false },
    );
    chooseFile(mocefInput(), markdownFile("career-context.md", career));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-kind", "career-context");
    expect(dialog).toHaveAttribute("data-import-target", "career-context");
    fireEvent.click(within(dialog).getByRole("button", { name: "Karriere-Kontext öffnen" }));

    // Without an onOpenExternalImport callback the workspace only explains the
    // handoff — the MOCEF input is never overwritten and nothing is applied.
    expect(await screen.findByRole("alert")).toHaveTextContent(/Karriere-Kontext-Daten/);
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(screen.queryByText(/Neu:|Update:/)).toBeNull();
    expect((await repository.list()).items).toHaveLength(0);
  });

  it("routes a career export to the context preview and keeps apply behind explicit confirmation", async () => {
    const base = createCareerContext({ documentId: "acceptance-career-ui", language: "de", asOf: "2026-12-08" });
    const onApply = vi.fn();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} onApply={onApply} />
      </LangProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Arbeitsbereich öffnen" }));

    const career = exportCareerContextMarkdown(base, { includeLocator: false });
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    chooseFile(input, markdownFile("career-context.md", career));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-kind", "career-context");
    fireEvent.click(within(dialog).getByRole("button", { name: "Im Karriere-Kontext prüfen" }));

    // Kontextvorschau without any automatic application.
    expect(await screen.findByRole("heading", { name: "Vorschau" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Import übernehmen" })).toBeDisabled();
    expect(screen.queryByText(/Import übernommen/)).toBeNull();
    expect(onApply).not.toHaveBeenCalled();

    // Apply only after the explicit confirmation checkbox + apply click.
    fireEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("button", { name: "Import übernehmen" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Import übernehmen" }));
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Import übernommen/)).toBeInTheDocument();
  });

  it("opens an invalid dialog with role=alert and offers no action for unrecognized content", async () => {
    const base = createCareerContext({ documentId: "acceptance-career-invalid", language: "de", asOf: "2026-12-08" });
    const onApply = vi.fn();
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} onApply={onApply} />
      </LangProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Arbeitsbereich öffnen" }));
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    chooseFile(input, markdownFile("broken.md", "Das ist keine unterstützte Exportdatei."));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-status", "invalid");
    expect(dialog).toHaveAttribute("data-import-kind", "unknown");
    expect(dialog).toHaveAttribute("data-import-target", "unknown");
    expect(dialog.querySelector("[data-import-action]")).toBeNull();
    expect(within(dialog).queryByRole("button", { name: /öffnen|prüfen/ })).toBeNull();
    expect(within(dialog).getByRole("alert")).toHaveTextContent(/Erwartet wird genau ein JSON-Block/);
    expect(within(dialog).getByText(/kann keinem Zielbereich zugeordnet werden/)).toBeInTheDocument();
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("");
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
    expect(onApply).not.toHaveBeenCalled();
  });

  it("offers the MOCEF target for a MOCEF export in the career area and keeps the draft without a handoff", async () => {
    const base = createCareerContext({ documentId: "acceptance-career-draft", language: "de", asOf: "2026-12-08" });
    render(
      <LangProvider>
        <CareerContextExchange baseContext={base} />
      </LangProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Arbeitsbereich öffnen" }));
    const textarea = screen.getByLabelText("Markdown-Import") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "Eigener Karriere-Entwurf" } });

    const [portfolio] = buildPortfolioFiles([realApplication("career-side-export")], "session", "full_authorized");
    const input = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    chooseFile(input, markdownFile(portfolio.fileName, portfolio.markdown));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-import-target", "mocef");
    const action = within(dialog).getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" });
    fireEvent.click(action);

    // Without an onOpenExternalImport callback nothing is applied and the
    // unsaved career draft stays exactly as it was.
    expect(await screen.findByRole("alert")).toHaveTextContent(/MOCEF-Bewerbungsdaten/);
    expect(screen.getByLabelText("Markdown-Import")).toHaveValue("Eigener Karriere-Entwurf");
    expect(screen.queryByRole("heading", { name: "Vorschau" })).toBeNull();
    expect(screen.queryByText(/Import übernommen/)).toBeNull();
  });
});
