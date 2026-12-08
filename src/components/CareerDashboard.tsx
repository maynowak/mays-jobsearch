import { useLang } from "../i18n";
import { formatMetric, type CareerDashboard as CareerDashboardModel, type CareerDashboardMetric } from "../lib/career/dashboard";

interface Props {
  dashboard: CareerDashboardModel;
}

function Metric({ label, metric }: { label: string; metric: CareerDashboardMetric }) {
  return (
    <div className="career-dashboard__card">
      <span className="career-dashboard__label">{label}</span>
      <strong className="career-dashboard__value">{formatMetric(metric)}</strong>
      <span className="career-dashboard__scope">
        {metric.denominator !== undefined ? `${metric.numerator ?? 0}/${metric.denominator}` : metric.unit}
      </span>
    </div>
  );
}

export default function CareerDashboard({ dashboard }: Props) {
  const { lang } = useLang();
  const copy = lang === "de"
    ? {
        title: "Career Intelligence",
        scope: "Berechtigter Snapshot",
        total: "Bewerbungen",
        active: "Aktiv",
        drafts: "Entwürfe",
        response: "Rückmeldungsquote",
        interviews: "Interviews",
        offers: "Angebote",
        overdue: "Überfällige Wiedervorlagen",
        next7: "Wiedervorlagen 7 Tage",
        interviews7: "Interviews 7 Tage",
        stale: "Veraltete Entwürfe",
        source: "Quellenverteilung",
        asOf: "Stand",
        noData: "Keine Daten",
      }
    : {
        title: "Career Intelligence",
        scope: "Authorized snapshot",
        total: "Applications",
        active: "Active",
        drafts: "Drafts",
        response: "Response rate",
        interviews: "Interviews",
        offers: "Offers",
        overdue: "Overdue follow-ups",
        next7: "Follow-ups next 7 days",
        interviews7: "Interviews next 7 days",
        stale: "Stale drafts",
        source: "Source distribution",
        asOf: "As of",
        noData: "No data",
      };
  const sourceEntries = Object.entries(dashboard.sourceDistribution);
  return (
    <section className="career-dashboard" aria-labelledby="career-dashboard-title">
      <header className="career-dashboard__head">
        <div>
          <h3 id="career-dashboard-title">{copy.title}</h3>
          <p>{dashboard.scope.population} · {dashboard.scope.timezone}</p>
        </div>
        <span className="career-dashboard__scope">{copy.asOf}: {dashboard.scope.asOf}</span>
      </header>
      <div className="career-dashboard__grid">
        <Metric label={copy.total} metric={dashboard.totalApplications} />
        <Metric label={copy.active} metric={dashboard.activeApplications} />
        <Metric label={copy.drafts} metric={dashboard.drafts} />
        <Metric label={copy.response} metric={dashboard.responseRate} />
        <Metric label={copy.interviews} metric={dashboard.interviewCount} />
        <Metric label={copy.offers} metric={dashboard.offerCount} />
        <Metric label={copy.overdue} metric={dashboard.overdueFollowUps} />
        <Metric label={copy.next7} metric={dashboard.followUpsNext7Days} />
        <Metric label={copy.interviews7} metric={dashboard.upcomingInterviews7} />
        <Metric label={copy.stale} metric={dashboard.staleDrafts} />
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
