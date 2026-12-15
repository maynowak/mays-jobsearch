import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Job, Match } from "../types";
import MatchCard from "./MatchCard";
import JobDetailDialog from "./JobDetailDialog";
import RemainingCard from "./RemainingCard";
import MatchRadar from "./MatchRadar";
import ResultsPagination, { type ResultsPageSize } from "./ResultsPagination";
import BackToTopButton from "./BackToTopButton";
import UserHelpDialog from "./UserHelpDialog";
import { useLang } from "../i18n";
import { compareAlphaTitles, parseAlphaRange, alphaSortKey } from "../lib/alphabeticalSort";
import type { WatchlistJobSnapshot } from "../lib/jobWatchlist";
import type { ApplicationStatus } from "../lib/applications/contractTypes";

// WG-D D2: the grid needs two card columns (2 × 340px) plus the 14px gutter
// and breathing room. The decision uses the measured results container width,
// never the window width, because the sidebar and the radar gutter change how
// much space the results actually have.
export const RESULTS_GRID_MIN_WIDTH = 760;

const RESULTS_VIEW_STORAGE_KEY = "mj-results-view";
type ResultsView = "list" | "grid";

export type JobApplicationStatusReadState = "idle" | "loading" | "ready" | "unavailable";

export interface JobApplicationStatusEntry {
  localId: string;
  status: ApplicationStatus;
  version: number;
}

interface Props {
  matches: Match[];
  foundJobs: Job[];
  onGenerateLetter: (job: Job, prepare: string) => void;
  onAtsEvaluate?: (job: Job, descriptionOrigin?: "original" | "reloaded") => void;
  analyzingJobSlug?: string | null;
  expandAllSignal?: number;
  translationModel?: string | null;
  watchlist?: WatchlistJobSnapshot[];
  onToggleWatchlist?: (job: Job) => void;
  isAuthenticated?: boolean;
  applicationStatuses?: Record<string, JobApplicationStatusEntry>;
  applicationStatusReadState?: JobApplicationStatusReadState;
  onApplyJob?: (job: Job) => void;
  onOpenApplication?: (jobId: string, localId: string) => void;
}

type SortMode = "score" | "title" | "title-desc";

interface ResultEntry {
  key: string;
  job: Job;
  match?: Match;
  score: number | null;
  order: number;
}

function searchable(job: Job): string {
  const plainDescription = job.descriptionPlain?.trim()
    || (job.description ?? "").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ");
  return [
    job.title,
    job.company_name,
    ...(job.location ?? []),
    plainDescription,
    ...(job.tags ?? []),
    ...(job.jobTypes ?? []),
    job.contractType,
    job.salary,
  ].filter(Boolean).join(" ").toLowerCase();
}

function buildEntries(foundJobs: Job[], matches: Match[]): ResultEntry[] {
  const bySlug = new Map<string, Match>();
  for (const match of matches) {
    const slug = match.job?.slug;
    if (slug && !bySlug.has(slug)) bySlug.set(slug, match);
  }
  const seen = new Set<string>();
  const entries: ResultEntry[] = [];
  const add = (job: Job, match?: Match) => {
    const key = job.slug;
    if (!key || seen.has(key)) return;
    seen.add(key);
    const score = typeof match?.score === "number" && Number.isFinite(match.score)
      ? match.score
      : null;
    entries.push({ key, job, match, score, order: entries.length });
  };
  for (const job of foundJobs) {
    const match = bySlug.get(job.slug);
    add(match?.job ?? job, match);
  }
  // Defensive: a stale match whose job no longer exists in the search result set
  // must not disappear from the visible result count.
  for (const match of matches) {
    if (match.job?.slug && !seen.has(match.job.slug)) add(match.job, match);
  }
  return entries;
}

export default function Results({
  matches,
  foundJobs,
  onGenerateLetter,
  onAtsEvaluate,
  analyzingJobSlug,
  expandAllSignal = 0,
  translationModel = null,
  watchlist,
  onToggleWatchlist,
  isAuthenticated = false,
  applicationStatuses = {},
  applicationStatusReadState = "idle",
  onApplyJob,
  onOpenApplication,
}: Props) {
  const { t } = useLang();
  // The stored choice is the user's explicit preference. The effective layout
  // may temporarily fall back to list for a narrow container without touching
  // that preference, so widening the container restores the chosen grid.
  const [viewPreference, setViewPreference] = useState<ResultsView>(() => {
    try {
      return localStorage.getItem(RESULTS_VIEW_STORAGE_KEY) === "list" ? "list" : "grid";
    } catch {
      return "grid";
    }
  });
  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const [sort, setSort] = useState<SortMode | "auto">("auto");
  const [query, setQuery] = useState("");
  const [alphaInput, setAlphaInput] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<ResultsPageSize>(20);
  const [scoreFilter, setScoreFilter] = useState<"all" | "scored" | "unscored">("all");
  const [detail, setDetail] = useState<{ job: Job; match?: Match; rank?: number | null } | null>(null);
  const [workflowHelpOpen, setWorkflowHelpOpen] = useState(false);
  const workflowHelpButtonRef = useRef<HTMLButtonElement>(null);
  const keywordInputRef = useRef<HTMLInputElement>(null);
  const scrollFrameRef = useRef<number | null>(null);
  const focusFrameRef = useRef<number | null>(null);
  const canApply = Boolean(isAuthenticated && onApplyJob);

  const entries = useMemo(() => buildEntries(foundJobs, matches), [foundJobs, matches]);
  const hasEntries = entries.length > 0;
  const watchlistedSlugs = useMemo(
    () => new Set((watchlist ?? []).map((entry) => entry.slug)),
    [watchlist]
  );

  useLayoutEffect(() => {
    if (!hasEntries) return;
    const element = resultsRef.current;
    if (!element) return;
    const commitWidth = (width: number) => {
      if (!Number.isFinite(width) || width <= 0) return;
      setContainerWidth((current) =>
        current !== null && Math.abs(current - width) < 0.5 ? current : width
      );
    };
    const readWidth = () => commitWidth(element.getBoundingClientRect().width);
    readWidth();
    if (typeof ResizeObserver === "undefined") {
      const onResize = () => readWidth();
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }
    const observer = new ResizeObserver((observerEntries) => {
      const entry = observerEntries[0];
      if (!entry) return;
      const inlineSize = entry.borderBoxSize?.[0]?.inlineSize;
      const nextWidth = entry.contentRect?.width ?? inlineSize ?? element.getBoundingClientRect().width;
      commitWidth(nextWidth);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasEntries]);

  const gridAvailable = containerWidth === null || containerWidth >= RESULTS_GRID_MIN_WIDTH;
  const effectiveView: ResultsView = viewPreference === "grid" && gridAvailable ? "grid" : "list";
  const chooseView = (next: ResultsView) => {
    setViewPreference(next);
    try { localStorage.setItem(RESULTS_VIEW_STORAGE_KEY, next); } catch { /* preference only */ }
  };

  const hasScores = entries.some((entry) => entry.score !== null);
  const effectiveSort: SortMode = sort === "auto"
    ? hasScores ? "score" : "title"
    : sort === "score" && !hasScores ? "title" : sort;
  const alphaParsed = useMemo(() => parseAlphaRange(alphaInput), [alphaInput]);
  const alphaRange = alphaParsed.range;
  const total = entries.length;
  const scoredCount = entries.filter((entry) => entry.score !== null).length;
  const unscoredCount = total - scoredCount;

  const terms = useMemo(
    () => [...new Set(query.trim().toLowerCase().split(/\s+/).filter(Boolean))],
    [query]
  );
  const searchIndex = useMemo(
    () => new Map(entries.map((entry) => [entry.key, searchable(entry.job)])),
    [entries]
  );

  const filteredEntries = useMemo(() => {
    const scoped = scoreFilter === "scored"
      ? entries.filter((entry) => entry.score !== null)
      : scoreFilter === "unscored"
        ? entries.filter((entry) => entry.score === null)
        : entries;
    const keywordFiltered = terms.length
      ? scoped.filter((entry) => {
          const haystack = searchIndex.get(entry.key) ?? "";
          return terms.every((term) => haystack.includes(term));
        })
      : scoped;
    const filtered = alphaRange
      ? keywordFiltered.filter((entry) => {
          const first = alphaSortKey(entry.job.title || "").charAt(0);
          return first >= alphaRange.from && first <= alphaRange.to;
        })
      : keywordFiltered;
    const sorted = [...filtered];
    if (effectiveSort === "title") {
      sorted.sort((a, b) => compareAlphaTitles(a.job.title || "", b.job.title || ""));
    } else if (effectiveSort === "title-desc") {
      sorted.sort((a, b) => compareAlphaTitles(b.job.title || "", a.job.title || ""));
    } else {
      sorted.sort((a, b) => {
        if (a.score === null && b.score === null) return a.order - b.order;
        if (a.score === null) return 1;
        if (b.score === null) return -1;
        return b.score - a.score || a.order - b.order;
      });
    }
    return sorted;
  }, [alphaRange, entries, effectiveSort, scoreFilter, searchIndex, terms]);

  const scoredOrder = useMemo(() => {
    const ordered = entries
      .filter((entry) => entry.score !== null)
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.order - b.order);
    return new Map(ordered.map((entry, index) => [entry.key, index + 1]));
  }, [entries]);

  const pageCount = pageSize === "all"
    ? 1
    : Math.max(1, Math.ceil(filteredEntries.length / pageSize));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const pageStart = pageSize === "all" ? 0 : (safePage - 1) * pageSize;
  const pageEntries = pageSize === "all"
    ? filteredEntries
    : filteredEntries.slice(pageStart, pageStart + pageSize);
  const rangeFrom = filteredEntries.length ? pageStart + 1 : 0;
  const rangeTo = filteredEntries.length ? pageStart + pageEntries.length : 0;

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  useEffect(() => {
    if (!expandAllSignal) return;
    // Legacy "jump to results" command: keep the default page size and reset
    // to page 1 instead of rendering an unbounded list.
    setPage(1);
  }, [expandAllSignal]);

  useEffect(() => {
    if (!detail || detail.match) return;
    const nextMatch = matches.find((match) => match.job?.slug === detail.job.slug);
    if (nextMatch) setDetail({ job: detail.job, match: nextMatch });
  }, [detail, matches]);

  const cancelPendingFrames = () => {
    if (scrollFrameRef.current !== null) {
      window.cancelAnimationFrame(scrollFrameRef.current);
      scrollFrameRef.current = null;
    }
    if (focusFrameRef.current !== null) {
      window.cancelAnimationFrame(focusFrameRef.current);
      focusFrameRef.current = null;
    }
  };

  // Hooks must run unconditionally, including the 0-result transition.
  useEffect(() => cancelPendingFrames, []);

  useEffect(() => {
    if (scoreFilter === "scored" && scoredCount === 0) setScoreFilter("all");
    if (scoreFilter === "unscored" && unscoredCount === 0) setScoreFilter("all");
  }, [scoreFilter, scoredCount, unscoredCount]);

  if (entries.length === 0) return null;

  const heading = hasScores
    ? effectiveSort === "score"
      ? t("results.yourBest")
      : t("results.titleSorted", { count: total })
    : t("results.foundJobs");
  const subline = hasScores && effectiveSort === "score"
    ? t("results.scoredSummary", { evaluated: scoredCount, total })
    : null;

  const resetPage = () => setPage(1);

  // CONTEXTUAL-USER-HELP-01: closes only the help dialog; filters, pagination,
  // view and the loaded result set stay untouched.
  const closeWorkflowHelp = () => {
    setWorkflowHelpOpen(false);
    window.requestAnimationFrame(() => workflowHelpButtonRef.current?.focus());
  };

  const handlePageChange = (next: number) => {
    setPage(Math.min(Math.max(1, next), pageCount));
    const reducedMotion = typeof window !== "undefined"
      && typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Cancelable: a pending scroll frame from a previous page change must not
    // fire after the component unmounts or after another page change.
    if (scrollFrameRef.current !== null) window.cancelAnimationFrame(scrollFrameRef.current);
    scrollFrameRef.current = window.requestAnimationFrame(() => {
      scrollFrameRef.current = null;
      document.getElementById("matches")?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    });
  };
  const handlePageSizeChange = (size: ResultsPageSize) => {
    setPageSize(size);
    resetPage();
  };

  return (
    <section
      id="matches"
      ref={resultsRef}
      className="results"
      aria-label={t("results.aria")}
      data-effective-view={effectiveView}
      data-grid-available={gridAvailable ? "true" : "false"}
    >
      <div className="results-header">
        <div className="results-header__main">
          <div>
            <h2 id="matches-heading" tabIndex={-1}>{heading}</h2>
            {subline && <p className="results-sub">{subline}</p>}
          </div>
          <div className="results-status-summary" aria-label={t("results.scoreFilter")}>
            <span>{t("results.foundCount", { count: total })}</span>
            <span>{t("results.scoredCount", { count: scoredCount })}</span>
            <span>{t("results.unscoredCount", { count: unscoredCount })}</span>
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
                  onChange={(event) => {
                    setQuery(event.target.value);
                    resetPage();
                  }}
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
                        resetPage();
                        if (focusFrameRef.current !== null) window.cancelAnimationFrame(focusFrameRef.current);
                        focusFrameRef.current = window.requestAnimationFrame(() => {
                          focusFrameRef.current = null;
                          keywordInputRef.current?.focus();
                        });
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
            <label className="results-alpha">
              <span>{t("results.alphaLabel")}</span>
              <input
                type="search"
                value={alphaInput}
                maxLength={5}
                onChange={(event) => { setAlphaInput(event.target.value); resetPage(); }}
                placeholder={t("results.alphaPlaceholder")}
                aria-label={t("results.alphaLabel")}
                aria-invalid={alphaParsed.invalid}
                aria-describedby="results-alpha-hint"
              />
              <span id="results-alpha-hint" className="visually-hidden">{t("results.alphaHint")}</span>
              {alphaParsed.invalid && <span className="results-alpha__error" role="alert">{t("results.alphaInvalid")}</span>}
            </label>
            {(terms.length > 0 || scoreFilter !== "all" || alphaRange) && (
              <span className="results-count">
                {t("results.filteredCount", { shown: filteredEntries.length, total })}
              </span>
            )}
            <div className="results-score-filter" role="group" aria-label={t("results.scoreFilter")}>
              <button
                type="button"
                className={scoreFilter === "all" ? "is-active" : ""}
                aria-pressed={scoreFilter === "all"}
                onClick={() => { setScoreFilter("all"); resetPage(); }}
              >
                {t("results.scoreFilterAll")}
              </button>
              <button
                type="button"
                className={scoreFilter === "scored" ? "is-active" : ""}
                aria-pressed={scoreFilter === "scored"}
                disabled={scoredCount === 0}
                onClick={() => { setScoreFilter("scored"); resetPage(); }}
              >
                {t("results.scoreFilterScored")}
              </button>
              <button
                type="button"
                className={scoreFilter === "unscored" ? "is-active" : ""}
                aria-pressed={scoreFilter === "unscored"}
                disabled={unscoredCount === 0}
                onClick={() => { setScoreFilter("unscored"); resetPage(); }}
              >
                {t("results.scoreFilterUnscored")}
              </button>
            </div>
            <label className="results-sort">
              <span>{t("results.sortLabel")}</span>
              <select
                value={effectiveSort}
                onChange={(event) => {
                  setSort(event.target.value as SortMode);
                  resetPage();
                }}
              >
                {hasScores && <option value="score">{t("results.sortScore")}</option>}
                <option value="title">{t("results.sortTitleAsc")}</option>
                <option value="title-desc">{t("results.sortTitleDesc")}</option>
              </select>
            </label>
            <div
              className="results-view-toggle"
              role="group"
              aria-label={t("results.viewAria")}
              aria-describedby={!gridAvailable ? "results-layout-hint" : undefined}
            >
              <button
                type="button"
                className={effectiveView === "list" ? "is-active" : ""}
                aria-pressed={effectiveView === "list"}
                onClick={() => chooseView("list")}
              >
                {t("results.viewList")}
              </button>
              {gridAvailable && (
                <button
                  type="button"
                  className={effectiveView === "grid" ? "is-active" : ""}
                  aria-pressed={effectiveView === "grid"}
                  onClick={() => chooseView("grid")}
                >
                  {t("results.viewGrid")}
                </button>
              )}
              {!gridAvailable && (
                <span id="results-layout-hint" className="visually-hidden">
                  {t("results.gridUnavailable")}
                </span>
              )}
            </div>
          </div>
        </div>
        {filteredEntries.length > 0 && (
          <ResultsPagination
            page={safePage}
            pageSize={pageSize}
            pageCount={pageCount}
            total={filteredEntries.length}
            from={rangeFrom}
            to={rangeTo}
            placement="top"
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        )}
      </div>

      <div className="results-help-entry">
        <button
          ref={workflowHelpButtonRef}
          type="button"
          className="results-help-entry__button"
          aria-haspopup="dialog"
          onClick={() => setWorkflowHelpOpen(true)}
        >
          <span className="results-help-entry__icon" aria-hidden="true">?</span>
          <span>{t("results.workflowHelp.label")}</span>
        </button>
      </div>

      <MatchRadar
          radarKey={[
            pageEntries.map((entry) => entry.key).join("|"),
            terms.join(" "),
            alphaInput,
            effectiveSort,
            String(safePage),
            String(pageSize),
            effectiveView,
          ].join("::")}
          onActivate={() => undefined}
      />

      {filteredEntries.length > 0 && (
        <>
          <ol className={`match-list${effectiveView === "grid" ? " match-list--grid" : ""}`}>
            {pageEntries.map((entry) => {
              const isAnalyzing = entry.job.slug === analyzingJobSlug;
              const applicationStatus = applicationStatuses[entry.job.slug] ?? null;
              const applicationStatusUnknown =
                !applicationStatus && applicationStatusReadState === "unavailable";
              if (entry.match) {
                return (
                  <MatchCard
                    key={entry.key}
                    match={entry.match}
                    index={entry.order}
                    rank={effectiveSort === "score" ? scoredOrder.get(entry.key) ?? null : null}
                    onGenerateLetter={onGenerateLetter}
                    onAtsEvaluate={onAtsEvaluate}
                    onOpenDetail={(job, selectedMatch) => setDetail({ job, match: selectedMatch, rank: scoredOrder.get(selectedMatch.job?.slug ?? job.slug) ?? null })}
                    highlightTerms={terms}
                    analyzing={isAnalyzing}
                    watchlisted={watchlistedSlugs.has(entry.job.slug)}
                    onToggleWatchlist={onToggleWatchlist}
                    applicationStatus={applicationStatus}
                    applicationStatusUnknown={applicationStatusUnknown}
                    onOpenApplication={onOpenApplication}
                    onApply={canApply ? onApplyJob : undefined}
                  />
                );
              }
              return (
                <RemainingCard
                  key={entry.key}
                  job={entry.job}
                  translationModel={translationModel}
                  onGenerateLetter={onGenerateLetter}
                  onAtsEvaluate={onAtsEvaluate}
                  onOpenDetail={(job) => setDetail({ job })}
                  highlightTerms={terms}
                  analyzing={isAnalyzing}
                  watchlisted={watchlistedSlugs.has(entry.job.slug)}
                  onToggleWatchlist={onToggleWatchlist}
                  applicationStatus={applicationStatus}
                  applicationStatusUnknown={applicationStatusUnknown}
                  onOpenApplication={onOpenApplication}
                  onApply={canApply ? onApplyJob : undefined}
                />
              );
            })}
          </ol>
          {pageCount > 1 && (
          <ResultsPagination
            page={safePage}
            pageSize={pageSize}
            pageCount={pageCount}
            total={filteredEntries.length}
            from={rangeFrom}
            to={rangeTo}
            placement="bottom"
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
          )}
        </>
      )}

      {filteredEntries.length === 0 && (
        <div className="results-filter-empty" role="status">
          <h3>{alphaRange && !terms.length && scoreFilter === "all"
            ? t("results.alphaEmptyTitle")
            : scoreFilter !== "all" && !terms.length
              ? t("results.scoreFilterEmptyTitle")
              : t("results.filterEmptyTitle")}</h3>
          <p>{alphaRange && !terms.length && scoreFilter === "all"
            ? t("results.alphaEmptyText")
            : scoreFilter !== "all" && !terms.length
              ? t("results.scoreFilterEmptyText")
              : t("results.filterEmptyText")}</p>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setQuery("");
              setScoreFilter("all");
              setAlphaInput("");
              resetPage();
            }}
          >
            {t("results.resetFilter")}
          </button>
        </div>
      )}

      {detail && (
        <JobDetailDialog
          job={detail.job}
          match={detail.match}
          rank={detail.rank}
          translationModel={translationModel}
          applicationStatus={applicationStatuses[detail.job.slug] ?? null}
          applicationStatusUnknown={
            !applicationStatuses[detail.job.slug] && applicationStatusReadState === "unavailable"
          }
          onOpenApplication={onOpenApplication}
          onApply={canApply ? onApplyJob : undefined}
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

      {workflowHelpOpen && (
        <UserHelpDialog
          variant="workflow"
          onClose={closeWorkflowHelp}
          returnFocusRef={workflowHelpButtonRef}
        />
      )}

      <BackToTopButton />
    </section>
  );
}
