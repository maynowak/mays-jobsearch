import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { beginNewApplicationSession, createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import type { MocefApplicationDocument } from "../lib/mocef/types";

// JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-04 — session continuity analysis.
// Deliberate boundaries under test (no new persistence, no new storage keys):
// - MOCEF import text, preview and workflow input live only in component state.
// - `/profil` route state only stores `?tab=applications&mocef=export|import`
//   plus `mocefSel=<ids>`; it never stores Markdown, preview or workflow data.
// - A remount/route restore on a route with `mocef=import&mocefSel=...` reopens
//   the workspace tab and selection but resets import text/preview/workflow
//   (fail-closed, never auto-apply). This exercises component remount, not a
//   real browser reload.
// - Session end/identity/repository change invalidates preview, workflow and
//   the repository generation; no previous data is restored.
// - Existing approved tab-local keys from `src/lib/sessionContinuityContract.test.ts`
//   (tab user key, `mj-demo-mode-open`, `mays.career-context.session.v1*`,
//   `mays.session-recovery.v1:*`) are untouched; MOCEF adds no key.

const MARKER = "JM-MOCEF-CONTINUITY-MARKER-8f2c";
const WORKFLOW_MARKER = "JM-MOCEF-WORKFLOW-MARKER-3d7e";

function makeApp(localId: string, title: string): SessionApplicationV1 {
  return createSessionApplication({
    localId,
    now: "2026-12-08T09:00:00Z",
    job: {
      jobId: `continuity-job-${localId}`,
      title,
      companyName: "Continuity GmbH",
      location: ["Berlin"],
      source: ["manual"],
      jobOrigin: "manual",
    },
    coverLetter: `Cover letter ${title}`,
  });
}

const FIRST = makeApp("continuity-local-1", "Continuity First Job");
const SECOND = makeApp("continuity-local-2", "Continuity Second Job");

function changesDocument(documentId = "continuity-changes"): MocefApplicationDocument {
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
    operations: [
      {
        operationId: "continuity-create-op",
        op: "create",
        input: {
          job: {
            jobId: "continuity-created-job",
            title: `Continuity Created Job ${MARKER}`,
            companyName: "Continuity Created GmbH",
            location: ["Berlin"],
            source: ["manual"],
            jobOrigin: "manual",
          },
          notes: `Synthetic marker note ${MARKER}`,
        },
      },
    ],
    extensions: {},
  };
}

function renderApplications(applications: SessionApplicationV1[] = [FIRST, SECOND]) {
  const repository = createSessionApplicationRepository({ initial: applications });
  const view = render(
    <LangProvider>
      <ApplicationsSection
        repository={repository}
        storageMode="session"
        isAuthenticated
        authProfileKey="iss|sub"
      />
    </LangProvider>,
  );
  return { ...view, repository };
}

function renderWorkspace(
  repository: ReturnType<typeof createSessionApplicationRepository>,
  applications: SessionApplicationV1[],
  options: { contextKey?: string } = {},
) {
  return render(
    <LangProvider>
      <MocefExchangeWorkspace
        repository={repository}
        applications={applications}
        storageMode="session"
        contextKey={options.contextKey}
      />
    </LangProvider>,
  );
}

function storageDump(storage: Storage): string {
  return JSON.stringify(Object.entries(storage).sort(([a], [b]) => a.localeCompare(b)));
}

function expectNoMocefContentInStorage(): void {
  for (const storage of [localStorage, sessionStorage]) {
    const dump = storageDump(storage);
    expect(dump).not.toContain(MARKER);
    expect(dump).not.toContain(WORKFLOW_MARKER);
    expect(dump).not.toContain("mays.application-exchange");
    expect(dump).not.toContain("mocef");
  }
}

// Existing approved tab-local storage keys from sessionContinuityContract.test.ts
// (plus the existing language preference). MOCEF must not add any key.
function expectOnlyApprovedStorageKeys(): void {
  for (const key of Object.keys(sessionStorage)) {
    const approved =
      key === "mj-demo-mode-open" ||
      key.startsWith("user:") ||
      key.startsWith("mays.career-context.session.v1") ||
      key.startsWith("mays.session-recovery.v1:");
    expect(approved, `unexpected sessionStorage key: ${key}`).toBe(true);
  }
  for (const key of Object.keys(localStorage)) {
    expect(["mj-lang"]).toContain(key);
  }
  expectNoMocefContentInStorage();
}

let clickSpy: ReturnType<typeof vi.spyOn>;
let blobs: Blob[] = [];

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("mj-lang", "de");
  window.history.replaceState({}, "", "/profil?tab=applications");
  blobs = [];
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn((blob: Blob) => {
      blobs.push(blob);
      return `blob:continuity-${blobs.length}`;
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-04 — in-memory session continuity", () => {
  it("keeps import text, preview and workflow input across collapse/area switches and import text/preview across tab switches while URL/storage stay free of MOCEF content", async () => {
    const { repository } = renderApplications();
    await screen.findByRole("heading", { name: "Continuity First Job" });
    // Reset baseline after initial loading so only MOCEF interactions are measured.
    const baselineLocal = storageDump(localStorage);
    expect(baselineLocal).toContain("mj-lang");
    expectOnlyApprovedStorageKeys();

    const areaNav = screen.getByRole("navigation", { name: "Bereiche der Bewerbungsverwaltung" });
    fireEvent.click(within(areaNav).getByRole("button", { name: "MOCEF-Austausch" }));
    await screen.findByRole("tab", { name: "Export" });
    fireEvent.click(screen.getByRole("checkbox", { name: "Continuity Second Job" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));

    const markdown = serializeApplicationDocument(changesDocument());
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), { target: { value: markdown } });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    expect(document.querySelector(".mocef-preview__title")?.textContent).toContain(MARKER);
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);

    // Unsaved workflow input in the same instance.
    fireEvent.click(screen.getByRole("button", { name: "Kontrollierten Workflow öffnen" }));
    fireEvent.click(await screen.findByRole("button", { name: "Workflow starten" }));
    fireEvent.click(await screen.findByRole("button", { name: "Bestehendes Formular öffnen" }));
    const description = await screen.findByLabelText(/Stellenbeschreibung|Job description/i);
    fireEvent.change(description, { target: { value: WORKFLOW_MARKER } });
    expect(screen.getByRole("region", { name: "Kontrollierter Application Workflow" })).toBeInTheDocument();

    // Route state carries only the MOCEF tab and selected application id.
    expect(window.location.pathname).toBe("/profil");
    expect(window.location.search).toBe(
      "?tab=applications&mocef=import&mocefSel=continuity-local-2",
    );
    expect(decodeURIComponent(window.location.href)).not.toContain(MARKER);
    expect(decodeURIComponent(window.location.href)).not.toContain(WORKFLOW_MARKER);
    expect(decodeURIComponent(window.location.href)).not.toContain("mays.application-exchange");

    // Nothing MOCEF-related is written to web storage; existing keys stay unchanged.
    expect(storageDump(localStorage)).toBe(baselineLocal);
    expectOnlyApprovedStorageKeys();

    // Collapse only hides the panel; reopening keeps import, preview and workflow input.
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Einklappen" }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(document.getElementById("mocef-workspace-panel")).toHaveAttribute("hidden");
    await waitFor(() => expect(window.location.search).toBe("?tab=applications"));
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    expect(await screen.findByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);
    expect(screen.getByText(/Neu: 1/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Stellenbeschreibung|Job description/i)).toHaveValue(WORKFLOW_MARKER);

    // Area switch keeps the same in-memory state as well.
    fireEvent.click(within(areaNav).getByRole("button", { name: "Career Dashboard" }));
    await waitFor(() => expect(document.getElementById("mocef-workspace-panel")).toHaveAttribute("hidden"));
    fireEvent.click(within(areaNav).getByRole("button", { name: "MOCEF-Austausch" }));
    expect(await screen.findByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);
    expect(screen.getByText(/Neu: 1/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Stellenbeschreibung|Job description/i)).toHaveValue(WORKFLOW_MARKER);
    expect(confirmSpy).not.toHaveBeenCalled();

    // Tab switch in the same instance keeps import text and preview.
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    expect((screen.getByRole("checkbox", { name: "Continuity Second Job" }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);
    expect(screen.getByText(/Neu: 1/)).toBeInTheDocument();
    expect(confirmSpy).not.toHaveBeenCalled();

    expect((await repository.list()).items).toHaveLength(2);
    expect(storageDump(localStorage)).toBe(baselineLocal);
    expectOnlyApprovedStorageKeys();
  });

  it("restores workspace open state, tab and selection from the route after remount/route restore but resets import text, preview and workflow fail-closed", async () => {
    window.history.replaceState(
      {},
      "",
      "/profil?tab=applications&mocef=import&mocefSel=continuity-local-2",
    );
    const firstRender = renderApplications();
    await screen.findByRole("heading", { name: "Continuity First Job" });

    // Route restores tab and selection without auto-applying anything.
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect((await firstRender.repository.list()).items).toHaveLength(2);

    const markdown = serializeApplicationDocument(changesDocument("continuity-reload-changes"));
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), { target: { value: markdown } });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kontrollierten Workflow öffnen" }));
    expect(screen.getByRole("region", { name: "Kontrollierter Application Workflow" })).toBeInTheDocument();
    expectNoMocefContentInStorage();

    // Simulated remount/route restore (not a real browser reload): the previous
    // component instance unmounts. Only the URL route survives; no MOCEF payload
    // is stored anywhere.
    expect(window.location.search).toBe("?tab=applications&mocef=import&mocefSel=continuity-local-2");
    firstRender.unmount();

    const secondRender = renderApplications();
    await screen.findByRole("heading", { name: "Continuity First Job" });
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    // Static fail-closed facts after remount: empty input, no preview/workflow/apply.
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(screen.queryByRole("region", { name: "Kontrollierter Application Workflow" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect(window.location.search).toBe("?tab=applications&mocef=import&mocefSel=continuity-local-2");

    // Selection survives the remount through `mocefSel`.
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    expect((screen.getByRole("checkbox", { name: "Continuity Second Job" }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole("checkbox", { name: "Continuity First Job" }) as HTMLInputElement).checked).toBe(false);

    const stored = await secondRender.repository.list();
    expect(stored.items).toHaveLength(2);
    expect(stored.items.every((app) => app.version === 1)).toBe(true);
    expectNoMocefContentInStorage();
  });

  it("invalidates preview, workflow and repository on session end and identity/repository change without restoring application or import data", async () => {
    const repoA = createSessionApplicationRepository({ initial: [FIRST] });
    const view = renderWorkspace(repoA, [FIRST], { contextKey: "identity-a" });
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));

    const updateDoc: MocefApplicationDocument = {
      ...changesDocument("continuity-session-end"),
      operations: [
        {
          operationId: "continuity-session-update",
          op: "update",
          target: { storage: "session", id: FIRST.localId },
          expectedVersion: FIRST.version,
          changes: { notes: `Session end must not write ${MARKER}` },
        },
      ],
    };
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
      target: { value: serializeApplicationDocument(updateDoc) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
    expect(await screen.findByText(/Update: 1/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kontrollierten Workflow öffnen" }));
    expect(screen.getByRole("region", { name: "Kontrollierter Application Workflow" })).toBeInTheDocument();
    fireEvent.click(
      screen.getByLabelText("Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen."),
    );

    // Session end invalidates the repository generation; a stale preview apply
    // fails atomically and writes nothing.
    beginNewApplicationSession();
    await expect(repoA.list()).rejects.toMatchObject({ code: "session_ended" });
    fireEvent.click(screen.getByRole("button", { name: "Bestätigten Import anwenden" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Der Import konnte nicht angewendet werden; es wurde kein Teilzustand behalten.",
    );
    await expect(repoA.get(FIRST.localId)).rejects.toMatchObject({ code: "session_ended" });

    // Identity/repository switch clears preview and workflow (G1) and the new
    // repository has no restored application data.
    const repoB = createSessionApplicationRepository({ initial: [] });
    view.rerender(
      <LangProvider>
        <MocefExchangeWorkspace
          repository={repoB}
          applications={[]}
          storageMode="session"
          contextKey="identity-b"
        />
      </LangProvider>,
    );
    await waitFor(() => expect(screen.queryByText(/Update: 1/)).toBeNull());
    expect(screen.queryByRole("region", { name: "Kontrollierter Application Workflow" })).toBeNull();
    expect((await repoB.list()).items).toHaveLength(0);
    view.unmount();

    // A fresh identity mount starts empty (no automatic replay of the old import).
    // Reset the stale route parameters of the previous identity first.
    window.history.replaceState({}, "", "/profil?tab=applications");
    renderWorkspace(repoB, [], { contextKey: "identity-b" });
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("");
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();
    expect((await repoB.list()).items).toHaveLength(0);
    expectNoMocefContentInStorage();
  });

  it("keeps the export → re-import roundtrip continuous in the same tab and memory only", async () => {
    const repository = createSessionApplicationRepository({ initial: [FIRST, SECOND] });
    renderWorkspace(repository, [FIRST, SECOND]);
    const baselineSession = storageDump(sessionStorage);
    const baselineLocal = storageDump(localStorage);

    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Continuity First Job" }));
    fireEvent.click(screen.getByRole("button", { name: "Auswahl exportieren" }));
    await waitFor(() => expect(blobs).toHaveLength(1));
    const exportedMarkdown = await blobs[0].text();

    const status = document.querySelector("[data-export-status]") as HTMLElement;
    expect(status).not.toBeNull();
    fireEvent.click(within(status).getByRole("button", { name: "Datei wieder importieren" }));
    const region = await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" });
    expect(within(region).getByRole("status")).toHaveTextContent(
      "Unveränderter MOCEF-Export. Es sind keine Änderungen zu übernehmen.",
    );
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(exportedMarkdown);
    expect(document.querySelector(".mocef-preview")).toBeNull();
    expect(screen.queryByRole("button", { name: "Bestätigten Import anwenden" })).toBeNull();

    // Collapse/reopen keeps the read-only comparison in memory.
    fireEvent.click(screen.getByRole("button", { name: "Einklappen" }));
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    expect(await screen.findByRole("region", { name: "Portfolio-Vergleich (schreibgeschützt)" })).toBeInTheDocument();

    // Existing storage keys and counts are unchanged; no MOCEF key was added.
    expect(storageDump(sessionStorage)).toBe(baselineSession);
    expect(storageDump(localStorage)).toBe(baselineLocal);
    expect(Object.keys(localStorage)).toEqual(["mj-lang"]);
    expect(Object.keys(sessionStorage)).toEqual([]);
    expectNoMocefContentInStorage();
    const stored = await repository.list();
    expect(stored.items).toHaveLength(2);
    expect(stored.items.every((app) => app.version === 1)).toBe(true);
  });
});
