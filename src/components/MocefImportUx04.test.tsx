import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import { parseMocefMarkdown } from "../lib/mocef/parser";
import type { MocefApplicationDocument } from "../lib/mocef/types";
import { createDemoDashboardApplications } from "../lib/demoData";

const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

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
      companyName: "UX04 Synthetic GmbH",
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

function createOperation(operationId: string, jobId: string, title: string): MocefApplicationDocument["operations"][number] {
  return {
    operationId,
    op: "create",
    input: {
      job: {
        jobId,
        title,
        companyName: "UX04 Created GmbH",
        location: ["Berlin"],
        source: ["manual"],
        jobOrigin: "manual",
      },
    },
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

function pasteAndPreview(markdown: string, label = "MOCEF-Markdown einfügen"): void {
  fireEvent.change(screen.getByLabelText(label), { target: { value: markdown } });
  fireEvent.click(
    screen.getByRole("button", {
      name: label === "MOCEF-Markdown einfügen" ? "Prüfen und Vorschau anzeigen" : "Validate and preview",
    }),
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
      return `blob:ux04-${blobs.length}`;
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

describe("JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-04 — compact preview and roundtrip", () => {
  it("keeps an unchanged selected_fields self-export as a read-only portfolio comparison without writes", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const app = syntheticApp("ux04-local-1", "ux04-job-1", "UX04 Existing Job");
    const base = createSessionApplicationRepository({ initial: [app] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [app]);
    openImportTab();

    // Old export (before any change) read back in the same workspace: the
    // read-only path never renders the changes preview or an apply control.
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "UX04 Existing Job" }));
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    await waitFor(() => expect(blobs).toHaveLength(1));
    const exported = await blobs[0].text();
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    pasteAndPreview(exported);

    const region = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(within(region).getByRole("status")).toHaveTextContent(
      "Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen.",
    );
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    const stored = await base.list();
    expect(stored.items).toHaveLength(1);
    expect(stored.items[0].version).toBe(app.version);
    expect(stored.items[0].notes).toBe(app.notes);
  });

  it("re-imports an unchanged full_authorized portfolio export as a read-only comparison without writes", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const first = syntheticApp("ux04-full-local-1", "ux04-full-job-1", "UX04 Full Job One");
    const second = syntheticApp("ux04-full-local-2", "ux04-full-job-2", "UX04 Full Job Two");
    const base = createSessionApplicationRepository({ initial: [first, second] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [first, second]);
    openImportTab();

    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    fireEvent.click(screen.getByRole("button", { name: "Vollständigen berechtigten Bestand exportieren" }));
    await waitFor(() => expect(blobs).toHaveLength(1));
    const exported = await blobs[0].text();
    const parsed = parseMocefMarkdown(exported);
    expect(parsed.kind).toBe("portfolio");
    expect((parsed.document as MocefApplicationDocument).exportScope).toBe("full_authorized");
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    pasteAndPreview(exported);

    const region = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(within(region).getByRole("status")).toHaveTextContent(
      "Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen.",
    );
    expect(within(region).getByText(/Umfang full_authorized/)).toBeInTheDocument();
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    const stored = await base.list();
    expect(stored.items).toHaveLength(2);
    expect(stored.items.every((storedApp) => storedApp.version === 1)).toBe(true);
  });

  it("applies an AI-changed update + create only after explicit confirmation and re-exports the changed state without duplicates", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const original = syntheticApp("ux04-local-1", "ux04-job-1", "UX04 Existing Job", {
      notes: "UX04 old note",
    });
    const repository = createSessionApplicationRepository({
      initial: [original],
      idFactory: () => "ux04-created-local",
      now: () => "2026-12-08T12:00:00Z",
    });
    renderWorkspace(repository, [original]);
    openImportTab();

    const aiChanged = changesDocument("ux04-ai-changes", [
      {
        operationId: "ux04-update-op",
        op: "update",
        target: { storage: "session", id: original.localId },
        expectedVersion: original.version,
        changes: { notes: "UX04 updated note" },
      },
      createOperation("ux04-create-op", "ux04-created-job", "UX04 Created Job"),
    ]);
    pasteAndPreview(serializeApplicationDocument(aiChanged));

    // Compact overview/readiness card with existing count pills and concise summary.
    const overview = await screen.findByRole("region", { name: "Importvorschau" });
    expect(within(overview).getByText("Importvorschau")).toBeInTheDocument();
    expect(within(overview).getByText("Bereit zur Bestätigung")).toBeInTheDocument();
    expect(within(overview).getByText("2 wirksame Änderungen · 0 Blocker")).toBeInTheDocument();
    expect(within(overview).getByText("Bestand: 1 → 2")).toBeInTheDocument();
    expect(screen.getByText("Neu: 1")).toBeInTheDocument();
    expect(screen.getByText("Update: 1")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Konflikte" })).toBeNull();

    const list = document.querySelector(".mocef-preview__list") as HTMLElement;
    const rows = list.querySelectorAll(":scope > li");
    expect(rows).toHaveLength(2);
    for (const row of Array.from(rows)) {
      const details = row.querySelector("details") as HTMLDetailsElement;
      expect(details).not.toBeNull();
      expect(details.open).toBe(false);
      // No nested second <details> (Diff content lives directly in the item details).
      expect(row.querySelectorAll("details")).toHaveLength(1);
      expect(within(details).getByText("Vorher/Nachher anzeigen")).toBeInTheDocument();
      expect((details.querySelector("summary") as HTMLElement).tagName).toBe("SUMMARY");
    }
    expect(screen.getByText("UX04 Created Job")).toBeInTheDocument();
    expect(screen.getByText("session: ux04-local-1")).toBeInTheDocument();

    const updateRow = Array.from(rows).find((row) => row.textContent?.includes("Update")) as HTMLElement;
    const updateDetails = updateRow.querySelector("details") as HTMLDetailsElement;
    fireEvent.click(updateDetails.querySelector("summary") as HTMLElement);
    expect(updateDetails.open).toBe(true);
    expect(within(updateDetails).getByText("Vorher")).toBeInTheDocument();
    expect(within(updateDetails).getByText("Nachher")).toBeInTheDocument();
    const beforeAfter = Array.from(updateDetails.querySelectorAll("strong")).map((node) => node.textContent);
    expect(beforeAfter).toEqual(expect.arrayContaining(["Vorher", "Nachher"]));
    expect(within(updateDetails).getByText(/"UX04 old note"/)).toBeInTheDocument();
    expect(within(updateDetails).getByText(/"UX04 updated note"/)).toBeInTheDocument();

    // No auto-apply: disabled until explicit confirmation.
    const apply = screen.getByRole("button", { name: "Bestätigten Import anwenden" });
    expect(apply).toBeDisabled();
    expect((await repository.list()).items).toHaveLength(1);
    fireEvent.click(
      screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."),
    );
    expect(apply).toBeEnabled();
    fireEvent.click(apply);
    expect(await screen.findByText("Der Import wurde atomar im Session-Repository angewendet.")).toBeInTheDocument();
    expect(screen.getByText("1 neu, 1 aktualisiert, 0 unverändert · Bestand 1 → 2.")).toBeInTheDocument();

    const stored = await repository.list();
    expect(stored.items).toHaveLength(2);
    const updated = stored.items.find((app) => app.localId === original.localId);
    expect(updated?.notes).toBe("UX04 updated note");
    expect(updated?.version).toBe(original.version + 1);
    const created = stored.items.filter((app) => app.job.jobId === "ux04-created-job");
    expect(created).toHaveLength(1);
    expect(created[0].job.title).toBe("UX04 Created Job");

    // Re-export from the same workspace: change visible, created job appears once.
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    fireEvent.click(screen.getByLabelText("Freitextnotizen"));
    fireEvent.click(screen.getByRole("button", { name: "Vollständigen berechtigten Bestand exportieren" }));
    await waitFor(() => expect(blobs).toHaveLength(1));
    const reexported = parseMocefMarkdown(await blobs[0].text());
    expect(reexported.kind).toBe("portfolio");
    const snapshots = (reexported.document as MocefApplicationDocument).snapshot;
    expect(snapshots).toHaveLength(2);
    expect(snapshots.filter((snapshot) => snapshot.job.jobId === "ux04-job-1")).toHaveLength(1);
    expect(snapshots.find((snapshot) => snapshot.applicationId === original.localId)?.notes).toBe(
      "UX04 updated note",
    );
    const createdSnapshots = snapshots.filter((snapshot) => snapshot.job.jobId === "ux04-created-job");
    expect(createdSnapshots).toHaveLength(1);
    expect(createdSnapshots[0].job.title).toBe("UX04 Created Job");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("manages version conflict, duplicate and unknown target in the dedicated conflict section, downloads reports and recovers after correction", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const SENSITIVE_NOTE = "SENSITIVE_NOTE_XYZ";
    const SENSITIVE_EMAIL = "sensitive.contact@example.invalid";
    const SENSITIVE_CONTACT = "SENSITIVE_CONTACT_XYZ";
    const SENSITIVE_SALARY = 987654;
    const protectedApp = syntheticApp("ux04-conflict-local", "ux04-conflict-job", "UX04 Protected Job", {
      notes: `${SENSITIVE_NOTE} Protected existing note`,
      contact: { name: SENSITIVE_CONTACT, email: SENSITIVE_EMAIL, phone: "+49 555 0199" },
      salary: { expectation: { amount: SENSITIVE_SALARY, currency: "EUR", period: "year" } },
    });
    const base = createSessionApplicationRepository({ initial: [protectedApp] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [protectedApp]);
    openImportTab();

    const conflicted = changesDocument("ux04-conflicts", [
      {
        operationId: "conflict-version-op",
        op: "update",
        target: { storage: "session", id: protectedApp.localId },
        expectedVersion: protectedApp.version + 2,
        changes: { notes: "MUST NOT OVERWRITE" },
      },
      createOperation("conflict-duplicate-op", protectedApp.job.jobId, "UX04 Duplicate Job"),
      {
        operationId: "conflict-unknown-op",
        op: "update",
        target: { storage: "session", id: "ux04-missing-local" },
        expectedVersion: 1,
        changes: { notes: "Nope" },
      },
    ]);
    pasteAndPreview(serializeApplicationDocument(conflicted));

    expect(await screen.findByText("Versionskonflikt: 1")).toBeInTheDocument();
    expect(screen.getByText("Duplikat: 1")).toBeInTheDocument();
    expect(screen.getByText("Unbekanntes Ziel: 1")).toBeInTheDocument();
    const overview = screen.getByRole("region", { name: "Importvorschau" });
    expect(within(overview).getByText("Import blockiert")).toBeInTheDocument();
    expect(within(overview).getByText("0 wirksame Änderungen · 3 Blocker")).toBeInTheDocument();
    expect(within(overview).getByText("Bestand: 1 (unverändert; Import blockiert)")).toBeInTheDocument();

    // Blocking conflicts are not duplicated in the normal item list.
    expect(document.querySelector(".mocef-preview__list")).toBeNull();
    expect(screen.getByText(/Nur blockierende Konflikte vorhanden/)).toBeInTheDocument();

    const conflicts = screen.getByRole("region", { name: "Konflikte" });
    expect(within(conflicts).getByText(/Blockierende Konflikte verhindern den Import/)).toBeInTheDocument();
    expect(within(conflicts).getByText(/Aktualisiere und exportiere die Datei neu oder lade einen Konfliktbericht herunter/)).toBeInTheDocument();
    expect(within(conflicts).queryByText(/^Nichts wird überschrieben\. Aktualisiere/)).toBeNull();
    expect(within(conflicts).getByText("Versionskonflikt (1)")).toBeInTheDocument();
    expect(within(conflicts).getByText("Duplikat (1)")).toBeInTheDocument();
    expect(within(conflicts).getByText("Unbekanntes Ziel (1)")).toBeInTheDocument();
    const conflictRows = within(conflicts).getAllByRole("listitem").filter((item) =>
      item.classList.contains("mocef-conflicts__item"),
    );
    expect(conflictRows).toHaveLength(3);
    for (const row of conflictRows) {
      expect(row.querySelector("details")).toBeNull();
    }
    const versionRow = conflictRows.find((row) => row.textContent?.includes("Versionskonflikt")) as HTMLElement;
    expect(within(versionRow).getByText("session: ux04-conflict-local")).toBeInTheDocument();
    expect(within(versionRow).getByText("Erwartete Version")).toBeInTheDocument();
    expect(within(versionRow).getByText("3")).toBeInTheDocument();
    expect(within(versionRow).getByText("Aktuelle Version")).toBeInTheDocument();
    expect(within(versionRow).getByText("1")).toBeInTheDocument();
    expect(within(versionRow).queryByText("Erwartete Version 3, aktuelle Version 1")).toBeNull();
    expect(within(versionRow).queryByText(/Expected version 3, current 1/)).toBeNull();
    expect(
      within(versionRow).getByText(
        "Die Bewerbung wurde nach dem Export geändert. Sieh dir die aktuellen autorisierten Daten an und exportiere die Datei neu.",
      ),
    ).toBeInTheDocument();
    expect(
      within(versionRow).getByText(
        "Öffne die Bewerbung, um die aktuellen autorisierten Daten zu sehen, und exportiere anschließend eine aktualisierte Datei neu.",
      ),
    ).toBeInTheDocument();
    expect(within(versionRow).queryByText(/Es wird nichts überschrieben/)).toBeNull();
    expect(within(versionRow).queryByText("MUST NOT OVERWRITE")).toBeNull();
    const duplicateRow = conflictRows.find((row) => row.textContent?.includes("Duplikat")) as HTMLElement;
    expect(
      within(duplicateRow).getByText(
        "Für diesen Job existiert bereits eine Bewerbung. Öffne und vergleiche das bestehende Ziel; es wird nie stillschweigend ersetzt.",
      ),
    ).toBeInTheDocument();
    expect(
      within(duplicateRow).getByText(
        "Öffne die bestehende Bewerbung zum Vergleich; ersetze sie nie stillschweigend.",
      ),
    ).toBeInTheDocument();
    expect(within(duplicateRow).queryByText("Für diese Stelle existiert bereits eine Bewerbung.")).toBeNull();
    expect(within(duplicateRow).queryByText(/An application for this job already exists/)).toBeNull();
    expect(within(duplicateRow).getByText("session: ux04-conflict-job")).toBeInTheDocument();
    const unknownRow = conflictRows.find((row) => row.textContent?.includes("Unbekanntes Ziel")) as HTMLElement;
    expect(
      within(unknownRow).getByText(
        "Die Ziel-Bewerbung wurde nicht gefunden. Prüfe Datenquelle und Ziel-ID in der Datei; es wird nichts angelegt.",
      ),
    ).toBeInTheDocument();
    expect(
      within(unknownRow).getByText(
        "Prüfe Datenquelle und ID in der Datei, bevor du erneut importierst.",
      ),
    ).toBeInTheDocument();
    expect(within(unknownRow).queryByText("Die Zielbewerbung wurde nicht gefunden.")).toBeNull();
    expect(within(unknownRow).queryByText(/Target application was not found/)).toBeNull();

    // Apply stays blocked before and after ticking the generic confirmation box.
    const apply = screen.getByRole("button", { name: "Bestätigten Import anwenden" });
    expect(apply).toBeDisabled();
    expect(screen.getByText(/Bestätigen und Anwenden sind erst möglich/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."),
    );
    expect(apply).toBeDisabled();
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    const storedBefore = await base.list();
    expect(storedBefore.items[0].notes).toBe(`${SENSITIVE_NOTE} Protected existing note`);
    expect(storedBefore.items[0].version).toBe(protectedApp.version);

    // Individual and bulk conflict reports: valid, read-only, no PII.
    const singleButtons = within(conflicts).getAllByRole("button", {
      name: "Konfliktbericht herunterladen",
    });
    expect(singleButtons).toHaveLength(3);
    fireEvent.click(singleButtons[0]);
    await waitFor(() => expect(blobs).toHaveLength(1));
    const singleMarkdown = await blobs[0].text();
    const singleParsed = parseMocefMarkdown(singleMarkdown);
    expect(singleParsed.kind).toBe("conflict");
    const singleDocument = singleParsed.document as MocefApplicationDocument;
    expect(singleDocument.format).toBe("mays.application-exchange");
    expect(singleDocument.schemaVersion).toBe(1);
    expect(singleDocument.kind).toBe("conflict");
    expect(singleDocument.exportScope).toBe("conflict_report");
    expect(singleDocument.snapshot).toEqual([]);
    expect(singleDocument.operations).toEqual([]);
    const singleConflict = singleDocument.conflict;
    expect(singleConflict?.target).toEqual({ storage: "session", id: protectedApp.localId });
    expect(singleConflict?.operationId).toBe("conflict-version-op");
    expect(singleConflict?.expectedVersion).toBe(protectedApp.version + 2);
    expect(singleConflict?.actualVersion).toBe(protectedApp.version);
    expect(singleConflict?.safeReason).toBe("Import blocked (version_conflict)");
    expect(singleMarkdown).not.toContain("MUST NOT OVERWRITE");
    expect(singleMarkdown).not.toContain("Protected existing note");
    expect(singleMarkdown).not.toContain(SENSITIVE_NOTE);
    expect(singleMarkdown).not.toContain(SENSITIVE_EMAIL);
    expect(singleMarkdown).not.toContain(SENSITIVE_CONTACT);
    expect(singleMarkdown).not.toContain(String(SENSITIVE_SALARY));
    expect(singleMarkdown).not.toContain("contact@example");
    expect(await screen.findByText("Konfliktbericht heruntergeladen.")).toBeInTheDocument();
    expect(document.querySelector(".mocef-ok__detail")).toBeNull();
    expect(screen.queryByText(/Der Import wurde atomar/)).toBeNull();

    const downloadAll = within(conflicts).getByRole("button", {
      name: "Alle Konfliktberichte herunterladen",
    });
    fireEvent.click(downloadAll);
    await waitFor(() => expect(blobs).toHaveLength(4));
    for (const blob of blobs.slice(1)) {
      const markdown = await blob.text();
      const parsed = parseMocefMarkdown(markdown);
      expect(parsed.kind).toBe("conflict");
      const document = parsed.document as MocefApplicationDocument;
      expect(document.format).toBe("mays.application-exchange");
      expect(document.schemaVersion).toBe(1);
      expect(document.kind).toBe("conflict");
      expect(document.exportScope).toBe("conflict_report");
      expect(document.snapshot).toEqual([]);
      expect(document.operations).toEqual([]);
      expect(document.conflict?.target.storage).toBe("session");
      expect(document.conflict?.operationId).toBeTruthy();
      expect(document.conflict?.safeReason).toMatch(/^Import blocked /);
      expect(markdown).not.toContain("MUST NOT OVERWRITE");
      expect(markdown).not.toContain("Protected existing note");
      expect(markdown).not.toContain(SENSITIVE_NOTE);
      expect(markdown).not.toContain(SENSITIVE_EMAIL);
      expect(markdown).not.toContain(SENSITIVE_CONTACT);
      expect(markdown).not.toContain(String(SENSITIVE_SALARY));
      expect(markdown).not.toContain("contact@example");
    }
    expect(await screen.findByText("3 Konfliktberichte heruntergeladen.")).toBeInTheDocument();
    // Downloads never apply or mutate anything.
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(apply).toBeDisabled();
    const storedAfterDownloads = await base.list();
    expect(storedAfterDownloads.items).toHaveLength(1);
    expect(storedAfterDownloads.items[0].version).toBe(protectedApp.version);

    // Corrected document (version adjusted, unknown target dropped): preview is
    // conflict-free and becomes applicable again.
    const corrected = changesDocument("ux04-corrected", [
      {
        operationId: "ux04-corrected-update",
        op: "update",
        target: { storage: "session", id: protectedApp.localId },
        expectedVersion: protectedApp.version,
        changes: { notes: "Corrected note" },
      },
      createOperation("ux04-corrected-create", "ux04-corrected-job", "UX04 Corrected Job"),
    ]);
    pasteAndPreview(serializeApplicationDocument(corrected));
    expect(await screen.findByText("Update: 1")).toBeInTheDocument();
    // A new preview supersedes the stale conflict-report download message.
    expect(screen.queryByText("3 Konfliktberichte heruntergeladen.")).toBeNull();
    expect(screen.queryByText("Konfliktbericht heruntergeladen.")).toBeNull();
    expect(screen.getByText("Neu: 1")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Konflikte" })).toBeNull();
    const correctedOverview = screen.getByRole("region", { name: "Importvorschau" });
    expect(within(correctedOverview).getByText("Bereit zur Bestätigung")).toBeInTheDocument();
    expect(within(correctedOverview).getByText("2 wirksame Änderungen · 0 Blocker")).toBeInTheDocument();
    fireEvent.click(
      screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."),
    );
    const correctedApply = screen.getByRole("button", { name: "Bestätigten Import anwenden" });
    expect(correctedApply).toBeEnabled();
    fireEvent.click(correctedApply);
    expect(await screen.findByText("Der Import wurde atomar im Session-Repository angewendet.")).toBeInTheDocument();
    const storedAfterApply = await base.list();
    expect(storedAfterApply.items).toHaveLength(2);
    expect(storedAfterApply.items.find((app) => app.localId === protectedApp.localId)?.notes).toBe(
      "Corrected note",
    );
    expect(storedAfterApply.items.filter((app) => app.job.jobId === "ux04-corrected-job")).toHaveLength(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("blocks remote preview/apply without writes or workflow controls", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const app = syntheticApp("ux04-remote-local", "ux04-remote-job", "UX04 Remote Job");
    const base = createSessionApplicationRepository({ initial: [app] });
    const updateSpy = vi.fn();
    const createSpy = vi.fn();
    const repository = { ...base, update: updateSpy, create: createSpy };
    renderWorkspace(repository, [app], "remote");
    openImportTab();
    // Before a preview exists, the import panel shows the single remote warning.
    expect(screen.getAllByText(/Remote-Schreiboperationen blockiert/)).toHaveLength(1);
    expect(screen.getByText(/Remote-Schreiboperationen blockiert/)).toHaveAttribute("role", "status");

    const remoteDocument = changesDocument("ux04-remote-changes", [
      {
        operationId: "ux04-remote-update",
        op: "update",
        target: { storage: "ris", id: app.localId },
        expectedVersion: app.version,
        changes: { notes: "Remote must not write" },
      },
      createOperation("ux04-remote-create", "ux04-remote-new-job", "UX04 Remote New Job"),
    ]);
    pasteAndPreview(serializeApplicationDocument(remoteDocument));

    expect(await screen.findByText("Blockiert: 2")).toBeInTheDocument();
    // The preview warning is the only remote warning/announcement rendered.
    expect(screen.getAllByText(/Remote-Schreiboperationen blockiert/)).toHaveLength(1);
    expect(
      screen
        .getAllByRole("alert")
        .filter((element) => element.textContent?.includes("Remote-Schreiboperationen blockiert")),
    ).toHaveLength(1);
    const overview = screen.getByRole("region", { name: "Importvorschau" });
    expect(within(overview).getByText("Import blockiert")).toBeInTheDocument();
    expect(within(overview).getByText("0 wirksame Änderungen · 2 Blocker")).toBeInTheDocument();
    expect(within(overview).getByText("Bestand: 1 (unverändert; Import blockiert)")).toBeInTheDocument();
    // U01/U02: valid remote proposals are policy-blocked, never real conflicts.
    const countsList = within(overview).getByRole("list", { name: "Ergebnis des Imports" });
    expect(within(countsList).getByText("2 erkannte Operationen")).toBeInTheDocument();
    expect(within(countsList).getByText("0 wirksame Operationen")).toBeInTheDocument();
    expect(within(countsList).getByText("2 durch Richtlinie blockierte Operationen")).toBeInTheDocument();
    expect(within(countsList).getByText("0 widersprüchliche oder ungültige Operationen")).toBeInTheDocument();
    expect(within(countsList).getByText("0 angewendete Operationen")).toBeInTheDocument();
    expect(
      within(overview).getByText(
        "Die Datei ist gültig. Die automatische Übernahme in deinen RIS-Speicher ist derzeit nicht aktiviert. Deine bestehenden Daten bleiben unverändert.",
      ),
    ).toHaveAttribute("role", "status");
    expect(screen.queryByRole("region", { name: "Konflikte" })).toBeNull();
    expect(
      screen.getByText(
        "Alle erkannten Änderungen sind durch die RIS-Richtlinie blockiert; nichts wird angewendet.",
      ),
    ).toBeInTheDocument();
    const policy = screen.getByRole("region", { name: "RIS-Richtlinienblockade" });
    expect(
      within(policy).getByText(
        "Diese Operationen werden als gültige Vorschläge erkannt, aber die automatische Übernahme in deinen RIS-Speicher ist derzeit nicht aktiviert. Es wird nichts angewendet und nichts geändert.",
      ),
    ).toBeInTheDocument();
    const policyRows = within(policy).getAllByRole("listitem");
    expect(policyRows).toHaveLength(2);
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
    expect(within(policy).getByText("Geplante Aktion: Aktualisieren")).toBeInTheDocument();
    expect(within(policy).getByText("Geplante Aktion: Neu")).toBeInTheDocument();
    expect(within(policy).getByText("ris: ux04-remote-local")).toBeInTheDocument();
    expect(policy.querySelectorAll(".mocef-conflicts__item")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Kontrollierten Workflow öffnen" })).toBeNull();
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
    expect(stored.items).toHaveLength(1);
    expect(stored.items[0].version).toBe(app.version);
    expect(fetchSpy).not.toHaveBeenCalled();

    // A real unknown target stays a real conflict beside the policy section and
    // suppresses the "valid file" statement.
    const mixedDocument = changesDocument("ux04-remote-mixed", [
      {
        operationId: "ux04-remote-mixed-update",
        op: "update",
        target: { storage: "ris", id: app.localId },
        expectedVersion: app.version,
        changes: { notes: "Remote must not write" },
      },
      {
        operationId: "ux04-remote-mixed-unknown",
        op: "update",
        target: { storage: "ris", id: "ux04-missing-remote" },
        expectedVersion: 1,
        changes: { notes: "Unknown remote target" },
      },
    ]);
    pasteAndPreview(serializeApplicationDocument(mixedDocument));
    expect(await screen.findByText("Unbekanntes Ziel: 1")).toBeInTheDocument();
    expect(screen.getByText("Blockiert: 1")).toBeInTheDocument();
    const mixedOverview = screen.getByRole("region", { name: "Importvorschau" });
    expect(within(mixedOverview).getByText("0 wirksame Änderungen · 2 Blocker")).toBeInTheDocument();
    const mixedCounts = within(mixedOverview).getByRole("list", { name: "Ergebnis des Imports" });
    expect(within(mixedCounts).getByText("2 erkannte Operationen")).toBeInTheDocument();
    expect(within(mixedCounts).getByText("1 durch Richtlinie blockierte Operation")).toBeInTheDocument();
    expect(within(mixedCounts).getByText("1 widersprüchliche oder ungültige Operation")).toBeInTheDocument();
    const mixedPolicy = screen.getByRole("region", { name: "RIS-Richtlinienblockade" });
    expect(within(mixedPolicy).getAllByRole("listitem")).toHaveLength(1);
    const mixedConflicts = screen.getByRole("region", { name: "Konflikte" });
    expect(within(mixedConflicts).getByText("Unbekanntes Ziel (1)")).toBeInTheDocument();
    expect(
      within(mixedConflicts).getByText(
        "Die Ziel-Bewerbung wurde nicht gefunden. Prüfe Datenquelle und Ziel-ID in der Datei; es wird nichts angelegt.",
      ),
    ).toBeInTheDocument();
    expect(within(mixedConflicts).queryByText(/RIS-Richtlinienblockade/)).toBeNull();
    expect(within(mixedConflicts).queryByText(/Geplante Aktion/)).toBeNull();
    expect(
      screen.queryByText(
        "Die Datei ist gültig. Die automatische Übernahme in deinen RIS-Speicher ist derzeit nicht aktiviert. Deine bestehenden Daten bleiben unverändert.",
      ),
    ).toBeNull();
    expect(screen.getByRole("button", { name: "Bestätigten Import anwenden" })).toBeDisabled();
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect((await base.list()).items).toHaveLength(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("uses DE singular/plural summary lines and localizes known conflict reasons while leaving unknown reasons unchanged", async () => {
    const app = syntheticApp("ux04-de-l10n-local", "ux04-de-l10n-job", "UX04 DE L10n Job", { version: 2 });
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderWorkspace(repository, [app]);
    openImportTab();

    pasteAndPreview(
      serializeApplicationDocument(
        changesDocument("ux04-de-single", [
          createOperation("ux04-de-single-op", "ux04-de-single-job", "UX04 Single Job"),
        ]),
      ),
    );
    const singleOverview = await screen.findByRole("region", { name: "Importvorschau" });
    await waitFor(() =>
      expect(within(singleOverview).getByText("1 wirksame Änderung · 0 Blocker")).toBeInTheDocument(),
    );

    pasteAndPreview(
      serializeApplicationDocument(
        changesDocument("ux04-de-conflicts", [
          {
            operationId: "ux04-de-version",
            op: "update",
            target: { storage: "session", id: app.localId },
            expectedVersion: 999,
            changes: { notes: "DE stale" },
          },
          {
            operationId: "ux04-de-storage",
            op: "update",
            target: { storage: "ris", id: "remote-1" },
            expectedVersion: 1,
            changes: { notes: "DE storage" },
          },
          {
            operationId: "ux04-de-history",
            op: "append_history",
            target: { storage: "session", id: app.localId },
            expectedVersion: app.version,
            event: { kind: "note", id: "de-note-1", at: "2026-12-08T11:00:00Z", text: "Note" },
          },
          {
            operationId: "ux04-de-unknown-reason",
            op: "update",
            target: { storage: "session", id: app.localId },
            expectedVersion: app.version,
            changes: { documents: { coverLetterVersions: [] } },
          },
        ]),
      ),
    );
    const conflicts = await screen.findByRole("region", { name: "Konflikte" });
    const overview = screen.getByRole("region", { name: "Importvorschau" });
    expect(within(overview).getByText("0 wirksame Änderungen · 4 Blocker")).toBeInTheDocument();
    // Version conflicts show expected/current version in the meta rows only.
    const versionConflictRow = within(conflicts)
      .getAllByRole("listitem")
      .find((item) => item.classList.contains("mocef-conflicts__item") && item.classList.contains("is-version_conflict")) as HTMLElement;
    expect(within(versionConflictRow).getByText("Erwartete Version")).toBeInTheDocument();
    expect(within(versionConflictRow).getByText("Aktuelle Version")).toBeInTheDocument();
    expect(within(versionConflictRow).getByText("999")).toBeInTheDocument();
    expect(within(versionConflictRow).getByText("2")).toBeInTheDocument();
    expect(within(conflicts).queryByText("Erwartete Version 999, aktuelle Version 2")).toBeNull();
    expect(within(conflicts).queryByText(/Expected version 999/)).toBeNull();
    // Storage conflicts hide the redundant reason and use the action-oriented explanation.
    expect(
      within(conflicts).getByText("Der Zielspeicher passt nicht zum aktiven Repository. Es wird nichts geschrieben."),
    ).toBeInTheDocument();
    expect(within(conflicts).queryByText(/Target storage does not match/)).toBeNull();
    // Unsupported reasons stay visible and are localized when known.
    expect(within(conflicts).getByText("Verlauf kann keinem Entwurf hinzugefügt werden")).toBeInTheDocument();
    expect(within(conflicts).queryByText("History cannot be added to a draft")).toBeNull();
    // Unknown reasons pass through unchanged.
    expect(
      within(conflicts).getByText("Update cannot replace cover-letter versions; use add_cover_letter_version"),
    ).toBeInTheDocument();
  });

  it("localizes the needs_confirmation reason in normal item details (DE), default collapsed", async () => {
    const app = syntheticApp("ux04-needs-confirm-de", "ux04-needs-confirm-job-de", "UX04 DE Confirm Job");
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderWorkspace(repository, [app]);
    openImportTab();

    pasteAndPreview(
      serializeApplicationDocument(
        changesDocument("ux04-needs-confirm-de-doc", [
          {
            operationId: "ux04-needs-confirm-de-op",
            op: "transition_status",
            target: { storage: "session", id: app.localId },
            expectedVersion: app.version,
            to: "submitted",
            at: "2026-12-08T11:00:00Z",
          },
        ]),
      ),
    );

    const overview = await screen.findByRole("region", { name: "Importvorschau" });
    expect(within(overview).getByText(/Bestätigung erforderlich/)).toBeInTheDocument();
    const row = document.querySelector(".mocef-preview__item") as HTMLElement;
    expect(row).not.toBeNull();
    expect(within(row).getByText("Statuswechsel")).toBeInTheDocument();
    const details = row.querySelector("details") as HTMLDetailsElement;
    expect(details).not.toBeNull();
    expect(details.open).toBe(false);
    fireEvent.click(details.querySelector("summary") as HTMLElement);
    expect(details.open).toBe(true);
    expect(within(details).getByText("Einreichung erfordert ausdrückliche Benutzerbestätigung")).toBeInTheDocument();
    expect(within(details).queryByText("Submission requires explicit user confirmation")).toBeNull();
  });

  it("localizes the needs_confirmation reason consistently in normal item details (EN), default collapsed", async () => {
    localStorage.setItem("mj-lang", "en");
    const app = syntheticApp("ux04-needs-confirm-en", "ux04-needs-confirm-job-en", "UX04 EN Confirm Job");
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderWorkspace(repository, [app]);
    fireEvent.click(screen.getByRole("button", { name: "Open MOCEF workspace" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import preview" }));
    fireEvent.change(screen.getByLabelText("Paste MOCEF Markdown"), {
      target: {
        value: serializeApplicationDocument(
          changesDocument("ux04-needs-confirm-en-doc", [
            {
              operationId: "ux04-needs-confirm-en-op",
              op: "transition_status",
              target: { storage: "session", id: app.localId },
              expectedVersion: app.version,
              to: "submitted",
              at: "2026-12-08T11:00:00Z",
            },
          ]),
        ),
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Validate and preview" }));

    const overview = await screen.findByRole("region", { name: "Import preview" });
    expect(within(overview).getByText(/Confirmation required/)).toBeInTheDocument();
    const row = document.querySelector(".mocef-preview__item") as HTMLElement;
    expect(row).not.toBeNull();
    expect(within(row).getByText("Status change")).toBeInTheDocument();
    const details = row.querySelector("details") as HTMLDetailsElement;
    expect(details).not.toBeNull();
    expect(details.open).toBe(false);
    fireEvent.click(details.querySelector("summary") as HTMLElement);
    expect(details.open).toBe(true);
    expect(within(details).getByText("Submission requires explicit user confirmation")).toBeInTheDocument();
    expect(within(details).queryByText("Einreichung erfordert ausdrückliche Benutzerbestätigung")).toBeNull();
  });
});

describe("JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-04 — compact preview CSS and labels", () => {
  it("guards default-collapsed details, 44px summary targets, focus-visible and responsive no-overflow rules", () => {
    expect(css).toMatch(/\.mocef-preview__details > summary\s*\{[^}]*min-height:\s*44px;/s);
    expect(css).toMatch(/\.mocef-preview__details > summary\s*\{[^}]*cursor:\s*pointer;/s);
    const detailsSummaryRule = css.match(/\.mocef-preview__details > summary\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(detailsSummaryRule).toMatch(/color:\s*var\(--brand-dark\);/);
    expect(detailsSummaryRule).not.toMatch(/color:\s*var\(--accent\);/);
    const diffSummaryRule = css.match(/\.mocef-preview__diff summary\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(diffSummaryRule).toMatch(/color:\s*var\(--brand-dark\);/);
    expect(diffSummaryRule).not.toMatch(/color:\s*var\(--accent\);/);
    expect(css).toMatch(/\.mocef-preview__details > summary:hover,[\s\S]*?color:\s*var\(--text\);/);
    expect(css).toMatch(
      /\.mocef-preview__details > summary:focus-visible,[\s\S]*?outline:\s*3px solid var\(--brand-dark\);/,
    );
    expect(css).toMatch(/\.mocef-preview__overview-head\s*\{[^}]*flex-wrap:\s*wrap;/s);
    expect(css).toMatch(/\.mocef-preview__overview-head\s*\{[^}]*min-width:\s*0;/s);
    expect(css).toMatch(/\.mocef-preview__meta\s*\{[^}]*overflow-wrap:\s*anywhere;/s);
    expect(css).toMatch(/\.mocef-preview__diff-grid\s*\{[^}]*grid-template-columns:\s*1fr 1fr;[^}]*min-width:\s*0;/s);
    expect(css).toMatch(
      /@media \(max-width: 700px\)\s*\{[\s\S]*?\.mocef-preview__diff-grid\s*\{[^}]*grid-template-columns:\s*1fr;/,
    );
    expect(css).toMatch(/\.mocef-conflicts__meta\s*\{[^}]*flex-wrap:\s*wrap;[^}]*\}/s);
    expect(css).toMatch(/\.mocef-conflicts__meta dd\s*\{[^}]*overflow-wrap:\s*anywhere;/s);
    expect(css).toMatch(/\.mocef-conflicts__download, \.mocef-conflicts__download-all\s*\{[^}]*min-height:\s*44px;/s);
    const downloadAllRule = css.match(/\n\.mocef-conflicts__download-all\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(downloadAllRule).toMatch(/border-color:\s*var\(--brand-dark\);/);
    expect(downloadAllRule).toMatch(/font-weight:\s*700;/);
    expect(css).toMatch(
      /\.mocef-preview__actions \.letter-btn,\s*\.mocef-preview__actions \.btn-ghost,\s*\.mocef-conflicts__download,\s*\.mocef-conflicts__download-all\s*\{[^}]*width:\s*100%;/s,
    );
    // Round 04: bounded preview/conflict lists, sticky reachable actions and
    // collapsed manual raw editor contract.
    const previewListRule = css.match(/\.mocef-preview__list\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(previewListRule).toMatch(/max-height:\s*min\(420px,\s*55vh\);/);
    expect(previewListRule).toMatch(/overflow-y:\s*auto;/);
    expect(previewListRule).toMatch(/overscroll-behavior:\s*contain;/);
    expect(previewListRule).toMatch(/padding-right:\s*4px;/);
    const conflictsListRule = css.match(/\.mocef-conflicts__list\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(conflictsListRule).toMatch(/max-height:\s*min\(360px,\s*48vh\);/);
    expect(conflictsListRule).toMatch(/overflow-y:\s*auto;/);
    expect(conflictsListRule).toMatch(/overscroll-behavior:\s*contain;/);
    expect(conflictsListRule).toMatch(/padding-right:\s*4px;/);
    const actionsRule = css.match(/\.mocef-preview__actions\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(actionsRule).toMatch(/position:\s*sticky;/);
    expect(actionsRule).toMatch(/bottom:\s*8px;/);
    expect(actionsRule).toMatch(/z-index:\s*2;/);
    expect(actionsRule).toMatch(/background:\s*var\(--surface\);/);
    expect(actionsRule).toMatch(/border-top:\s*1px solid var\(--border\);/);
    expect(actionsRule).toMatch(/align-items:\s*flex-start;/);
    expect(actionsRule).toMatch(/padding:\s*8px 0 4px;/);
    const blockedHintRule = css.match(/\.mocef-preview__blocked-hint\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(blockedHintRule).toMatch(/flex-basis:\s*100%;/);
    expect(blockedHintRule).toMatch(/overflow-wrap:\s*anywhere;/);
    expect(css).toMatch(
      /@media \(max-width: 700px\)\s*\{[\s\S]*?\.mocef-preview__list,\s*\.mocef-conflicts__list\s*\{[^}]*max-height:\s*300px;/,
    );
    const rawSummaryRule = css.match(/\.mocef-import__raw > summary\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(rawSummaryRule).toMatch(/min-height:\s*44px;/);
    expect(rawSummaryRule).toMatch(/cursor:\s*pointer;/);
    expect(rawSummaryRule).toMatch(/color:\s*var\(--brand-dark\);/);
    expect(rawSummaryRule).not.toMatch(/color:\s*var\(--accent\);/);
    expect(css).toMatch(/\.mocef-import__raw > summary:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--brand-dark\);/);
    // Reduced motion remains covered by the existing workspace rule.
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.mocef-workspace \*,\s*\.mocef-help-dialog \*\s*\{[^}]*transition:\s*none !important;[^}]*animation:\s*none !important;/s);
    // Round 05: the intentional policy/conflict separation, counts, diagnosis
    // and provenance additions wrap on narrow viewports and keep the sticky
    // actions clear; existing sticky/44px/focus/no-overflow rules stay intact.
    const countsRule = css.match(/\.mocef-preview__counts\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(countsRule).toMatch(/flex-wrap:\s*wrap;/);
    expect(countsRule).toMatch(/min-width:\s*0;/);
    const policyListRule = css.match(/\n\.mocef-policy__list\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(policyListRule).toMatch(/min-width:\s*0;/);
    expect(policyListRule).toMatch(/padding-right:\s*4px;/);
    expect(css).toMatch(
      /\.mocef-preview__list,\s*\.mocef-conflicts__list,\s*\.mocef-policy__list\s*\{[^}]*scroll-padding-bottom:\s*160px;[^}]*scroll-padding-top:\s*16px;/s,
    );
    expect(css).toMatch(
      /\.mocef-preview__item,\s*\.mocef-conflicts__item,\s*\.mocef-policy__list > li,\s*\.mocef-conflicts__download,\s*\.mocef-conflicts__download-all\s*\{[^}]*scroll-margin-bottom:\s*16px;/s,
    );
    // Mobile <=700 keeps the static action bar with small 12/16 safe focus clearance.
    expect(css).toMatch(
      /@media \(max-width: 700px\)\s*\{[\s\S]*?\.mocef-preview__list,\s*\.mocef-conflicts__list,\s*\.mocef-policy__list\s*\{[^}]*scroll-padding-bottom:\s*12px;/s,
    );
    expect(css).toMatch(
      /@media \(max-width: 700px\)\s*\{[\s\S]*?\.mocef-preview__actions\s*\{[^}]*position:\s*static;/s,
    );
    expect(css).toMatch(
      /\.mocef-policy__cause,\s*\.mocef-policy__next,\s*\.mocef-policy__not-compared\s*\{[^}]*overflow-wrap:\s*anywhere;/s,
    );
    expect(css).toMatch(/\.mocef-conflict-report__diagnosis\s*\{[^}]*overflow-wrap:\s*anywhere;/s);
    expect(css).toMatch(
      /\.mocef-conflict-report__next,\s*\.mocef-conflicts__next\s*\{[^}]*overflow-wrap:\s*anywhere;/s,
    );
    expect(css).toMatch(
      /\.mocef-import__provenance,\s*\.mocef-import__selected-file\s*\{[^}]*overflow-wrap:\s*anywhere;/s,
    );
    // The compact preview block does not introduce fixed-width overflow rules.
    const previewBlock = css.slice(css.indexOf(".mocef-preview {"), css.indexOf(".mocef-help-backdrop"));
    expect(previewBlock).not.toMatch(/white-space:\s*nowrap/);
    expect(previewBlock).not.toMatch(/width:\s*\d+px/);
  });

  it("renders concise English labels for readiness, conflicts and conflict report downloads", async () => {
    localStorage.setItem("mj-lang", "en");
    const app = syntheticApp("ux04-en-local", "ux04-en-job", "UX04 English Job");
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderWorkspace(repository, [app]);
    fireEvent.click(screen.getByRole("button", { name: "Open MOCEF workspace" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import preview" }));

    // Two conflicts ensure the download-all control is visible too.
    const doc = changesDocument("ux04-en-conflicts", [
      createOperation("ux04-en-duplicate", app.job.jobId, "UX04 English Duplicate"),
      {
        operationId: "ux04-en-unknown",
        op: "update",
        target: { storage: "session", id: "ux04-en-missing" },
        expectedVersion: 1,
        changes: { notes: "English no write" },
      },
    ]);
    fireEvent.change(screen.getByLabelText("Paste MOCEF Markdown"), {
      target: { value: serializeApplicationDocument(doc) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Validate and preview" }));

    const overview = await screen.findByRole("region", { name: "Import preview" });
    expect(within(overview).getByText("Import blocked")).toBeInTheDocument();
    expect(within(overview).getByText("0 effective changes · 2 blockers")).toBeInTheDocument();
    expect(screen.getByText("Duplicate: 1")).toBeInTheDocument();
    expect(screen.getByText("Unknown target: 1")).toBeInTheDocument();
    const conflicts = screen.getByRole("region", { name: "Conflicts" });
    expect(
      within(conflicts).getByText(
        "An application for this job already exists. Open and compare the existing target; it is never silently replaced.",
      ),
    ).toBeInTheDocument();
    expect(
      within(conflicts).getByText(
        "Open the existing application to compare it; never replace it silently.",
      ),
    ).toBeInTheDocument();
    expect(
      within(conflicts).getByText(
        "The target application was not found. Check the data source and target ID in the file; nothing is created.",
      ),
    ).toBeInTheDocument();
    expect(
      within(conflicts).getByText(
        "Check the data source and the ID in the file before importing again.",
      ),
    ).toBeInTheDocument();
    expect(within(conflicts).queryByText("An application for this job already exists")).toBeNull();
    expect(within(conflicts).queryByText("Target application was not found")).toBeNull();
    expect(within(conflicts).getByText(/Blocking conflicts prevent the import/)).toBeInTheDocument();
    expect(
      within(conflicts).getByText(
        "Update and re-export the file or download a conflict report; there is no automatic partial takeover.",
      ),
    ).toBeInTheDocument();
    expect(within(conflicts).queryByText(/^Nothing is overwritten\. Update and re-export/)).toBeNull();
    expect(within(conflicts).getByRole("list", { name: "Conflict types" })).toBeInTheDocument();
    expect(within(conflicts).getAllByRole("button", { name: "Download conflict report" })).toHaveLength(2);
    expect(within(conflicts).getByRole("button", { name: "Download all conflict reports" })).toBeInTheDocument();
    expect(screen.getByText(/no directly applicable changes/)).toBeInTheDocument();
    expect(screen.getByText(/Confirming and applying are only possible/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply confirmed import" })).toBeDisabled();

    // English compact row details remain default-collapsed with the existing labels.
    fireEvent.change(screen.getByLabelText("Paste MOCEF Markdown"), {
      target: { value: serializeApplicationDocument(changesDocument("ux04-en-ok", [
        {
          operationId: "ux04-en-update",
          op: "update",
          target: { storage: "session", id: app.localId },
          expectedVersion: app.version,
          changes: { notes: "English update" },
        },
      ])) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Validate and preview" }));
    const ready = await screen.findByRole("region", { name: "Import preview" });
    await waitFor(() => expect(within(ready).getByText("Ready for confirmation")).toBeInTheDocument());
    expect(within(ready).getByText("1 effective change · 0 blockers")).toBeInTheDocument();
    const details = document.querySelector(".mocef-preview__item details") as HTMLDetailsElement;
    expect(details).not.toBeNull();
    expect(details.open).toBe(false);
    const enRow = document.querySelector(".mocef-preview__item") as HTMLElement;
    expect(within(enRow).getByText("Update", { selector: ".mocef-preview__status" })).toBeInTheDocument();
    expect(enRow.querySelector(".mocef-preview__op")).toBeNull();
    expect(within(enRow).getAllByText("Update")).toHaveLength(1);
    expect(within(details).getByText("Show before/after details")).toBeInTheDocument();
    fireEvent.click(details.querySelector("summary") as HTMLElement);
    expect(within(details).getByText("Before")).toBeInTheDocument();
    expect(within(details).getByText("After")).toBeInTheDocument();

    // English singular blocker keeps the singular form; version meta replaces the reason line.
    fireEvent.change(screen.getByLabelText("Paste MOCEF Markdown"), {
      target: { value: serializeApplicationDocument(changesDocument("ux04-en-stale", [
        {
          operationId: "ux04-en-stale-update",
          op: "update",
          target: { storage: "session", id: app.localId },
          expectedVersion: 999,
          changes: { notes: "English stale" },
        },
      ])) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Validate and preview" }));
    await waitFor(() => expect(screen.getByText("0 effective changes · 1 blocker")).toBeInTheDocument());
    const enConflicts = screen.getByRole("region", { name: "Conflicts" });
    expect(within(enConflicts).getByText("Expected version")).toBeInTheDocument();
    expect(within(enConflicts).getByText("Current version")).toBeInTheDocument();
    expect(within(enConflicts).getByText("999")).toBeInTheDocument();
    expect(within(enConflicts).queryByText(`Expected version 999, current ${app.version}`)).toBeNull();
  });

  it("localizes preview operation labels (DE) only where they add information in normal items and conflict cards", async () => {
    localStorage.setItem("mj-lang", "de");
    const app = syntheticApp("ux04-op-de-local", "ux04-op-de-job", "UX04 Op DE Job", {
      status: "submitted",
    });
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderWorkspace(repository, [app]);
    openImportTab();

    const previewNormalRow = async (operations: MocefApplicationDocument["operations"]) => {
      pasteAndPreview(
        serializeApplicationDocument(changesDocument(`ux04-op-de-${operations[0].operationId}`, operations)),
      );
      return await waitFor(() => {
        const row = document.querySelector(".mocef-preview__item") as HTMLElement | null;
        expect(row).not.toBeNull();
        return row as HTMLElement;
      });
    };

    // Plain create/update: the status already carries the action, so no duplicate label.
    const createRow = await previewNormalRow([
      createOperation("ux04-op-de-create", "ux04-op-de-created-job", "UX04 Op Created"),
    ]);
    expect(within(createRow).getByText("Neu", { selector: ".mocef-preview__status" })).toBeInTheDocument();
    expect(createRow.querySelector(".mocef-preview__op")).toBeNull();
    expect(within(createRow).getAllByText("Neu")).toHaveLength(1);
    expect(createRow.querySelector(".mocef-preview__line")?.textContent).not.toContain("Aktualisieren");

    const updateRow = await previewNormalRow([
      {
        operationId: "ux04-op-de-update",
        op: "update",
        target: { storage: "session", id: app.localId },
        expectedVersion: app.version,
        changes: { notes: "Op DE update" },
      },
    ]);
    expect(within(updateRow).getByText("Update", { selector: ".mocef-preview__status" })).toBeInTheDocument();
    expect(updateRow.querySelector(".mocef-preview__op")).toBeNull();
    expect(within(updateRow).getAllByText("Update")).toHaveLength(1);
    expect(updateRow.querySelector(".mocef-preview__line")?.textContent).not.toContain("Aktualisieren");

    // Other operations keep their localized label even when the status is "Update".
    const transitionRow = await previewNormalRow([
      {
        operationId: "ux04-op-de-transition",
        op: "transition_status",
        target: { storage: "session", id: app.localId },
        expectedVersion: app.version,
        to: "interview",
        at: "2026-12-08T11:00:00Z",
      },
    ]);
    expect(transitionRow.querySelector(".mocef-preview__op")).toHaveTextContent("Statuswechsel");

    const historyRow = await previewNormalRow([
      {
        operationId: "ux04-op-de-history",
        op: "append_history",
        target: { storage: "session", id: app.localId },
        expectedVersion: app.version,
        event: { kind: "note", id: "op-de-note", at: "2026-12-08T11:00:00Z", text: "Note" },
      },
    ]);
    expect(historyRow.querySelector(".mocef-preview__op")).toHaveTextContent("Verlauf");

    const followUpRow = await previewNormalRow([
      {
        operationId: "ux04-op-de-followup",
        op: "set_follow_up",
        target: { storage: "session", id: app.localId },
        expectedVersion: app.version,
        followUp: { dueOn: "2026-12-20", status: "open" },
      },
    ]);
    expect(followUpRow.querySelector(".mocef-preview__op")).toHaveTextContent("Wiedervorlage");

    const letterRow = await previewNormalRow([
      {
        operationId: "ux04-op-de-letter",
        op: "add_cover_letter_version",
        target: { storage: "session", id: app.localId },
        expectedVersion: app.version,
        version: {
          versionId: "op-de-letter-1",
          jobId: app.job.jobId,
          createdAt: "2026-12-08T11:05:00Z",
          content: "Op DE letter",
          source: "manual",
        },
      },
    ]);
    expect(letterRow.querySelector(".mocef-preview__op")).toHaveTextContent("Anschreiben-Version");

    // Conflict cards always keep the localized operation label.
    pasteAndPreview(
      serializeApplicationDocument(
        changesDocument("ux04-op-de-conflicts", [
          {
            operationId: "ux04-op-de-conflict-update",
            op: "update",
            target: { storage: "session", id: app.localId },
            expectedVersion: 999,
            changes: { notes: "Stale" },
          },
          createOperation("ux04-op-de-conflict-create", app.job.jobId, "UX04 Duplicate"),
        ]),
      ),
    );
    const conflicts = await screen.findByRole("region", { name: "Konflikte" });
    const conflictRows = Array.from(conflicts.querySelectorAll(".mocef-conflicts__item")) as HTMLElement[];
    const versionConflictRow = conflictRows.find((row) => row.classList.contains("is-version_conflict")) as HTMLElement;
    expect(versionConflictRow.querySelector(".mocef-preview__status")).toHaveTextContent("Versionskonflikt");
    expect(versionConflictRow.querySelector(".mocef-preview__op")).toHaveTextContent("Aktualisieren");
    const duplicateConflictRow = conflictRows.find((row) => row.classList.contains("is-duplicate")) as HTMLElement;
    expect(duplicateConflictRow.querySelector(".mocef-preview__status")).toHaveTextContent("Duplikat");
    expect(duplicateConflictRow.querySelector(".mocef-preview__op")).toHaveTextContent("Neu");
  });

  it("localizes preview operation labels (EN) only where they add information in normal items and conflict cards", async () => {
    localStorage.setItem("mj-lang", "en");
    const app = syntheticApp("ux04-op-en-local", "ux04-op-en-job", "UX04 Op EN Job", {
      status: "submitted",
    });
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderWorkspace(repository, [app]);
    fireEvent.click(screen.getByRole("button", { name: "Open MOCEF workspace" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import preview" }));

    fireEvent.change(screen.getByLabelText("Paste MOCEF Markdown"), {
      target: {
        value: serializeApplicationDocument(
          changesDocument("ux04-op-en-doc", [
            createOperation("ux04-op-en-create", "ux04-op-en-created-job", "UX04 Op Created"),
            {
              operationId: "ux04-op-en-update",
              op: "update",
              target: { storage: "session", id: app.localId },
              expectedVersion: app.version,
              changes: { notes: "Op EN update" },
            },
          ]),
        ),
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Validate and preview" }));
    const overview = await screen.findByRole("region", { name: "Import preview" });
    await waitFor(() => expect(within(overview).getByText("2 effective changes · 0 blockers")).toBeInTheDocument());
    const rows = Array.from(document.querySelectorAll(".mocef-preview__item")) as HTMLElement[];
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.querySelector(".mocef-preview__op")).toBeNull();
    }
    const createRow = rows.find((row) => row.classList.contains("is-new")) as HTMLElement;
    expect(within(createRow).getByText("New", { selector: ".mocef-preview__status" })).toBeInTheDocument();
    expect(within(createRow).getAllByText("New")).toHaveLength(1);
    const updateRow = rows.find((row) => row.classList.contains("is-update")) as HTMLElement;
    expect(within(updateRow).getByText("Update", { selector: ".mocef-preview__status" })).toBeInTheDocument();
    expect(within(updateRow).getAllByText("Update")).toHaveLength(1);

    // Non-redundant operations keep the localized label in normal items.
    fireEvent.change(screen.getByLabelText("Paste MOCEF Markdown"), {
      target: {
        value: serializeApplicationDocument(
          changesDocument("ux04-op-en-status-doc", [
            {
              operationId: "ux04-op-en-transition",
              op: "transition_status",
              target: { storage: "session", id: app.localId },
              expectedVersion: app.version,
              to: "interview",
              at: "2026-12-08T11:00:00Z",
            },
          ]),
        ),
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Validate and preview" }));
    const statusRow = await waitFor(() => {
      const row = document.querySelector(".mocef-preview__item") as HTMLElement | null;
      expect(row).not.toBeNull();
      return row as HTMLElement;
    });
    expect(statusRow.querySelector(".mocef-preview__status")).toHaveTextContent("Update");
    expect(statusRow.querySelector(".mocef-preview__op")).toHaveTextContent("Status change");

    // Conflict cards keep the localized operation labels.
    fireEvent.change(screen.getByLabelText("Paste MOCEF Markdown"), {
      target: {
        value: serializeApplicationDocument(
          changesDocument("ux04-op-en-conflicts", [
            {
              operationId: "ux04-op-en-conflict-update",
              op: "update",
              target: { storage: "session", id: app.localId },
              expectedVersion: 999,
              changes: { notes: "Stale" },
            },
            createOperation("ux04-op-en-conflict-create", app.job.jobId, "UX04 Duplicate"),
          ]),
        ),
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Validate and preview" }));
    const conflicts = await screen.findByRole("region", { name: "Conflicts" });
    const conflictRows = Array.from(conflicts.querySelectorAll(".mocef-conflicts__item")) as HTMLElement[];
    const versionConflictRow = conflictRows.find((row) => row.classList.contains("is-version_conflict")) as HTMLElement;
    expect(versionConflictRow.querySelector(".mocef-preview__status")).toHaveTextContent("Version conflict");
    expect(versionConflictRow.querySelector(".mocef-preview__op")).toHaveTextContent("Update");
    const duplicateConflictRow = conflictRows.find((row) => row.classList.contains("is-duplicate")) as HTMLElement;
    expect(duplicateConflictRow.querySelector(".mocef-preview__status")).toHaveTextContent("Duplicate");
    expect(duplicateConflictRow.querySelector(".mocef-preview__op")).toHaveTextContent("Create");
  });
});

describe("JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-04 — stock, defaults, apply summary, raw details and storage hints", () => {
  it("shows the stock projection, create defaults and real apply counts for 31 creates, then keeps blocked stock unchanged", async () => {
    const demoApps = createDemoDashboardApplications(new Date("2026-06-15T12:00:00.000Z"));
    const repository = createSessionApplicationRepository({ initial: demoApps });
    renderWorkspace(repository, demoApps);
    openImportTab();
    const creates = Array.from({ length: 31 }, (_, index) => ({
      operationId: `ux04-batch-op-${index + 1}`,
      op: "create" as const,
      input: {
        job: {
          jobId: `ux04-batch-job-${index + 1}`,
          title: `UX04 Batch Job ${index + 1}`,
          companyName: "UX04 Batch GmbH",
          location: ["Berlin"],
          source: ["manual"],
          jobOrigin: "manual" as const,
        },
      },
    }));
    pasteAndPreview(serializeApplicationDocument(changesDocument("ux04-batch-31", creates)));
    const overview = await screen.findByRole("region", { name: "Importvorschau" });
    await waitFor(() => expect(within(overview).getByText("Bestand: 32 → 63")).toBeInTheDocument());
    expect(within(overview).getByText("Neu: 31")).toBeInTheDocument();
    expect(
      within(overview).getByText(
        "Neue Bewerbungen starten als Entwurf (Status „draft“); ohne Bewerbungsdatum in der Datei bleibt das Bewerbungsdatum leer.",
      ),
    ).toBeInTheDocument();

    const createRow = document.querySelector(".mocef-preview__item") as HTMLElement;
    const createDetails = createRow.querySelector("details") as HTMLDetailsElement;
    fireEvent.click(createDetails.querySelector("summary") as HTMLElement);
    expect(within(createDetails).getByText("Status: Entwurf")).toBeInTheDocument();
    expect(within(createDetails).getByText("Bewerbungsdatum: nicht angegeben")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."));
    fireEvent.click(screen.getByRole("button", { name: "Bestätigten Import anwenden" }));
    expect(await screen.findByText("Der Import wurde atomar im Session-Repository angewendet.")).toBeInTheDocument();
    expect(screen.getByText("31 neu, 0 aktualisiert, 0 unverändert · Bestand 32 → 63.")).toBeInTheDocument();
    expect(document.querySelector(".mocef-ok__detail")).toBeInTheDocument();
    expect((await repository.list({ limit: 100 })).items).toHaveLength(63);

    const duplicateDoc = changesDocument("ux04-batch-blocked", [
      createOperation("ux04-batch-duplicate-op", "demo-job-01", "UX04 Duplicate Demo Job"),
    ]);
    pasteAndPreview(serializeApplicationDocument(duplicateDoc));
    await waitFor(() =>
      expect(screen.getByText("Bestand: 63 (unverändert; Import blockiert)")).toBeInTheDocument(),
    );
    const blockedOverview = screen.getByRole("region", { name: "Importvorschau" });
    expect(within(blockedOverview).getByText("Import blockiert")).toBeInTheDocument();
    expect(screen.queryByText("Der Import wurde atomar im Session-Repository angewendet.")).toBeNull();
    expect(document.querySelector(".mocef-ok__detail")).toBeNull();
  });

  it("renders English stock, create defaults and create details with and without application date", async () => {
    localStorage.setItem("mj-lang", "en");
    const demoApps = createDemoDashboardApplications(new Date("2026-06-15T12:00:00.000Z"));
    const repository = createSessionApplicationRepository({ initial: demoApps });
    renderWorkspace(repository, demoApps);
    fireEvent.click(screen.getByRole("button", { name: "Open MOCEF workspace" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import preview" }));
    const operations: MocefApplicationDocument["operations"] = [
      {
        operationId: "ux04-en-create-dated",
        op: "create",
        input: {
          job: {
            jobId: "ux04-en-dated-job",
            title: "UX04 EN Dated Job",
            companyName: "UX04 EN GmbH",
            location: ["Berlin"],
            source: ["manual"],
            jobOrigin: "manual",
          },
          applicationDate: "2026-12-01T09:00:00Z",
        },
      },
      createOperation("ux04-en-create-undated", "ux04-en-undated-job", "UX04 EN Undated Job"),
    ];
    fireEvent.change(screen.getByLabelText("Paste MOCEF Markdown"), {
      target: { value: serializeApplicationDocument(changesDocument("ux04-en-stock-doc", operations)) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Validate and preview" }));
    const overview = await screen.findByRole("region", { name: "Import preview" });
    await waitFor(() => expect(within(overview).getByText("Stock: 32 → 34")).toBeInTheDocument());
    expect(within(overview).getByText(/New applications start as a draft/)).toBeInTheDocument();
    const rows = Array.from(document.querySelectorAll(".mocef-preview__item")) as HTMLElement[];
    expect(rows).toHaveLength(2);
    const datedRow = rows.find((row) => row.textContent?.includes("UX04 EN Dated Job")) as HTMLElement;
    const datedDetails = datedRow.querySelector("details") as HTMLDetailsElement;
    fireEvent.click(datedDetails.querySelector("summary") as HTMLElement);
    expect(within(datedDetails).getByText("Status: draft")).toBeInTheDocument();
    expect(within(datedDetails).getByText("Application date: 2026-12-01T09:00:00Z")).toBeInTheDocument();
    const undatedRow = rows.find((row) => row.textContent?.includes("UX04 EN Undated Job")) as HTMLElement;
    const undatedDetails = undatedRow.querySelector("details") as HTMLDetailsElement;
    fireEvent.click(undatedDetails.querySelector("summary") as HTMLElement);
    expect(within(undatedDetails).getByText("Status: draft")).toBeInTheDocument();
    expect(within(undatedDetails).getByText("Application date: not provided")).toBeInTheDocument();

    fireEvent.click(
      screen.getByLabelText("I reviewed the preview and confirm the selected changes."),
    );
    fireEvent.click(screen.getByRole("button", { name: "Apply confirmed import" }));
    expect(
      await screen.findByText("The import was applied atomically in the session repository."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("2 created, 0 updated, 0 unchanged · stock 32 → 34."),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Paste MOCEF Markdown"), {
      target: {
        value: serializeApplicationDocument(
          changesDocument("ux04-en-blocked-doc", [
            createOperation("ux04-en-duplicate", "demo-job-01", "UX04 EN Duplicate Job"),
          ]),
        ),
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Validate and preview" }));
    await waitFor(() =>
      expect(screen.getByText("Stock: 34 (unchanged; import blocked)")).toBeInTheDocument(),
    );
    expect(document.querySelector(".mocef-ok__detail")).toBeNull();
  });

  it("collapses raw Markdown by default, supports manual opening/editing/preview and collapses again after file/dialog action and re-import", async () => {
    const app = syntheticApp("ux04-raw-local", "ux04-raw-job", "UX04 Raw Job");
    const repository = createSessionApplicationRepository({ initial: [app] });
    renderWorkspace(repository, [app]);
    openImportTab();
    const rawDetails = () => document.querySelector("details.mocef-import__raw") as HTMLDetailsElement;
    expect(rawDetails()).not.toBeNull();
    expect(rawDetails().open).toBe(false);
    expect(
      within(rawDetails()).getByText("Markdown-Rohtext bearbeiten (manuell)"),
    ).toBeInTheDocument();

    fireEvent.click(rawDetails().querySelector("summary") as HTMLElement);
    expect(rawDetails().open).toBe(true);
    const markdown = serializeApplicationDocument(
      changesDocument("ux04-raw-manual", [
        createOperation("ux04-raw-manual-op", "ux04-raw-manual-job", "UX04 Raw Manual Job"),
      ]),
    );
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), { target: { value: markdown } });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    expect(rawDetails().open).toBe(true);

    // Re-import resets the raw text and collapses the manual editor.
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "UX04 Raw Job" }));
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    await waitFor(() => expect(blobs).toHaveLength(1));
    const exportStatus = document.querySelector("[data-export-status]") as HTMLElement;
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(within(exportStatus).getByRole("button", { name: "Datei wieder importieren" }));
    await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(rawDetails().open).toBe(false);

    // Manual reopen followed by file selection + dialog action collapses again.
    fireEvent.click(rawDetails().querySelector("summary") as HTMLElement);
    expect(rawDetails().open).toBe(true);
    const fileInput = screen.getByLabelText("MOCEF-Markdown-Datei") as HTMLInputElement;
    const fileMarkdown = serializeApplicationDocument(
      changesDocument("ux04-raw-file", [
        createOperation("ux04-raw-file-op", "ux04-raw-file-job", "UX04 Raw File Job"),
      ]),
    );
    const file = {
      name: "raw-file.md",
      type: "text/markdown",
      size: fileMarkdown.length,
      text: async () => fileMarkdown,
    } as unknown as File;
    Object.defineProperty(fileInput, "files", { configurable: true, value: [file] });
    fireEvent.change(fileInput);
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Im MOCEF-Arbeitsbereich prüfen" }));
    expect(await screen.findByText("UX04 Raw File Job")).toBeInTheDocument();
    expect(rawDetails().open).toBe(false);
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(fileMarkdown);
    confirmSpy.mockRestore();
  });

  it("shows always-visible session and remote storage hints in DE", () => {
    const first = renderWorkspace(createSessionApplicationRepository({ initial: [] }), [], "session");
    expect(
      screen.getByText(
        /Sitzungsspeicher: Importentwurf, Vorschau und bestätigte Sitzungsbewerbungen bleiben nur im Arbeitsspeicher dieses Tabs und werden beim Reload verworfen\. Exportiere Markdown für längere Aufbewahrung\./,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Remote-Speicher:/)).toBeNull();
    first.unmount();

    renderWorkspace(createSessionApplicationRepository({ initial: [] }), [], "remote");
    expect(
      screen.getByText(
        /Remote-Speicher: Importentwurf und Vorschau bleiben sitzungslokal; MOCEF-Remote-Massimport bleibt blockiert\. Remote bestätigte Bewerbungen werden im Server-Speicher gehalten\./,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Sitzungsspeicher:/)).toBeNull();
  });

  it("shows always-visible session and remote storage hints in EN", () => {
    localStorage.setItem("mj-lang", "en");
    const first = renderWorkspace(createSessionApplicationRepository({ initial: [] }), [], "session");
    expect(
      screen.getByText(
        /Session storage: Import draft, preview and confirmed session applications remain only in this tab's memory and are discarded on reload\. Export Markdown for longer retention\./,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Remote storage:/)).toBeNull();
    first.unmount();

    renderWorkspace(createSessionApplicationRepository({ initial: [] }), [], "remote");
    expect(
      screen.getByText(
        /Remote storage: Import draft and preview remain session-local; MOCEF remote mass import remains blocked\. Remotely confirmed applications are kept in server storage\./,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Session storage:/)).toBeNull();
  });
});
