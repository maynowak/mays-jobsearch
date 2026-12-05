import { useLang } from "../i18n";

interface Props {
  count: number;
  scoredCount?: number;
  unscoredCount?: number;
  matching: boolean;
  searching?: boolean;
  onJump: () => void;
  onMatch: () => void;
}

function ActivityDots() {
  return (
    <span className="activity-dots" aria-hidden="true">
      <i /><i /><i />
    </span>
  );
}

export default function SearchResultsSummary({ count, scoredCount = 0, unscoredCount = count, matching, searching = false, onJump, onMatch }: Props) {
  const { t } = useLang();
  const countLabel =
    count === 1
      ? t("searchResults.foundOne")
      : t("searchResults.foundMany", { count });
  const jumpLabel =
    count === 1
      ? t("searchResults.jumpOne")
      : t("searchResults.jumpMany", { count });
  const actionLabel = matching || searching
    ? t("search.matching")
    : scoredCount === 0
      ? t("search.matchButton")
      : unscoredCount > 0
        ? t("search.moreMatches")
        : t("search.buttonRematch");

  return (
    <section id="search-results-summary" className="search-results-summary" aria-labelledby="search-results-summary-title">
      <div className="search-results-summary__copy">
        <p id="search-results-summary-title" className="search-results-summary__count" role="status">
          <span>{countLabel}</span>
          {(matching || searching) && <ActivityDots />}
        </p>
        <p className="search-results-summary__hint">{t("searchResults.hint")}</p>
      </div>
      <div className="search-results-summary__actions">
        <button type="button" className="btn-ghost search-results-summary__jump" onClick={onJump}>
          {jumpLabel}
        </button>
        <button
          id="match-btn"
          type="button"
          className="match-btn"
          onClick={onMatch}
          disabled={matching || searching}
          aria-busy={matching || searching}
        >
          <span className="match-btn__icon" aria-hidden="true">✨</span>
          <span className="btn-label">
            {actionLabel}
          </span>
          {(matching || searching) && <span className="spinner" />}
        </button>
      </div>
    </section>
  );
}
