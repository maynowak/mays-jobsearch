import { useLang } from "../i18n";

export type ResultsPageSize = 10 | 20 | 50 | 100 | 250 | "all";

interface Props {
  page: number;
  pageSize: ResultsPageSize;
  pageCount: number;
  total: number;
  from: number;
  to: number;
  placement: "top" | "bottom";
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: ResultsPageSize) => void;
}

const PAGE_SIZES: ResultsPageSize[] = [10, 20, 50, 100, 250, "all"];

export default function ResultsPagination({
  page,
  pageSize,
  pageCount,
  total,
  from,
  to,
  placement,
  onPageChange,
  onPageSizeChange,
}: Props) {
  const { t } = useLang();
  if (total === 0) return null;

  return (
    <nav
      className={`results-pagination results-pagination--${placement}`}
      data-testid={`results-pagination-${placement}`}
      aria-label={t("results.paginationAria")}
    >
      <label className="results-pagination__size">
        <span>{t("results.pageSize")}</span>
        <select
          value={String(pageSize)}
          onChange={(event) => {
            const next = event.target.value;
            onPageSizeChange(next === "all" ? "all" : Number(next) as ResultsPageSize);
          }}
        >
          {PAGE_SIZES.map((size) => (
            <option key={String(size)} value={String(size)}>
              {size === "all" ? t("results.pageSizeAll") : t("results.pageSizeOption", { count: size })}
            </option>
          ))}
        </select>
      </label>

      <span className="results-pagination__range" data-testid={`results-range-${placement}`}>
        {t("results.pageRange", { from, to, total })}
      </span>

      {pageCount > 1 && (
      <div className="results-pagination__controls">
        <button
          type="button"
          className="results-pagination__button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label={t("results.previousPage")}
        >
          ←
        </button>
        <span className="results-pagination__status" {...(placement === "top" ? { role: "status", "aria-live": "polite" } : {})}>
          {t("results.pageStatus", { page, pages: pageCount })}
        </span>
        <button
          type="button"
          className="results-pagination__button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          aria-label={t("results.nextPage")}
        >
          →
        </button>
      </div>
      )}
    </nav>
  );
}
