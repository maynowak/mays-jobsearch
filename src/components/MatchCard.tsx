import { useRef, useState } from "react";
import type { Job, Match } from "../types";
import ScoreBadge from "./ScoreBadge";
import SourceBadge from "./SourceBadge";
import { useLang } from "../i18n";
import { formatGermanLocation } from "../lib/location";
import { formatJobDate } from "../lib/jobMeta";
import { renderSanitizedHtml } from "../lib/safeHtml";
import HighlightedText from "./HighlightedText";
import { safeExternalUrl } from "../lib/safeExternalUrl";
import { hasSufficientJobDescription, loadJobDescriptionForAts } from "../lib/atsJobHandoff";
import {
  normalizeDescriptionText,
  providerCompletenessFromJob,
  resolveDescriptionIntegrity,
} from "../lib/jobDescriptionReview";
import DescriptionQualityIndicator from "./DescriptionQualityIndicator";
import type { JobApplicationStatusEntry } from "./Results";

interface Props {
  match: Match;
  index: number;
  rank?: number | null;
  onGenerateLetter: (job: Job, prepare: string) => void;
  onAtsEvaluate?: (job: Job, descriptionOrigin?: "original" | "reloaded") => void;
  onOpenDetail?: (job: Job, match: Match) => void;
  highlightTerms?: string[];
  analyzing?: boolean;
  watchlisted?: boolean;
  onToggleWatchlist?: (job: Job) => void;
  applicationStatus?: JobApplicationStatusEntry | null;
  applicationStatusUnknown?: boolean;
  onOpenApplication?: (jobId: string, localId: string) => void;
  onApply?: (job: Job) => void;
}

function renderHtmlContent(html: string) {
  return renderSanitizedHtml(html);
}

// JM-UX-JOB-DETAIL-RECOVERY-03: compact overview budget for the collapsed
// summary preview (plain text only, never HTML/markdown markup). Keep in sync
// with RemainingCard.tsx — this task's file ownership forbids a shared module.
const DESCRIPTION_PREVIEW_MAX = 200;

function buildDescriptionPreview(text: string): string {
  const normalized = text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1$2")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/(^|\s)#{1,6}\s+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  if (normalized.length <= DESCRIPTION_PREVIEW_MAX) return normalized;
  // F-01: cut on code points so an emoji at the 200-unit boundary is never
  // split into a lone surrogate; the preview still ends on a word boundary.
  let end = 0;
  let units = 0;
  for (const char of normalized) {
    if (units + char.length > DESCRIPTION_PREVIEW_MAX) break;
    units += char.length;
    end += char.length;
  }
  const cut = normalized.slice(0, end);
  const boundary = cut.lastIndexOf(" ");
  const base = boundary > 0 ? cut.slice(0, boundary) : cut;
  return `${base} …`;
}

// JM-UX-JOB-DETAIL-POLISH-04 (D10): display-only normalisation of the shown
// location. Identical parts are dropped case-insensitively in first-seen
// order, genuinely different places stay, and the job object is never
// mutated. Keep in sync with RemainingCard.tsx — this task's file ownership
// forbids a shared module.
function dedupeLocationParts(parts: string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of parts) {
    const value = String(part ?? "").trim();
    if (!value) continue;
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(value);
  }
  return unique;
}


export default function MatchCard({ match, index, rank, onGenerateLetter, onAtsEvaluate, onOpenDetail, highlightTerms = [], analyzing, watchlisted = false, onToggleWatchlist, applicationStatus = null, applicationStatusUnknown = false, onOpenApplication, onApply }: Props) {
  const { t, lang } = useLang();
  const [atsLoading, setAtsLoading] = useState(false);
  const atsLoadingRef = useRef(false);
  const job = match.job ?? ({} as Partial<Job>);
  const m = (job as Job) || {};

  const handleAtsEvaluate = async () => {
    if (!onAtsEvaluate || atsLoadingRef.current) return;
    if (hasSufficientJobDescription(m as Job) || !(m.source ?? []).includes("arbeitsagentur")) {
      onAtsEvaluate(m as Job);
      return;
    }
    atsLoadingRef.current = true;
    setAtsLoading(true);
    const loaded = await loadJobDescriptionForAts(m as Job);
    atsLoadingRef.current = false;
    setAtsLoading(false);
    if (loaded) {
      onAtsEvaluate(loaded, "reloaded");
    } else {
      onAtsEvaluate(m as Job);
    }
  };

  const location =
    formatGermanLocation(dedupeLocationParts(m.location ?? [])) ||
    (m.remote ? t("match.remote") : t("match.locationNotStated"));
  const radarId = m.slug ?? `match-${index}`;
  const radarTitle = m.title ?? t("match.unknownRole");
  const originalUrl = safeExternalUrl(m.url);
  const published = formatJobDate(m.created_at, lang === "de" ? "de-DE" : "en-GB");
  // Whitespace-only HTML carries no readable text: use the plain-text variant
  // as the best available description instead of misreporting the card as empty.
  const primaryDescription = m.description || "";
  const fallbackDescription = m.descriptionPlain || "";
  const jobDescription =
    normalizeDescriptionText(primaryDescription).length > 0
      ? primaryDescription
      : normalizeDescriptionText(fallbackDescription).length > 0
        ? fallbackDescription
        : (primaryDescription || fallbackDescription).trim();
  // Compact overview: the collapsed summary shows a short plain-text preview;
  // the full sanitized HTML is revealed only when the user expands the
  // disclosure. An empty description and an insufficient (shortened) source
  // copy each get exactly one hint — never both.
  const previewSource = normalizeDescriptionText(jobDescription);
  const descriptionMissing = previewSource.length === 0;
  const descriptionPreview = buildDescriptionPreview(previewSource);
  const descriptionSufficient = hasSufficientJobDescription(m as Job);
  // JM-UX-JOB-DETAIL-POLISH-04 (A): one deterministic ending verdict per card,
  // shared with JobDetailDialog through resolveDescriptionIntegrity(). The lib
  // owns the heuristics (incl. the explicit provider verdict) and the whitespace
  // normalisation; the card only decides which single compact signal is shown.
  const descriptionIntegrity = resolveDescriptionIntegrity(
    m.description,
    m.descriptionPlain,
    providerCompletenessFromJob(m as Job)
  );
  const qualityIndicatorPresent =
    descriptionIntegrity === "truncated" || descriptionIntegrity === "suspected";
  // Exactly one primary action per card: the detail/apply action when the
  // dialog can be opened, otherwise the letter action.
  const detailActionPresent = Boolean(onOpenDetail);

  return (
    <li
      className={`match-card${analyzing ? " match-card--analyzing" : ""}`}
      data-radar-job-id={radarId}
      data-radar-job-title={radarTitle}
    >
      <div className="match-body">
        <div className="match-card__scorebar">
          {rank !== null && <span className="rank">#{rank ?? index + 1}</span>}
          <ScoreBadge score={match.score} />
          <span className="badge badge-evaluated">{t("results.evaluatedBadge")}</span>
          {analyzing && <span className="match-analyzing-badge" title={t("match.analyzing")}>🔍</span>}
        </div>
        <div className="match-head">
          <h3><HighlightedText text={m.title ?? t("match.unknownRole")} terms={highlightTerms} /></h3>
          {m.company_name && <span className="company"><HighlightedText text={m.company_name} terms={highlightTerms} /></span>}
        </div>

        <div className="meta">
          <span><HighlightedText text={location} terms={highlightTerms} /></span>
          {m.remote && <span className="badge badge-remote">{t("match.remote")}</span>}
          <SourceBadge sources={m.source} />
          {published && <span className="match-date">{published}</span>}
          {applicationStatus ? (
            onOpenApplication ? (
              <button
                type="button"
                className={`applications-status-pill applications-status-pill--${applicationStatus.status} application-status-badge`}
                aria-label={t("applications.apply.openAria", {
                  title: m.title ?? t("match.unknownRole"),
                  status: t(`applications.status.${applicationStatus.status}`),
                })}
                onClick={() => onOpenApplication(m.slug ?? "", applicationStatus.localId)}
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

        {(m.tags ?? []).length > 0 && (
          <div className="tags">
            {(m.tags ?? []).map((tag) => (
              <span key={tag} className="tag">
                <HighlightedText text={tag} terms={highlightTerms} />
              </span>
            ))}
          </div>
        )}

        {descriptionMissing ? (
          <>
            <p className="job-description-hint" role="note">
              {t("jobDetail.noDescription")}
            </p>
            {/* Missing text and completeness status are separate facts: an
                explicit provider verdict stays visible without inventing any
                description text. */}
            <DescriptionQualityIndicator integrity={descriptionIntegrity} />
          </>
        ) : (
          <>
            <details className="match-description">
              <summary className="match-description__summary">
                {`${t("jobDetail.description")}: ${descriptionPreview}`}
                <DescriptionQualityIndicator integrity={descriptionIntegrity} />
              </summary>
              <div
                className="match-description__body"
                lang={m.language}
                translate={m.language === "en" ? "yes" : undefined}
              >
                {renderHtmlContent(jobDescription)}
              </div>
            </details>
            {!descriptionSufficient && !qualityIndicatorPresent && (
              <p className="job-description-hint" role="note">
                {t("jobDetail.partialDescription")}
              </p>
            )}
          </>
        )}

        {match.why && renderHtmlContent(match.why)}

        {match.prepare && (
          <details className="prepare prepare--compact" open>
            <summary>{t("match.prepare")}</summary>
            <div className="prepare__body">{renderHtmlContent(match.prepare)}</div>
          </details>
        )}

        <div className="job-actions">
          {originalUrl && (
            <a
              className="apply-link job-action--secondary"
              href={originalUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("match.viewPosting")}
            </a>
          )}

          {onOpenDetail && (
            <button
              type="button"
              className="btn-ghost job-action--primary"
              aria-haspopup="dialog"
              aria-label={`${t("jobDetail.open")}: ${m.title ?? t("match.unknownRole")}`}
              onClick={() => onOpenDetail(m as Job, match)}
            >
              {t("jobDetail.open")}
            </button>
          )}

          <button
            type="button"
            className={`letter-btn ${detailActionPresent ? "job-action--secondary" : "job-action--primary"}`}
            onClick={() => onGenerateLetter(m as Job, match.prepare || "")}
          >
            {t("match.generateLetter")}
          </button>

          {onAtsEvaluate && (
            <button
              type="button"
              className="ats-evaluate-btn job-action--secondary"
              onClick={() => void handleAtsEvaluate()}
              aria-label={atsLoading ? t("match.atsLoadingDescription") : t("match.atsEvaluate")}
              aria-busy={atsLoading}
              disabled={atsLoading}
            >
              {atsLoading ? t("match.atsLoadingDescription") : t("match.atsEvaluate")}
            </button>
          )}

          {onToggleWatchlist && (
            <button
              type="button"
              className={`watchlist-toggle${watchlisted ? " is-active" : ""}`}
              aria-pressed={Boolean(watchlisted)}
              aria-label={t(watchlisted ? "watchlist.removeAria" : "watchlist.addAria", {
                title: m.title ?? t("match.unknownRole"),
              })}
              onClick={() => onToggleWatchlist(m as Job)}
            >
              {watchlisted ? t("watchlist.saved") : t("watchlist.save")}
            </button>
          )}

          {onApply && !applicationStatus && (
            <button
              type="button"
              className="application-apply-btn job-action--secondary"
              onClick={() => onApply(m as Job)}
            >
              {t("applications.apply.action")}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}