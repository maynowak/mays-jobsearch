import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { LangProvider } from "../../i18n";
import {
  CareerFloatingTooltip,
  useCareerChartInteractions,
  useCareerTooltip,
  type CareerTooltipModel,
} from "./CareerTooltip";

const tooltipModel: CareerTooltipModel = {
  title: "Absagen",
  chip: "KUPFERBRAUN",
  statusKey: "rejected",
  count: "13",
  share: "36,1 % von 36 Bewerbungen",
  rows: [
    { label: "Zeitraum", value: "Alle" },
    { label: "Quelle", value: "bestätigter Bestand" },
  ],
  foot: "Bestätigter Bestand · exakte Anzahlen, Anteile auf 1 Dezimalstelle gerundet",
};

const originalInnerWidth = Object.getOwnPropertyDescriptor(window, "innerWidth");
const originalInnerHeight = Object.getOwnPropertyDescriptor(window, "innerHeight");
const originalVisualViewport = Object.getOwnPropertyDescriptor(window, "visualViewport");
const originalResizeObserver = Object.getOwnPropertyDescriptor(globalThis, "ResizeObserver");
const originalIntersectionObserver = Object.getOwnPropertyDescriptor(globalThis, "IntersectionObserver");

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

const TOOLTIP_WIDTH = 264;
const TOOLTIP_HEIGHT = 196;

function setViewport(width: number, height: number): void {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: width,
  });
  Object.defineProperty(window, "innerHeight", {
    configurable: true,
    writable: true,
    value: height,
  });
}

function mockRect(
  element: Element,
  left: number,
  top: number,
  width: number,
  height: number,
): void {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
    x: left,
    y: top,
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    toJSON: () => ({}),
  } as DOMRect);
}

function overlapArea(a: Box, b: Box): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  if (width <= 0 || height <= 0) return 0;
  return width * height;
}

function TooltipHarness({ anchorClassName }: { anchorClassName?: string }) {
  const tooltip = useCareerTooltip();
  const interactions = useCareerChartInteractions(tooltip);
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <LangProvider>
      <div>
        <button
          type="button"
          ref={anchorRef}
          className={anchorClassName}
          onMouseEnter={(event) => interactions.enter(tooltipModel, event)}
          onMouseLeave={(event) => interactions.leave(event)}
          onFocus={(event) => interactions.focus(tooltipModel, event)}
          onBlur={(event) => interactions.blur(event)}
          onClick={(event) => interactions.activate(tooltipModel, undefined, event)}
          onKeyDown={(event) => interactions.keyActivate(tooltipModel, undefined, event)}
        >
          Anker
        </button>
        <div className="career-dashboard__timeline-foot">Zeitachse</div>
        <div className="career-dashboard__data-quality">Datenqualität</div>
        <CareerFloatingTooltip controller={tooltip} />
      </div>
    </LangProvider>
  );
}

function requireElement<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`missing element: ${selector}`);
  return element;
}

beforeEach(() => {
  setViewport(1440, 900);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  if (originalInnerWidth) Object.defineProperty(window, "innerWidth", originalInnerWidth);
  else Reflect.deleteProperty(window, "innerWidth");
  if (originalInnerHeight) Object.defineProperty(window, "innerHeight", originalInnerHeight);
  else Reflect.deleteProperty(window, "innerHeight");
  if (originalVisualViewport) Object.defineProperty(window, "visualViewport", originalVisualViewport);
  else Reflect.deleteProperty(window, "visualViewport");
  if (originalResizeObserver) Object.defineProperty(globalThis, "ResizeObserver", originalResizeObserver);
  else Reflect.deleteProperty(globalThis, "ResizeObserver");
  if (originalIntersectionObserver) Object.defineProperty(globalThis, "IntersectionObserver", originalIntersectionObserver);
  else Reflect.deleteProperty(globalThis, "IntersectionObserver");
});

describe("CareerTooltip — floating placement", () => {
  it("moves the rejection-panel tooltip aside so it overlaps neither timeline footer nor data quality", () => {
    const { container } = render(<TooltipHarness anchorClassName="career-dashboard__rejection-panel" />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const timelineFooter = requireElement<HTMLElement>(container, ".career-dashboard__timeline-foot");
    const dataQuality = requireElement<HTMLElement>(container, ".career-dashboard__data-quality");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

    // Desktop scenario measured in WG-C: rejecting panel in the third lower
    // column, timeline footer above it and the data-quality footer below.
    mockRect(anchor, 1004, 334, 414, 108);
    mockRect(timelineFooter, 615, 204, 803, 46);
    mockRect(dataQuality, 22, 512, 1396, 48);

    fireEvent.mouseEnter(anchor);
    expect(tooltip.hidden).toBe(false);

    const left = Number.parseFloat(tooltip.style.left);
    const top = Number.parseFloat(tooltip.style.top);
    expect(left).toBe(732); // 1004 - 264 - 8 (left of the anchor)
    expect(top).toBe(290); // vertically centred on the anchor

    const tooltipBox: Box = {
      left,
      top,
      right: left + TOOLTIP_WIDTH,
      bottom: top + TOOLTIP_HEIGHT,
    };
    expect(left).toBeGreaterThanOrEqual(8);
    expect(top).toBeGreaterThanOrEqual(8);
    expect(tooltipBox.right).toBeLessThanOrEqual(1440 - 8);
    expect(tooltipBox.bottom).toBeLessThanOrEqual(900 - 8);
    expect(overlapArea(tooltipBox, { left: 1004, top: 334, right: 1418, bottom: 442 })).toBe(0);
    expect(overlapArea(tooltipBox, { left: 615, top: 204, right: 1418, bottom: 250 })).toBe(0);
    expect(overlapArea(tooltipBox, { left: 22, top: 512, right: 1418, bottom: 560 })).toBe(0);

    // Pinning (click) keeps the same safe placement.
    fireEvent.click(anchor);
    expect(tooltip.hidden).toBe(false);
    expect(Number.parseFloat(tooltip.style.left)).toBe(732);
    expect(Number.parseFloat(tooltip.style.top)).toBe(290);
  });

  it("still prefers above the anchor inside the rejection panel when that spot is clear", () => {
    const { container } = render(<TooltipHarness anchorClassName="career-dashboard__rejection-panel" />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const timelineFooter = requireElement<HTMLElement>(container, ".career-dashboard__timeline-foot");
    const dataQuality = requireElement<HTMLElement>(container, ".career-dashboard__data-quality");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

    mockRect(anchor, 1004, 600, 414, 108);
    mockRect(timelineFooter, 615, 100, 803, 46);
    mockRect(dataQuality, 22, 840, 1396, 40);

    fireEvent.mouseEnter(anchor);
    expect(tooltip.hidden).toBe(false);
    expect(Number.parseFloat(tooltip.style.left)).toBe(1004);
    expect(Number.parseFloat(tooltip.style.top)).toBe(396); // 600 - 196 - 8
  });

  it("prefers below a regular anchor when viewport and footers allow it", () => {
    const { container } = render(<TooltipHarness />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const timelineFooter = requireElement<HTMLElement>(container, ".career-dashboard__timeline-foot");
    const dataQuality = requireElement<HTMLElement>(container, ".career-dashboard__data-quality");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

    mockRect(anchor, 100, 100, 200, 44);
    mockRect(timelineFooter, 10, 500, 50, 20);
    mockRect(dataQuality, 10, 700, 50, 20);

    fireEvent.mouseEnter(anchor);
    expect(tooltip.hidden).toBe(false);
    expect(Number.parseFloat(tooltip.style.left)).toBe(100);
    expect(Number.parseFloat(tooltip.style.top)).toBe(152); // 144 + 8
  });

  it("clamps candidates inside the viewport when the anchor sits at the edge", () => {
    const { container } = render(<TooltipHarness />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const timelineFooter = requireElement<HTMLElement>(container, ".career-dashboard__timeline-foot");
    const dataQuality = requireElement<HTMLElement>(container, ".career-dashboard__data-quality");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

    mockRect(anchor, 1360, 820, 60, 44);
    mockRect(timelineFooter, 0, 0, 1, 1);
    mockRect(dataQuality, 0, 0, 1, 1);

    fireEvent.mouseEnter(anchor);
    expect(tooltip.hidden).toBe(false);
    const left = Number.parseFloat(tooltip.style.left);
    const top = Number.parseFloat(tooltip.style.top);
    expect(left).toBeGreaterThanOrEqual(8);
    expect(left + TOOLTIP_WIDTH).toBeLessThanOrEqual(1440 - 8);
    expect(top).toBeGreaterThanOrEqual(8);
    expect(top + TOOLTIP_HEIGHT).toBeLessThanOrEqual(900 - 8);
  });
});

describe("CareerTooltip — K04 anchor binding on scroll, resize and viewport changes", () => {
  function stubBelowViewport(container: HTMLElement): void {
    mockRect(requireElement<HTMLElement>(container, ".career-dashboard__timeline-foot"), 0, 0, 1, 1);
    mockRect(requireElement<HTMLElement>(container, ".career-dashboard__data-quality"), 0, 0, 1, 1);
  }

  it("repositions on window scroll and resize and clamps inside a resized viewport", () => {
    const { container } = render(<TooltipHarness />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");
    stubBelowViewport(container);

    mockRect(anchor, 100, 100, 200, 44);
    fireEvent.mouseEnter(anchor);
    expect(tooltip.hidden).toBe(false);
    expect(Number.parseFloat(tooltip.style.top)).toBe(152);

    mockRect(anchor, 100, 260, 200, 44);
    fireEvent.scroll(window);
    expect(Number.parseFloat(tooltip.style.top)).toBe(312);

    setViewport(800, 420);
    mockRect(anchor, 700, 100, 80, 40);
    fireEvent.resize(window);
    const left = Number.parseFloat(tooltip.style.left);
    const top = Number.parseFloat(tooltip.style.top);
    expect(left).toBe(800 - TOOLTIP_WIDTH - 8);
    expect(left + TOOLTIP_WIDTH).toBeLessThanOrEqual(800 - 8);
    expect(top).toBeGreaterThanOrEqual(8);
    expect(top + TOOLTIP_HEIGHT).toBeLessThanOrEqual(420 - 8);
  });

  it("reacts to visualViewport resize/scroll events and cleans up listeners", () => {
    const listeners = new Map<string, Set<EventListener>>();
    const visualViewport = {
      addEventListener: vi.fn((type: string, listener: EventListener) => {
        const set = listeners.get(type) ?? new Set<EventListener>();
        set.add(listener);
        listeners.set(type, set);
      }),
      removeEventListener: vi.fn((type: string, listener: EventListener) => {
        listeners.get(type)?.delete(listener);
      }),
    };
    const dispatch = (type: string): void => {
      act(() => {
        listeners.get(type)?.forEach((listener) => listener(new Event(type)));
      });
    };
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      value: visualViewport,
    });

    const { container } = render(<TooltipHarness />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");
    stubBelowViewport(container);

    mockRect(anchor, 100, 100, 200, 44);
    fireEvent.mouseEnter(anchor);
    expect(Number.parseFloat(tooltip.style.top)).toBe(152);
    expect(visualViewport.addEventListener).toHaveBeenCalledWith("resize", expect.any(Function));
    expect(visualViewport.addEventListener).toHaveBeenCalledWith("scroll", expect.any(Function));

    mockRect(anchor, 100, 240, 200, 44);
    dispatch("resize");
    expect(Number.parseFloat(tooltip.style.top)).toBe(292);

    mockRect(anchor, 100, 900, 200, 44);
    dispatch("scroll");
    expect(tooltip.hidden).toBe(true);
    expect(visualViewport.removeEventListener).toHaveBeenCalledWith("resize", expect.any(Function));
    expect(visualViewport.removeEventListener).toHaveBeenCalledWith("scroll", expect.any(Function));
  });

  it("dismisses when the anchor leaves the usable viewport or is removed from the DOM", () => {
    const { container } = render(<TooltipHarness />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");
    stubBelowViewport(container);

    mockRect(anchor, 100, 100, 200, 44);
    fireEvent.mouseEnter(anchor);
    expect(tooltip.hidden).toBe(false);

    mockRect(anchor, 100, -300, 200, 44);
    fireEvent.scroll(window);
    expect(tooltip.hidden).toBe(true);

    mockRect(anchor, 100, 100, 200, 44);
    fireEvent.mouseEnter(anchor);
    expect(tooltip.hidden).toBe(false);
    anchor.remove();
    fireEvent.resize(window);
    expect(tooltip.hidden).toBe(true);
  });

  it("dismisses on anchor removal detected by MutationObserver and repositions on anchor resize", () => {
    const resizeCallbacks: Array<() => void> = [];
    const disconnect = vi.fn();
    class FakeResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizeCallbacks.push(() => callback([], this as unknown as ResizeObserver));
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = disconnect;
    }
    class FakeIntersectionObserver {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
      takeRecords = () => [];
      root = null;
      rootMargin = "";
      thresholds = [];
    }
    Object.defineProperty(globalThis, "ResizeObserver", {
      configurable: true,
      value: FakeResizeObserver,
    });
    Object.defineProperty(globalThis, "IntersectionObserver", {
      configurable: true,
      value: FakeIntersectionObserver,
    });

    const { container } = render(<TooltipHarness />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");
    stubBelowViewport(container);

    mockRect(anchor, 100, 100, 200, 44);
    fireEvent.mouseEnter(anchor);
    expect(resizeCallbacks).toHaveLength(1);
    expect(Number.parseFloat(tooltip.style.top)).toBe(152);

    mockRect(anchor, 300, 200, 200, 44);
    act(() => {
      resizeCallbacks[0]?.();
    });
    expect(Number.parseFloat(tooltip.style.left)).toBe(300);
    expect(Number.parseFloat(tooltip.style.top)).toBe(252);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(tooltip.hidden).toBe(true);
    expect(disconnect).toHaveBeenCalled();
  });
});

describe("CareerTooltip — fixed containing block of a glass ancestor", () => {
  /**
   * Mirrors the real DOM: `CareerDashboard` renders INSIDE
   * `.applications-section`, whose `backdrop-filter: blur(14px)` makes it the
   * containing block of the `position: fixed` tooltip. The anchor additionally
   * sits in a transformed KPI panel that is NOT on the tooltip's ancestor path
   * and must therefore be ignored.
   */
  function GlassHarness() {
    const tooltip = useCareerTooltip();
    const interactions = useCareerChartInteractions(tooltip);
    return (
      <LangProvider>
        <div className="applications-section">
          <section className="career-dashboard">
            <div className="jm-cockpit-kpi-group" data-testid="kpi-panel">
              <button
                type="button"
                onMouseEnter={(event) => interactions.enter(tooltipModel, event)}
                onMouseLeave={(event) => interactions.leave(event)}
                onFocus={(event) => interactions.focus(tooltipModel, event)}
                onClick={(event) => interactions.activate(tooltipModel, undefined, event)}
              >
                Anker
              </button>
            </div>
            <div className="career-dashboard__timeline-foot">Zeitachse</div>
            <div className="career-dashboard__data-quality">Datenqualität</div>
            <CareerFloatingTooltip controller={tooltip} />
          </section>
        </div>
      </LangProvider>
    );
  }

  it("subtracts the backdrop-filter containing block origin so the tooltip stays inside a 768px viewport", () => {
    setViewport(768, 900);
    const { container } = render(<GlassHarness />);
    const section = requireElement<HTMLElement>(container, ".applications-section");
    const kpiPanel = requireElement<HTMLElement>(container, '[data-testid="kpi-panel"]');
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

    // The glass card is the fixed containing block (as in production).
    section.style.backdropFilter = "blur(14px)";
    // Tablet layout: the section starts at x=254 (sidebar + gaps) and the
    // anchor sits near the right edge, so the raw viewport placement would
    // overflow. The transformed KPI panel carries a different origin on purpose.
    mockRect(section, 254, 40, 502, 800);
    mockRect(kpiPanel, 10, 10, 400, 200);
    mockRect(anchor, 600, 100, 60, 44);
    mockRect(requireElement<HTMLElement>(container, ".career-dashboard__timeline-foot"), 0, 0, 1, 1);
    mockRect(requireElement<HTMLElement>(container, ".career-dashboard__data-quality"), 0, 0, 1, 1);

    fireEvent.mouseEnter(anchor);
    expect(tooltip.hidden).toBe(false);

    const styleLeft = Number.parseFloat(tooltip.style.left);
    const styleTop = Number.parseFloat(tooltip.style.top);

    // Viewport-clamped placement (496 / 152) expressed in the SECTION's space:
    // the transformed KPI panel origin (10/10) must not be used.
    expect(styleLeft).toBe(496 - 254);
    expect(styleTop).toBe(152 - 40);

    // Rendered position = containing block origin + inline coordinates.
    const renderedLeft = 254 + styleLeft;
    const renderedTop = 40 + styleTop;
    expect(renderedLeft).toBe(496);
    expect(renderedTop).toBe(152);
    expect(renderedLeft).toBeGreaterThanOrEqual(8);
    expect(renderedLeft + TOOLTIP_WIDTH).toBeLessThanOrEqual(768 - 8);
    expect(renderedTop).toBeGreaterThanOrEqual(8);
    expect(renderedTop + TOOLTIP_HEIGHT).toBeLessThanOrEqual(900 - 8);
    // Without the correction the same inline left=496 would render at 750 with
    // a right edge of 1014 — off-screen on a 768px viewport.
    expect(renderedLeft + TOOLTIP_WIDTH).toBeLessThan(768);
  });

  it("keeps the plain viewport placement when no glass ancestor creates a containing block", () => {
    setViewport(768, 900);
    const { container } = render(<GlassHarness />);
    const section = requireElement<HTMLElement>(container, ".applications-section");
    const kpiPanel = requireElement<HTMLElement>(container, '[data-testid="kpi-panel"]');
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

    // No backdrop-filter/transform on the section: jsdom layout-less rects
    // keep the offset at 0 (documented fallback).
    mockRect(section, 0, 0, 768, 900);
    mockRect(kpiPanel, 0, 0, 0, 0);
    mockRect(anchor, 600, 100, 60, 44);
    mockRect(requireElement<HTMLElement>(container, ".career-dashboard__timeline-foot"), 0, 0, 1, 1);
    mockRect(requireElement<HTMLElement>(container, ".career-dashboard__data-quality"), 0, 0, 1, 1);

    fireEvent.mouseEnter(anchor);
    expect(tooltip.hidden).toBe(false);
    expect(Number.parseFloat(tooltip.style.left)).toBe(496);
    expect(Number.parseFloat(tooltip.style.top)).toBe(152);
  });
});

describe("CareerTooltip — K05 pinned popup close semantics", () => {
  it("shows a non-interactive tooltip on hover and a labeled dialog with close button when pinned", () => {
    localStorage.setItem("mj-lang", "de");
    const { container } = render(<TooltipHarness />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

    fireEvent.mouseEnter(anchor);
    expect(tooltip.hidden).toBe(false);
    expect(tooltip).toHaveAttribute("role", "tooltip");
    expect(tooltip).toHaveAttribute("aria-live", "polite");
    expect(within(tooltip).queryByRole("button")).toBeNull();
    fireEvent.mouseLeave(anchor);
    expect(tooltip.hidden).toBe(true);

    fireEvent.click(anchor);
    expect(tooltip.hidden).toBe(false);
    expect(tooltip).toHaveAttribute("role", "dialog");
    expect(tooltip).not.toHaveAttribute("aria-live");
    expect(tooltip).toHaveAttribute("aria-label", "Absagen");

    const close = within(tooltip).getByRole("button", { name: "Popup schließen" });
    expect(close.tagName).toBe("BUTTON");
    expect(close).toHaveAttribute("type", "button");
    fireEvent.mouseLeave(anchor);
    expect(tooltip.hidden).toBe(false); // pinned popup survives leaving the anchor

    fireEvent.click(close);
    expect(tooltip.hidden).toBe(true);
    expect(tooltip).toHaveAttribute("role", "tooltip");

    // Escape closes a pinned popup as before.
    fireEvent.click(anchor);
    expect(tooltip.hidden).toBe(false);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(tooltip.hidden).toBe(true);
  });

  it("localizes the close button name in English", () => {
    localStorage.setItem("mj-lang", "en");
    const { container } = render(<TooltipHarness />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

    fireEvent.click(anchor);
    expect(within(tooltip).getByRole("button", { name: "Close popup" })).toBeInTheDocument();
  });

  it("closes on outside pointer/mouse down but ignores clicks inside the popup and on the anchor", () => {
    localStorage.setItem("mj-lang", "de");
    const { container } = render(<TooltipHarness />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

    fireEvent.click(anchor);
    expect(tooltip.hidden).toBe(false);
    fireEvent.mouseDown(within(tooltip).getByText("Absagen"));
    expect(tooltip.hidden).toBe(false);
    fireEvent.mouseDown(anchor);
    expect(tooltip.hidden).toBe(false);
    fireEvent.mouseDown(document.body);
    expect(tooltip.hidden).toBe(true);

    fireEvent.click(anchor);
    expect(tooltip.hidden).toBe(false);
    fireEvent.pointerDown(document.body);
    expect(tooltip.hidden).toBe(true);
  });

  it("keeps the popup closed after X dismiss despite an immediate synthetic mouseenter, then allows hover after the grace window", () => {
    vi.useFakeTimers();
    try {
      localStorage.setItem("mj-lang", "de");
      const { container } = render(<TooltipHarness />);
      const anchor = requireElement<HTMLButtonElement>(container, "button");
      const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

      fireEvent.click(anchor);
      expect(tooltip.hidden).toBe(false);
      expect(tooltip).toHaveAttribute("role", "dialog");

      const close = within(tooltip).getByRole("button", { name: "Popup schließen" });
      fireEvent.click(close);
      expect(tooltip.hidden).toBe(true);
      expect(tooltip).toHaveAttribute("role", "tooltip");

      // The pointer still rests at the former popup position, now above a
      // chart/source element: the browser fires mouseenter immediately. The
      // tooltip must not reopen inside the post-dismiss grace window.
      fireEvent.mouseEnter(anchor);
      expect(tooltip.hidden).toBe(true);
      fireEvent.focus(anchor);
      expect(tooltip.hidden).toBe(true);

      act(() => {
        vi.advanceTimersByTime(300);
      });

      fireEvent.mouseEnter(anchor);
      expect(tooltip.hidden).toBe(false);
      expect(tooltip).toHaveAttribute("role", "tooltip");
    } finally {
      vi.useRealTimers();
    }
  });

  it("toggles pinned state on repeated tap/click without leaving contradictory hover/focus state", () => {
    localStorage.setItem("mj-lang", "de");
    const { container } = render(<TooltipHarness />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

    fireEvent.focus(anchor);
    expect(tooltip.hidden).toBe(false);
    expect(tooltip).toHaveAttribute("role", "tooltip");
    fireEvent.blur(anchor);
    expect(tooltip.hidden).toBe(true);

    fireEvent.click(anchor);
    expect(tooltip.hidden).toBe(false);
    expect(tooltip).toHaveAttribute("role", "dialog");
    fireEvent.click(anchor);
    expect(tooltip.hidden).toBe(true);
    expect(tooltip).toHaveAttribute("role", "tooltip");
    fireEvent.mouseEnter(anchor);
    expect(tooltip.hidden).toBe(false);
    expect(tooltip).toHaveAttribute("role", "tooltip");
  });

  it("moves focus into the pinned dialog close button and restores the anchor on X, Escape and keyboard pin", () => {
    localStorage.setItem("mj-lang", "de");
    const { container } = render(<TooltipHarness />);
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

    // Mouse/touch pin -> close button owns focus.
    fireEvent.click(anchor);
    expect(tooltip).toHaveAttribute("role", "dialog");
    const close = within(tooltip).getByRole("button", { name: "Popup schließen" });
    expect(close).toHaveFocus();

    // Close button restores focus to the triggering anchor without reopening.
    fireEvent.click(close);
    expect(tooltip.hidden).toBe(true);
    expect(anchor).toHaveFocus();

    // Keyboard pin (Enter) moves focus to close; Escape restores the anchor.
    fireEvent.keyDown(anchor, { key: "Enter" });
    expect(tooltip).toHaveAttribute("role", "dialog");
    expect(within(tooltip).getByRole("button", { name: "Popup schließen" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(tooltip.hidden).toBe(true);
    expect(anchor).toHaveFocus();
    expect(tooltip).toHaveAttribute("role", "tooltip");

    // Space also pins via keyboard and X restores the anchor.
    fireEvent.keyDown(anchor, { key: " " });
    expect(tooltip).toHaveAttribute("role", "dialog");
    const closeAgain = within(tooltip).getByRole("button", { name: "Popup schließen" });
    expect(closeAgain).toHaveFocus();
    fireEvent.click(closeAgain);
    expect(tooltip.hidden).toBe(true);
    expect(anchor).toHaveFocus();
  });

  it("restores focus to the anchor when focus was lost to body on Escape, but does not steal focus from an outside pointer target", () => {
    localStorage.setItem("mj-lang", "de");
    const { container } = render(
      <>
        <TooltipHarness />
        <button type="button">Außen</button>
      </>
    );
    const anchor = requireElement<HTMLButtonElement>(container, "button");
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");
    const outside = screen.getByRole("button", { name: "Außen" });

    // Pinned dialog -> focus moved somewhere else outside (body) -> Escape restores anchor.
    fireEvent.click(anchor);
    expect(within(tooltip).getByRole("button", { name: "Popup schließen" })).toHaveFocus();
    (document.activeElement as HTMLElement | null)?.blur();
    expect(document.activeElement).toBe(document.body);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(tooltip.hidden).toBe(true);
    expect(anchor).toHaveFocus();

    // Outside pointer on a focusable target that now owns focus must keep it.
    fireEvent.click(anchor);
    expect(within(tooltip).getByRole("button", { name: "Popup schließen" })).toHaveFocus();
    outside.focus();
    expect(outside).toHaveFocus();
    fireEvent.pointerDown(outside);
    expect(tooltip.hidden).toBe(true);
    expect(outside).toHaveFocus();
    expect(anchor).not.toHaveFocus();

    // Outside pointer on a focusable target without prior focus also does not steal it back to the anchor.
    fireEvent.click(anchor);
    expect(within(tooltip).getByRole("button", { name: "Popup schließen" })).toHaveFocus();
    fireEvent.mouseDown(outside);
    expect(tooltip.hidden).toBe(true);
    expect(anchor).not.toHaveFocus();

    // Outside pointer on a non-focusable background restores the anchor.
    fireEvent.click(anchor);
    expect(within(tooltip).getByRole("button", { name: "Popup schließen" })).toHaveFocus();
    fireEvent.mouseDown(document.body);
    expect(tooltip.hidden).toBe(true);
    expect(anchor).toHaveFocus();
  });

  it("cleans up listeners and restores the surviving anchor when the floating tooltip unmounts", () => {
    localStorage.setItem("mj-lang", "de");

    function UnmountableHarness({ showTooltip }: { showTooltip: boolean }) {
      const tooltip = useCareerTooltip();
      const interactions = useCareerChartInteractions(tooltip);
      return (
        <LangProvider>
          <button
            type="button"
            onFocus={(event) => interactions.focus(tooltipModel, event)}
            onBlur={(event) => interactions.blur(event)}
            onClick={(event) => interactions.activate(tooltipModel, undefined, event)}
          >
            Anker
          </button>
          <output data-testid="tooltip-state">
            {tooltip.active ? (tooltip.active.pinned ? "pinned" : "open") : "closed"}
          </output>
          {showTooltip ? <CareerFloatingTooltip controller={tooltip} /> : null}
        </LangProvider>
      );
    }

    const { container, rerender, getByRole, getByTestId } = render(
      <UnmountableHarness showTooltip />,
    );
    const anchor = getByRole("button", { name: "Anker" });
    const tooltip = requireElement<HTMLElement>(container, ".career-dashboard__tooltip");

    fireEvent.click(anchor);
    expect(tooltip).toHaveAttribute("role", "dialog");
    expect(within(tooltip).getByRole("button", { name: "Popup schließen" })).toHaveFocus();
    expect(getByTestId("tooltip-state")).toHaveTextContent("pinned");

    rerender(<UnmountableHarness showTooltip={false} />);
    expect(container.querySelector(".career-dashboard__tooltip")).toBeNull();
    expect(anchor).toHaveFocus();
    expect(getByTestId("tooltip-state")).toHaveTextContent("pinned");

    // Unmounted document listeners must no longer dismiss the hook state.
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.pointerDown(document.body);
    fireEvent.mouseDown(document.body);
    expect(getByTestId("tooltip-state")).toHaveTextContent("pinned");
  });
});
