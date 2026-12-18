import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { LangProvider } from '../i18n';
import DashboardV2, { DEMO_USER } from './DashboardV2';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8');

const renderApplications = (
  lang: 'de' | 'en' = 'de',
  applicationsSection: ReactNode = <section aria-label="Bewerbungen-Inhalt">Apps</section>
) => {
  localStorage.setItem('mj-lang', lang);
  window.history.replaceState({}, '', '/profil?tab=applications');
  return render(
    <LangProvider>
      <DashboardV2
        user={DEMO_USER}
        isDemo
        cvSection={<section aria-label="Lebenslauf-Inhalt">CV</section>}
        applicationsSection={applicationsSection}
        preferencesSection={<section aria-label="Suchprofil-Inhalt">Prefs</section>}
      />
    </LangProvider>
  );
};

describe('JM-CAREER-DASHBOARD-ANALYTICS-01J: expanded profile navigation (WG-B)', () => {
  beforeEach(() => {
    localStorage.setItem('mj-lang', 'de');
    window.history.replaceState({}, '', '/profil');
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('renders no horizontal navigation in standard mode and keeps the existing sidebar and mobile select intact', () => {
    const { container } = renderApplications();

    expect(screen.queryByRole('navigation', { name: 'Profilbereiche' })).toBeNull();
    expect(container.querySelector('.ui-expanded-profile-navigation')).toBeNull();
    expect(container.querySelector('.dashboard-v2__expanded-nav')).toBeEmptyDOMElement();

    expect(screen.getAllByRole('navigation', { name: 'Navigieren' })).toHaveLength(1);
    expect(container.querySelectorAll('#dashboard-section-select')).toHaveLength(1);

    const sidebar = screen.getByRole('navigation', { name: 'Navigieren' });
    expect(within(sidebar).getAllByRole('button')).toHaveLength(6);
    expect(sidebar.querySelector('[aria-current="page"]')).toHaveTextContent('Bewerbungen');
  });

  it('renders six horizontal items with active applications after expanding and keeps selectSection wiring', () => {
    const { container } = renderApplications();

    fireEvent.click(screen.getByRole('button', { name: 'Arbeitsbereich erweitern' }));
    expect(container.querySelector('.dashboard-v2')).toHaveClass(
      'dashboard-v2--workspace-expanded'
    );

    const nav = screen.getByRole('navigation', { name: 'Profilbereiche' });
    const buttons = within(nav).getAllByRole('button');
    expect(buttons).toHaveLength(6);
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Übersicht',
      'Mein Profil',
      'Lebenslauf',
      'Bewerbungen',
      'Job-Präferenzen',
      'Einstellungen',
    ]);

    const active = within(nav).getByRole('button', { name: 'Bewerbungen' });
    expect(active).toHaveAttribute('aria-current', 'page');
    expect(active.querySelector('.ui-expanded-profile-navigation__active-marker')).toHaveTextContent(
      '✓'
    );
    expect(nav.querySelectorAll('[aria-current="page"]')).toHaveLength(1);

    // The wrapper slot is no longer empty once the expanded navigation renders.
    const slot = container.querySelector('.dashboard-v2__expanded-nav') as HTMLElement;
    expect(slot).toContainElement(nav);
  });

  it('switches the section and collapses the expansion when an item is clicked', () => {
    const { container } = renderApplications();

    fireEvent.click(screen.getByRole('button', { name: 'Arbeitsbereich erweitern' }));
    const nav = screen.getByRole('navigation', { name: 'Profilbereiche' });

    fireEvent.click(within(nav).getByRole('button', { name: 'Übersicht' }));

    const dashboard = container.querySelector('.dashboard-v2') as HTMLElement;
    expect(dashboard).not.toHaveClass('dashboard-v2--workspace-expanded');
    expect(dashboard).toHaveAttribute('data-workspace-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: 'Profilbereiche' })).toBeNull();
    expect(container.querySelector('.dashboard-v2__expanded-nav')).toBeEmptyDOMElement();
    expect(dashboard).toHaveTextContent('Übersicht');
    expect(
      within(screen.getByRole('navigation', { name: 'Navigieren' })).getByRole('button', {
        name: 'Übersicht',
      })
    ).toHaveAttribute('aria-current', 'page');
  });

  it('uses the English accessible navigation label in expanded mode', () => {
    renderApplications('en');

    fireEvent.click(screen.getByRole('button', { name: 'Expand workspace' }));

    const nav = screen.getByRole('navigation', { name: 'Profile sections' });
    expect(within(nav).getAllByRole('button')).toHaveLength(6);
    expect(within(nav).getByRole('button', { name: 'Applications' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(within(nav).getByRole('button', { name: 'Settings' })).toBeInTheDocument();
  });

  it('keeps sticky, layered, scrollable closed contracts in the expanded stylesheet rules', () => {
    // Standard sidebar/mobile switcher are hidden only in the expanded layout.
    expect(css).toMatch(
      /\.layout-profile-command \.dashboard-v2--workspace-expanded \.dashboard-v2__navigation-card,\s*\.layout-profile-command \.dashboard-v2--workspace-expanded \.dashboard-v2__mobile-nav\s*\{\s*display:\s*none;/
    );

    // Expanded root opts out of the standard flex-grow so the explicit
    // centered width (1440 -> 1344, 1920 -> 1680) is honored, not edge-to-edge.
    const expandedRootRule = css.match(
      /\.layout-profile-command \.dashboard-v2--workspace-expanded\s*\{([^}]*)\}/
    );
    expect(expandedRootRule?.[1]).toMatch(/flex:\s*0 0 auto;/);
    expect(expandedRootRule?.[1]).toMatch(/width:\s*min\(1680px, calc\(100vw - 2 \* clamp\(24px, 4vw, 48px\)\)\);/);
    expect(expandedRootRule?.[1]).toMatch(/max-width:\s*1680px;/);
    expect(expandedRootRule?.[1]).toMatch(/margin-inline:\s*auto;/);

    // The reserved wrapper is visible and sticky below the global navbar.
    const expandedNavRule = css.match(
      /\.layout-profile-command \.dashboard-v2--workspace-expanded \.dashboard-v2__expanded-nav\s*\{([^}]*)\}/
    );
    expect(expandedNavRule?.[1]).toMatch(/display:\s*block;/);
    expect(expandedNavRule?.[1]).toMatch(/position:\s*sticky;/);
    expect(expandedNavRule?.[1]).toMatch(
      /top:\s*calc\(var\(--navbar-height,\s*61px\)\s*\+\s*10px\);/
    );
    expect(expandedNavRule?.[1]).toMatch(/z-index:\s*60;/);
    expect(expandedNavRule?.[1]).toMatch(/background:\s*#f8fdff;/);
    expect(expandedNavRule?.[1]).toMatch(/border:\s*1px solid/);
    expect(expandedNavRule?.[1]).toMatch(/box-shadow:/);
    expect(css).not.toMatch(/\.dashboard-v2__expanded-nav:empty/);

    // Horizontal scroll on narrow screens, 44px targets, focus-visible and active marker.
    expect(css).toMatch(
      /\.ui-expanded-profile-navigation\s*\{[^}]*min-width:\s*0;[^}]*overflow-x:\s*auto;[^}]*-webkit-overflow-scrolling:\s*touch;/s
    );
    expect(css).toMatch(
      /\.ui-expanded-profile-navigation__list\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*nowrap;/s
    );
    expect(css).toMatch(
      /\.ui-expanded-profile-navigation__button\s*\{[^}]*min-width:\s*44px;[^}]*min-height:\s*44px;/s
    );
    expect(css).toMatch(
      /\.ui-expanded-profile-navigation__button:focus-visible\s*\{\s*outline:\s*3px solid #0f766e;/
    );
    expect(css).toMatch(
      /\.ui-expanded-profile-navigation__button--active,\s*\.ui-expanded-profile-navigation__button\[aria-current="page"\]\s*\{[^}]*font-weight:\s*800;[^}]*box-shadow:\s*inset 0 -3px 0 #0f766e;/s
    );
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.ui-expanded-profile-navigation/s);
  });
});
