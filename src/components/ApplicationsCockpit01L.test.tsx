import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import type { ApplicationJobReferenceV1 } from "../lib/applications/contractTypes";

const NOW = "2026-12-01T10:00:00.000Z";

function app(localId: string, title: string, now = NOW): SessionApplicationV1 {
  const job: ApplicationJobReferenceV1 = {
    jobId: `job-${localId}`,
    title,
    companyName: `Company ${localId}`,
    location: ["Berlin"],
    source: ["manual"],
    jobOrigin: "manual",
  };
  return {
    ...createSessionApplication({
      localId,
      now,
      coverLetter: "Dear team,",
      job,
    }),
    contact: { name: "Anna Beispiel", email: "anna@example.com", phone: "+49 30 123456" },
    notes: "Bestehende Notiz",
  };
}

function renderSection(initial: SessionApplicationV1[]) {
  const repository = createSessionApplicationRepository({ initial });
  const view = render(
    <LangProvider>
      <ApplicationsSection repository={repository} storageMode="session" />
    </LangProvider>
  );
  return { ...view, repository };
}

beforeEach(() => {
  localStorage.clear();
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

describe("JM-CAREER-DASHBOARD-ANALYTICS-01L — scrollable list", () => {
  it("renders an accessible scroll region and brings the selected card into view inside the list only", async () => {
    const scrollSpy = vi.fn();
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollSpy;
    try {
      const apps = [
        app("scroll-1", "Scroll Role 1", "2026-12-01T10:00:00.000Z"),
        app("scroll-2", "Scroll Role 2", "2026-12-02T10:00:00.000Z"),
        app("scroll-3", "Scroll Role 3", "2026-12-03T10:00:00.000Z"),
      ];
      renderSection(apps);
      await waitFor(() =>
        expect(document.querySelectorAll(".applications-list__item")).toHaveLength(3)
      );
      await waitFor(() =>
        expect(document.querySelector(".applications-detail")).not.toBeNull()
      );
      const list = document.querySelector<HTMLElement>(".applications-list")!;
      expect(list).toHaveAttribute("aria-label", "Bewerbungsliste");
      expect(list).toHaveAttribute("tabindex", "0");
      expect(list).toHaveClass("applications-list");

      const detail = document.querySelector<HTMLElement>(".applications-detail")!;
      vi.spyOn(detail, "getBoundingClientRect").mockReturnValue({
        x: 320,
        y: 140,
        top: 140,
        left: 320,
        right: 760,
        bottom: 620,
        width: 440,
        height: 480,
        toJSON: () => ({}),
      } as DOMRect);
      vi.spyOn(list, "getBoundingClientRect").mockReturnValue({
        x: 0,
        y: 80,
        top: 80,
        bottom: 280,
        left: 0,
        right: 280,
        width: 280,
        height: 200,
        toJSON: () => ({}),
      } as DOMRect);

      const targetButton = Array.from(
        document.querySelectorAll<HTMLButtonElement>(".applications-list__item")
      ).find((button) => button.textContent?.includes("Scroll Role 1"))!;
      const targetRow = targetButton.closest<HTMLElement>("li")!;
      vi.spyOn(targetRow, "getBoundingClientRect").mockReturnValue({
        x: 0,
        y: 420,
        top: 420,
        left: 0,
        right: 280,
        bottom: 500,
        width: 280,
        height: 80,
        toJSON: () => ({}),
      } as DOMRect);

      scrollSpy.mockClear();
      fireEvent.click(targetButton);
      await waitFor(() => expect(list.scrollTop).toBeGreaterThan(0));
      // 500 - 280 + 8 margin = 228
      expect(list.scrollTop).toBe(228);
      expect(scrollSpy).not.toHaveBeenCalled();
      expect(
        screen.getByRole("heading", { name: "Scroll Role 1", level: 5 })
      ).toBeInTheDocument();
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
    }
  });

  it("keeps the list scroll position untouched on a background refresh", async () => {
    const repository = createSessionApplicationRepository({
      initial: [app("refresh-1", "Refresh Role 1"), app("refresh-2", "Refresh Role 2")],
    });
    const view = (refreshToken: number) => (
      <LangProvider>
        <ApplicationsSection
          repository={repository}
          storageMode="session"
          refreshToken={refreshToken}
        />
      </LangProvider>
    );
    const { rerender } = render(view(0));
    await waitFor(() =>
      expect(document.querySelectorAll(".applications-list__item")).toHaveLength(2)
    );
    const list = document.querySelector<HTMLElement>(".applications-list")!;
    list.scrollTop = 140;
    rerender(view(1));
    await waitFor(() => expect(document.querySelectorAll(".applications-list__item")).toHaveLength(2));
    expect(list.scrollTop).toBe(140);
  });
});

describe("JM-CAREER-DASHBOARD-ANALYTICS-01L — list row sizing CSS contract", () => {
  const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
  const listRowRuleBodies = Array.from(
    css.matchAll(
      /\.applications-section\s+\.applications-list\s*>\s*li(?:\s*>\s*\.applications-list__item)?\s*\{([^}]*)\}/g
    )
  ).map((match) => match[1]);
  const rowRuleBodies = listRowRuleBodies.join("\n");

  it("keeps list rows non-shrinking so every card keeps its natural height in the scroll container", () => {
    expect(listRowRuleBodies.length).toBeGreaterThan(0);
    expect(rowRuleBodies).toMatch(/flex:\s*0\s+0\s+auto\s*;/);
    expect(rowRuleBodies).not.toMatch(/content-visibility\s*:/);
    expect(rowRuleBodies).not.toMatch(/contain-intrinsic-size\s*:/);
    // The row and its button always fill the row width on desktop and mobile.
    expect(rowRuleBodies).toMatch(/width:\s*100%\s*;/);
    expect(css).toMatch(
      /\.applications-section\s+\.applications-list\s*>\s*li\s*>\s*\.applications-list__item\s*\{[^}]*width:\s*100%\s*;/
    );
  });

  it("does not reintroduce content-visibility containment on any applications-list row selector", () => {
    expect(css).not.toMatch(/\.applications-list[^{}]*>\s*li[^{}]*\{[^}]*content-visibility\s*:/);
    expect(css).not.toMatch(/\.applications-list[^{}]*>\s*li[^{}]*\{[^}]*contain-intrinsic-size\s*:/);
  });

  it("keeps the edit mask footer buttons equal height and hides native file inputs accessibly", () => {
    const footerButtonRule =
      css.match(/\.applications-edit-mask \.applications-edit__actions button \{([^}]*)\}/)?.[1] ?? "";
    expect(footerButtonRule).toMatch(/display:\s*inline-flex/);
    expect(footerButtonRule).toMatch(/align-items:\s*center/);
    expect(footerButtonRule).toMatch(/justify-content:\s*center/);
    expect(footerButtonRule).toMatch(/min-height:\s*44px/);
    expect(footerButtonRule).toMatch(/box-sizing:\s*border-box/);

    const hiddenInputRule =
      css.match(
        /\.mocef-drop input\[type="file"\],\s*\.career-context-exchange__file input\[type="file"\] \{([^}]*)\}/
      )?.[1] ?? "";
    expect(hiddenInputRule).toMatch(/position:\s*absolute/);
    expect(hiddenInputRule).toMatch(/opacity:\s*0/);
    expect(hiddenInputRule).not.toMatch(/display:\s*none/);

    const fileRowRule =
      css.match(/\.career-context-exchange__file \{[^}]*display:\s*flex;[^}]*\}/)?.[0] ?? "";
    expect(fileRowRule).toMatch(/flex-wrap:\s*wrap/);
    expect(fileRowRule).toMatch(/align-items:\s*center/);
  });
});

describe("JM-CAREER-DASHBOARD-ANALYTICS-01L — independent edit mask", () => {
  it("renders a modal dialog outside the layout, focuses the first field and restores focus to Edit", async () => {
    renderSection([app("edit-1", "Edit Role 1"), app("edit-2", "Edit Role 2")]);
    const editButton = await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.click(editButton);

    const dialog = await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-labelledby");
    expect(dialog).toHaveAttribute("aria-describedby");
    expect(document.querySelector(".applications-layout")?.contains(dialog)).toBe(false);
    expect(document.querySelector(".applications-tabpanel [role='dialog']")).toBeNull();
    expect(document.querySelector("[data-applications-edit-mask]")).not.toBeNull();

    const form = within(dialog).getByRole("form", { name: "Bewerbungsdaten bearbeiten" });
    expect(within(form).getByLabelText("Persönliche Notizen")).toHaveValue("Bestehende Notiz");
    await waitFor(() => expect(form.contains(document.activeElement)).toBe(true));

    const close = within(dialog).getByRole("button", { name: "Bearbeitungsdialog schließen" });
    fireEvent.click(close);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }))
    );

    // Escape cancels the mask when no dirty-guard dialog is open.
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }))
    );

    // Saving closes the mask and restores focus to the Edit trigger as well.
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Gespeichert" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText("Gespeichert")).toBeInTheDocument();
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }))
    );
  });

  it("keeps the dirty-guard alertdialog above the edit mask and lets Escape return to editing", async () => {
    renderSection([app("guard-1", "Guard Role 1"), app("guard-2", "Guard Role 2")]);
    await waitFor(() =>
      expect(document.querySelectorAll(".applications-list__item")).toHaveLength(2)
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" })
    );
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Nicht verlieren" },
    });

    fireEvent.click(
      within(screen.getByRole("list", { name: "Bewerbungsliste" })).getByRole("button", {
        name: /Guard Role 2.*Company guard-2/,
      })
    );
    const alertDialog = screen.getByRole("alertdialog", { name: "Ungespeicherte Änderungen" });
    expect(alertDialog.closest(".applications-guard-layer")).not.toBeNull();
    expect(alertDialog.closest(".applications-edit-mask")).toBeNull();
    expect(alertDialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("dialog", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Speichern und wechseln" })).toHaveFocus()
    );

    // Escape closes only the pending confirmation and keeps the mask + values.
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Nicht verlieren");
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("form", { name: "Bewerbungsdaten bearbeiten" })
      )
    );
  });

  it("guards dirty X/Escape/Cancel through the guard above the mask; Continue, Discard and Save preserve semantics", async () => {
    const { repository } = renderSection([
      app("close-1", "Close Role 1"),
      app("close-2", "Close Role 2"),
    ]);
    await waitFor(() =>
      expect(document.querySelectorAll(".applications-list__item")).toHaveLength(2)
    );
    const editButton = () => screen.getByRole("button", {
      name: "Bewerbungsdaten bearbeiten",
    });
    await waitFor(() => expect(editButton()).toBeInTheDocument());
    fireEvent.click(editButton());
    const dialog = await screen.findByRole("dialog", {
      name: "Bewerbungsdaten bearbeiten",
    });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Nicht verlieren" },
    });
    const updateSpy = vi.spyOn(repository, "update");

    // Dirty X opens the guard above the mask and marks the mask inert.
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Bearbeitungsdialog schließen" })
    );
    const alertDialog = screen.getByRole("alertdialog", {
      name: "Ungespeicherte Änderungen",
    });
    expect(alertDialog.closest(".applications-guard-layer")).not.toBeNull();
    expect(alertDialog).not.toHaveAttribute("inert");
    expect(dialog).toHaveAttribute("inert");
    expect(document.querySelector(".applications-section")?.closest("[inert]")).not.toBeNull();
    await waitFor(() =>
      expect(
        within(alertDialog).getByRole("button", { name: "Änderungen speichern" })
      ).toHaveFocus()
    );

    // Continue keeps the mask and values and removes inert.
    fireEvent.click(within(alertDialog).getByRole("button", { name: "Weiter bearbeiten" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Nicht verlieren");
    expect(dialog).not.toHaveAttribute("inert");
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("form", { name: "Bewerbungsdaten bearbeiten" })
      )
    );

    // Dirty Escape opens the same guard; Discard closes without mutating.
    fireEvent.keyDown(document, { key: "Escape" });
    const alertDialogEscape = screen.getByRole("alertdialog", {
      name: "Ungespeicherte Änderungen",
    });
    fireEvent.click(
      within(alertDialogEscape).getByRole("button", { name: "Änderungen verwerfen" })
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(updateSpy).not.toHaveBeenCalled();
    expect(screen.getAllByText(/Bestehende Notiz/).length).toBeGreaterThan(0);
    expect(document.querySelector(".applications-section")?.closest("[inert]")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(editButton()));

    // Dirty form Cancel opens the guard; Save saves and closes the mask.
    fireEvent.click(editButton());
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Über Cancel gespeichert" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));
    const alertDialogCancel = screen.getByRole("alertdialog", {
      name: "Ungespeicherte Änderungen",
    });
    fireEvent.click(
      within(alertDialogCancel).getByRole("button", { name: "Änderungen speichern" })
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(updateSpy).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText(/Über Cancel gespeichert/).length).toBeGreaterThan(0);
    await waitFor(() => expect(document.activeElement).toBe(editButton()));
  });

  it("closes a clean edit mask immediately from Cancel and keeps the guard focus trapped", async () => {
    renderSection([app("clean-cancel", "Clean Cancel Role")]);
    const editButton = () => screen.getByRole("button", {
      name: "Bewerbungsdaten bearbeiten",
    });
    await waitFor(() => expect(editButton()).toBeInTheDocument());
    fireEvent.click(editButton());
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(editButton()));

    fireEvent.click(editButton());
    const dialog = await screen.findByRole("dialog", {
      name: "Bewerbungsdaten bearbeiten",
    });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Tab Falle" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Bearbeitungsdialog schließen" })
    );
    const alertDialog = screen.getByRole("alertdialog", {
      name: "Ungespeicherte Änderungen",
    });
    const save = within(alertDialog).getByRole("button", { name: "Änderungen speichern" });
    const keep = within(alertDialog).getByRole("button", { name: "Weiter bearbeiten" });
    await waitFor(() => expect(save).toHaveFocus());
    fireEvent.keyDown(save, { key: "Tab", shiftKey: true });
    expect(keep).toHaveFocus();
    fireEvent.keyDown(keep, { key: "Tab" });
    expect(save).toHaveFocus();
    // Focus outside the guard dialog is pulled back to the first guard button.
    const outside = document.querySelector<HTMLButtonElement>(".applications-list__item");
    expect(outside).not.toBeNull();
    outside!.focus();
    fireEvent.keyDown(outside!, { key: "Tab" });
    expect(save).toHaveFocus();
    // Escape returns to editing and removes the mask inert state.
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();
    expect(dialog).not.toHaveAttribute("inert");
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Tab Falle");
  });

  it("guards dirty edits when an area jump is requested", async () => {
    renderSection([app("area-1", "Area Role 1")]);
    fireEvent.click(
      await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" })
    );
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), {
      target: { value: "Bereich nicht wechseln" },
    });
    fireEvent.click(document.querySelector<HTMLButtonElement>('.applications-area-button[data-area="career"]')!);
    expect(screen.getByRole("alertdialog", { name: "Ungespeicherte Änderungen" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Weiter bearbeiten" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Bereich nicht wechseln");
  });
});

describe("JM-CAREER-DASHBOARD-ANALYTICS-01L — mobile list/detail pane and premium dots", () => {
  it("starts on list, opens detail from a card, returns via back button and preserves filter/sort/selection/scroll", async () => {
    renderSection([
      app("mobile-1", "Mobile Role 1", "2026-12-01T10:00:00.000Z"),
      app("mobile-2", "Mobile Role 2", "2026-12-02T10:00:00.000Z"),
    ]);
    await waitFor(() =>
      expect(document.querySelectorAll(".applications-list__item")).toHaveLength(2)
    );
    await waitFor(() =>
      expect(document.querySelector(".applications-detail")).not.toBeNull()
    );
    const layout = document.querySelector<HTMLElement>(".applications-layout")!;
    expect(layout).toHaveAttribute("data-mobile-pane", "list");

    const back = screen.getByRole("button", { name: "Zurück zur Liste" });
    expect(back).toHaveClass("applications-detail__back");

    const sort = screen.getByLabelText("Nach Datum sortieren");
    fireEvent.change(sort, { target: { value: "oldest" } });
    expect(sort).toHaveValue("oldest");

    const targetCard = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".applications-list__item")
    ).find((button) => button.textContent?.includes("Mobile Role 2"))!;
    const list = document.querySelector<HTMLElement>(".applications-list")!;
    list.scrollTop = 120;
    fireEvent.click(targetCard);
    await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "detail"));
    expect(screen.getByRole("heading", { name: "Mobile Role 2", level: 5 })).toBeInTheDocument();

    fireEvent.click(back);
    await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "list"));
    expect(list.scrollTop).toBe(120);
    expect(sort).toHaveValue("oldest");
    const selectedCard = document.querySelector<HTMLButtonElement>(
      '.applications-list__item[aria-current="true"]'
    )!;
    expect(selectedCard).toHaveTextContent("Mobile Role 2");
    await waitFor(() => expect(document.activeElement).toBe(selectedCard));
  });

  it("exposes premium navigation dots with aria-current and Arrow/Home/End keyboard switching", async () => {
    renderSection([app("dots-1", "Dots Role 1")]);
    await waitFor(() =>
      expect(document.querySelectorAll(".applications-list__item")).toHaveLength(1)
    );
    const layout = document.querySelector<HTMLElement>(".applications-layout")!;
    const dots = screen.getByRole("navigation", {
      name: "Mobile Bewerbungsansicht wechseln",
    });
    expect(dots).toHaveClass("premium-nav-dots", "applications-mobile-dots");
    const listDot = within(dots).getByRole("button", { name: "Liste" });
    const detailDot = within(dots).getByRole("button", { name: "Details" });
    expect(listDot).toHaveAttribute("aria-current", "true");
    expect(detailDot).not.toHaveAttribute("aria-current");
    expect(listDot).toHaveAttribute("tabindex", "0");
    expect(detailDot).toHaveAttribute("tabindex", "-1");

    listDot.focus();
    fireEvent.keyDown(listDot, { key: "End" });
    expect(detailDot).toHaveAttribute("aria-current", "true");
    expect(layout).toHaveAttribute("data-mobile-pane", "detail");
    expect(document.activeElement).toBe(detailDot);

    fireEvent.keyDown(detailDot, { key: "ArrowLeft" });
    expect(listDot).toHaveAttribute("aria-current", "true");
    expect(layout).toHaveAttribute("data-mobile-pane", "list");
    expect(document.activeElement).toBe(listDot);

    fireEvent.click(detailDot);
    expect(layout).toHaveAttribute("data-mobile-pane", "detail");
    fireEvent.keyDown(detailDot, { key: "Home" });
    expect(layout).toHaveAttribute("data-mobile-pane", "list");
  });

  it("opens the detail pane on an explicit route selection and English labels stay localized", async () => {
    localStorage.setItem("mj-lang", "en");
    window.history.replaceState({}, "", "/profil?tab=applications&app=route-2");
    renderSection([
      app("route-1", "Route Role 1"),
      app("route-2", "Route Role 2"),
    ]);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Route Role 2", level: 5 })).toBeInTheDocument()
    );
    expect(document.querySelector(".applications-layout")).toHaveAttribute(
      "data-mobile-pane",
      "detail"
    );
    expect(screen.getByRole("button", { name: "Back to list" })).toBeInTheDocument();
    const dots = screen.getByRole("navigation", { name: "Switch mobile application view" });
    expect(within(dots).getByRole("button", { name: "List" })).toBeInTheDocument();
    expect(within(dots).getByRole("button", { name: "Details" })).toBeInTheDocument();
  });

  it("saves and restores mobile list scroll across detail even when the hidden list resets scrollTop", async () => {
    const originalMatchMedia = Object.getOwnPropertyDescriptor(window, "matchMedia");
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: (query: string) => ({
        matches: query.includes("max-width: 980px"),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });
    try {
      renderSection([
        app("scroll-1", "Scroll Role 1", "2026-12-01T10:00:00.000Z"),
        app("scroll-2", "Scroll Role 2", "2026-12-02T10:00:00.000Z"),
        app("scroll-3", "Scroll Role 3", "2026-12-03T10:00:00.000Z"),
      ]);
      await waitFor(() =>
        expect(document.querySelectorAll(".applications-list__item")).toHaveLength(3)
      );
      await waitFor(() => expect(document.querySelector(".applications-detail")).not.toBeNull());
      const layout = document.querySelector<HTMLElement>(".applications-layout")!;
      const list = document.querySelector<HTMLElement>(".applications-list")!;
      const cardFor = (title: string) =>
        Array.from(document.querySelectorAll<HTMLButtonElement>(".applications-list__item")).find(
          (button) => button.textContent?.includes(title)
        )!;

      // Scroll event path: capture onScroll, ignore hidden resets, restore on back.
      list.scrollTop = 180;
      fireEvent.scroll(list);
      fireEvent.click(cardFor("Scroll Role 2"));
      await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "detail"));
      list.scrollTop = 0;
      fireEvent.scroll(list);
      fireEvent.click(screen.getByRole("button", { name: "Zurück zur Liste" }));
      await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "list"));
      await waitFor(() => expect(list.scrollTop).toBe(180));
      const selectedFirst = document.querySelector<HTMLButtonElement>(
        '.applications-list__item[aria-current="true"]'
      )!;
      expect(selectedFirst).toHaveTextContent("Scroll Role 2");
      await waitFor(() => expect(document.activeElement).toBe(selectedFirst));

      // Explicit capture before switching programs the selection too.
      list.scrollTop = 260;
      fireEvent.click(cardFor("Scroll Role 3"));
      await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "detail"));
      expect(screen.getByRole("heading", { name: "Scroll Role 3", level: 5 })).toBeInTheDocument();
      list.scrollTop = 0;
      fireEvent.click(screen.getByRole("button", { name: "Zurück zur Liste" }));
      await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "list"));
      await waitFor(() => expect(list.scrollTop).toBe(260));
    } finally {
      if (originalMatchMedia) Object.defineProperty(window, "matchMedia", originalMatchMedia);
      else delete (window as unknown as { matchMedia?: unknown }).matchMedia;
    }
  });

  it("returns to the list pane after deleting the selected application from mobile detail", async () => {
    renderSection([
      app("delete-1", "Delete Role 1", "2026-12-01T10:00:00.000Z"),
      app("delete-2", "Delete Role 2", "2026-12-02T10:00:00.000Z"),
    ]);
    await waitFor(() =>
      expect(document.querySelectorAll(".applications-list__item")).toHaveLength(2)
    );
    await waitFor(() => expect(document.querySelector(".applications-detail")).not.toBeNull());
    const layout = document.querySelector<HTMLElement>(".applications-layout")!;
    const firstCard = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".applications-list__item")
    ).find((button) => button.textContent?.includes("Delete Role 1"))!;
    fireEvent.click(firstCard);
    await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "detail"));
    expect(screen.getByRole("heading", { name: "Delete Role 1", level: 5 })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sitzungsentwurf löschen" }));
    fireEvent.click(screen.getByRole("button", { name: "Ja, löschen" }));
    await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "list"));
    expect(screen.queryByRole("heading", { name: "Delete Role 1", level: 5 })).toBeNull();
    expect(screen.getAllByText("Delete Role 2").length).toBeGreaterThan(0);
    await waitFor(() =>
      expect(
        document.querySelector('.applications-list__item[aria-current="true"]')
      ).toHaveTextContent("Delete Role 2")
    );

    // Deleting the last application in detail shows the empty state, not a blank pane.
    fireEvent.click(
      Array.from(document.querySelectorAll<HTMLButtonElement>(".applications-list__item")).find(
        (button) => button.textContent?.includes("Delete Role 2")
      )!
    );
    await waitFor(() => expect(layout).toHaveAttribute("data-mobile-pane", "detail"));
    fireEvent.click(screen.getByRole("button", { name: "Sitzungsentwurf löschen" }));
    fireEvent.click(screen.getByRole("button", { name: "Ja, löschen" }));
    await waitFor(() => expect(screen.getByText("Noch keine Bewerbungen")).toBeInTheDocument());
    expect(document.querySelector(".applications-layout")).toBeNull();
  });
});
