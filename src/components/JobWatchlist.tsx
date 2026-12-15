import { useState } from "react";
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
}

const PREVIEW_MAX = 200;

function buildPlainPreview(snapshot: WatchlistJobSnapshot): string {
  const source = snapshot.descriptionPlain?.trim()
    || (snapshot.description ?? "").replace(/<[^>]+>/g, " ");
  const normalized = source.replace(/\s+/g, " ").trim();
  if (!normalized) return "";
  if (normalized.length <= PREVIEW_MAX) return normalized;
  const cut = normalized.slice(0, PREVIEW_MAX);
  const boundary = cut.lastIndexOf(" ");
  return `${boundary > 0 ? cut.slice(0, boundary) : cut} …`;
}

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
}: Props) {
  const { t } = useLang();
  const [detailJob, setDetailJob] = useState<Job | null>(null);

  return (
    <section
      id="watchlist"
      className="job-watchlist"
      aria-label={t("watchlist.sectionAria")}
      data-watchlist-count={entries.length}
    >
      <div className="job-watchlist__header">
        <h2>{t("watchlist.title")}</h2>
        <span className="watchlist-count" role="status" aria-live="polite">
          {t("watchlist.count", { count: entries.length })}
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="job-watchlist__empty">{t("watchlist.empty")}</p>
      ) : (
        <ul className="job-watchlist__list">
          {entries.map((entry) => {
            const job = snapshotToJob(entry);
            const title = job.title || t("match.unknownRole");
            const location = formatGermanLocation(job.location) || t("match.locationNotStated");
            const postingUrl = safeExternalUrl(job.url);
            const preview = buildPlainPreview(entry);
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
                {preview && <p className="watchlist-card__description">{preview}</p>}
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
