import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import ExpandedProfileNavigation from './ExpandedProfileNavigation';
import type { DashboardNavigationItem } from './DashboardNavigation';

const items: readonly DashboardNavigationItem[] = [
  { id: 'overview', label: 'Übersicht' },
  { id: 'profile', label: 'Mein Profil' },
  { id: 'cv', label: 'Lebenslauf', badge: 'Bald verfügbar', disabled: true },
  { id: 'applications', label: 'Bewerbungen' },
  { id: 'preferences', label: 'Job-Präferenzen', badge: 'Bald verfügbar', disabled: true },
  { id: 'settings', label: 'Einstellungen' },
];

describe('JM-CAREER-DASHBOARD-ANALYTICS-01J: ExpandedProfileNavigation', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders all six profile items with their labels, disabled states and badges', () => {
    render(
      <ExpandedProfileNavigation
        items={items}
        activeId="applications"
        ariaLabel="Profilbereiche"
        onSelect={vi.fn()}
      />
    );

    const nav = screen.getByRole('navigation', { name: 'Profilbereiche' });
    const buttons = within(nav).getAllByRole('button');
    expect(buttons).toHaveLength(6);
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Übersicht',
      'Mein Profil',
      'Lebenslauf — Bald verfügbar',
      'Bewerbungen',
      'Job-Präferenzen — Bald verfügbar',
      'Einstellungen',
    ]);

    expect(screen.getByRole('button', { name: 'Lebenslauf — Bald verfügbar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Job-Präferenzen — Bald verfügbar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Lebenslauf — Bald verfügbar' })).toHaveTextContent(
      'Bald verfügbar'
    );
    expect(screen.getByRole('button', { name: 'Job-Präferenzen — Bald verfügbar' })).toHaveTextContent(
      'Bald verfügbar'
    );
    expect(screen.getByRole('button', { name: 'Übersicht' })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: 'Bewerbungen' })).not.toBeDisabled();
  });

  it('marks the active item with aria-current and a visible non-colour-only marker', () => {
    render(
      <ExpandedProfileNavigation
        items={items}
        activeId="applications"
        ariaLabel="Profilbereiche"
        onSelect={vi.fn()}
      />
    );

    const nav = screen.getByRole('navigation', { name: 'Profilbereiche' });
    const current = nav.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    const active = screen.getByRole('button', { name: 'Bewerbungen' });
    expect(current[0]).toBe(active);
    expect(active).toHaveClass('ui-expanded-profile-navigation__button--active');
    const marker = active.querySelector('.ui-expanded-profile-navigation__active-marker');
    expect(marker).toHaveTextContent('✓');
    expect(marker).toHaveAttribute('aria-hidden', 'true');

    const inactive = screen.getByRole('button', { name: 'Übersicht' });
    expect(inactive).not.toHaveAttribute('aria-current');
    expect(inactive.querySelector('.ui-expanded-profile-navigation__active-marker')).toBeNull();
  });

  it('uses native keyboard-focusable buttons and invokes onSelect for enabled items', () => {
    const onSelect = vi.fn();
    render(
      <ExpandedProfileNavigation
        items={items}
        activeId="overview"
        ariaLabel="Profilbereiche"
        onSelect={onSelect}
      />
    );

    const overview = screen.getByRole('button', { name: 'Übersicht' });
    const applications = screen.getByRole('button', { name: 'Bewerbungen' });

    for (const button of screen.getAllByRole('button')) {
      expect(button.tagName).toBe('BUTTON');
      expect(button).toHaveAttribute('type', 'button');
      expect(button.tabIndex).toBe(0);
    }

    overview.focus();
    expect(overview).toHaveFocus();

    fireEvent.click(applications);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('applications');

    onSelect.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Lebenslauf — Bald verfügbar' }));
    expect(onSelect).not.toHaveBeenCalled();
  });
});
