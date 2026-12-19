/**
 * Career Dashboard theme registry (pure, side-effect free).
 *
 * Owner design system: VIBRANT_CAREER_INTELLIGENCE_2_5D — four themes of ONE
 * Career Dashboard (PDF pages 2-5). The preference is a non-sensitive UI
 * preference stored in localStorage only: no backend call, no personal data,
 * no cross-user state.
 */

export type CareerDashboardTheme =
  | 'premium-light'
  | 'premium-indigo'
  | 'premium-light-2.5d'
  | 'premium-dark';

export type CareerDashboardThemeSelection = 'auto' | CareerDashboardTheme;

/** localStorage key for the theme preference (UI-only, non-sensitive). */
export const CAREER_DASHBOARD_THEME_STORAGE_KEY = 'mays.careerDashboard.theme';

/** Media query used to resolve the `auto` selection. */
export const CAREER_DASHBOARD_DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';

/** `auto` resolves to this theme for light and dark system schemes. */
export const CAREER_DASHBOARD_AUTO_LIGHT_THEME: CareerDashboardTheme = 'premium-light';
export const CAREER_DASHBOARD_AUTO_DARK_THEME: CareerDashboardTheme = 'premium-light-2.5d';

export interface CareerDashboardThemeMeta {
  readonly id: CareerDashboardTheme;
  readonly labelDe: string;
  readonly labelEn: string;
  /** Page of the owner-approved design PDF for this theme. */
  readonly pdfPage: number;
  /** CSS class used by the switcher mini-preview swatch. */
  readonly previewCssClass: string;
  /** Dominant accent token hint (from the approved prototype palette). */
  readonly accent: string;
}

/** Approved theme metadata (PDF: Light=2, Indigo=3, Light 2.5D=4, Dark=5). */
export const CAREER_DASHBOARD_THEMES: readonly CareerDashboardThemeMeta[] = [
  {
    id: 'premium-light',
    labelDe: 'Premium Light',
    labelEn: 'Premium Light',
    pdfPage: 2,
    previewCssClass: 'career-dashboard-theme-switcher__swatch--premium-light',
    accent: '#0A84FF',
  },
  {
    id: 'premium-indigo',
    labelDe: 'Premium Indigo',
    labelEn: 'Premium Indigo',
    pdfPage: 3,
    previewCssClass: 'career-dashboard-theme-switcher__swatch--premium-indigo',
    accent: '#8B5CF6',
  },
  {
    id: 'premium-light-2.5d',
    labelDe: 'Premium Light 2.5D',
    labelEn: 'Premium Light 2.5D',
    pdfPage: 4,
    previewCssClass: 'career-dashboard-theme-switcher__swatch--premium-light-2.5d',
    accent: '#0A84FF',
  },
  {
    id: 'premium-dark',
    labelDe: 'Premium Dark',
    labelEn: 'Premium Dark',
    pdfPage: 5,
    previewCssClass: 'career-dashboard-theme-switcher__swatch--premium-dark',
    accent: '#42ADFF',
  },
];

const THEME_IDS: readonly string[] = CAREER_DASHBOARD_THEMES.map((meta) => meta.id);

export function isCareerDashboardTheme(value: unknown): value is CareerDashboardTheme {
  return typeof value === 'string' && THEME_IDS.includes(value);
}

export function isCareerDashboardThemeSelection(
  value: unknown
): value is CareerDashboardThemeSelection {
  return value === 'auto' || isCareerDashboardTheme(value);
}

export function getCareerDashboardThemeMeta(
  theme: CareerDashboardTheme
): CareerDashboardThemeMeta | null {
  return CAREER_DASHBOARD_THEMES.find((meta) => meta.id === theme) ?? null;
}

/**
 * Resolves the effective theme. `auto` follows the system colour scheme
 * (light -> premium-light, dark -> premium-light-2.5D); a manual selection
 * always wins and is returned unchanged.
 */
export function resolveCareerDashboardTheme(
  selection: CareerDashboardThemeSelection,
  prefersDark: boolean
): CareerDashboardTheme {
  if (selection === 'auto') {
    return prefersDark ? CAREER_DASHBOARD_AUTO_DARK_THEME : CAREER_DASHBOARD_AUTO_LIGHT_THEME;
  }
  return selection;
}

function defaultReadStorage(): Pick<Storage, 'getItem'> | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    // Accessing localStorage can throw (privacy mode / blocked cookies).
    return null;
  }
}

function defaultWriteStorage(): Pick<Storage, 'setItem'> | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Reads the persisted selection. Safe without `window`/storage, tolerant of
 * storage exceptions and invalid values: anything unexpected becomes 'auto'.
 */
export function readCareerDashboardThemeSelection(
  storage?: Pick<Storage, 'getItem'>
): CareerDashboardThemeSelection {
  const target = storage ?? defaultReadStorage();
  if (!target) return 'auto';
  try {
    const raw = target.getItem(CAREER_DASHBOARD_THEME_STORAGE_KEY);
    return isCareerDashboardThemeSelection(raw) ? raw : 'auto';
  } catch {
    return 'auto';
  }
}

/**
 * Persists the selection to localStorage (persistent, non-sensitive UI
 * preference). Returns true only when the value was actually written.
 */
export function writeCareerDashboardThemeSelection(
  selection: CareerDashboardThemeSelection,
  storage?: Pick<Storage, 'setItem'>
): boolean {
  if (!isCareerDashboardThemeSelection(selection)) return false;
  const target = storage ?? defaultWriteStorage();
  if (!target) return false;
  try {
    target.setItem(CAREER_DASHBOARD_THEME_STORAGE_KEY, selection);
    return true;
  } catch {
    return false;
  }
}
