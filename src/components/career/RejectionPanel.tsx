import type { Lang } from "../../i18n";
import type { CareerChartInteractions, CareerTooltipModel } from "./CareerTooltip";
import { formatCount, formatShare } from "./CareerTooltip";
import type { CareerDashboardDrillDown } from "./careerDashboardTypes";

export interface RejectionPanelCopy {
  readonly eyebrow: string;
  readonly sizeChip: string;
  readonly ofLabel: string;
  readonly unit: string;
  readonly hint: string;
  readonly empty: string;
}

export interface RejectionPanelProps {
  readonly count: number;
  readonly total: number;
  readonly lang: Lang;
  readonly copy: RejectionPanelCopy;
  readonly naLabel: string;
  readonly tooltipFor: (count: number, share: number | null, total: number) => CareerTooltipModel;
  readonly interactions: CareerChartInteractions;
}

const RING_CX = 43;
const RING_CY = 43;
const RING_R = 27;

/**
 * Compact copper rejection panel — recessed and about half the area of the
 * comparable analytics panels, but every exact number stays available in the
 * tooltip and in the accessible name.
 */
export default function RejectionPanel({
  count,
  total,
  lang,
  copy,
  naLabel,
  tooltipFor,
  interactions,
}: RejectionPanelProps) {
  const share: number | null = total === 0 ? null : count / total;
  const percent = share === null ? naLabel : formatShare(share, lang, naLabel);
  const model = tooltipFor(count, share, total);
  const drill: CareerDashboardDrillDown = {
    kind: "status",
    status: "rejected",
    label: lang === "de" ? "Absagen" : "Rejections",
  };
  const label =
    total === 0
      ? `${copy.eyebrow}: ${copy.empty}`
      : `${copy.eyebrow}: ${formatCount(count)} · ${percent} · ${copy.ofLabel} ${formatCount(total)}`;
  const dash = share === null ? 0 : share * 100;

  return (
    <article
      className="career-dashboard__panel career-dashboard__rejection-panel"
      role="button"
      tabIndex={0}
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
    >
      <div className="career-dashboard__rej-head">
        <span className="career-dashboard__eyebrow career-dashboard__eyebrow--copper">
          <span className="career-dashboard__legend-dot" data-status="rejected" aria-hidden="true" />
          {copy.eyebrow}
        </span>
        <span className="career-dashboard__size-chip">{copy.sizeChip}</span>
      </div>
      <div className="career-dashboard__rej-body">
        <div className="career-dashboard__rej-ring">
          <svg viewBox="0 0 86 86" aria-hidden="true" focusable="false">
            <circle
              cx={RING_CX}
              cy={RING_CY}
              r={RING_R}
              fill="none"
              style={{ stroke: "var(--cd-status-rejected)" }}
              strokeWidth={8}
              opacity={0.18}
              transform={`rotate(-90 ${RING_CX} ${RING_CY})`}
            />
            <circle
              cx={RING_CX}
              cy={RING_CY}
              r={RING_R}
              fill="none"
              style={{ stroke: "var(--cd-status-rejected)" }}
              strokeWidth={8}
              pathLength={100}
              strokeDasharray={`${dash} ${100 - dash}`}
              strokeLinecap="butt"
              transform={`rotate(-90 ${RING_CX} ${RING_CY})`}
            />
          </svg>
          <span>{formatCount(count)}</span>
        </div>
        <div className="career-dashboard__rej-copy">
          <strong>{percent}</strong>
          <span>
            {formatCount(count)} {copy.ofLabel} {formatCount(total)} {copy.unit}
          </span>
          <small>{total === 0 ? copy.empty : copy.hint}</small>
        </div>
      </div>
    </article>
  );
}
