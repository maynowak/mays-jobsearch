import { useEffect, useRef, useState } from "react";
import type {
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
} from "react";
import { useLang, type Lang } from "../../i18n";
import type { CareerDashboardDrillDown } from "./careerDashboardTypes";
import type { CareerStatusKey } from "./careerDashboardStatus";

/**
 * JM-CAREER-DASHBOARD-ANALYTICS-01 (WG-C) — one accessible tooltip for every
 * dashboard element (KPI cards, donut segments, legend rows, timeline points,
 * bars, source rows and the compact rejection panel).
 *
 * Behaviour contract:
 * - hover and keyboard focus show the non-interactive tooltip (`role="tooltip"`),
 * - click / touch toggles an interactive pinned popup (`role="dialog"`) when
 *   the element has no drill-down,
 * - elements with a drill-down show it once and then hand over to the caller,
 * - the pinned popup has an explicit close button; Escape and clicks outside
 *   the popup/anchor also close it,
 * - the floating tooltip stays bound to its anchor and closes when the anchor
 *   is removed or leaves the usable viewport,
 * - placement is clamped in viewport coordinates and then translated into the
 *   fixed containing block of a glass ancestor (`backdrop-filter`/
 *   `transform`/…), so it never drifts off-screen on tablet widths,
 * - the tooltip is always in the DOM (`hidden` when inactive).
 */

export interface CareerTooltipRow {
  readonly label: string;
  readonly value: string;
}

export interface CareerTooltipModel {
  readonly title: string;
  /** Small chip in the tooltip head (owner color name or status id). */
  readonly chip: string;
  /** Status key used for the redundant legend dot (`data-status`). */
  readonly statusKey: CareerStatusKey | null;
  /** Exact count as text (never a re-calculated value). */
  readonly count: string;
  /** Exact share incl. its denominator as text. */
  readonly share: string;
  readonly rows: readonly CareerTooltipRow[];
  readonly foot: string;
}

export interface ActiveCareerTooltip {
  readonly model: CareerTooltipModel;
  readonly anchor: Element;
  readonly left: number;
  readonly top: number;
  readonly pinned: boolean;
}

export interface CareerTooltipController {
  readonly active: ActiveCareerTooltip | null;
  /** Show an unpinned tooltip (hover/focus). A pinned tooltip wins. */
  show: (model: CareerTooltipModel, anchor: Element) => void;
  /** Pointer left the element: only hides when nothing is pinned/focused. */
  hideFrom: (anchor: Element) => void;
  /** Blur: only hides when nothing is pinned. */
  hideOnBlur: (anchor: Element) => void;
  /** Click/touch without drill-down: pin or release. Returns the new state. */
  togglePin: (model: CareerTooltipModel, anchor: Element) => boolean;
  /** Escape / drill-down: always closes. */
  dismiss: () => void;
  /**
   * Focus the triggering anchor after closing a pinned dialog without letting
   * the anchor's onFocus handler reopen the hover tooltip.
   */
  focusWithoutShow: (anchor: Element) => void;
}

const TOOLTIP_ESTIMATE_WIDTH = 264;
const TOOLTIP_ESTIMATE_HEIGHT = 196;
const EDGE = 8;
// K05: after an explicit dismiss, the pointer is still resting over whatever
// now sits underneath the closed popup. Suppress hover/focus show() briefly so
// the browser's synthetic mouseenter cannot immediately reopen a tooltip.
// Implemented with a boolean + setTimeout (no Date.now math) so fake timers
// behave predictably in tests.
const SHOW_SUPPRESSION_MS = 300;
const TOOLTIP_AVOID_SELECTOR =
  ".career-dashboard__timeline-foot, .career-dashboard__data-quality";

interface TooltipRect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function overlapArea(a: TooltipRect, b: TooltipRect): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  if (width <= 0 || height <= 0) return 0;
  return width * height;
}

function anchorInUsableViewport(anchor: Element): boolean {
  if (!anchor || !anchor.isConnected) return false;
  if (typeof window === "undefined") return true;
  const rect = anchor.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  // Layout-less environments (jsdom default rect) deliver 0x0 rects; keep the
  // tooltip usable there unless the rect is explicitly outside the viewport.
  if (rect.width === 0 && rect.height === 0) {
    return rect.top >= 0 && rect.left >= 0 && rect.top <= viewportHeight && rect.left <= viewportWidth;
  }
  return rect.bottom > 0 && rect.top < viewportHeight && rect.right > 0 && rect.left < viewportWidth;
}

function anchorIsUsable(anchor: Element | null | undefined): anchor is HTMLElement {
  if (!anchor || !anchor.isConnected) return false;
  if (anchor.hasAttribute("disabled")) return false;
  if (anchor.getAttribute("aria-disabled") === "true") return false;
  if (anchor.getAttribute("aria-hidden") === "true") return false;
  if (typeof anchor.closest === "function" && anchor.closest("[hidden], [inert]")) return false;
  return typeof (anchor as HTMLElement).focus === "function";
}

function outsidePointerTargetOwnsFocus(target: Node): boolean {
  const element = target instanceof Element ? target : target.parentElement;
  if (!element || typeof element.closest !== "function") return false;
  const focusable = element.closest(
    'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"], [role="button"]',
  );
  if (!focusable) return false;
  if (focusable.hasAttribute("disabled") || focusable.getAttribute("aria-disabled") === "true") return false;
  if (typeof focusable.closest === "function" && focusable.closest("[hidden], [inert]")) return false;
  return true;
}

/**
 * Properties that turn an ancestor into the containing block of a
 * `position: fixed` descendant (CSS Transforms / Filters / Containment spec).
 * `will-change` only counts when it announces one of those properties —
 * `will-change: top` (navbar) does not create a containing block.
 */
const FIXED_CONTAINING_BLOCK_PROPERTIES = [
  "transform",
  "perspective",
  "filter",
  "backdrop-filter",
  "contain",
] as const;

const WILL_CHANGE_BLOCKING_TOKENS = ["transform", "perspective", "filter", "backdrop-filter"];

function createsFixedContainingBlock(element: Element): boolean {
  if (typeof window === "undefined" || typeof window.getComputedStyle !== "function") return false;
  let style: CSSStyleDeclaration;
  try {
    style = window.getComputedStyle(element);
  } catch {
    return false;
  }
  const read = (property: string): string => {
    const value = style.getPropertyValue(property);
    return typeof value === "string" ? value.trim().toLowerCase() : "";
  };
  for (const property of FIXED_CONTAINING_BLOCK_PROPERTIES) {
    const value = read(property);
    // "" (unsupported in the environment), "none", "auto" and "normal" are the
    // initial/non-blocking values.
    if (value && value !== "none" && value !== "auto" && value !== "normal") return true;
  }
  const willChange = read("will-change");
  if (willChange && willChange !== "auto" && willChange !== "normal") {
    if (WILL_CHANGE_BLOCKING_TOKENS.some((token) => willChange.split(/[\s,]+/).includes(token))) {
      return true;
    }
  }
  return false;
}

/**
 * Origin of the tooltip's fixed containing block, in viewport coordinates.
 *
 * JM-MOCEF-REAL-WORLD-ROUNDTRIP-01E: glass surfaces such as
 * `.applications-section` (`backdrop-filter: blur(14px)`) become the containing
 * block of the `position: fixed` tooltip, so a viewport-clamped `left/top` is
 * shifted by the block's own origin and lands off-screen on tablet widths
 * (768px: inline `left=496` rendered around `750`, right edge `1014 > 768`).
 *
 * The walk starts at the `.career-dashboard` root — not at the anchor: KPI
 * cards and chart panels between the anchor and that root are not on the
 * tooltip's ancestor path, while the tooltip shares every ancestor above the
 * root with the anchor. Without a `.career-dashboard` ancestor (jsdom harness,
 * other surfaces) or without a blocking ancestor the offset stays `{0, 0}` and
 * the previous behaviour is unchanged.
 */
function fixedContainingBlockOffset(anchor: Element): { left: number; top: number } {
  const zero = { left: 0, top: 0 };
  if (typeof anchor.closest !== "function") return zero;
  const root = anchor.closest(".career-dashboard");
  if (!root) return zero;
  let node: Element | null = root;
  while (node) {
    if (createsFixedContainingBlock(node)) {
      const rect = node.getBoundingClientRect();
      return { left: rect.left, top: rect.top };
    }
    node = node.parentElement;
  }
  return zero;
}

function place(anchor: Element): { left: number; top: number } {
  if (typeof window === "undefined") return { left: EDGE, top: EDGE };
  const rect = anchor.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(TOOLTIP_ESTIMATE_WIDTH, Math.max(0, viewportWidth - EDGE * 2));
  const height = TOOLTIP_ESTIMATE_HEIGHT;
  const maxLeft = Math.max(EDGE, viewportWidth - width - EDGE);
  const maxTop = Math.max(EDGE, viewportHeight - height - EDGE);
  const alignedLeft = clamp(rect.left, EDGE, maxLeft);
  const centeredTop = clamp(rect.top + (rect.height - height) / 2, EDGE, maxTop);
  const aboveTop = rect.top - height - EDGE;
  const belowTop = rect.bottom + EDGE;
  const inRejectionPanel =
    typeof anchor.closest === "function" && anchor.closest(".career-dashboard__rejection-panel") !== null;

  const rawCandidates: TooltipRect[] = inRejectionPanel
    ? [
        // Keep the compact rejection panel preference: above the anchor first.
        { left: alignedLeft, top: aboveTop, right: alignedLeft + width, bottom: aboveTop + height },
        {
          left: rect.left - width - EDGE,
          top: centeredTop,
          right: rect.left - EDGE,
          bottom: centeredTop + height,
        },
        {
          left: rect.right + EDGE,
          top: centeredTop,
          right: rect.right + EDGE + width,
          bottom: centeredTop + height,
        },
        { left: alignedLeft, top: belowTop, right: alignedLeft + width, bottom: belowTop + height },
      ]
    : [
        { left: alignedLeft, top: belowTop, right: alignedLeft + width, bottom: belowTop + height },
        { left: alignedLeft, top: aboveTop, right: alignedLeft + width, bottom: aboveTop + height },
        {
          left: rect.right + EDGE,
          top: centeredTop,
          right: rect.right + EDGE + width,
          bottom: centeredTop + height,
        },
        {
          left: rect.left - width - EDGE,
          top: centeredTop,
          right: rect.left - EDGE,
          bottom: centeredTop + height,
        },
      ];

  const candidates = rawCandidates.map((candidate) => {
    const left = clamp(candidate.left, EDGE, maxLeft);
    const top = clamp(candidate.top, EDGE, maxTop);
    return { left, top, right: left + width, bottom: top + height };
  });

  const forbidden: TooltipRect[] = [];
  if (typeof document !== "undefined") {
    for (const element of Array.from(document.querySelectorAll(TOOLTIP_AVOID_SELECTOR))) {
      const box = element.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) {
        forbidden.push({ left: box.left, top: box.top, right: box.right, bottom: box.bottom });
      }
    }
  }
  const anchorBox: TooltipRect = {
    left: rect.left,
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
  };

  let best = candidates[0];
  let bestAvoidOverlap = Number.POSITIVE_INFINITY;
  let bestAnchorOverlap = Number.POSITIVE_INFINITY;
  for (const candidate of candidates) {
    const avoidOverlap = forbidden.reduce((sum, box) => sum + overlapArea(candidate, box), 0);
    const anchorOverlap = overlapArea(candidate, anchorBox);
    if (
      avoidOverlap < bestAvoidOverlap ||
      (avoidOverlap === bestAvoidOverlap && anchorOverlap < bestAnchorOverlap)
    ) {
      best = candidate;
      bestAvoidOverlap = avoidOverlap;
      bestAnchorOverlap = anchorOverlap;
    }
  }
  // JM-MOCEF-REAL-WORLD-ROUNDTRIP-01E: `best` is clamped in viewport
  // coordinates; a backdrop-filter/transform ancestor further down makes the
  // browser interpret those numbers in its own space, so translate them.
  const offset = fixedContainingBlockOffset(anchor);
  return { left: best.left - offset.left, top: best.top - offset.top };
}

export function useCareerTooltip(): CareerTooltipController {
  const [active, setActive] = useState<ActiveCareerTooltip | null>(null);
  const suppressShowRef = useRef(false);
  const suppressFocusShowRef = useRef(false);
  const suppressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSuppressionTimer = (): void => {
    if (suppressTimerRef.current !== null) {
      clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = null;
    }
  };

  const suppressShow = (): void => {
    suppressShowRef.current = true;
    clearSuppressionTimer();
    suppressTimerRef.current = setTimeout(() => {
      suppressShowRef.current = false;
      suppressTimerRef.current = null;
    }, SHOW_SUPPRESSION_MS);
  };

  // Never leave a timer behind when the dashboard unmounts.
  useEffect(() => {
    return () => {
      clearSuppressionTimer();
    };
  }, []);

  // K04: keep the active popup bound to its anchor. Scroll (including nested
  // scroll containers via capture), viewport resizes, visualViewport changes,
  // anchor resizes/intersection changes and DOM removals recompute placement
  // or dismiss the popup so it can never become an orphan.
  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    const anchor = active.anchor;
    const update = (): void => {
      if (!anchorInUsableViewport(anchor)) {
        setActive((current) => (current && current.anchor === anchor ? null : current));
        return;
      }
      const next = place(anchor);
      setActive((current) => {
        if (!current || current.anchor !== anchor) return current;
        if (current.left === next.left && current.top === next.top) return current;
        return { ...current, left: next.left, top: next.top };
      });
    };

    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    const visualViewport = window.visualViewport;
    visualViewport?.addEventListener("resize", update);
    visualViewport?.addEventListener("scroll", update);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(update);
      resizeObserver.observe(anchor);
    }
    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(() => update(), {
        rootMargin: `${EDGE}px`,
      });
      intersectionObserver.observe(anchor);
    }
    let mutationObserver: MutationObserver | null = null;
    if (typeof MutationObserver !== "undefined" && document.body) {
      mutationObserver = new MutationObserver(update);
      mutationObserver.observe(document.body, { childList: true, subtree: true });
    }

    update();

    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      visualViewport?.removeEventListener("resize", update);
      visualViewport?.removeEventListener("scroll", update);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [active]);

  const show = (model: CareerTooltipModel, anchor: Element): void => {
    if (suppressShowRef.current || suppressFocusShowRef.current) return;
    if (active?.pinned) return;
    if (active && active.anchor === anchor && active.model === model) return;
    setActive({ model, anchor, ...place(anchor), pinned: false });
  };

  const hideFrom = (anchor: Element): void => {
    if (!active || active.pinned) return;
    if (typeof document !== "undefined" && document.activeElement === anchor) return;
    setActive(null);
  };

  const hideOnBlur = (anchor: Element): void => {
    if (!active || active.pinned) return;
    if (active.anchor !== anchor) return;
    setActive(null);
  };

  const togglePin = (model: CareerTooltipModel, anchor: Element): boolean => {
    // An explicit click/tap is intentional, so it may bypass a pending
    // post-dismiss suppression window.
    suppressShowRef.current = false;
    clearSuppressionTimer();
    if (active?.pinned && active.anchor === anchor) {
      setActive(null);
      return false;
    }
    setActive({ model, anchor, ...place(anchor), pinned: true });
    return true;
  };

  const dismiss = (): void => {
    if (!active) return;
    suppressShow();
    setActive(null);
  };

  const focusWithoutShow = (anchor: Element): void => {
    if (!anchorIsUsable(anchor)) return;
    suppressFocusShowRef.current = true;
    try {
      anchor.focus({ preventScroll: true });
    } finally {
      suppressFocusShowRef.current = false;
    }
  };

  return { active, show, hideFrom, hideOnBlur, togglePin, dismiss, focusWithoutShow };
}

/** Handlers shared by every interactive chart element. */
export interface CareerChartInteractions {
  enter: (model: CareerTooltipModel, event: ReactMouseEvent<Element>) => void;
  leave: (event: ReactMouseEvent<Element>) => void;
  focus: (model: CareerTooltipModel, event: ReactFocusEvent<Element>) => void;
  blur: (event: ReactFocusEvent<Element>) => void;
  /** Click / tap: pins the tooltip, and drills when a target exists. */
  activate: (
    model: CareerTooltipModel,
    drill: CareerDashboardDrillDown | undefined,
    event: ReactMouseEvent<Element>,
  ) => void;
  /** Enter / Space on a focusable element: same as activate. */
  keyActivate: (
    model: CareerTooltipModel,
    drill: CareerDashboardDrillDown | undefined,
    event: ReactKeyboardEvent<Element>,
  ) => void;
  /** Escape anywhere inside the dashboard. */
  escape: (event: ReactKeyboardEvent<Element>) => void;
}

export function useCareerChartInteractions(
  controller: CareerTooltipController,
  onDrillDown?: (target: CareerDashboardDrillDown) => void,
): CareerChartInteractions {
  const activate = (
    model: CareerTooltipModel,
    drill: CareerDashboardDrillDown | undefined,
    anchor: Element,
  ): void => {
    if (drill) {
      // Show once, then hand the user over to the existing applications list.
      controller.show(model, anchor);
      onDrillDown?.(drill);
      return;
    }
    controller.togglePin(model, anchor);
  };

  return {
    enter: (model, event) => controller.show(model, event.currentTarget),
    leave: (event) => controller.hideFrom(event.currentTarget),
    focus: (model, event) => controller.show(model, event.currentTarget),
    blur: (event) => controller.hideOnBlur(event.currentTarget),
    activate: (model, drill, event) => activate(model, drill, event.currentTarget),
    keyActivate: (model, drill, event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      activate(model, drill, event.currentTarget);
    },
    escape: (event) => {
      if (event.key !== "Escape") return;
      controller.dismiss();
    },
  };
}

interface CareerFloatingTooltipProps {
  readonly controller: CareerTooltipController;
}

/**
 * Single floating tooltip for the whole dashboard. `position: fixed` keeps it
 * readable above charts; the anchor rect is resolved when it is shown.
 */
export function CareerFloatingTooltip({ controller }: CareerFloatingTooltipProps) {
  const { lang } = useLang();
  const active = controller.active;
  const tooltipRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousPinnedRef = useRef<{ pinned: boolean; anchor: Element | null }>({
    pinned: false,
    anchor: null,
  });
  const skipRestoreOnCloseRef = useRef(false);
  const controllerRef = useRef(controller);
  controllerRef.current = controller;
  const pinned = Boolean(active?.pinned);
  const closeLabel = lang === "de" ? "Popup schließen" : "Close popup";

  // Focus management: a pinned dialog moves focus to its close button, and
  // closing it restores focus to the triggering anchor when focus was inside
  // the popup or lost to document.body — never stealing focus from an
  // unrelated outside target that now owns focus.
  useEffect(() => {
    const previous = previousPinnedRef.current;
    const isPinned = Boolean(active?.pinned);
    const currentAnchor = active?.anchor ?? null;
    previousPinnedRef.current = { pinned: isPinned, anchor: currentAnchor };

    if (isPinned && (!previous.pinned || previous.anchor !== currentAnchor)) {
      skipRestoreOnCloseRef.current = false;
      closeButtonRef.current?.focus({ preventScroll: true });
      return;
    }

    if (previous.pinned && !isPinned) {
      const skipRestore = skipRestoreOnCloseRef.current;
      skipRestoreOnCloseRef.current = false;
      if (skipRestore) return;
      const anchor = previous.anchor;
      if (!anchorIsUsable(anchor)) return;
      const activeElement = typeof document !== "undefined" ? document.activeElement : null;
      const tooltip = tooltipRef.current;
      const focusInsideTooltip = Boolean(
        tooltip && activeElement && tooltip.contains(activeElement),
      );
      const focusLostToBody =
        !activeElement ||
        !activeElement.isConnected ||
        activeElement === document.body ||
        activeElement === document.documentElement;
      if (focusInsideTooltip || focusLostToBody) {
        controller.focusWithoutShow(anchor);
      }
    }
  }, [active, controller]);

  // Unmount cleanup: if the pinned tooltip disappears while its close button
  // still owns focus (or focus fell back to body) and the anchor survives,
  // return focus to the anchor; otherwise do nothing.
  useEffect(() => {
    return () => {
      const last = previousPinnedRef.current;
      if (!last.pinned || !anchorIsUsable(last.anchor)) return;
      const activeElement = typeof document !== "undefined" ? document.activeElement : null;
      const tooltip = tooltipRef.current;
      const focusInsideTooltip = Boolean(
        tooltip && activeElement && tooltip.contains(activeElement),
      );
      const focusLostToBody =
        !activeElement ||
        !activeElement.isConnected ||
        activeElement === document.body ||
        activeElement === document.documentElement;
      if (focusInsideTooltip || focusLostToBody) {
        controllerRef.current.focusWithoutShow(last.anchor);
      }
    };
  }, []);

  // Escape closes the tooltip even when focus is outside the dashboard root
  // (e.g. after a mouse/touch click pinned it).
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        skipRestoreOnCloseRef.current = false;
        controller.dismiss();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active, controller]);

  // K05: clicking/tapping outside a pinned popup closes it. Clicks inside the
  // popup (including the close button) and on the active anchor itself are
  // ignored here; the anchor click handler toggles/unpins the popup.
  useEffect(() => {
    if (!active || !active.pinned) return;
    const onPointerDown = (event: Event): void => {
      const target = event.target as Node | null;
      if (!target) return;
      const tooltip = tooltipRef.current;
      if (tooltip && tooltip.contains(target)) return;
      const anchor = active.anchor;
      if (anchor === target || (typeof anchor.contains === "function" && anchor.contains(target))) return;
      skipRestoreOnCloseRef.current = outsidePointerTargetOwnsFocus(target);
      controller.dismiss();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [active, controller]);

  return (
    <div
      ref={tooltipRef}
      className={`career-dashboard__tooltip career-dashboard__tooltip--floating${
        pinned ? " career-dashboard__tooltip--pinned" : ""
      }`}
      role={pinned ? "dialog" : "tooltip"}
      aria-label={pinned && active ? active.model.title : undefined}
      aria-live={pinned ? undefined : "polite"}
      hidden={!active}
      style={active ? { left: active.left, top: active.top } : undefined}
    >
      {active ? (
        <>
          {pinned ? (
            <button
              ref={closeButtonRef}
              type="button"
              className="career-dashboard__tooltip-close"
              aria-label={closeLabel}
              onClick={() => {
                skipRestoreOnCloseRef.current = false;
                controller.dismiss();
              }}
            >
              <span aria-hidden="true">×</span>
            </button>
          ) : null}
          <div className="career-dashboard__tip-head">
            {active.model.statusKey ? (
              <span
                className="career-dashboard__legend-dot"
                data-status={active.model.statusKey}
                aria-hidden="true"
              />
            ) : null}
            <strong>{active.model.title}</strong>
            {active.model.chip ? <span className="career-dashboard__tip-status">{active.model.chip}</span> : null}
          </div>
          <div className="career-dashboard__tip-main">
            <strong>{active.model.count}</strong>
            <span>{active.model.share}</span>
          </div>
          <div className="career-dashboard__tip-grid">
            {active.model.rows.map((row) => (
              <span key={row.label}>
                {row.label} <b>{row.value}</b>
              </span>
            ))}
          </div>
          <div className="career-dashboard__tip-foot">{active.model.foot}</div>
        </>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Shared, honest value formatting (never invents a number).                  */
/* -------------------------------------------------------------------------- */

export function formatShare(share: number | null, lang: Lang, naLabel: string): string {
  if (share === null) return naLabel;
  const percent = share * 100;
  const digits = lang === "de" ? percent.toFixed(1).replace(".", ",") : percent.toFixed(1);
  return lang === "de" ? `${digits} %` : `${digits}%`;
}

export function formatCount(count: number): string {
  return String(count);
}
