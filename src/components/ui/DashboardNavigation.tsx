import { useEffect, useRef } from 'react';

export interface DashboardNavigationItem {
  id: string;
  label: string;
  badge?: string;
  disabled?: boolean;
}

interface DashboardNavigationProps {
  items: readonly DashboardNavigationItem[];
  activeId: string;
  ariaLabel: string;
  onSelect: (id: string) => void;
}

const DashboardNavigation = ({ items, activeId, ariaLabel, onSelect }: DashboardNavigationProps) => {
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active) return;
    const navRect = nav.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    const top = activeRect.top - navRect.top + nav.scrollTop;
    const bottom = top + activeRect.height;
    const reduceMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reduceMotion ? 'auto' : 'smooth';
    if (top < nav.scrollTop) {
      nav.scrollTo({ top: Math.max(0, top - 8), behavior });
    } else if (bottom > nav.scrollTop + nav.clientHeight) {
      nav.scrollTo({ top: bottom - nav.clientHeight + 8, behavior });
    }
  }, [activeId]);

  return (
    <nav ref={navRef} className="ui-dashboard-navigation" aria-label={ariaLabel}>
      <ul className="aurora-sidebar-list">
        {items.map((item) => (
          <li key={item.id} className={`aurora-sidebar-item${item.id === activeId ? ' aurora-sidebar-active' : ''}`}>
            <button
              type="button"
              className={`ui-dashboard-navigation__button${item.disabled ? ' ui-dashboard-navigation__button--disabled' : ''}`}
              aria-current={item.id === activeId ? 'page' : undefined}
              aria-disabled={item.disabled || undefined}
              disabled={item.disabled}
              onClick={() => {
                if (!item.disabled) onSelect(item.id);
              }}
            >
              <span>
                {item.label}
                {item.id === activeId ? (
                  <span className="ui-dashboard-navigation__active-marker" aria-hidden="true">✓</span>
                ) : null}
              </span>
              {item.badge ? <span className="aurora-sidebar-tag">{item.badge}</span> : null}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
};

interface DashboardSectionSwitcherProps {
  items: readonly DashboardNavigationItem[];
  activeId: string;
  ariaLabel: string;
  title: string;
  currentLabel: string;
  activeLabel: string;
  idPrefix?: string;
  onSelect: (id: string) => void;
}

/** Compact mobile alternative to the persistent desktop sidebar. */
export const DashboardSectionSwitcher = ({
  items,
  activeId,
  ariaLabel,
  title,
  currentLabel,
  activeLabel,
  idPrefix = 'dashboard-section',
  onSelect,
}: DashboardSectionSwitcherProps) => {
  const activeItem = items.find((item) => item.id === activeId);
  const titleId = `${idPrefix}-switcher-title`;
  const currentId = `${idPrefix}-current`;
  const selectId = `${idPrefix}-select`;
  return (
    <section
      className="dashboard-section-switcher"
      aria-labelledby={titleId}
      data-active-section={activeId}
    >
      <h2 id={titleId} className="dashboard-section-switcher__title">
        {title}
      </h2>
      <p className="dashboard-section-switcher__current" id={currentId} aria-live="polite">
        <span className="dashboard-section-switcher__current-marker" aria-hidden="true">✓</span>
        <span className="dashboard-section-switcher__current-label">{currentLabel}:</span>{' '}
        <strong className="dashboard-section-switcher__current-value">
          {activeItem?.label ?? activeId}
        </strong>
      </p>
      <label className="dashboard-section-switcher__label" htmlFor={selectId}>
        {ariaLabel}
      </label>
      <select
        id={selectId}
        value={activeId}
        aria-describedby={currentId}
        onChange={(event) => onSelect(event.target.value)}
      >
        {items.map((item) => (
          <option key={item.id} value={item.id} disabled={item.disabled}>
            {item.label}{item.badge ? ` — ${item.badge}` : ''}{item.id === activeId ? ` — ${activeLabel}` : ''}
          </option>
        ))}
      </select>
    </section>
  );
};

export default DashboardNavigation;
