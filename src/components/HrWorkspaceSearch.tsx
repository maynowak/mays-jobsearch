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

  useEffect(() => {
    setResultsOpen(hasQuery);
  }, [hasQuery]);

  useEffect(() => {
    if (!hasQuery) {
      setAnnouncedSummary('');
      return undefined;
    }
    const summary = response.total === 0
      ? t('hrSearch.noResults')
      : t('hrSearch.resultSummary', { count: response.total, areas: response.areaCount });
    const timer = window.setTimeout(() => setAnnouncedSummary(summary), 300);
    return () => window.clearTimeout(timer);
  }, [hasQuery, response.areaCount, response.total, t]);

  const clearSearch = () => {
    setQuery('');
    setAreaFilter(AREA_ALL);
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

      <div className="hr-search__filters" role="group" aria-label={t('hrSearch.filtersLabel')}>
        <div className="hr-search__filter-row" role="group" aria-label={t('hrSearch.areaFiltersLabel')}>
          <span className="hr-search__filter-heading">{t('hrSearch.areaFiltersLabel')}</span>
          <button
            type="button"
            className="hr-search__chip"
            aria-pressed={areaFilter === AREA_ALL}
            aria-label={t('hrSearch.areaFilterOption', { area: t('hrSearch.filter.allAreas') })}
            data-hr-search-area-filter={AREA_ALL}
            onClick={() => setAreaFilter(AREA_ALL)}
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
              onClick={() => setAreaFilter(area)}
            >
              {t(HR_SEARCH_AREA_LABEL_KEYS[area])}
            </button>
          ))}
        </div>
        <div className="hr-search__filter-row" role="group" aria-label={t('hrSearch.safetyFiltersLabel')}>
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
        id="hr-search-results"
        className="hr-search__results"
        data-hr-search-results
        data-expanded={resultsOpen}
      >
        <button
          type="button"
          className="hr-search__results-toggle"
          aria-expanded={resultsOpen}
          aria-controls="hr-search-results-body"
          onClick={() => setResultsOpen((current) => !current)}
        >
          <span>{t('hrSearch.resultsHeading')}</span>
          {hasQuery ? (
            <span data-hr-search-summary>
              {t('hrSearch.resultSummary', { count: response.total, areas: response.areaCount })}
            </span>
          ) : null}
        </button>
        <div id="hr-search-results-body" ref={resultsRef} className="hr-search__result-body" hidden={!resultsOpen}>
          {!hasQuery ? <p className="hr-search__empty">{t('hrSearch.emptyPrompt')}</p> : null}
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
                          <HighlightedText text={result.title} terms={highlightTerms} />
                        </span>
                        <span className="hr-search__result-snippet">
                          <HighlightedText text={result.snippet} terms={highlightTerms} />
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
                      : t('hrSearch.showMore', { count: remaining })}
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
