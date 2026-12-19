import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CAREER_DASHBOARD_DARK_SCHEME_QUERY,
  CAREER_DASHBOARD_THEME_STORAGE_KEY,
  isCareerDashboardThemeSelection,
  readCareerDashboardThemeSelection,
  resolveCareerDashboardTheme,
  writeCareerDashboardThemeSelection,
} from '../lib/career/dashboardTheme';
import type {
  CareerDashboardTheme,
  CareerDashboardThemeSelection,
} from '../lib/career/dashboardTheme';

export interface UseCareerDashboardThemeResult {
  /** Persisted selection ('auto' or a manual theme). */
  selection: CareerDashboardThemeSelection;
  /** Theme that is currently in effect (manual wins over system scheme). */
  effectiveTheme: CareerDashboardTheme;
  /** Current `prefers-color-scheme: dark` state (false when unsupported). */
  prefersDark: boolean;
  /** Validates, persists and applies a new selection (no page reload). */
  setSelection: (selection: CareerDashboardThemeSelection) => void;
  /** Convenience: back to system-driven behaviour. */
  resetToAuto: () => void;
}

function readPrefersDark(): boolean {
  try {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia(CAREER_DASHBOARD_DARK_SCHEME_QUERY).matches === true;
  } catch {
    return false;
  }
}

/**
 * Career Dashboard theme state: localStorage-backed selection, live
 * `prefers-color-scheme` tracking for `auto`, and cross-tab sync via the
 * `storage` event. Missing window/matchMedia/localStorage never throw;
 * manual selections always have priority over the system scheme.
 */
export function useCareerDashboardTheme(): UseCareerDashboardThemeResult {
  const [selection, setSelectionState] = useState<CareerDashboardThemeSelection>(() =>
    readCareerDashboardThemeSelection()
  );
  const [prefersDark, setPrefersDark] = useState<boolean>(() => readPrefersDark());

  // System colour scheme changes only matter while the selection is 'auto',
  // but we always track the flag so the UI can report it; resolving the
  // effective theme gives manual selections priority anyway.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    let media: MediaQueryList;
    try {
      media = window.matchMedia(CAREER_DASHBOARD_DARK_SCHEME_QUERY);
    } catch {
      return;
    }
    const onChange = (event: MediaQueryListEvent): void => {
      setPrefersDark(event.matches === true);
    };
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    }
    // Legacy/jsdom fallback (addListener is deprecated but widely present).
    if (typeof media.addListener === 'function') {
      media.addListener(onChange);
      return () => media.removeListener(onChange);
    }
    return undefined;
  }, []);

  // Cross-tab sync: another tab changed the same key. The storage event never
  // fires in the originating tab, and we only mirror the value into state
  // (no write back), so there is no render/storage loop.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (event: StorageEvent): void => {
      if (event.key !== null && event.key !== CAREER_DASHBOARD_THEME_STORAGE_KEY) return;
      const next = readCareerDashboardThemeSelection();
      setSelectionState((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setSelection = useCallback((next: CareerDashboardThemeSelection): void => {
    if (!isCareerDashboardThemeSelection(next)) return;
    writeCareerDashboardThemeSelection(next);
    setSelectionState((prev) => (prev === next ? prev : next));
  }, []);

  const resetToAuto = useCallback((): void => {
    setSelection('auto');
  }, [setSelection]);

  const effectiveTheme = useMemo(
    () => resolveCareerDashboardTheme(selection, prefersDark),
    [selection, prefersDark]
  );

  return { selection, effectiveTheme, prefersDark, setSelection, resetToAuto };
}
