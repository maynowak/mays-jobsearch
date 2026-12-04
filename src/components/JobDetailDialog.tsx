import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Job, Match } from "../types";
import { useLang } from "../i18n";
import { renderSanitizedHtml } from "../lib/safeHtml";
import { formatGermanLocation } from "../lib/location";
import { formatJobDate, jobTypeLabelKey, contractTypeLabelKey, isContractTypeNoData, prettifyCode } from "../lib/jobMeta";
import { sourceLabels } from "./SourceBadge";
import { hasSufficientJobDescription, loadJobDescriptionForAts } from "../lib/atsJobHandoff";
import { acquireBodyScrollLock, releaseBodyScrollLock } from "../lib/scrollLock";

interface Props {
  job: Job;
  match?: Match | null;
  onClose: () => void;
  onGenerateLetter?: (job: Job, prepare: string) => void;
  onAtsEvaluate?: (job: Job, descriptionOrigin?: "original" | "reloaded") => void;
}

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

export default function JobDetailDialog({ job, match, onClose, onGenerateLetter, onAtsEvaluate }: Props) {
  const { t, lang } = useLang();
  const dialogRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const onCloseRef = useRef(onClose);
  const atsRequestRef = useRef(0);
  const atsLoadingRef = useRef(false);
  const [atsLoading, setAtsLoading] = useState(false);
  const description = job.description || job.descriptionPlain || "";
  const location = formatGermanLocation(job.location ?? []);
  const date = formatJobDate(job.created_at, lang === "de" ? "de-DE" : "en-GB");
  const jobTypes = (job.jobTypes ?? []).map((code) => {
    const key = jobTypeLabelKey(code);
    return key ? t(key) : prettifyCode(code);
  }).join(", ") || "-";
  const contractLabel = job.contractType && !isContractTypeNoData(job.contractType)
    ? (contractTypeLabelKey(job.contractType) ? t(contractTypeLabelKey(job.contractType) as string) : prettifyCode(job.contractType))
    : "-";
  const originalUrl = safeUrl(job.url);
  const descriptionIsIncomplete = description.trim().length > 0 && !hasSufficientJobDescription(job);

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

  const handleAts = async () => {
    if (!onAtsEvaluate || atsLoadingRef.current) return;
    if (hasSufficientJobDescription(job)) {
      onAtsEvaluate(job, "original");
      return;
    }
    const request = atsRequestRef.current + 1;
    atsRequestRef.current = request;
    atsLoadingRef.current = true;
    setAtsLoading(true);
    const loaded = await loadJobDescriptionForAts(job);
    atsLoadingRef.current = false;
    if (request !== atsRequestRef.current) return;
    setAtsLoading(false);
    onAtsEvaluate(loaded ?? job, loaded ? "reloaded" : "original");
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
          <div>
            <p className="job-detail__eyebrow">{t("jobDetail.eyebrow")}</p>
            <h2 id="job-detail-title" ref={headingRef} tabIndex={-1}>{job.title || t("match.unknownRole")}</h2>
            <p className="job-detail__company">{job.company_name || "-"}</p>
            <p className="job-detail__meta">
              {location || "-"}
              {job.remote ? ` · ${t("match.remote")}` : ""}
            </p>
          </div>
          <button type="button" className="job-detail__close" onClick={onClose} aria-label={t("jobDetail.close")}>×</button>
        </header>

        <div className="job-detail__body" tabIndex={0}>
          <section className="job-detail__section" aria-labelledby="job-detail-description-title">
            <h3 id="job-detail-description-title">{t("jobDetail.description")}</h3>
            {description.trim() ? (
              <div className="job-detail__description">
                {renderSanitizedHtml(description, job.language)}
              </div>
            ) : (
              <p className="job-detail__missing" role="note">{t("jobDetail.noDescription")}</p>
            )}
            {descriptionIsIncomplete && (
              <p className="job-detail__missing" role="note">{t("jobDetail.partialDescription")}</p>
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
            <dl className="job-detail__facts">
              <div><dt>{t("jobDetail.company")}</dt><dd>{job.company_name || "-"}</dd></div>
              <div><dt>{t("jobDetail.location")}</dt><dd>{location || "-"}</dd></div>
              <div><dt>{t("jobDetail.source")}</dt><dd>{job.source?.length ? sourceLabels(job.source, t).join(" · ") : "-"}</dd></div>
              <div><dt>{t("jobDetail.jobTypes")}</dt><dd>{jobTypes}</dd></div>
              <div><dt>{t("jobDetail.contract")}</dt><dd>{contractLabel}</dd></div>
              <div><dt>{t("jobDetail.salary")}</dt><dd>{job.salary || "-"}</dd></div>
              <div><dt>{t("jobDetail.startDate")}</dt><dd>{job.startDate || "-"}</dd></div>
              <div><dt>{t("jobDetail.published")}</dt><dd>{date || "-"}</dd></div>
            </dl>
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

        <footer className="job-detail__actions">
          {originalUrl && (
            <a className="apply-link" href={originalUrl} target="_blank" rel="noopener noreferrer">
              {t("match.viewPosting")}
            </a>
          )}
          {onGenerateLetter && (
            <button type="button" className="letter-btn" onClick={() => onGenerateLetter(job, match?.prepare || "")}>
              {t("match.generateLetter")}
            </button>
          )}
          {onAtsEvaluate && (
            <button type="button" className="ats-evaluate-btn" onClick={() => void handleAts()} disabled={atsLoading}>
              {atsLoading ? t("results.detailLoading") : t("match.atsEvaluate")}
            </button>
          )}
        </footer>
      </section>
    </div>,
    document.body
  );
}
