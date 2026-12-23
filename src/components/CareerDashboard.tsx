import { useMemo, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { useLang } from "../i18n";
import {
  formatMetric,
  type CareerDashboard as CareerDashboardModel,
  type CareerDashboardMetric,
} from "../lib/career/dashboard";
import {
  buildCareerDashboardChartData,
  type CareerDashboardBucket,
  type CareerDashboardChartData,
  type CareerDashboardTimeframe,
} from "../lib/career/dashboardAnalytics";
import type { ApplicationStatus } from "../lib/applications/contractTypes";
import type { SessionApplicationV1 } from "../lib/applications/sessionApplications";
import type { CareerContextV1 } from "../lib/career/knowledge";
import { useCareerDashboardTheme } from "../hooks/useCareerDashboardTheme";
import { CareerDashboardThemeSwitcher } from "./CareerDashboardThemeSwitcher";
import StatusDonut from "./career/StatusDonut";
import TimelineChart from "./career/TimelineChart";
import BucketBars from "./career/BucketBars";
import SourcesChart from "./career/SourcesChart";
import RejectionPanel from "./career/RejectionPanel";
import {
  CareerFloatingTooltip,
  formatCount,
  formatShare,
  useCareerChartInteractions,
  useCareerTooltip,
} from "./career/CareerTooltip";
import type { CareerTooltipModel } from "./career/CareerTooltip";
import {
  CAREER_STATUS_KPIS,
  careerStatusLabel,
  careerStatusMeta,
} from "./career/careerDashboardStatus";
import {
  careerSourceDisplay,
  careerSourceKind,
  careerSourceKindLabel,
} from "../lib/career/sourceLabels";
import { formatBucketFullLabel } from "./career/careerDashboardBuckets";
import type { CareerDashboardDrillDown } from "./career/careerDashboardTypes";

export type { CareerDashboardDrillDown };

export type CareerDashboardMetricKey =
  | "totalApplications"
  | "activeApplications"
  | "drafts"
  | "response"
  | "interviews"
  | "offers"
  | "overdue"
  | "next7"
  | "interviews7"
  | "stale";

interface Props {
  dashboard: CareerDashboardModel;
  /** Metrics already shown in the surrounding cockpit are hidden here, never removed from the model. */
  hiddenMetrics?: readonly CareerDashboardMetricKey[];
  /** Confirmed application stock used by every chart (never mixed with proposals). */
  applications?: SessionApplicationV1[];
  /** Career context: accepted recommendations become opportunities, proposals stay separate. */
  careerContext?: CareerContextV1 | null;
  /** Optional drill-down into the existing applications management (no routing, no API). */
  onDrillDown?: (target: CareerDashboardDrillDown) => void;
}

const TIMEFRAMES: readonly CareerDashboardTimeframe[] = ["30d", "90d", "12m", "all"];
const BUCKETS: readonly CareerDashboardBucket[] = ["day", "week", "month", "quarter", "year"];

interface Copy {
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle: string;
  readonly scope: string;
  readonly asOf: string;
  readonly timezoneLabel: string;
  readonly na: string;
  readonly noData: string;
  readonly synthetic: string;
  readonly unitCount: string;
  readonly unitRatio: string;
  readonly unitDays: string;
  readonly groupStock: string;
  readonly groupResults: string;
  readonly groupDue: string;
  readonly total: string;
  readonly active: string;
  readonly drafts: string;
  readonly response: string;
  readonly interviews: string;
  readonly offers: string;
  readonly overdue: string;
  readonly next7: string;
  readonly interviews7: string;
  readonly stale: string;
  readonly source: string;
  readonly timeframeLabel: string;
  readonly bucketLabel: string;
  readonly themeLabel: string;
  readonly timeframes: Record<CareerDashboardTimeframe, string>;
  readonly buckets: Record<CareerDashboardBucket, string>;
  readonly opportunityEyebrow: string;
  readonly opportunityActive: string;
  readonly opportunityEmpty: string;
  readonly opportunitySource: string;
  readonly opportunityContextSource: string;
  readonly opportunityAccepted: string;
  readonly opportunitySeparate: string;
  readonly ofLabel: string;
  readonly unitPlural: string;
  readonly donutEyebrow: string;
  readonly donutTitle: string;
  readonly donutPill: string;
  readonly donutCenterLabel: string;
  readonly donutCenterNote: string;
  readonly donutNoteHead: string;
  readonly donutNoteTail: string;
  readonly timelineEyebrow: string;
  readonly timelineTitle: string;
  readonly timelineLegendSeries: string;
  readonly timelineLegendCumulative: string;
  readonly timelineTotalLabel: string;
  readonly timelineAveragePrefix: string;
  readonly timelineAverageSuffix: string;
  readonly timelineTimeframeSuffix: string;
  readonly timelineStockLabel: string;
  readonly timelineUndated: string;
  readonly timelineConfirmed: string;
  readonly timelineNote: string;
  readonly timelineEmpty: string;
  readonly barsEyebrow: string;
  readonly barsTitle: string;
  readonly barsPill: string;
  readonly barsEmpty: string;
  readonly sourcesEyebrow: string;
  readonly sourcesTitle: string;
  readonly sourcesPill: string;
  readonly sourcesEmpty: string;
  readonly sourcesUnknown: string;
  readonly sourcesKnownTotal: string;
  readonly sourcesWithout: string;
  readonly sourcesRounding: string;
  readonly legacySourcesLabel: string;
  readonly rejectionEyebrow: string;
  readonly rejectionSizeChip: string;
  readonly rejectionOf: string;
  readonly rejectionUnit: string;
  readonly rejectionHint: string;
  readonly rejectionEmpty: string;
  readonly qualityLabel: string;
  readonly qualityConfirmed: string;
  readonly qualityProposals: string;
  readonly qualitySeparate: string;
  readonly qualityUnknownDates: string;
  readonly qualityUnknownSources: string;
  readonly qualityDuplicates: string;
  readonly qualityNote: string;
  readonly qualityNoChartInput: string;
  readonly tipPeriod: string;
  readonly tipSource: string;
  readonly tipQuality: string;
  readonly tipStatus: string;
  readonly tipFoot: string;
  readonly tipAllStatuses: string;
  readonly confirmedSource: string;
  readonly qualityConfirmedShort: string;
  readonly goldRibbon: string;
}

function Metric({ label, metric, unit, naLabel }: { label: string; metric: CareerDashboardMetric; unit: string; naLabel: string }) {
  return (
    <div className="career-dashboard__card">
      <span className="career-dashboard__label">{label}</span>
      <strong className="career-dashboard__value">{formatMetric(metric, naLabel)}</strong>
      <span className="career-dashboard__scope">
        {metric.value === null
          ? (metric.exclusions.join(", ") || naLabel)
          : metric.numerator !== undefined && metric.denominator !== undefined
            ? `${metric.numerator}/${metric.denominator}`
            : metric.denominator !== undefined
              ? `n=${metric.denominator}`
              : unit}
      </span>
    </div>
  );
}

function metricUnit(metric: CareerDashboardMetric, copy: { unitCount: string; unitRatio: string; unitDays: string }): string {
  return metric.unit === "days" ? copy.unitDays : metric.unit === "ratio" ? copy.unitRatio : copy.unitCount;
}

function statusTooltip(
  copy: Copy,
  lang: "de" | "en",
  status: ApplicationStatus,
  count: number,
  share: number | null,
  total: number,
  period: string,
  quality: string,
): CareerTooltipModel {
  const meta = careerStatusMeta(status);
  const statusLabel = careerStatusLabel(meta, lang);
  return {
    title: statusLabel,
    chip: copy.tipStatus,
    statusKey: meta.key,
    count: formatCount(count),
    share:
      share === null
        ? copy.na
        : `${formatShare(share, lang, copy.na)} ${copy.ofLabel} ${formatCount(total)} ${copy.unitPlural}`,
    rows: [
      { label: copy.tipPeriod, value: period },
      { label: copy.tipSource, value: copy.confirmedSource },
      { label: copy.tipQuality, value: quality },
      { label: copy.tipStatus, value: statusLabel },
    ],
    foot: copy.tipFoot,
  };
}

export default function CareerDashboard({
  dashboard,
  hiddenMetrics = [],
  applications,
  careerContext,
  onDrillDown,
}: Props) {
  const { lang } = useLang();
  const { selection, effectiveTheme, setSelection } = useCareerDashboardTheme();
  const tooltip = useCareerTooltip();
  const interactions = useCareerChartInteractions(tooltip, onDrillDown);
  const [timeframe, setTimeframe] = useState<CareerDashboardTimeframe>("all");
  const [bucket, setBucket] = useState<CareerDashboardBucket>("month");

  const copy: Copy = lang === "de"
    ? {
        eyebrow: "Mays Jobsearch · Career Intelligence",
        title: "Career Intelligence",
        subtitle: "Deine Bewerbungsreise",
        scope: "Dein Bewerbungsstand",
        asOf: "Stand",
        timezoneLabel: "Zeitzone",
        na: "k. A.",
        noData: "Keine Daten",
        synthetic: "Synthetisch",
        unitCount: "Anzahl",
        unitRatio: "Anteil",
        unitDays: "Tage",
        groupStock: "Bestand",
        groupResults: "Ergebnisse",
        groupDue: "Fristen",
        total: "Bewerbungen",
        active: "Aktiv",
        drafts: "Entwürfe",
        response: "Rückmeldungsquote",
        interviews: "Interviews (Status/Termine)",
        offers: "Angebote",
        overdue: "Überfällige Wiedervorlagen",
        next7: "Wiedervorlagen 7 Tage",
        interviews7: "Interviews 7 Tage",
        stale: "Veraltete Entwürfe",
        source: "Quellenverteilung",
        timeframeLabel: "Zeitraum",
        bucketLabel: "Auflösung",
        themeLabel: "Design-Thema",
        timeframes: { "30d": "30 Tage", "90d": "90 Tage", "12m": "12 Monate", all: "Alle" },
        buckets: { day: "Tag", week: "Woche", month: "Monat", quarter: "Quartal", year: "Jahr" },
        opportunityEyebrow: "Möglichkeiten",
        opportunityActive: "aktive Möglichkeiten",
        opportunityEmpty: "keine akzeptierten Empfehlungen",
        opportunitySource: "Quelle",
        opportunityContextSource: "Akzeptierte Empfehlungen aus deinem Career-Kontext",
        opportunityAccepted: "Akzeptiert",
        opportunitySeparate:
          "separat von deinen bestätigten Bewerbungen · Merkliste als spätere Erweiterung",
        ofLabel: "von",
        unitPlural: "Bewerbungen",
        donutEyebrow: "Statusverteilung",
        donutTitle: "Wo deine Bewerbungen stehen",
        donutPill: "{n} bestätigt",
        donutCenterLabel: "Bewerbungen",
        donutCenterNote: "Zeitraum",
        donutNoteHead: "Absagen",
        donutNoteTail: "exakt proportional im Kreisdiagramm",
        timelineEyebrow: "Zeitliche Entwicklung",
        timelineTitle: "Dein Momentum",
        timelineLegendSeries: "je Auflösung",
        timelineLegendCumulative: "kumuliert (rechts)",
        timelineTotalLabel: "Gesamt",
        timelineAveragePrefix: "Ø",
        timelineAverageSuffix: "je Auflösung",
        timelineTimeframeSuffix: "in der Zeitachse",
        timelineStockLabel: "Bestand:",
        timelineUndated: "ohne Datum",
        timelineConfirmed: "bestätigt",
        timelineNote: "Bestätigter Bestand mit bekanntem Datum · keine Vorschläge eingemischt",
        timelineEmpty: "Keine Bewerbungen mit bekanntem Datum im Zeitraum.",
        barsEyebrow: "Balkenübersicht",
        barsTitle: "Bewerbungen je Auflösung",
        barsPill: "Summe {n}",
        barsEmpty: "Keine datierten Bewerbungen für Balken.",
        sourcesEyebrow: "Quellen",
        sourcesTitle: "Woher die Bewerbungen kommen",
        sourcesPill: "{n} bestätigt",
        sourcesEmpty: "Keine Quellenangaben im Zeitraum.",
        sourcesUnknown: "Ohne Quellenangabe",
        sourcesKnownTotal: "Mit Quellenangabe",
        sourcesWithout: "ohne Quellenangabe",
        sourcesRounding: "Prozente auf eine Dezimalstelle gerundet; die Summe kann rundungsbedingt geringfügig von 100 % abweichen.",
        legacySourcesLabel: "Quellenverteilung (gesamter bestätigter Bestand, ohne Zeitraum-/Statusfilter)",
        rejectionEyebrow: "Absagen · kompakt",
        rejectionSizeChip: "Kompakt",
        rejectionOf: "von",
        rejectionUnit: "Bewerbungen",
        rejectionHint: "Kompakt · alle Zahlen im Tooltip",
        rejectionEmpty: "Keine Absagen im Zeitraum",
        qualityLabel: "Datenqualität",
        qualityConfirmed: "Bestätigte Bewerbungen",
        qualityProposals: "Unbestätigte Vorschläge",
        qualitySeparate: "separat",
        qualityUnknownDates: "Ohne Datum",
        qualityUnknownSources: "Ohne Quellenangabe",
        qualityDuplicates: "Doppelte Eingaben",
        qualityNote:
          "Als bestätigt zählen ausschließlich gespeicherte Bewerbungen; unbestätigte Vorschläge und Möglichkeiten bleiben getrennt.",
        qualityNoChartInput:
          "Keine Bewerbungsdaten für die Diagramme übergeben — die Kennzahlen unten bleiben unverändert.",
        tipPeriod: "Zeitraum",
        tipSource: "Quelle",
        tipQuality: "Datenqualität",
        tipStatus: "Status",
        tipFoot: "Bestätigter Bestand · exakte Anzahlen, Anteile auf 1 Dezimalstelle gerundet",
        tipAllStatuses: "alle Status",
        confirmedSource: "bestätigter Bestand",
        qualityConfirmedShort: "bestätigt",
        goldRibbon: "Angebot erhalten",
      }
    : {
        eyebrow: "Mays Jobsearch · Career Intelligence",
        title: "Career Intelligence",
        subtitle: "Your application journey",
        scope: "Your application snapshot",
        asOf: "As of",
        timezoneLabel: "Time zone",
        na: "N/A",
        noData: "No data",
        synthetic: "Synthetic",
        unitCount: "count",
        unitRatio: "ratio",
        unitDays: "days",
        groupStock: "Stock",
        groupResults: "Results",
        groupDue: "Time-sensitive",
        total: "Applications",
        active: "Active",
        drafts: "Drafts",
        response: "Response rate",
        interviews: "Interviews (status/scheduled)",
        offers: "Offers",
        overdue: "Overdue follow-ups",
        next7: "Follow-ups next 7 days",
        interviews7: "Interviews next 7 days",
        stale: "Stale drafts",
        source: "Source distribution",
        timeframeLabel: "Period",
        bucketLabel: "Resolution",
        themeLabel: "Design theme",
        timeframes: { "30d": "30 days", "90d": "90 days", "12m": "12 months", all: "All" },
        buckets: { day: "Day", week: "Week", month: "Month", quarter: "Quarter", year: "Year" },
        opportunityEyebrow: "Possibilities",
        opportunityActive: "active possibilities",
        opportunityEmpty: "no accepted recommendations",
        opportunitySource: "Source",
        opportunityContextSource: "Accepted recommendations from your career context",
        opportunityAccepted: "Accepted",
        opportunitySeparate:
          "separate from your confirmed applications · watchlist as a later extension",
        ofLabel: "of",
        unitPlural: "applications",
        donutEyebrow: "Status distribution",
        donutTitle: "Where your applications stand",
        donutPill: "{n} confirmed",
        donutCenterLabel: "Applications",
        donutCenterNote: "Period",
        donutNoteHead: "Rejections",
        donutNoteTail: "exact proportion in the ring chart",
        timelineEyebrow: "Timeline",
        timelineTitle: "Your momentum",
        timelineLegendSeries: "per bucket",
        timelineLegendCumulative: "cumulative (right)",
        timelineTotalLabel: "Total",
        timelineAveragePrefix: "avg",
        timelineAverageSuffix: "per bucket",
        timelineTimeframeSuffix: "in timeframe",
        timelineStockLabel: "stock:",
        timelineUndated: "unknown date",
        timelineConfirmed: "confirmed",
        timelineNote: "Confirmed stock with a known date · no proposals mixed in",
        timelineEmpty: "No applications with a known date in this period.",
        barsEyebrow: "Bar overview",
        barsTitle: "Applications per bucket",
        barsPill: "Sum {n}",
        barsEmpty: "No dated applications to chart.",
        sourcesEyebrow: "Sources",
        sourcesTitle: "Where applications come from",
        sourcesPill: "{n} confirmed",
        sourcesEmpty: "No source information in this period.",
        sourcesUnknown: "No source given",
        sourcesKnownTotal: "With source",
        sourcesWithout: "without source",
        sourcesRounding: "Percentages rounded to one decimal place; the sum can deviate slightly from 100% due to rounding.",
        legacySourcesLabel: "Source distribution (all confirmed applications, no timeframe/status filter)",
        rejectionEyebrow: "Rejections · compact",
        rejectionSizeChip: "Compact",
        rejectionOf: "of",
        rejectionUnit: "applications",
        rejectionHint: "Compact · all figures in the tooltip",
        rejectionEmpty: "No rejections in this period",
        qualityLabel: "Data quality",
        qualityConfirmed: "Confirmed applications",
        qualityProposals: "Unconfirmed proposals",
        qualitySeparate: "separate",
        qualityUnknownDates: "Without date",
        qualityUnknownSources: "Without source",
        qualityDuplicates: "Duplicate entries",
        qualityNote:
          "Only saved applications count as confirmed; unconfirmed proposals and possibilities stay separate.",
        qualityNoChartInput:
          "No application data provided for the charts — the metrics below stay unchanged.",
        tipPeriod: "Period",
        tipSource: "Source",
        tipQuality: "Data quality",
        tipStatus: "Status",
        tipFoot: "Confirmed stock · exact counts, shares rounded to 1 decimal place",
        tipAllStatuses: "all statuses",
        confirmedSource: "confirmed stock",
        qualityConfirmedShort: "confirmed",
        goldRibbon: "Offer received",
      };

  const chartData: CareerDashboardChartData | null = useMemo(() => {
    try {
      return buildCareerDashboardChartData({
        applications: applications ?? [],
        context: careerContext ?? null,
        scope: dashboard.scope,
        timeframe,
        bucket,
      });
    } catch {
      // An invalid scope must never crash the dashboard; the compatibility
      // metrics below are computed independently and keep rendering.
      return null;
    }
  }, [applications, careerContext, dashboard.scope, timeframe, bucket]);

  const periodText = copy.timeframes[timeframe];
  const bucketText = copy.buckets[bucket];
  const qualityText = copy.qualityConfirmedShort;

  const statusEntry = (status: ApplicationStatus): { count: number; share: number | null } | null =>
    chartData?.statusDistribution.find((entry) => entry.status === status) ?? null;

  const filtered = chartData?.filteredApplications ?? 0;
  const timelineTotal =
    chartData?.timeline.reduce((sum, datum) => sum + datum.applications, 0) ?? 0;

  const rejectedEntry = statusEntry("rejected");
  const rejectedCount = rejectedEntry?.count ?? 0;
  const rejectedShare = rejectedEntry?.share ?? null;

  const handleRootKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    interactions.escape(event);
  };

  const hidden = new Set(hiddenMetrics);
  const groups: readonly { id: string; title: string; metrics: readonly { key: CareerDashboardMetricKey; label: string; metric: CareerDashboardMetric }[] }[] = [
    {
      id: "stock",
      title: copy.groupStock,
      metrics: [
        { key: "totalApplications", label: copy.total, metric: dashboard.totalApplications },
        { key: "activeApplications", label: copy.active, metric: dashboard.activeApplications },
        { key: "drafts", label: copy.drafts, metric: dashboard.drafts },
      ],
    },
    {
      id: "results",
      title: copy.groupResults,
      metrics: [
        { key: "response", label: copy.response, metric: dashboard.responseRate },
        { key: "interviews", label: copy.interviews, metric: dashboard.interviewCount },
        { key: "offers", label: copy.offers, metric: dashboard.offerCount },
      ],
    },
    {
      id: "due",
      title: copy.groupDue,
      metrics: [
        { key: "overdue", label: copy.overdue, metric: dashboard.overdueFollowUps },
        { key: "next7", label: copy.next7, metric: dashboard.followUpsNext7Days },
        { key: "interviews7", label: copy.interviews7, metric: dashboard.upcomingInterviews7 },
        { key: "stale", label: copy.stale, metric: dashboard.staleDrafts },
      ],
    },
  ];
  const sourceEntries = Object.entries(dashboard.sourceDistribution);

  const opportunityCount = chartData?.opportunities.count ?? 0;
  const opportunityTooltip: CareerTooltipModel = {
    title: copy.opportunityEyebrow,
    chip: copy.opportunityAccepted,
    statusKey: null,
    count: formatCount(opportunityCount),
    share:
      lang === "de"
        ? `${formatCount(opportunityCount)} akzeptierte Empfehlungen aus deinem Career-Kontext`
        : `${formatCount(opportunityCount)} accepted recommendations from your career context`,
    rows: [
      { label: copy.tipPeriod, value: periodText },
      { label: copy.tipSource, value: copy.opportunityContextSource },
      {
        label: copy.tipQuality,
        value: `${copy.qualityProposals}: ${chartData?.unconfirmedProposals ?? 0} ${copy.qualitySeparate}`,
      },
      { label: copy.tipStatus, value: copy.opportunityAccepted },
    ],
    foot: copy.opportunitySeparate,
  };

  const rejectionTooltip: CareerTooltipModel = {
    title: copy.donutNoteHead,
    chip: copy.tipStatus,
    statusKey: "rejected",
    count: formatCount(rejectedCount),
    share:
      rejectedShare === null
        ? copy.na
        : `${formatShare(rejectedShare, lang, copy.na)} ${copy.ofLabel} ${formatCount(filtered)} ${copy.unitPlural}`,
    rows: [
      { label: copy.tipPeriod, value: periodText },
      { label: copy.tipSource, value: copy.confirmedSource },
      { label: copy.tipQuality, value: qualityText },
      { label: copy.tipStatus, value: careerStatusLabel(careerStatusMeta("rejected"), lang) },
    ],
    foot: copy.tipFoot,
  };

  const timelineTooltip = (datum: CareerDashboardChartData["timeline"][number]): CareerTooltipModel => {
    const share = datum.share;
    return {
      title: formatBucketFullLabel(datum.key, bucket, lang),
      chip: bucketText,
      statusKey: null,
      count: formatCount(datum.applications),
      share:
        share === null
          ? copy.na
          : `${formatShare(share, lang, copy.na)} ${copy.ofLabel} ${formatCount(timelineTotal)} ${copy.unitPlural} · ${lang === "de" ? "kumuliert" : "cumulative"} ${formatCount(datum.cumulative)}`,
      rows: [
        { label: copy.tipPeriod, value: `${periodText} · ${bucketText}` },
        { label: copy.tipSource, value: copy.confirmedSource },
        { label: copy.tipQuality, value: qualityText },
        { label: copy.tipStatus, value: copy.tipAllStatuses },
      ],
      foot: copy.tipFoot,
    };
  };

  const sourceTooltip = (
    id: string,
    label: string,
    count: number,
    share: number | null,
    denominator: number,
  ): CareerTooltipModel => {
    const kind = careerSourceKind(id);
    return {
      title: label,
      chip: careerSourceKindLabel(kind, lang),
      statusKey: null,
      count: formatCount(count),
      share:
        share === null
          ? copy.na
          : `${formatShare(share, lang, copy.na)} ${copy.ofLabel} ${formatCount(denominator)} ${copy.unitPlural}`,
      rows: [
        { label: copy.tipPeriod, value: periodText },
        { label: copy.tipSource, value: label },
        { label: copy.tipQuality, value: qualityText },
        { label: copy.tipStatus, value: copy.tipAllStatuses },
      ],
      foot: copy.tipFoot,
    };
  };

  const statusTooltipFor = (status: ApplicationStatus, count: number, share: number | null): CareerTooltipModel =>
    statusTooltip(copy, lang, status, count, share, filtered, periodText, qualityText);

  return (
    <section
      className="career-dashboard"
      data-career-theme={effectiveTheme}
      aria-labelledby="career-dashboard-title"
      onKeyDown={handleRootKeyDown}
    >
      <header className="career-dashboard__head">
        <div>
          <span className="career-dashboard__eyebrow">{copy.eyebrow}</span>
          <h4 id="career-dashboard-title" className="career-dashboard__title">{copy.title}</h4>
          <p className="career-dashboard__subline">{copy.subtitle}</p>
          <span className="career-dashboard__scope">
            {copy.scope} · {copy.asOf}: {dashboard.scope.asOf} · {copy.timezoneLabel}:{" "}
            {dashboard.scope.timezone}
            {dashboard.scope.synthetic ? ` · ${copy.synthetic}` : ""}
          </span>
        </div>
        <div className="career-dashboard__actions">
          <div
            className="career-dashboard__control-group career-dashboard__control-group--timeframe"
            role="group"
            aria-label={copy.timeframeLabel}
          >
            <span className="career-dashboard__control-heading" aria-hidden="true">
              {copy.timeframeLabel}
            </span>
            <div className="career-dashboard__filters">
              {TIMEFRAMES.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={timeframe === value}
                  // Keep the visible label "Alle"/"All" while disambiguating its
                  // accessible name from the applications quick filter button.
                  aria-label={value === "all" ? `${copy.timeframeLabel}: ${copy.timeframes[value]}` : undefined}
                  onClick={() => {
                    setTimeframe(value);
                    tooltip.dismiss();
                  }}
                >
                  {copy.timeframes[value]}
                </button>
              ))}
            </div>
          </div>
          <div
            className="career-dashboard__control-group career-dashboard__control-group--bucket"
            role="group"
            aria-label={copy.bucketLabel}
          >
            <span className="career-dashboard__control-heading" aria-hidden="true">
              {copy.bucketLabel}
            </span>
            <div className="career-dashboard__filters">
              {BUCKETS.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={bucket === value}
                  onClick={() => {
                    setBucket(value);
                    tooltip.dismiss();
                  }}
                >
                  {copy.buckets[value]}
                </button>
              ))}
            </div>
          </div>
          <div
            className="career-dashboard__switcher-slot"
            role="group"
            aria-label={copy.themeLabel}
          >
            <CareerDashboardThemeSwitcher
              selection={selection}
              effectiveTheme={effectiveTheme}
              onChange={setSelection}
            />
          </div>
        </div>
      </header>

      <section className="career-dashboard__hero-grid" aria-label={copy.opportunityEyebrow}>
        <article
          className="career-dashboard__opportunity"
          data-context-source={
            chartData?.opportunities.source ?? "career-context-accepted-recommendations"
          }
          role="button"
          tabIndex={0}
          aria-label={`${copy.opportunityEyebrow}: ${formatCount(opportunityCount)}`}
          onMouseEnter={(event) => interactions.enter(opportunityTooltip, event)}
          onMouseLeave={(event) => interactions.leave(event)}
          onFocus={(event) => interactions.focus(opportunityTooltip, event)}
          onBlur={(event) => interactions.blur(event)}
          onClick={(event) => interactions.activate(opportunityTooltip, undefined, event)}
          onKeyDown={(event) => {
            interactions.keyActivate(opportunityTooltip, undefined, event);
            interactions.escape(event);
          }}
        >
          <div className="career-dashboard__eyebrow career-dashboard__eyebrow--light">
            {copy.opportunityEyebrow}
          </div>
          <strong className="career-dashboard__value">{formatCount(opportunityCount)}</strong>
          <div className="career-dashboard__label">
            {opportunityCount > 0 ? copy.opportunityActive : copy.opportunityEmpty}
          </div>
          <p>
            {copy.opportunitySeparate} · {copy.opportunitySource}: {copy.opportunityContextSource}
          </p>
        </article>
        <div className="career-dashboard__kpi-grid">
          {CAREER_STATUS_KPIS.map((status) => {
            const entry = statusEntry(status);
            if (!entry || !chartData) return null;
            const meta = careerStatusMeta(status);
            const label = careerStatusLabel(meta, lang);
            const model = statusTooltipFor(status, entry.count, entry.share);
            const drill: CareerDashboardDrillDown = { kind: "status", status, label };
            const ariaLabel = `${label}: ${formatCount(entry.count)} · ${
              entry.share === null
                ? copy.na
                : `${formatShare(entry.share, lang, copy.na)} ${copy.ofLabel} ${formatCount(filtered)}`
            }`;
            return (
              <div
                key={status}
                className="career-dashboard__kpi"
                data-status={meta.key}
                role="button"
                tabIndex={0}
                aria-label={ariaLabel}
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
                <span className="career-dashboard__label">{label}</span>
                <strong className="career-dashboard__value">{formatCount(entry.count)}</strong>
                <span className="career-dashboard__scope">
                  {entry.share === null
                    ? copy.na
                    : `${formatShare(entry.share, lang, copy.na)} ${copy.ofLabel} ${formatCount(filtered)}`}
                </span>
                {status === "offer" ? (
                  <span className="career-dashboard__gold-ribbon">{copy.goldRibbon}</span>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className="career-dashboard__analytics-grid" aria-label={copy.donutTitle}>
        {chartData ? (
          <>
            <div className="career-dashboard__charts-grid">
              <article className="career-dashboard__panel">
                <div className="career-dashboard__panel-head">
                  <div>
                    <span className="career-dashboard__eyebrow">{copy.donutEyebrow}</span>
                    <h5>{copy.donutTitle}</h5>
                  </div>
                  <span className="career-dashboard__pill">
                    {copy.donutPill.replace("{n}", formatCount(filtered))}
                  </span>
                </div>
                <StatusDonut
                  distribution={chartData.statusDistribution}
                  total={filtered}
                  lang={lang}
                  centerLabel={copy.donutCenterLabel}
                  centerNote={`${copy.donutCenterNote}: ${periodText}`}
                  emptyLabel={copy.noData}
                  naLabel={copy.na}
                  note={
                    <div className="career-dashboard__donut-note">
                      <span className="career-dashboard__pulse-dot" aria-hidden="true" />
                      {copy.donutNoteHead}: {formatCount(rejectedCount)} / {formatCount(filtered)} ={" "}
                      <strong>{formatShare(rejectedShare, lang, copy.na)}</strong> · {copy.donutNoteTail}
                    </div>
                  }
                  tooltipFor={statusTooltipFor}
                  interactions={interactions}
                />
              </article>
              <article className="career-dashboard__panel">
                <div className="career-dashboard__panel-head">
                  <div>
                    <span className="career-dashboard__eyebrow">{copy.timelineEyebrow}</span>
                    <h5>{copy.timelineTitle}</h5>
                  </div>
                  <div className="career-dashboard__chart-legend">
                    <span>
                      <i className="career-dashboard__key-line" aria-hidden="true" />
                      {copy.timelineLegendSeries}
                    </span>
                    <span>
                      <i className="career-dashboard__key-line career-dashboard__key-line--cumulative" aria-hidden="true" />
                      {copy.timelineLegendCumulative}
                    </span>
                  </div>
                </div>
                <TimelineChart
                  timeline={chartData.timeline}
                  bucket={bucket}
                  lang={lang}
                  unknownDateApplications={chartData.unknownDateApplications}
                  confirmedApplications={chartData.confirmedApplications}
                  copy={{
                    totalLabel: copy.timelineTotalLabel,
                    unit: copy.unitPlural,
                    averagePrefix: copy.timelineAveragePrefix,
                    averageSuffix: copy.timelineAverageSuffix,
                    timeframeSuffix: copy.timelineTimeframeSuffix,
                    stockLabel: copy.timelineStockLabel,
                    undated: copy.timelineUndated,
                    confirmed: copy.timelineConfirmed,
                    note: copy.timelineNote,
                    empty: copy.timelineEmpty,
                  }}
                  tooltipFor={timelineTooltip}
                  interactions={interactions}
                />
              </article>
            </div>

            <div className="career-dashboard__lower-grid">
              <article className="career-dashboard__panel career-dashboard__panel--bars">
                <div className="career-dashboard__panel-head career-dashboard__panel-head--compact">
                  <div>
                    <span className="career-dashboard__eyebrow">{copy.barsEyebrow}</span>
                    <h5>{copy.barsTitle}</h5>
                  </div>
                  <span className="career-dashboard__pill">
                    {copy.barsPill.replace("{n}", formatCount(timelineTotal))}
                  </span>
                </div>
                <BucketBars
                  timeline={chartData.timeline}
                  bucket={bucket}
                  lang={lang}
                  copy={{
                    empty: copy.barsEmpty,
                    unit: copy.unitPlural,
                    totalLabel: copy.timelineTotalLabel,
                  }}
                  tooltipFor={timelineTooltip}
                  interactions={interactions}
                />
              </article>
              <article className="career-dashboard__panel career-dashboard__panel--sources">
                <div className="career-dashboard__panel-head career-dashboard__panel-head--compact">
                  <div>
                    <span className="career-dashboard__eyebrow">{copy.sourcesEyebrow}</span>
                    <h5>{copy.sourcesTitle}</h5>
                  </div>
                  <span className="career-dashboard__pill">
                    {copy.sourcesPill.replace("{n}", formatCount(filtered))}
                  </span>
                </div>
                <SourcesChart
                  sources={chartData.sources}
                  unknownSourceApplications={chartData.unknownSourceApplications}
                  filteredApplications={filtered}
                  lang={lang}
                  naLabel={copy.na}
                  copy={{
                    empty: copy.sourcesEmpty,
                    unknownLabel: copy.sourcesUnknown,
                    knownTotalLabel: copy.sourcesKnownTotal,
                    withoutSourceLabel: copy.sourcesWithout,
                    roundingNote: copy.sourcesRounding,
                  }}
                  tooltipFor={sourceTooltip}
                  interactions={interactions}
                />
              </article>
              <RejectionPanel
                count={rejectedCount}
                total={filtered}
                lang={lang}
                naLabel={copy.na}
                copy={{
                  eyebrow: copy.rejectionEyebrow,
                  sizeChip: copy.rejectionSizeChip,
                  ofLabel: copy.rejectionOf,
                  unit: copy.rejectionUnit,
                  hint: copy.rejectionHint,
                  empty: copy.rejectionEmpty,
                }}
                tooltipFor={() => rejectionTooltip}
                interactions={interactions}
              />
            </div>

            <section
              className="career-dashboard__data-quality"
              aria-labelledby="career-dashboard-data-quality-title"
            >
              <h5 id="career-dashboard-data-quality-title" className="career-dashboard__dq-title">
                {copy.qualityLabel}
              </h5>
              <ul className="career-dashboard__dq-group">
                <li
                  className="career-dashboard__dq-pill career-dashboard__dq-pill--confirmed"
                  data-tone="check"
                >
                  <i aria-hidden="true" />
                  <span className="career-dashboard__dq-glyph" aria-hidden="true">
                    {"\u2713"}
                  </span>
                  <span>
                    {copy.qualityConfirmed}: {formatCount(chartData.dataQuality.confirmedApplications)}
                  </span>
                </li>
                <li
                  className="career-dashboard__dq-pill career-dashboard__dq-pill--proposals"
                  data-tone="notice"
                >
                  <i aria-hidden="true" />
                  <span className="career-dashboard__dq-glyph" aria-hidden="true">
                    {"\u25cb"}
                  </span>
                  <span>
                    {copy.qualityProposals}: {formatCount(chartData.dataQuality.unconfirmedProposals)}{" "}
                    · {copy.qualitySeparate}
                  </span>
                </li>
                <li className="career-dashboard__dq-pill" data-tone="warn">
                  <i aria-hidden="true" />
                  <span className="career-dashboard__dq-glyph" aria-hidden="true">
                    !
                  </span>
                  <span>
                    {copy.qualityUnknownDates}: {formatCount(chartData.dataQuality.unknownDates)}
                  </span>
                </li>
                <li className="career-dashboard__dq-pill" data-tone="warn">
                  <i aria-hidden="true" />
                  <span className="career-dashboard__dq-glyph" aria-hidden="true">
                    ?
                  </span>
                  <span>
                    {copy.qualityUnknownSources}:{" "}
                    {formatCount(chartData.dataQuality.unknownSources)}
                  </span>
                </li>
                <li className="career-dashboard__dq-pill" data-tone="neutral">
                  <i aria-hidden="true" />
                  <span className="career-dashboard__dq-glyph" aria-hidden="true">
                    {"\u2261"}
                  </span>
                  <span>
                    {copy.qualityDuplicates}: {formatCount(chartData.dataQuality.duplicateInputs)}
                  </span>
                </li>
              </ul>
              <p className="career-dashboard__dq-note">
                {applications === undefined ? `${copy.qualityNoChartInput} ` : ""}
                {dashboard.scope.synthetic ? `${copy.synthetic} · ` : ""}
                {copy.qualityNote}
              </p>
            </section>
          </>
        ) : (
          <div className="career-dashboard__empty">{copy.qualityNoChartInput}</div>
        )}
      </section>

      <div className="career-dashboard__groups">
        {groups.map((group) => {
          const metrics = group.metrics.filter((entry) => !hidden.has(entry.key));
          if (metrics.length === 0) return null;
          return (
            <div className="jm-cockpit-kpi-group career-dashboard__group" key={group.id} data-kpi-group={group.id}>
              <h5 className="jm-cockpit-group-title">{group.title}</h5>
              <div className="career-dashboard__grid">
                {metrics.map((entry) => (
                  <Metric
                    key={entry.key}
                    label={entry.label}
                    metric={entry.metric}
                    unit={metricUnit(entry.metric, copy)}
                    naLabel={copy.na}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="career-dashboard__sources">
        <strong>{copy.legacySourcesLabel}</strong>
        {sourceEntries.length === 0 ? (
          <span>{copy.noData}</span>
        ) : (
          sourceEntries.map(([source, count]) => {
            const display = careerSourceDisplay(source, lang);
            return (
              <span
                key={source}
                className="career-dashboard__source"
                data-source-id={display.id || undefined}
                data-source-kind={display.kind}
              >
                {display.label}: {count}
              </span>
            );
          })
        )}
      </div>

      <CareerFloatingTooltip controller={tooltip} />
    </section>
  );
}
