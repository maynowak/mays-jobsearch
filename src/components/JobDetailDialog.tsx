import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Job, Match } from "../types";
import { useLang } from "../i18n";
import { renderSanitizedHtml } from "../lib/safeHtml";
import { translationErrorKey } from "../lib/translationError";
import { formatGermanLocation } from "../lib/location";
import { formatJobDate, jobTypeLabelKey, contractTypeLabelKey, isContractTypeNoData, prettifyCode } from "../lib/jobMeta";
import { sourceLabels } from "./SourceBadge";
import ScoreBadge from "./ScoreBadge";
import { translateJobDescription } from "../api";
import { normalizeTranslationForDisplay } from "../lib/translationEnvelope";
import { canLoadMoreDescription, hasSufficientJobDescription, loadJobDescriptionOutcome } from "../lib/atsJobHandoff";
import { normalizeDescriptionText, providerCompletenessFromJob, resolveDescriptionIntegrity } from "../lib/jobDescriptionReview";
import { acquireBodyScrollLock, releaseBodyScrollLock } from "../lib/scrollLock";
import type { JobApplicationStatusEntry } from "./Results";

interface Props {
  job: Job;
  match?: Match | null;
  onClose: () => void;
  onGenerateLetter?: (job: Job, prepare: string) => void;
  onAtsEvaluate?: (job: Job, descriptionOrigin?: "original" | "reloaded") => void;
  rank?: number | null;
  translationModel?: string | null;
  applicationStatus?: JobApplicationStatusEntry | null;
  applicationStatusUnknown?: boolean;
  onOpenApplication?: (jobId: string, localId: string) => void;
  onApply?: (job: Job) => void;
}

type TranslationState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; text: string; fallbackUsed?: boolean }
  | { status: "error"; code?: string };

// JM-UX-JOB-DETAIL-RECOVERY-03: the detail load keeps the failure taxonomy of
// the endpoint instead of collapsing every outcome into "unavailable".
type DetailState = "idle" | "loading" | "loaded" | "quota" | "unavailable" | "error";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function safeUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * JM-UX-JOB-DETAIL-POLISH-04 (C01): `formatJobDate` normalizes epoch values,
 * while a few hand-offs still carry an ISO timestamp. The dialog falls back to
 * the same locale formatting so the publication date never silently
 * disappears. An unparseable value stays empty — nothing is invented.
 */
function publicationDate(value: number | string | undefined | null, locale: string): string | null {
  const formatted = formatJobDate(value, locale);
  if (formatted) return formatted;
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return null;
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(parsed));
  } catch {
    return null;
  }
}

export default function JobDetailDialog({ job, match, onClose, onGenerateLetter, onAtsEvaluate, rank, translationModel, applicationStatus = null, applicationStatusUnknown = false, onOpenApplication, onApply }: Props) {
  const { t, lang } = useLang();
  const dialogRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const onCloseRef = useRef(onClose);
  const atsRequestRef = useRef(0);
  const atsLoadingRef = useRef(false);
  const [atsLoading, setAtsLoading] = useState(false);
  // JM-UX-JOB-DETAIL-COMPLETENESS-02: the dialog may load the full description
  // through the existing detail endpoint and then use it for display, ATS and
  // the cover letter.
  const [detailedJob, setDetailedJob] = useState<Job | null>(null);
  const [detailState, setDetailState] = useState<DetailState>("idle");
  const detailJobRef = useRef<string | null>(null);
  const detailAttemptedRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const [atsOriginalNotice, setAtsOriginalNotice] = useState(false);
  const [translation, setTranslation] = useState<TranslationState>({ status: "idle" });
  const translationRequestRef = useRef(0);
  const [showTranslation, setShowTranslation] = useState(false);
  const effectiveJob = detailedJob ?? job;
  // Whitespace-only HTML (`<p>   </p>`) has no readable text: it must not be
  // treated as a description or block the plain-text fallback. The presence
  // fact is derived from normalised text; the rendering paths still receive
  // the original markup unchanged.
  const primaryDescription = effectiveJob.description || "";
  const fallbackDescription = effectiveJob.descriptionPlain || "";
  const originalDescription =
    normalizeDescriptionText(primaryDescription).length > 0
      ? primaryDescription
      : normalizeDescriptionText(fallbackDescription).length > 0
        ? fallbackDescription
        : primaryDescription || fallbackDescription;
  const hasDisplayableDescription = normalizeDescriptionText(originalDescription).length > 0;
  const location = formatGermanLocation(job.location ?? []);
  const date = publicationDate(job.created_at, lang === "de" ? "de-DE" : "en-GB");
  const jobTypes = (job.jobTypes ?? []).map((code) => {
    const key = jobTypeLabelKey(code);
    return key ? t(key) : prettifyCode(code);
  }).join(", ") || t("jobDetail.notSpecified");
  const contractLabel = job.contractType && !isContractTypeNoData(job.contractType)
    ? (contractTypeLabelKey(job.contractType) ? t(contractTypeLabelKey(job.contractType) as string) : prettifyCode(job.contractType))
    : t("jobDetail.notSpecified");
  const originalUrl = safeUrl(job.url);
  // JM-UX-JOB-DETAIL-RECOVERY-03: an empty description of an enrichable source
  // is incomplete too. `hasSufficientJobDescription` remains the only
  // sufficiency authority; the gate must not skip the load path just because
  // the teaser is empty.
  const descriptionIsIncomplete =
    !hasSufficientJobDescription(effectiveJob) &&
    (hasDisplayableDescription || canLoadMoreDescription(job));
  const canTranslate = Boolean(job.language) && job.language !== lang && hasDisplayableDescription;
  const visibleDescription = showTranslation && translation.status === "ready"
    ? translation.text
    : originalDescription;
  const visibleDescriptionHasText =
    showTranslation && translation.status === "ready"
      ? normalizeDescriptionText(translation.text).length > 0
      : hasDisplayableDescription;
  // JM-UX-JOB-DETAIL-POLISH-04 (C03): exactly one deterministic ending verdict
  // for the description data on screen. `src/lib/jobDescriptionReview.ts`
  // owns every heuristic (including the explicit provider verdict), the dialog
  // only maps the four-state result onto a compact badge. A truncation is
  // never claimed unless the lib says so, and an undeterminable ending stays
  // neutral.
  // The same shared resolver as the result cards: normalises whitespace-only
  // HTML, keeps missing text separate from the completeness verdict, and
  // respects an explicit provider verdict even when no text is present.
  const descriptionIntegrity = resolveDescriptionIntegrity(
    effectiveJob.description,
    effectiveJob.descriptionPlain,
    providerCompletenessFromJob(effectiveJob)
  );
  const qualityBadgeKey =
    descriptionIntegrity === "truncated"
      ? "jobDetail.quality.truncated"
      : descriptionIntegrity === "suspected"
        ? "jobDetail.quality.suspected"
        : descriptionIntegrity === "complete"
          ? "jobDetail.quality.complete"
          : "jobDetail.quality.unknown";

  useEffect(() => {
    translationRequestRef.current += 1;
    setTranslation({ status: "idle" });
    setShowTranslation(false);
  }, [job.slug, job.language, lang, originalDescription]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      translationRequestRef.current += 1;
      mountedRef.current = false;
    };
  }, []);

  // One automatic detail load per dialog open/job. The slug and mount guards
  // make late results from a previous job (or an unmounted dialog) harmless,
  // the same way the translation request is guarded.
  useEffect(() => {
    if (detailJobRef.current !== job.slug) {
      detailJobRef.current = job.slug;
      detailAttemptedRef.current = null;
      setDetailedJob(null);
      setDetailState("idle");
      setAtsOriginalNotice(false);
    }
    if (detailAttemptedRef.current === job.slug) return;
    if (!canLoadMoreDescription(job) || hasSufficientJobDescription(job)) return;
    detailAttemptedRef.current = job.slug;
    setDetailState("loading");
    void (async () => {
      const outcome = await loadJobDescriptionOutcome(job);
      if (!mountedRef.current || detailJobRef.current !== job.slug) return;
      if (outcome.status === "loaded") {
        setDetailedJob(outcome.job);
        setDetailState("loaded");
      } else if (outcome.status === "failed") {
        setDetailState(outcome.kind);
      } else {
        setDetailState("idle");
      }
    })();
  }, [job.slug]);

  const handleTranslationAction = () => {
    if (translation.status === "ready") {
      setShowTranslation((value) => !value);
      return;
    }
    void requestTranslation();
  };

  const requestTranslation = async () => {
    if (translation.status === "loading") return;
    if (translation.status === "ready") {
      setShowTranslation(true);
      return;
    }
    const request = translationRequestRef.current + 1;
    translationRequestRef.current = request;
    setTranslation({ status: "loading" });
    try {
      const result = await translateJobDescription(originalDescription, job.language || "auto", translationModel, lang);
      if (request !== translationRequestRef.current) return;
      const text = normalizeTranslationForDisplay(result.translation);
      if (!text) throw new Error("unusable translation");
      setTranslation({
        status: "ready",
        text,
        fallbackUsed: result.diagnostics?.fallbackSucceeded === true,
      });
      setShowTranslation(true);
    } catch (err) {
      if (request !== translationRequestRef.current) return;
      const code = err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code ?? "")
        : "";
      setTranslation({ status: "error", code: code || undefined });
      setShowTranslation(false);
    }
  };

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    acquireBodyScrollLock();
    headingRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = dialogRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!panel.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
        return;
      }
      if (event.shiftKey && (document.activeElement === first || document.activeElement === headingRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      atsRequestRef.current += 1;
      document.removeEventListener("keydown", onKeyDown);
      releaseBodyScrollLock();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  const loadFullDescription = async () => {
    if (detailState === "loading") return;
    setDetailState("loading");
    const outcome = await loadJobDescriptionOutcome(job);
    if (!mountedRef.current || detailJobRef.current !== job.slug) return;
    if (outcome.status === "loaded") {
      setDetailedJob(outcome.job);
      setDetailState("loaded");
    } else if (outcome.status === "failed") {
      setDetailState(outcome.kind);
    } else {
      setDetailState("idle");
    }
  };

  const handOverOriginalAts = () => {
    setAtsOriginalNotice(true);
    onAtsEvaluate?.(effectiveJob, detailedJob ? "reloaded" : "original");
  };

  const handleAts = async () => {
    if (!onAtsEvaluate || atsLoadingRef.current) return;
    if (hasSufficientJobDescription(effectiveJob)) {
      setAtsOriginalNotice(false);
      onAtsEvaluate(effectiveJob, detailedJob ? "reloaded" : "original");
      return;
    }
    if (detailState === "loading") return;
    if (detailedJob) {
      onAtsEvaluate(effectiveJob, "reloaded");
      return;
    }
    if (!canLoadMoreDescription(job)) {
      setAtsOriginalNotice(false);
      onAtsEvaluate(effectiveJob, "original");
      return;
    }
    // A load already failed for this dialog: hand over the available original
    // text and say that the ATS check runs on it.
    if (detailState === "quota" || detailState === "unavailable" || detailState === "error") {
      handOverOriginalAts();
      return;
    }
    const request = atsRequestRef.current + 1;
    atsRequestRef.current = request;
    atsLoadingRef.current = true;
    setAtsLoading(true);
    const outcome = await loadJobDescriptionOutcome(job);
    atsLoadingRef.current = false;
    if (request !== atsRequestRef.current) return;
    setAtsLoading(false);
    if (outcome.status === "loaded") {
      setAtsOriginalNotice(false);
      setDetailedJob(outcome.job);
      setDetailState("loaded");
      onAtsEvaluate(outcome.job, "reloaded");
      return;
    }
    if (outcome.status === "failed") setDetailState(outcome.kind);
    handOverOriginalAts();
  };

  return createPortal(
    <div
      className="job-detail-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        className="job-detail"
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-detail-title"
      >
        <header className="job-detail__head">
          <div className="job-detail__head-main">
            <p className="job-detail__eyebrow">{t("jobDetail.eyebrow")}</p>
            <h2 id="job-detail-title" ref={headingRef} tabIndex={-1}>{job.title || t("match.unknownRole")}</h2>
            {/* C01: one compact company + location line, so the title keeps the
                visual hierarchy instead of competing with three text rows. */}
            <p className="job-detail__company-line">
              <span className="job-detail__company">{job.company_name || t("jobDetail.notSpecified")}</span>
              {(location || job.remote) && (
                <>
                  <span className="job-detail__company-sep" aria-hidden="true">·</span>
                  <span className="job-detail__meta">
                    {location}
                    {location && job.remote ? " · " : ""}
                    {job.remote ? t("match.remote") : ""}
                  </span>
                </>
              )}
            </p>
            <div className="job-detail__badges">
              {typeof match?.score === "number" && <ScoreBadge score={match.score} />}
              {typeof rank === "number" && <span className="rank">#{rank}</span>}
              {job.source?.length ? (
                <span className="badge job-detail__source-badge">{sourceLabels(job.source, t).join(" · ")}</span>
              ) : null}
              {date && <span className="job-detail__date">{t("results.published", { date })}</span>}
              {applicationStatus ? (
                onOpenApplication ? (
                  <button
                    type="button"
                    className={`applications-status-pill applications-status-pill--${applicationStatus.status} application-status-badge`}
                    aria-label={t("applications.apply.openAria", {
                      title: job.title || t("match.unknownRole"),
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
          </div>
          <button type="button" className="job-detail__close" onClick={onClose} aria-label={t("jobDetail.close")}>×</button>
        </header>

        <div className="job-detail__body" tabIndex={0}>
          <section className="job-detail__section" aria-labelledby="job-detail-description-title">
            <h3 id="job-detail-description-title">{t("jobDetail.description")}</h3>
            {/* C03: compact data-quality status. The long explanation only
                appears for the two states that actually say something is
                wrong; `unknown` and `complete` stay quiet and neutral. */}
            <p
              className={`job-detail__quality job-detail__quality--${descriptionIntegrity}`}
              data-description-integrity={descriptionIntegrity}
            >
              <span className="job-detail__quality-badge">{t(qualityBadgeKey)}</span>
              {(descriptionIntegrity === "truncated" || descriptionIntegrity === "suspected") && (
                <span className="job-detail__quality-note">
                  {t(
                    descriptionIntegrity === "truncated"
                      ? "jobDetail.qualityNote.truncated"
                      : "jobDetail.qualityNote.suspected"
                  )}
                </span>
              )}
            </p>
            {canTranslate && (
              <div className="job-detail__translation" role="group" aria-label={t("results.translation.label")}>
                <button type="button" className="btn-ghost" onClick={handleTranslationAction} disabled={translation.status === "loading"}>
                  {translation.status === "loading"
                    ? t("results.translation.loading")
                    : showTranslation
                      ? t("results.translation.showOriginal")
                      : t(lang === "de" ? "results.translation.readGerman" : "results.translation.readEnglish")}
                </button>
                {showTranslation && <span className="badge">{t(lang === "de" ? "results.translation.readGerman" : "results.translation.readEnglish")}</span>}
                {translation.status === "error" && (
                  <button type="button" className="btn-ghost" onClick={() => void requestTranslation()}>
                    {t("results.translation.retry")}
                  </button>
                )}
              </div>
            )}
            {translation.status === "error" && (
              <p className="job-detail__missing job-detail__missing--error" role="status">
                {t(translationErrorKey(translation.code))}
              </p>
            )}
            {showTranslation && translation.status === "ready" && translation.fallbackUsed && (
              <p className="job-detail__missing" role="status">
                {t("results.translation.fallbackNotice")}
              </p>
            )}
            {visibleDescriptionHasText ? (
              <div className="job-detail__description">
                {renderSanitizedHtml(visibleDescription, showTranslation ? lang : job.language)}
              </div>
            ) : descriptionIsIncomplete ? null : (
              <p className="job-detail__missing" role="note">{t("jobDetail.noDescription")}</p>
            )}
            {descriptionIsIncomplete && (
              <div className="job-detail__detail-status">
                {detailState === "loading" && (
                  <>
                    <p className="job-detail__missing" role="status">{t("jobDetail.loadingFull")}</p>
                    <button
                      type="button"
                      className="btn-ghost job-detail__load"
                      disabled
                      aria-busy="true"
                    >
                      {t("jobDetail.loadFull")}
                    </button>
                  </>
                )}
                {detailState === "idle" && canLoadMoreDescription(job) && (
                  <button
                    type="button"
                    className="btn-ghost job-detail__load"
                    onClick={() => void loadFullDescription()}
                  >
                    {t("jobDetail.loadFull")}
                  </button>
                )}
                {detailState === "idle" && !canLoadMoreDescription(job) && (
                  <p className="job-detail__missing" role="note">{t("jobDetail.loadUnavailable")}</p>
                )}
                {detailState === "quota" && (
                  <p className="job-detail__missing" role="note">{t("jobDetail.loadQuota")}</p>
                )}
                {detailState === "unavailable" && (
                  <p className="job-detail__missing" role="note">{t("jobDetail.loadUnavailable")}</p>
                )}
                {detailState === "error" && (
                  <p className="job-detail__missing job-detail__missing--error" role="note">{t("jobDetail.loadError")}</p>
                )}
                {detailState === "loaded" && (
                  <p className="job-detail__missing" role="note">{t("jobDetail.partialDescription")}</p>
                )}
              </div>
            )}
            {atsOriginalNotice && (
              <p className="job-detail__missing job-detail__ats-notice" role="status">
                {t("jobDetail.atsOriginalNotice")}
              </p>
            )}
          </section>

          {match?.why && (
            <section className="job-detail__section" aria-labelledby="job-detail-match-title">
              <h3 id="job-detail-match-title">{t("jobDetail.matchReason")}</h3>
              {renderSanitizedHtml(match.why)}
            </section>
          )}

          {match?.prepare && (
            <section className="job-detail__section" aria-labelledby="job-detail-prepare-title">
              <h3 id="job-detail-prepare-title">{t("match.prepare")}</h3>
              {renderSanitizedHtml(match.prepare)}
            </section>
          )}

          <section className="job-detail__section" aria-labelledby="job-detail-facts-title">
            <h3 id="job-detail-facts-title">{t("jobDetail.facts")}</h3>
            {/* C04: three compact groups instead of one flat list. Every value
                comes from the job itself — a missing field is labelled, never
                guessed. */}
            <div className="job-detail__fact-groups">
              <div className="job-detail__fact-group">
                <h4 className="job-detail__fact-group-title">{t("jobDetail.groupEmployer")}</h4>
                <dl className="job-detail__facts">
                  <div><dt>{t("jobDetail.company")}</dt><dd>{job.company_name || t("jobDetail.notSpecified")}</dd></div>
                  <div><dt>{t("jobDetail.location")}</dt><dd>{location || t("jobDetail.notSpecified")}</dd></div>
                </dl>
              </div>
              <div className="job-detail__fact-group">
                <h4 className="job-detail__fact-group-title">{t("jobDetail.groupPosition")}</h4>
                <dl className="job-detail__facts">
                  <div><dt>{t("jobDetail.jobTypes")}</dt><dd>{jobTypes}</dd></div>
                  <div><dt>{t("jobDetail.contract")}</dt><dd>{contractLabel}</dd></div>
                  <div><dt>{t("jobDetail.salary")}</dt><dd>{job.salary || t("jobDetail.notSpecified")}</dd></div>
                  <div><dt>{t("jobDetail.startDate")}</dt><dd>{job.startDate || t("jobDetail.notSpecified")}</dd></div>
                </dl>
              </div>
              <div className="job-detail__fact-group">
                <h4 className="job-detail__fact-group-title">{t("jobDetail.groupSource")}</h4>
                <dl className="job-detail__facts">
                  <div><dt>{t("jobDetail.source")}</dt><dd>{job.source?.length ? sourceLabels(job.source, t).join(" · ") : t("jobDetail.notSpecified")}</dd></div>
                  <div><dt>{t("jobDetail.published")}</dt><dd>{date || t("jobDetail.notSpecified")}</dd></div>
                </dl>
              </div>
            </div>
          </section>

          {(job.tags ?? []).length > 0 && (
            <section className="job-detail__section" aria-labelledby="job-detail-tags-title">
              <h3 id="job-detail-tags-title">{t("jobDetail.skills")}</h3>
              <ul className="job-detail__tags">
                {(job.tags ?? []).map((tag) => <li key={tag}>{tag}</li>)}
              </ul>
            </section>
          )}
        </div>

        <footer className="job-detail__actions" role="group" aria-label={t("jobDetail.actions")}>
          {originalUrl && (
            <a
              className="apply-link job-detail__action job-detail__action--secondary"
              href={originalUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("match.viewPosting")}
            </a>
          )}
          {onGenerateLetter && (
            <button
              type="button"
              className="letter-btn job-detail__action job-detail__action--primary"
              onClick={() => onGenerateLetter(effectiveJob, match?.prepare || "")}
            >
              {t("match.generateLetter")}
            </button>
          )}
          {onAtsEvaluate && (
            <button
              type="button"
              className="ats-evaluate-btn job-detail__action job-detail__action--secondary"
              onClick={() => void handleAts()}
              disabled={atsLoading || detailState === "loading"}
              aria-busy={atsLoading}
            >
              {atsLoading ? t("results.detailLoading") : t("match.atsEvaluate")}
            </button>
          )}
          {onApply && !applicationStatus && (
            <button
              type="button"
              className="application-apply-btn job-detail__action job-detail__action--secondary"
              onClick={() => onApply(effectiveJob)}
            >
              {t("applications.apply.action")}
            </button>
          )}
        </footer>
      </section>
    </div>,
    document.body
  );
}
