import { useId, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import type { Lang } from "../../i18n";
import type {
  CareerDashboardBucket,
  CareerDashboardTimelineDatum,
} from "../../lib/career/dashboardAnalytics";
import { formatBucketAxisLabel, formatBucketFullLabel } from "./careerDashboardBuckets";
import type { CareerChartInteractions, CareerTooltipModel } from "./CareerTooltip";

export interface TimelineCopy {
  readonly totalLabel: string;
  readonly unit: string;
  readonly averagePrefix: string;
  readonly averageSuffix: string;
  readonly timeframeSuffix: string;
  readonly stockLabel: string;
  readonly undated: string;
  readonly confirmed: string;
  readonly note: string;
  readonly empty: string;
}

export interface TimelineChartProps {
  readonly timeline: readonly CareerDashboardTimelineDatum[];
  readonly bucket: CareerDashboardBucket;
  readonly lang: Lang;
  readonly unknownDateApplications: number;
  readonly confirmedApplications: number;
  readonly copy: TimelineCopy;
  readonly tooltipFor: (datum: CareerDashboardTimelineDatum) => CareerTooltipModel;
  readonly interactions: CareerChartInteractions;
}

const WIDTH = 640;
const HEIGHT = 264;
const LEFT = 46;
const RIGHT = 570;
const TOP = 34;
const BOTTOM = 190;
const LABEL_Y = 244;
const MIN_CHART_WIDTH = 288;
const MIN_WIDTH_PER_BUCKET = 24;

function focusPoint(container: SVGSVGElement | null, index: number): void {
  const element = container?.querySelector<SVGGElement>(`[data-point-index="${index}"]`);
  if (element && typeof element.focus === "function") element.focus();
}

function average(total: number, count: number, lang: Lang): string {
  if (count === 0) return "0";
  const value = total / count;
  return lang === "de" ? value.toFixed(1).replace(".", ",") : value.toFixed(1);
}

/**
 * Timeline line/area plus the cumulative dashed series. Only buckets that
 * really contain applications exist — no empty period is invented and no
 * value is rounded or re-scaled.
 */
export default function TimelineChart({
  timeline,
  bucket,
  lang,
  unknownDateApplications,
  confirmedApplications,
  copy,
  tooltipFor,
  interactions,
}: TimelineChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const areaId = `cd-timeline-area-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;

  if (timeline.length === 0) {
    return <div className="career-dashboard__empty">{copy.empty}</div>;
  }

  const count = timeline.length;
  const chartMinWidth = Math.max(MIN_CHART_WIDTH, count * MIN_WIDTH_PER_BUCKET);
  const effectiveActive = Math.min(activeIndex, count - 1);
  // Dense series (>6 buckets): omit all in-chart value/cumulative text so
  // markers, dashed cumulative line and axis ticks cannot collide with labels.
  const showPointValues = count <= 6;
  const labelStep = Math.max(1, Math.ceil(count / 5));
  const max = Math.max(...timeline.map((datum) => datum.applications), 1);
  const cumulativeMax = Math.max(timeline[timeline.length - 1].cumulative, 1);
  const span = RIGHT - LEFT - 72;
  const xAt = (index: number): number =>
    count === 1 ? (LEFT + RIGHT) / 2 : LEFT + 36 + (span * index) / (count - 1);
  const yAt = (value: number): number => BOTTOM - (value / max) * (BOTTOM - TOP);
  const yCum = (value: number): number => BOTTOM - (value / cumulativeMax) * (BOTTOM - TOP);

  const valueTicks = [...new Set([0, Math.ceil(max / 2), max])];
  const cumulativeTicks = [...new Set([0, Math.round(cumulativeMax / 2), cumulativeMax])];

  const points = timeline.map((datum, index) => ({
    datum,
    index,
    x: xAt(index),
    y: yAt(datum.applications),
    cy: yCum(datum.cumulative),
  }));

  const linePath = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${BOTTOM} L ${points[0].x} ${BOTTOM} Z`;
  const cumulativePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.cy}`)
    .join(" ");

  const total = timeline.reduce((sum, datum) => sum + datum.applications, 0);
  const summary =
    `${copy.totalLabel} ${total} ${copy.unit} · ` +
    timeline
      .map(
        (datum) =>
          `${formatBucketFullLabel(datum.key, bucket, lang)}: ${datum.applications} (${datum.cumulative})`,
      )
      .join(", ");

  const onPointKeyDown = (event: ReactKeyboardEvent<SVGGElement>, index: number): void => {
    let next: number | null = null;
    if (event.key === "ArrowRight") next = Math.min(index + 1, count - 1);
    else if (event.key === "ArrowLeft") next = Math.max(index - 1, 0);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;
    if (next !== null) {
      event.preventDefault();
      setActiveIndex(next);
      focusPoint(svgRef.current, next);
      return;
    }
    const datum = timeline[index];
    interactions.keyActivate(tooltipFor(datum), undefined, event);
    interactions.escape(event);
  };

  return (
    <>
      <div className="career-dashboard__chart-scroll">
        <svg
          ref={svgRef}
          className="career-dashboard__timeline-chart"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="group"
          aria-label={summary}
          style={{ minWidth: `${chartMinWidth}px` }}
        >
        <defs>
          <linearGradient id={areaId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style={{ stopColor: "var(--cd-status-applied)", stopOpacity: 0.36 }} />
            <stop offset="100%" style={{ stopColor: "var(--cd-status-applied)", stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        {valueTicks.map((tick) => (
          <g key={`v-${tick}`}>
            <line className="axis-line" x1={LEFT} y1={yAt(tick)} x2={RIGHT} y2={yAt(tick)} />
            <text className="career-dashboard__axis-label" x={LEFT - 9} y={yAt(tick) + 3} textAnchor="end">
              {tick}
            </text>
          </g>
        ))}
        {cumulativeTicks.map((tick) => (
          <text
            key={`c-${tick}`}
            className="career-dashboard__axis-label"
            x={RIGHT + 10}
            y={yCum(tick) + 3}
            textAnchor="start"
          >
            {tick}
          </text>
        ))}
        <line
          x1={LEFT}
          y1={BOTTOM}
          x2={RIGHT}
          y2={BOTTOM}
          style={{ stroke: "var(--cd-grid-line)" }}
          strokeWidth={1.2}
        />
        <path d={areaPath} fill={`url(#${areaId})`} />
        <path
          d={linePath}
          fill="none"
          style={{ stroke: "var(--cd-status-applied)" }}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={cumulativePath}
          fill="none"
          style={{ stroke: "var(--cd-chart-cumulative)" }}
          strokeWidth={1.9}
          strokeDasharray="5 5"
          strokeLinecap="round"
          opacity={0.9}
        />
        {points.map((point) => {
          const model = tooltipFor(point.datum);
          const fullLabel = formatBucketFullLabel(point.datum.key, bucket, lang);
          const axisLabel = formatBucketAxisLabel(point.datum.key, bucket, lang);
          const ariaLabel = `${fullLabel}: ${point.datum.applications} ${copy.unit}, ${lang === "de" ? "kumuliert" : "cumulative"} ${point.datum.cumulative}`;
          return (
            <g
              key={point.datum.key}
              data-point-index={point.index}
              tabIndex={point.index === effectiveActive ? 0 : -1}
              role="button"
              aria-label={ariaLabel}
              style={{ cursor: "pointer" }}
              onMouseEnter={(event) => interactions.enter(model, event)}
              onMouseLeave={(event) => interactions.leave(event)}
              onFocus={(event) => interactions.focus(model, event)}
              onBlur={(event) => interactions.blur(event)}
              onClick={(event) => interactions.activate(model, undefined, event)}
              onKeyDown={(event) => onPointKeyDown(event, point.index)}
            >
              <circle
                cx={point.x}
                cy={point.y}
                r={28}
                fill="transparent"
                pointerEvents="all"
                aria-hidden="true"
              />
              <circle
                cx={point.x}
                cy={point.cy}
                r={4.2}
                style={{ fill: "var(--cd-chart-cumulative)", stroke: "var(--cd-panel-bg)" }}
                strokeWidth={1.2}
                opacity={0.9}
                pointerEvents="none"
              />
              <circle
                cx={point.x}
                cy={point.y}
                r={7.5}
                style={{ fill: "var(--cd-status-applied)" }}
                opacity={0.18}
                pointerEvents="none"
              />
              <circle
                cx={point.x}
                cy={point.y}
                r={4.6}
                style={{ fill: "var(--cd-status-applied)", stroke: "var(--cd-panel-bg)" }}
                strokeWidth={2}
                pointerEvents="none"
              />
              {showPointValues ? (
                <text className="career-dashboard__chart-value" x={point.x} y={point.y - 11} textAnchor="middle" pointerEvents="none">
                  {point.datum.applications}
                </text>
              ) : null}
              {showPointValues && point.index === points.length - 1 ? (
                <text
                  className="career-dashboard__chart-bar-label"
                  x={point.x}
                  y={point.cy + 15}
                  textAnchor="middle"
                  opacity={0.86}
                  pointerEvents="none"
                >
                  Σ {point.datum.cumulative}
                </text>
              ) : null}
              {point.index % labelStep === 0 ? (
                <text
                  className="career-dashboard__axis-label"
                  x={point.x}
                  y={LABEL_Y}
                  textAnchor="middle"
                  pointerEvents="none"
                >
                  {axisLabel}
                </text>
              ) : null}
            </g>
          );
        })}
        </svg>
      </div>
      <div className="career-dashboard__timeline-foot">
        <span>
          {copy.totalLabel} <strong>{total}</strong> {copy.unit} {copy.timeframeSuffix} ·{" "}
          {copy.stockLabel} {unknownDateApplications} {copy.undated} · {confirmedApplications}{" "}
          {copy.confirmed}
        </span>
        <span>
          {copy.averagePrefix} <strong>{average(total, count, lang)}</strong> {copy.averageSuffix}
        </span>
        <span className="career-dashboard__highlight">{copy.note}</span>
      </div>
    </>
  );
}
