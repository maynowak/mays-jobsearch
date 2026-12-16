import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { beginNewApplicationSession, createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { buildPortfolioFiles, collectAllApplications, type MocefExportSelection } from "../lib/mocef/export";
import { parseMocefMarkdown, validateApplicationDocument } from "../lib/mocef/parser";
import { applyMocefImport, previewMocefImport } from "../lib/mocef/preview";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import { MOCEF_SCHEMA_VERSION, MocefError, type MocefApplicationDocument } from "../lib/mocef/types";

const OPTIONAL_LABELS = [
  "Kontaktdaten",
  "Freitextnotizen",
  "Anschreiben",
  "Verlauf und Statusverlauf",
  "CV-Referenz (keine PDF- oder CV-Rohdaten)",
  "Gehaltsvorstellung und -angebot",
];

const ALL_SELECTION: MocefExportSelection = {
  includeContact: true,
  includeNotes: true,
  includeCoverLetters: true,
  includeHistory: true,
  includeCvReference: true,
  includeSalary: true,
};

const SELECTED_INDEXES = [1, 3, 4, 6, 8, 10] as const;

function pad(index: number): string {
  return String(index).padStart(2, "0");
}

function syntheticApplication(index: number): SessionApplicationV1 {
  const marker = pad(index);
  const jobId = `manual:synthetic-job-${marker}`;
  const base = createSessionApplication({
    localId: `synthetic-app-${marker}`,
    now: "2026-12-07T09:00:00Z",
    job: {
      jobId,
      title: `Synthetic Job ${marker}`,
      companyName: `Synthetic Company ${marker}`,
      location: ["Darmstadt"],
      source: ["manual"],
      jobOrigin: "manual",
    },
    coverLetter: `Synthetic letter ${marker}`,
    cvReference: {
      cvId: `cv-${marker}`,
      documentId: `doc-${marker}`,
      label: `Synthetic CV ${marker}`,
      cvSource: "uploaded",
    },
  });
  return {
    ...base,
    applicationDate: `2026-12-${marker}T09:30:00Z`,
    applicationChannel: "portal",
    contact: {
      name: `Synthetic Contact ${marker}`,
      email: `contact-${marker}@example.test`,
      phone: `+49 000 000 ${marker}`,
    },
    notes: `Synthetic note ${marker}`,
    salary: {
      expectation: { amount: 60000 + index, currency: "EUR", period: "year" },
      offer: { amount: 65000 + index, currency: "EUR", period: "year" },
    },
    followUp: { dueOn: "2026-12-28", status: "open", note: `Synthetic follow-up note ${marker}` },
    history: [
      { kind: "feedback", id: `hist-${marker}`, at: "2026-12-07T11:00:00Z", text: `Synthetic feedback ${marker}` },
    ],
    documents: {
      ...base.documents,
      coverLetterVersions: [
        {
          versionId: `clv-${marker}`,
          jobId,
          createdAt: "2026-12-07T09:05:00Z",
          content: `Synthetic version ${marker}`,
          source: "manual",
          language: "de",
        },
      ],
      documentStatus: "draft",
    },
  };
}

function syntheticApplications(count = 10): SessionApplicationV1[] {
  return Array.from({ length: count }, (_, position) => syntheticApplication(position + 1));
}

function selectApplications(indexes: readonly number[]): void {
  for (const index of indexes) {
    fireEvent.click(screen.getByRole("checkbox", { name: `Synthetic Job ${pad(index)}` }));
  }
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

function openWorkspace(): void {
  fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
}

function snapshotIds(document: MocefApplicationDocument): string[] {
  return document.snapshot.map((entry) => entry.applicationId).sort();
}

interface ParsedExport {
  markdown: string;
  document: MocefApplicationDocument;
  machineJson: unknown;
}

async function parseBlob(blob: Blob): Promise<ParsedExport> {
  const markdown = await blob.text();
  const parsed = parseMocefMarkdown(markdown);
  expect(parsed.kind).toBe("portfolio");
  const machineJson: unknown = JSON.parse(parsed.machineText);
  validateApplicationDocument(machineJson);
  return { markdown, document: parsed.document as MocefApplicationDocument, machineJson };
}

let blobs: Blob[] = [];
let clickSpy: ReturnType<typeof vi.spyOn>;

async function exportAndParse(buttonName: string): Promise<ParsedExport> {
  const before = blobs.length;
  fireEvent.click(screen.getByRole("button", { name: buttonName }));
  await waitFor(() => expect(blobs.length).toBeGreaterThan(before));
  expect(blobs.length).toBe(before + 1);
  return parseBlob(blobs[blobs.length - 1]);
}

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
  clickSpy.mockRestore();
  window.history.replaceState({}, "", "/");
  vi.unstubAllGlobals();
});

describe("MOCEF export selection vs full export and optional data defaults (UX-15/UX-16, E01–E12)", () => {
  it("E01–E04, E09, E12: selection export contains exactly the 6 selected of 10; full export contains all 10; labels and workspace/tab switches keep scope", async () => {
    const applications = syntheticApplications(10);
    const repository = createSessionApplicationRepository({ initial: applications });
    renderWorkspace(repository, applications);
    openWorkspace();

    // E04: no selection -> selection export is disabled and does not fall back to all.
    const selectedButton = screen.getByRole("button", { name: "Auswahl exportieren" });
    expect(selectedButton).toBeDisabled();
    fireEvent.click(selectedButton);
    expect(blobs).toHaveLength(0);

    // E01: 10 synthetic applications, 6 selected.
    selectApplications(SELECTED_INDEXES);
    const selectedIds = SELECTED_INDEXES.map((index) => `synthetic-app-${pad(index)}`).sort();
    expect(screen.getByRole("checkbox", { name: "Synthetic Job 01" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Synthetic Job 02" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Synthetic Job 10" })).toBeChecked();

    // UI distinguishes the actions by label and documents both scopes.
    expect(screen.getByRole("button", { name: "Auswahl exportieren" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Vollständigen berechtigten Bestand exportieren" })).toBeInTheDocument();
    expect(screen.getByText(/Auswahl exportieren \(selected_fields\)/)).toBeInTheDocument();
    expect(screen.getByText(/Vollständigen berechtigten Bestand exportieren \(full_authorized\)/)).toBeInTheDocument();

    // E02 + E09: parsed selected export contains exactly the 6 selected applicationIds.
    const selected = await exportAndParse("Auswahl exportieren");
    expect(selected.document.exportScope).toBe("selected_fields");
    expect(selected.document.kind).toBe("portfolio");
    expect(selected.document.snapshot).toHaveLength(6);
    expect(snapshotIds(selected.document)).toEqual(selectedIds);
    for (const index of [2, 5, 7, 9]) {
      expect(selected.markdown).not.toContain(`Synthetic Job ${pad(index)}`);
    }

    // E03 + E09: explicit full authorized export contains all 10 (explains 6 checked vs 10 exported).
    const full = await exportAndParse("Vollständigen berechtigten Bestand exportieren");
    expect(full.document.exportScope).toBe("full_authorized");
    expect(full.document.snapshot).toHaveLength(10);
    expect(snapshotIds(full.document)).toEqual(applications.map((application) => application.localId).sort());
    expect(full.markdown).toContain("Synthetic Job 02");

    // E12: switching tab does not widen the selection scope.
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    expect(screen.getByRole("checkbox", { name: "Synthetic Job 01" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Synthetic Job 02" })).not.toBeChecked();
    const afterTabSwitch = await exportAndParse("Auswahl exportieren");
    expect(afterTabSwitch.document.exportScope).toBe("selected_fields");
    expect(afterTabSwitch.document.snapshot).toHaveLength(6);
    expect(snapshotIds(afterTabSwitch.document)).toEqual(selectedIds);

    // E12: closing and reopening the workspace keeps the selection but never widens scope.
    // UX-14 unified the workspace close action into "Zurück zu den Bewerbungen".
    fireEvent.click(screen.getByRole("button", { name: "Zurück zu den Bewerbungen" }));
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    expect(screen.getByRole("checkbox", { name: "Synthetic Job 01" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Synthetic Job 02" })).not.toBeChecked();
    const afterReopen = await exportAndParse("Auswahl exportieren");
    expect(afterReopen.document.snapshot).toHaveLength(6);
    expect(snapshotIds(afterReopen.document)).toEqual(selectedIds);
  });

  it("E05–E08, E16: fresh defaults exclude all optional data; one explicit opt-in exports only that category; unchecking excludes it again", async () => {
    const applications = syntheticApplications(10);
    const repository = createSessionApplicationRepository({ initial: applications });
    renderWorkspace(repository, applications);
    openWorkspace();

    // E05 + E06: fresh mount has all six optional categories unchecked.
    for (const label of OPTIONAL_LABELS) {
      expect((screen.getByLabelText(label) as HTMLInputElement).checked).toBe(false);
    }
    expect(screen.getByText(/Aktivierte optionale Kategorien: keine/)).toBeInTheDocument();

    selectApplications([1]);

    const privateMarkers = [
      "Synthetic Contact 01",
      "contact-01@example.test",
      "Synthetic note 01",
      "Synthetic letter 01",
      "Synthetic version 01",
      "cv-01",
      "Synthetic follow-up note 01",
      "Synthetic feedback 01",
      "60001",
      "65001",
    ];

    // E05: fresh export contains no optional category values.
    const fresh = await exportAndParse("Auswahl exportieren");
    const freshSnapshot = fresh.document.snapshot[0];
    expect(freshSnapshot.applicationId).toBe("synthetic-app-01");
    expect(freshSnapshot.contact).toBeUndefined();
    expect(freshSnapshot.notes).toBeUndefined();
    expect(freshSnapshot.documents).toBeUndefined();
    expect(freshSnapshot.salary).toBeUndefined();
    expect(freshSnapshot.statusHistory).toBeUndefined();
    expect(freshSnapshot.history).toBeUndefined();
    expect(freshSnapshot.followUp?.dueOn).toBe("2026-12-28");
    expect(freshSnapshot.followUp?.note).toBeUndefined();
    for (const marker of privateMarkers) {
      expect(fresh.markdown).not.toContain(marker);
    }
    expect(fresh.markdown).not.toContain("ownerId");

    // E07: explicitly enabling contact exports only contact (plus always-included fields).
    fireEvent.click(screen.getByLabelText("Kontaktdaten"));
    expect(screen.getByText(/Aktivierte optionale Kategorien: Kontaktdaten\./)).toBeInTheDocument();
    const contactOnly = await exportAndParse("Auswahl exportieren");
    const contactSnapshot = contactOnly.document.snapshot[0];
    expect(contactSnapshot.contact).toEqual(applications[0].contact);
    expect(contactSnapshot.notes).toBeUndefined();
    expect(contactSnapshot.documents).toBeUndefined();
    expect(contactSnapshot.salary).toBeUndefined();
    expect(contactSnapshot.statusHistory).toBeUndefined();
    expect(contactSnapshot.history).toBeUndefined();
    expect(contactSnapshot.followUp?.note).toBeUndefined();
    expect(contactOnly.markdown).toContain("Synthetic Contact 01");
    expect(contactOnly.markdown).not.toContain("Synthetic note 01");
    expect(contactOnly.markdown).not.toContain("Synthetic letter 01");
    expect(contactOnly.markdown).not.toContain("60001");

    // E08: disabling contact excludes it again.
    fireEvent.click(screen.getByLabelText("Kontaktdaten"));
    const contactDisabled = await exportAndParse("Auswahl exportieren");
    expect(contactDisabled.document.snapshot[0].contact).toBeUndefined();
    expect(contactDisabled.markdown).not.toContain("Synthetic Contact 01");

    // E06 + E07: salary stays off until explicitly ticked, then exports only salary.
    fireEvent.click(screen.getByLabelText("Gehaltsvorstellung und -angebot"));
    const salaryOnly = await exportAndParse("Auswahl exportieren");
    const salarySnapshot = salaryOnly.document.snapshot[0];
    expect(salarySnapshot.salary).toEqual(applications[0].salary);
    expect(salarySnapshot.contact).toBeUndefined();
    expect(salarySnapshot.notes).toBeUndefined();
    expect(salarySnapshot.documents).toBeUndefined();
    expect(salaryOnly.markdown).toContain("60001");
    expect(salaryOnly.markdown).not.toContain("Synthetic Contact 01");

    fireEvent.click(screen.getByLabelText("Gehaltsvorstellung und -angebot"));
    const salaryDisabled = await exportAndParse("Auswahl exportieren");
    expect(salaryDisabled.document.snapshot[0].salary).toBeUndefined();
    expect(salaryDisabled.markdown).not.toContain("60001");
  });

  it("E05/E16 regression: compact overview excludes optional data even when optional boxes are ticked", async () => {
    const applications = syntheticApplications(10);
    const repository = createSessionApplicationRepository({ initial: applications });
    renderWorkspace(repository, applications);
    openWorkspace();

    selectApplications([1]);
    for (const label of OPTIONAL_LABELS) {
      fireEvent.click(screen.getByLabelText(label));
    }

    const summary = await exportAndParse("Kompakte Übersicht exportieren");
    expect(summary.document.exportScope).toBe("selected_fields");
    expect(summary.document.snapshot).toHaveLength(1);
    const snapshot = summary.document.snapshot[0];
    expect(snapshot.contact).toBeUndefined();
    expect(snapshot.notes).toBeUndefined();
    expect(snapshot.documents).toBeUndefined();
    expect(snapshot.salary).toBeUndefined();
    expect(snapshot.statusHistory).toBeUndefined();
    expect(snapshot.history).toBeUndefined();
    expect(snapshot.followUp).toBeUndefined();
    for (const marker of [
      "Synthetic Contact 01",
      "contact-01@example.test",
      "Synthetic note 01",
      "Synthetic letter 01",
      "Synthetic version 01",
      "cv-01",
      "Synthetic follow-up note 01",
      "Synthetic feedback 01",
      "60001",
      "65001",
    ]) {
      expect(summary.markdown).not.toContain(marker);
    }

    // Direct library boundary: summaryOnly must win over every optional flag.
    const direct = buildPortfolioFiles([applications[0]], "session", "selected_fields", {
      ...ALL_SELECTION,
      summaryOnly: true,
    });
    const directSnapshot = direct[0].document.snapshot[0];
    expect(directSnapshot.contact).toBeUndefined();
    expect(directSnapshot.notes).toBeUndefined();
    expect(directSnapshot.documents).toBeUndefined();
    expect(directSnapshot.salary).toBeUndefined();
    expect(directSnapshot.statusHistory).toBeUndefined();
    expect(directSnapshot.history).toBeUndefined();
    expect(directSnapshot.followUp).toBeUndefined();
  });

  it("E09/E11: generated Markdown and JSON parse with schemaVersion 1 and preserve an import → export roundtrip", async () => {
    const jobId = "manual:roundtrip-job-01";
    const changes: MocefApplicationDocument = {
      format: "mays.application-exchange",
      schemaVersion: 1,
      kind: "changes",
      documentId: "synthetic-roundtrip-changes-01",
      generatedAt: "2026-12-08T10:00:00Z",
      language: "de",
      producer: { kind: "human", name: "synthetic" },
      exportScope: "changes_only",
      snapshot: [],
      operations: [
        {
          operationId: "roundtrip-create-01",
          op: "create",
          input: {
            job: {
              jobId,
              title: "Roundtrip Synthetic Job",
              companyName: "Roundtrip Synthetic Company",
              location: ["Berlin"],
              source: ["manual"],
              jobOrigin: "manual",
            },
            documents: {
              coverLetterDraft: "Synthetic roundtrip letter",
              coverLetterVersions: [
                {
                  versionId: "roundtrip-clv-01",
                  jobId,
                  createdAt: "2026-12-08T09:05:00Z",
                  content: "Synthetic roundtrip version",
                  source: "manual",
                  language: "de",
                },
              ],
              cvReference: {
                cvId: "roundtrip-cv-01",
                documentId: "roundtrip-doc-01",
                label: "Synthetic Roundtrip CV",
                cvSource: "uploaded",
              },
              documentStatus: "ready",
            },
            applicationDate: "2026-12-08T09:00:00Z",
            applicationChannel: "email",
            contact: { name: "Roundtrip Contact", email: "roundtrip@example.test", phone: "+49 000 111" },
            notes: "Synthetic roundtrip note",
            salary: { expectation: { amount: 61000, currency: "EUR", period: "year" } },
            followUp: { dueOn: "2026-12-20", status: "open", note: "Synthetic roundtrip follow-up" },
          },
        },
      ],
      extensions: {},
    };
    expect(changes.schemaVersion).toBe(MOCEF_SCHEMA_VERSION);

    const repository = createSessionApplicationRepository({
      initial: [],
      idFactory: () => "synthetic-created-01",
      now: () => "2026-12-08T10:00:00Z",
    });
    const preview = await previewMocefImport(changes, repository, "session");
    expect(preview.items[0].status).toBe("new");
    await applyMocefImport(changes, repository, "session", preview.fingerprint, true);
    const [created] = await collectAllApplications(repository);
    expect(created.localId).toBe("synthetic-created-01");

    const files = buildPortfolioFiles([created], "session", "full_authorized", ALL_SELECTION);
    expect(files).toHaveLength(1);
    const markdown = files[0].markdown;
    const parsed = parseMocefMarkdown(markdown);
    expect(parsed.kind).toBe("portfolio");
    const machineJson: unknown = JSON.parse(parsed.machineText);
    const validated = validateApplicationDocument(machineJson);
    expect(validated.schemaVersion).toBe(MOCEF_SCHEMA_VERSION);
    expect(validated.schemaVersion).toBe(1);
    expect(validated.format).toBe("mays.application-exchange");
    expect(validated.kind).toBe("portfolio");
    expect(validated.exportScope).toBe("full_authorized");

    const snapshot = validated.snapshot[0];
    expect(snapshot.applicationId).toBe("synthetic-created-01");
    expect(snapshot.version).toBe(created.version);
    expect(snapshot.job).toEqual(created.job);
    expect(snapshot.status).toBe(created.status);
    expect(snapshot.applicationDate).toBe("2026-12-08T09:00:00Z");
    expect(snapshot.applicationChannel).toBe("email");
    expect(snapshot.contact).toEqual(created.contact);
    expect(snapshot.notes).toBe("Synthetic roundtrip note");
    expect(snapshot.salary).toEqual(created.salary);
    expect(snapshot.followUp).toEqual(created.followUp);
    expect(snapshot.documents).toEqual(created.documents);
    expect(snapshot.statusHistory).toEqual(created.statusHistory);
    expect(snapshot.history).toEqual(created.history);
    expect(snapshot.createdAt).toBe(created.createdAt);
    expect(snapshot.updatedAt).toBe(created.updatedAt);
  });

  it("E10: identity and consent boundaries exclude foreign selections, reject ownerId and block remote writes", async () => {
    vi.stubGlobal("fetch", vi.fn(() => {
      throw new Error("network should not be used");
    }));
    const applications = syntheticApplications(10);

    // A foreign/unknown selected ID in the route state is ignored; only own applications export.
    window.history.replaceState(
      {},
      "",
      "/profil?tab=applications&mocef=export&mocefSel=synthetic-app-01,foreign-owner-app-99",
    );
    const ownRepository = createSessionApplicationRepository({ initial: applications });
    renderWorkspace(ownRepository, applications);
    expect(screen.getByRole("checkbox", { name: "Synthetic Job 01" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Synthetic Job 02" })).not.toBeChecked();
    const ownExport = await exportAndParse("Auswahl exportieren");
    expect(snapshotIds(ownExport.document)).toEqual(["synthetic-app-01"]);
    expect(ownExport.markdown).not.toContain("foreign-owner-app-99");
    cleanup();
    window.history.replaceState({}, "", "/");

    // Session identity change invalidates the previous repository; a new session exports only its own data.
    const foreignRepository = createSessionApplicationRepository({ initial: [applications[0]] });
    beginNewApplicationSession();
    await expect(foreignRepository.list()).rejects.toMatchObject({ code: "session_ended" });
    const activeApplications = [syntheticApplication(2)];
    const activeRepository = createSessionApplicationRepository({ initial: activeApplications });
    renderWorkspace(activeRepository, activeApplications);
    openWorkspace();
    selectApplications([2]);
    const activeExport = await exportAndParse("Auswahl exportieren");
    expect(snapshotIds(activeExport.document)).toEqual(["synthetic-app-02"]);
    expect(activeExport.markdown).not.toContain("Synthetic Job 01");
    expect(activeExport.markdown).not.toContain("synthetic-app-01");

    // ownerId is rejected at the parse/validate boundary even if a file injects it.
    const injected = JSON.parse(
      serializeApplicationDocument({
        format: "mays.application-exchange",
        schemaVersion: 1,
        kind: "portfolio",
        documentId: "synthetic-owner-injection",
        generatedAt: "2026-12-08T10:00:00Z",
        language: "de",
        exportScope: "selected_fields",
        snapshot: [{ applicationId: "synthetic-app-01", version: 1, job: activeApplications[0].job, status: "draft" }],
        operations: [],
        extensions: {},
      }).split("```json\n")[1].split("\n```")[0],
    ) as MocefApplicationDocument;
    (injected.snapshot[0] as unknown as Record<string, unknown>).ownerId = "foreign-owner-id";
    expect(() => parseMocefMarkdown(serializeApplicationDocument(injected))).toThrowError(MocefError);
    try {
      parseMocefMarkdown(serializeApplicationDocument(injected));
    } catch (error) {
      expect((error as MocefError).code).toBe("mocef_owner_forbidden");
    }

    // Remote storage keeps exports local but blocks every MOCEF write (no consentless write path).
    const writeDocument: MocefApplicationDocument = {
      format: "mays.application-exchange",
      schemaVersion: 1,
      kind: "changes",
      documentId: "synthetic-remote-write",
      generatedAt: "2026-12-08T10:00:00Z",
      language: "de",
      exportScope: "changes_only",
      snapshot: [],
      operations: [
        {
          operationId: "remote-update-01",
          op: "update",
          target: { storage: "ris", id: "synthetic-app-02" },
          expectedVersion: 1,
          changes: { notes: "Must not be written remotely" },
        },
      ],
      extensions: {},
    };
    const remotePreview = await previewMocefImport(writeDocument, activeRepository, "remote");
    expect(remotePreview.items[0].status).toBe("blocked");
    expect(remotePreview.canApply).toBe(false);
    await expect(
      applyMocefImport(writeDocument, activeRepository, "remote", remotePreview.fingerprint, true),
    ).rejects.toMatchObject({ code: "mocef_ris_import_blocked" });
    const sessionTargetPreview = await previewMocefImport(writeDocument, activeRepository, "session");
    expect(sessionTargetPreview.items[0].status).toBe("storage_conflict");
    expect(sessionTargetPreview.canApply).toBe(false);
    const stored = await collectAllApplications(activeRepository);
    expect(stored[0].notes).toBe("Synthetic note 02");

    // Remote export is generated locally without any network call.
    cleanup();
    renderWorkspace(activeRepository, activeApplications, "remote");
    openWorkspace();
    selectApplications([2]);
    const remoteExport = await exportAndParse("Auswahl exportieren");
    expect(remoteExport.document.snapshot[0].applicationId).toBe("synthetic-app-02");
    expect(remoteExport.document.extensions?.["mays.exchange"]).toMatchObject({ storage: "ris" });
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });
});
