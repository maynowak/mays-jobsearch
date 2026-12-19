import {
  activeNavigatorTargetId,
  layoutRadarLabels,
  type MeasuredNavigatorTarget,
} from "./radarNavigator";

export interface ApplicationListEntry {
  id: string;
  title: string;
  companyName: string;
}

export interface ApplicationListBucket {
  index: number;
  startIndex: number;
  endIndex: number;
  count: number;
  /** Anchor application of the bucket (the first contiguous item). */
  id: string;
  title: string;
  companyName: string;
}

export interface ApplicationListDot extends ApplicationListBucket {
  /** Top position of the 24px dot button inside the navigation rail. */
  top: number;
}

export const APPLICATION_LIST_RAIL_PADDING = 14;
export const APPLICATION_LIST_MIN_GAP = 24;
export const APPLICATION_LIST_FALLBACK_HEIGHT = 680;

export function applicationListRailHeight(measuredHeight: number | null | undefined): number {
  if (
    typeof measuredHeight === "number" &&
    Number.isFinite(measuredHeight) &&
    measuredHeight > 0
  ) {
    return measuredHeight;
  }
  return APPLICATION_LIST_FALLBACK_HEIGHT;
}

function normalizedMinGap(minGap: number | undefined): number {
  if (typeof minGap !== "number" || !Number.isFinite(minGap)) {
    return APPLICATION_LIST_MIN_GAP;
  }
  // The dot button is 24px tall; positions closer than that would overlap
  // hit targets even if a caller passes a smaller gap.
  return Math.max(APPLICATION_LIST_MIN_GAP, minGap);
}

export function applicationListMaxDots(
  railHeight: number,
  minGap = APPLICATION_LIST_MIN_GAP
): number {
  const height = applicationListRailHeight(railHeight);
  const gap = normalizedMinGap(minGap);
  return Math.max(
    1,
    Math.floor((height - APPLICATION_LIST_RAIL_PADDING * 2) / gap)
  );
}

export function bucketApplicationListEntries<T extends ApplicationListEntry>(
  items: readonly T[],
  maxDots: number
): ApplicationListBucket[] {
  if (items.length === 0) return [];
  const limit = Number.isFinite(maxDots) && maxDots >= 1 ? Math.floor(maxDots) : 1;
  const buckets: ApplicationListBucket[] = [];
  if (items.length <= limit) {
    items.forEach((item, index) => {
      buckets.push({
        index,
        startIndex: index,
        endIndex: index,
        count: 1,
        id: item.id,
        title: item.title,
        companyName: item.companyName,
      });
    });
    return buckets;
  }
  for (let index = 0; index < limit; index += 1) {
    const startIndex = Math.floor((index * items.length) / limit);
    const endIndex = Math.floor(((index + 1) * items.length) / limit) - 1;
    const item = items[startIndex];
    buckets.push({
      index,
      startIndex,
      endIndex,
      count: endIndex - startIndex + 1,
      id: item.id,
      title: item.title,
      companyName: item.companyName,
    });
  }
  return buckets;
}

/**
 * Maps bucket anchors into the rail's usable vertical range. The result is
 * monotonic and still unspaced; `layoutRadarLabels` spreads it to guarantee
 * non-overlapping hit targets.
 */
export function applicationListRawDotTops(
  buckets: readonly ApplicationListBucket[],
  rowOffsets: readonly number[] | null | undefined,
  railHeight: number,
  scrollHeight: number
): number[] {
  if (buckets.length === 0) return [];
  const height = applicationListRailHeight(railHeight);
  const padding = Math.min(APPLICATION_LIST_RAIL_PADDING, Math.max(0, height / 2));
  const usable = Math.max(0, height - padding * 2);
  const totalItems = buckets[buckets.length - 1].endIndex + 1;
  const measured = rowOffsets ?? [];
  const finiteOffsets = measured.filter(
    (value) => typeof value === "number" && Number.isFinite(value)
  );
  const knownScrollHeight =
    typeof scrollHeight === "number" &&
    Number.isFinite(scrollHeight) &&
    scrollHeight > 0
      ? scrollHeight
      : null;
  const contentSpan =
    knownScrollHeight ??
    (finiteOffsets.length > 0 ? Math.max(1, Math.max(...finiteOffsets) + 1) : null);
  let previous = padding;
  const raw: number[] = [];
  for (const bucket of buckets) {
    const offset = measured[bucket.startIndex];
    let relative: number;
    if (
      typeof offset === "number" &&
      Number.isFinite(offset) &&
      contentSpan !== null &&
      contentSpan > 0
    ) {
      relative = offset / contentSpan;
    } else {
      relative = totalItems > 1 ? bucket.startIndex / (totalItems - 1) : 0;
    }
    const clampedRelative = Math.max(0, Math.min(1, relative));
    const mapped = padding + clampedRelative * usable;
    const monotonic = Math.max(previous, mapped);
    const bounded = Math.max(padding, Math.min(height - padding, monotonic));
    raw.push(bounded);
    previous = bounded;
  }
  return raw;
}

export function layoutApplicationListDots<T extends ApplicationListEntry>(
  items: readonly T[],
  rowOffsets: readonly number[] | null | undefined,
  railHeight: number,
  scrollHeight: number,
  minGap = APPLICATION_LIST_MIN_GAP
): ApplicationListDot[] {
  if (items.length === 0) return [];
  const height = applicationListRailHeight(railHeight);
  const gap = normalizedMinGap(minGap);
  const maxDots = applicationListMaxDots(height, gap);
  const buckets = bucketApplicationListEntries(items, maxDots);
  const rawTops = applicationListRawDotTops(buckets, rowOffsets, height, scrollHeight);
  const layoutTops = layoutRadarLabels(rawTops, height, gap);
  return buckets.map((bucket, index) => ({
    ...bucket,
    top: layoutTops[index] ?? 0,
  }));
}

export function applicationListRowElements<T extends ApplicationListEntry>(
  container: HTMLElement | null,
  items: readonly T[]
): Array<HTMLElement | null> {
  if (!container) return items.map(() => null);
  const rowsById = new Map<string, HTMLElement>();
  const rows = container.querySelectorAll<HTMLElement>("[data-application-id]");
  rows.forEach((row) => {
    const id = row.getAttribute("data-application-id");
    if (id && !rowsById.has(id)) rowsById.set(id, row);
  });
  return items.map((item) => rowsById.get(item.id) ?? null);
}

export function rowOffsetsFromContainer<T extends ApplicationListEntry>(
  container: HTMLElement | null,
  items: readonly T[]
): number[] {
  if (!container) return items.map(() => Number.NaN);
  const rows = applicationListRowElements(container, items);
  const containerRect = container.getBoundingClientRect();
  const scrollTop = Number.isFinite(container.scrollTop) ? container.scrollTop : 0;
  return rows.map((row) => {
    if (!row) return Number.NaN;
    const rowRect = row.getBoundingClientRect();
    return rowRect.top - containerRect.top + scrollTop;
  });
}

export function measureApplicationListTargets<T extends ApplicationListEntry>(
  container: HTMLElement | null,
  items: readonly T[]
): MeasuredNavigatorTarget[] {
  if (!container) return [];
  const rows = applicationListRowElements(container, items);
  const containerRect = container.getBoundingClientRect();
  const scrollTop = Number.isFinite(container.scrollTop) ? container.scrollTop : 0;
  const measured: MeasuredNavigatorTarget[] = [];
  items.forEach((item, index) => {
    const element = rows[index];
    if (!element) return;
    const rowRect = element.getBoundingClientRect();
    const offset = rowRect.top - containerRect.top + scrollTop;
    const documentTop = Number.isFinite(offset) ? offset : index;
    measured.push({
      id: item.id,
      title: item.title,
      element,
      top: documentTop,
      documentTop,
    });
  });
  return measured.sort((left, right) => left.documentTop - right.documentTop);
}

/**
 * Topmost visible application relative to the list container itself, using the
 * shared Jobsearch navigator active-target rule.
 */
export function activeApplicationListItemId<T extends ApplicationListEntry>(
  container: HTMLElement | null,
  items: readonly T[]
): string | null {
  if (!container) return null;
  const measured = measureApplicationListTargets(container, items);
  if (measured.length === 0) return null;
  return activeNavigatorTargetId(measured, 0, container.getBoundingClientRect().top);
}

export function bucketIndexForApplication<T extends ApplicationListEntry>(
  dots: readonly ApplicationListBucket[],
  items: readonly T[],
  activeItemId: string | null
): number {
  if (dots.length === 0 || !activeItemId) return -1;
  const itemIndex = items.findIndex((item) => item.id === activeItemId);
  if (itemIndex < 0) return -1;
  return dots.findIndex(
    (dot) => itemIndex >= dot.startIndex && itemIndex <= dot.endIndex
  );
}
