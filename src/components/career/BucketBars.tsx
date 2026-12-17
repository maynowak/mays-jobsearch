import { useId, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import type { Lang } from "../../i18n";
import type {
  CareerDashboardBucket,
  CareerDashboardTimelineDatum,
} from "../../lib/career/dashboardAnalytics";
import { formatBucketAxisLabel, formatBucketFullLabel } from "./careerDashboardBuckets";
import type { CareerChartInteractions, CareerTooltipModel } from "./CareerTooltip";

export interface BucketBarsCopy {
  readonly empty: string;
  readonly unit: string;
  readonly totalLabel: string;
}

export interface BucketBarsProps {
  readonly timeline: readonly CareerDashboardTimelineDatum[];
  readonly bucket: CareerDashboardBucket;
  readonly lang: Lang;
  readonly copy: BucketBarsCopy;
  readonly tooltipFor: (datum: CareerDashboardTimelineDatum) => CareerTooltipModel;
  readonly interactions: CareerChartInteractions;
}

const WIDTH = 420;
const HEIGHT = 142;
const LEFT = 25;
const RIGHT = 404;
const TOP = 20;
const BOTTOM = 107;
const LABEL_Y = 128;
const MIN_SLOT_FOR_VALUE_LABELS = 24;
const MIN_CHART_WIDTH = 326;
const MIN_WIDTH_PER_BUCKET = 27;
const MIN_HIT_WIDTH = 28;

function focusBar(container: SVGSVGElement | null, index: number): void {
  const element = container?.querySelector<SVGGElement>(`[data-bar-index="${index}"]`);
  if (element && typeof element.focus === "function") element.focus();
}

/** Quantity bars: every height is linear in the exact bucket count. */
export default function BucketBars({
  timeline,
  bucket,
  lang,
  copy,
  tooltipFor,
  interactions,
}: BucketBarsProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const gradientId = `cd-bar-gradient-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;

  if (timeline.length === 0) {
    return <div className="career-dashboard__empty">{copy.empty}</div>;
  }

  const count = timeline.length;
  const chartMinWidth = Math.max(MIN_CHART_WIDTH, count * MIN_WIDTH_PER_BUCKET);
  const effectiveActive = Math.min(activeIndex, count - 1);
  const max = Math.max(...timeline.map((datum) => datum.applications), 1);
  const available = RIGHT - LEFT;
  const slot = available / count;
  const hitWidth = Math.max(slot, MIN_HIT_WIDTH);
  const barWidth = Math.max(2, Math.min(36, slot - 6));
  const showValueLabels = slot >= MIN_SLOT_FOR_VALUE_LABELS;
  const labelStep = Math.max(1, Math.ceil(count / 5));
  const ticks = [...new Set([0, Math.ceil(max / 2), max])];
  const total = timeline.reduce((sum, datum) => sum + datum.applications, 0);
  const summary =
    `${copy.totalLabel} ${total} ${copy.unit}: ` +
    timeline
      .map((datum) => `${formatBucketFullLabel(datum.key, bucket, lang)}: ${datum.applications}`)
      .join(", ");

  const onBarKeyDown = (event: ReactKeyboardEvent<SVGGElement>, index: number): void => {
    let next: number | null = null;
    if (event.key === "ArrowRight") next = Math.min(index + 1, count - 1);
    else if (event.key === "ArrowLeft") next = Math.max(index - 1, 0);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;
    if (next !== null) {
      event.preventDefault();
      setActiveIndex(next);
      focusBar(svgRef.current, next);
      return;
    }
    interactions.keyActivate(tooltipFor(timeline[index]), undefined, event);
    interactions.escape(event);
  };

  return (
    <div className="career-dashboard__chart-scroll">
      <svg
        ref={svgRef}
        className="career-dashboard__bars-chart"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="group"
        aria-label={summary}
        style={{ minWidth: `${chartMinWidth}px` }}
      >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style={{ stopColor: "var(--cd-status-applied)" }} />
          <stop offset="58%" style={{ stopColor: "var(--cd-status-applied)" }} />
          <stop offset="100%" style={{ stopColor: "var(--cd-status-applied-text)" }} />
        </linearGradient>
      </defs>
      {ticks.map((tick) => {
        const y = BOTTOM - (tick / max) * (BOTTOM - TOP);
        return (
          <g key={`tick-${tick}`}>
            <line className="axis-line" x1={LEFT} y1={y} x2={RIGHT} y2={y} />
            <text className="career-dashboard__axis-label" x={LEFT - 6} y={y + 3} textAnchor="end">
              {tick}
            </text>
          </g>
        );
      })}
      {timeline.map((datum, index) => {
        const height = (datum.applications / max) * (BOTTOM - TOP);
        const x = LEFT + slot * index + (slot - barWidth) / 2;
        const y = BOTTOM - height;
        const model = tooltipFor(datum);
        const fullLabel = formatBucketFullLabel(datum.key, bucket, lang);
        const showAxisLabel = index % labelStep === 0;
        const hitX = Math.max(
          0,
          Math.min(WIDTH - hitWidth, LEFT + slot * index + (slot - hitWidth) / 2),
        );
        return (
          <g
            key={datum.key}
            data-bar-index={index}
            tabIndex={index === effectiveActive ? 0 : -1}
            role="button"
            aria-label={`${fullLabel}: ${datum.applications} ${copy.unit}`}
            style={{ cursor: "pointer" }}
            onMouseEnter={(event) => interactions.enter(model, event)}
            onMouseLeave={(event) => interactions.leave(event)}
            onFocus={(event) => interactions.focus(model, event)}
            onBlur={(event) => interactions.blur(event)}
            onClick={(event) => interactions.activate(model, undefined, event)}
            onKeyDown={(event) => onBarKeyDown(event, index)}
          >
            <rect
              x={hitX}
              y={0}
              width={hitWidth}
              height={HEIGHT}
              fill="transparent"
              pointerEvents="all"
              aria-hidden="true"
            />
            <rect
              x={x + 2}
              y={y + 3}
              width={barWidth}
              height={height}
              rx={Math.min(7, barWidth / 3)}
              fill="rgba(0,0,0,0.25)"
              opacity={0.45}
              pointerEvents="none"
            />
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={height}
              rx={Math.min(7, barWidth / 3)}
              fill={`url(#${gradientId})`}
              stroke="rgba(255,255,255,0.45)"
              strokeWidth={1}
              pointerEvents="none"
            />
            {showValueLabels ? (
              <text
                className="career-dashboard__chart-value"
                x={x + barWidth / 2}
                y={y - 5}
                textAnchor="middle"
                pointerEvents="none"
              >
                {datum.applications}
              </text>
            ) : null}
            {showAxisLabel ? (
              <text
                className="career-dashboard__axis-label"
                x={x + barWidth / 2}
                y={LABEL_Y}
                textAnchor="middle"
                pointerEvents="none"
              >
                {formatBucketAxisLabel(datum.key, bucket, lang)}
              </text>
            ) : null}
          </g>
        );
      })}
      </svg>
    </div>
  );
}
