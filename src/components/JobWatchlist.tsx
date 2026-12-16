import { useEffect, useRef, useState } from "react";
import type { Job } from "../types";
import { useLang } from "../i18n";
import { formatGermanLocation } from "../lib/location";
import { safeExternalUrl } from "../lib/safeExternalUrl";
import {
  snapshotToJob,
  type WatchlistJobSnapshot,
} from "../lib/jobWatchlist";
import SourceBadge from "./SourceBadge";
import JobDetailDialog from "./JobDetailDialog";
import type {
  JobApplicationStatusEntry,
  JobApplicationStatusReadState,
} from "./Results";

interface Props {
  entries: WatchlistJobSnapshot[];
  onRemove: (slug: string) => void;
  onGenerateLetter?: (job: Job, prepare: string) => void;
  onAtsEvaluate?: (job: Job, descriptionOrigin?: "original" | "reloaded") => void;
  translationModel?: string | null;
  applicationStatuses?: Record<string, JobApplicationStatusEntry>;
  applicationStatusReadState?: JobApplicationStatusReadState;
  onApply?: (job: Job) => void;
  onOpenApplication?: (jobId: string, localId: string) => void;
  /**
   * Incremented by the search flow on a genuinely new search attempt. The
   * watchlist collapses again only when this signal changes, never on ordinary
   * re-renders. Collapse state stays local UI state (no durable storage).
   */
  collapseSignal?: number;
}

// UX-02: compact bounded presentation. The first entries are shown at once;
// the rest are revealed explicitly instead of creating a nested scroll area.
export const WATCHLIST_INITIAL_VISIBLE_COUNT = 6;

export default function JobWatchlist({
  entries,
  onRemove,
  onGenerateLetter,
  onAtsEvaluate,
  translationModel = null,
  applicationStatuses = {},
  applicationStatusReadState = "idle",
  onApply,
  onOpenApplication,
  collapseSignal = 0,
}: Props) {
  const { t } = useLang();
  const [detailJob, setDetailJob] = useState<Job | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [showAllEntries, setShowAllEntries] = useState(false);
  const previousCollapseSignalRef = useRef(collapseSignal);

  useEffect(() => {
    if (collapseSignal === previousCollapseSignalRef.current) return;
    previousCollapseSignalRef.current = collapseSignal;
    setExpanded(false);
    setShowAllEntries(false);
  }, [collapseSignal]);

  const hasEntries = entries.length > 0;
  const hiddenEntryCount = Math.max(0, entries.length - WATCHLIST_INITIAL_VISIBLE_COUNT);
  const visibleEntries = showAllEntries
    ? entries
    : entries.slice(0, WATCHLIST_INITIAL_VISIBLE_COUNT);

  return (
    <section
      id="watchlist"
      className="job-watchlist"
      aria-label={t("watchlist.sectionAria")}
      data-watchlist-count={entries.length}
      data-watchlist-expanded={expanded ? "true" : "false"}
    >
      <div className="job-watchlist__header">
        <div className="job-watchlist__heading">
          <h2>{t("watchlist.title")}</h2>
          <span className="watchlist-count" role="status" aria-live="polite">
            {t("watchlist.count", { count: entries.length })}
          </span>
        </div>
        {hasEntries && (
          <button
            type="button"
            className="job-watchlist__toggle"
            aria-expanded={expanded}
            aria-controls="watchlist-panel"
            onClick={() => setExpanded((value) => !value)}
          >
            <span className="job-watchlist__chevron" aria-hidden="true" />
            {expanded ? t("watchlist.hide") : t("watchlist.show")}
          </button>
        )}
      </div>

      {!hasEntries ? (
        <p className="job-watchlist__empty">{t("watchlist.empty")}</p>
      ) : (
        <div
          id="watchlist-panel"
          className="job-watchlist__panel"
          hidden={!expanded}
        >
          <ul className="job-watchlist__list">
            {visibleEntries.map((entry) => {
              const job = snapshotToJob(entry);
              const title = job.title || t("match.unknownRole");
              const location = formatGermanLocation(job.location) || t("match.locationNotStated");
              const postingUrl = safeExternalUrl(job.url);
              const applicationStatus = applicationStatuses[entry.slug] ?? null;
              const applicationStatusUnknown =
                !applicationStatus && applicationStatusReadState === "unavailable";
              return (
                <li key={entry.slug} className="watchlist-card" data-watchlist-slug={entry.slug}>
                  <div className="watchlist-card__head">
                    <h3>{title}</h3>
                    {job.company_name && <span className="company">{job.company_name}</span>}
                  </div>
                  <div className="meta">
                    <span>{location}</span>
                    <SourceBadge sources={job.source} />
                    {applicationStatus ? (
                      onOpenApplication ? (
                        <button
                          type="button"
                          className={`applications-status-pill applications-status-pill--${applicationStatus.status} application-status-badge`}
                          aria-label={t("applications.apply.openAria", {
                            title,
                            status: t(`applications.status.${applicationStatus.status}`),
                          })}
                          onClick={() => onOpenApplication(entry.slug, applicationStatus.localId)}
                        >
                          {t(`applications.status.${applicationStatus.status}`)}
                        </button>
                      ) : (
                        <span className={`applications-status-pill applications-status-pill--${applicationStatus.status} application-status-badge`}>
                          {t(`applications.status.${applicationStatus.status}`)}
                        </span>
                      )
                    ) : applicationStatusUnknown ? (
                      <span
                        className="applications-status-pill application-status-badge application-status-badge--unknown"
                        role="status"
                      >
                        {t("applications.apply.statusUnknown")}
                      </span>
                    ) : null}
                  </div>
                  <div className="job-actions">
                    {postingUrl && (
                      <a
                        className="apply-link job-action--secondary"
                        href={postingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t("match.viewPosting")}
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn-ghost job-action--primary"
                      aria-haspopup="dialog"
                      aria-label={`${t("jobDetail.open")}: ${title}`}
                      onClick={() => setDetailJob(job)}
                    >
                      {t("jobDetail.open")}
                    </button>
                    {onGenerateLetter && (
                      <button
                        type="button"
                        className="letter-btn job-action--secondary"
                        onClick={() => onGenerateLetter(job, "")}
                      >
                        {t("match.generateLetter")}
                      </button>
                    )}
                    {onAtsEvaluate && (
                      <button
                        type="button"
                        className="ats-evaluate-btn job-action--secondary"
                        onClick={() => onAtsEvaluate(job)}
                      >
                        {t("match.atsEvaluate")}
                      </button>
                    )}
                    {onApply && !applicationStatus && (
                      <button
                        type="button"
                        className="application-apply-btn job-action--secondary"
                        onClick={() => onApply(job)}
                      >
                        {t("applications.apply.action")}
                      </button>
                    )}
                    <button
                      type="button"
                      className="watchlist-remove job-action--secondary"
                      aria-label={t("watchlist.removeAria", { title })}
                      onClick={() => onRemove(entry.slug)}
                    >
                      {t("watchlist.remove")}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {hiddenEntryCount > 0 && (
            <button
              type="button"
              className="job-watchlist__more"
              aria-expanded={showAllEntries}
              onClick={() => setShowAllEntries((value) => !value)}
            >
              {showAllEntries
                ? t("watchlist.showLess")
                : t("watchlist.showMore", { count: hiddenEntryCount })}
            </button>
          )}
        </div>
      )}

      {detailJob && (
        <JobDetailDialog
          job={detailJob}
          translationModel={translationModel}
          applicationStatus={applicationStatuses[detailJob.slug] ?? null}
          applicationStatusUnknown={
            !applicationStatuses[detailJob.slug] && applicationStatusReadState === "unavailable"
          }
          onOpenApplication={onOpenApplication}
          onApply={onApply}
          onClose={() => setDetailJob(null)}
          onGenerateLetter={(job, prepare) => {
            setDetailJob(null);
            onGenerateLetter?.(job, prepare);
          }}
          onAtsEvaluate={(job, origin) => {
            setDetailJob(null);
            onAtsEvaluate?.(job, origin);
          }}
        />
      )}
    </section>
  );
}
