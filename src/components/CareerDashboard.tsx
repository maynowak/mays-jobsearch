import { useLang } from "../i18n";
import { formatMetric, type CareerDashboard as CareerDashboardModel, type CareerDashboardMetric } from "../lib/career/dashboard";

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

export default function CareerDashboard({ dashboard, hiddenMetrics = [] }: Props) {
  const { lang } = useLang();
  const copy = lang === "de"
    ? {
        title: "Career Intelligence",
        scope: "Berechtigter Snapshot",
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
        asOf: "Stand",
        noData: "Keine Daten",
        na: "k. A.",
        synthetic: "Synthetisch",
        unitCount: "Anzahl",
        unitRatio: "Anteil",
        unitDays: "Tage",
        groupStock: "Bestand",
        groupResults: "Ergebnisse",
        groupDue: "Fristen",
      }
    : {
        title: "Career Intelligence",
        scope: "Authorized snapshot",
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
        asOf: "As of",
        noData: "No data",
        na: "N/A",
        synthetic: "Synthetic",
        unitCount: "count",
        unitRatio: "ratio",
        unitDays: "days",
        groupStock: "Stock",
        groupResults: "Results",
        groupDue: "Time-sensitive",
      };
  const sourceEntries = Object.entries(dashboard.sourceDistribution);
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
  return (
    <section className="career-dashboard" aria-labelledby="career-dashboard-title">
      <header className="career-dashboard__head">
        <div>
          <h4 id="career-dashboard-title">{copy.title}</h4>
          <p>{copy.scope} · {dashboard.scope.timezone}{dashboard.scope.synthetic ? ` · ${copy.synthetic}` : ""}</p>
        </div>
        <span className="career-dashboard__scope">{copy.asOf}: {dashboard.scope.asOf} · {dashboard.scope.timezone}</span>
      </header>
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
        <strong>{copy.source}</strong>
        {sourceEntries.length === 0 ? <span>{copy.noData}</span> : sourceEntries.map(([source, count]) => (
          <span key={source} className="career-dashboard__source">{source}: {count}</span>
        ))}
      </div>
    </section>
  );
}
