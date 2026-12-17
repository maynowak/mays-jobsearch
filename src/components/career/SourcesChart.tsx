import type { CSSProperties } from "react";
import type { Lang } from "../../i18n";
import type { CareerDashboardChartData } from "../../lib/career/dashboardAnalytics";
import type { CareerChartInteractions, CareerTooltipModel } from "./CareerTooltip";
import { formatCount, formatShare } from "./CareerTooltip";

export interface SourcesChartCopy {
  readonly empty: string;
  readonly unknownLabel: string;
  readonly knownTotalLabel: string;
  readonly withoutSourceLabel: string;
}

export interface SourcesChartProps {
  readonly sources: CareerDashboardChartData["sources"];
  readonly unknownSourceApplications: number;
  readonly filteredApplications: number;
  readonly lang: Lang;
  readonly copy: SourcesChartCopy;
  readonly naLabel: string;
  readonly tooltipFor: (
    id: string,
    label: string,
    count: number,
    share: number | null,
    shareDenominator: number,
  ) => CareerTooltipModel;
  readonly interactions: CareerChartInteractions;
}

interface SourceRowData {
  readonly key: string;
  readonly label: string;
  readonly fullLabel: string;
  readonly count: number;
  readonly share: number | null;
  readonly denominator: number;
  readonly sourceIndex: number | null;
}

function widthStyle(share: number | null): CSSProperties {
  return { "--cd-source-width": `${((share ?? 0) * 100).toFixed(2)}%` } as CSSProperties;
}

/**
 * Horizontal source bars. Shares come from `dashboardAnalytics` and are
 * relative to the known sources only; the unknown-source row keeps its own
 * denominator (filtered applications), so no application is counted twice.
 */
export default function SourcesChart({
  sources,
  unknownSourceApplications,
  filteredApplications,
  lang,
  copy,
  naLabel,
  tooltipFor,
  interactions,
}: SourcesChartProps) {
  if (sources.length === 0 && unknownSourceApplications === 0) {
    return <div className="career-dashboard__empty">{copy.empty}</div>;
  }

  const knownTotal = sources.reduce((sum, source) => sum + source.count, 0);
  const rows: SourceRowData[] = [
    ...sources.map((source, index) => ({
      key: source.id,
      label: source.label,
      fullLabel: source.label,
      count: source.count,
      share: source.share,
      denominator: knownTotal,
      sourceIndex: index < 5 ? index + 1 : null,
    })),
    ...(unknownSourceApplications > 0
      ? [
          {
            key: "unknown",
            label: copy.unknownLabel,
            fullLabel: copy.unknownLabel,
            count: unknownSourceApplications,
            share:
              filteredApplications === 0 ? null : unknownSourceApplications / filteredApplications,
            denominator: filteredApplications,
            sourceIndex: null,
          },
        ]
      : []),
  ];

  const note =
    lang === "de"
      ? `${copy.knownTotalLabel}: ${knownTotal} · ${copy.withoutSourceLabel}: ${unknownSourceApplications} von ${filteredApplications}`
      : `${copy.knownTotalLabel}: ${knownTotal} · ${copy.withoutSourceLabel}: ${unknownSourceApplications} of ${filteredApplications}`;

  return (
    <>
      <div className="career-dashboard__source-bars">
        {rows.map((row) => {
          const model = tooltipFor(row.key, row.fullLabel, row.count, row.share, row.denominator);
          const label = `${row.fullLabel}: ${row.count} · ${formatShare(row.share, lang, naLabel)}`;
          return (
            <div
              key={row.key}
              className="career-dashboard__source-row"
              data-source={row.sourceIndex ?? undefined}
              role="button"
              tabIndex={0}
              aria-label={label}
              onMouseEnter={(event) => interactions.enter(model, event)}
              onMouseLeave={(event) => interactions.leave(event)}
              onFocus={(event) => interactions.focus(model, event)}
              onBlur={(event) => interactions.blur(event)}
              onClick={(event) => interactions.activate(model, undefined, event)}
              onKeyDown={(event) => {
                interactions.keyActivate(model, undefined, event);
                interactions.escape(event);
              }}
            >
              <span className="career-dashboard__source-name">{row.label}</span>
              <span className="career-dashboard__source-track">
                <span className="career-dashboard__source-fill" style={widthStyle(row.share)} />
              </span>
              <span className="career-dashboard__source-val">{formatCount(row.count)}</span>
            </div>
          );
        })}
      </div>
      <p className="career-dashboard__donut-note">{note}</p>
    </>
  );
}
