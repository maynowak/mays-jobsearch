import type { Lang } from "../../i18n";
import type { CareerDashboardBucket } from "../../lib/career/dashboardAnalytics";

/**
 * Bucket key formatting only — the keys come from `dashboardAnalytics`
 * (`YYYY-MM-DD`, `YYYY-MM`, `YYYY-Www`, `YYYY-Qq`, `YYYY`) and are never
 * re-derived from a date, so no label can invent a value.
 */

const MONTHS_SHORT: Record<Lang, readonly string[]> = {
  de: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

const MONTHS_LONG: Record<Lang, readonly string[]> = {
  de: [
    "Januar", "Februar", "März", "April", "Mai", "Juni",
    "Juli", "August", "September", "Oktober", "November", "Dezember",
  ],
  en: [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ],
};

function monthIndex(key: string): number | null {
  const parts = key.split("-");
  if (parts.length < 2) return null;
  const month = Number(parts[1]);
  return Number.isFinite(month) && month >= 1 && month <= 12 ? month - 1 : null;
}

/** Short axis label (x-axis ticks). */
export function formatBucketAxisLabel(key: string, bucket: CareerDashboardBucket, lang: Lang): string {
  switch (bucket) {
    case "day": {
      const [, month, day] = key.split("-");
      return lang === "de" ? `${day}.${month}.` : `${month}/${day}`;
    }
    case "week": {
      const [year, week] = key.split("-W");
      return lang === "de" ? `KW${week}` : `W${week} ${year.slice(2)}`;
    }
    case "month": {
      const index = monthIndex(key);
      const year = key.slice(0, 4);
      return index === null ? key : `${MONTHS_SHORT[lang][index]} ${year.slice(2)}`;
    }
    case "quarter": {
      const [year, quarter] = key.split("-Q");
      return `${quarter} ${year.slice(2)}`;
    }
    case "year":
      return key;
    default:
      return key;
  }
}

/** Full label used in tooltips and accessible names. */
export function formatBucketFullLabel(key: string, bucket: CareerDashboardBucket, lang: Lang): string {
  switch (bucket) {
    case "day": {
      const [year, month, day] = key.split("-");
      return lang === "de" ? `${day}.${month}.${year}` : `${year}-${month}-${day}`;
    }
    case "week": {
      const [year, week] = key.split("-W");
      return lang === "de" ? `KW${week} · ${year}` : `Week ${week}, ${year}`;
    }
    case "month": {
      const index = monthIndex(key);
      const year = key.slice(0, 4);
      return index === null ? key : `${MONTHS_LONG[lang][index]} ${year}`;
    }
    case "quarter":
      return key.replace("-", " ");
    case "year":
      return key;
    default:
      return key;
  }
}
