import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import ApplicationListNavigator, {
  type ApplicationListNavigatorItem,
} from "./ApplicationListNavigator";
import {
  applicationListMaxDots,
  layoutApplicationListDots,
} from "../lib/navigation/applicationListNavigator";

const CSS = readFileSync(
  resolve(process.cwd(), "src/application-list-navigator.css"),
  "utf8"
);

function makeItems(count: number): ApplicationListNavigatorItem[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `app-${index}`,
    title: `Role ${index}`,
    companyName: `Company ${index}`,
  }));
}

function rect(top: number, height: number): DOMRect {
  return {
    top,
    bottom: top + height,
    left: 0,
    right: 400,
    width: 400,
    height,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

interface FixtureOptions {
  height?: number;
  rowHeight?: number;
  listTop?: number;
  scrollHeight?: number;
  mockRowRects?: boolean;
}

function createListFixture(
  items: readonly ApplicationListNavigatorItem[],
  options: FixtureOptions = {}
) {
  let height = options.height ?? 680;
  const rowHeight = options.rowHeight ?? 72;
  const listTop = options.listTop ?? 100;
  const rowOffsets = items.map((_, index) => 4 + index * rowHeight);
  let scrollTop = 0;
  const scrollHeight =
    options.scrollHeight ?? (items.length === 0 ? 0 : 4 + items.length * rowHeight);
  const mockRowRects = options.mockRowRects ?? true;
  const list = document.createElement("ul");
  list.className = "applications-list";
  Object.defineProperty(list, "clientHeight", {
    configurable: true,
    get: () => height,
  });
  Object.defineProperty(list, "scrollHeight", {
    configurable: true,
    get: () => scrollHeight,
  });
  Object.defineProperty(list, "scrollTop", {
    configurable: true,
    get: () => scrollTop,
    set: (value: number) => {
      scrollTop = Number(value) || 0;
    },
  });
  vi.spyOn(list, "getBoundingClientRect").mockImplementation(() =>
    rect(listTop, height)
  );
  const rows = items.map((item, index) => {
    const row = document.createElement("li");
    row.setAttribute("data-application-id", item.id);
    row.textContent = item.title;
    if (mockRowRects) {
      vi.spyOn(row, "getBoundingClientRect").mockImplementation(() =>
        rect(listTop + rowOffsets[index] - scrollTop, rowHeight)
      );
    }
    list.append(row);
    return row;
  });
  const maxScroll = () => Math.max(0, scrollHeight - height);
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
  document.body.append(list);
  return {
    list,
    rows,
    scrollTo,
    get scrollTop() {
      return scrollTop;
    },
    setHeight(nextHeight: number) {
      height = nextHeight;
    },
    setScrollTop(value: number, dispatch = true) {
      scrollTop = Math.max(0, Math.min(maxScroll(), value));
      if (dispatch) list.dispatchEvent(new Event("scroll"));
    },
    setRowOffset(index: number, value: number) {
      rowOffsets[index] = value;
    },
  };
}

function renderNavigator(
  items: readonly ApplicationListNavigatorItem[],
  list: HTMLUListElement | null,
  className?: string
) {
  return render(
    <ApplicationListNavigator
      items={items}
      listRef={{ current: list }}
      className={className}
    />
  );
}

function dotButtons(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(
    container.querySelectorAll<HTMLButtonElement>("[data-application-dot-id]")
  );
}

beforeEach(() => {
  document.documentElement.lang = "de";
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
  document.documentElement.lang = "de";
});

describe("ApplicationListNavigator rendering and labels", () => {
  it("renders nothing for an empty application list", () => {
    const fixture = createListFixture([], { height: 680 });
    const { container } = renderNavigator([], fixture.list);
    expect(container.firstChild).toBeNull();
    expect(container.querySelector(".application-list-dots")).toBeNull();
  });

  it("renders only an accessible rail of buttons while idle and localizes DE/EN labels", async () => {
    const items = makeItems(5);
    const fixture = createListFixture(items);
    const { container, rerender } = renderNavigator(items, fixture.list, "extra-theme");
    await waitFor(() => expect(dotButtons(container)).toHaveLength(5));

    const root = container.querySelector(".application-list-dots") as HTMLElement;
    expect(root.tagName).toBe("DIV");
    expect(root).toHaveAttribute("role", "navigation");
    expect(root).toHaveClass("application-list-dots", "extra-theme");
    expect(root).toHaveAttribute("aria-label", "Schnellnavigation Bewerbungsliste");
    expect(root.style.height).toBe("680px");
    expect(root.textContent).toBe("");
    expect(container.querySelector('[role="tooltip"]')).toBeNull();
    expect(root.querySelector(".application-list-dots__rail")).toHaveAttribute(
      "aria-hidden",
      "true"
    );

    const buttons = dotButtons(container);
    buttons.forEach((button, index) => {
      expect(button.tagName).toBe("BUTTON");
      expect(button).toHaveAttribute("type", "button");
      expect(button.getAttribute("aria-label")).toContain(`Role ${index}`);
      expect(button.getAttribute("aria-label")).toContain(`Company ${index}`);
      expect(button.getAttribute("aria-label")).toBe(
        `Zu Role ${index} bei Company ${index} springen`
      );
      expect(button.textContent).toBe("");
      expect(button.querySelector(".application-list-dots__dot")).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    });

    document.documentElement.lang = "en";
    rerender(
      <ApplicationListNavigator
        items={items}
        listRef={{ current: fixture.list }}
        className="extra-theme"
      />
    );
    await waitFor(() =>
      expect(root).toHaveAttribute("aria-label", "Application list quick navigation")
    );
    expect(dotButtons(container)[2].getAttribute("aria-label")).toBe(
      "Go to Role 2 at Company 2"
    );
  });

  it("keeps idle DOM free of permanent labels and renders the tooltip only on hover/focus", async () => {
    const items = makeItems(5);
    const fixture = createListFixture(items);
    const { container } = renderNavigator(items, fixture.list);
    await waitFor(() => expect(dotButtons(container)).toHaveLength(5));
    const buttons = dotButtons(container);
    const button = buttons[2];
    const slot = button.closest<HTMLElement>("[data-application-dot-slot]")!;
    expect(slot.getAttribute("data-application-dot-slot")).toBe("app-2");

    expect(container.querySelector('[role="tooltip"]')).toBeNull();
    fireEvent.pointerEnter(button);
    const hoverTooltip = container.querySelector('[role="tooltip"]');
    expect(hoverTooltip).not.toBeNull();
    expect(hoverTooltip?.textContent).toContain("Role 2");
    expect(hoverTooltip?.textContent).toContain("Company 2");
    expect(hoverTooltip?.getAttribute("data-application-dot-tooltip")).toBe("app-2");
    expect(slot.contains(hoverTooltip)).toBe(true);
    expect(hoverTooltip?.parentElement).toBe(slot);

    fireEvent.pointerLeave(button);
    expect(container.querySelector('[role="tooltip"]')).toBeNull();

    act(() => button.focus());
    const focusTooltip = container.querySelector('[role="tooltip"]');
    expect(focusTooltip?.textContent).toContain("Role 2");
    act(() => button.blur());
    expect(container.querySelector('[role="tooltip"]')).toBeNull();

    act(() => button.focus());
    expect(container.querySelector('[role="tooltip"]')).not.toBeNull();
    fireEvent.keyDown(button, { key: "Escape" });
    expect(container.querySelector('[role="tooltip"]')).toBeNull();
    expect(button).toHaveFocus();

    fireEvent.pointerEnter(button);
    expect(container.querySelector('[role="tooltip"]')).not.toBeNull();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(container.querySelector('[role="tooltip"]')).toBeNull();
  });

  it("associates the tooltip via aria-describedby only while visible and keeps the full aria-label", async () => {
    const items = makeItems(5);
    const fixture = createListFixture(items);
    const { container } = renderNavigator(items, fixture.list);
    await waitFor(() => expect(dotButtons(container)).toHaveLength(5));
    const button = dotButtons(container)[2];
    expect(button).not.toHaveAttribute("aria-describedby");
    expect(button.getAttribute("aria-label")).toBe(
      "Zu Role 2 bei Company 2 springen"
    );

    fireEvent.pointerEnter(button);
    const tooltip = container.querySelector<HTMLElement>('[role="tooltip"]');
    expect(tooltip).not.toBeNull();
    expect(tooltip?.id).not.toBe("");
    expect(button).toHaveAttribute("aria-describedby", tooltip!.id);
    expect(button.getAttribute("aria-label")).toBe(
      "Zu Role 2 bei Company 2 springen"
    );

    fireEvent.pointerLeave(button);
    expect(button).not.toHaveAttribute("aria-describedby");
    expect(container.querySelector('[role="tooltip"]')).toBeNull();
  });

  it("only intercepts Escape while a tooltip is open and lets Escape propagate otherwise", async () => {
    const items = makeItems(4);
    const fixture = createListFixture(items);
    const { container } = renderNavigator(items, fixture.list);
    await waitFor(() => expect(dotButtons(container)).toHaveLength(4));
    const button = dotButtons(container)[1];
    const documentKeydown = vi.fn();
    document.addEventListener("keydown", documentKeydown);
    try {
      expect(container.querySelector('[role="tooltip"]')).toBeNull();
      const openEscape = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        button.dispatchEvent(openEscape);
      });
      expect(openEscape.defaultPrevented).toBe(false);
      expect(documentKeydown).toHaveBeenCalledTimes(1);

      fireEvent.pointerEnter(button);
      expect(container.querySelector('[role="tooltip"]')).not.toBeNull();
      const closeEscape = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        button.dispatchEvent(closeEscape);
      });
      expect(closeEscape.defaultPrevented).toBe(true);
      // stopPropagation prevents the Escape from reaching document listeners.
      expect(documentKeydown).toHaveBeenCalledTimes(1);
      expect(container.querySelector('[role="tooltip"]')).toBeNull();
    } finally {
      document.removeEventListener("keydown", documentKeydown);
    }
  });
});

describe("ApplicationListNavigator scrolling and active state", () => {
  it("updates the active dot from list scroll relative to the list container rect", async () => {
    const items = makeItems(10);
    const fixture = createListFixture(items, { height: 300 });
    const { container } = renderNavigator(items, fixture.list);
    await waitFor(() => expect(dotButtons(container)).toHaveLength(10));

    const initialActive = container.querySelector(
      '[data-application-dot-id="app-0"]'
    ) as HTMLButtonElement;
    await waitFor(() => {
      expect(initialActive).toHaveClass("is-active");
      expect(initialActive).toHaveAttribute("aria-current", "true");
    });

    fixture.setScrollTop(5 * 72);
    await waitFor(() => {
      const active = container.querySelector(
        '[data-application-dot-id="app-5"]'
      ) as HTMLButtonElement;
      expect(active).toHaveClass("is-active");
      expect(active).toHaveAttribute("aria-current", "true");
      expect(active.tabIndex).toBe(0);
    });
    expect(initialActive).not.toHaveAttribute("aria-current");
    expect(initialActive).not.toHaveClass("is-active");
    expect(initialActive.tabIndex).toBe(-1);

    fixture.setScrollTop(0);
    await waitFor(() => expect(initialActive).toHaveAttribute("aria-current", "true"));
  });

  it("clicks scroll only the list container and never the window or selection state", async () => {
    const items = makeItems(10);
    const fixture = createListFixture(items, { height: 300 });
    const { container } = renderNavigator(items, fixture.list);
    await waitFor(() => expect(dotButtons(container)).toHaveLength(10));

    const button = container.querySelector(
      '[data-application-dot-id="app-3"]'
    ) as HTMLButtonElement;
    fireEvent.click(button);

    // Row offset is 4 + 3 * 72 = 220; target offset 4 => scroll top 216.
    expect(fixture.scrollTo).toHaveBeenCalledTimes(1);
    expect(fixture.scrollTo).toHaveBeenCalledWith({
      top: 216,
      behavior: "smooth",
    });
    expect(fixture.list.scrollTop).toBe(216);
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(items).toHaveLength(10);

    await waitFor(() => {
      expect(button).toHaveClass("is-active");
      expect(button).toHaveAttribute("aria-current", "true");
    });
  });

  it("updates dots when the items list changes", async () => {
    const allItems = makeItems(5);
    const fixture = createListFixture(allItems);
    const { container, rerender } = renderNavigator(allItems.slice(0, 3), fixture.list);
    await waitFor(() => expect(dotButtons(container)).toHaveLength(3));

    rerender(
      <ApplicationListNavigator
        items={allItems}
        listRef={{ current: fixture.list }}
      />
    );
    await waitFor(() => expect(dotButtons(container)).toHaveLength(5));
    expect(dotButtons(container).map((button) => button.dataset.applicationDotId)).toEqual(
      allItems.map((item) => item.id)
    );
  });

  it("tracks list height changes through ResizeObserver", async () => {
    const originalResizeObserver = globalThis.ResizeObserver;
    let resizeCallback: ResizeObserverCallback | null = null;
    class FakeResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizeCallback = callback;
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = FakeResizeObserver;
    try {
      const items = makeItems(100);
      const fixture = createListFixture(items, {
        height: 300,
        scrollHeight: 4 + 100 * 72,
        mockRowRects: false,
      });
      const { container } = renderNavigator(items, fixture.list);
      await waitFor(() => expect(dotButtons(container)).toHaveLength(applicationListMaxDots(300)));

      fixture.setHeight(680);
      act(() => {
        resizeCallback?.([], {} as ResizeObserver);
      });
      await waitFor(() => expect(dotButtons(container)).toHaveLength(applicationListMaxDots(680)));
    } finally {
      if (originalResizeObserver === undefined) {
        delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
      } else {
        globalThis.ResizeObserver = originalResizeObserver;
      }
    }
  });

  it("observes list rows, remeasures dot geometry on row height changes and disconnects observers", async () => {
    const originalResizeObserver = globalThis.ResizeObserver;
    let resizeCallback: ResizeObserverCallback | null = null;
    const observed: Element[] = [];
    const disconnectSpy = vi.fn();
    class FakeResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizeCallback = callback;
      }
      observe = vi.fn((target: Element) => {
        observed.push(target);
      });
      unobserve = vi.fn();
      disconnect = disconnectSpy;
    }
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = FakeResizeObserver;
    try {
      const items = makeItems(5);
      const fixture = createListFixture(items, { height: 300 });
      const { container, unmount } = renderNavigator(items, fixture.list);
      await waitFor(() => expect(dotButtons(container)).toHaveLength(5));

      expect(observed).toContain(fixture.list);
      fixture.rows.forEach((row) => expect(observed).toContain(row));

      const slot = () =>
        container.querySelector<HTMLElement>(
          '[data-application-dot-slot="app-3"]'
        )!;
      const beforeTop = Number.parseFloat(slot().style.top);
      expect(Number.isFinite(beforeTop)).toBe(true);

      fixture.setRowOffset(3, 3 * 72 + 240);
      act(() => {
        resizeCallback?.([], {} as ResizeObserver);
      });
      await waitFor(() => {
        const afterTop = Number.parseFloat(slot().style.top);
        expect(Number.isFinite(afterTop)).toBe(true);
        expect(afterTop).toBeGreaterThan(beforeTop + 1e-6);
      });

      unmount();
      expect(disconnectSpy).toHaveBeenCalled();
    } finally {
      if (originalResizeObserver === undefined) {
        delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
      } else {
        globalThis.ResizeObserver = originalResizeObserver;
      }
    }
  });
});

describe("ApplicationListNavigator adaptive density and accessibility", () => {
  it("bounds 1000 applications to non-overlapping 24px targets with accessible anchor names", async () => {
    const items = makeItems(1000);
    const fixture = createListFixture(items, {
      height: 680,
      scrollHeight: 4 + 1000 * 72,
      mockRowRects: false,
    });
    const { container } = renderNavigator(items, fixture.list);
    await waitFor(() => expect(dotButtons(container).length).toBeGreaterThan(1));

    const buttons = dotButtons(container);
    const maxDots = applicationListMaxDots(680);
    expect(maxDots).toBe(27);
    expect(buttons).toHaveLength(maxDots);
    expect(buttons.length).toBeLessThanOrEqual(28);

    const slots = Array.from(
      container.querySelectorAll<HTMLElement>("[data-application-dot-slot]")
    );
    expect(slots).toHaveLength(buttons.length);
    let previousTop = -Infinity;
    let previousEnd = -1;
    let tabStops = 0;
    buttons.forEach((button, index) => {
      const start = Number(button.dataset.applicationDotStart);
      const count = Number(button.dataset.applicationDotCount);
      expect(Number.isInteger(start)).toBe(true);
      expect(Number.isInteger(count)).toBe(true);
      expect(count).toBeGreaterThan(0);
      expect(start).toBeGreaterThanOrEqual(0);
      expect(start + count - 1).toBeLessThanOrEqual(999);
      expect(start).toBe(previousEnd + 1);
      previousEnd = start + count - 1;
      expect(button.tagName).toBe("BUTTON");
      expect(button).toHaveClass("application-list-dots__dot-button");
      expect(button.getAttribute("aria-label")).toContain(items[start].title);
      expect(button.getAttribute("aria-label")).toContain(items[start].companyName);
      if (count > 1) {
        expect(button.getAttribute("aria-label")).toContain(`+${count - 1}`);
      }
      expect(button.dataset.applicationDotId).toBe(items[start].id);
      if (button.tabIndex === 0) tabStops += 1;
      else expect(button.tabIndex).toBe(-1);

      const top = Number.parseFloat(slots[index].style.top);
      expect(Number.isFinite(top)).toBe(true);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(top + 24).toBeLessThanOrEqual(680 + 1e-6);
      expect(top).toBeGreaterThanOrEqual(previousTop + 24 - 1e-6);
      previousTop = top;
    });
    expect(previousEnd).toBe(999);
    expect(tabStops).toBe(1);
    expect(Number.parseFloat(slots[0].style.top)).toBeGreaterThanOrEqual(14);
  });

  it("supports roving tabindex, arrow/Home/End focus scrolling and native Enter/Space activation", async () => {
    const items = makeItems(10);
    const fixture = createListFixture(items, { height: 300 });
    const { container } = renderNavigator(items, fixture.list);
    await waitFor(() => expect(dotButtons(container)).toHaveLength(10));
    const buttons = dotButtons(container);
    await waitFor(() => expect(buttons[0].tabIndex).toBe(0));
    expect(buttons.slice(1).every((button) => button.tabIndex === -1)).toBe(true);

    act(() => buttons[0].focus());
    expect(buttons[0]).toHaveFocus();
    expect(container.querySelector('[role="tooltip"]')?.textContent).toContain("Role 0");

    fireEvent.keyDown(buttons[0], { key: "ArrowDown" });
    expect(buttons[1]).toHaveFocus();
    expect(fixture.scrollTo).toHaveBeenLastCalledWith({
      top: 72,
      behavior: "smooth",
    });
    expect(window.scrollTo).not.toHaveBeenCalled();

    fireEvent.keyDown(buttons[1], { key: "ArrowUp" });
    expect(buttons[0]).toHaveFocus();
    expect(fixture.scrollTo).toHaveBeenLastCalledWith({
      top: 0,
      behavior: "smooth",
    });

    fireEvent.keyDown(buttons[0], { key: "End" });
    expect(buttons[9]).toHaveFocus();
    expect(fixture.scrollTo).toHaveBeenLastCalledWith({
      top: 648,
      behavior: "smooth",
    });

    fireEvent.keyDown(buttons[9], { key: "Home" });
    expect(buttons[0]).toHaveFocus();
    expect(fixture.scrollTo).toHaveBeenLastCalledWith({
      top: 0,
      behavior: "smooth",
    });

    await waitFor(() => expect(buttons[0].tabIndex).toBe(0));
    expect(buttons.slice(1).every((button) => button.tabIndex === -1)).toBe(true);

    // Enter and Space are left to native button click activation.
    fixture.scrollTo.mockClear();
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    buttons[2].dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
    const space = new KeyboardEvent("keydown", {
      key: " ",
      bubbles: true,
      cancelable: true,
    });
    buttons[2].dispatchEvent(space);
    expect(space.defaultPrevented).toBe(false);
    expect(fixture.scrollTo).not.toHaveBeenCalled();

    fireEvent.click(buttons[2]);
    expect(fixture.scrollTo).toHaveBeenCalled();

    fireEvent.keyDown(buttons[2], { key: "ArrowRight" });
    expect(buttons[3]).toHaveFocus();
    fireEvent.keyDown(buttons[3], { key: "ArrowLeft" });
    expect(buttons[2]).toHaveFocus();
  });

  it("ships scoped desktop-only CSS with 24px hit targets, glow, tooltip and reduced-motion rules", () => {
    expect(CSS).toMatch(/\.application-list-dots\s*\{[^}]*width:\s*32px;/s);
    expect(CSS).toMatch(
      /\.application-list-dots__dot-button\s*\{[^}]*width:\s*24px;[^}]*height:\s*24px;/s
    );
    expect(CSS).toMatch(
      /\.application-list-dots__dot\s*\{[^}]*width:\s*9px;[^}]*height:\s*9px;/s
    );
    expect(CSS).toMatch(
      /is-active[\s\S]*?\.application-list-dots__dot\s*\{[^}]*width:\s*16px;[^}]*height:\s*16px;/s
    );
    expect(CSS).toMatch(/box-shadow:[\s\S]*?var\(--brand/);
    expect(CSS).toMatch(
      /\.application-list-dots__tooltip\s*\{[^}]*pointer-events:\s*none;/s
    );
    expect(CSS).toMatch(/position:\s*absolute;/);
  });
});

describe("ApplicationListNavigator CSS contract", () => {
  it("keeps mobile hidden, reduced motion and pre-existing navigation untouched", () => {
    expect(CSS).toMatch(
      /@media\s*\(max-width:\s*980px\)\s*\{[\s\S]*?\.application-list-dots\s*\{[\s\S]*?display:\s*none;/
    );
    expect(CSS).toMatch(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?transition:\s*none;[\s\S]*?animation:\s*none;/
    );
    expect(CSS).toMatch(/\.application-list-dots__dot-button:focus-visible/);
    expect(CSS).not.toMatch(/(^|\})\s*(html|body|\*)\s*\{/);
    expect(CSS).not.toMatch(/radar-navigator|premium-nav-dots|applications-list\b/);
    // Layout contract: same density as the shared helper for the fallback rail.
    const dots = layoutApplicationListDots(makeItems(1000), null, 680, 0);
    expect(dots.length).toBeLessThanOrEqual(28);
    dots.forEach((dot, index) => {
      if (index > 0) expect(dot.top - dots[index - 1].top).toBeGreaterThanOrEqual(24 - 1e-6);
    });
  });
});
