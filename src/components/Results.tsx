import { useEffect, useMemo, useRef, useState } from "react";
import type { Job, Match } from "../types";
import { computeRemainingJobs } from "../lib/jobPool";
import MatchCard from "./MatchCard";
import JobDetailDialog from "./JobDetailDialog";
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
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<{ job: Job; match?: Match } | null>(null);
  const keywordInputRef = useRef<HTMLInputElement>(null);
  const hasFilter = query.trim().length > 0;

  const terms = useMemo(
    () => [...new Set(query.trim().toLowerCase().split(/\s+/).filter(Boolean))],
    [query]
  );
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

  const isScoreSort = sort === "score";
  const sortedMatches = [...matches].sort((a, b) => {
    if (sort === "title") {
      return (a.job?.title ?? "").localeCompare(b.job?.title ?? "", "de");
    }
    return (b.score ?? 0) - (a.score ?? 0);
  });
  const searchable = (job: Job | null | undefined) => {
    const plainDescription = job?.descriptionPlain?.trim()
      || (job?.description ?? "").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ");
    return [
      job?.title,
      job?.company_name,
      ...(job?.location ?? []),
      plainDescription,
      ...(job?.tags ?? []),
      ...(job?.jobTypes ?? []),
      job?.contractType,
      job?.salary,
    ].filter(Boolean).join(" ").toLowerCase();
  };
  const filteredMatches = terms.length
    ? sortedMatches.filter((match) => {
        const haystack = searchable(match.job);
        return terms.every((term) => haystack.includes(term));
      })
    : sortedMatches;
  const filteredRemaining = terms.length
    ? remainingJobs.filter((job) => {
        const haystack = searchable(job);
        return terms.every((term) => haystack.includes(term));
      })
    : remainingJobs;
  const remainingCount = terms.length ? filteredRemaining.length : remainingJobs.length;
  const hasMore = filteredMatches.length > INITIAL_MATCHES;
  const visible = hasMore && !expanded && isScoreSort ? filteredMatches.slice(0, INITIAL_MATCHES) : filteredMatches;
  const radarKey = [
    filteredMatches.map((match) => match.job?.slug ?? "").join("|"),
    filteredRemaining.map((job) => job.slug).join("|"),
    terms.join(" "),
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
    !hasFilter && matches.length > 0 && hasMore && isScoreSort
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
              <div className="results-keyword">
                <label>
                  <span className="visually-hidden">{t("results.keywordLabel")}</span>
                  <input
                    ref={keywordInputRef}
                    type="search"
                    value={query}
                    maxLength={120}
                    onChange={(event) => { setQuery(event.target.value); setExpanded(false); }}
                    placeholder={t("results.keywordPlaceholder")}
                    aria-label={t("results.keywordLabel")}
                    aria-describedby="results-keyword-hint"
                  />
                </label>
                {terms.length > 0 && (
                  <div className="results-keyword__chips" role="group" aria-label={t("results.activeKeywords")}>
                    {terms.map((term) => (
                      <button
                        key={term}
                        type="button"
                        className="results-keyword__chip"
                        onClick={() => {
                          setQuery(terms.filter((item) => item !== term).join(" "));
                          requestAnimationFrame(() => keywordInputRef.current?.focus());
                        }}
                        aria-label={t("results.removeKeyword", { term })}
                      >
                        {term} ×
                      </button>
                    ))}
                  </div>
                )}
                <p id="results-keyword-hint" className="results-keyword__hint">{t("results.keywordHint")}</p>
              </div>
              <span className="results-count" role="status" aria-live="polite">
                {terms.length
                  ? t("results.filteredCount", { shown: filteredMatches.length, total: matches.length })
                  : t("results.count", { count: matches.length })}
              </span>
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
              {expanded ? t("results.collapse") : t("results.expandAll", { count: filteredMatches.length })}
            </button>
          )}
        </div>
      )}

      {matches.length === 0 && remainingJobs.length > 0 && (
        <div className="results-header">
          <h2 id="matches-heading" tabIndex={-1}>{t("results.foundJobs")}</h2>
        </div>
      )}

      {matches.length > 0 && visible.length > 0 && (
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
                onOpenDetail={(job, selectedMatch) => setDetail({ job, match: selectedMatch })}
                highlightTerms={terms}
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

      {terms.length > 0 && filteredMatches.length === 0 && filteredRemaining.length > 0 && (
        <p className="results-filter-note" role="status">{t("results.filterMatchEmpty")}</p>
      )}

      {terms.length > 0 && filteredMatches.length === 0 && filteredRemaining.length === 0 && (
        <div className="results-filter-empty" role="status">
          <h3>{t("results.filterEmptyTitle")}</h3>
          <p>{t("results.filterEmptyText")}</p>
          <button type="button" className="btn-ghost" onClick={() => setQuery("")}>{t("results.resetFilter")}</button>
        </div>
      )}

      {remainingJobs.length > 0 && (!terms.length || filteredRemaining.length > 0) && (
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
                  ? t("results.viewFound", { count: remainingCount })
                  : t("results.moreFound")}
            </button>
            {matches.length > 0 && (
              <span className="results-remaining-count">
                {t("results.remaining", { count: remainingCount })}
              </span>
            )}
          </div>

          {moreOpen && (
            <ol id="remaining-jobs" className={`remaining-list${view === "grid" ? " remaining-list--grid" : ""}`}>
              {filteredRemaining.map((job) => (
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
      {detail && (
        <JobDetailDialog
          job={detail.job}
          match={detail.match}
          onClose={() => setDetail(null)}
          onGenerateLetter={(job, prepare) => {
            setDetail(null);
            onGenerateLetter(job, prepare);
          }}
          onAtsEvaluate={(job, origin) => {
            setDetail(null);
            onAtsEvaluate?.(job, origin);
          }}
        />
      )}
    </section>
  );
}
