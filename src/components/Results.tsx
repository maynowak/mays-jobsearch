import { useEffect, useState } from "react";
import type { Job, Match } from "../types";
import { computeRemainingJobs } from "../lib/jobPool";
import MatchCard from "./MatchCard";
import RemainingCard from "./RemainingCard";
import MatchRadar from "./MatchRadar";
import { useLang } from "../i18n";

const INITIAL_MATCHES = 5;

interface Props {
  matches: Match[];
  foundJobs: Job[];
  onGenerateLetter: (job: Job, prepare: string) => void;
  onAtsEvaluate?: (job: Job, descriptionOrigin?: "original" | "reloaded") => void;
  analyzingJobSlug?: string | null; // Job currently being analyzed in ATS overlay
  expandAllSignal?: number;
}

export default function Results({ matches, foundJobs, onGenerateLetter, onAtsEvaluate, analyzingJobSlug, expandAllSignal = 0 }: Props) {
  const { t } = useLang();
  const [expanded, setExpanded] = useState(false);
  const [moreOpen, setMoreOpen] = useState<boolean>(() => matches.length === 0);
  const [view, setView] = useState<"list" | "grid">(() => {
    try {
      return localStorage.getItem("mj-results-view") === "list" ? "list" : "grid";
    } catch {
      return "grid";
    }
  });
  const [sort, setSort] = useState<"score" | "title">("score");

  const remainingJobs = computeRemainingJobs(foundJobs, matches);

  useEffect(() => {
    setMoreOpen(matches.length === 0);
  }, [matches.length]);

  useEffect(() => {
    if (!expandAllSignal) return;
    setExpanded(true);
    setMoreOpen(true);
  }, [expandAllSignal]);

  if (matches.length === 0 && remainingJobs.length === 0) return null;

  const hasMore = matches.length > INITIAL_MATCHES;
  const isScoreSort = sort === "score";
  const sortedMatches = [...matches].sort((a, b) => {
    if (sort === "title") {
      return (a.job?.title ?? "").localeCompare(b.job?.title ?? "", "de");
    }
    return (b.score ?? 0) - (a.score ?? 0);
  });
  const visible = hasMore && !expanded && isScoreSort ? sortedMatches.slice(0, INITIAL_MATCHES) : sortedMatches;
  const radarKey = [
    sortedMatches.map((match) => match.job?.slug ?? "").join("|"),
    remainingJobs.map((job) => job.slug).join("|"),
    expanded ? "expanded" : "collapsed",
    moreOpen ? "more-open" : "more-closed",
  ].join("::");

  const heading =
    matches.length > 0
      ? !isScoreSort
        ? t("results.titleSorted", { count: matches.length })
        : hasMore
          ? t("results.yourBest")
          : matches.length === 1
            ? t("results.yourTop")
            : t("results.yourTopN", { count: matches.length })
      : null;

  const subline =
    matches.length > 0 && hasMore && isScoreSort
      ? expanded
        ? t("results.allEvaluated", { count: matches.length })
        : t("results.topOf", { shown: INITIAL_MATCHES, total: matches.length })
      : null;

  return (
    <section id="matches" className="results" aria-label={t("results.aria")}>
      {matches.length > 0 && (
        <div className="results-header">
          <div className="results-header__main">
            <div>
              <h2 id="matches-heading" tabIndex={-1}>{heading}</h2>
              {subline && <p className="results-sub">{subline}</p>}
            </div>
            <div className="results-toolbar">
              <span className="results-count">{t("results.count", { count: matches.length })}</span>
              <label className="results-sort">
                <span>{t("results.sortLabel")}</span>
                <select value={sort} onChange={(event) => setSort(event.target.value as "score" | "title")}>
                  <option value="score">{t("results.sortScore")}</option>
                  <option value="title">{t("results.sortTitle")}</option>
                </select>
              </label>
              <div className="results-view-toggle" role="group" aria-label={t("results.viewAria")}>
                <button
                  type="button"
                  className={view === "list" ? "is-active" : ""}
                  aria-pressed={view === "list"}
                  onClick={() => { setView("list"); try { localStorage.setItem("mj-results-view", "list"); } catch { /* preference only */ } }}
                >
                  {t("results.viewList")}
                </button>
                <button
                  type="button"
                  className={view === "grid" ? "is-active" : ""}
                  aria-pressed={view === "grid"}
                  onClick={() => { setView("grid"); try { localStorage.setItem("mj-results-view", "grid"); } catch { /* preference only */ } }}
                >
                  {t("results.viewGrid")}
                </button>
              </div>
            </div>
          </div>
          {hasMore && isScoreSort && (
            <button
              type="button"
              className="results-toggle"
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? t("results.collapse") : t("results.expandAll", { count: matches.length })}
            </button>
          )}
        </div>
      )}

      {matches.length === 0 && remainingJobs.length > 0 && (
        <div className="results-header">
          <h2 id="matches-heading" tabIndex={-1}>{t("results.foundJobs")}</h2>
        </div>
      )}

      {matches.length > 0 && (
        <ol className={`match-list${view === "grid" ? " match-list--grid" : ""}`}>
          {visible.map((match, index) => {
            const matchJobSlug = match.job?.slug;
            const isAnalyzing = matchJobSlug === analyzingJobSlug;
            return (
              <MatchCard
                key={matchJobSlug ?? index}
                match={match}
                index={index}
                rank={isScoreSort ? index + 1 : null}
                onGenerateLetter={onGenerateLetter}
                onAtsEvaluate={onAtsEvaluate}
                analyzing={isAnalyzing}
              />
            );
          })}
        </ol>
      )}

      {(matches.length > 0 || remainingJobs.length > 0) && (
        <MatchRadar
          radarKey={radarKey}
          onActivate={() => {
            setExpanded(true);
            setMoreOpen(true);
          }}
        />
      )}

      {remainingJobs.length > 0 && (
        <div className="results-remaining">
          {matches.length === 0 && (
            <p className="results-remaining-note">{t("results.evaluatedUnavailable")}</p>
          )}
          <div className="results-remaining-head">
            <button
              type="button"
              className="results-remaining-toggle"
              aria-expanded={moreOpen}
              aria-controls="remaining-jobs"
              onClick={() => setMoreOpen((value) => !value)}
            >
              {moreOpen
                ? matches.length === 0
                  ? t("results.hideFound")
                  : t("results.hideMore")
                : matches.length === 0
                  ? t("results.viewFound", { count: remainingJobs.length })
                  : t("results.moreFound")}
            </button>
            {matches.length > 0 && (
              <span className="results-remaining-count">
                {t("results.remaining", { count: remainingJobs.length })}
              </span>
            )}
          </div>

          {moreOpen && (
            <ol id="remaining-jobs" className={`remaining-list${view === "grid" ? " remaining-list--grid" : ""}`}>
              {remainingJobs.map((job) => (
                <RemainingCard
                  key={job.slug}
                  job={job}
                  onGenerateLetter={onGenerateLetter}
                  onAtsEvaluate={onAtsEvaluate}
                  analyzing={job.slug === analyzingJobSlug}
                />
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}
