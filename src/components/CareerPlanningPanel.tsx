import { useId, useState } from "react";
import { useLang } from "../i18n";
import type { CareerPlanningV1, PlanningItemKind, PlanningItemV1 } from "../lib/career/planning";
import "../career-planning-collapsible.css";

interface Props {
  planning: CareerPlanningV1;
  /** Optional data hook (K13): open the referenced application in the workspace. */
  onOpenApplication?: (applicationId: string) => void;
}

type PlanningGroupId = "overdue" | "today" | "upcoming" | "scheduled" | "past";

interface PlanningGroup {
  id: PlanningGroupId;
  label: string;
  items: PlanningItemV1[];
}

function formatPlanningDate(dueOn: string, locale: string): string {
  const match = dueOn.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dueOn;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (!Number.isFinite(date.getTime())) return dueOn;
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

export default function CareerPlanningPanel({ planning, onOpenApplication }: Props) {
  const { lang } = useLang();
  const locale = lang === "de" ? "de-DE" : "en-GB";
  const baseId = useId();
  const [expanded, setExpanded] = useState(false);
  const detailsId = `${baseId}-details`;
  const copy = lang === "de"
    ? {
        title: "Fristen & Kalender",
        empty: "Keine offenen Einträge.",
        deadline: "Fristen",
        followUp: "Wiedervorlagen",
        interview: "Interviews",
        overdue: "Überfällig",
        showSchedule: "Terminübersicht anzeigen",
        hideSchedule: "Terminübersicht ausblenden",
        kindDeadline: "Frist",
        kindFollowUp: "Follow-up",
        kindInterview: "Termin",
        groups: {
          overdue: "Überfällig",
          today: "Heute",
          upcoming: "Demnächst",
          scheduled: "Konkrete Termine",
          past: "Frühere Termine",
        },
      }
    : {
        title: "Deadlines & Calendar",
        empty: "No open items.",
        deadline: "Deadlines",
        followUp: "Follow-ups",
        interview: "Interviews",
        overdue: "Overdue",
        showSchedule: "Show schedule",
        hideSchedule: "Hide schedule",
        kindDeadline: "Deadline",
        kindFollowUp: "Follow-up",
        kindInterview: "Appointment",
        groups: {
          overdue: "Overdue",
          today: "Today",
          upcoming: "Upcoming",
          scheduled: "Scheduled appointments",
          past: "Past appointments",
        },
      };

  const kindLabel = (kind: PlanningItemKind): string =>
    kind === "deadline" ? copy.kindDeadline : kind === "followUp" ? copy.kindFollowUp : copy.kindInterview;

  const sortedItems = [...planning.items].sort(
    (a, b) => a.dueOn.localeCompare(b.dueOn) || a.id.localeCompare(b.id)
  );
  const groupItems = (id: PlanningGroupId): PlanningItemV1[] =>
    sortedItems.filter((item) => {
      if (item.overdue) return id === "overdue";
      if (item.dueOn === planning.asOf) return id === "today";
      if (item.dueOn > planning.asOf) {
        if (item.kind === "interview") return id === "scheduled";
        return id === "upcoming";
      }
      // Non-overdue past items (e.g. past interviews keep overdue=false in
      // planning data): never label them as upcoming; date stays visible.
      return id === "past";
    });
  const groups: PlanningGroup[] = ([
    ["overdue", copy.groups.overdue],
    ["today", copy.groups.today],
    ["upcoming", copy.groups.upcoming],
    ["scheduled", copy.groups.scheduled],
    ["past", copy.groups.past],
  ] as const)
    .map(([id, label]) => ({ id, label, items: groupItems(id) }))
    .filter((group) => group.items.length > 0);

  return (
    <section className="career-planning" aria-labelledby={`${baseId}-title`}>
      <div className="career-planning__head">
        <h4 id={`${baseId}-title`}>{copy.title}</h4>
        <span>{planning.asOf} · {planning.timezone}</span>
      </div>
      <div className="career-planning__counts">
        <span className="career-planning__count">{copy.deadline}: {planning.counts.deadlines}</span>
        <span className="career-planning__count">{copy.followUp}: {planning.counts.followUps}</span>
        <span className="career-planning__count">{copy.interview}: {planning.counts.interviews}</span>
        <span
          className="career-planning__count career-planning__count--overdue"
          data-overdue={planning.counts.overdue > 0 ? "true" : undefined}
        >
          {copy.overdue}: {planning.counts.overdue}
        </span>
      </div>
      <button
        type="button"
        className="career-planning__toggle"
        aria-expanded={expanded}
        aria-controls={detailsId}
        onClick={() => setExpanded((value) => !value)}
      >
        <span className="career-planning__toggle-chevron" aria-hidden="true" />
        <span>{expanded ? copy.hideSchedule : copy.showSchedule}</span>
      </button>
      <div id={detailsId} className="career-planning__details" hidden={!expanded}>
        {expanded && (planning.items.length === 0 ? <p className="career-planning__empty">{copy.empty}</p> : (
          <div className="career-planning__groups">
            {groups.map((group) => {
              const headingId = `${baseId}-group-${group.id}`;
              return (
                <section
                  key={group.id}
                  className={`career-planning__group career-planning__group--${group.id}`}
                  aria-labelledby={headingId}
                >
                  <h5 id={headingId} className="career-planning__group-title">{group.label}</h5>
                  <ul className="career-planning__list">
                    {group.items.map((item) => {
                      const content = (
                        <>
                          <span className="career-planning__kind">{kindLabel(item.kind)}</span>
                          <strong className="career-planning__item-title">{item.title}</strong>
                          <time className="career-planning__date" dateTime={item.dueOn}>
                            {formatPlanningDate(item.dueOn, locale)}
                          </time>
                          {item.overdue && <span className="career-planning__overdue">{copy.overdue}</span>}
                        </>
                      );
                      return (
                        <li
                          key={item.id}
                          className={`career-planning__item is-${item.priority}${
                            item.overdue ? ' career-planning__item--overdue' : ''
                          }`}
                          data-overdue={item.overdue ? 'true' : undefined}
                        >
                          {onOpenApplication ? (
                            <button
                              type="button"
                              className="career-planning__item-open"
                              onClick={() => onOpenApplication(item.applicationId)}
                            >
                              {content}
                            </button>
                          ) : (
                            content
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        ))}
        {expanded && planning.warnings.length > 0 && <ul className="career-planning__warnings">{planning.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}
      </div>
    </section>
  );
}
