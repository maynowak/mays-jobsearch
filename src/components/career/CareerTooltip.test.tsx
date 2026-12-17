import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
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
  foot: "Bestätigter Bestand · exakte Werte, keine gerundeten Anteile",
};

const originalInnerWidth = Object.getOwnPropertyDescriptor(window, "innerWidth");
const originalInnerHeight = Object.getOwnPropertyDescriptor(window, "innerHeight");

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
    <div>
      <button
        type="button"
        ref={anchorRef}
        className={anchorClassName}
        onMouseEnter={(event) => interactions.enter(tooltipModel, event)}
        onFocus={(event) => interactions.focus(tooltipModel, event)}
        onClick={(event) => interactions.activate(tooltipModel, undefined, event)}
      >
        Anker
      </button>
      <div className="career-dashboard__timeline-foot">Zeitachse</div>
      <div className="career-dashboard__data-quality">Datenqualität</div>
      <CareerFloatingTooltip controller={tooltip} />
    </div>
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
  if (originalInnerWidth) Object.defineProperty(window, "innerWidth", originalInnerWidth);
  if (originalInnerHeight) Object.defineProperty(window, "innerHeight", originalInnerHeight);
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
