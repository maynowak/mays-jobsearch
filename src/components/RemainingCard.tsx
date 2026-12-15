import { useEffect, useRef, useState } from "react";
import type { Job } from "../types";
import SourceBadge from "./SourceBadge";
import { useLang } from "../i18n";
import { fetchJobDetails, translateJobDescription } from "../api";
import TranslationModelPicker from "./TranslationModelPicker";
import { hasSufficientJobDescription } from "../lib/atsJobHandoff";
import {
  formatJobDate,
  jobTypeLabelKey,
  contractTypeLabelKey,
  isContractTypeNoData,
  prettifyCode,
} from "../lib/jobMeta";
import { formatGermanLocation } from "../lib/location";
import { renderSanitizedHtml } from "../lib/safeHtml";
import { normalizeDescriptionText, providerCompletenessFromJob, resolveDescriptionIntegrity } from "../lib/jobDescriptionReview";
import DescriptionQualityIndicator from "./DescriptionQualityIndicator";
import { normalizeTranslationForDisplay } from "../lib/translationEnvelope";
import { translationErrorKey } from "../lib/translationError";
import HighlightedText from "./HighlightedText";
import { safeExternalUrl } from "../lib/safeExternalUrl";
import type { JobApplicationStatusEntry } from "./Results";



function renderHtmlContent(html: string, lang?: string) {
  return renderSanitizedHtml(html, lang);
}

// JM-UX-JOB-DETAIL-RECOVERY-03: compact overview budget for the collapsed
// summary preview (plain text only, never HTML/markdown markup). Keep in sync
// with MatchCard.tsx — this task's file ownership forbids a shared module.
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
// mutated. Keep in sync with MatchCard.tsx — this task's file ownership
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

type TranslationState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; text: string; model: string | null; fallbackUsed?: boolean }
  | { status: "error"; code?: string };

interface Props {
  job: Job;
  onGenerateLetter?: (job: Job, prepare: string) => void;
  onAtsEvaluate?: (job: Job, descriptionOrigin?: "original" | "reloaded") => void;
  onOpenDetail?: (job: Job) => void;
  highlightTerms?: string[];
  analyzing?: boolean;
  translationModel?: string | null;
  watchlisted?: boolean;
  onToggleWatchlist?: (job: Job) => void;
  applicationStatus?: JobApplicationStatusEntry | null;
  applicationStatusUnknown?: boolean;
  onOpenApplication?: (jobId: string, localId: string) => void;
  onApply?: (job: Job) => void;
}

export default function RemainingCard({ job, onGenerateLetter, onAtsEvaluate, onOpenDetail, highlightTerms = [], analyzing, translationModel: initialTranslationModel = null, watchlisted = false, onToggleWatchlist, applicationStatus = null, applicationStatusUnknown = false, onOpenApplication, onApply }: Props) {
  const { t, lang } = useLang();
  const [detailJob, setDetailJob] = useState<Job | null>(null);
  const [detailStatus, setDetailStatus] = useState<"idle" | "loading" | "error">("idle");
  const [atsLoading, setAtsLoading] = useState(false);
  const detailPromiseRef = useRef<Promise<Job | null> | null>(null);
  const [translation, setTranslation] = useState<TranslationState>({ status: "idle" });
  const [showTranslation, setShowTranslation] = useState(false);
  const [translationModel, setTranslationModel] = useState<string | null>(initialTranslationModel);

  const isAA = (job.source ?? []).includes("arbeitsagentur");

  const loadDetails = async (): Promise<Job | null> => {
    if (detailJob) {
      return detailJob;
    }
    if (detailPromiseRef.current) return detailPromiseRef.current;

    setDetailStatus("loading");
    const promise = (async () => {
      try {
        const res = await fetchJobDetails([job.slug]);
        const enriched = res?.jobs?.[job.slug];
        if (enriched && enriched.description) {
          setDetailJob(enriched);
          setDetailStatus("idle");
              return enriched;
        }
        setDetailStatus("error");
        return null;
      } catch {
        setDetailStatus("error");
        return null;
      }
    })();

    detailPromiseRef.current = promise;
    try {
      return await promise;
    } finally {
      detailPromiseRef.current = null;
    }
  };

  // Once BA details are loaded, use the enriched job for the same card
  // scope as normal search results. The original job remains the fallback
  // while loading and the stable identity/error path.
  const displayJob: Job = isAA && detailJob
    ? {
        ...job,
        ...detailJob,
        slug: job.slug,
        title: job.title || detailJob.title,
        company_name: job.company_name || detailJob.company_name,
        location: job.location?.length ? job.location : detailJob.location,
        source: job.source?.length ? job.source : detailJob.source,
        url: job.url || detailJob.url,
      }
    : job;

  const location =
    formatGermanLocation(dedupeLocationParts(displayJob.location ?? [])) ||
    (displayJob.remote ? t("match.remote") : t("match.locationNotStated"));

  const date = formatJobDate(displayJob.created_at, lang === "de" ? "de-DE" : "en-GB");

  const jobTypes = (displayJob.jobTypes ?? []).map((code) => {
    const key = jobTypeLabelKey(code);
    return key ? t(key) : prettifyCode(code);
  });

  let contractLabel: string | null = null;
  if (displayJob.contractType && !isContractTypeNoData(displayJob.contractType)) {
    const key = contractTypeLabelKey(displayJob.contractType);
    contractLabel = key ? t(key) : prettifyCode(displayJob.contractType);
  }

  const rawDescription = displayJob.description ?? "";
  const descriptionPlain = displayJob.descriptionPlain ?? "";
  // Whitespace-only HTML carries no readable text: use the plain-text variant
  // as the best available description instead of misreporting the card as empty.
  const description =
    normalizeDescriptionText(rawDescription).length > 0
      ? rawDescription
      : normalizeDescriptionText(descriptionPlain).length > 0
        ? descriptionPlain
        : rawDescription;
  const descriptionLang = displayJob.language ?? job.language;
  const translatedReady = translation.status === "ready";
  const visibleDescription =
    showTranslation && translatedReady ? translation.text : description;
  const visibleDescriptionLang = showTranslation ? lang : descriptionLang;
  const hasDescription = visibleDescription.trim().length > 0;
  // Compact overview: the collapsed summary shows a short plain-text preview;
  // the full sanitized HTML is revealed only when the user expands the
  // disclosure. An empty description and an insufficient (shortened) source
  // copy each get exactly one hint — never both.
  const previewSource = normalizeDescriptionText(visibleDescription);
  const descriptionMissing = !hasDescription || previewSource.length === 0;
  const descriptionPreview = buildDescriptionPreview(previewSource);
  const canTranslate =
    (!isAA || Boolean(detailJob)) &&
    Boolean(descriptionLang) && descriptionLang !== lang &&
    (descriptionPlain.trim() || description.trim()).length > 0;

  useEffect(() => {
    setTranslation({ status: "idle" });
    setShowTranslation(false);
  }, [displayJob.slug, descriptionLang, descriptionPlain, description, lang]);

  const requestTranslation = async () => {
    if (translation.status === "loading") return;
    if (translation.status === "ready" && translation.model === translationModel) {
      setShowTranslation(true);
      return;
    }
    setTranslation({ status: "loading" });
    try {
      const result = await translateJobDescription(
        descriptionPlain || description,
        descriptionLang || "auto",
        translationModel,
        lang
      );
      const translationText = normalizeTranslationForDisplay(result.translation);
      if (!translationText) throw new Error("unusable translation");
      setTranslation({
        status: "ready",
        text: translationText,
        model: translationModel,
        fallbackUsed: result.diagnostics?.fallbackSucceeded === true,
      });
      setShowTranslation(true);
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: unknown }).code ?? "")
          : undefined;
      setTranslation({ status: "error", code: code || undefined });
      setShowTranslation(false);
    }
  };

  const descriptionIsSufficient = hasSufficientJobDescription(displayJob);
  // JM-UX-JOB-DETAIL-POLISH-04 (A): one deterministic ending verdict per card.
  // The lib owns the heuristics (incl. the explicit provider verdict); the card
  // only decides which single compact signal is shown.
  // MEDIUM-2: judge the ORIGINAL provider text — the same source the job detail
  // dialog and MatchCard evaluate. Evaluating the translation while passing the
  // original job's provider verdict mixed two different texts; the verdict now
  // never changes just because the translation toggle is on.
  const descriptionIntegrity = resolveDescriptionIntegrity(
    description,
    descriptionPlain,
    providerCompletenessFromJob(displayJob)
  );
  const qualityIndicatorPresent =
    descriptionIntegrity === "truncated" || descriptionIntegrity === "suspected";

  const handleAtsEvaluate = async () => {
    if (!onAtsEvaluate || atsLoading) return;

    // Full descriptions go straight to ATS. A short/incomplete description
    // reuses the existing job-details path where that source path exists.
    if (descriptionIsSufficient || !isAA) {
      onAtsEvaluate(displayJob);
      return;
    }

    setAtsLoading(true);
    const loaded = await loadDetails();
    setAtsLoading(false);

    if (loaded) {
      onAtsEvaluate(loaded, "reloaded");
    } else {
      onAtsEvaluate(displayJob);
    }
  };

  // Reuse already-loaded detail data for the letter, but never trigger a new
  // detail request here. Preserve the original job's stable fields.
  const letterJob: Job = detailJob ? displayJob : job;
  const originalUrl = safeExternalUrl(job.url);
  const postingUrl = safeExternalUrl(displayJob.url) ?? originalUrl;
  // Exactly one primary action per card: the detail/apply action when the
  // dialog can be opened, otherwise the letter action.
  const detailActionPresent = Boolean(onOpenDetail);

  return (
    <li
      className="remaining-card"
      data-radar-job-id={job.slug}
      data-radar-job-title={displayJob.title || t("match.unknownRole")}
    >
      <h4><HighlightedText text={displayJob.title || t("match.unknownRole")} terms={highlightTerms} /></h4>
      {displayJob.company_name && <p className="remaining-company"><HighlightedText text={displayJob.company_name} terms={highlightTerms} /></p>}

      <div className="remaining-meta">
        <span><HighlightedText text={location} terms={highlightTerms} /></span>
        {displayJob.remote && <span className="badge badge-remote">{t("match.remote")}</span>}
        {jobTypes.map((label) => (
          <span key={label} className="badge badge-jobtype">
            {label}
          </span>
        ))}
        {contractLabel && <span className="badge badge-contract">{contractLabel}</span>}
        {analyzing && <span className="badge badge-analyzing" title={t("match.analyzing")}>🔍</span>}
        <SourceBadge sources={displayJob.source} />
        {applicationStatus ? (
          onOpenApplication ? (
            <button
              type="button"
              className={`applications-status-pill applications-status-pill--${applicationStatus.status} application-status-badge`}
              aria-label={t("applications.apply.openAria", {
                title: displayJob.title || t("match.unknownRole"),
                status: t(`applications.status.${applicationStatus.status}`),
              })}
              onClick={() => onOpenApplication(job.slug, applicationStatus.localId)}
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

      {(displayJob.salary || date) && (
        <div className="remaining-facts">
          {displayJob.salary && <span className="remaining-salary">{displayJob.salary}</span>}
          {date && <span className="remaining-date">{t("results.published", { date })}</span>}
        </div>
      )}

      {(displayJob.tags ?? []).length > 0 && (
        <div className="tags">
          {(displayJob.tags ?? []).map((tag) => (
            <span key={tag} className="tag">
              <HighlightedText text={tag} terms={highlightTerms} />
            </span>
          ))}
        </div>
      )}

      {isAA && !detailJob && (
        <div className="remaining-description-wrap">
          {detailStatus === "loading" && (
            <span className="remaining-description remaining-detail-loading" role="status" aria-busy="true">
              <span className="spinner" aria-hidden="true" /> {t("results.detailLoading")}
            </span>
          )}
          {detailStatus === "error" && (
            <>
              {/* JM-UX-JOB-DETAIL-POLISH-04 (A7): a real load error (fetch
                  failed) is a different state from the data-quality hint —
                  own class, own wording, own icon, announced as an alert. */}
              <p className="remaining-description remaining-detail-error" role="alert">
                <span className="remaining-detail-error__icon" aria-hidden="true">!</span>
                {t("results.detailError")}
              </p>
              {originalUrl && (
                <a
                  className="remaining-detail-fallback"
                  href={originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("results.openOriginalBA")}
                </a>
              )}
            </>
          )}
          {detailStatus !== "loading" && (
            <button
              type="button"
              className="remaining-more"
              onClick={loadDetails}
            >
              {t("results.showMore")}
            </button>
          )}
        </div>
      )}

      {canTranslate && (
        <div className="job-translation">
          <div
            className="job-translation__switch"
            role="group"
            aria-label={t("results.translation.label")}
          >
            <button
              type="button"
              className={`job-translation__button${showTranslation ? "" : " is-active"}`}
              aria-pressed={!showTranslation}
              onClick={() => setShowTranslation(false)}
            >
              {showTranslation
                ? t("results.translation.showOriginal")
                : t("results.translation.original")}
            </button>
            <button
              type="button"
              className={`job-translation__button${showTranslation ? " is-active" : ""}`}
              aria-pressed={showTranslation}
              disabled={translation.status === "loading"}
              onClick={() => void requestTranslation()}
            >
              {translation.status === "error"
                ? t("results.translation.retry")
                : t(lang === "de" ? "results.translation.readGerman" : "results.translation.readEnglish")}
            </button>
          </div>
          <p className="job-translation__consent">{t("results.translation.consent")}</p>
          {translation.status === "loading" && (
            <p className="job-translation__status" role="status">
              {t("results.translation.loading")}
            </p>
          )}
          {translation.status === "error" && (
            <>
              <p className="job-translation__error" role="alert">
                {t(translationErrorKey(translation.code))}
              </p>
              <TranslationModelPicker
                value={translationModel}
                onChange={setTranslationModel}
              />
            </>
          )}
          {showTranslation && translatedReady && (
            <>
              <p className="job-translation__notice">{t("results.translation.notice")}</p>
              {translation.status === "ready" && translation.fallbackUsed && (
                <p className="job-translation__notice" role="status">
                  {t("results.translation.fallbackNotice")}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {(!isAA || detailJob) &&
        (descriptionMissing ? (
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
            <details className="remaining-description-wrap">
              <summary className="remaining-description__summary">
                {`${t("jobDetail.description")}: ${descriptionPreview}`}
                <DescriptionQualityIndicator integrity={descriptionIntegrity} />
              </summary>
              <div
                className="remaining-description__body"
                lang={visibleDescriptionLang}
                translate={visibleDescriptionLang === "en" ? "yes" : undefined}
              >
                {renderHtmlContent(visibleDescription, visibleDescriptionLang)}
              </div>
            </details>
            {!descriptionIsSufficient && !qualityIndicatorPresent && (
              <p className="job-description-hint" role="note">
                {t("jobDetail.partialDescription")}
              </p>
            )}
          </>
        ))}

      <div className="job-actions">
        {postingUrl && (
          <a
            className="remaining-link job-action--secondary"
            href={postingUrl}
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
            aria-label={`${t("jobDetail.open")}: ${displayJob.title || t("match.unknownRole")}`}
            onClick={() => onOpenDetail(displayJob)}
          >
            {t("jobDetail.open")}
          </button>
        )}

        {onGenerateLetter && (
          <button
            type="button"
            className={`letter-btn ${detailActionPresent ? "job-action--secondary" : "job-action--primary"}`}
            onClick={() => onGenerateLetter(letterJob, "")}
          >
            {t("match.generateLetter")}
          </button>
        )}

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
              title: displayJob.title || t("match.unknownRole"),
            })}
            onClick={() => onToggleWatchlist(displayJob)}
          >
            {watchlisted ? t("watchlist.saved") : t("watchlist.save")}
          </button>
        )}

        {onApply && !applicationStatus && (
          <button
            type="button"
            className="application-apply-btn job-action--secondary"
            onClick={() => onApply(displayJob)}
          >
            {t("applications.apply.action")}
          </button>
        )}
      </div>
    </li>
  );
}