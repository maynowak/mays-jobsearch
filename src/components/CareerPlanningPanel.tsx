import { useLang } from "../i18n";
import type { CareerPlanningV1 } from "../lib/career/planning";

export default function CareerPlanningPanel({ planning }: { planning: CareerPlanningV1 }) {
  const { lang } = useLang();
  const copy = lang === "de"
    ? { title: "Fristen & Kalender", empty: "Keine offenen Einträge.", deadline: "Frist", followUp: "Wiedervorlage", interview: "Interview", overdue: "Überfällig" }
    : { title: "Deadlines & Calendar", empty: "No open items.", deadline: "Deadline", followUp: "Follow-up", interview: "Interview", overdue: "Overdue" };
  return (
    <section className="career-planning" aria-labelledby="career-planning-title">
      <div className="career-planning__head">
        <h3 id="career-planning-title">{copy.title}</h3>
        <span>{planning.asOf} · {planning.timezone}</span>
      </div>
      <div className="career-planning__counts">
        <span>{copy.deadline}: {planning.counts.deadlines}</span>
        <span>{copy.followUp}: {planning.counts.followUps}</span>
        <span>{copy.interview}: {planning.counts.interviews}</span>
        <span>{copy.overdue}: {planning.counts.overdue}</span>
      </div>
      {planning.items.length === 0 ? <p>{copy.empty}</p> : (
        <ul className="career-planning__list">
          {planning.items.map((item) => (
            <li key={item.id} className={`career-planning__item is-${item.priority}`}>
              <span className="career-planning__kind">{item.kind === "deadline" ? copy.deadline : item.kind === "followUp" ? copy.followUp : copy.interview}</span>
              <strong>{item.title}</strong>
              <time dateTime={item.dueOn}>{item.dueOn}</time>
              {item.overdue && <span className="career-planning__overdue">{copy.overdue}</span>}
            </li>
          ))}
        </ul>
      )}
      {planning.warnings.length > 0 && <ul className="career-planning__warnings">{planning.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}
    </section>
  );
}
