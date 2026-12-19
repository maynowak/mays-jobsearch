import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useLang } from '../i18n';
import type { Lang } from '../i18n';
import {
  CAREER_DASHBOARD_THEMES,
  getCareerDashboardThemeMeta,
} from '../lib/career/dashboardTheme';
import type {
  CareerDashboardTheme,
  CareerDashboardThemeSelection,
} from '../lib/career/dashboardTheme';

export interface CareerDashboardThemeSwitcherProps {
  /** Current persisted selection ('auto' or a manual theme). */
  selection: CareerDashboardThemeSelection;
  /** Theme currently in effect (used by the Auto entry). */
  effectiveTheme: CareerDashboardTheme;
  /** Called when the user picks an option; persists without reload. */
  onChange: (selection: CareerDashboardThemeSelection) => void;
  className?: string;
}

interface SwitcherCopy {
  readonly groupLabel: string;
  readonly triggerLabel: string;
  readonly auto: string;
  readonly autoDesc: string;
  readonly pdfPage: string;
  readonly descs: Readonly<Record<CareerDashboardTheme, string>>;
}

const COPY: Record<Lang, SwitcherCopy> = {
  de: {
    groupLabel: 'Design-Thema',
    triggerLabel: 'Design-Thema des Career Dashboards',
    auto: 'Auto',
    autoDesc: 'Folgt dem System',
    pdfPage: 'S.',
    descs: {
      'premium-light': 'Helle, leuchtende Premium-Fläche',
      'premium-indigo': 'Tiefe Indigo-Bühne mit 2.5D-Glow',
      'premium-light-2.5d': 'Helle Karten, raumtiefe Analytics-Panels',
      'premium-dark': 'Ruhige Graphit-Optik, fokussierte Akzente',
    },
  },
  en: {
    groupLabel: 'Design theme',
    triggerLabel: 'Career Dashboard design theme',
    auto: 'Auto',
    autoDesc: 'Follows the system',
    pdfPage: 'p.',
    descs: {
      'premium-light': 'Bright, luminous premium surface',
      'premium-indigo': 'Deep indigo stage with 2.5D glow',
      'premium-light-2.5d': 'Light cards, spatial analytics panels',
      'premium-dark': 'Calm graphite look, focused accents',
    },
  },
};

interface ThemeOption {
  readonly value: CareerDashboardThemeSelection;
  readonly label: string;
  readonly desc: string;
  readonly swatchClass: string;
  readonly meta: string | null;
}

function ChevronIcon() {
  return (
    <svg
      className="career-dashboard-theme-switcher__chevron"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M4 6l4 4 4-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      className="career-dashboard-theme-switcher__check"
      viewBox="0 0 16 16"
      width="14"
      height="14"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M3 8.5l3.2 3.2L13 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Compact, accessible design switcher for the four approved Career Dashboard
 * themes (plus Auto). Opens a listbox popup; keyboard: ArrowUp/Down, Home/End,
 * Enter/Space, Escape; click outside closes; focus returns to the trigger.
 * Pure SVG/CSS swatches — no remote assets, no extra dependency, no reload.
 */
export function CareerDashboardThemeSwitcher({
  selection,
  effectiveTheme,
  onChange,
  className,
}: CareerDashboardThemeSwitcherProps) {
  const { lang } = useLang();
  const copy = COPY[lang];
  const labelId = useId();
  const valueId = useId();
  const listId = useId();

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const effectiveMeta = getCareerDashboardThemeMeta(effectiveTheme);
  const effectiveLabel = effectiveMeta
    ? lang === 'de'
      ? effectiveMeta.labelDe
      : effectiveMeta.labelEn
    : effectiveTheme;

  const options = useMemo<ThemeOption[]>(() => {
    const autoMeta = getCareerDashboardThemeMeta(effectiveTheme);
    const autoLabel = autoMeta
      ? lang === 'de'
        ? autoMeta.labelDe
        : autoMeta.labelEn
      : effectiveTheme;
    const auto: ThemeOption = {
      value: 'auto',
      label: copy.auto,
      desc: `${copy.autoDesc} · ${autoLabel}`,
      swatchClass: autoMeta ? autoMeta.previewCssClass : '',
      meta: null,
    };
    const manual: ThemeOption[] = CAREER_DASHBOARD_THEMES.map((meta) => ({
      value: meta.id,
      label: lang === 'de' ? meta.labelDe : meta.labelEn,
      desc: copy.descs[meta.id],
      swatchClass: meta.previewCssClass,
      meta: `${copy.pdfPage} ${meta.pdfPage}`,
    }));
    return [auto, ...manual];
  }, [copy, effectiveTheme, lang]);

  const selectedIndex = options.findIndex((option) => option.value === selection);
  const activeOption = options[activeIndex];
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

  // Trigger label: Auto always shows the effective theme.
  const triggerLabel =
    selection === 'auto' ? `${copy.auto} · ${effectiveLabel}` : (selectedOption?.label ?? copy.auto);
  const triggerSwatch =
    (selectedOption?.swatchClass ??
      getCareerDashboardThemeMeta(effectiveTheme)?.previewCssClass ??
      '');

  const close = (returnFocus: boolean): void => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const openList = (): void => {
    const start = selectedIndex >= 0 ? selectedIndex : 0;
    setActiveIndex(start);
    setOpen(true);
  };

  const selectIndex = (index: number): void => {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    close(true);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: Event): void => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  // Keep the active option visible inside the popup.
  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    const option = optionRefs.current[activeIndex];
    if (list && option) {
      if (option.offsetTop < list.scrollTop) {
        list.scrollTop = option.offsetTop - 4;
      } else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
        list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight + 4;
      }
    }
  }, [open, activeIndex]);

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    const count = options.length;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!open) openList();
        else setActiveIndex((index) => (index + 1) % count);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!open) openList();
        else setActiveIndex((index) => (index - 1 + count) % count);
        break;
      case 'Home':
        if (open) {
          event.preventDefault();
          setActiveIndex(0);
        }
        break;
      case 'End':
        if (open) {
          event.preventDefault();
          setActiveIndex(count - 1);
        }
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (open) selectIndex(activeIndex);
        else openList();
        break;
      case 'Escape':
        if (open) {
          event.preventDefault();
          close(true);
        }
        break;
      case 'Tab':
        if (open) setOpen(false);
        break;
      default:
        break;
    }
  };

  const rootClassName = className
    ? `career-dashboard-theme-switcher ${className}`
    : 'career-dashboard-theme-switcher';

  return (
    <div className={rootClassName} ref={rootRef} data-career-theme-switcher="">
      <button
        type="button"
        ref={triggerRef}
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listId}
        aria-labelledby={`${labelId} ${valueId}`}
        aria-activedescendant={open && activeOption ? `${listId}-option-${activeIndex}` : undefined}
        className="career-dashboard-theme-switcher__trigger"
        onClick={() => (open ? close(false) : openList())}
        onKeyDown={onTriggerKeyDown}
      >
        <span
          className={`career-dashboard-theme-switcher__swatch career-dashboard-theme-switcher__swatch--trigger ${triggerSwatch}`}
          aria-hidden="true"
        >
          <span className="career-dashboard-theme-switcher__swatch-bar career-dashboard-theme-switcher__swatch-bar--1" />
          <span className="career-dashboard-theme-switcher__swatch-bar career-dashboard-theme-switcher__swatch-bar--2" />
          <span className="career-dashboard-theme-switcher__swatch-bar career-dashboard-theme-switcher__swatch-bar--3" />
        </span>
        <span className="career-dashboard-theme-switcher__trigger-label">{triggerLabel}</span>
        <ChevronIcon />
      </button>
      <span id={labelId} className="career-dashboard-theme-switcher__visually-hidden">
        {copy.triggerLabel}
      </span>
      <span id={valueId} className="career-dashboard-theme-switcher__visually-hidden">
        {triggerLabel}
      </span>
      <ul
        id={listId}
        ref={listRef}
        role="listbox"
        aria-labelledby={labelId}
        className="career-dashboard-theme-switcher__menu"
        hidden={!open}
      >
        {options.map((option, index) => {
          const isSelected = option.value === selection;
          const isActive = index === activeIndex;
          return (
            <li
              key={option.value}
              id={`${listId}-option-${index}`}
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              role="option"
              aria-selected={isSelected}
              data-career-theme-option={option.value}
              className={[
                'career-dashboard-theme-switcher__option',
                isActive ? 'career-dashboard-theme-switcher__option--active' : '',
                isSelected ? 'career-dashboard-theme-switcher__option--selected' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => selectIndex(index)}
              onMouseEnter={() => setActiveIndex(index)}
            >
              <span
                className={`career-dashboard-theme-switcher__swatch career-dashboard-theme-switcher__swatch--option ${option.swatchClass}`}
                aria-hidden="true"
              >
                <span className="career-dashboard-theme-switcher__swatch-bar career-dashboard-theme-switcher__swatch-bar--1" />
                <span className="career-dashboard-theme-switcher__swatch-bar career-dashboard-theme-switcher__swatch-bar--2" />
                <span className="career-dashboard-theme-switcher__swatch-bar career-dashboard-theme-switcher__swatch-bar--3" />
              </span>
              <span className="career-dashboard-theme-switcher__option-text">
                <span className="career-dashboard-theme-switcher__option-label">
                  {option.label}
                </span>
                <span className="career-dashboard-theme-switcher__option-desc">{option.desc}</span>
              </span>
              <span className="career-dashboard-theme-switcher__option-meta">{option.meta}</span>
              <span
                className="career-dashboard-theme-switcher__option-check"
                aria-hidden="true"
                hidden={!isSelected}
              >
                <CheckIcon />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default CareerDashboardThemeSwitcher;
