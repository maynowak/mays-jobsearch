import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { LangProvider } from '../i18n';
import DashboardV2, { DEMO_USER } from './DashboardV2';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8');

let mountCount = 0;

const StatefulApplications = () => {
  const [note, setNote] = useState('');

  useEffect(() => {
    mountCount += 1;
  }, []);

  return (
    <section aria-label="Bewerbungen-Inhalt">
      <label>
        Bewerbungsnotiz
        <input
          aria-label="Bewerbungsnotiz"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
    </section>
  );
};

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

const dashboardRoot = (container: HTMLElement) =>
  container.querySelector('.dashboard-v2') as HTMLElement;

describe('JM-CAREER-DASHBOARD-ANALYTICS-01J: optional expanded applications workspace', () => {
  beforeEach(() => {
    localStorage.setItem('mj-lang', 'de');
    window.history.replaceState({}, '', '/profil');
    mountCount = 0;
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('starts in the standard layout with the German expand button collapsed by default', () => {
    const { container } = renderApplications();

    const dashboard = dashboardRoot(container);
    expect(dashboard).not.toHaveClass('dashboard-v2--workspace-expanded');
    expect(dashboard).toHaveAttribute('data-workspace-expanded', 'false');

    const button = screen.getByRole('button', { name: 'Arbeitsbereich erweitern' });
    expect(button).toHaveTextContent('Arbeitsbereich erweitern');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-controls', 'dashboard-v2-workspace-main');
    expect(button).toHaveAttribute('type', 'button');
    expect(document.getElementById('dashboard-v2-workspace-main')).toBe(
      container.querySelector('.dashboard-v2__main')
    );

    // The control belongs to the applications area only.
    fireEvent.click(screen.getByRole('button', { name: 'Mein Profil' }));
    expect(
      screen.queryByRole('button', { name: /Arbeitsbereich (erweitern|verkleinern)/ })
    ).toBeNull();
  });

  it('toggles the expanded class, data attribute, aria-expanded and label only on click', () => {
    const { container } = renderApplications();
    const dashboard = dashboardRoot(container);
    const button = screen.getByRole('button', { name: 'Arbeitsbereich erweitern' });

    fireEvent.click(button);
    expect(dashboard).toHaveClass('dashboard-v2--workspace-expanded');
    expect(dashboard).toHaveAttribute('data-workspace-expanded', 'true');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveTextContent('Arbeitsbereich verkleinern');

    fireEvent.click(button);
    expect(dashboard).not.toHaveClass('dashboard-v2--workspace-expanded');
    expect(dashboard).toHaveAttribute('data-workspace-expanded', 'false');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveTextContent('Arbeitsbereich erweitern');
  });

  it('keeps the applications subtree mounted and preserves child input values across toggles', () => {
    renderApplications('de', <StatefulApplications />);

    const input = screen.getByLabelText('Bewerbungsnotiz') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Bewerbung 42' } });
    expect(input.value).toBe('Bewerbung 42');

    const button = screen.getByRole('button', { name: 'Arbeitsbereich erweitern' });
    fireEvent.click(button);

    const inputAfterExpand = screen.getByLabelText('Bewerbungsnotiz') as HTMLInputElement;
    expect(inputAfterExpand).toBe(input);
    expect(inputAfterExpand.value).toBe('Bewerbung 42');
    expect(mountCount).toBe(1);

    fireEvent.click(screen.getByRole('button', { name: 'Arbeitsbereich verkleinern' }));
    const inputAfterCollapse = screen.getByLabelText('Bewerbungsnotiz') as HTMLInputElement;
    expect(inputAfterCollapse).toBe(input);
    expect(inputAfterCollapse.value).toBe('Bewerbung 42');
    expect(mountCount).toBe(1);
  });

  it('resets the expanded state when switching to another profile section', () => {
    const { container } = renderApplications();
    const dashboard = dashboardRoot(container);
    const navigation = screen.getByRole('navigation', { name: 'Navigieren' });

    fireEvent.click(screen.getByRole('button', { name: 'Arbeitsbereich erweitern' }));
    expect(dashboard).toHaveClass('dashboard-v2--workspace-expanded');

    fireEvent.click(within(navigation).getByRole('button', { name: 'Einstellungen' }));
    expect(dashboard).not.toHaveClass('dashboard-v2--workspace-expanded');
    expect(dashboard).toHaveAttribute('data-workspace-expanded', 'false');
    expect(
      screen.queryByRole('button', { name: /Arbeitsbereich (erweitern|verkleinern)/ })
    ).toBeNull();

    fireEvent.click(within(navigation).getByRole('button', { name: 'Bewerbungen' }));
    const reopenedButton = screen.getByRole('button', { name: 'Arbeitsbereich erweitern' });
    expect(reopenedButton).toHaveAttribute('aria-expanded', 'false');
    expect(dashboard).not.toHaveClass('dashboard-v2--workspace-expanded');
  });

  it('uses the English expand and collapse labels', () => {
    renderApplications('en');

    const button = screen.getByRole('button', { name: 'Expand workspace' });
    expect(button).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(button);
    expect(button).toHaveTextContent('Collapse workspace');
    expect(button).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(button);
    expect(button).toHaveTextContent('Expand workspace');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps the stylesheet contracts for centered standard and scoped expanded layouts', () => {
    expect(css).not.toContain('margin-left: calc((100% - var(--jm-profile-shell-width)) / 2);');
    expect(css).toContain('.layout-profile-command .dashboard-v2--workspace-expanded {');
    expect(css).toContain(
      'width: min(1680px, calc(100vw - 2 * clamp(24px, 4vw, 48px)));'
    );
    const expandedRootRule = css.match(
      /\.layout-profile-command \.dashboard-v2--workspace-expanded\s*\{([^}]*)\}/
    );
    expect(expandedRootRule?.[1]).toMatch(/flex:\s*0 0 auto;/);
    expect(expandedRootRule?.[1]).toMatch(/margin-inline:\s*auto;/);
    expect(expandedRootRule?.[1]).toMatch(/max-width:\s*1680px;/);
    expect(css).toContain('width: calc(100vw - 2 * clamp(12px, 3vw, 24px));');
    expect(css).toMatch(
      /\.layout-profile-command \.dashboard-v2--workspace-expanded \.dashboard-v2__navigation-card,\s*\.layout-profile-command \.dashboard-v2--workspace-expanded \.dashboard-v2__mobile-nav\s*\{\s*display:\s*none;/
    );
    expect(css).toMatch(
      /\.layout-profile-command \.dashboard-v2--workspace-expanded \.dashboard-v2__layout\s*\{\s*grid-template-columns:\s*minmax\(0, 1fr\);/
    );
  });
});
