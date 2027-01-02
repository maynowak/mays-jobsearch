import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useLang } from '../i18n';
import Badge from './ui/Badge';
import FieldClear from './FieldClear';
import HighlightedText from './HighlightedText';
import {
  HR_SEARCH_AREAS,
  HR_SEARCH_AREA_LABEL_KEYS,
  HR_SEARCH_INITIAL_GROUP_LIMIT,
  searchHrIndex,
  type HrSearchArea,
  type HrSearchIndex,
  type HrSearchResult,
  type HrSearchSafetyFilter,
} from '../lib/hrSearchIndex';

interface Props {
  index: HrSearchIndex;
  onSelectResult: (result: HrSearchResult, query: string) => void;
}

const AREA_ALL = 'all' as const;
type AreaSelection = typeof AREA_ALL | HrSearchArea;

export default function HrWorkspaceSearch({ index, onSelectResult }: Props) {
  const { t } = useLang();
  const [query, setQuery] = useState('');
  const [areaFilter, setAreaFilter] = useState<AreaSelection>(AREA_ALL);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [safetyFilter, setSafetyFilter] = useState<HrSearchSafetyFilter>('all');
  const [expandedAreas, setExpandedAreas] = useState<Readonly<Record<string, boolean>>>({});
  const [resultsOpen, setResultsOpen] = useState(false);
  const [announcedSummary, setAnnouncedSummary] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const response = useMemo(
    () => searchHrIndex(index, query, { area: areaFilter, safety: safetyFilter }),
    [areaFilter, index, query, safetyFilter],
  );
  const hasQuery = response.normalizedQuery.length > 0;
  const highlightTerms = useMemo(() => [...response.terms], [response.terms]);
  const areaOptionLabel = (area: AreaSelection): string => area === AREA_ALL
    ? t('hrSearch.filter.allAreas')
    : t(HR_SEARCH_AREA_LABEL_KEYS[area]);
  const matchCountLabel = (count: number): string => (
    t(count === 1 ? 'hrSearch.matchCount.one' : 'hrSearch.matchCount.other', { count })
  );
  const areaCountLabel = (count: number): string => (
    t(count === 1 ? 'hrSearch.areaCount.one' : 'hrSearch.areaCount.other', { count })
  );
  const summaryLabel = hasQuery
    ? t('hrSearch.resultSummary', {
      matches: matchCountLabel(response.total),
      areas: areaCountLabel(response.areaCount),
    })
    : '';
  const announcedResultText = response.total === 0 ? t('hrSearch.noResults') : summaryLabel;

  useEffect(() => {
    setResultsOpen(hasQuery);
  }, [hasQuery]);

  useEffect(() => {
    if (!hasQuery) {
      setAnnouncedSummary('');
      return undefined;
    }
    const timer = window.setTimeout(() => setAnnouncedSummary(announcedResultText), 300);
    return () => window.clearTimeout(timer);
  }, [announcedResultText, hasQuery]);

  const clearSearch = () => {
    setQuery('');
    setAreaFilter(AREA_ALL);
    setFiltersOpen(false);
    setSafetyFilter('all');
    setExpandedAreas({});
    setResultsOpen(false);
    inputRef.current?.focus();
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      clearSearch();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setResultsOpen(true);
      window.requestAnimationFrame(() => {
        resultsRef.current?.querySelector<HTMLButtonElement>('[data-hr-search-result]')?.focus();
      });
    }
  };

  const toggleAreaExpansion = (area: HrSearchArea) => {
    setExpandedAreas((current) => ({ ...current, [area]: !current[area] }));
  };

  return (
    <section
      className="hr-search"
      role="search"
      aria-label={t('hrSearch.label')}
      data-hr-search
    >
      <div className="hr-search__bar">
        <label className="hr-search__label" htmlFor="hr-search-input">
          {t('hrSearch.fieldLabel')}
        </label>
        <div className="hr-search__input-wrap">
          <span className="hr-search__icon" aria-hidden="true">🔎</span>
          <input
            ref={inputRef}
            id="hr-search-input"
            type="search"
            className="hr-search__input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={t('hrSearch.placeholder')}
            autoComplete="off"
            spellCheck={false}
            aria-controls="hr-search-results"
            aria-expanded={resultsOpen}
            data-hr-search-input
          />
          <FieldClear
            visible={query.length > 0}
            label={t('hrSearch.clear')}
            onClear={clearSearch}
          />
        </div>
        <p className="hr-search__hint">{t('hrSearch.localOnly')}</p>
      </div>

      <div className="hr-search__controls">
        <button
          type="button"
          className="hr-search__chip hr-search__filter-toggle"
          aria-expanded={filtersOpen}
          aria-controls="hr-search-area-filters"
          aria-label={t('hrSearch.areaFilterToggleLabel')}
          data-hr-search-filter-toggle
          onClick={() => setFiltersOpen((current) => !current)}
        >
          <span>{t('hrSearch.areaFilterToggle', { area: areaOptionLabel(areaFilter) })}</span>
          <span aria-hidden="true">{filtersOpen ? '▴' : '▾'}</span>
        </button>
        <div className="hr-search__filter-row hr-search__safety-row" role="group" aria-label={t('hrSearch.safetyFiltersLabel')}>
          <span className="hr-search__filter-heading">{t('hrSearch.safetyFiltersLabel')}</span>
          {(['all', 'BLOCK', 'REVIEW', 'ALLOW'] as const).map((safety) => (
            <button
              key={safety}
              type="button"
              className="hr-search__chip"
              aria-pressed={safetyFilter === safety}
              data-hr-search-safety-filter={safety}
              onClick={() => setSafetyFilter(safety)}
            >
              {t(`hrSearch.safety.${safety}`)}
            </button>
          ))}
        </div>
      </div>
      <div
        id="hr-search-area-filters"
        className="hr-search__area-filters"
        hidden={!filtersOpen}
        data-hr-search-area-filters
      >
        <div className="hr-search__filter-row" role="group" aria-label={t('hrSearch.areaFiltersLabel')}>
          <span className="hr-search__filter-heading">{t('hrSearch.areaFiltersLabel')}</span>
          <button
            type="button"
            className="hr-search__chip"
            aria-pressed={areaFilter === AREA_ALL}
            aria-label={t('hrSearch.areaFilterOption', { area: t('hrSearch.filter.allAreas') })}
            data-hr-search-area-filter={AREA_ALL}
            onClick={() => { setAreaFilter(AREA_ALL); setFiltersOpen(false); }}
          >
            {t('hrSearch.filter.allAreas')}
          </button>
          {HR_SEARCH_AREAS.map((area) => (
            <button
              key={area}
              type="button"
              className="hr-search__chip"
              aria-pressed={areaFilter === area}
              aria-label={t('hrSearch.areaFilterOption', { area: t(HR_SEARCH_AREA_LABEL_KEYS[area]) })}
              data-hr-search-area-filter={area}
              onClick={() => { setAreaFilter(area); setFiltersOpen(false); }}
            >
              {t(HR_SEARCH_AREA_LABEL_KEYS[area])}
            </button>
          ))}
        </div>
      </div>

      {!hasQuery ? (
        <p className="hr-search__empty" data-hr-search-empty>{t('hrSearch.emptyPrompt')}</p>
      ) : null}

      <div
        id="hr-search-results"
        className="hr-search__results"
        data-hr-search-results
        data-expanded={resultsOpen}
        hidden={!hasQuery}
      >
        <button
          type="button"
          className="hr-search__results-toggle"
          aria-expanded={resultsOpen}
          aria-controls="hr-search-results-body"
          data-hr-search-results-toggle
          onClick={() => setResultsOpen((current) => !current)}
        >
          <span>{t('hrSearch.resultsHeading')}</span>
          {hasQuery ? <span data-hr-search-summary>{summaryLabel}</span> : null}
        </button>
        <div id="hr-search-results-body" ref={resultsRef} className="hr-search__result-body" hidden={!resultsOpen}>
          {hasQuery && response.total === 0 ? (
            <p className="hr-search__empty" data-hr-search-no-results>{t('hrSearch.noResults')}</p>
          ) : null}
          {hasQuery ? response.groups.map((group) => {
            const areaLabel = t(HR_SEARCH_AREA_LABEL_KEYS[group.area]);
            const showAll = expandedAreas[group.area] === true;
            const visibleResults = showAll
              ? group.results
              : group.results.slice(0, HR_SEARCH_INITIAL_GROUP_LIMIT);
            const remaining = group.count - HR_SEARCH_INITIAL_GROUP_LIMIT;
            return (
              <details
                key={group.area}
                className="hr-search__group"
                open
                data-hr-search-group={group.area}
                data-hr-search-group-count={group.count}
              >
                <summary>
                  <span>{areaLabel}</span>
                  <span className="hr-search__group-count">{group.count}</span>
                </summary>
                <ul className="hr-search__list">
                  {visibleResults.map((result) => (
                    <li key={result.id} data-hr-search-result-item={result.id}>
                      <button
                        type="button"
                        className="hr-search__result"
                        data-hr-search-result={result.id}
                        data-hr-search-result-area={result.area}
                        data-hr-search-safety={result.safetyClassification ?? 'NONE'}
                        onClick={() => onSelectResult(result, query.trim())}
                      >
                        <span className="hr-search__result-title">
                          <HighlightedText text={result.title} terms={highlightTerms} highlightMode="hr-search" />
                        </span>
                        <span className="hr-search__result-snippet">
                          <HighlightedText text={result.snippet} terms={highlightTerms} highlightMode="hr-search" />
                        </span>
                        {result.safetyClassification ? (
                          <Badge
                            tone={result.safetyClassification === 'ALLOW' ? 'active' : result.safetyClassification === 'REVIEW' ? 'soon' : 'neutral'}
                            className="hr-search__result-badge"
                            data-hr-search-result-safety={result.safetyClassification}
                          >
                            {t(`hrSearch.safety.${result.safetyClassification}`)}
                          </Badge>
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ul>
                {remaining > 0 ? (
                  <button
                    type="button"
                    className="btn-ghost hr-search__more"
                    data-hr-search-show-more={group.area}
                    aria-expanded={showAll}
                    onClick={() => toggleAreaExpansion(group.area)}
                  >
                    {showAll
                      ? t('hrSearch.showFewer')
                      : t(remaining === 1 ? 'hrSearch.showMore.one' : 'hrSearch.showMore.other', { count: remaining })}
                  </button>
                ) : null}
              </details>
            );
          }) : null}
        </div>
      </div>
      <p className="hr-search__live" role="status" aria-live="polite" aria-atomic="true" data-hr-search-announcement>
        {announcedSummary}
      </p>
    </section>
  );
}
