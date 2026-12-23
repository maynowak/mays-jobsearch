import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import {
  createSessionApplication,
  type SessionApplicationV1,
} from "../lib/applications/sessionApplications";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import type { ApplicationJobReferenceV1 } from "../lib/applications/contractTypes";
import { applicationListMaxDots } from "../lib/navigation/applicationListNavigator";

const BASE_TIME = "2026-12-01T10:00:00.000Z";
const ROW_HEIGHT = 72;
const LIST_TOP = 100;

interface FixtureOptions {
  title?: string;
  company?: string;
  location?: string[];
  now?: string;
  status?: SessionApplicationV1["status"];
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
    coverLetter: "Dear team,\n\nSynthetic application.",
    job,
  });
  return {
    ...base,
    ...(options.status ? { status: options.status } : {}),
  };
}

function makeApps(count: number): SessionApplicationV1[] {
  const baseTime = Date.parse("2026-12-01T10:00:00.000Z");
  return Array.from({ length: count }, (_, index) =>
    makeApp(`app-${index}`, {
      title: `Role ${String(index).padStart(3, "0")}`,
      company: `Company ${index}`,
      // app-0 is the newest -> default "newest" order is app-0 ... app-N.
      now: new Date(baseTime - index * 60 * 1000).toISOString(),
    })
  );
}

function searchInventory(): SessionApplicationV1[] {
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

function rect(top: number, height: number, width = 400): DOMRect {
  return {
    top,
    bottom: top + height,
    left: 0,
    right: width,
    width,
    height,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

function renderSection(
  initial: SessionApplicationV1[],
  options: {
    lang?: "de" | "en";
    onChanged?: (applications: SessionApplicationV1[]) => void;
  } = {}
) {
  localStorage.setItem("mj-lang", options.lang ?? "de");
  const repository = createSessionApplicationRepository({ initial });
  const view = render(
    <LangProvider>
      <ApplicationsSection
        repository={repository}
        storageMode="session"
        {...(options.onChanged ? { onChanged: options.onChanged } : {})}
      />
    </LangProvider>
  );
  return { ...view, repository };
}

function dotButtons(): HTMLButtonElement[] {
  return Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-application-dot-id]")
  );
}

function navigatorRoot(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".application-list-dots");
}

function detailId(): string | null {
  return document
    .querySelector<HTMLElement>(".applications-detail")
    ?.getAttribute("data-application-id") ?? null;
}

interface ListMeasurement {
  scrollTo: ReturnType<typeof vi.fn>;
  listTop: number;
  height: number;
  readonly scrollTop: number;
  setScrollTop(value: number, dispatch?: boolean): void;
  refresh(): void;
}

/**
 * Replaces the jsdom zero-size layout with deterministic row/list geometry so
 * the real ApplicationsSection + ApplicationListNavigator integration can be
 * measured relative to the list container rect.
 */
function setupListMeasurement(
  list: HTMLUListElement,
  height = 300
): ListMeasurement {
  let scrollTop = 0;
  const currentRows = () =>
    Array.from(
      list.querySelectorAll<HTMLElement>(":scope > li[data-application-id]")
    );
  const scrollHeight = () =>
    currentRows().length === 0 ? 0 : 4 + currentRows().length * ROW_HEIGHT;
  const maxScroll = () => Math.max(0, scrollHeight() - height);

  Object.defineProperty(list, "clientHeight", {
    configurable: true,
    get: () => height,
  });
  Object.defineProperty(list, "scrollHeight", {
    configurable: true,
    get: () => scrollHeight(),
  });
  Object.defineProperty(list, "scrollTop", {
    configurable: true,
    get: () => scrollTop,
    set: (value: number) => {
      scrollTop = Math.max(0, Math.min(maxScroll(), Number(value) || 0));
    },
  });
  vi.spyOn(list, "getBoundingClientRect").mockImplementation(() =>
    rect(LIST_TOP, height)
  );

  const mockedRows = new WeakSet<HTMLElement>();
  const mockRows = () => {
    currentRows().forEach((row) => {
      if (mockedRows.has(row)) return;
      mockedRows.add(row);
      vi.spyOn(row, "getBoundingClientRect").mockImplementation(() => {
        const index = Math.max(0, currentRows().indexOf(row));
        return rect(
          LIST_TOP + 4 + index * ROW_HEIGHT - scrollTop,
          ROW_HEIGHT
        );
      });
    });
  };
  mockRows();

  const scrollTo = vi.fn((optionsOrX: ScrollToOptions | number, y?: number) => {
    const top =
      typeof optionsOrX === "number" ? (y ?? 0) : (optionsOrX.top ?? 0);
    scrollTop = Math.max(0, Math.min(maxScroll(), top));
    list.dispatchEvent(new Event("scroll"));
  });
  Object.defineProperty(list, "scrollTo", {
    configurable: true,
    value: scrollTo,
  });

  return {
    scrollTo,
    listTop: LIST_TOP,
    height,
    get scrollTop() {
      return scrollTop;
    },
    setScrollTop(value: number, dispatch = true) {
      scrollTop = Math.max(0, Math.min(maxScroll(), value));
      if (dispatch) list.dispatchEvent(new Event("scroll"));
    },
    refresh() {
      mockRows();
      window.dispatchEvent(new Event("resize"));
    },
  };
}

async function waitForLoaded(count: number) {
  await waitFor(() =>
    expect(document.querySelectorAll(".applications-list__item")).toHaveLength(
      count
    )
  );
  await waitFor(() => expect(document.querySelector(".applications-detail")).not.toBeNull());
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("mj-lang", "de");
  window.history.replaceState({}, "", "/");
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, "", "/");
  vi.restoreAllMocks();
});

describe("JM-CAREER-DASHBOARD-ANALYTICS-01L-CORRECTION-01 — desktop navigator mount", () => {
  it("renders the navigator as direct layout child between the list and the detail article with idle-only dots", async () => {
    renderSection(makeApps(4));
    await waitForLoaded(4);
    await waitFor(() => expect(dotButtons()).toHaveLength(4));

    const layout = document.querySelector<HTMLElement>(".applications-layout")!;
    const children = Array.from(layout.children);
    expect(children).toHaveLength(3);
    expect(children[0]).toBe(document.querySelector(".applications-list"));
    expect(children[1]).toBe(document.querySelector(".application-list-dots"));
    expect(children[2]).toBe(document.querySelector(".applications-detail"));
    expect(children[0].tagName).toBe("UL");
    expect(children[0]).toHaveClass("applications-list");
    expect(children[1].tagName).toBe("DIV");
    expect(children[1]).toHaveClass("application-list-dots");
    expect(children[2].tagName).toBe("ARTICLE");
    expect(children[2]).toHaveClass("applications-detail");
    // No wrapper around the list was introduced.
    expect(document.querySelector(".applications-list")?.parentElement).toBe(layout);

    const nav = navigatorRoot()!;
    expect(nav).toHaveAttribute("role", "navigation");
    expect(nav).toHaveAttribute("aria-label", "Schnellnavigation Bewerbungsliste");
    expect(nav).toHaveAttribute("data-application-list-navigator", "true");
    expect(nav.textContent).toBe("");
    expect(document.querySelector('.application-list-dots [role="tooltip"]')).toBeNull();

    const buttons = dotButtons();
    expect(buttons).toHaveLength(4);
    buttons.forEach((button, index) => {
      expect(button.tagName).toBe("BUTTON");
      expect(button).toHaveAttribute("type", "button");
      expect(button.textContent).toBe("");
      expect(button.getAttribute("aria-label")).toContain(`Role ${String(index).padStart(3, "0")}`);
      expect(button.getAttribute("aria-label")).toContain(`Company ${index}`);
      expect(button.getAttribute("aria-label")).toBe(
        `Zu Role ${String(index).padStart(3, "0")} bei Company ${index} springen`
      );
      expect(button.querySelector(".application-list-dots__dot")).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    });
    // No permanent label selectors/elements exist while idle.
    expect(document.querySelector(".application-list-dots__label")).toBeNull();
  });

  it("shows a localized tooltip on hover/focus and click scrolls only the list without changing selection or repository", async () => {
    const onChanged = vi.fn();
    const { repository } = renderSection(makeApps(5), { onChanged });
    await waitForLoaded(5);
    await waitFor(() => expect(dotButtons()).toHaveLength(5));
    const callsAfterLoad = onChanged.mock.calls.length;
    const updateSpy = vi.spyOn(repository, "update");
    const createSpy = vi.spyOn(repository, "create");
    const deleteSpy = vi.spyOn(repository, "delete");
    const transitionSpy = vi.spyOn(repository, "transitionStatus");

    const list = document.querySelector<HTMLUListElement>(".applications-list")!;
    const measurement = setupListMeasurement(list, 240);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    await waitFor(() => expect(navigatorRoot()?.style.height).toBe("240px"));

    const beforeDetail = detailId();
    expect(beforeDetail).toBe("app-0");
    const layout = document.querySelector<HTMLElement>(".applications-layout")!;
    const beforePane = layout.getAttribute("data-mobile-pane");

    const button = dotButtons()[2];
    expect(document.querySelector('.application-list-dots [role="tooltip"]')).toBeNull();

    fireEvent.pointerEnter(button);
    const hoverTooltip = document.querySelector<HTMLElement>('.application-list-dots [role="tooltip"]');
    expect(hoverTooltip).not.toBeNull();
    expect(hoverTooltip?.textContent).toContain("Role 002");
    expect(hoverTooltip?.textContent).toContain("Company 2");
    expect(hoverTooltip?.querySelector(".application-list-dots__tooltip-title")).toHaveTextContent(
      "Role 002"
    );
    expect(
      hoverTooltip?.querySelector(".application-list-dots__tooltip-company")
    ).toHaveTextContent("Company 2");
    expect(hoverTooltip?.closest("[data-application-dot-slot]")).not.toBeNull();

    fireEvent.pointerLeave(button);
    expect(document.querySelector('.application-list-dots [role="tooltip"]')).toBeNull();

    act(() => button.focus());
    expect(document.querySelector('.application-list-dots [role="tooltip"]')?.textContent).toContain("Role 002");
    act(() => button.blur());
    expect(document.querySelector('.application-list-dots [role="tooltip"]')).toBeNull();

    measurement.scrollTo.mockClear();
    fireEvent.click(button);
    // Row offset 4 + 2 * 72 = 148; target offset 4 => scrollTo top 144.
    expect(measurement.scrollTo).toHaveBeenCalledTimes(1);
    expect(measurement.scrollTo).toHaveBeenCalledWith({
      top: 144,
      behavior: "smooth",
    });
    expect(measurement.scrollTop).toBeGreaterThan(0);
    expect(window.scrollTo).not.toHaveBeenCalled();

    // Selection, detail, mobile pane and repository/onChanged stay untouched.
    expect(detailId()).toBe(beforeDetail);
    expect(layout.getAttribute("data-mobile-pane")).toBe(beforePane);
    expect(
      document.querySelector('.applications-list__item[aria-current="true"]')
    ).toHaveTextContent("Role 000");
    expect(onChanged.mock.calls.length).toBe(callsAfterLoad);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(transitionSpy).not.toHaveBeenCalled();
  });

  it("bounds dot count adaptively for 32 and 100 applications with non-overlapping 24px slots", async () => {
    for (const count of [32, 100]) {
      renderSection(makeApps(count));
      await waitForLoaded(count);
      await waitFor(() =>
        expect(dotButtons().length).toBeGreaterThan(1)
      );
      const list = document.querySelector<HTMLUListElement>(".applications-list")!;
      const measurement = setupListMeasurement(list, 300);
      act(() => {
        window.dispatchEvent(new Event("resize"));
      });
      await waitFor(() => expect(navigatorRoot()?.style.height).toBe("300px"));

      const maxDots = applicationListMaxDots(measurement.height);
      expect(maxDots).toBe(11);
      const buttons = dotButtons();
      expect(buttons).toHaveLength(maxDots);
      expect(buttons.length).toBeLessThanOrEqual(28);
      expect(buttons.length).toBeLessThanOrEqual(applicationListMaxDots(680));

      const slots = Array.from(
        document.querySelectorAll<HTMLElement>("[data-application-dot-slot]")
      );
      expect(slots).toHaveLength(buttons.length);
      let previousTop = -Infinity;
      let previousEnd = -1;
      let tabStops = 0;
      buttons.forEach((dot, index) => {
        const start = Number(dot.dataset.applicationDotStart);
        const bucketCount = Number(dot.dataset.applicationDotCount);
        expect(Number.isInteger(start)).toBe(true);
        expect(Number.isInteger(bucketCount)).toBe(true);
        expect(bucketCount).toBeGreaterThan(0);
        expect(start).toBe(previousEnd + 1);
        previousEnd = start + bucketCount - 1;
        expect(dot.dataset.applicationDotId).toBe(`app-${start}`);
        if (dot.tabIndex === 0) tabStops += 1;
        else expect(dot.tabIndex).toBe(-1);

        const top = Number.parseFloat(slots[index].style.top);
        expect(Number.isFinite(top)).toBe(true);
        expect(top).toBeGreaterThanOrEqual(0);
        expect(top + 24).toBeLessThanOrEqual(measurement.height + 1e-6);
        expect(top).toBeGreaterThanOrEqual(previousTop + 24 - 1e-6);
        previousTop = top;
      });
      expect(previousEnd).toBe(count - 1);
      expect(tabStops).toBe(1);

      cleanup();
    }
  });

  it("keeps roving tabindex and ArrowDown focus/scroll list-only with unchanged selection", async () => {
    renderSection(makeApps(10));
    await waitForLoaded(10);
    await waitFor(() => expect(dotButtons()).toHaveLength(10));
    const list = document.querySelector<HTMLUListElement>(".applications-list")!;
    const measurement = setupListMeasurement(list, 300);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    await waitFor(() => expect(navigatorRoot()?.style.height).toBe("300px"));
    await waitFor(() => {
      const buttons = dotButtons();
      expect(buttons[0].tabIndex).toBe(0);
      expect(buttons.slice(1).every((dot) => dot.tabIndex === -1)).toBe(true);
    });

    const beforeDetail = detailId();
    expect(beforeDetail).toBe("app-0");
    const buttons = dotButtons();
    act(() => buttons[0].focus());
    expect(buttons[0]).toHaveFocus();
    expect(document.querySelector('.application-list-dots [role="tooltip"]')?.textContent).toContain("Role 000");

    measurement.scrollTo.mockClear();
    fireEvent.keyDown(buttons[0], { key: "ArrowDown" });
    expect(buttons[1]).toHaveFocus();
    expect(measurement.scrollTo).toHaveBeenCalledWith({
      top: 72,
      behavior: "smooth",
    });
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(detailId()).toBe(beforeDetail);
    expect(
      document.querySelector('.applications-list__item[aria-current="true"]')
    ).toHaveTextContent("Role 000");

    await waitFor(() => {
      const next = dotButtons();
      expect(next.filter((dot) => dot.tabIndex === 0)).toHaveLength(1);
      expect(next[1].tabIndex).toBe(0);
      expect(next[0].tabIndex).toBe(-1);
    });
  });

  it("derives the active dot from the top-visible app relative to the list container rect", async () => {
    renderSection(makeApps(10));
    await waitForLoaded(10);
    await waitFor(() => expect(dotButtons()).toHaveLength(10));
    const list = document.querySelector<HTMLUListElement>(".applications-list")!;
    const measurement = setupListMeasurement(list, 300);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    await waitFor(() => expect(navigatorRoot()?.style.height).toBe("300px"));

    await waitFor(() => {
      const first = document.querySelector<HTMLButtonElement>(
        '[data-application-dot-id="app-0"]'
      )!;
      expect(first).toHaveClass("is-active");
      expect(first).toHaveAttribute("aria-current", "true");
      expect(first.tabIndex).toBe(0);
    });

    measurement.setScrollTop(5 * ROW_HEIGHT);
    await waitFor(() => {
      const active = document.querySelector<HTMLButtonElement>(
        '[data-application-dot-id="app-5"]'
      )!;
      expect(active).toHaveClass("is-active");
      expect(active).toHaveAttribute("aria-current", "true");
      expect(active.tabIndex).toBe(0);
      expect(
        document.querySelector('[data-application-dot-id="app-0"]')
      ).not.toHaveAttribute("aria-current");
    });

    measurement.setScrollTop(0);
    await waitFor(() =>
      expect(
        document.querySelector('[data-application-dot-id="app-0"]')
      ).toHaveAttribute("aria-current", "true")
    );
  });

  it("maps dots to the visible searched, filtered and sorted list and keeps selection on a visible match", async () => {
    const onChanged = vi.fn();
    const { repository } = renderSection(searchInventory(), { onChanged });
    await waitForLoaded(3);
    await waitFor(() => expect(dotButtons()).toHaveLength(3));
    const callsAfterLoad = onChanged.mock.calls.length;
    const updateSpy = vi.spyOn(repository, "update");

    const list = document.querySelector<HTMLUListElement>(".applications-list")!;
    const measurement = setupListMeasurement(list, 300);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    await waitFor(() => expect(navigatorRoot()?.style.height).toBe("300px"));

    const dotIds = () => dotButtons().map((dot) => dot.dataset.applicationDotId);
    expect(dotIds()).toEqual(["search-data", "search-backend", "search-frontend"]);
    expect(detailId()).toBe("search-data");

    const input = screen.getByLabelText("Bewerbungen durchsuchen") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "siemens" } });
    await waitFor(() => expect(dotButtons()).toHaveLength(1));
    expect(dotIds()).toEqual(["search-backend"]);
    // U08: the hidden selection is replaced by the visible match.
    await waitFor(() => expect(detailId()).toBe("search-backend"));
    expect(screen.getByRole("heading", { name: "Backend Engineer", level: 5 })).toBeInTheDocument();
    measurement.refresh();
    await waitFor(() => expect(navigatorRoot()?.style.height).toBe("300px"));

    fireEvent.click(screen.getByRole("button", { name: "Suche löschen" }));
    await waitFor(() => expect(dotButtons()).toHaveLength(3));
    expect(dotIds()).toEqual(["search-data", "search-backend", "search-frontend"]);
    // Clearing the search keeps the still-visible selection.
    expect(detailId()).toBe("search-backend");

    // Sort order drives dot order without changing the still-visible selection.
    fireEvent.change(screen.getByLabelText("Nach Datum sortieren"), {
      target: { value: "oldest" },
    });
    await waitFor(() =>
      expect(dotIds()).toEqual(["search-frontend", "search-backend", "search-data"])
    );
    expect(detailId()).toBe("search-backend");

    // Status filter and quick filter narrow the dot set as well.
    fireEvent.change(screen.getByLabelText("Statusfilter"), {
      target: { value: "submitted" },
    });
    await waitFor(() => expect(dotIds()).toEqual(["search-backend"]));
    expect(detailId()).toBe("search-backend");

    fireEvent.change(screen.getByLabelText("Statusfilter"), {
      target: { value: "all" },
    });
    await waitFor(() => expect(dotButtons()).toHaveLength(3));
    fireEvent.click(screen.getByRole("button", { name: "Entwürfe" }));
    await waitFor(() => expect(dotIds()).toEqual(["search-frontend"]));
    await waitFor(() => expect(detailId()).toBe("search-frontend"));
    expect(screen.getByRole("heading", { name: "Frontend Developer", level: 5 })).toBeInTheDocument();

    expect(onChanged.mock.calls.length).toBe(callsAfterLoad);
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it("uses English navigator labels when the language is English", async () => {
    renderSection(makeApps(3), { lang: "en" });
    await waitForLoaded(3);
    await waitFor(() => expect(dotButtons()).toHaveLength(3));
    expect(navigatorRoot()).toHaveAttribute("aria-label", "Application list quick navigation");
    expect(dotButtons()[0].getAttribute("aria-label")).toBe(
      "Go to Role 000 at Company 0"
    );
  });

  it("mounts the navigator with one dot for a single application", async () => {
    renderSection(makeApps(1));
    await waitForLoaded(1);
    await waitFor(() => expect(dotButtons()).toHaveLength(1));
    expect(navigatorRoot()).not.toBeNull();
    expect(navigatorRoot()).toHaveAttribute("role", "navigation");
    const buttons = dotButtons();
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute("aria-label")).toBe(
      "Zu Role 000 bei Company 0 springen"
    );
  });

  it("mounts the navigator with two dots for two applications", async () => {
    renderSection(makeApps(2));
    await waitForLoaded(2);
    await waitFor(() => expect(dotButtons()).toHaveLength(2));
    expect(navigatorRoot()).not.toBeNull();
    const buttons = dotButtons();
    expect(buttons).toHaveLength(2);
    expect(buttons[0].getAttribute("aria-label")).toBe(
      "Zu Role 000 bei Company 0 springen"
    );
    expect(buttons[1].getAttribute("aria-label")).toBe(
      "Zu Role 001 bei Company 1 springen"
    );
  });

  it("renders no navigator or dots when zero items are visible", async () => {
    renderSection(searchInventory());
    await waitForLoaded(3);
    await waitFor(() => expect(dotButtons()).toHaveLength(3));
    const input = screen.getByLabelText("Bewerbungen durchsuchen") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "no-such-match" } });
    await waitFor(() => expect(dotButtons()).toHaveLength(0));
    expect(navigatorRoot()).toBeNull();
    expect(document.querySelector('[data-application-list-navigator="true"]')).toBeNull();
    const layout = document.querySelector<HTMLElement>(".applications-layout")!;
    expect(Array.from(layout.children)).toHaveLength(2);
  });

  it("mounts the navigator for three applications and dot clicks do not change selection", async () => {
    const onChanged = vi.fn();
    renderSection(makeApps(3), { onChanged });
    await waitForLoaded(3);
    await waitFor(() => expect(dotButtons()).toHaveLength(3));
    const callsAfterLoad = onChanged.mock.calls.length;
    const list = document.querySelector<HTMLUListElement>(".applications-list")!;
    const measurement = setupListMeasurement(list, 300);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    await waitFor(() => expect(navigatorRoot()?.style.height).toBe("300px"));
    const beforeDetail = detailId();
    expect(beforeDetail).toBe("app-0");
    const beforePane = document
      .querySelector<HTMLElement>(".applications-layout")!
      .getAttribute("data-mobile-pane");

    measurement.scrollTo.mockClear();
    fireEvent.click(dotButtons()[2]);
    expect(measurement.scrollTo).toHaveBeenCalledTimes(1);
    expect(detailId()).toBe(beforeDetail);
    expect(
      document
        .querySelector<HTMLElement>(".applications-layout")!
        .getAttribute("data-mobile-pane")
    ).toBe(beforePane);
    expect(onChanged.mock.calls.length).toBe(callsAfterLoad);
    expect(
      document.querySelector('.applications-list__item[aria-current="true"]')
    ).toHaveTextContent("Role 000");
  });
  it("keeps selection, detail, selected card, search query and edit draft untouched on manual list scroll and dot click", async () => {
    const onChanged = vi.fn();
    const { repository } = renderSection(makeApps(10), { onChanged });
    await waitForLoaded(10);
    await waitFor(() => expect(dotButtons().length).toBeGreaterThan(1));
    const list = document.querySelector<HTMLUListElement>(".applications-list")!;
    const measurement = setupListMeasurement(list, 300);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    await waitFor(() => expect(navigatorRoot()?.style.height).toBe("300px"));
    const callsAfterLoad = onChanged.mock.calls.length;
    const updateSpy = vi.spyOn(repository, "update");

    const search = screen.getByLabelText("Bewerbungen durchsuchen") as HTMLInputElement;
    fireEvent.change(search, { target: { value: "Role 0" } });
    await waitFor(() =>
      expect(document.querySelectorAll(".applications-list__item")).toHaveLength(10)
    );
    expect(search).toHaveValue("Role 0");

    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    await screen.findByRole("dialog", { name: "Bewerbungsdaten bearbeiten" });
    const notes = screen.getByLabelText("Persönliche Notizen") as HTMLTextAreaElement;
    fireEvent.change(notes, { target: { value: "Entwurf bleibt" } });

    const layout = document.querySelector<HTMLElement>(".applications-layout")!;
    const selectedCard = () =>
      document.querySelector('.applications-list__item[aria-current="true"]');
    const beforeDetail = detailId();
    const beforePane = layout.getAttribute("data-mobile-pane");
    expect(beforeDetail).toBe("app-0");
    expect(selectedCard()).toHaveTextContent("Role 000");

    // Manual scroll inside the list changes only the active dot, never the selection.
    measurement.setScrollTop(4 * ROW_HEIGHT);
    fireEvent.scroll(list);
    await waitFor(() =>
      expect(document.querySelector('[data-application-dot-id="app-4"]')).toHaveClass("is-active")
    );
    expect(detailId()).toBe(beforeDetail);
    expect(layout.getAttribute("data-mobile-pane")).toBe(beforePane);
    expect(selectedCard()).toHaveTextContent("Role 000");
    expect(search).toHaveValue("Role 0");
    expect(notes).toHaveValue("Entwurf bleibt");
    expect(screen.getByRole("dialog", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();
    expect(onChanged.mock.calls.length).toBe(callsAfterLoad);
    expect(updateSpy).not.toHaveBeenCalled();

    // Dot click scrolls the list only; selection, detail, query and draft stay intact.
    const target = document.querySelector<HTMLButtonElement>(
      '[data-application-dot-id="app-7"]'
    )!;
    measurement.scrollTo.mockClear();
    fireEvent.click(target);
    expect(measurement.scrollTo).toHaveBeenCalledTimes(1);
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(detailId()).toBe(beforeDetail);
    expect(layout.getAttribute("data-mobile-pane")).toBe(beforePane);
    expect(selectedCard()).toHaveTextContent("Role 000");
    expect(search).toHaveValue("Role 0");
    expect(notes).toHaveValue("Entwurf bleibt");
    expect(screen.getByRole("dialog", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();
    expect(onChanged.mock.calls.length).toBe(callsAfterLoad);
    expect(updateSpy).not.toHaveBeenCalled();
  });
});

describe("JM-CAREER-DASHBOARD-ANALYTICS-01L-CORRECTION-01 — desktop integration CSS contract", () => {
  const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
  const navigatorCss = readFileSync(
    resolve(process.cwd(), "src/application-list-navigator.css"),
    "utf8"
  );
  const marker = "JM-CAREER-DASHBOARD-ANALYTICS-01L-CORRECTION-01 — desktop integration";
  const markerIndex = css.indexOf(marker);
  const integration = markerIndex >= 0 ? css.slice(markerIndex) : "";

  it("adds a scoped three-column desktop grid with the dots column between list and detail", () => {
    expect(integration).not.toBe("");
    expect(integration).toMatch(
      /@media \(min-width: 981px\) \{[\s\S]*?\.applications-section \.applications-layout \{\s*grid-template-columns:\s*minmax\(260px, 300px\) 32px minmax\(0, 1fr\);\s*column-gap:\s*12px;\s*\}/
    );
    expect(integration).toMatch(
      /\.applications-section \.applications-layout > \.applications-list \{\s*grid-column:\s*1;\s*\}/
    );
    expect(integration).toMatch(
      /\.applications-section \.applications-layout > \.application-list-dots \{\s*grid-column:\s*2;\s*position:\s*sticky;\s*top:\s*calc\(var\(--navbar-height, 74px\) \+ 12px\);\s*align-self:\s*start;\s*z-index:\s*5;\s*overflow:\s*visible;\s*\}/
    );
    expect(integration).toMatch(
      /\.applications-section \.applications-layout > \.applications-detail \{\s*grid-column:\s*3;\s*\}/
    );
    // No horizontal overflow traps or wrapper-based list nesting were added.
    expect(integration).not.toMatch(/overflow-x:\s*hidden/);
    expect(integration).not.toMatch(/\.applications-layout\s*>\s*div\s*>\s*\.applications-list/);
  });

  it("hides dots on mobile/tablet and collapses the layout to one column while preserving direct-child pane rules", () => {
    const mobileBlock =
      integration.match(/@media \(max-width: 980px\) \{([\s\S]*)\}\s*$/)?.[1] ?? "";
    expect(mobileBlock).toMatch(
      /\.applications-section \.applications-layout \{\s*grid-template-columns:\s*1fr;\s*\}/
    );
    expect(mobileBlock).toMatch(
      /\.applications-section \.applications-layout > \.application-list-dots \{\s*display:\s*none;\s*\}/
    );
    // The component stylesheet also hides the dots at <=980px.
    expect(navigatorCss).toMatch(
      /@media \(max-width: 980px\) \{\s*\.application-list-dots \{\s*display:\s*none;\s*\}\s*\}/
    );
    // Existing direct-child sticky list and mobile pane rules remain intact.
    expect(css).toMatch(
      /@media \(min-width: 981px\) \{\s*\.applications-section \.applications-layout > \.applications-list \{\s*position:\s*sticky;/
    );
    expect(css).toMatch(
      /\.applications-section \.applications-layout\[data-mobile-pane="detail"\] > \.applications-list \{\s*display:\s*none;/
    );
    expect(css).toMatch(
      /\.applications-section \.applications-layout\[data-mobile-pane="list"\] > \.applications-detail \{\s*display:\s*none;/
    );
  });

  it("keeps the tooltip absolutely positioned and does not add permanent label selectors", () => {
    expect(navigatorCss).toMatch(
      /\.application-list-dots__tooltip \{\s*position:\s*absolute;/
    );
    expect(integration).not.toMatch(/application-list-dots__label/);
    expect(navigatorCss).not.toMatch(/application-list-dots__label/);
    expect(css).not.toMatch(/application-list-dots__label/);
    // Scope stays limited to the applications section integration.
    expect(integration).not.toMatch(/(^|\})\s*(html|body|\*)\s*\{/);
  });
});
