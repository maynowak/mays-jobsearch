import { readFileSync } from "node:fs";
import { resolve } from "node:path";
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
  applicationDate?: string;
  followUp?: SessionApplicationV1["followUp"];
  notes?: string;
  coverLetter?: string;
}

function makeApp(localId: string, options: FixtureOptions = {}): SessionApplicationV1 {
  const job: ApplicationJobReferenceV1 = {
    jobId: `job-${localId}`,
    title: options.title ?? `Role ${localId}`,
    companyName: options.company ?? `Company ${localId}`,
    location: options.location ?? ["Berlin"],
    source: ["manual"],
    jobOrigin: "manual",
  };
  const base = createSessionApplication({
    localId,
    now: options.now ?? BASE_TIME,
    coverLetter: options.coverLetter ?? "Dear team,\n\nSynthetic application.",
    job,
  });
  return {
    ...base,
    ...(options.status ? { status: options.status } : {}),
    ...(options.applicationDate ? { applicationDate: options.applicationDate } : {}),
    ...(options.followUp ? { followUp: options.followUp } : {}),
    ...(options.notes ? { notes: options.notes } : {}),
  };
}

function renderSection(
  initial: SessionApplicationV1[],
  lang: "de" | "en" = "de",
  isAuthenticated = false
) {
  localStorage.setItem("mj-lang", lang);
  const repository = createSessionApplicationRepository({ initial });
  const view = render(
    <LangProvider>
      <ApplicationsSection
        repository={repository}
        storageMode="session"
        isAuthenticated={isAuthenticated}
      />
    </LangProvider>
  );
  return { ...view, repository };
}

function cardButtons(): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll<HTMLButtonElement>(".applications-list__item"));
}

function cardTitles(): string[] {
  return Array.from(document.querySelectorAll<HTMLElement>(".applications-list__item strong")).map(
    (node) => node.textContent ?? ""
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

function inventory(): SessionApplicationV1[] {
  return [
    makeApp("search-data", {
      title: "Data Analyst",
      company: "Acme GmbH",
      location: ["Hamburg"],
      now: "2026-12-03T10:00:00.000Z",
      status: "rejected",
    }),
    makeApp("search-backend", {
      title: "Backend Engineer",
      company: "Siemens AG",
      location: ["München"],
      now: "2026-12-02T10:00:00.000Z",
      status: "submitted",
    }),
    makeApp("search-frontend", {
      title: "Frontend Developer",
      company: "Acme GmbH",
      location: ["Berlin"],
      now: "2026-12-01T10:00:00.000Z",
      status: "draft",
    }),
  ];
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
  vi.restoreAllMocks();
});

describe("JM-CAREER-DASHBOARD-ANALYTICS-01L-CORRECTION-01 — local inventory search", () => {
  it("filters loaded applications by title, employer and location and combines search with filter and sort", async () => {
    renderSection(inventory());
    await waitFor(() => expect(listItemCount()).toBe(3));

    const input = searchInput();
    expect(input).toHaveAttribute("placeholder", "Titel, Arbeitgeber oder Ort suchen…");
    expect(screen.getByRole("search", { name: "Bewerbungssuche" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Suche löschen" })).toBeNull();

    const list = document.querySelector<HTMLElement>(".applications-list")!;
    list.scrollTop = 120;
    fireEvent.scroll(list);

    fireEvent.change(input, { target: { value: "  siemens  " } });
    await waitFor(() => expect(listItemCount()).toBe(1));
    expect(cardTitles()).toEqual(["Backend Engineer"]);
    expect(searchStatusText()).toContain("1 von 3 Bewerbungen");
    expect(screen.getByRole("button", { name: "Suche löschen" })).toBeInTheDocument();
    // U08: the selection always follows a visible match; the old hidden
    // selection is never kept behind the list.
    await waitFor(() =>
      expect(document.querySelector(".applications-detail")).toHaveAttribute(
        "data-application-id",
        "search-backend"
      )
    );
    expect(screen.getByRole("heading", { name: "Backend Engineer", level: 5 })).toBeInTheDocument();
    expect(list.scrollTop).toBe(120);

    fireEvent.click(screen.getByRole("button", { name: "Suche löschen" }));
    await waitFor(() => expect(listItemCount()).toBe(3));
    expect(input).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Suche löschen" })).toBeNull();

    fireEvent.change(input, { target: { value: "berlin" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Frontend Developer"]));

    fireEvent.change(input, { target: { value: "ACME" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Data Analyst", "Frontend Developer"]));
    expect(searchStatusText()).toContain("2 von 3 Bewerbungen");

    fireEvent.change(input, { target: { value: "münchen" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Backend Engineer"]));
    fireEvent.change(input, { target: { value: "MUNCHEN" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Backend Engineer"]));

    // Combined with sort and status filter/quick filter in the single visible list.
    fireEvent.change(input, { target: { value: "acme" } });
    fireEvent.change(screen.getByLabelText("Nach Datum sortieren"), {
      target: { value: "oldest" },
    });
    await waitFor(() => expect(cardTitles()).toEqual(["Frontend Developer", "Data Analyst"]));

    fireEvent.change(screen.getByLabelText("Statusfilter"), { target: { value: "draft" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Frontend Developer"]));
    expect(searchStatusText()).toContain("1 von 3 Bewerbungen");

    fireEvent.change(screen.getByLabelText("Statusfilter"), { target: { value: "all" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Frontend Developer", "Data Analyst"]));
    fireEvent.click(screen.getByRole("button", { name: "Entwürfe" }));
    await waitFor(() => expect(cardTitles()).toEqual(["Frontend Developer"]));

    fireEvent.change(input, { target: { value: "kein-treffer" } });
    await waitFor(() => expect(listItemCount()).toBe(0));
    expect(document.querySelector(".applications-list .applications-empty")).toHaveTextContent(
      "Keine Bewerbung passt zu deiner Suche."
    );
    expect(searchStatusText()).toContain("0 von 3 Bewerbungen");
    // U08: zero visible results remove the old detail and show an explicit
    // empty detail state with a reset action (never a stale hidden selection).
    const emptyDetail = document.querySelector(".applications-detail--empty") as HTMLElement;
    expect(emptyDetail).not.toBeNull();
    expect(emptyDetail).not.toHaveAttribute("data-application-id");
    expect(emptyDetail).toHaveTextContent("Keine Bewerbung in dieser Ansicht");
    expect(screen.queryByRole("heading", { name: "Data Analyst", level: 5 })).toBeNull();
    expect(screen.queryByRole("navigation", { name: "Bewerbung wechseln" })).toBeNull();
    fireEvent.click(within(emptyDetail).getByRole("button", { name: "Filter und Suche zurücksetzen" }));
    await waitFor(() => expect(listItemCount()).toBe(3));
    expect(input).toHaveValue("");
    // U08: reset keeps the active sort (oldest first), so the first visible
    // application is now Frontend Developer (the previous empty detail had no
    // selection to restore).
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "search-frontend"
    );
    expect(screen.getByRole("heading", { name: "Frontend Developer", level: 5 })).toBeInTheDocument();
  });

  it("uses only the loaded applications: no list, fetch, mutation or provider calls on search", async () => {
    const { repository } = renderSection(inventory());
    await waitFor(() => expect(listItemCount()).toBe(3));

    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const listSpy = vi.spyOn(repository, "list");
    const updateSpy = vi.spyOn(repository, "update");
    const createSpy = vi.spyOn(repository, "create");
    const transitionSpy = vi.spyOn(repository, "transitionStatus");
    const deleteSpy = vi.spyOn(repository, "delete");

    const input = searchInput();
    fireEvent.change(input, { target: { value: "acme" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Data Analyst", "Frontend Developer"]));
    fireEvent.change(input, { target: { value: "berlin" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Frontend Developer"]));
    fireEvent.click(screen.getByRole("button", { name: "Suche löschen" }));
    await waitFor(() => expect(listItemCount()).toBe(3));

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(listSpy).not.toHaveBeenCalled();
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(transitionSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
  });

  it("keeps the query across selection, detail, edit, mobile pane and area changes without changing selection or dirty input", async () => {
    const apps = [
      makeApp("persist-data", {
        title: "Data Analyst",
        company: "Acme GmbH",
        location: ["Hamburg"],
        now: "2026-12-03T10:00:00.000Z",
      }),
      makeApp("persist-backend", {
        title: "Backend Engineer",
        company: "Siemens AG",
        location: ["München"],
        now: "2026-12-02T10:00:00.000Z",
      }),
      makeApp("persist-frontend", {
        title: "Frontend Developer",
        company: "Acme GmbH",
        location: ["Berlin"],
        now: "2026-12-01T10:00:00.000Z",
        notes: "Startnotiz",
      }),
    ];
    renderSection(apps, "de", true);
    await waitFor(() => expect(listItemCount()).toBe(3));
    await screen.findByRole("heading", { name: "Data Analyst", level: 5 });

    const input = searchInput();
    fireEvent.change(input, { target: { value: "acme" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Data Analyst", "Frontend Developer"]));

    fireEvent.click(cardButtons().find((button) => button.textContent?.includes("Frontend Developer"))!);
    await waitFor(() =>
      expect(document.querySelector(".applications-detail")).toHaveAttribute(
        "data-application-id",
        "persist-frontend"
      )
    );
    expect(input).toHaveValue("acme");

    const layout = document.querySelector<HTMLElement>(".applications-layout")!;
    fireEvent.click(screen.getByRole("button", { name: "Liste" }));
    await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "list"));
    expect(input).toHaveValue("acme");
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "detail"));
    expect(input).toHaveValue("acme");

    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Entwurf bleibt" },
    });

    // U08: a search that keeps the selected application visible applies
    // immediately without touching editing or the dirty input.
    fireEvent.change(input, { target: { value: "frontend" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Frontend Developer"]));
    expect(input).toHaveValue("frontend");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Entwurf bleibt");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "persist-frontend"
    );
    expect(screen.getByRole("heading", { name: "Frontend Developer", level: 5 })).toBeInTheDocument();

    // A search that would switch the selection while the draft is dirty is
    // staged in the existing navigation guard; continue keeps old view,
    // selection and draft.
    fireEvent.change(input, { target: { value: "siemens" } });
    const viewGuard = await screen.findByRole("alertdialog", { name: "Ungespeicherte Änderungen" });
    expect(input).toHaveValue("frontend");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "persist-frontend"
    );
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Entwurf bleibt");
    fireEvent.click(within(viewGuard).getByRole("button", { name: "Weiter bearbeiten" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(input).toHaveValue("frontend");
    expect(cardTitles()).toEqual(["Frontend Developer"]);
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Entwurf bleibt");

    // Close the edit mask via the existing dirty guard; query stays intact.
    fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));
    const guard = await screen.findByRole("alertdialog", { name: "Ungespeicherte Änderungen" });
    fireEvent.click(within(guard).getByRole("button", { name: "Änderungen verwerfen" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(input).toHaveValue("frontend");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "persist-frontend"
    );

    fireEvent.click(document.querySelector<HTMLButtonElement>('.applications-area-button[data-area="career"]')!);
    expect(input).toHaveValue("frontend");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "persist-frontend"
    );
  });

  it("guards a query change while own-letter input is dirty: continue keeps, discard applies and drops", async () => {
    const apps = [
      makeApp("own-a", {
        title: "Own A Role",
        company: "Own Co",
        now: "2026-12-02T10:00:00.000Z",
        coverLetter: "",
      }),
      makeApp("own-b", {
        title: "Own B Role",
        company: "Other Co",
        now: "2026-12-01T10:00:00.000Z",
        coverLetter: "",
      }),
    ];
    const { repository } = renderSection(apps, "de", true);
    await waitFor(() => expect(listItemCount()).toBe(2));
    await screen.findByRole("heading", { name: "Own A Role", level: 5 });

    const input = searchInput();
    fireEvent.click(screen.getByRole("tab", { name: "Dokumente" }));
    const ownLetter = await screen.findByRole("region", { name: "Eigenes Anschreiben" });
    fireEvent.click(within(ownLetter).getByRole("button", { name: "Eigenes Anschreiben hinterlegen" }));
    fireEvent.change(within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" }), {
      target: { value: "Nicht verlieren" },
    });

    // U08: switching selection through search is guarded while dirty.
    fireEvent.change(input, { target: { value: "other" } });
    const guard = await screen.findByRole("alertdialog", { name: "Ungespeichertes Anschreiben" });
    expect(input).toHaveValue("");
    expect(listItemCount()).toBe(2);
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "own-a"
    );
    expect(within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" })).toHaveValue(
      "Nicht verlieren"
    );

    fireEvent.click(within(guard).getByRole("button", { name: "Weiter bearbeiten" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(input).toHaveValue("");
    expect(listItemCount()).toBe(2);
    expect(within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" })).toHaveValue(
      "Nicht verlieren"
    );

    // Discard applies the new view and drops the dirty own-letter draft.
    fireEvent.change(input, { target: { value: "other" } });
    const discardGuard = await screen.findByRole("alertdialog", { name: "Ungespeichertes Anschreiben" });
    fireEvent.click(within(discardGuard).getByRole("button", { name: "Änderungen verwerfen" }));
    await waitFor(() => expect(cardTitles()).toEqual(["Own B Role"]));
    expect(input).toHaveValue("other");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "own-b"
    );
    expect(screen.getByRole("heading", { name: "Own B Role", level: 5 })).toBeInTheDocument();
    expect((await repository.get("own-a"))?.documents.coverLetterDraft).toBe("");
  });

  it("guards a query change while MOCEF markdown input is dirty", async () => {
    const apps = [
      makeApp("md-a", {
        title: "Markdown A Role",
        company: "MOCEF Co",
        now: "2026-12-02T10:00:00.000Z",
      }),
      makeApp("md-b", {
        title: "Markdown B Role",
        company: "Other Co",
        now: "2026-12-01T10:00:00.000Z",
      }),
    ];
    renderSection(apps);
    await waitFor(() => expect(listItemCount()).toBe(2));
    await screen.findByRole("heading", { name: "Markdown A Role", level: 5 });

    const input = searchInput();
    fireEvent.click(document.querySelector<HTMLButtonElement>('.applications-area-button[data-area="mocef"]')!);
    const exportTab = await screen.findByRole("tab", { name: "Export" });
    expect(exportTab).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("tab", { name: "Import-Vorschau" }));
    const markdown = screen.getByLabelText("MOCEF-Markdown einfügen");
    fireEvent.change(markdown, { target: { value: "Ungespeicherter Markdown-Entwurf" } });

    fireEvent.change(input, { target: { value: "other" } });
    const guard = await screen.findByRole("alertdialog", { name: "Ungespeicherte MOCEF-Eingabe" });
    expect(within(guard).queryByRole("button", { name: "Speichern und wechseln" })).toBeNull();
    expect(input).toHaveValue("");
    expect(cardTitles()).toEqual(["Markdown A Role", "Markdown B Role"]);
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "md-a"
    );
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(
      "Ungespeicherter Markdown-Entwurf"
    );

    fireEvent.click(within(guard).getByRole("button", { name: "Weiter bearbeiten" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(input).toHaveValue("");
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(
      "Ungespeicherter Markdown-Entwurf"
    );
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "md-a"
    );
  });

  it("exposes localized English search, count and pager labels", async () => {
    const apps = [
      makeApp("en-2", {
        title: "English Second",
        company: "Beta Ltd",
        location: ["London"],
        now: "2026-12-02T10:00:00.000Z",
      }),
      makeApp("en-1", {
        title: "English First",
        company: "Alpha Ltd",
        location: ["Berlin"],
        now: "2026-12-01T10:00:00.000Z",
      }),
    ];
    renderSection(apps, "en");
    await waitFor(() => expect(listItemCount()).toBe(2));
    await screen.findByRole("heading", { name: "English Second", level: 5 });

    const input = screen.getByLabelText("Search applications") as HTMLInputElement;
    expect(input).toHaveAttribute("placeholder", "Search title, employer or location…");
    expect(screen.getByRole("search", { name: "Application search" })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Switch application" });
    expect(within(nav).getByRole("button", { name: "Previous application" })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: "Next application" })).toBeEnabled();
    expect(nav).toHaveTextContent("Previous");
    expect(nav).toHaveTextContent("Next");
    expect(document.querySelector(".applications-detail__pager-position")).toHaveTextContent("1 / 2");

    fireEvent.change(input, { target: { value: "beta" } });
    await waitFor(() => expect(cardTitles()).toEqual(["English Second"]));
    expect(searchStatusText()).toContain("1 of 2 applications");
    expect(screen.getByRole("button", { name: "Clear search" })).toBeInTheDocument();
  });
});

describe("JM-CAREER-DASHBOARD-ANALYTICS-01L-CORRECTION-01 — compact list entries", () => {
  const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

  it("keeps the compact card CSS within the typical <=90px / wrapped <=110px card target and preserves row invariants", () => {
    const cardRule = css.match(/\.applications-section \.applications-card \{([^}]*)\}/)?.[1] ?? "";
    expect(cardRule).not.toBe("");
    const minHeight = Number(cardRule.match(/min-height:\s*(\d+)px/)?.[1] ?? 0);
    expect(minHeight).toBeGreaterThanOrEqual(44);
    expect(minHeight).toBeGreaterThanOrEqual(64);
    expect(minHeight).toBeLessThanOrEqual(88);
    expect(cardRule).toMatch(/padding:\s*5px 10px/);
    expect(cardRule).toMatch(/gap:\s*1px/);
    expect(css).toMatch(/\.applications-section \.applications-card__status-mark \{[^}]*flex:\s*0 0 auto/);
    expect(css).toMatch(
      /\.applications-section \.applications-list > li \{[^}]*flex:\s*0 0 auto;/
    );
    expect(css).toMatch(/\.applications-section \.applications-list > li \{[^}]*width:\s*100%;/);
    expect(css).toMatch(
      /\.applications-section \.applications-list > li > \.applications-list__item \{[^}]*width:\s*100%;/
    );
    // The list stays a direct child of `.applications-layout` (no wrapper added).
    expect(css).not.toMatch(/\.applications-layout\s*>\s*div\s*>\s*\.applications-list/);
  });

  it("keeps the employer/location meta row full-width without the status chip, and status in the sub row", () => {
    const rule = (selector: string) =>
      css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
    const metaRule = rule(".applications-section .applications-card__meta");
    expect(metaRule).not.toBe("");
    expect(metaRule).toMatch(/display:\s*flex/);
    expect(metaRule).toMatch(/flex-wrap:\s*nowrap/);
    expect(metaRule).toMatch(/width:\s*100%/);
    expect(metaRule).not.toMatch(/justify-content:\s*space-between/);
    const orgRule = rule(".applications-section .applications-card__org");
    expect(orgRule).toMatch(/width:\s*100%/);
    expect(orgRule).toMatch(/min-width:\s*0/);
    expect(orgRule).toMatch(/overflow:\s*hidden/);
    // Employer keeps natural width and only ellipsizes when genuinely too long;
    // location yields first when the combined "employer · location" line overflows.
    const companyRule = rule(".applications-section .applications-card__company");
    expect(companyRule).toMatch(/flex:\s*0 0 auto/);
    expect(companyRule).toMatch(/max-width:\s*100%/);
    expect(companyRule).toMatch(/text-overflow:\s*ellipsis/);
    const locationRule = rule(".applications-section .applications-card__location");
    expect(locationRule).toMatch(/flex:\s*0 1 auto/);
    expect(locationRule).toMatch(/min-width:\s*0/);
    expect(locationRule).toMatch(/text-overflow:\s*ellipsis/);
    const subRule = rule(".applications-section .applications-card__sub");
    expect(subRule).toMatch(/display:\s*flex/);
    expect(subRule).toMatch(/flex-wrap:\s*wrap/);
    // Correction round 2 override: the status chip shrinks/wraps inside the
    // card content box instead of overflowing it; label text is never clipped.
    const statusOverride =
      css.match(
        /\.applications-section \.applications-card \.applications-card__status \{([^}]*)\}/g
      )?.pop() ?? "";
    expect(statusOverride).not.toBe("");
    expect(statusOverride).toMatch(/flex:\s*0 1 auto/);
    expect(statusOverride).toMatch(/min-width:\s*0/);
    expect(statusOverride).toMatch(/max-width:\s*100%/);
    expect(statusOverride).toMatch(/box-sizing:\s*border-box/);
    expect(statusOverride).toMatch(/font-size:\s*0\.68rem/);
    expect(statusOverride).toMatch(/padding:\s*0 4px/);
    expect(statusOverride).toMatch(/gap:\s*2px/);
    expect(statusOverride).toMatch(/white-space:\s*normal/);
    expect(statusOverride).toMatch(/overflow-wrap:\s*anywhere/);
    expect(statusOverride).not.toMatch(/text-overflow:\s*ellipsis/);
    expect(statusOverride).not.toMatch(/overflow:\s*hidden/);
    const statusTextRule =
      css.match(
        /\.applications-section \.applications-card \.applications-card__status-text \{([^}]*)\}/
      )?.[1] ?? "";
    expect(statusTextRule).not.toBe("");
    expect(statusTextRule).toMatch(/min-width:\s*0/);
    expect(statusTextRule).toMatch(/max-width:\s*100%/);
    expect(statusTextRule).toMatch(/white-space:\s*normal/);
    expect(statusTextRule).toMatch(/overflow-wrap:\s*anywhere/);
    // Status chip is styled as part of the card but no rule moves it back to meta.
    expect(css).not.toMatch(/\.applications-card__meta[^{]*\.applications-card__status/);
  });

  it("keeps the corrected desktop grid override with a wider detail pane and dots between list and detail", () => {
    expect(css).toMatch(
      /@media \(min-width: 981px\) \{\s*\.applications-section \.applications-layout \{\s*grid-template-columns:\s*minmax\(235px, 250px\) 32px minmax\(0, 1fr\);\s*column-gap:\s*10px;\s*\}\s*\}/
    );
  });

  it("renders visible compact fields, direct row data hooks, selection ✓ and status marks in the sub row", async () => {
    const today = new Date();
    const due = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const apps = [
      makeApp("compact-1", {
        title: "Compact Frontend Role",
        company: "Compact GmbH",
        location: ["Berlin"],
        status: "interview",
        applicationDate: "2026-12-02",
        followUp: { dueOn: due, status: "open" },
        now: "2026-12-02T10:00:00.000Z",
      }),
      makeApp("compact-2", {
        title: "Second Compact Role",
        company: "Other AG",
        now: "2026-12-01T10:00:00.000Z",
      }),
    ];
    renderSection(apps);
    await waitFor(() => expect(listItemCount()).toBe(2));
    await screen.findByRole("heading", { name: "Compact Frontend Role", level: 5 });

    const layout = document.querySelector<HTMLElement>(".applications-layout")!;
    const list = document.querySelector<HTMLUListElement>(".applications-list")!;
    expect(list.parentElement).toBe(layout);
    expect(layout.firstElementChild).toBe(list);
    const rows = Array.from(list.children);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveAttribute("data-application-id", "compact-1");
    expect(rows[1]).toHaveAttribute("data-application-id", "compact-2");

    const card = rows[0].querySelector<HTMLButtonElement>(".applications-card")!;
    expect(card.children).toHaveLength(3);
    expect(card).toHaveAttribute("aria-current", "true");
    expect(card.querySelector(".applications-card__head")).toHaveTextContent("Compact Frontend Role");
    expect(card.querySelector(".applications-card__selected-mark")).toHaveTextContent("✓");
    expect(card).toHaveTextContent("Compact Frontend Role");
    expect(card).toHaveTextContent("Compact GmbH");
    expect(card).toHaveTextContent("Berlin");
    expect(card).toHaveTextContent("Vorstellungsgespräch");
    expect(card).toHaveTextContent("Bewerbungsdatum:");
    expect(card).toHaveTextContent("Heute nachfassen");

    // Employer/location live in the full-width meta row; status lives in the sub row.
    const meta = card.querySelector(".applications-card__meta");
    expect(meta?.querySelector(".applications-card__company")).toHaveTextContent("Compact GmbH");
    expect(meta?.querySelector(".applications-card__location")).toHaveTextContent("Berlin");
    expect(meta?.querySelector(".applications-card__company")?.getAttribute("title")).toBe("Compact GmbH");
    expect(meta?.querySelector(".applications-card__status")).toBeNull();
    const sub = card.querySelector(".applications-card__sub");
    expect(sub?.querySelector(".applications-card__date")).toHaveTextContent("Bewerbungsdatum:");
    expect(sub?.querySelector(".applications-card__status")).toHaveTextContent("Vorstellungsgespräch");
    expect(sub?.querySelector(".applications-card__followup--today")).toHaveTextContent("Heute nachfassen");
    const interviewMark = sub?.querySelector(".applications-card__status-mark");
    expect(interviewMark).toHaveAttribute("aria-hidden", "true");
    expect(interviewMark?.textContent?.trim()).not.toBe("");

    const secondCard = rows[1].querySelector<HTMLButtonElement>(".applications-card")!;
    const secondSub = secondCard.querySelector(".applications-card__sub");
    const draftMark = secondSub?.querySelector(".applications-card__status-mark");
    expect(draftMark?.textContent?.trim()).not.toBe("");
    expect(draftMark?.textContent).not.toBe(interviewMark?.textContent);
    expect(secondSub).toHaveTextContent("Entwurf");
    expect(secondSub).toHaveTextContent("Erstellt:");
    expect(secondCard.querySelector(".applications-card__meta")?.querySelector(".applications-card__status")).toBeNull();
    expect(card).toHaveAttribute(
      "aria-label",
      expect.stringMatching(
        /Compact Frontend Role — Compact GmbH — Vorstellungsgespräch — Berlin — Bewerbungsdatum:.*Heute nachfassen/
      )
    );
  });
});

describe("JM-CAREER-DASHBOARD-ANALYTICS-01L-CORRECTION-01 — previous/next navigation", () => {
  function navigationApps(): SessionApplicationV1[] {
    return [
      makeApp("nav-gamma", {
        title: "Gamma Role",
        company: "Gamma Co",
        now: "2026-12-03T10:00:00.000Z",
      }),
      makeApp("nav-beta", {
        title: "Beta Role",
        company: "Beta Co",
        now: "2026-12-02T10:00:00.000Z",
      }),
      makeApp("nav-alpha", {
        title: "Alpha Role",
        company: "Alpha Co",
        now: "2026-12-01T10:00:00.000Z",
      }),
    ];
  }

  it("follows the current filtered/searched/sorted visible order with boundaries and visible-match selection", async () => {
    const { repository } = renderSection(navigationApps());
    await waitFor(() => expect(listItemCount()).toBe(3));
    await screen.findByRole("heading", { name: "Gamma Role", level: 5 });
    const updateSpy = vi.spyOn(repository, "update");
    const deleteSpy = vi.spyOn(repository, "delete");

    const prev = () => within(pager()).getByRole("button", { name: "Vorherige Bewerbung" });
    const next = () => within(pager()).getByRole("button", { name: "Nächste Bewerbung" });

    expect(pagerPositionText()).toContain("1 / 3");
    expect(prev()).toBeDisabled();
    expect(next()).toBeEnabled();

    fireEvent.click(next());
    await waitFor(() => expect(screen.getByRole("heading", { name: "Beta Role", level: 5 })).toBeInTheDocument());
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "nav-beta"
    );
    expect(document.querySelector('.applications-list__item[aria-current="true"]')).toHaveTextContent(
      "Beta Role"
    );
    expect(pagerPositionText()).toContain("2 / 3");
    expect(prev()).toBeEnabled();
    expect(next()).toBeEnabled();

    fireEvent.click(next());
    await waitFor(() => expect(screen.getByRole("heading", { name: "Alpha Role", level: 5 })).toBeInTheDocument());
    expect(pagerPositionText()).toContain("3 / 3");
    expect(next()).toBeDisabled();
    expect(prev()).toBeEnabled();

    fireEvent.click(prev());
    await waitFor(() => expect(screen.getByRole("heading", { name: "Beta Role", level: 5 })).toBeInTheDocument());
    expect(pagerPositionText()).toContain("2 / 3");

    // Current sort order defines previous/next.
    fireEvent.change(screen.getByLabelText("Nach Datum sortieren"), {
      target: { value: "oldest" },
    });
    await waitFor(() => expect(cardTitles()).toEqual(["Alpha Role", "Beta Role", "Gamma Role"]));
    expect(pagerPositionText()).toContain("2 / 3");
    fireEvent.click(prev());
    await waitFor(() => expect(screen.getByRole("heading", { name: "Alpha Role", level: 5 })).toBeInTheDocument());
    expect(pagerPositionText()).toContain("1 / 3");
    expect(prev()).toBeDisabled();
    fireEvent.click(next());
    await waitFor(() => expect(screen.getByRole("heading", { name: "Beta Role", level: 5 })).toBeInTheDocument());

    // U08: search narrows the list and selects the visible match.
    fireEvent.change(searchInput(), { target: { value: "gamma" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Gamma Role"]));
    expect(prev()).toBeDisabled();
    expect(next()).toBeDisabled();
    expect(pagerPositionText()).toContain("1 / 1");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "nav-gamma"
    );
    expect(screen.getByRole("heading", { name: "Gamma Role", level: 5 })).toBeInTheDocument();

    // Zero visible results remove the old detail and show the explicit empty state.
    fireEvent.change(searchInput(), { target: { value: "" } });
    await waitFor(() => expect(listItemCount()).toBe(3));
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "nav-gamma"
    );
    fireEvent.change(screen.getByLabelText("Statusfilter"), { target: { value: "rejected" } });
    await waitFor(() => expect(listItemCount()).toBe(0));
    expect(screen.queryByRole("heading", { name: "Beta Role", level: 5 })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Gamma Role", level: 5 })).toBeNull();
    expect(document.querySelector(".applications-detail--empty")).not.toBeNull();
    expect(screen.queryByRole("navigation", { name: "Bewerbung wechseln" })).toBeNull();

    fireEvent.change(screen.getByLabelText("Statusfilter"), { target: { value: "all" } });
    await waitFor(() => expect(listItemCount()).toBe(3));
    // Single visible match is both first and last.
    fireEvent.change(searchInput(), { target: { value: "beta" } });
    await waitFor(() => expect(cardTitles()).toEqual(["Beta Role"]));
    expect(pagerPositionText()).toContain("1 / 1");
    expect(prev()).toBeDisabled();
    expect(next()).toBeDisabled();
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "nav-beta"
    );

    expect(updateSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
  });

  it("routes prev/next through the edit dirty guard: continue keeps state, discard drops it, save persists and switches", async () => {
    const apps = [
      makeApp("guard-one", {
        title: "Guard One Role",
        company: "Guard Co",
        now: "2026-12-02T10:00:00.000Z",
        notes: "Startnotiz",
      }),
      makeApp("guard-two", {
        title: "Guard Two Role",
        company: "Guard Co",
        now: "2026-12-01T10:00:00.000Z",
      }),
    ];
    const { repository } = renderSection(apps);
    await waitFor(() => expect(listItemCount()).toBe(2));
    await screen.findByRole("heading", { name: "Guard One Role", level: 5 });
    const updateSpy = vi.spyOn(repository, "update");
    const prev = () => within(pager()).getByRole("button", { name: "Vorherige Bewerbung" });
    const next = () => within(pager()).getByRole("button", { name: "Nächste Bewerbung" });

    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Nicht verlieren" },
    });

    fireEvent.click(next());
    const guardContinue = await screen.findByRole("alertdialog", {
      name: "Ungespeicherte Änderungen",
    });
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "guard-one"
    );
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Nicht verlieren");

    // Continue editing keeps selection and dirty input.
    fireEvent.click(within(guardContinue).getByRole("button", { name: "Weiter bearbeiten" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByRole("dialog", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Nicht verlieren");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "guard-one"
    );

    // Discard switches selection without saving.
    fireEvent.click(next());
    const guardDiscard = await screen.findByRole("alertdialog", {
      name: "Ungespeicherte Änderungen",
    });
    fireEvent.click(within(guardDiscard).getByRole("button", { name: "Änderungen verwerfen" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Guard Two Role", level: 5 })).toBeInTheDocument()
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "guard-two"
    );
    expect(updateSpy).not.toHaveBeenCalled();
    expect((await repository.get("guard-one"))?.notes).toBe("Startnotiz");

    // Save and switch persists the dirty form, then switches to the next app.
    fireEvent.click(prev());
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Guard One Role", level: 5 })).toBeInTheDocument()
    );
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Gespeichert und gewechselt" },
    });
    fireEvent.click(next());
    const guardSave = await screen.findByRole("alertdialog", {
      name: "Ungespeicherte Änderungen",
    });
    fireEvent.click(within(guardSave).getByRole("button", { name: "Speichern und wechseln" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Guard Two Role", level: 5 })).toBeInTheDocument()
    );
    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    expect((await repository.get("guard-one"))?.notes).toBe("Gespeichert und gewechselt");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "guard-two"
    );
  });

  it("routes prev/next through the own-letter dirty guard: continue, discard and save-and-switch", async () => {
    const apps = [
      makeApp("own-one", {
        title: "Own One Role",
        company: "Own Co",
        now: "2026-12-02T10:00:00.000Z",
        coverLetter: "",
      }),
      makeApp("own-two", {
        title: "Own Two Role",
        company: "Other Co",
        now: "2026-12-01T10:00:00.000Z",
        coverLetter: "",
      }),
    ];
    const { repository } = renderSection(apps);
    await waitFor(() => expect(listItemCount()).toBe(2));
    await screen.findByRole("heading", { name: "Own One Role", level: 5 });
    const prev = () => within(pager()).getByRole("button", { name: "Vorherige Bewerbung" });
    const next = () => within(pager()).getByRole("button", { name: "Nächste Bewerbung" });

    fireEvent.click(screen.getByRole("tab", { name: "Dokumente" }));
    const ownLetter = await screen.findByRole("region", { name: "Eigenes Anschreiben" });
    fireEvent.click(within(ownLetter).getByRole("button", { name: "Eigenes Anschreiben hinterlegen" }));
    fireEvent.change(within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" }), {
      target: { value: "Nicht verlieren" },
    });

    fireEvent.click(next());
    const guard = await screen.findByRole("alertdialog", {
      name: "Ungespeichertes Anschreiben",
    });
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "own-one"
    );
    expect(within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" })).toHaveValue(
      "Nicht verlieren"
    );

    fireEvent.click(within(guard).getByRole("button", { name: "Weiter bearbeiten" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" })).toHaveValue(
      "Nicht verlieren"
    );
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "own-one"
    );

    const updateSpy = vi.spyOn(repository, "update");
    fireEvent.click(next());
    const guardDiscard = await screen.findByRole("alertdialog", {
      name: "Ungespeichertes Anschreiben",
    });
    fireEvent.click(within(guardDiscard).getByRole("button", { name: "Änderungen verwerfen" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Own Two Role", level: 5 })).toBeInTheDocument()
    );
    expect(updateSpy).not.toHaveBeenCalled();
    expect((await repository.get("own-one"))?.documents.coverLetterDraft).toBe("");

    // Return, edit dirty again, then save-and-switch.
    fireEvent.click(prev());
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Own One Role", level: 5 })).toBeInTheDocument()
    );
    fireEvent.click(screen.getByRole("tab", { name: "Dokumente" }));
    const ownLetterAgain = await screen.findByRole("region", { name: "Eigenes Anschreiben" });
    fireEvent.click(within(ownLetterAgain).getByRole("button", { name: "Eigenes Anschreiben hinterlegen" }));
    fireEvent.change(within(ownLetterAgain).getByRole("textbox", { name: "Dein Anschreibentext" }), {
      target: { value: "Anschreiben speichern" },
    });
    fireEvent.click(next());
    const guardSave = await screen.findByRole("alertdialog", {
      name: "Ungespeichertes Anschreiben",
    });
    fireEvent.click(within(guardSave).getByRole("button", { name: "Anschreiben speichern und wechseln" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Own Two Role", level: 5 })).toBeInTheDocument()
    );
    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    expect((await repository.get("own-one"))?.documents.coverLetterDraft).toBe(
      "Anschreiben speichern"
    );
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "own-two"
    );
  });
});

describe("U08 — filter/search view guard with dirty drafts", () => {
  function guardInventory(): SessionApplicationV1[] {
    return [
      makeApp("view-draft", {
        title: "Draft View Role",
        company: "Guard GmbH",
        now: "2026-12-03T10:00:00.000Z",
        status: "draft",
        notes: "Startnotiz",
      }),
      makeApp("view-submitted", {
        title: "Submitted View Role",
        company: "Guard GmbH",
        now: "2026-12-02T10:00:00.000Z",
        status: "submitted",
      }),
      makeApp("view-rejected", {
        title: "Rejected View Role",
        company: "Other AG",
        now: "2026-12-01T10:00:00.000Z",
        status: "rejected",
      }),
    ];
  }

  it("stages a select-changing filter change while the edit draft is dirty: continue, discard and save-and-switch", async () => {
    const { repository } = renderSection(guardInventory());
    await waitFor(() => expect(listItemCount()).toBe(3));
    await screen.findByRole("heading", { name: "Draft View Role", level: 5 });
    const updateSpy = vi.spyOn(repository, "update");

    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Draft bleibt erhalten" },
    });

    // Continue keeps old view, old selection and the dirty draft.
    fireEvent.change(screen.getByLabelText("Statusfilter"), { target: { value: "submitted" } });
    const guardContinue = await screen.findByRole("alertdialog", { name: "Ungespeicherte Änderungen" });
    expect(screen.getByLabelText("Statusfilter")).toHaveValue("all");
    expect(cardTitles()).toHaveLength(3);
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Draft bleibt erhalten");
    fireEvent.click(within(guardContinue).getByRole("button", { name: "Weiter bearbeiten" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByLabelText("Statusfilter")).toHaveValue("all");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "view-draft"
    );

    // Discard applies the new view and drops the draft without a write.
    fireEvent.change(screen.getByLabelText("Statusfilter"), { target: { value: "submitted" } });
    const guardDiscard = await screen.findByRole("alertdialog", { name: "Ungespeicherte Änderungen" });
    fireEvent.click(within(guardDiscard).getByRole("button", { name: "Änderungen verwerfen" }));
    await waitFor(() => expect(cardTitles()).toEqual(["Submitted View Role"]));
    expect(screen.getByLabelText("Statusfilter")).toHaveValue("submitted");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "view-submitted"
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(updateSpy).not.toHaveBeenCalled();
    expect((await repository.get("view-draft"))?.notes).toBe("Startnotiz");

    // Reset view, edit dirty again and use save-and-switch for a filter change.
    fireEvent.change(screen.getByLabelText("Statusfilter"), { target: { value: "all" } });
    await waitFor(() => expect(listItemCount()).toBe(3));
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Gespeichert vor dem Wechsel" },
    });
    // U08: only a view change that would switch the selected application is
    // staged; switching to "draft" hides the edited submitted application.
    fireEvent.change(screen.getByLabelText("Statusfilter"), { target: { value: "draft" } });
    const guardSave = await screen.findByRole("alertdialog", { name: "Ungespeicherte Änderungen" });
    fireEvent.click(within(guardSave).getByRole("button", { name: "Speichern und wechseln" }));
    await waitFor(() => expect(cardTitles()).toEqual(["Draft View Role"]));
    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    expect(screen.getByLabelText("Statusfilter")).toHaveValue("draft");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "view-draft"
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    expect((await repository.get("view-submitted"))?.notes).toBe("Gespeichert vor dem Wechsel");
  });

  it("routes a zero-result search through the dirty guard, removes the old detail and resets cleanly", async () => {
    const { repository } = renderSection(guardInventory());
    await waitFor(() => expect(listItemCount()).toBe(3));
    await screen.findByRole("heading", { name: "Draft View Role", level: 5 });
    const updateSpy = vi.spyOn(repository, "update");

    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Wird verworfen" },
    });

    fireEvent.change(searchInput(), { target: { value: "kein-treffer" } });
    const guard = await screen.findByRole("alertdialog", { name: "Ungespeicherte Änderungen" });
    // Continue keeps the old non-empty view and detail.
    fireEvent.click(within(guard).getByRole("button", { name: "Weiter bearbeiten" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(listItemCount()).toBe(3);
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "view-draft"
    );

    fireEvent.change(searchInput(), { target: { value: "kein-treffer" } });
    const discard = await screen.findByRole("alertdialog", { name: "Ungespeicherte Änderungen" });
    fireEvent.click(within(discard).getByRole("button", { name: "Änderungen verwerfen" }));
    await waitFor(() => expect(listItemCount()).toBe(0));
    const emptyDetail = document.querySelector(".applications-detail--empty") as HTMLElement;
    expect(emptyDetail).not.toBeNull();
    expect(emptyDetail).not.toHaveAttribute("data-application-id");
    expect(screen.queryByRole("heading", { name: "Draft View Role", level: 5 })).toBeNull();
    expect(screen.queryByRole("navigation", { name: "Bewerbung wechseln" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Bewerbungsdaten bearbeiten" })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(updateSpy).not.toHaveBeenCalled();

    fireEvent.click(within(emptyDetail).getByRole("button", { name: "Filter und Suche zurücksetzen" }));
    await waitFor(() => expect(listItemCount()).toBe(3));
    expect(searchInput()).toHaveValue("");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "view-draft"
    );
    expect(screen.getByRole("heading", { name: "Draft View Role", level: 5 })).toBeInTheDocument();
  });

  it("MOCEF dirty view guard: cancel keeps old view and input, confirmed discard applies the new view", async () => {
    const apps = [
      makeApp("mocef-a", {
        title: "Mocef A Role",
        company: "Mocef Co",
        now: "2026-12-02T10:00:00.000Z",
      }),
      makeApp("mocef-b", {
        title: "Mocef B Role",
        company: "Other Co",
        now: "2026-12-01T10:00:00.000Z",
      }),
    ];
    const confirmSpy = vi.spyOn(window, "confirm");
    renderSection(apps);
    await waitFor(() => expect(listItemCount()).toBe(2));
    await screen.findByRole("heading", { name: "Mocef A Role", level: 5 });

    fireEvent.click(document.querySelector<HTMLButtonElement>('.applications-area-button[data-area="mocef"]')!);
    await screen.findByRole("tab", { name: "Export" });
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), {
      target: { value: "Ungespeicherter MOCEF-Inhalt" },
    });

    // Discard with cancelled confirm drops only the staged view.
    confirmSpy.mockReturnValue(false);
    fireEvent.change(searchInput(), { target: { value: "other" } });
    const guard = await screen.findByRole("alertdialog", { name: "Ungespeicherte MOCEF-Eingabe" });
    fireEvent.click(within(guard).getByRole("button", { name: "Änderungen verwerfen" }));
    await waitFor(() => expect(confirmSpy).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(searchInput()).toHaveValue("");
    expect(listItemCount()).toBe(2);
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "mocef-a"
    );
    expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue("Ungespeicherter MOCEF-Inhalt");

    // Confirmed discard closes MOCEF and applies the staged view.
    confirmSpy.mockReturnValue(true);
    fireEvent.change(searchInput(), { target: { value: "other" } });
    const guard2 = await screen.findByRole("alertdialog", { name: "Ungespeicherte MOCEF-Eingabe" });
    fireEvent.click(within(guard2).getByRole("button", { name: "Änderungen verwerfen" }));
    await waitFor(() => expect(cardTitles()).toEqual(["Mocef B Role"]));
    expect(searchInput()).toHaveValue("other");
    expect(document.querySelector(".applications-detail")).toHaveAttribute(
      "data-application-id",
      "mocef-b"
    );
    expect(screen.getByRole("heading", { name: "Mocef B Role", level: 5 })).toBeInTheDocument();
    expect(document.querySelector(".mocef-workspace--open")).toBeNull();
    expect(confirmSpy).toHaveBeenCalledTimes(2);
  });
});
