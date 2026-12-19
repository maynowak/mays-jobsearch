import { useId } from "react";
import type { ReactNode } from "react";
import type { Lang } from "../../i18n";
import type { ApplicationStatus } from "../../lib/applications/contractTypes";
import type { CareerDashboardChartData } from "../../lib/career/dashboardAnalytics";
import { careerStatusLabel, careerStatusMeta } from "./careerDashboardStatus";
import type { CareerChartInteractions, CareerTooltipModel } from "./CareerTooltip";
import { formatCount, formatShare } from "./CareerTooltip";
import type { CareerDashboardDrillDown } from "./careerDashboardTypes";

export interface StatusDonutProps {
  readonly distribution: CareerDashboardChartData["statusDistribution"];
  /** Denominator of every share (filtered applications). */
  readonly total: number;
  readonly lang: Lang;
  readonly centerLabel: string;
  readonly centerNote: string;
  readonly emptyLabel: string;
  /** Rejected note rendered under the legend (exact counts only). */
  readonly note: ReactNode;
  readonly naLabel: string;
  readonly tooltipFor: (
    status: ApplicationStatus,
    count: number,
    share: number | null,
  ) => CareerTooltipModel;
  readonly interactions: CareerChartInteractions;
}

const CX = 130;
const CY = 130;
const RADIUS = 82;
const STROKE = 29;

/** Approved identity gradients (owner palette, identical in all four themes). */
const GOLD_STOPS = ["#fff7d0", "#f1d36a", "#c9992a", "#fff0a9", "#8b6316"];
const COPPER_STOPS = ["#dca776", "#b46a38", "#7b431f", "#c88552"];

function gradientStops(stops: readonly string[]): ReactNode[] {
  return stops.map((color, index) => (
    <stop
      key={`${color}-${index}`}
      offset={`${Math.round((index / (stops.length - 1)) * 100)}%`}
      style={{ stopColor: color }}
    />
  ));
}

/**
 * Orthographic status donut: every segment is an exact `pathLength=100`
 * dash proportion of the filtered total, so no arc can be distorted by a
 * perspective transform. Offer keeps the metallic gold gradient, rejections
 * the copper gradient, all other segments use the exact theme owner colors.
 */
export default function StatusDonut({
  distribution,
  total,
  lang,
  centerLabel,
  centerNote,
  emptyLabel,
  note,
  naLabel,
  tooltipFor,
  interactions,
}: StatusDonutProps) {
  const rawId = useId();
  const instanceId = rawId.replace(/[^a-zA-Z0-9-]/g, "");
  const goldId = `cd-gold-${instanceId}`;
  const copperId = `cd-copper-${instanceId}`;

  const ariaSummary =
    total === 0
      ? emptyLabel
      : distribution
          .map((entry) => `${careerStatusLabel(careerStatusMeta(entry.status), lang)}: ${entry.count}`)
          .join(", ");

  let cumulative = 0;
  const segments = distribution
    .filter((entry) => entry.count > 0)
    .map((entry) => {
      const meta = careerStatusMeta(entry.status);
      const percent = (entry.count / total) * 100;
      const offset = -cumulative;
      cumulative += percent;
      const model = tooltipFor(entry.status, entry.count, entry.share);
      const drill: CareerDashboardDrillDown = {
        kind: "status",
        status: entry.status,
        label: careerStatusLabel(meta, lang),
      };
      const label = `${careerStatusLabel(meta, lang)}: ${entry.count} · ${formatShare(entry.share, lang, naLabel)}`;
      return (
        <circle
          key={entry.status}
          className="career-dashboard__donut-seg"
          cx={CX}
          cy={CY}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="butt"
          pathLength={100}
          strokeDasharray={`${percent} ${100 - percent}`}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${CX} ${CY})`}
          style={{
            stroke:
              entry.status === "offer"
                ? `url(#${goldId})`
                : entry.status === "rejected"
                  ? `url(#${copperId})`
                  : `var(--cd-status-${meta.key})`,
          }}
          tabIndex={0}
          role="button"
          aria-label={label}
          onMouseEnter={(event) => interactions.enter(model, event)}
          onMouseLeave={(event) => interactions.leave(event)}
          onFocus={(event) => interactions.focus(model, event)}
          onBlur={(event) => interactions.blur(event)}
          onClick={(event) => interactions.activate(model, drill, event)}
          onKeyDown={(event) => {
            interactions.keyActivate(model, drill, event);
            interactions.escape(event);
          }}
        />
      );
    });

  return (
    <div className="career-dashboard__donut-layout">
      <div className="career-dashboard__donut-stage">
        {total === 0 ? (
          <div className="career-dashboard__empty">{emptyLabel}</div>
        ) : (
          <>
            <svg
              className="career-dashboard__donut-svg"
              viewBox="0 0 260 260"
              role="group"
              aria-label={ariaSummary}
            >
              <defs>
                <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
                  {gradientStops(GOLD_STOPS)}
                </linearGradient>
                <linearGradient id={copperId} x1="0%" y1="0%" x2="100%" y2="100%">
                  {gradientStops(COPPER_STOPS)}
                </linearGradient>
              </defs>
              {/* Decorative orthographic rims (no perspective transform). */}
              <circle
                cx={CX}
                cy={CY}
                r={103}
                fill="none"
                style={{ stroke: "var(--cd-panel-border)" }}
                strokeWidth={1.2}
                opacity={0.6}
              />
              <circle
                cx={CX}
                cy={CY}
                r={60}
                fill="rgba(255,255,255,0.035)"
                style={{ stroke: "var(--cd-panel-border)" }}
                strokeWidth={1}
                opacity={0.65}
              />
              <circle
                cx={CX}
                cy={CY}
                r={RADIUS}
                fill="none"
                style={{ stroke: "rgba(255,255,255,0.13)" }}
                strokeWidth={29}
              />
              {segments}
              <circle
                cx={CX}
                cy={CY}
                r={RADIUS}
                fill="none"
                style={{ stroke: "rgba(255,255,255,0.35)" }}
                strokeWidth={3.2}
                opacity={0.35}
                pointerEvents="none"
              />
            </svg>
            <div className="career-dashboard__donut-center">
              <strong>{formatCount(total)}</strong>
              <span>{centerLabel}</span>
              <small>{centerNote}</small>
            </div>
          </>
        )}
      </div>
      <div className="career-dashboard__donut-side">
        <div className="career-dashboard__legend-list">
          {distribution.map((entry) => {
            const meta = careerStatusMeta(entry.status);
            const model = tooltipFor(entry.status, entry.count, entry.share);
            const drill: CareerDashboardDrillDown = {
              kind: "status",
              status: entry.status,
              label: careerStatusLabel(meta, lang),
            };
            const label = careerStatusLabel(meta, lang);
            return (
              <div
                key={entry.status}
                className="career-dashboard__legend-row"
                role="button"
                tabIndex={0}
                aria-label={`${label}: ${entry.count} · ${formatShare(entry.share, lang, naLabel)}`}
                onMouseEnter={(event) => interactions.enter(model, event)}
                onMouseLeave={(event) => interactions.leave(event)}
                onFocus={(event) => interactions.focus(model, event)}
                onBlur={(event) => interactions.blur(event)}
                onClick={(event) => interactions.activate(model, drill, event)}
                onKeyDown={(event) => {
                  interactions.keyActivate(model, drill, event);
                  interactions.escape(event);
                }}
              >
                <span
                  className="career-dashboard__legend-color"
                  data-status={meta.key}
                  aria-hidden="true"
                />
                <span className="career-dashboard__legend-label">{label}</span>
                <span className="career-dashboard__legend-count">{formatCount(entry.count)}</span>
                <span className="career-dashboard__legend-pct">
                  {formatShare(entry.share, lang, naLabel)}
                </span>
              </div>
            );
          })}
        </div>
        {note}
      </div>
    </div>
  );
}


