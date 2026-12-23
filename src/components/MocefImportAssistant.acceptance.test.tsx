import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider, useLang } from "../i18n";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import MocefHelpDialog from "./MocefHelpDialog";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import { parseMocefMarkdown } from "../lib/mocef/parser";
import type { MocefApplicationDocument } from "../lib/mocef/types";
import { applyMocefImport, previewMocefImport, type MocefPreview } from "../lib/mocef/preview";
import {
  buildMocefImportPresentation,
  diagnoseConflictSafeReason,
  MOCEF_POLICY_SAFE_REASON,
} from "../lib/mocef/importPresentation";
import { buildConflictReport, buildPortfolioFiles } from "../lib/mocef/export";
import { createCareerContext } from "../lib/career/knowledge";
import { exportCareerContextMarkdown } from "../lib/career/contextExchange";
import { formatFileSize } from "../lib/fileSize";

type CreateOperation = Extract<MocefApplicationDocument["operations"][number], { op: "create" }>;

function syntheticApp(
  localId: string,
  jobId: string,
  title: string,
  overrides: Partial<SessionApplicationV1> = {},
): SessionApplicationV1 {
  const base = createSessionApplication({
    localId,
    now: "2026-12-08T09:00:00Z",
    job: {
      jobId,
      title,
      companyName: "A-MOCEF Synthetic GmbH",
      location: ["Berlin"],
      source: ["manual"],
      jobOrigin: "manual",
    },
    coverLetter: `Synthetic cover letter ${title}`,
  });
  return {
    ...base,
    notes: `Synthetic note ${title}`,
    applicationChannel: "portal",
    ...overrides,
  };
}

function changesDocument(
  documentId: string,
  operations: MocefApplicationDocument["operations"],
): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId,
    generatedAt: "2026-12-08T11:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations,
    extensions: {},
  };
}

function createOperation(
  operationId: string,
  jobId: string,
  title: string,
  inputOverrides: Partial<CreateOperation["input"]> = {},
): MocefApplicationDocument["operations"][number] {
  return {
    operationId,
    op: "create",
    input: {
      job: {
        jobId,
        title,
        companyName: "A-MOCEF Created GmbH",
        location: ["Berlin"],
        source: ["manual"],
        jobOrigin: "manual",
      },
      ...inputOverrides,
    },
  };
}

function renderWorkspace(
  repository: ReturnType<typeof createSessionApplicationRepository>,
  applications: SessionApplicationV1[],
  storageMode: "session" | "remote" = "session",
  contextKey?: string,
) {
  return render(
    <LangProvider>
      <MocefExchangeWorkspace
        repository={repository}
        applications={applications}
        storageMode={storageMode}
        {...(contextKey === undefined ? {} : { contextKey })}
      />
    </LangProvider>,
  );
}

function openImportTab(): void {
  fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
  fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
}

function openImportTabEn(): void {
  fireEvent.click(screen.getByRole("button", { name: "Open MOCEF workspace" }));
  fireEvent.click(screen.getByRole("tab", { name: "Import preview" }));
}

function pasteAndPreview(markdown: string): void {
  fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
    target: { value: markdown },
  });
  fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
}

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

function markdownFile(name: string, markdown: string): File {
  return {
    name,
    type: "text/markdown",
    size: byteLength(markdown),
    text: async () => markdown,
  } as unknown as File;
}

function chooseFile(input: HTMLInputElement, file: File): void {
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  fireEvent.change(input);
}

function storageDump(storage: Storage): string {
  const entries: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key !== null) entries.push(`${key}=${storage.getItem(key) ?? ""}`);
  }
  return entries.join("\n");
}

function LanguageSwitchHarness({ children }: { children: ReactNode }) {
  const { setLang } = useLang();
  return (
    <>
      <button type="button" onClick={() => setLang("en")}>
        switch-to-en
      </button>
      {children}
    </>
  );
}

let blobs: Blob[] = [];
let clickSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  window.history.replaceState({}, "", "/profil?tab=applications");
  blobs = [];
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn((blob: Blob) => {
      blobs.push(blob);
      return `blob:a-mocef-${blobs.length}`;
    }),
  });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
  clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, "", "/");
  clickSpy.mockRestore();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("JM-MOCEF-IMPORT-INFORMATION-AND-USABILITY-01 — A01 policy-blocked remote proposals and reports", () => {
  it("A01: shows two recognized remote proposals as policy blocks, keeps Apply disabled and writes nothing", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const existing = syntheticApp("a01-existing-local", "a01-existing-job", "A01 Existing Job", {
      notes: "A01-SENSITIVE-EXISTING-NOTE",
      contact: { name: "A01-SENSITIVE-CONTACT", email: "a01.existing@example.invalid" },
    });
    const base = createSessionApplicationRepository({ initial: [existing] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [existing], "remote");
    openImportTab();

    const doc = changesDocument("a01-remote-two-creates", [
      createOperation("a01-policy-op-alpha", "a01-job-alpha", "A01 Alpha Proposal", {
        notes: "A01-SENSITIVE-CREATE-NOTE",
        contact: { name: "A01-SENSITIVE-CREATE-CONTACT", email: "a01.create@example.invalid" },
      }),
      createOperation("a01-policy-op-beta", "a01-job-beta", "A01 Beta Proposal"),
    ]);
    pasteAndPreview(serializeApplicationDocument(doc));

    const overview = await screen.findByRole("region", { name: "Importvorschau" });
    expect(within(overview).getByText("Import blockiert")).toBeInTheDocument();
    expect(within(overview).getByText("0 wirksame Änderungen · 2 Blocker")).toBeInTheDocument();
    expect(within(overview).getByText("Bestand: 1 (unverändert; Import blockiert)")).toBeInTheDocument();
    const counts = within(overview).getByRole("list", { name: "Ergebnis des Imports" });
    expect(within(counts).getByText("2 erkannte Operationen")).toBeInTheDocument();
    expect(within(counts).getByText("0 wirksame Operationen")).toBeInTheDocument();
    expect(within(counts).getByText("2 durch Richtlinie blockierte Operationen")).toBeInTheDocument();
    expect(within(counts).getByText("0 widersprüchliche oder ungültige Operationen")).toBeInTheDocument();
    expect(within(counts).getByText("0 angewendete Operationen")).toBeInTheDocument();
    expect(
      within(overview).getByText(
        "Die Datei ist gültig. Die automatische Übernahme in deinen RIS-Speicher ist derzeit nicht aktiviert. Deine bestehenden Daten bleiben unverändert.",
      ),
    ).toHaveAttribute("role", "status");

    // No real version/duplicate conflict is claimed for valid remote proposals.
    expect(screen.queryByRole("region", { name: "Konflikte" })).toBeNull();
    expect(screen.queryByText(/Versionskonflikt:/)).toBeNull();
    expect(screen.queryByText(/Duplikat:/)).toBeNull();

    const policy = screen.getByRole("region", { name: "RIS-Richtlinienblockade" });
    expect(
      within(policy).getByText(
        "Diese Operationen werden als gültige Vorschläge erkannt, aber die automatische Übernahme in deinen RIS-Speicher ist derzeit nicht aktiviert. Es wird nichts angewendet und nichts geändert.",
      ),
    ).toBeInTheDocument();
    const policyRows = within(policy).getAllByRole("listitem");
    expect(policyRows).toHaveLength(2);
    expect(within(policy).getByText("A01 Alpha Proposal")).toBeInTheDocument();
    expect(within(policy).getByText("A01 Beta Proposal")).toBeInTheDocument();
    expect(within(policy).getAllByText("Geplante Aktion: Neu")).toHaveLength(2);
    expect(within(policy).getByText("ris: a01-job-alpha")).toBeInTheDocument();
    expect(within(policy).getByText("ris: a01-job-beta")).toBeInTheDocument();
    for (const row of policyRows) {
      expect(row).toHaveClass("is-policy-blocked");
      expect(
        within(row).getByText(
          "Ursache: Der automatische RIS-Massenimport ist für diesen Arbeitsbereich derzeit nicht aktiviert.",
        ),
      ).toBeInTheDocument();
      expect(within(row).getByText(/Nächster Schritt: Der autorisierte RIS-Export bleibt verfügbar/)).toBeInTheDocument();
      expect(within(row).getByText("Nicht verglichen")).toBeInTheDocument();
    }
    expect(policy.querySelectorAll(".mocef-conflicts__item")).toHaveLength(0);

    const apply = screen.getByRole("button", { name: "Bestätigten Import anwenden" });
    expect(apply).toBeDisabled();
    fireEvent.click(
      screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."),
    );
    expect(apply).toBeDisabled();
    fireEvent.click(apply);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect((await base.list()).items).toHaveLength(1);
    expect(fetchSpy).not.toHaveBeenCalled();

    // Conflict report generated for a policy block carries the specific safe reason.
    const downloadButtons = within(policy).getAllByRole("button", {
      name: "Konfliktbericht herunterladen",
    });
    expect(downloadButtons).toHaveLength(2);
    fireEvent.click(downloadButtons[0]);
    await waitFor(() => expect(blobs).toHaveLength(1));
    const reportMarkdown = await blobs[0].text();
    const parsed = parseMocefMarkdown(reportMarkdown);
    expect(parsed.kind).toBe("conflict");
    const reportDocument = parsed.document as MocefApplicationDocument;
    expect(reportDocument.format).toBe("mays.application-exchange");
    expect(reportDocument.schemaVersion).toBe(1);
    expect(reportDocument.kind).toBe("conflict");
    expect(reportDocument.exportScope).toBe("conflict_report");
    expect(reportDocument.snapshot).toEqual([]);
    expect(reportDocument.operations).toEqual([]);
    expect(reportDocument.conflict?.target).toEqual({ storage: "ris", id: "a01-job-alpha" });
    expect(reportDocument.conflict?.operationId).toBe("a01-policy-op-alpha");
    expect(reportDocument.conflict?.safeReason).toBe(MOCEF_POLICY_SAFE_REASON);
    expect(reportDocument.conflict?.safeReason).toBe("Import blocked (RIS policy - mass import blocked)");
    for (const marker of [
      "A01-SENSITIVE-EXISTING-NOTE",
      "A01-SENSITIVE-CONTACT",
      "a01.existing@example.invalid",
      "A01-SENSITIVE-CREATE-NOTE",
      "A01-SENSITIVE-CREATE-CONTACT",
      "a01.create@example.invalid",
    ]) {
      expect(reportMarkdown).not.toContain(marker);
    }
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("A01: reimports a policy conflict report read-only with inline diagnosis and keeps policy blocks separate from real conflicts", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const existing = syntheticApp("a01-readonly-existing", "a01-readonly-job", "A01 Read-only Existing Job");
    const base = createSessionApplicationRepository({ initial: [existing] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [existing], "remote");
    openImportTab();

    const report = buildConflictReport({
      storage: "ris",
      targetId: "a01-remote-policy-target",
      operationId: "a01-remote-policy-op",
      safeReason: MOCEF_POLICY_SAFE_REASON,
    });
    const parsed = parseMocefMarkdown(report.markdown);
    expect(parsed.kind).toBe("conflict");
    const reportDocument = parsed.document as MocefApplicationDocument;
    expect(reportDocument.schemaVersion).toBe(1);
    expect(reportDocument.exportScope).toBe("conflict_report");
    expect(reportDocument.snapshot).toEqual([]);
    expect(reportDocument.operations).toEqual([]);
    expect(reportDocument.conflict?.safeReason).toBe(MOCEF_POLICY_SAFE_REASON);

    pasteAndPreview(report.markdown);
    const readOnly = await screen.findByRole("region", { name: "MOCEF-Konfliktbericht" });
    expect(within(readOnly).getByRole("status")).toHaveTextContent(
      "Dies ist ein schreibgeschützter Konfliktbericht. Er kann nicht angewendet werden und enthält keine Notizen, Kontaktdaten oder CV-Inhalte.",
    );
    expect(within(readOnly).getByText(/ris: a01-remote-policy-target/)).toBeInTheDocument();
    expect(within(readOnly).getByText(/a01-remote-policy-op/)).toBeInTheDocument();
    expect(
      within(readOnly).getByText(/Import blocked \(RIS policy - mass import blocked\)/),
    ).toBeInTheDocument();
    expect(readOnly.querySelector(".mocef-conflict-report__diagnosis")).toHaveTextContent(
      "Diagnose: Die Datei ist gültig, aber die automatische Übernahme in deinen RIS-Speicher ist derzeit nicht aktiviert. Deine bestehenden Daten bleiben unverändert.",
    );
    expect(readOnly.querySelector(".mocef-conflict-report__next")).toHaveTextContent(
      "Der autorisierte RIS-Export bleibt verfügbar; einzelne Änderungen können nur bewusst im bestehenden Einzel-Bearbeitungsfluss vorbereitet werden.",
    );
    expect(
      within(readOnly).getByText("Konfliktberichte sind nur informativ; es werden keine Daten geändert."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(blobs).toHaveLength(0);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();

    // A real unknown target stays a real conflict beside the policy section and
    // suppresses the valid-file statement.
    const mixed = changesDocument("a01-remote-mixed", [
      createOperation("a01-mixed-policy-op", "a01-mixed-policy-job", "A01 Mixed Policy Proposal"),
      {
        operationId: "a01-mixed-unknown-op",
        op: "update",
        target: { storage: "ris", id: "a01-mixed-missing" },
        expectedVersion: 1,
        changes: { notes: "Synthetic unknown remote" },
      },
    ]);
    pasteAndPreview(serializeApplicationDocument(mixed));
    const mixedOverview = await screen.findByRole("region", { name: "Importvorschau" });
    expect(within(mixedOverview).getByText("0 wirksame Änderungen · 2 Blocker")).toBeInTheDocument();
    expect(screen.getByText("Unbekanntes Ziel: 1")).toBeInTheDocument();
    const mixedCounts = within(mixedOverview).getByRole("list", { name: "Ergebnis des Imports" });
    expect(within(mixedCounts).getByText("2 erkannte Operationen")).toBeInTheDocument();
    expect(within(mixedCounts).getByText("1 durch Richtlinie blockierte Operation")).toBeInTheDocument();
    expect(within(mixedCounts).getByText("1 widersprüchliche oder ungültige Operation")).toBeInTheDocument();
    const mixedPolicy = screen.getByRole("region", { name: "RIS-Richtlinienblockade" });
    expect(within(mixedPolicy).getAllByRole("listitem")).toHaveLength(1);
    expect(within(mixedPolicy).getByText("A01 Mixed Policy Proposal")).toBeInTheDocument();
    expect(within(mixedPolicy).queryByText(/Unbekanntes Ziel/)).toBeNull();
    const mixedConflicts = screen.getByRole("region", { name: "Konflikte" });
    expect(
      within(mixedConflicts)
        .getAllByRole("listitem")
        .filter((row) => row.classList.contains("mocef-conflicts__item")),
    ).toHaveLength(1);
    expect(within(mixedConflicts).getByText("Unbekanntes Ziel (1)")).toBeInTheDocument();
    expect(within(mixedConflicts).queryByText(/Geplante Aktion/)).toBeNull();
    expect(within(mixedConflicts).queryByText(/RIS-Richtlinienblockade/)).toBeNull();
    expect(
      screen.queryByText(
        "Die Datei ist gültig. Die automatische Übernahme in deinen RIS-Speicher ist derzeit nicht aktiviert. Deine bestehenden Daten bleiben unverändert.",
      ),
    ).toBeNull();
    const mixedApply = screen.getByRole("button", { name: "Bestätigten Import anwenden" });
    expect(mixedApply).toBeDisabled();
    fireEvent.click(
      screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."),
    );
    expect(mixedApply).toBeDisabled();
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect((await base.list()).items).toHaveLength(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("JM-MOCEF-IMPORT-INFORMATION-AND-USABILITY-01 — A02 blocked session import, stale binding and fail-closed", () => {
  it("A02: blocks a mixed session document with no writes and shows inline cause/next actions", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const appUpdate = syntheticApp("a02-update-local", "a02-update-job", "A02 Update Job", {
      notes: "A02 original note",
    });
    const appUnchanged = syntheticApp("a02-unchanged-local", "a02-unchanged-job", "A02 Unchanged Job");
    const appDuplicate = syntheticApp("a02-dup-local", "a02-dup-job", "A02 Duplicate Base");
    const base = createSessionApplicationRepository({ initial: [appUpdate, appUnchanged, appDuplicate] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [appUpdate, appUnchanged, appDuplicate]);
    openImportTab();

    const doc = changesDocument("a02-mixed-session", [
      {
        operationId: "a02-version-conflict",
        op: "update",
        target: { storage: "session", id: appUpdate.localId },
        expectedVersion: 99,
        changes: { notes: "A02 stale" },
      },
      {
        operationId: "a02-update-op",
        op: "update",
        target: { storage: "session", id: appUpdate.localId },
        expectedVersion: appUpdate.version,
        changes: { notes: "A02 updated note" },
      },
      createOperation("a02-create-op", "a02-created-job", "A02 Created Job"),
      createOperation("a02-duplicate-op", appDuplicate.job.jobId, "A02 Duplicate Proposal"),
      {
        operationId: "a02-unknown-target-op",
        op: "update",
        target: { storage: "session", id: "a02-missing-local" },
        expectedVersion: 1,
        changes: { notes: "A02 unknown" },
      },
      {
        operationId: "a02-unchanged-op",
        op: "update",
        target: { storage: "session", id: appUnchanged.localId },
        expectedVersion: appUnchanged.version,
        changes: {},
      },
      {
        operationId: "a02-storage-conflict-op",
        op: "update",
        target: { storage: "ris", id: appUpdate.localId },
        expectedVersion: appUpdate.version,
        changes: { notes: "A02 wrong storage" },
      },
      {
        operationId: "a02-unsupported-op",
        op: "append_history",
        target: { storage: "session", id: appUnchanged.localId },
        expectedVersion: appUnchanged.version,
        event: { kind: "note", id: "a02-history-note", at: "2026-12-08T11:00:00Z", text: "Synthetic" },
      },
    ]);
    pasteAndPreview(serializeApplicationDocument(doc));

    const overview = await screen.findByRole("region", { name: "Importvorschau" });
    expect(within(overview).getByText("Import blockiert")).toBeInTheDocument();
    expect(within(overview).getByText("2 wirksame Änderungen · 5 Blocker")).toBeInTheDocument();
    expect(within(overview).getByText("Bestand: 3 (unverändert; Import blockiert)")).toBeInTheDocument();
    const counts = within(overview).getByRole("list", { name: "Ergebnis des Imports" });
    expect(within(counts).getByText("8 erkannte Operationen")).toBeInTheDocument();
    expect(within(counts).getByText("2 wirksame Operationen")).toBeInTheDocument();
    expect(within(counts).getByText("0 durch Richtlinie blockierte Operationen")).toBeInTheDocument();
    expect(within(counts).getByText("5 widersprüchliche oder ungültige Operationen")).toBeInTheDocument();
    expect(within(counts).getByText("0 angewendete Operationen")).toBeInTheDocument();
    expect(screen.getByText("Unverändert: 1")).toBeInTheDocument();

    const conflicts = await screen.findByRole("region", { name: "Konflikte" });
    expect(within(conflicts).getByText("Versionskonflikt (1)")).toBeInTheDocument();
    expect(within(conflicts).getByText("Duplikat (1)")).toBeInTheDocument();
    expect(within(conflicts).getByText("Unbekanntes Ziel (1)")).toBeInTheDocument();
    expect(within(conflicts).getByText("Speicherkonflikt (1)")).toBeInTheDocument();
    expect(within(conflicts).getByText("Nicht unterstützt (1)")).toBeInTheDocument();
    expect(
      within(conflicts).getByText(
        "Die Bewerbung wurde nach dem Export geändert. Sieh dir die aktuellen autorisierten Daten an und exportiere die Datei neu.",
      ),
    ).toBeInTheDocument();
    expect(
      within(conflicts).getByText(
        "Öffne die Bewerbung, um die aktuellen autorisierten Daten zu sehen, und exportiere anschließend eine aktualisierte Datei neu.",
      ),
    ).toBeInTheDocument();
    expect(
      within(conflicts).getByText(
        "Diese Operation wird vom aktuellen Vertrag nicht unterstützt (Feld- oder Formatproblem). Korrigiere die Datei und importiere eine korrigierte Version; es wird nichts geändert.",
      ),
    ).toBeInTheDocument();
    expect(
      within(conflicts).getByText(
        "Korrigiere das Feld oder Format in der Datei und importiere eine korrigierte Version.",
      ),
    ).toBeInTheDocument();
    expect(within(conflicts).getByText("Verlauf kann keinem Entwurf hinzugefügt werden")).toBeInTheDocument();

    const apply = screen.getByRole("button", { name: "Bestätigten Import anwenden" });
    expect(apply).toBeDisabled();
    fireEvent.click(
      screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."),
    );
    expect(apply).toBeDisabled();
    fireEvent.click(apply);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    const stored = await base.list();
    expect(stored.items).toHaveLength(3);
    expect(stored.items.find((entry) => entry.localId === appUpdate.localId)?.notes).toBe("A02 original note");
    expect(stored.items.some((entry) => entry.job.jobId === "a02-created-job")).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();

    // Invalid markdown shows an alert and never offers an Apply control.
    pasteAndPreview("Das ist kein gueltiges MOCEF-Dokument.");
    expect(await screen.findByRole("alert")).toHaveTextContent(/keinen MOCEF-Maschinenblock/);
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("A02: rejects stale repository/context fingerprints, applies atomically on blockers and fails closed on unknown reasons", async () => {
    const repoA = createSessionApplicationRepository({ initial: [] });
    const repoB = createSessionApplicationRepository({ initial: [] });
    const staleDoc = changesDocument("a02-stale-binding", [
      createOperation("a02-stale-op", "a02-stale-job", "A02 Stale Binding Job"),
    ]);
    const previewA = await previewMocefImport(staleDoc, repoA, "session", "profile-a");
    expect(previewA.bindingKey).toContain("profile-a");
    await expect(
      applyMocefImport(staleDoc, repoB, "session", previewA.fingerprint, true, "profile-a"),
    ).rejects.toMatchObject({ code: "mocef_preview_stale" });
    await expect(
      applyMocefImport(staleDoc, repoA, "session", previewA.fingerprint, true, "profile-b"),
    ).rejects.toMatchObject({ code: "mocef_preview_stale" });
    expect((await repoA.list()).items).toHaveLength(0);
    expect((await repoB.list()).items).toHaveLength(0);

    // Atomic apply: a blocker prevents the whole batch, including the valid create.
    const existing = syntheticApp("a02-atomic-existing", "a02-atomic-dup-job", "A02 Atomic Existing");
    const atomicRepo = createSessionApplicationRepository({ initial: [existing] });
    const atomicDoc = changesDocument("a02-atomic-blocked", [
      createOperation("a02-atomic-valid-create", "a02-atomic-new-job", "A02 Atomic New Job"),
      createOperation("a02-atomic-duplicate", existing.job.jobId, "A02 Atomic Duplicate Job"),
    ]);
    const atomicPreview = await previewMocefImport(atomicDoc, atomicRepo, "session", "profile-a");
    expect(atomicPreview.items.map((entry) => entry.status)).toEqual(["new", "duplicate"]);
    expect(atomicPreview.canApply).toBe(false);
    await expect(
      applyMocefImport(atomicDoc, atomicRepo, "session", atomicPreview.fingerprint, true, "profile-a"),
    ).rejects.toMatchObject({ code: "mocef_conflict" });
    const atomicStored = await atomicRepo.list();
    expect(atomicStored.items).toHaveLength(1);
    expect(atomicStored.items[0].localId).toBe(existing.localId);
    expect(atomicStored.items.some((entry) => entry.job.jobId === "a02-atomic-new-job")).toBe(false);

    // Unknown statuses/reasons fail closed in the shared presentation model.
    const syntheticPreview: MocefPreview = {
      document: changesDocument("a02-fail-closed", []),
      storageMode: "session",
      items: [
        { operationId: "op-new", op: "create", status: "new", targetId: null, title: "Synthetic New", reasons: [] },
        {
          operationId: "op-unsupported",
          op: "update",
          status: "unsupported",
          targetId: "a02-target",
          title: "Synthetic Unsupported",
          reasons: ["Unsupported"],
        },
        {
          operationId: "op-unknown",
          op: "update",
          status: "blocked",
          targetId: "a02-target",
          title: "Synthetic Unknown",
          reasons: ["Bare blocked without policy marker"],
        },
        {
          operationId: "op-policy",
          op: "create",
          status: "blocked",
          policyBlocked: true,
          proposedStatus: "new",
          targetId: null,
          title: "Synthetic Policy",
          reasons: ["RIS policy"],
        },
      ],
      fingerprint: "a02-fingerprint",
      canApply: false,
      warnings: [],
      beforeCount: 0,
      afterCount: 0,
    };
    const presentation = buildMocefImportPresentation(syntheticPreview);
    expect(presentation).not.toBeNull();
    if (!presentation) throw new Error("presentation missing");
    expect(presentation.failClosed).toBe(true);
    expect(presentation.validDocument).toBe(false);
    expect(presentation.afterCountApplicable).toBe(false);
    expect(presentation.counts).toMatchObject({
      recognized: 3,
      effective: 1,
      policyBlocked: 1,
      conflicts: 2,
      applied: 0,
    });
    expect(presentation.unknownItems).toHaveLength(1);
    expect(presentation.unknownItems[0]).toMatchObject({
      bucket: "unknown",
      effective: false,
      applicable: false,
      policyBlocked: false,
    });
    expect(presentation.policyBlockedItems).toHaveLength(1);
    expect(presentation.policyBlockedItems[0]).toMatchObject({
      bucket: "policyBlocked",
      effective: false,
      applicable: false,
    });
    expect(presentation.conflictItems.map((entry) => entry.operationId)).toEqual(["op-unsupported"]);

    expect(diagnoseConflictSafeReason("Import blocked (unsupported)")).toMatchObject({
      known: true,
      kind: "unsupported",
      explainKey: "mocef.conflict.explain.unsupported",
      nextKey: "mocef.conflict.next.unsupported",
    });
    expect(diagnoseConflictSafeReason(MOCEF_POLICY_SAFE_REASON)).toMatchObject({
      known: true,
      kind: "risPolicy",
      nextKey: "mocef.conflict.next.risPolicy",
    });
    expect(diagnoseConflictSafeReason("Import blocked (unknown-reason)")).toMatchObject({
      known: false,
      kind: "unknown",
      nextKey: "mocef.conflict.next.unknown",
    });
    expect(diagnoseConflictSafeReason(undefined)).toMatchObject({ known: false, kind: "unknown" });
  });
});

describe("JM-MOCEF-IMPORT-INFORMATION-AND-USABILITY-01 — A03 read-only portfolio, hints and reports", () => {
  it("A03: keeps own export reimport read-only, explains templates/career context and previews changes without writes", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const appOne = syntheticApp("a03-local-1", "a03-job-1", "A03 Export Job One");
    const appTwo = syntheticApp("a03-local-2", "a03-job-2", "A03 Export Job Two");
    const base = createSessionApplicationRepository({ initial: [appOne, appTwo] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [appOne, appTwo]);
    openImportTab();

    // Manual valid changes preview + pure manual input label.
    pasteAndPreview(
      serializeApplicationDocument(
        changesDocument("a03-manual-changes", [
          createOperation("a03-manual-create", "a03-manual-job", "A03 Manual Created Job"),
        ]),
      ),
    );
    expect(await screen.findByText("Neu: 1")).toBeInTheDocument();
    expect(document.querySelector(".mocef-import__provenance")?.textContent).toMatch(/^Manuelle Eingabe \(/);
    expect(screen.getByRole("button", { name: "Bestätigten Import anwenden" })).toBeDisabled();

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "A03 Export Job One" }));
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    await waitFor(() => expect(blobs).toHaveLength(1));
    const exportStatus = document.querySelector("[data-export-status]") as HTMLElement;
    const exportedName = exportStatus.querySelector(".mocef-export-status__name")?.textContent ?? "";
    expect(exportedName).not.toBe("");
    fireEvent.click(within(exportStatus).getByRole("button", { name: "Datei wieder importieren" }));
    const portfolio = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(within(portfolio).getByRole("status")).toHaveTextContent(
      "Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen.",
    );
    const selectedFileNote = document.querySelector(".mocef-import__selected-file") as HTMLElement;
    expect(selectedFileNote.textContent).toContain("Ausgewählte Datei:");
    expect(selectedFileNote.textContent).toContain(exportedName);
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();

    // Template download reimport shows the template hint instead of a preview.
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    fireEvent.click(screen.getByRole("button", { name: "KI-Vorlage herunterladen" }));
    await waitFor(() => expect(blobs).toHaveLength(2));
    const templateMarkdown = await blobs[1].text();
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    pasteAndPreview(templateMarkdown);
    expect(await screen.findByRole("alert")).toHaveTextContent(/Autorenvorlage/);
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(document.querySelector(".mocef-preview")).toBeNull();

    // Career-context handoff hint remains read-only and never creates a preview.
    const careerMarkdown = exportCareerContextMarkdown(
      createCareerContext({ documentId: "a03-career", language: "de", asOf: "2026-12-08" }),
    );
    pasteAndPreview(careerMarkdown);
    expect(await screen.findByRole("alert")).toHaveTextContent(/Karriere-Kontext-Daten/);
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(document.querySelector(".mocef-preview")).toBeNull();

    expect(confirmSpy).toHaveBeenCalled();
    expect(blobs).toHaveLength(2);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect((await base.list()).items).toHaveLength(2);
  });

  it("A03: reimports a conflict report read-only with diagnosis, rejects invalid files and keeps reports PII-free", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const protectedBase = syntheticApp("a03-protected-local", "a03-protected-job", "A03 Protected Job");
    const protectedApp: SessionApplicationV1 = {
      ...protectedBase,
      notes: "A03-SECRET-NOTE",
      contact: { name: "A03-SECRET-CONTACT", email: "a03.secret@example.invalid" },
      documents: { ...protectedBase.documents, coverLetterDraft: "A03-SECRET-LETTER" },
    };
    const report = buildConflictReport({
      storage: "session",
      targetId: protectedApp.localId,
      expectedVersion: 3,
      actualVersion: protectedApp.version,
      operationId: "a03-conflict-op",
      safeReason: "Import blocked (version_conflict)",
    });
    const parsed = parseMocefMarkdown(report.markdown);
    expect(parsed.kind).toBe("conflict");
    const reportDocument = parsed.document as MocefApplicationDocument;
    expect(reportDocument.format).toBe("mays.application-exchange");
    expect(reportDocument.schemaVersion).toBe(1);
    expect(reportDocument.kind).toBe("conflict");
    expect(reportDocument.exportScope).toBe("conflict_report");
    expect(reportDocument.snapshot).toEqual([]);
    expect(reportDocument.operations).toEqual([]);
    expect(reportDocument.conflict).toMatchObject({
      target: { storage: "session", id: protectedApp.localId },
      expectedVersion: 3,
      actualVersion: protectedApp.version,
      operationId: "a03-conflict-op",
      safeReason: "Import blocked (version_conflict)",
    });
    for (const marker of [
      "A03-SECRET-NOTE",
      "A03-SECRET-CONTACT",
      "a03.secret@example.invalid",
      "A03-SECRET-LETTER",
    ]) {
      expect(report.markdown).not.toContain(marker);
    }

    const base = createSessionApplicationRepository({ initial: [protectedApp] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [protectedApp]);
    openImportTab();

    pasteAndPreview(report.markdown);
    const readOnly = await screen.findByRole("region", { name: "MOCEF-Konfliktbericht" });
    expect(within(readOnly).getByRole("status")).toHaveTextContent(
      "Dies ist ein schreibgeschützter Konfliktbericht. Er kann nicht angewendet werden und enthält keine Notizen, Kontaktdaten oder CV-Inhalte.",
    );
    expect(within(readOnly).getByText(`session: ${protectedApp.localId}`)).toBeInTheDocument();
    expect(within(readOnly).getByText("3")).toBeInTheDocument();
    expect(within(readOnly).getByText("1")).toBeInTheDocument();
    expect(within(readOnly).getByText(/a03-conflict-op/)).toBeInTheDocument();
    expect(within(readOnly).getByText(/Import blocked \(version_conflict\)/)).toBeInTheDocument();
    expect(readOnly.querySelector(".mocef-conflict-report__diagnosis")).toHaveTextContent(
      "Diagnose: Die Bewerbung wurde nach dem Export geändert. Sieh dir die aktuellen autorisierten Daten an und exportiere die Datei neu.",
    );
    expect(readOnly.querySelector(".mocef-conflict-report__next")).toHaveTextContent(
      "Öffne die Bewerbung, um die aktuellen autorisierten Daten zu sehen, und exportiere anschließend eine aktualisierte Datei neu.",
    );
    expect(
      within(readOnly).getByText("Konfliktberichte sind nur informativ; es werden keine Daten geändert."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(blobs).toHaveLength(0);

    // Invalid file shows an alert and no Apply control.
    pasteAndPreview("Das ist kein gueltiges MOCEF-Dokument.");
    expect(await screen.findByRole("alert")).toHaveTextContent(/keinen MOCEF-Maschinenblock/);
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(blobs).toHaveLength(0);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect((await base.list()).items).toHaveLength(1);
  });
});

describe("JM-MOCEF-IMPORT-INFORMATION-AND-USABILITY-01 — A05 DE/EN import and help information", () => {
  it("A05: DE/EN help and import text contain no stale versions/roadmap claims and explain AI illustration, flow and RIS block", () => {
    const forbiddenVersion = /2\.9\.0|2\.13\.0|2\.14\.0/;

    render(<LangProvider><MocefHelpDialog onClose={() => undefined} /></LangProvider>);
    let dialog = screen.getByRole("dialog");
    let text = dialog.textContent ?? "";
    expect(text).not.toMatch(forbiddenVersion);
    expect(text).not.toMatch(/Roadmap/);
    expect(dialog.querySelector("#mocef-planned-label")).toBeNull();
    expect(dialog.querySelector("#mocef-available-label")).not.toBeNull();
    expect(screen.getByRole("img").getAttribute("alt")).toMatch(/KI-generiert/);
    expect(dialog.querySelector("figcaption")?.textContent ?? "").toMatch(/KI-generiert/);
    for (const phrase of [
      "Heute verfügbar",
      "MOCEF-Austausch",
      "externen KI-Chat",
      "Datei hier importieren und prüfen",
      "atomare Session-Übernahme",
      "Der RIS-Massenimport bleibt blockiert",
      "Einwilligungsprüfungen",
    ]) {
      expect(text).toContain(phrase);
    }
    expect(text).not.toMatch(/RIS-Massenimport (ist|wird) (verfügbar|aktiviert|freigegeben)/i);
    cleanup();

    localStorage.setItem("mj-lang", "en");
    render(<LangProvider><MocefHelpDialog onClose={() => undefined} /></LangProvider>);
    dialog = screen.getByRole("dialog");
    text = dialog.textContent ?? "";
    expect(text).not.toMatch(forbiddenVersion);
    expect(text).not.toMatch(/Roadmap/);
    expect(dialog.querySelector("#mocef-planned-label")).toBeNull();
    expect(dialog.querySelector("#mocef-available-label")).not.toBeNull();
    expect(screen.getByRole("img").getAttribute("alt")).toMatch(/AI-generated/);
    expect(dialog.querySelector("figcaption")?.textContent ?? "").toMatch(/AI-generated/);
    for (const phrase of [
      "Available today",
      "MOCEF exchange",
      "external AI chat",
      "Import the file and validate it",
      "atomic session apply",
      "RIS mass import stays blocked",
      "consent checks",
    ]) {
      expect(text).toContain(phrase);
    }
    expect(text).not.toMatch(/RIS mass import (is|becomes) (available|enabled|released)/i);
    cleanup();

    // Workspace import text in DE and EN also carries no stale version or RIS release claim.
    localStorage.setItem("mj-lang", "de");
    const deApp = syntheticApp("a05-de-local", "a05-de-job", "A05 DE Job");
    const deRepo = createSessionApplicationRepository({ initial: [deApp] });
    const deView = renderWorkspace(deRepo, [deApp], "remote");
    openImportTab();
    const deImportText = document.querySelector(".mocef-workspace")?.textContent ?? "";
    expect(deImportText).not.toMatch(forbiddenVersion);
    expect(deImportText).toContain("MOCEF-Remote-Massimport bleibt blockiert");
    expect(deImportText).not.toMatch(/RIS-Massenimport (ist|wird) (verfügbar|aktiviert|freigegeben)/i);
    deView.unmount();
    cleanup();
    window.history.replaceState({}, "", "/profil?tab=applications");

    localStorage.setItem("mj-lang", "en");
    const enApp = syntheticApp("a05-en-local", "a05-en-job", "A05 EN Job");
    const enRepo = createSessionApplicationRepository({ initial: [enApp] });
    renderWorkspace(enRepo, [enApp], "remote");
    openImportTabEn();
    const enImportText = document.querySelector(".mocef-workspace")?.textContent ?? "";
    expect(enImportText).not.toMatch(forbiddenVersion);
    expect(enImportText).toContain("MOCEF remote mass import remains blocked");
    expect(enImportText).not.toMatch(/RIS mass import (is|becomes) (available|enabled|released)/i);
  });
});

describe("JM-MOCEF-IMPORT-INFORMATION-AND-USABILITY-01 — A06 provenance, invalidation and session preservation", () => {
  it("A06: tracks file provenance, turns raw edits into edited provenance and invalidates old preview/conflict/portfolio", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const existing = syntheticApp("a06-existing-local", "a06-existing-job", "A06 Existing Job");
    const base = createSessionApplicationRepository({ initial: [existing] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [existing]);
    openImportTab();

    const originalMarkdown = serializeApplicationDocument(
      changesDocument("a06-file-original", [
        createOperation("a06-file-original-op", "a06-file-original-job", "A06 Original File Job"),
      ]),
    );
    const file = markdownFile("a06-provenance.md", originalMarkdown);
    chooseFile(screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement, file);
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));
    await screen.findByRole("region", { name: "Importvorschau" });
    expect(screen.getByText("A06 Original File Job")).toBeInTheDocument();
    const selectedFileNote = document.querySelector(".mocef-import__selected-file") as HTMLElement;
    expect(selectedFileNote.textContent).toBe(
      `Ausgewählte Datei: a06-provenance.md (${formatFileSize(byteLength(originalMarkdown), "de-DE")})`,
    );

    const rawDetails = document.querySelector("details.mocef-import__raw") as HTMLDetailsElement;
    expect(rawDetails.open).toBe(false);
    fireEvent.click(rawDetails.querySelector("summary") as HTMLElement);
    expect(rawDetails.open).toBe(true);

    const editedMarkdown = serializeApplicationDocument(
      changesDocument("a06-file-edited", [
        createOperation("a06-file-edited-op", "a06-file-edited-job", "A06 Edited Job"),
      ]),
    );
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
      target: { value: editedMarkdown },
    });
    const editedNote = document.querySelector(".mocef-import__provenance") as HTMLElement;
    expect(editedNote.textContent).toBe(
      `Manuell bearbeitet; Originaldatei: a06-provenance.md (${formatFileSize(
        byteLength(originalMarkdown),
        "de-DE",
      )}) · aktueller Inhalt: ${formatFileSize(byteLength(editedMarkdown), "de-DE")}`,
    );
    await waitFor(() => expect(screen.queryByRole("region", { name: "Importvorschau" })).toBeNull());
    expect(screen.queryByText("A06 Original File Job")).toBeNull();
    expect(
      screen.queryByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    await screen.findByRole("region", { name: "Importvorschau" });
    expect(screen.getByText("A06 Edited Job")).toBeInTheDocument();
    expect(screen.queryByText("A06 Original File Job")).toBeNull();
    expect(document.querySelector(".mocef-import__provenance")?.textContent).toBe(editedNote.textContent);

    // A previous conflict preview/confirmation is invalidated by a raw edit.
    pasteAndPreview(
      serializeApplicationDocument(
        changesDocument("a06-conflict", [
          createOperation("a06-conflict-op", existing.job.jobId, "A06 Conflict Job"),
        ]),
      ),
    );
    await screen.findByRole("region", { name: "Konflikte" });
    fireEvent.click(
      screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."),
    );
    expect(screen.getByRole("button", { name: "Bestätigten Import anwenden" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
      target: { value: "A06 nach Konflikt bearbeitet" },
    });
    await waitFor(() => expect(screen.queryByRole("region", { name: "Konflikte" })).toBeNull());
    expect(
      screen.queryByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."),
    ).toBeNull();

    // A previous read-only portfolio comparison is invalidated by a raw edit too.
    const portfolioMarkdown = buildPortfolioFiles([existing], "session", "selected_fields", {})[0].markdown;
    pasteAndPreview(portfolioMarkdown);
    await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
      target: { value: "A06 nach Portfolio bearbeitet" },
    });
    await waitFor(() =>
      expect(screen.queryByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" })).toBeNull(),
    );

    // A new preview binds a new fingerprint; the old fingerprint cannot apply it.
    const staleRepo = createSessionApplicationRepository({ initial: [] });
    const oldDoc = changesDocument("a06-fingerprint-old", [
      createOperation("a06-fingerprint-old-op", "a06-fingerprint-old-job", "A06 Fingerprint Old"),
    ]);
    const newDoc = changesDocument("a06-fingerprint-new", [
      createOperation("a06-fingerprint-new-op", "a06-fingerprint-new-job", "A06 Fingerprint New"),
    ]);
    const oldPreview = await previewMocefImport(oldDoc, staleRepo, "session", "profile-a");
    const newPreview = await previewMocefImport(newDoc, staleRepo, "session", "profile-a");
    expect(oldPreview.fingerprint).not.toBe(newPreview.fingerprint);
    await expect(
      applyMocefImport(newDoc, staleRepo, "session", oldPreview.fingerprint, true, "profile-a"),
    ).rejects.toMatchObject({ code: "mocef_preview_stale" });
    expect((await staleRepo.list()).items).toHaveLength(0);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("A06: preserves file source across collapse/tab/language, keeps data out of storage/URL and invalidates on repository/context switch", async () => {
    const app = syntheticApp("a06-session-local", "a06-session-job", "A06 Session Job");
    const repository = createSessionApplicationRepository({ initial: [app] });
    const view = render(
      <LangProvider>
        <LanguageSwitchHarness>
          <MocefExchangeWorkspace
            repository={repository}
            applications={[app]}
            storageMode="session"
            contextKey="profile-a"
          />
        </LanguageSwitchHarness>
      </LangProvider>,
    );
    openImportTab();

    // Pure manual input label without a selected file.
    const textarea = screen.getByLabelText("MOCEF-Markdown einfügen");
    fireEvent.change(textarea, { target: { value: "A06 manueller Entwurf" } });
    expect(document.querySelector(".mocef-import__provenance")?.textContent).toMatch(/^Manuelle Eingabe \(/);
    fireEvent.change(textarea, { target: { value: "" } });

    const marker = "A06-SYNTHETIC-DRAFT-MARKER";
    const markdown = serializeApplicationDocument(
      changesDocument("a06-session-file", [
        createOperation("a06-session-op", "a06-session-job-new", "A06 Session File Job", {
          notes: marker,
        }),
      ]),
    );
    const file = markdownFile("a06-session-file.md", markdown);
    chooseFile(screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement, file);
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));
    await screen.findByRole("region", { name: "Importvorschau" });
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);
    expect(document.querySelector(".mocef-import__selected-file")?.textContent).toContain(
      "Ausgewählte Datei: a06-session-file.md",
    );

    const assertNoPersonalDataLeak = () => {
      expect(storageDump(localStorage)).not.toContain(marker);
      expect(storageDump(sessionStorage)).not.toContain(marker);
      expect(window.location.href).not.toContain(marker);
    };
    assertNoPersonalDataLeak();

    // Collapse/reopen preserves draft and file source.
    fireEvent.click(screen.getByRole("button", { name: "Einklappen" }));
    expect(document.getElementById("mocef-workspace-panel")).toHaveAttribute("hidden");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);
    expect(document.querySelector(".mocef-import__selected-file")?.textContent).toContain("a06-session-file.md");
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    expect(document.getElementById("mocef-workspace-panel")).not.toHaveAttribute("hidden");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);

    // Tab switch preserves draft and source.
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);
    expect(document.querySelector(".mocef-import__selected-file")?.textContent).toContain("a06-session-file.md");

    // Language switch preserves draft and source, with localized labels.
    fireEvent.click(screen.getByRole("button", { name: "switch-to-en" }));
    expect(screen.getByLabelText("Paste MOCEF Markdown")).toHaveValue(markdown);
    expect(document.querySelector(".mocef-import__selected-file")?.textContent).toContain(
      "Selected file: a06-session-file.md",
    );
    expect(screen.getByRole("region", { name: "Import preview" })).toBeInTheDocument();
    assertNoPersonalDataLeak();

    // Repository/context switch invalidates the bound preview.
    const nextRepository = createSessionApplicationRepository({ initial: [app] });
    view.rerender(
      <LangProvider>
        <LanguageSwitchHarness>
          <MocefExchangeWorkspace
            repository={nextRepository}
            applications={[app]}
            storageMode="session"
            contextKey="profile-b"
          />
        </LanguageSwitchHarness>
      </LangProvider>,
    );
    await waitFor(() => expect(screen.queryByRole("region", { name: "Import preview" })).toBeNull());
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(screen.queryByRole("button", { name: "Apply confirmed import" })).toBeNull();
    assertNoPersonalDataLeak();
  });
});

describe("JM-MOCEF-IMPORT-INFORMATION-AND-USABILITY-01 — A08 remote apply guard", () => {
  it("A08: keeps remote MOCEF apply and the consent boundary blocked", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const existing = syntheticApp("a08-remote-local", "a08-remote-job", "A08 Remote Existing Job");
    const base = createSessionApplicationRepository({ initial: [existing] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [existing], "remote");
    openImportTab();

    expect(
      screen.getByText(
        /Remote-Speicher: Importentwurf und Vorschau bleiben sitzungslokal; MOCEF-Remote-Massimport bleibt blockiert\./,
      ),
    ).toBeInTheDocument();
    pasteAndPreview(
      serializeApplicationDocument(
        changesDocument("a08-remote-changes", [
          createOperation("a08-remote-create", "a08-remote-new-job", "A08 Remote New Job"),
        ]),
      ),
    );
    const overview = await screen.findByRole("region", { name: "Importvorschau" });
    expect(within(overview).getByText("Import blockiert")).toBeInTheDocument();
    const apply = screen.getByRole("button", { name: "Bestätigten Import anwenden" });
    expect(apply).toBeDisabled();
    fireEvent.click(
      screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."),
    );
    expect(apply).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Kontrollierten Workflow öffnen" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Hey, guck mal!" }));
    const help = screen.getByRole("dialog");
    expect(help.textContent).toContain("Einwilligungsprüfungen");
    expect(help.textContent).toContain("Der RIS-Massenimport bleibt blockiert");
    expect(help.textContent).not.toMatch(/RIS-Massenimport (ist|wird) (verfügbar|aktiviert|freigegeben)/i);

    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect((await base.list()).items).toHaveLength(1);
  });
});

describe("JM-MOCEF-IMPORT-INFORMATION-AND-USABILITY-01 — U09 review regression guards", () => {
  it("U09: keeps a remote no-op update unchanged with zero policy blocks, Apply disabled and no writes", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const existing = syntheticApp("u09-remote-noop-local", "u09-remote-noop-job", "U09 Remote No-op Job", {
      notes: "U09 unchanged note",
    });
    const base = createSessionApplicationRepository({ initial: [existing] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const doc = changesDocument("u09-remote-noop-doc", [
      {
        operationId: "u09-remote-noop-op",
        op: "update",
        target: { storage: "ris", id: existing.localId },
        expectedVersion: existing.version,
        changes: {},
      },
    ]);

    const preview = await previewMocefImport(doc, base, "remote");
    expect(preview.items).toHaveLength(1);
    expect(preview.items[0].status).toBe("unchanged");
    expect(preview.items[0].policyBlocked).not.toBe(true);
    expect(preview.canApply).toBe(false);
    const presentation = buildMocefImportPresentation(preview);
    expect(presentation).not.toBeNull();
    if (!presentation) throw new Error("presentation missing");
    expect(presentation.counts).toEqual({
      recognized: 1,
      effective: 0,
      policyBlocked: 0,
      conflicts: 0,
      applied: 0,
    });
    expect(presentation.unchangedItems).toHaveLength(1);
    expect(presentation.unchangedItems[0]).toMatchObject({
      operationId: "u09-remote-noop-op",
      bucket: "unchanged",
      status: "unchanged",
      policyBlocked: false,
      effective: false,
      applicable: false,
    });
    expect(presentation.policyBlockedItems).toHaveLength(0);
    expect(presentation.conflictItems).toHaveLength(0);
    expect(presentation.failClosed).toBe(false);

    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [existing], "remote");
    openImportTab();
    pasteAndPreview(serializeApplicationDocument(doc));

    const overview = await screen.findByRole("region", { name: "Importvorschau" });
    const readiness = overview.querySelector(".mocef-preview__readiness") as HTMLElement;
    expect(readiness).toHaveTextContent("Unverändert");
    expect(readiness).toHaveClass("is-ready");
    expect(overview.querySelector(".mocef-preview__meta")).toHaveTextContent("0 wirksame Änderungen · 0 Blocker");
    expect(overview.querySelector(".mocef-preview__stock")).toHaveTextContent("Bestand: 1 → 1");
    const counts = within(overview).getByRole("list", { name: "Ergebnis des Imports" });
    expect(within(counts).getByText("1 erkannte Operation")).toBeInTheDocument();
    expect(within(counts).getByText("0 wirksame Operationen")).toBeInTheDocument();
    expect(within(counts).getByText("0 durch Richtlinie blockierte Operationen")).toBeInTheDocument();
    expect(within(counts).getByText("0 widersprüchliche oder ungültige Operationen")).toBeInTheDocument();
    expect(within(counts).getByText("0 angewendete Operationen")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "RIS-Richtlinienblockade" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Konflikte" })).toBeNull();
    expect(document.querySelector(".mocef-policy")).toBeNull();
    expect(document.querySelector(".mocef-conflicts")).toBeNull();
    expect(document.querySelector(".mocef-preview__remote-valid")).toBeNull();
    expect(screen.queryByText("Import blockiert")).toBeNull();
    expect(screen.queryByText("RIS-Richtlinienblockade")).toBeNull();

    const apply = screen.getByRole("button", { name: "Bestätigten Import anwenden" });
    expect(apply).toBeDisabled();
    fireEvent.click(
      screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."),
    );
    expect(apply).toBeDisabled();
    fireEvent.click(apply);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect((await base.list()).items).toHaveLength(1);
  });

  it("U09: never echoes crafted unknown conflict safeReason free text and keeps known safe reasons localized", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const sentinel = "SYNTHETIC_SECRET_SENTINEL_FREE_TEXT";
    const craftedReason = `Import blocked (${sentinel} crafted free text)`;

    expect(diagnoseConflictSafeReason(craftedReason)).toEqual({
      known: false,
      kind: "unknown",
      safeReason: null,
      explainKey: "mocef.conflict.explain.unknownReason",
      nextKey: "mocef.conflict.next.unknown",
    });
    expect(diagnoseConflictSafeReason("Import blocked (version_conflict)")).toMatchObject({
      known: true,
      kind: "version_conflict",
      safeReason: "Import blocked (version_conflict)",
      explainKey: "mocef.conflict.explain.version_conflict",
      nextKey: "mocef.conflict.next.version_conflict",
    });
    expect(diagnoseConflictSafeReason(MOCEF_POLICY_SAFE_REASON)).toMatchObject({
      known: true,
      kind: "risPolicy",
      safeReason: MOCEF_POLICY_SAFE_REASON,
      explainKey: "mocef.conflict.explain.risPolicy",
      nextKey: "mocef.conflict.next.risPolicy",
    });

    const existing = syntheticApp("u09-report-local", "u09-report-job", "U09 Report Existing Job");
    const base = createSessionApplicationRepository({ initial: [existing] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [existing]);
    openImportTab();

    const unknownReport = buildConflictReport({
      storage: "session",
      targetId: existing.localId,
      operationId: "u09-unknown-report-op",
      safeReason: craftedReason,
    });
    const parsedUnknown = parseMocefMarkdown(unknownReport.markdown);
    expect(parsedUnknown.kind).toBe("conflict");
    expect((parsedUnknown.document as MocefApplicationDocument).conflict?.safeReason).toBe(craftedReason);

    pasteAndPreview(unknownReport.markdown);
    const readOnly = await screen.findByRole("region", { name: "MOCEF-Konfliktbericht" });
    expect(readOnly.querySelector(".mocef-conflict-report__diagnosis")).toHaveTextContent(
      "Diagnose: Unbekannter Konfliktgrund. Der Import bleibt blockiert und nichts wird geändert; exportiere die Datei neu oder validiere sie erneut.",
    );
    expect(readOnly.querySelector(".mocef-conflict-report__next")).toHaveTextContent(
      "Der Import bleibt blockiert und nichts wird geändert; exportiere die Datei neu oder validiere sie erneut.",
    );
    expect(within(readOnly).queryByText("Grund:")).toBeNull();
    expect(readOnly.innerHTML).not.toContain(sentinel);
    expect(readOnly.textContent ?? "").not.toContain(sentinel);
    // The raw pasted document stays in the editable textarea, but no rendered
    // diagnosis/UI element outside that raw input may echo the free text.
    const textarea = screen.getByLabelText("MOCEF-Markdown einfügen") as HTMLTextAreaElement;
    expect(textarea.value).toContain(sentinel);
    const renderedClone = document.body.cloneNode(true) as HTMLElement;
    renderedClone.querySelectorAll("textarea").forEach((node) => node.remove());
    expect(renderedClone.textContent ?? "").not.toContain(sentinel);
    expect(within(readOnly).queryByText(new RegExp(sentinel))).toBeNull();
    expect(
      within(readOnly).getByText("Konfliktberichte sind nur informativ; es werden keine Daten geändert."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Konfliktbericht herunterladen/ })).toBeNull();
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(blobs).toHaveLength(0);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect((await base.list()).items).toHaveLength(1);

    // A known version-conflict safe reason still renders the canonical reason
    // and the localized diagnosis/next action instead of the unknown fallback.
    const knownReport = buildConflictReport({
      storage: "session",
      targetId: existing.localId,
      operationId: "u09-known-report-op",
      safeReason: "Import blocked (version_conflict)",
    });
    pasteAndPreview(knownReport.markdown);
    const knownReadOnly = await screen.findByRole("region", { name: "MOCEF-Konfliktbericht" });
    expect(within(knownReadOnly).getByText(/Import blocked \(version_conflict\)/)).toBeInTheDocument();
    expect(knownReadOnly.querySelector(".mocef-conflict-report__diagnosis")).toHaveTextContent(
      "Diagnose: Die Bewerbung wurde nach dem Export geändert. Sieh dir die aktuellen autorisierten Daten an und exportiere die Datei neu.",
    );
    expect(knownReadOnly.querySelector(".mocef-conflict-report__next")).toHaveTextContent(
      "Öffne die Bewerbung, um die aktuellen autorisierten Daten zu sehen, und exportiere anschließend eine aktualisierte Datei neu.",
    );
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(blobs).toHaveLength(0);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("U09: provides all conflict explanation/next, diagnosis, policy and count i18n keys in EN and DE", () => {
    const source = readFileSync(resolve(process.cwd(), "src/i18n.tsx"), "utf8");
    const enStart = source.indexOf("const en: Dict = {");
    const deStart = source.indexOf("const de: Dict = {");
    const translationsStart = source.indexOf("const translations:");
    expect(enStart).toBeGreaterThan(-1);
    expect(deStart).toBeGreaterThan(enStart);
    expect(translationsStart).toBeGreaterThan(deStart);
    const extractKeys = (block: string): Set<string> =>
      new Set(Array.from(block.matchAll(/^\s*"([^"]+)":/gm), (match) => match[1]));
    const enKeys = extractKeys(source.slice(enStart, deStart));
    const deKeys = extractKeys(source.slice(deStart, translationsStart));
    expect(enKeys.size).toBeGreaterThan(100);
    expect(deKeys.size).toBeGreaterThan(100);

    const explainKinds = [
      "generic",
      "duplicate",
      "version_conflict",
      "unknown_target",
      "storage_conflict",
      "unsupported",
      "blocked",
      "risPolicy",
      "unknownReason",
    ];
    const nextKinds = [
      "duplicate",
      "version_conflict",
      "unknown_target",
      "storage_conflict",
      "unsupported",
      "blocked",
      "risPolicy",
      "generic",
      "unknown",
    ];
    const countKinds = ["recognized", "effective", "policyBlocked", "conflict", "applied"];
    const requiredKeys = [
      ...explainKinds.map((kind) => `mocef.conflict.explain.${kind}`),
      ...nextKinds.map((kind) => `mocef.conflict.next.${kind}`),
      "mocef.conflict.diagnosis",
      "mocef.conflict.reportTitle",
      "mocef.conflict.readOnlyHint",
      "mocef.conflict.reportNoApply",
      "mocef.conflict.target",
      "mocef.conflict.expectedVersion",
      "mocef.conflict.actualVersion",
      "mocef.conflict.operationId",
      "mocef.conflict.safeReason",
      "mocef.policy.title",
      "mocef.policy.intro",
      "mocef.policy.cause",
      "mocef.policy.nextAction",
      "mocef.preview.counts.title",
      ...countKinds.flatMap((kind) => [
        `mocef.preview.counts.${kind}One`,
        `mocef.preview.counts.${kind}Other`,
      ]),
      "mocef.preview.status.unchanged",
    ];
    for (const key of requiredKeys) {
      expect(enKeys.has(key), `EN missing i18n key ${key}`).toBe(true);
      expect(deKeys.has(key), `DE missing i18n key ${key}`).toBe(true);
    }
  });
});
