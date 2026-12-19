import type { DashboardNavigationItem } from './DashboardNavigation';

interface ExpandedProfileNavigationProps {
  items: readonly DashboardNavigationItem[];
  activeId: string;
  ariaLabel: string;
  onSelect: (id: string) => void;
}

/**
 * JM-CAREER-DASHBOARD-ANALYTICS-01J — compact horizontal profile navigation
 * used only inside the expanded applications workspace. It reuses the shared
 * `DashboardNavigationItem` contract so disabled entries and badges stay in
 * sync with the standard sidebar/mobile switcher.
 */
const ExpandedProfileNavigation = ({
  items,
  activeId,
  ariaLabel,
  onSelect,
}: ExpandedProfileNavigationProps) => (
  <nav className="ui-expanded-profile-navigation" aria-label={ariaLabel}>
    <ul className="ui-expanded-profile-navigation__list">
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <li key={item.id} className="ui-expanded-profile-navigation__item">
            <button
              type="button"
              className={`ui-expanded-profile-navigation__button${isActive ? ' ui-expanded-profile-navigation__button--active' : ''}${item.disabled ? ' ui-expanded-profile-navigation__button--disabled' : ''}`}
              aria-label={item.badge ? `${item.label} — ${item.badge}` : item.label}
              aria-current={isActive ? 'page' : undefined}
              aria-disabled={item.disabled || undefined}
              disabled={item.disabled}
              onClick={() => {
                if (!item.disabled) onSelect(item.id);
              }}
            >
              {isActive ? (
                <span className="ui-expanded-profile-navigation__active-marker" aria-hidden="true">
                  ✓
                </span>
              ) : null}
              <span className="ui-expanded-profile-navigation__label">{item.label}</span>
              {item.badge ? (
                <span className="ui-expanded-profile-navigation__badge">{item.badge}</span>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  </nav>
);

export default ExpandedProfileNavigation;
