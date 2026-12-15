import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import DashboardV2, { DEMO_USER } from "./DashboardV2";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";

function application(localId: string, jobId: string, title: string): SessionApplicationV1 {
  return createSessionApplication({
    localId,
    now: "2026-11-02T10:00:00.000Z",
    coverLetter: "Dear team,\n\nI am interested.",
    job: {
      jobId,
      title,
      companyName: "Contract GmbH",
      location: ["Berlin"],
      source: ["manual"],
      jobOrigin: "manual",
    },
  });
}

const FIRST = application("nav-local-1", "nav-job-1", "First Job");
const SECOND = application("nav-local-2", "nav-job-2", "Second Job");

function renderCockpit() {
  const repository = createSessionApplicationRepository({ initial: [FIRST, SECOND] });
  return render(
    <LangProvider>
      <DashboardV2
        user={DEMO_USER}
        isDemo
        applicationsSection={
          <ApplicationsSection
            repository={repository}
            storageMode="session"
            isAuthenticated
            authProfileKey="iss|sub"
          />
        }
      />
    </LangProvider>
  );
}

function simulateHistoryBack(url: string) {
  window.history.replaceState({}, "", url);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

describe("C13 — profile workspace route/history restoration", () => {
  beforeEach(() => {
    localStorage.setItem("mj-lang", "de");
    window.history.replaceState({}, "", "/");
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    window.history.replaceState({}, "", "/");
    vi.restoreAllMocks();
  });

  it("pushes workspace route entries and restores applications tab/selection on popstate", async () => {
    window.history.replaceState({}, "", "/profil");
    renderCockpit();

    fireEvent.click(screen.getByRole("button", { name: "Bewerbungen" }));
    expect(`${window.location.pathname}${window.location.search}`).toBe("/profil?tab=applications");
    await screen.findByRole("heading", { name: "First Job" });

    const items = document.querySelectorAll<HTMLButtonElement>(".applications-list__item");
    expect(items).toHaveLength(2);
    fireEvent.click(items[1]);
    await screen.findByRole("heading", { name: "Second Job" });
    fireEvent.click(screen.getByRole("tab", { name: "Dokumente" }));

    expect(window.location.search).toContain("tab=applications");
    expect(window.location.search).toContain("app=nav-local-2");
    expect(window.location.search).toContain("view=documents");

    // Browser back to the previous workspace entry restores tab + selection.
    simulateHistoryBack("/profil?tab=applications");
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "First Job" })).toBeInTheDocument()
    );
    expect(screen.getByRole("tab", { name: "Übersicht" })).toHaveAttribute("aria-selected", "true");

    // Browser back to the dashboard overview restores the previous route.
    simulateHistoryBack("/profil");
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" })).toBeNull()
    );
  });

  it("restores applications tab and selection from the route on reload", async () => {
    window.history.replaceState(
      {},
      "",
      "/profil?tab=applications&app=nav-local-2&view=documents"
    );
    renderCockpit();

    await screen.findByRole("heading", { name: "Second Job" });
    expect(screen.getByRole("tab", { name: "Dokumente" })).toHaveAttribute("aria-selected", "true");
  });

  it("keeps MOCEF workspace open/tab/selection across reload without storage", async () => {
    window.history.replaceState({}, "", "/profil?tab=applications");
    const first = renderCockpit();
    await screen.findByRole("heading", { name: "First Job" });
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Second Job" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));

    await waitFor(() => {
      expect(window.location.search).toContain("mocef=import");
      expect(window.location.search).toContain("mocefSel=nav-local-2");
    });
    const restoredHref = `${window.location.pathname}${window.location.search}`;
    first.unmount();

    // Reload at the same URL: no sessionStorage keys are needed for route state.
    window.history.replaceState({}, "", restoredHref);
    renderCockpit();
    await screen.findByRole("heading", { name: "First Job" });
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    expect((screen.getByRole("checkbox", { name: "Second Job" }) as HTMLInputElement).checked).toBe(true);
  });

  it("closes the MOCEF workspace back to applications without a landing redirect", async () => {
    window.history.replaceState({}, "", "/profil?tab=applications");
    renderCockpit();
    await screen.findByRole("heading", { name: "First Job" });

    const openButton = screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" });
    fireEvent.click(openButton);
    fireEvent.click(screen.getByRole("checkbox", { name: "Second Job" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));

    fireEvent.click(screen.getByRole("button", { name: "Zurück zu den Bewerbungen" }));
    expect(screen.queryByRole("tab", { name: "Import-Vorschau" })).toBeNull();
    expect(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" })).toHaveFocus();
    expect(window.location.pathname).toBe("/profil");
    expect(window.location.search).toBe("?tab=applications");
    expect(screen.getByRole("heading", { name: "First Job" })).toBeInTheDocument();

    // Selection and workspace tab state stay available for reopening.
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    expect(screen.getByRole("tab", { name: "Import-Vorschau" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    expect((screen.getByRole("checkbox", { name: "Second Job" }) as HTMLInputElement).checked).toBe(true);
  });
});
