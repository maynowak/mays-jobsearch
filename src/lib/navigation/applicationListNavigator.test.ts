import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  APPLICATION_LIST_FALLBACK_HEIGHT,
  APPLICATION_LIST_MIN_GAP,
  activeApplicationListItemId,
  applicationListMaxDots,
  applicationListRailHeight,
  applicationListRawDotTops,
  applicationListRowElements,
  bucketApplicationListEntries,
  bucketIndexForApplication,
  layoutApplicationListDots,
  measureApplicationListTargets,
  rowOffsetsFromContainer,
  type ApplicationListEntry,
} from "./applicationListNavigator";

function makeItems(count: number): ApplicationListEntry[] {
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

beforeEach(() => {
  document.body.innerHTML = "";
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("application list navigator grouping and adaptive density", () => {
  it("derives bounded dot capacity from rail height with a 24px minimum hit gap", () => {
    expect(applicationListRailHeight(0)).toBe(APPLICATION_LIST_FALLBACK_HEIGHT);
    expect(applicationListRailHeight(Number.NaN)).toBe(APPLICATION_LIST_FALLBACK_HEIGHT);
    expect(applicationListRailHeight(-20)).toBe(APPLICATION_LIST_FALLBACK_HEIGHT);
    expect(applicationListRailHeight(360)).toBe(360);

    const at680 = applicationListMaxDots(680);
    expect(at680).toBe(27);
    expect(at680).toBeGreaterThanOrEqual(24);
    expect(at680).toBeLessThanOrEqual(28);
    expect(applicationListMaxDots(680, 4)).toBe(at680);
    expect(applicationListMaxDots(400)).toBe(15);
    expect(APPLICATION_LIST_MIN_GAP).toBe(24);
  });

  it("returns no buckets for an empty list and one dot per item while they fit", () => {
    expect(bucketApplicationListEntries([], 27)).toEqual([]);

    const single = bucketApplicationListEntries(makeItems(1), 27);
    expect(single).toHaveLength(1);
    expect(single[0]).toMatchObject({
      index: 0,
      startIndex: 0,
      endIndex: 0,
      count: 1,
      id: "app-0",
      title: "Role 0",
      companyName: "Company 0",
    });

    const ungrouped = bucketApplicationListEntries(makeItems(32), 40);
    expect(ungrouped).toHaveLength(32);
    ungrouped.forEach((bucket, index) => {
      expect(bucket.startIndex).toBe(index);
      expect(bucket.endIndex).toBe(index);
      expect(bucket.count).toBe(1);
      expect(bucket.id).toBe(`app-${index}`);
    });
  });

  it("deterministically groups contiguous buckets for 32/100/500/1000 items", () => {
    for (const count of [32, 100, 500, 1000]) {
      const items = makeItems(count);
      const maxDots = applicationListMaxDots(680);
      const buckets = bucketApplicationListEntries(items, maxDots);
      expect(buckets).toHaveLength(maxDots);
      expect(buckets[0].startIndex).toBe(0);
      expect(buckets[buckets.length - 1].endIndex).toBe(count - 1);
      expect(buckets.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(count);
      buckets.forEach((bucket, index) => {
        expect(bucket.index).toBe(index);
        expect(bucket.count).toBe(bucket.endIndex - bucket.startIndex + 1);
        expect(bucket.count).toBeGreaterThan(0);
        expect(bucket.id).toBe(items[bucket.startIndex].id);
        expect(bucket.title).toBe(items[bucket.startIndex].title);
        expect(bucket.companyName).toBe(items[bucket.startIndex].companyName);
        if (index > 0) {
          expect(bucket.startIndex).toBe(buckets[index - 1].endIndex + 1);
        }
      });
      expect(bucketApplicationListEntries(items, maxDots)).toEqual(buckets);
    }

    const collapsed = bucketApplicationListEntries(makeItems(100), 1);
    expect(collapsed).toHaveLength(1);
    expect(collapsed[0]).toMatchObject({
      startIndex: 0,
      endIndex: 99,
      count: 100,
      id: "app-0",
    });
  });
});

describe("application list navigator layout", () => {
  it("lays out bounded non-overlapping dots within the rail for 0/1/32/100/500/1000 items", () => {
    const railHeight = 680;
    const maxDots = applicationListMaxDots(railHeight);
    expect(layoutApplicationListDots([], [], railHeight, 0)).toEqual([]);

    for (const count of [1, 32, 100, 500, 1000]) {
      const items = makeItems(count);
      const rowOffsets = items.map((_, index) => 4 + index * 72);
      const scrollHeight = 4 + count * 72;
      const dots = layoutApplicationListDots(
        items,
        rowOffsets,
        railHeight,
        scrollHeight
      );
      expect(dots.length).toBeGreaterThanOrEqual(1);
      expect(dots.length).toBeLessThanOrEqual(maxDots);
      expect(dots.length).toBeLessThanOrEqual(28);
      dots.forEach((dot, index) => {
        expect(Number.isFinite(dot.top)).toBe(true);
        expect(dot.top).toBeGreaterThanOrEqual(0);
        // The 24px hit area must stay inside the rail.
        expect(dot.top + 24).toBeLessThanOrEqual(railHeight + 1e-6);
        expect(dot.id).toBe(items[dot.startIndex].id);
        expect(dot.title).toBe(items[dot.startIndex].title);
        expect(dot.companyName).toBe(items[dot.startIndex].companyName);
        expect(dot.count).toBe(dot.endIndex - dot.startIndex + 1);
        if (index > 0) {
          expect(dot.top - dots[index - 1].top).toBeGreaterThanOrEqual(24 - 1e-6);
        }
      });
      const repeated = layoutApplicationListDots(
        items,
        rowOffsets,
        railHeight,
        scrollHeight
      );
      expect(repeated).toEqual(dots);
    }
  });

  it("clamps monotonic raw positions and falls back to index distribution without measurements", () => {
    const items = makeItems(100);
    const buckets = bucketApplicationListEntries(items, 10);
    const raw = applicationListRawDotTops(
      buckets,
      items.map(() => -50),
      680,
      7204
    );
    expect(raw).toHaveLength(10);
    raw.forEach((top) => {
      expect(top).toBeGreaterThanOrEqual(14);
      expect(top).toBeLessThanOrEqual(666);
    });
    for (let index = 1; index < raw.length; index += 1) {
      expect(raw[index]).toBeGreaterThanOrEqual(raw[index - 1]);
    }

    const fallbackDots = layoutApplicationListDots(items, null, 680, 0);
    expect(fallbackDots).toHaveLength(applicationListMaxDots(680));
    fallbackDots.forEach((dot, index) => {
      expect(dot.top + 24).toBeLessThanOrEqual(680 + 1e-6);
      if (index > 0) {
        expect(dot.top - fallbackDots[index - 1].top).toBeGreaterThanOrEqual(24 - 1e-6);
      }
    });
  });
});

describe("application list navigator active bucket selection", () => {
  it("maps the topmost visible application to the bucket containing it", () => {
    const items = makeItems(100);
    const dots = layoutApplicationListDots(
      items,
      items.map((_, index) => 4 + index * 72),
      680,
      7204
    );
    expect(dots).toHaveLength(applicationListMaxDots(680));
    expect(bucketIndexForApplication(dots, items, items[0].id)).toBe(0);
    expect(bucketIndexForApplication(dots, items, items[99].id)).toBe(dots.length - 1);

    for (const itemIndex of [0, 17, 50, 74, 99]) {
      const expected = dots.findIndex(
        (dot) => itemIndex >= dot.startIndex && itemIndex <= dot.endIndex
      );
      expect(bucketIndexForApplication(dots, items, items[itemIndex].id)).toBe(expected);
    }
    expect(bucketIndexForApplication(dots, items, null)).toBe(-1);
    expect(bucketIndexForApplication(dots, items, "missing")).toBe(-1);
    expect(bucketIndexForApplication([], items, items[0].id)).toBe(-1);
  });

  it("measures row elements/offsets and selects the topmost row relative to the list container", () => {
    const container = document.createElement("ul");
    document.body.append(container);
    const items = makeItems(10);
    const listTop = 100;
    let scrollTop = 0;
    vi.spyOn(container, "getBoundingClientRect").mockImplementation(() =>
      rect(listTop, 400)
    );
    Object.defineProperty(container, "scrollTop", {
      configurable: true,
      get: () => scrollTop,
      set: (value: number) => {
        scrollTop = value;
      },
    });
    const rows = items.map((item, index) => {
      const row = document.createElement("li");
      row.setAttribute("data-application-id", item.id);
      container.append(row);
      vi.spyOn(row, "getBoundingClientRect").mockImplementation(() =>
        rect(listTop + 4 + index * 72 - scrollTop, 72)
      );
      return row;
    });

    const found = applicationListRowElements(container, items);
    expect(found).toEqual(rows);
    expect(applicationListRowElements(container, [...items, {
      id: "missing",
      title: "Missing",
      companyName: "None",
    }]).at(-1)).toBeNull();

    const offsets = rowOffsetsFromContainer(container, items);
    expect(offsets[0]).toBeCloseTo(4, 6);
    expect(offsets[5]).toBeCloseTo(4 + 5 * 72, 6);
    const measured = measureApplicationListTargets(container, items);
    expect(measured.map((target) => target.id)).toEqual(items.map((item) => item.id));
    expect(measured[5].documentTop).toBeCloseTo(4 + 5 * 72, 6);

    expect(activeApplicationListItemId(container, items)).toBe("app-0");
    // Row 5 top sits at listTop + 4 after scrolling 5 * 72.
    scrollTop = 5 * 72;
    expect(activeApplicationListItemId(container, items)).toBe("app-5");
    // 21px less scroll puts row 5 top at listTop + 25, one past the +24 threshold.
    scrollTop = 5 * 72 - 21;
    expect(activeApplicationListItemId(container, items)).toBe("app-4");
  });
});

describe("application list navigator DOM cleanup", () => {
  it("returns null-safe measurements for detached containers", () => {
    const items = makeItems(3);
    expect(applicationListRowElements(null, items)).toEqual([null, null, null]);
    expect(rowOffsetsFromContainer(null, items)).toEqual([
      Number.NaN,
      Number.NaN,
      Number.NaN,
    ]);
    expect(measureApplicationListTargets(null, items)).toEqual([]);
    expect(activeApplicationListItemId(null, items)).toBeNull();
  });
});
