import { useEffect, useState } from "react";
import type {
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
} from "react";
import type { Lang } from "../../i18n";
import type { CareerDashboardDrillDown } from "./careerDashboardTypes";
import type { CareerStatusKey } from "./careerDashboardStatus";

/**
 * JM-CAREER-DASHBOARD-ANALYTICS-01 (WG-C) — one accessible tooltip for every
 * dashboard element (KPI cards, donut segments, legend rows, timeline points,
 * bars, source rows and the compact rejection panel).
 *
 * Behaviour contract:
 * - hover and keyboard focus show the tooltip,
 * - click / touch toggles it (pinned) when the element has no drill-down,
 * - elements with a drill-down show it once and then hand over to the caller,
 * - Escape always closes it,
 * - the tooltip is always in the DOM (`hidden` when inactive) and announces
 *   itself with `role="tooltip"` + `aria-live="polite"`.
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
}

const TOOLTIP_MAX_WIDTH = 280;
const TOOLTIP_ESTIMATE_HEIGHT = 196;
const EDGE = 8;

function place(anchor: Element): { left: number; top: number } {
  if (typeof window === "undefined") return { left: EDGE, top: EDGE };
  const rect = anchor.getBoundingClientRect();
  const maxLeft = Math.max(EDGE, window.innerWidth - TOOLTIP_MAX_WIDTH - EDGE);
  const left = Math.min(Math.max(EDGE, rect.left), maxLeft);
  const below = rect.bottom + EDGE;
  const above = rect.top - TOOLTIP_ESTIMATE_HEIGHT - EDGE;
  const fitsBelow = below + TOOLTIP_ESTIMATE_HEIGHT <= window.innerHeight - EDGE;
  const inRejectionPanel =
    typeof anchor.closest === "function" && anchor.closest(".career-dashboard__rejection-panel") !== null;
  if (inRejectionPanel && above >= EDGE) {
    return { left, top: above };
  }
  const top = fitsBelow || above < EDGE ? below : above;
  return { left, top: Math.max(EDGE, top) };
}

export function useCareerTooltip(): CareerTooltipController {
  const [active, setActive] = useState<ActiveCareerTooltip | null>(null);

  const show = (model: CareerTooltipModel, anchor: Element): void => {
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
    if (active?.pinned && active.anchor === anchor) {
      setActive(null);
      return false;
    }
    setActive({ model, anchor, ...place(anchor), pinned: true });
    return true;
  };

  const dismiss = (): void => {
    if (!active) return;
    setActive(null);
  };

  return { active, show, hideFrom, hideOnBlur, togglePin, dismiss };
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
  const active = controller.active;

  // Escape closes the tooltip even when focus is outside the dashboard root
  // (e.g. after a mouse/touch click pinned it).
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") controller.dismiss();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active, controller]);

  return (
    <div
      className="career-dashboard__tooltip career-dashboard__tooltip--floating"
      role="tooltip"
      aria-live="polite"
      hidden={!active}
      style={active ? { left: active.left, top: active.top } : undefined}
    >
      {active ? (
        <>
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
