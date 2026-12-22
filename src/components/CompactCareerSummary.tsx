import { useEffect, useId, useMemo, useState } from 'react';
import type { JSX } from 'react';
import { useLang } from '../i18n';
import type { Lang } from '../i18n';
import { useCareerDashboardTheme } from '../hooks/useCareerDashboardTheme';
import type { ApplicationStatus } from '../lib/applications/contractTypes';
import {
  ApplicationRepositoryError,
  type ApplicationRepository,
} from '../lib/applications/repositoryTypes';
import type { SessionApplicationV1 } from '../lib/applications/sessionApplications';
import { buildCareerDashboardChartData } from '../lib/career/dashboardAnalytics';
import { formatShare } from './career/CareerTooltip';
import { careerStatusLabel, careerStatusMeta } from './career/careerDashboardStatus';

export interface CompactCareerSummaryProps {
  repository: ApplicationRepository;
  /** Demo mode only: marks the analytics scope as synthetic and shows a label. */
  synthetic?: boolean;
  refreshToken?: number;
  onOpenDashboard: () => void;
  onOpenStatus: (status: ApplicationStatus) => void;
  onOpenMocef?: () => void;
  className?: string;
  /** True while the application repository/source is still being initialized (e.g. RIS capability probe). */
  sourcePending?: boolean;
}

type SummaryPhase =
  | 'uninitialized'
  | 'initial-loading'
  | 'loaded-empty'
  | 'loaded-with-data'
  | 'refreshing'
  | 'error-unavailable';
type DataState = 'loading' | 'error' | 'empty' | 'ready';

interface SummaryState {
  repository: ApplicationRepository | null;
  phase: SummaryPhase;
  applications: SessionApplicationV1[];
  truncated: boolean;
}

interface Copy {
  readonly eyebrow: string;
  readonly title: string;
  readonly synthetic: string;
  readonly openDashboard: string;
  readonly openDashboardAria: string;
  readonly openMocef: string;
  readonly loading: string;
  readonly refreshing: string;
  readonly error: string;
  readonly retry: string;
  readonly empty: string;
  readonly tableCaption: string;
  readonly columnStatus: string;
  readonly columnCount: string;
  readonly columnPercent: string;
  readonly totalLabel: string;
  readonly na: string;
  readonly openStatusHint: string;
  readonly donutAria: string;
  readonly applicationsUnit: string;
  readonly partial: string;
}

const COPY: Readonly<Record<Lang, Copy>> = {
  de: {
    eyebrow: 'Career Intelligence',
    title: 'Meine Bewerbungen',
    synthetic: 'Synthetisch',
    openDashboard: 'Career Dashboard',
    openDashboardAria: 'Career Dashboard öffnen',
    openMocef: 'MOCEF-Austausch',
    loading: 'Bewerbungen werden geladen…',
    refreshing: 'Bewerbungen werden aktualisiert…',
    error: 'Bewerbungen konnten nicht geladen werden.',
    retry: 'Erneut laden',
    empty: 'Noch keine Bewerbungen vorhanden.',
    tableCaption: 'Alle sieben Bewerbungsstatus',
    columnStatus: 'Status',
    columnCount: 'Anzahl',
    columnPercent: 'Prozent',
    totalLabel: 'Bewerbungen',
    na: 'k. A.',
    openStatusHint: 'Bewerbungen mit diesem Status öffnen',
    donutAria: 'Statusverteilung der Bewerbungen: {total} insgesamt',
    applicationsUnit: 'Bewerbungen',
    partial: 'Weitere Bewerbungen konnten nicht vollständig geladen werden.',
  },
  en: {
    eyebrow: 'Career Intelligence',
    title: 'My applications',
    synthetic: 'Synthetic',
    openDashboard: 'Career Dashboard',
    openDashboardAria: 'Open Career Dashboard',
    openMocef: 'MOCEF exchange',
    loading: 'Loading applications…',
    refreshing: 'Refreshing applications…',
    error: 'Applications could not be loaded.',
    retry: 'Retry',
    empty: 'No applications yet.',
    tableCaption: 'All seven application statuses',
    columnStatus: 'Status',
    columnCount: 'Count',
    columnPercent: 'Percent',
    totalLabel: 'Applications',
    na: 'N/A',
    openStatusHint: 'Open applications with this status',
    donutAria: 'Application status distribution: {total} total',
    applicationsUnit: 'applications',
    partial: 'Further applications could not be fully loaded.',
  },
};

const DONUT_CX = 60;
const DONUT_CY = 60;
const DONUT_RADIUS = 44;
const DONUT_STROKE = 16;

/**
 * JM-CAREER-DASHBOARD-ANALYTICS-01 (WG-C) — compact career summary card.
 *
 * Reads applications exclusively through the supplied ApplicationRepository
 * (no browser storage reads/writes for application data) and derives every
 * count/share from the shared dashboard analytics selector.
 */
export default function CompactCareerSummary({
  repository,
  synthetic = false,
  refreshToken,
  onOpenDashboard,
  onOpenStatus,
  onOpenMocef,
  className,
  sourcePending = false,
}: CompactCareerSummaryProps): JSX.Element {
  const { lang } = useLang();
  const { effectiveTheme } = useCareerDashboardTheme();
  const copy = COPY[lang];
  const titleId = useId();

  const [asOf] = useState(() => new Date().toISOString());
  const [timezone] = useState(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Berlin';
    } catch {
      return 'Europe/Berlin';
    }
  });

  const [state, setState] = useState<SummaryState>({
    repository: null,
    phase: 'uninitialized',
    applications: [],
    truncated: false,
  });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    if (sourcePending) {
      setState({ repository, phase: 'uninitialized', applications: [], truncated: false });
      return;
    }
    let active = true;
    const controller = new AbortController();
    setState((previous) => {
      const canRefresh =
        previous.repository === repository &&
        (previous.phase === 'loaded-empty' ||
          previous.phase === 'loaded-with-data' ||
          previous.phase === 'refreshing');
      if (canRefresh) return { ...previous, phase: 'refreshing' };
      return { repository, phase: 'initial-loading', applications: [], truncated: false };
    });

    const loadAllPages = async () => {
      const items: SessionApplicationV1[] = [];
      const seenCursors = new Set<string>();
      let cursor: string | null = null;
      let pageCapReached = false;
      for (let pageIndex = 0; pageIndex < 100; pageIndex += 1) {
        const page = await repository.list({
          signal: controller.signal,
          ...(cursor ? { cursor } : {}),
        });
        if (!active) return null;
        if (Array.isArray(page.items)) items.push(...page.items);
        const nextCursor = page.nextCursor;
        if (!nextCursor) break;
        if (seenCursors.has(nextCursor)) break;
        seenCursors.add(nextCursor);
        cursor = nextCursor;
        if (pageIndex === 99) pageCapReached = true;
      }
      return { items, pageCapReached };
    };

    loadAllPages()
      .then((result) => {
        if (!active || !result) return;
        setState({
          repository,
          phase: result.items.length === 0 ? 'loaded-empty' : 'loaded-with-data',
          applications: result.items,
          truncated: result.pageCapReached,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApplicationRepositoryError && error.code === 'aborted') return;
        setState({ repository, phase: 'error-unavailable', applications: [], truncated: false });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [repository, refreshToken, loadAttempt, sourcePending]);

  const ownsRepository = state.repository === repository;
  const phase: SummaryPhase = sourcePending || !ownsRepository ? 'uninitialized' : state.phase;
  const applications: SessionApplicationV1[] =
    phase === 'uninitialized' || phase === 'initial-loading' || phase === 'error-unavailable'
      ? []
      : state.applications;
  const truncated =
    phase === 'loaded-empty' || phase === 'loaded-with-data' || phase === 'refreshing'
      ? state.truncated
      : false;
  const dataState: DataState =
    phase === 'loaded-with-data'
      ? 'ready'
      : phase === 'loaded-empty'
        ? 'empty'
        : phase === 'error-unavailable'
          ? 'error'
          : phase === 'refreshing'
            ? state.applications.length === 0
              ? 'empty'
              : 'ready'
            : 'loading';
  const busy =
    phase === 'uninitialized' || phase === 'initial-loading' || phase === 'refreshing';
  const showBody =
    phase === 'loaded-empty' || phase === 'loaded-with-data' || phase === 'refreshing';

  const chartData = useMemo(
    () =>
      buildCareerDashboardChartData({
        applications,
        context: null,
        scope: {
          asOf,
          timezone,
          population: 'authorized-snapshot',
          ...(synthetic ? { synthetic: true } : {}),
        },
        timeframe: 'all',
        bucket: 'month',
      }),
    [applications, asOf, timezone, synthetic],
  );

  const rootClassName = ['career-dashboard', 'career-summary-card', className]
    .filter(Boolean)
    .join(' ');

  const total = chartData.filteredApplications;

  // Dash proportions come straight from the analytics share (never re-derived).
  let cumulativeShare = 0;
  const donutSegments = chartData.statusDistribution.map((entry) => {
    const meta = careerStatusMeta(entry.status);
    const percent = entry.share === null ? 0 : entry.share * 100;
    const offset = -cumulativeShare;
    cumulativeShare += percent;
    return { entry, meta, percent, offset };
  });

  return (
    <section
      className={rootClassName}
      data-career-theme={effectiveTheme}
      data-state={dataState}
      data-phase={phase}
      data-synthetic={synthetic ? 'true' : 'false'}
      aria-labelledby={titleId}
      aria-busy={busy ? 'true' : 'false'}
    >
      <header className="career-summary-card__head">
        <div className="career-summary-card__heading">
          <span className="career-summary-card__eyebrow">{copy.eyebrow}</span>
          <h2 id={titleId} className="career-summary-card__title">
            {copy.title}
          </h2>
          {synthetic ? (
            <span className="career-summary-card__synthetic">{copy.synthetic}</span>
          ) : null}
        </div>
        <div className="career-summary-card__actions">
          <button
            type="button"
            className="career-summary-card__open-dashboard"
            aria-label={copy.openDashboardAria}
            onClick={onOpenDashboard}
          >
            {copy.openDashboard} <span aria-hidden="true">→</span>
          </button>
          {onOpenMocef ? (
            <a
              href="/profil?tab=applications#mocef-workspace"
              className="career-summary-card__open-mocef"
              onClick={(event) => {
                event.preventDefault();
                onOpenMocef();
              }}
            >
              {copy.openMocef} <span aria-hidden="true">→</span>
            </a>
          ) : null}
        </div>
      </header>

      {phase === 'uninitialized' || phase === 'initial-loading' ? (
        <div className="career-summary-card__state" role="status">
          <p className="career-summary-card__state-message">{copy.loading}</p>
        </div>
      ) : null}

      {phase === 'error-unavailable' ? (
        <div className="career-summary-card__state career-summary-card__state--error">
          <p role="alert" className="career-summary-card__error-text">
            {copy.error}
          </p>
          <button
            type="button"
            className="career-summary-card__retry"
            onClick={() => {
              setState({ repository, phase: 'initial-loading', applications: [], truncated: false });
              setLoadAttempt((attempt) => attempt + 1);
            }}
          >
            {copy.retry}
          </button>
        </div>
      ) : null}

      {showBody ? (
        <div className="career-summary-card__body">
          {phase === 'refreshing' ? (
            <p className="career-summary-card__refreshing" role="status">
              {copy.refreshing}
            </p>
          ) : null}
          {applications.length === 0 ? (
            <p className="career-summary-card__empty">{copy.empty}</p>
          ) : null}

          <div
            className="career-summary-card__donut"
            role="img"
            aria-label={copy.donutAria.replace('{total}', String(total))}
          >
            <svg
              className="career-summary-card__donut-svg"
              viewBox="0 0 120 120"
              aria-hidden="true"
              focusable="false"
            >
              <circle
                className="career-summary-card__donut-track"
                cx={DONUT_CX}
                cy={DONUT_CY}
                r={DONUT_RADIUS}
                fill="none"
                strokeWidth={DONUT_STROKE}
              />
              {donutSegments.map(({ entry, meta, percent, offset }) => (
                <circle
                  key={entry.status}
                  className="career-summary-card__donut-seg"
                  data-status={meta.key}
                  cx={DONUT_CX}
                  cy={DONUT_CY}
                  r={DONUT_RADIUS}
                  fill="none"
                  strokeWidth={DONUT_STROKE}
                  strokeLinecap="butt"
                  pathLength={100}
                  strokeDasharray={`${percent} ${100 - percent}`}
                  strokeDashoffset={offset}
                  transform={`rotate(-90 ${DONUT_CX} ${DONUT_CY})`}
                  style={{ stroke: `var(--cd-status-${meta.key})` }}
                />
              ))}
            </svg>
            <div className="career-summary-card__donut-center" aria-hidden="true">
              <strong>{total}</strong>
              <span>{copy.totalLabel}</span>
            </div>
          </div>

          <div className="career-summary-card__table-wrap">
            <table className="career-summary-card__table">
              <caption>{copy.tableCaption}</caption>
              <thead>
                <tr>
                  <th scope="col">{copy.columnStatus}</th>
                  <th scope="col">{copy.columnCount}</th>
                  <th scope="col">{copy.columnPercent}</th>
                </tr>
              </thead>
              <tbody>
                {chartData.statusDistribution.map((entry) => {
                  const meta = careerStatusMeta(entry.status);
                  const label = careerStatusLabel(meta, lang);
                  const shareText = formatShare(entry.share, lang, copy.na);
                  const countText =
                    lang === 'de'
                      ? `${entry.count} ${copy.applicationsUnit}`
                      : `${entry.count} ${
                          entry.count === 1 ? 'application' : 'applications'
                        }`;
                  const buttonLabel = `${label}: ${countText}, ${shareText}. ${copy.openStatusHint}`;
                  return (
                    <tr key={entry.status} data-status={meta.key}>
                      <td>
                        <button
                          type="button"
                          className="career-summary-card__status-button"
                          aria-label={buttonLabel}
                          onClick={() => onOpenStatus(entry.status)}
                        >
                          <span
                            className="career-summary-card__status-dot"
                            aria-hidden="true"
                            style={{ background: `var(--cd-status-${meta.key})` }}
                          />
                          <span>{label}</span>
                        </button>
                      </td>
                      <td className="career-summary-card__count">{entry.count}</td>
                      <td className="career-summary-card__share">{shareText}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {truncated && showBody ? (
        <p
          className="career-summary-card__partial"
          role="note"
          data-truncated="true"
        >
          {copy.partial}
        </p>
      ) : null}
    </section>
  );
}
