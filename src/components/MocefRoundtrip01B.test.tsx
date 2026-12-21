import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { CareerContextExchange } from "./CareerContextExchange";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { createCareerContext } from "../lib/career/knowledge";
import { exportCareerContextMarkdown } from "../lib/career/contextExchange";
import { buildPortfolioFiles, buildTemplate } from "../lib/mocef/export";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import type { MocefApplicationDocument } from "../lib/mocef/types";

function app(index: number, overrides: Partial<SessionApplicationV1> = {}): SessionApplicationV1 {
  const base = createSessionApplication({
    localId: `roundtrip-local-${index}`,
    now: "2026-12-07T09:00:00Z",
    job: {
      jobId: `manual:roundtrip-job-${index}`,
      title: `Roundtrip Job ${index}`,
      companyName: `Roundtrip Company ${index}`,
      location: ["Darmstadt"],
      source: ["manual"],
      jobOrigin: "manual",
    },
    coverLetter: `Synthetic letter ${index}`,
    applicationDate: "2026-12-17",
  });
  return {
    ...base,
    applicationDate: "2026-12-17",
    applicationChannel: "portal",
    notes: `Synthetic note ${index}`,
    ...overrides,
  };
}

function renderWorkspace(
  repository: ReturnType<typeof createSessionApplicationRepository>,
  applications: SessionApplicationV1[],
  storageMode: "session" | "remote" = "session",
) {
  return render(
    <LangProvider>
      <MocefExchangeWorkspace
        repository={repository}
        applications={applications}
        storageMode={storageMode}
      />
    </LangProvider>,
  );
}

function openImportTab(): void {
  fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
  fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
}

function previewMarkdown(markdown: string): void {
  fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), { target: { value: markdown } });
  fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
}

let blobs: Blob[] = [];
let clickSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  blobs = [];
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn((blob: Blob) => {
      blobs.push(blob);
      return `blob:test-${blobs.length}`;
    }),
  });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
  clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  localStorage.removeItem("mj-lang");
  window.history.replaceState({}, "", "/");
  clickSpy.mockRestore();
  vi.unstubAllGlobals();
});

describe("01B A01 — export error handling for invalid stored application dates", () => {
  it("shows an accessible export alert, emits nothing and keeps template export working", async () => {
    const invalid = app(1, { applicationDate: "2026-02-30" } as Partial<SessionApplicationV1>);
    const repository = createSessionApplicationRepository({ initial: [invalid] });
    renderWorkspace(repository, [invalid]);
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Roundtrip Job 1" }));

    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Der Export wurde gestoppt: Eine Bewerbung enthält ein ungültiges Bewerbungsdatum.",
    );
    expect(blobs).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Kompakte Übersicht exportieren" }));
    expect(screen.getByRole("alert")).toHaveTextContent("ungültiges Bewerbungsdatum");
    expect(blobs).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Vollständigen berechtigten Bestand exportieren" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("ungültiges Bewerbungsdatum"));
    expect(blobs).toHaveLength(0);

    // Templates remain downloadable and clear the previous export error.
    fireEvent.click(screen.getByRole("button", { name: "KI-Vorlage herunterladen" }));
    await waitFor(() => expect(blobs).toHaveLength(1));
    expect(screen.queryByRole("alert")).toBeNull();
    const exportStatus = document.querySelector("[data-export-status]") as HTMLElement;
    expect(exportStatus).not.toBeNull();
    expect(within(exportStatus).getByRole("status")).toHaveTextContent("Export abgeschlossen");
    const stored = await repository.list();
    expect(stored.items[0].applicationDate).toBe("2026-02-30");
  });
});

describe("01B A02–A04 — read-only portfolio roundtrip in the MOCEF workspace", () => {
  it("shows the exact unchanged read-only outcome for its own export without apply controls or writes", async () => {
    const applications = [app(1), app(2)];
    const repository = createSessionApplicationRepository({ initial: applications });
    const base = repository;
    const updateSpy = vi.fn();
    const observedRepository = { ...base, update: updateSpy };
    renderWorkspace(observedRepository, applications);
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Roundtrip Job 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    await waitFor(() => expect(blobs).toHaveLength(1));
    const exportedMarkdown = await blobs[0].text();

    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    previewMarkdown(exportedMarkdown);

    const region = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(within(region).getByRole("status")).toHaveTextContent(
      "Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen.",
    );
    expect(within(region).getByText(/Portfolio-Snapshots sind schreibgeschützt/)).toBeInTheDocument();
    expect(within(region).getByText(/Fehlende oder nicht exportierte Felder sind keine Löschanweisungen/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(updateSpy).not.toHaveBeenCalled();
    const stored = await repository.list();
    expect(stored.items).toHaveLength(2);
    expect(stored.items[0].version).toBe(1);
  });

  it("shows a read-only diff for changed fields instead of a false unchanged confirmation", async () => {
    const original = app(1);
    const exportedFiles = buildPortfolioFiles([original], "session", "selected_fields", { includeNotes: true });
    const modified = app(1, {
      notes: "Changed after export",
      job: { ...original.job, title: "Changed Title" },
    });
    const repository = createSessionApplicationRepository({ initial: [modified] });
    const updateSpy = vi.fn();
    renderWorkspace({ ...repository, update: updateSpy }, [modified]);
    openImportTab();
    previewMarkdown(exportedFiles[0].markdown);

    const region = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    await waitFor(() => expect(within(region).getByText(/Unterschiede \(1\)/)).toBeInTheDocument());
    expect(within(region).getByText(/geänderte Felder: job\.title, notes/)).toBeInTheDocument();
    expect(within(region).queryByText(
      "Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen.",
    )).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it("reports storage mismatch, unknown storage and full_authorized incompleteness read-only", async () => {
    const first = app(1);
    const second = app(2);
    const risMarkdown = buildPortfolioFiles([first], "ris", "selected_fields", {})[0].markdown;
    const repository = createSessionApplicationRepository({ initial: [first, second] });
    renderWorkspace(repository, [first, second]);
    openImportTab();

    previewMarkdown(risMarkdown);
    let region = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(within(region).getByText(/Speicherkonflikt: Der Export zielt auf ris/)).toBeInTheDocument();
    expect(within(region).queryByRole("status")).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();

    const fullMarkdown = buildPortfolioFiles([first], "session", "full_authorized", {})[0].markdown;
    previewMarkdown(fullMarkdown);
    region = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(within(region).getByText(/Roundtrip Job 2 \(roundtrip-local-2\): im Repository vorhanden, fehlt aber im full_authorized-Export/)).toBeInTheDocument();
    expect(within(region).queryByRole("status")).toBeNull();

    // Synthetic example exports carry no storage metadata: never falsely unchanged.
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    fireEvent.click(screen.getByRole("button", { name: "Synthetisches Beispiel herunterladen" }));
    await waitFor(() => expect(blobs).toHaveLength(1));
    const syntheticMarkdown = await blobs[0].text();
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    previewMarkdown(syntheticMarkdown);
    region = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(within(region).getByText(/keine gültigen Speicher-Metadaten/)).toBeInTheDocument();
    expect(within(region).queryByRole("status")).toBeNull();
    expect(within(region).getByText(/nicht gefunden/)).toBeInTheDocument();
  });

  it("handles omitted optional fields and selected_fields subsets without false differences", async () => {
    const first = app(1, { contact: { name: "Contact 1" }, followUp: { dueOn: "2026-12-20", status: "open" } });
    const second = app(2);
    const summaryMarkdown = buildPortfolioFiles([first], "session", "selected_fields", { summaryOnly: true })[0].markdown;
    const repository = createSessionApplicationRepository({ initial: [first, second] });
    renderWorkspace(repository, [first, second]);
    openImportTab();
    previewMarkdown(summaryMarkdown);

    const region = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(within(region).getByRole("status")).toHaveTextContent(
      "Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen.",
    );
    expect(within(region).getByText(/Umfang selected_fields: Nicht exportierte Bewerbungen sind keine Löschungen/)).toBeInTheDocument();
    const omitted = within(region).getByText(/Nicht exportierte optionale Gruppen \(keine Löschung\):/);
    expect(omitted).toHaveTextContent("Kontaktdaten");
    expect(omitted).toHaveTextContent("Freitextnotizen");
    expect(omitted).toHaveTextContent("Anschreiben");
    expect(omitted).toHaveTextContent("CV-Referenz");
    expect(omitted).toHaveTextContent("Gehaltsvorstellung und -angebot");
    expect(omitted).toHaveTextContent("Wiedervorlage");
    expect(omitted).toHaveTextContent("Verlauf und Statusverlauf");
  });

  it("discloses multipart part coverage separately without changing the exact unchanged message", async () => {
    const first = app(1);
    const files = buildPortfolioFiles([first], "session", "full_authorized", {});
    const multipartDocument: MocefApplicationDocument = {
      ...files[0].document,
      extensions: {
        "mays.exchange": { group: "multipart-group", part: 1, totalParts: 2, storage: "session" },
      },
    };
    const repository = createSessionApplicationRepository({ initial: [first] });
    renderWorkspace(repository, [first]);
    openImportTab();
    previewMarkdown(serializeApplicationDocument(multipartDocument));

    const region = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(within(region).getByRole("status")).toHaveTextContent(
      "Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen.",
    );
    expect(within(region).getByText("Teil 1 von 2: andere Teile werden nicht als fehlend gewertet.")).toBeInTheDocument();
    expect(within(region).getByText(/Nicht exportierte optionale Gruppen \(keine Löschung\):/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
  });
});

describe("01B B04/B05 — targeted format hints and parse error classification in both workspaces", () => {
  it("shows targeted template and career-context hints and specific schema/kind errors", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    renderWorkspace(repository, []);
    openImportTab();

    previewMarkdown(buildTemplate("de").markdown);
    expect(await screen.findByRole("alert")).toHaveTextContent("Diese Datei ist eine MOCEF-Autorenvorlage.");
    expect(screen.getByRole("alert")).not.toHaveTextContent("Nur ein MOCEF-Changes-Dokument");
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();

    const careerRuntime = exportCareerContextMarkdown(
      createCareerContext({ documentId: "runtime-career", language: "de", asOf: "2026-12-08" }),
    );
    previewMarkdown(careerRuntime);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Diese Datei enthält Karriere-Kontext-Daten. Bitte verwende „Karriere-Kontext austauschen“.",
    );
    expect(screen.getByRole("alert")).not.toHaveTextContent("MOCEF-Maschinenblock. Bitte verwende eine unveränderte");

    const careerExample = readFileSync(
      resolve(process.cwd(), "docs/architecture/career-intelligence/examples/08-personal-career-context.md"),
      "utf8",
    );
    previewMarkdown(careerExample);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Diese Datei enthält Karriere-Kontext-Daten. Bitte verwende „Karriere-Kontext austauschen“.",
    );

    const unsupported = "## Maschinendaten\n\n```json\n{\"format\":\"mays.application-exchange\",\"schemaVersion\":2}\n```\n";
    previewMarkdown(unsupported);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Das MOCEF-Format oder die Schema-Version wird nicht unterstützt.",
    );

    const invalidSchema = "## Maschinendaten\n\n```json\n{\"format\":\"mays.application-exchange\",\"schemaVersion\":1,\"kind\":\"changes\",\"documentId\":\"x\",\"generatedAt\":\"2026-12-08T10:00:00Z\",\"exportScope\":\"changes_only\",\"snapshot\":[],\"operations\":[],\"extensions\":{}}\n```\n";
    previewMarkdown(invalidSchema);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Das MOCEF-Dokument entspricht nicht dem v1-Schema.",
    );
    expect(screen.getByRole("alert")).not.toHaveTextContent("Markdown oder MOCEF-Maschinenblock ist ungültig.");

    const invalidKind = "## Maschinendaten\n\n```json\n{\"format\":\"mays.application-exchange\",\"schemaVersion\":1,\"kind\":\"weird\"}\n```\n";
    previewMarkdown(invalidKind);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Der MOCEF-Dokumenttyp wird in diesem Arbeitsbereich nicht unterstützt.",
    );
  });

  it("does not mislabel a MOCEF schema error as Career Context when notes mention mays.career-context", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    renderWorkspace(repository, []);
    openImportTab();
    const mentionMarkdown = `## Maschinendaten\n\n\`\`\`json\n${JSON.stringify({
      format: "mays.application-exchange",
      schemaVersion: 1,
      kind: "changes",
      documentId: "notes-mention",
      generatedAt: "2026-12-08T10:00:00Z",
      language: "de",
      exportScope: "changes_only",
      snapshot: [],
      operations: [{
        operationId: "create-mention",
        op: "create",
        input: {
          job: {
            jobId: "manual:mention",
            title: "Mention Job",
            companyName: "Mention Company",
            location: ["Berlin"],
            source: ["manual"],
            jobOrigin: "manual",
          },
          notes: "Hinweis: mays.career-context ist hier nur Text.",
          applicationChannel: "invalid-channel",
        },
      }],
      extensions: {},
    }, null, 2)}\n\`\`\`\n`;
    previewMarkdown(mentionMarkdown);
    const schemaAlert = await screen.findByRole("alert");
    expect(schemaAlert).toHaveTextContent("Das MOCEF-Dokument entspricht nicht dem v1-Schema.");
    expect(schemaAlert).not.toHaveTextContent("Karriere-Kontext-Daten");
    expect(schemaAlert).not.toHaveTextContent("Karriere-Kontext austauschen");

    // A genuine runtime Career Context export (actual format key, no
    // ## Maschinendaten) still receives the targeted career hint.
    previewMarkdown(exportCareerContextMarkdown(
      createCareerContext({ documentId: "runtime-career-format-key", language: "de", asOf: "2026-12-08" }),
    ));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Diese Datei enthält Karriere-Kontext-Daten. Bitte verwende „Karriere-Kontext austauschen“.",
    );
  });

  it("shows one targeted MOCEF hint in Career Context and keeps both workspaces isolated with distinct labels/IDs", async () => {
    const workspaceApp = app(1);
    const repository = createSessionApplicationRepository({ initial: [workspaceApp] });
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[workspaceApp]} storageMode="session" />
        <CareerContextExchange
          baseContext={createCareerContext({ documentId: "isolation-career", language: "de", asOf: "2026-12-08" })}
        />
      </LangProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("button", { name: "Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));

    const mocefInput = screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement;
    const careerInput = screen.getByLabelText("Karriere-Kontext-Markdown-Datei") as HTMLInputElement;
    expect(mocefInput.id).toBe("mocef-import-markdown-file");
    expect(careerInput.id).toBe("career-context-markdown-file");
    expect(mocefInput.id).not.toBe(careerInput.id);
    const mocefChoose = screen.getByRole("button", { name: "MOCEF-Bewerbungsdatei auswählen" });
    const careerChoose = screen.getByRole("button", { name: "Karriere-Kontext-Datei auswählen" });
    expect(mocefChoose).not.toBe(careerChoose);
    expect(mocefChoose.closest(".mocef-workspace")).not.toBeNull();
    expect(careerChoose.closest(".career-context-exchange")).not.toBeNull();

    // Feed a MOCEF export into Career Context: targeted hint only, no MOCEF state/data transfer.
    const mocefMarkdown = buildPortfolioFiles([workspaceApp], "session", "selected_fields", {})[0].markdown;
    const careerTextarea = screen.getByLabelText("Markdown-Import");
    fireEvent.change(careerTextarea, { target: { value: mocefMarkdown } });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau erstellen" }));
    const careerAlert = screen.getByRole("alert");
    expect(careerAlert).toHaveTextContent(
      "Diese Datei enthält MOCEF-Bewerbungsdaten. Bitte verwende den MOCEF-Bewerbungsaustausch.",
    );
    expect(careerAlert).not.toHaveTextContent("Der Import wurde durch die Validierung abgelehnt.");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(screen.queryByText(/Neu:/)).toBeNull();
  });

  it("uses unique English labels for both file choosers", () => {
    localStorage.setItem("mj-lang", "en");
    const repository = createSessionApplicationRepository({ initial: [] });
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
        <CareerContextExchange
          baseContext={createCareerContext({ documentId: "labels-en", language: "en", asOf: "2026-12-08" })}
        />
      </LangProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open MOCEF workspace" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import preview" }));
    fireEvent.click(screen.getByRole("button", { name: "Open workspace" }));
    expect(screen.getByRole("button", { name: "Choose MOCEF application file" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose career-context file" })).toBeInTheDocument();
    expect(screen.getByLabelText("MOCEF Markdown file")).toHaveAttribute("id", "mocef-import-markdown-file");
    expect(screen.getByLabelText("Career context Markdown file")).toHaveAttribute("id", "career-context-markdown-file");
  });

  it("rejects a malformed legacy portfolio date at the parser boundary (strict validation retained)", () => {
    const document: MocefApplicationDocument = {
      format: "mays.application-exchange",
      schemaVersion: 1,
      kind: "portfolio",
      documentId: "legacy-date",
      generatedAt: "2026-12-08T10:00:00Z",
      language: "de",
      exportScope: "selected_fields",
      snapshot: [{
        applicationId: "legacy-app",
        version: 1,
        job: {
          jobId: "manual:legacy",
          title: "Legacy Job",
          companyName: "Legacy Company",
          location: ["Berlin"],
          source: ["manual"],
          jobOrigin: "manual",
        },
        status: "draft",
        applicationDate: "2026-12-17",
      }],
      operations: [],
      extensions: {},
    };
    const repository = createSessionApplicationRepository({ initial: [] });
    renderWorkspace(repository, []);
    openImportTab();
    previewMarkdown(serializeApplicationDocument(document));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Das MOCEF-Dokument entspricht nicht dem v1-Schema.",
    );
    expect(screen.queryByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" })).toBeNull();
  });
});
