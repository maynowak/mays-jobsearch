import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import {
  createSessionApplication,
  type SessionApplicationV1,
} from "../lib/applications/sessionApplications";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import type { ApplicationJobReferenceV1 } from "../lib/applications/contractTypes";

const BASE_TIME = "2026-12-01T10:00:00.000Z";

interface FixtureOptions {
  title?: string;
  company?: string;
  location?: string[];
  now?: string;
  status?: SessionApplicationV1["status"];
  notes?: string;
}

function makeApp(localId: string, options: FixtureOptions = {}): SessionApplicationV1 {
  const job: ApplicationJobReferenceV1 = {
    jobId: `synthetic-job-${localId}`,
    title: options.title ?? `Synthetic Role ${localId}`,
    companyName: options.company ?? `Synthetic Company ${localId}`,
    location: options.location ?? ["Berlin"],
    source: ["manual"],
    jobOrigin: "manual",
  };
  const base = createSessionApplication({
    localId,
    now: options.now ?? BASE_TIME,
    coverLetter: "Dear team,\n\nSynthetic application.",
    job,
  });
  return {
    ...base,
    ...(options.status ? { status: options.status } : {}),
    ...(options.notes ? { notes: options.notes } : {}),
  };
}

function syntheticInventory(count: number): SessionApplicationV1[] {
  const statuses: SessionApplicationV1["status"][] = ["draft", "submitted", "rejected"];
  const baseTime = Date.parse("2026-12-01T10:00:00.000Z");
  return Array.from({ length: count }, (_, index) =>
    makeApp(`synthetic-${index + 1}`, {
      title: `Synthetic Role ${String(index + 1).padStart(2, "0")}`,
      company: index % 2 === 0 ? "Synthetic Co A" : "Synthetic Co B",
      location: [index % 2 === 0 ? "Berlin" : "Hamburg"],
      now: new Date(baseTime - index * 60_000).toISOString(),
      status: statuses[index % statuses.length],
    }),
  );
}

function renderSection(initial: SessionApplicationV1[], lang: "de" | "en" = "de") {
  localStorage.setItem("mj-lang", lang);
  const repository = createSessionApplicationRepository({ initial });
  const view = render(
    <LangProvider>
      <ApplicationsSection repository={repository} storageMode="session" isAuthenticated />
    </LangProvider>,
  );
  return { ...view, repository };
}

function cardTitles(): string[] {
  return Array.from(document.querySelectorAll<HTMLElement>(".applications-list__item strong")).map(
    (node) => node.textContent ?? "",
  );
}

function listItemCount(): number {
  return document.querySelectorAll(".applications-list__item").length;
}

function searchInput(): HTMLInputElement {
  return screen.getByLabelText("Bewerbungen durchsuchen") as HTMLInputElement;
}

function pager(): HTMLElement {
  return screen.getByRole("navigation", { name: "Bewerbung wechseln" });
}

function pagerPositionText(): string {
  return document.querySelector(".applications-detail__pager-position")?.textContent ?? "";
}

function searchStatusText(): string {
  return document.querySelector(".applications-search__status")?.textContent ?? "";
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("mj-lang", "de");
  window.history.replaceState({}, "", "/");
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, "", "/");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("JM-MOCEF-IMPORT-INFORMATION-AND-USABILITY-01 — A07 selection, filter, search, pager and navigation consistency", () => {
  it("A07: keeps a 32-app synthetic list, detail and pager consistent across filter/search/sort/empty/reset and mobile panes without writes", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const { repository } = renderSection(syntheticInventory(32));
    await waitFor(() => expect(listItemCount()).toBe(32));
    await screen.findByRole("heading", { name: "Synthetic Role 01", level: 5 });
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "synthetic-1",
    );
    expect(pagerPositionText()).toContain("1 / 32");
    const prev = within(pager()).getByRole("button", { name: "Vorherige Bewerbung" });
    const next = within(pager()).getByRole("button", { name: "Nächste Bewerbung" });
    expect(prev).toBeDisabled();
    expect(next).toBeEnabled();

    const listSpy = vi.spyOn(repository, "list");
    const updateSpy = vi.spyOn(repository, "update");
    const createSpy = vi.spyOn(repository, "create");
    const transitionSpy = vi.spyOn(repository, "transitionStatus");
    const deleteSpy = vi.spyOn(repository, "delete");
    const historySpy = vi.spyOn(repository, "addHistory");
    const batchSpy = vi.spyOn(repository, "runBatch");

    fireEvent.click(next);
    await waitFor(() =>
      expect(document.querySelector(".applications-detail")).toHaveAttribute(
        "data-application-id",
        "synthetic-2",
      ),
    );
    expect(screen.getByRole("heading", { name: "Synthetic Role 02", level: 5 })).toBeInTheDocument();
    expect(pagerPositionText()).toContain("2 / 32");
    expect(prev).toBeEnabled();
    expect(next).toBeEnabled();

    // Sort changes the visible order; the selected application stays visible and
    // its pager position follows the new order.
    fireEvent.change(screen.getByLabelText("Nach Datum sortieren"), {
      target: { value: "oldest" },
    });
    await waitFor(() => expect(cardTitles()[0]).toBe("Synthetic Role 32"));
    expect(cardTitles()).toHaveLength(32);
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "synthetic-2",
    );
    expect(pagerPositionText()).toContain("31 / 32");
    fireEvent.change(screen.getByLabelText("Nach Datum sortieren"), {
      target: { value: "newest" },
    });
    await waitFor(() => expect(cardTitles()[0]).toBe("Synthetic Role 01"));
    expect(pagerPositionText()).toContain("2 / 32");

    // One visible result: detail switches to the visible match and both pagers disable.
    fireEvent.change(searchInput(), { target: { value: "Role 07" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Synthetic Role 07"]));
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "synthetic-7",
    );
    expect(screen.getByRole("heading", { name: "Synthetic Role 07", level: 5 })).toBeInTheDocument();
    expect(pagerPositionText()).toContain("1 / 1");
    expect(within(pager()).getByRole("button", { name: "Vorherige Bewerbung" })).toBeDisabled();
    expect(within(pager()).getByRole("button", { name: "Nächste Bewerbung" })).toBeDisabled();
    expect(searchStatusText()).toContain("1 von 32 Bewerbungen");

    // Zero results: explicit empty detail, no stale detail and no pager; reset restores.
    fireEvent.change(searchInput(), { target: { value: "zzz-no-match" } });
    await waitFor(() => expect(listItemCount()).toBe(0));
    const emptyDetail = document.querySelector(".applications-detail--empty") as HTMLElement;
    expect(emptyDetail).not.toBeNull();
    expect(emptyDetail).not.toHaveAttribute("data-application-id");
    expect(screen.getByRole("heading", { name: "Keine Bewerbung in dieser Ansicht" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Synthetic Role 07", level: 5 })).toBeNull();
    expect(screen.queryByRole("navigation", { name: "Bewerbung wechseln" })).toBeNull();
    expect(searchStatusText()).toContain("0 von 32 Bewerbungen");
    fireEvent.click(within(emptyDetail).getByRole("button", { name: "Filter und Suche zurücksetzen" }));
    await waitFor(() => expect(listItemCount()).toBe(32));
    expect(searchInput()).toHaveValue("");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "synthetic-1",
    );
    expect(screen.getByRole("heading", { name: "Synthetic Role 01", level: 5 })).toBeInTheDocument();

    // Status filter: selection follows the first visible match and pager count updates.
    fireEvent.change(screen.getByLabelText("Statusfilter"), { target: { value: "rejected" } });
    await waitFor(() => expect(listItemCount()).toBe(10));
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "synthetic-3",
    );
    expect(pagerPositionText()).toContain("1 / 10");
    fireEvent.change(screen.getByLabelText("Statusfilter"), { target: { value: "all" } });
    await waitFor(() => expect(listItemCount()).toBe(32));

    // Desktop/mobile pane DOM states: dots and list-detail-back stay consistent.
    const layout = document.querySelector<HTMLElement>(".applications-layout")!;
    expect(layout).toHaveAttribute("data-mobile-pane", "list");
    const dots = screen.getByRole("navigation", { name: "Mobile Bewerbungsansicht wechseln" });
    expect(dots).toHaveClass("premium-nav-dots", "applications-mobile-dots");
    expect(within(dots).getByRole("button", { name: "Liste" })).toHaveAttribute("aria-current", "true");
    expect(within(dots).getByRole("button", { name: "Details" })).toBeInTheDocument();
    const card = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".applications-list__item"),
    ).find((button) => button.textContent?.includes("Synthetic Role 05"))!;
    fireEvent.click(card);
    await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "detail"));
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "synthetic-5",
    );
    const back = screen.getByRole("button", { name: "Zurück zur Liste" });
    expect(back).toHaveClass("applications-detail__back");
    fireEvent.click(back);
    await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "list"));
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "synthetic-5",
    );

    // Selection/filter/sort/navigation never calls repository mutations or fetch.
    expect(listSpy).not.toHaveBeenCalled();
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(transitionSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(historySpy).not.toHaveBeenCalled();
    expect(batchSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("A07: guards dirty edit and MOCEF drafts in English against view switches without stale detail or writes", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network should not be used");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const apps = [
      makeApp("en-draft", {
        title: "Draft Guard Role",
        company: "Guard Ltd",
        now: "2026-12-03T10:00:00.000Z",
        status: "draft",
        notes: "Original draft note",
      }),
      makeApp("en-submitted", {
        title: "Submitted Guard Role",
        company: "Guard Ltd",
        now: "2026-12-02T10:00:00.000Z",
        status: "submitted",
      }),
      makeApp("en-rejected", {
        title: "Rejected Guard Role",
        company: "Other Ltd",
        now: "2026-12-01T10:00:00.000Z",
        status: "rejected",
      }),
    ];
    const { repository } = renderSection(apps, "en");
    await waitFor(() => expect(listItemCount()).toBe(3));
    await screen.findByRole("heading", { name: "Draft Guard Role", level: 5 });
    const updateSpy = vi.spyOn(repository, "update");
    const createSpy = vi.spyOn(repository, "create");
    const transitionSpy = vi.spyOn(repository, "transitionStatus");
    const deleteSpy = vi.spyOn(repository, "delete");

    const search = screen.getByLabelText("Search applications") as HTMLInputElement;
    fireEvent.click(screen.getByRole("button", { name: "Edit application details" }));
    await screen.findByRole("dialog", { name: "Edit application details" });
    fireEvent.change(screen.getByLabelText("Personal notes"), {
      target: { value: "Unsaved English draft" },
    });

    // Dirty edit + select-changing search: continue keeps old view/detail/draft.
    fireEvent.change(search, { target: { value: "rejected" } });
    const editGuard = await screen.findByRole("alertdialog", { name: "Unsaved changes" });
    expect(search).toHaveValue("");
    expect(listItemCount()).toBe(3);
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "en-draft",
    );
    expect(screen.getByLabelText("Personal notes")).toHaveValue("Unsaved English draft");
    fireEvent.click(within(editGuard).getByRole("button", { name: "Continue editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(search).toHaveValue("");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "en-draft",
    );
    expect(screen.getByLabelText("Personal notes")).toHaveValue("Unsaved English draft");

    // Discard applies the new view, drops the draft and never writes.
    fireEvent.change(screen.getByLabelText("Status filter"), { target: { value: "rejected" } });
    const discardGuard = await screen.findByRole("alertdialog", { name: "Unsaved changes" });
    fireEvent.click(within(discardGuard).getByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(cardTitles()).toEqual(["Rejected Guard Role"]));
    expect(screen.getByLabelText("Status filter")).toHaveValue("rejected");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "en-rejected",
    );
    expect(screen.getByRole("heading", { name: "Rejected Guard Role", level: 5 })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Draft Guard Role", level: 5 })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(updateSpy).not.toHaveBeenCalled();
    expect((await repository.get("en-draft"))?.notes).toBe("Original draft note");

    // Reset to all, select the draft again and dirty the MOCEF input.
    fireEvent.change(screen.getByLabelText("Status filter"), { target: { value: "all" } });
    await waitFor(() => expect(listItemCount()).toBe(3));
    const draftCard = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".applications-list__item"),
    ).find((button) => button.textContent?.includes("Draft Guard Role"))!;
    fireEvent.click(draftCard);
    await waitFor(() =>
      expect(document.querySelector(".applications-detail")).toHaveAttribute(
        "data-application-id",
        "en-draft",
      ),
    );
    fireEvent.click(document.querySelector<HTMLButtonElement>('.applications-area-button[data-area="mocef"]')!);
    await screen.findByRole("tab", { name: "Export" });
    fireEvent.click(screen.getByRole("tab", { name: "Import preview" }));
    const mocefInput = screen.getByLabelText("Paste MOCEF Markdown") as HTMLTextAreaElement;
    fireEvent.change(mocefInput, { target: { value: "Unsaved MOCEF English draft" } });

    fireEvent.change(search, { target: { value: "rejected" } });
    const mocefGuard = await screen.findByRole("alertdialog", { name: "Unsaved MOCEF input" });
    expect(within(mocefGuard).queryByRole("button", { name: "Save and switch" })).toBeNull();
    expect(search).toHaveValue("");
    expect(listItemCount()).toBe(3);
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "en-draft",
    );
    expect(mocefInput).toHaveValue("Unsaved MOCEF English draft");
    fireEvent.click(within(mocefGuard).getByRole("button", { name: "Continue editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(search).toHaveValue("");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "en-draft",
    );
    expect(screen.getByLabelText("Paste MOCEF Markdown")).toHaveValue("Unsaved MOCEF English draft");

    // Confirmed MOCEF discard applies the staged view and closes the workspace
    // directly from the custom guard without a second native confirmation.
    const confirmSpy = vi.spyOn(window, "confirm");
    fireEvent.change(search, { target: { value: "rejected" } });
    const mocefDiscard = await screen.findByRole("alertdialog", { name: "Unsaved MOCEF input" });
    fireEvent.click(within(mocefDiscard).getByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(cardTitles()).toEqual(["Rejected Guard Role"]));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(search).toHaveValue("rejected");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "en-rejected",
    );
    expect(screen.getByRole("heading", { name: "Rejected Guard Role", level: 5 })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Draft Guard Role", level: 5 })).toBeNull();
    expect(document.querySelector(".mocef-workspace--open")).toBeNull();

    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(transitionSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect((await repository.get("en-draft"))?.notes).toBe("Original draft note");
  });
});
