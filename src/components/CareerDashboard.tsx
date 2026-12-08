import { useLang } from "../i18n";
import { formatMetric, type CareerDashboard as CareerDashboardModel, type CareerDashboardMetric } from "../lib/career/dashboard";

interface Props {
  dashboard: CareerDashboardModel;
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
        na: "k. A.",
        synthetic: "Synthetisch",
        unitCount: "Anzahl",
        unitRatio: "Anteil",
        unitDays: "Tage",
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
        na: "N/A",
        synthetic: "Synthetic",
        unitCount: "count",
        unitRatio: "ratio",
        unitDays: "days",
      };
  const sourceEntries = Object.entries(dashboard.sourceDistribution);
  return (
    <section className="career-dashboard" aria-labelledby="career-dashboard-title">
      <header className="career-dashboard__head">
        <div>
          <h3 id="career-dashboard-title">{copy.title}</h3>
          <p>{copy.scope} · {dashboard.scope.timezone}{dashboard.scope.synthetic ? ` · ${copy.synthetic}` : ""}</p>
        </div>
        <span className="career-dashboard__scope">{copy.asOf}: {dashboard.scope.asOf} · {dashboard.scope.timezone}</span>
      </header>
      <div className="career-dashboard__grid">
        <Metric label={copy.total} metric={dashboard.totalApplications} unit={dashboard.totalApplications.unit === "days" ? copy.unitDays : dashboard.totalApplications.unit === "ratio" ? copy.unitRatio : copy.unitCount} naLabel={copy.na} />
        <Metric label={copy.active} metric={dashboard.activeApplications} unit={dashboard.activeApplications.unit === "days" ? copy.unitDays : dashboard.activeApplications.unit === "ratio" ? copy.unitRatio : copy.unitCount} naLabel={copy.na} />
        <Metric label={copy.drafts} metric={dashboard.drafts} unit={dashboard.drafts.unit === "days" ? copy.unitDays : dashboard.drafts.unit === "ratio" ? copy.unitRatio : copy.unitCount} naLabel={copy.na} />
        <Metric label={copy.response} metric={dashboard.responseRate} unit={dashboard.responseRate.unit === "days" ? copy.unitDays : dashboard.responseRate.unit === "ratio" ? copy.unitRatio : copy.unitCount} naLabel={copy.na} />
        <Metric label={copy.interviews} metric={dashboard.interviewCount} unit={dashboard.interviewCount.unit === "days" ? copy.unitDays : dashboard.interviewCount.unit === "ratio" ? copy.unitRatio : copy.unitCount} naLabel={copy.na} />
        <Metric label={copy.offers} metric={dashboard.offerCount} unit={dashboard.offerCount.unit === "days" ? copy.unitDays : dashboard.offerCount.unit === "ratio" ? copy.unitRatio : copy.unitCount} naLabel={copy.na} />
        <Metric label={copy.overdue} metric={dashboard.overdueFollowUps} unit={dashboard.overdueFollowUps.unit === "days" ? copy.unitDays : dashboard.overdueFollowUps.unit === "ratio" ? copy.unitRatio : copy.unitCount} naLabel={copy.na} />
        <Metric label={copy.next7} metric={dashboard.followUpsNext7Days} unit={dashboard.followUpsNext7Days.unit === "days" ? copy.unitDays : dashboard.followUpsNext7Days.unit === "ratio" ? copy.unitRatio : copy.unitCount} naLabel={copy.na} />
        <Metric label={copy.interviews7} metric={dashboard.upcomingInterviews7} unit={dashboard.upcomingInterviews7.unit === "days" ? copy.unitDays : dashboard.upcomingInterviews7.unit === "ratio" ? copy.unitRatio : copy.unitCount} naLabel={copy.na} />
        <Metric label={copy.stale} metric={dashboard.staleDrafts} unit={dashboard.staleDrafts.unit === "days" ? copy.unitDays : dashboard.staleDrafts.unit === "ratio" ? copy.unitRatio : copy.unitCount} naLabel={copy.na} />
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
