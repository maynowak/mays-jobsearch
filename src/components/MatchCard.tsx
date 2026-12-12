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

interface Props {
  match: Match;
  index: number;
  rank?: number | null;
  onGenerateLetter: (job: Job, prepare: string) => void;
  onAtsEvaluate?: (job: Job, descriptionOrigin?: "original" | "reloaded") => void;
  onOpenDetail?: (job: Job, match: Match) => void;
  highlightTerms?: string[];
  analyzing?: boolean;
}

function renderHtmlContent(html: string) {
  return renderSanitizedHtml(html);
}


export default function MatchCard({ match, index, rank, onGenerateLetter, onAtsEvaluate, onOpenDetail, highlightTerms = [], analyzing }: Props) {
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
    formatGermanLocation(m.location ?? []) || (m.remote ? t("match.remote") : t("match.locationNotStated"));
  const radarId = m.slug ?? `match-${index}`;
  const radarTitle = m.title ?? t("match.unknownRole");
  const originalUrl = safeExternalUrl(m.url);
  const published = formatJobDate(m.created_at, lang === "de" ? "de-DE" : "en-GB");
  const jobDescription = (m.description || m.descriptionPlain || "").trim();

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

        {jobDescription && (
          <details className="match-description" open>
            <summary>{t("jobDetail.description")}</summary>
            <div
              className="match-description__body"
              lang={m.language}
              translate={m.language === "en" ? "yes" : undefined}
            >
              {renderHtmlContent(jobDescription)}
            </div>
          </details>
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
              className="apply-link"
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
              className="btn-ghost"
              aria-haspopup="dialog"
              aria-label={`${t("jobDetail.open")}: ${m.title ?? t("match.unknownRole")}`}
              onClick={() => onOpenDetail(m as Job, match)}
            >
              {t("jobDetail.open")}
            </button>
          )}

          <button
            type="button"
            className="letter-btn"
            onClick={() => onGenerateLetter(m as Job, match.prepare || "")}
          >
            {t("match.generateLetter")}
          </button>

          {onAtsEvaluate && (
            <button
              type="button"
              className="ats-evaluate-btn"
              onClick={() => void handleAtsEvaluate()}
              aria-label={atsLoading ? t("match.atsLoadingDescription") : t("match.atsEvaluate")}
              aria-busy={atsLoading}
              disabled={atsLoading}
            >
              {atsLoading ? t("match.atsLoadingDescription") : t("match.atsEvaluate")}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}