import { useState, type ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { LangProvider } from '../i18n';
import type { ApplicationRepository } from '../lib/applications/repositoryTypes';
import type { SessionApplicationV1 } from '../lib/applications/sessionApplications';
import DashboardV2, { DEMO_USER } from './DashboardV2';

// 74px sticky header + 12px safety gap; the in-flow demo banner does not add.
const STICKY_OFFSET = 74 + 12; // 86

const NAV_ITEMS = [
  { id: 'overview', label: 'Übersicht' },
  { id: 'profile', label: 'Mein Profil' },
  { id: 'cv', label: 'Lebenslauf' },
  { id: 'applications', label: 'Bewerbungen' },
  { id: 'preferences', label: 'Job-Präferenzen' },
  { id: 'settings', label: 'Einstellungen' },
] as const;

const SECTIONS = {
  cvSection: <section aria-label="Lebenslauf-Inhalt">CV</section>,
  applicationsSection: <section aria-label="Bewerbungen-Inhalt">Apps</section>,
  preferencesSection: <section aria-label="Suchprofil-Inhalt">Prefs</section>,
};

function renderDashboard(extraProps: Partial<ComponentProps<typeof DashboardV2>> = {}) {
  return render(
    <LangProvider>
      <DashboardV2 user={DEMO_USER} isDemo {...SECTIONS} {...extraProps} />
    </LangProvider>
  );
}

function setWindowScrollY(value: number) {
  Object.defineProperty(window, 'scrollY', { configurable: true, value });
}

function setMainRectTop(top: number) {
  const main = document.getElementById('dashboard-v2-workspace-main');
  if (!main) throw new Error('workspace main missing');
  vi.spyOn(main, 'getBoundingClientRect').mockReturnValue({
    top,
    bottom: top + 1000,
    left: 0,
    right: 1000,
    width: 1000,
    height: 1000,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect);
}

function setStickyVars(navbar = '74px', inFlowBanner = '60px') {
  document.documentElement.style.setProperty('--navbar-height', navbar);
  // The demo banner stays in normal document flow; the variable is present
  // to prove the workspace offset does not add it.
  document.documentElement.style.setProperty('--demo-banner-height', inFlowBanner);
}

let scrollToSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('mj-lang', 'de');
  sessionStorage.clear();
  window.history.replaceState({}, '', '/profil');
  document.body.classList.remove('may-help-open');
  document.documentElement.style.removeProperty('--navbar-height');
  document.documentElement.style.removeProperty('--demo-banner-height');
  document.documentElement.style.removeProperty('scroll-padding-top');
  setWindowScrollY(0);
  scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, '', '/');
  document.body.classList.remove('may-help-open');
  document.documentElement.style.removeProperty('--navbar-height');
  document.documentElement.style.removeProperty('--demo-banner-height');
  document.documentElement.style.removeProperty('scroll-padding-top');
  setWindowScrollY(0);
  vi.restoreAllMocks();
});

describe('UX-06: main navigation aligns the selected workspace at the top', () => {
  for (const item of NAV_ITEMS) {
    it(`scrolls to the top of the workspace when switching to ${item.id}`, () => {
      const start = item.id === 'overview' ? 'settings' : 'overview';
      window.history.replaceState({}, '', `/profil?tab=${start}`);
      renderDashboard();
      setStickyVars();
      setWindowScrollY(800);
      setMainRectTop(50); // document top = 850

      fireEvent.click(
        within(screen.getByRole('navigation', { name: 'Navigieren' })).getByRole('button', {
          name: item.label,
        })
      );

      expect(scrollToSpy).toHaveBeenCalledTimes(1);
      expect(scrollToSpy).toHaveBeenCalledWith({
        top: 850 - STICKY_OFFSET,
        behavior: 'auto',
      });
      expect(
        within(screen.getByRole('navigation', { name: 'Navigieren' })).getByRole('button', {
          name: item.label,
        })
      ).toHaveAttribute('aria-current', 'page');
    });
  }

  it('keeps the 74px navbar fallback and ignores an in-flow 60px demo banner when CSS variables are unavailable', () => {
    window.history.replaceState({}, '', '/profil?tab=overview');
    renderDashboard();
    document.documentElement.style.setProperty('--demo-banner-height', '60px');
    setWindowScrollY(900);
    setMainRectTop(100); // document top = 1000

    fireEvent.click(screen.getByRole('button', { name: 'Mein Profil' }));

    expect(scrollToSpy).toHaveBeenCalledTimes(1);
    expect(scrollToSpy).toHaveBeenCalledWith({
      top: 1000 - STICKY_OFFSET,
      behavior: 'auto',
    });
  });

  it('never scrolls above the document start when the workspace is near the top', () => {
    window.history.replaceState({}, '', '/profil?tab=overview');
    renderDashboard();
    setStickyVars();
    setWindowScrollY(0);
    setMainRectTop(40); // document top = 40 < offset 86

    fireEvent.click(screen.getByRole('button', { name: 'Mein Profil' }));

    expect(scrollToSpy).toHaveBeenCalledTimes(1);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });

  it('honors a larger scroll-padding-top as minimum offset', () => {
    window.history.replaceState({}, '', '/profil?tab=overview');
    renderDashboard();
    setStickyVars();
    document.documentElement.style.scrollPaddingTop = '300px';
    setWindowScrollY(800);
    setMainRectTop(50); // document top = 850

    fireEvent.click(screen.getByRole('button', { name: 'Mein Profil' }));

    expect(scrollToSpy).toHaveBeenCalledWith({ top: 850 - 300, behavior: 'auto' });
  });

  it('uses the sticky header offset when scroll-padding-top is smaller', () => {
    window.history.replaceState({}, '', '/profil?tab=overview');
    renderDashboard();
    setStickyVars();
    document.documentElement.style.scrollPaddingTop = '60px';
    setWindowScrollY(800);
    setMainRectTop(50); // document top = 850

    fireEvent.click(screen.getByRole('button', { name: 'Mein Profil' }));

    expect(scrollToSpy).toHaveBeenCalledWith({
      top: 850 - STICKY_OFFSET,
      behavior: 'auto',
    });
  });

  it('does not scroll on initial render, on the active item, or on unrelated re-renders', () => {
    window.history.replaceState({}, '', '/profil?tab=overview');
    const view = renderDashboard();
    setStickyVars();
    setWindowScrollY(800);
    setMainRectTop(50);

    // Initial mount never scrolls.
    expect(scrollToSpy).not.toHaveBeenCalled();

    // Clicking the already active item is a no-op.
    fireEvent.click(screen.getByRole('button', { name: 'Übersicht' }));
    expect(scrollToSpy).not.toHaveBeenCalled();

    // Help toggle (state re-render) and parent re-render must not scroll.
    fireEvent.click(screen.getByRole('button', { name: 'Hilfe' }));
    expect(scrollToSpy).not.toHaveBeenCalled();

    view.rerender(
      <LangProvider>
        <DashboardV2 user={DEMO_USER} isDemo {...SECTIONS} />
      </LangProvider>
    );
    expect(scrollToSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Hilfe' }));
    expect(scrollToSpy).not.toHaveBeenCalled();
  });

  it('scrolls only once for an explicit switch and not again on later re-renders', () => {
    window.history.replaceState({}, '', '/profil?tab=overview');
    const view = renderDashboard();
    setStickyVars();
    setWindowScrollY(800);
    setMainRectTop(50);

    fireEvent.click(screen.getByRole('button', { name: 'Mein Profil' }));
    expect(scrollToSpy).toHaveBeenCalledTimes(1);

    scrollToSpy.mockClear();

    // Parent re-render and help toggle after the switch do not scroll again.
    view.rerender(
      <LangProvider>
        <DashboardV2 user={DEMO_USER} isDemo {...SECTIONS} />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Hilfe' }));
    expect(scrollToSpy).not.toHaveBeenCalled();

    // Clicking the newly active item again is also a no-op.
    fireEvent.click(screen.getByRole('button', { name: 'Mein Profil' }));
    expect(scrollToSpy).not.toHaveBeenCalled();
  });

  it('uses the same path for the mobile select switcher', () => {
    window.history.replaceState({}, '', '/profil?tab=overview');
    renderDashboard();
    setStickyVars();
    setWindowScrollY(800);
    setMainRectTop(50);

    const select = screen.getByLabelText('Profilbereich wechseln') as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    expect(scrollToSpy).not.toHaveBeenCalled();

    fireEvent.change(select, { target: { value: 'applications' } });
    expect(scrollToSpy).toHaveBeenCalledTimes(1);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 850 - STICKY_OFFSET, behavior: 'auto' });
    expect(screen.getByRole('region', { name: 'Bewerbungen-Inhalt' })).toBeInTheDocument();

    scrollToSpy.mockClear();

    // Selecting the current section again does not scroll.
    fireEvent.change(select, { target: { value: 'applications' } });
    expect(scrollToSpy).not.toHaveBeenCalled();

    fireEvent.change(select, { target: { value: 'cv' } });
    expect(scrollToSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('region', { name: 'Lebenslauf-Inhalt' })).toBeInTheDocument();
  });

  it('uses the same path for the expanded profile navigation buttons', () => {
    window.history.replaceState({}, '', '/profil?tab=applications');
    renderDashboard();
    setStickyVars();
    setWindowScrollY(800);
    setMainRectTop(50);

    fireEvent.click(screen.getByRole('button', { name: 'Arbeitsbereich erweitern' }));
    expect(scrollToSpy).not.toHaveBeenCalled();

    const expandedNav = screen.getByRole('navigation', { name: 'Profilbereiche' });
    const buttons = within(expandedNav).getAllByRole('button');
    expect(buttons).toHaveLength(6);
    for (const button of buttons) {
      expect(button.tagName).toBe('BUTTON');
      expect(button).toHaveAttribute('type', 'button');
    }

    fireEvent.click(within(expandedNav).getByRole('button', { name: 'Übersicht' }));

    expect(scrollToSpy).toHaveBeenCalledTimes(1);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 850 - STICKY_OFFSET, behavior: 'auto' });
    expect(screen.queryByRole('navigation', { name: 'Profilbereiche' })).toBeNull();
  });

  it('keeps native sidebar buttons/select and does not register custom key handlers', () => {
    window.history.replaceState({}, '', '/profil?tab=overview');
    renderDashboard();
    setStickyVars();

    const sidebar = screen.getByRole('navigation', { name: 'Navigieren' });
    const buttons = within(sidebar).getAllByRole('button');
    expect(buttons).toHaveLength(6);
    for (const button of buttons) {
      expect(button.tagName).toBe('BUTTON');
      expect(button).toHaveAttribute('type', 'button');
    }

    // Native select for mobile.
    expect(screen.getByLabelText('Profilbereich wechseln').tagName).toBe('SELECT');

    // A bare keydown without native activation performs no navigation or scroll.
    fireEvent.keyDown(buttons[1], { key: 'Enter' });
    fireEvent.keyDown(buttons[1], { key: ' ' });
    expect(scrollToSpy).not.toHaveBeenCalled();
    expect(window.location.search).toBe('?tab=overview');
  });
});

function fixtureApp(
  localId: string,
  status: SessionApplicationV1['status']
): SessionApplicationV1 {
  return {
    schemaVersion: 1,
    localId,
    job: {
      jobId: `synthetic-job-${localId}`,
      title: `Synthetic Role ${localId}`,
      companyName: 'Synthetic Company',
      location: ['Berlin'],
      source: ['manual'],
      jobOrigin: 'manual',
    },
    documents: { coverLetterDraft: '', coverLetterVersions: [], documentStatus: 'missing' },
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-15T00:00:00.000Z',
    applicationDate: '2026-11-15T00:00:00.000Z',
    status,
    statusHistory: [],
    history: [],
    version: 1,
  };
}

function mockRepository(items: SessionApplicationV1[]): ApplicationRepository {
  const list = vi
    .fn<ApplicationRepository['list']>()
    .mockResolvedValue({ items, nextCursor: null });
  return { list } as unknown as ApplicationRepository;
}

function LocalStateApplications() {
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(false);
  return (
    <section aria-label="Bewerbungen-Inhalt">
      <label htmlFor="local-filter">Statusfilter</label>
      <select
        id="local-filter"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
      >
        <option value="all">Alle</option>
        <option value="draft">Entwurf</option>
      </select>
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Details
      </button>
      <p data-testid="local-state">{`${filter}-${open ? 'open' : 'closed'}`}</p>
    </section>
  );
}

describe('UX-06: programmatic and local interactions never trigger the top scroll', () => {
  it('CompactCareerSummary dashboard jump switches sections without a top scroll and keeps its callback', async () => {
    window.history.replaceState({}, '', '/profil');
    const onOpenCareer = vi.fn();
    const onOpenStatus = vi.fn();
    const repository = mockRepository([fixtureApp('a1', 'rejected')]);
    renderDashboard({
      careerSummaryRepository: repository,
      onOpenApplicationsCareer: onOpenCareer,
      onOpenApplicationsStatus: onOpenStatus,
    });
    const summary = document.querySelector('.career-summary-card') as HTMLElement;
    await waitFor(() => expect(summary).toHaveAttribute('data-state', 'ready'));
    setStickyVars();
    setWindowScrollY(800);
    setMainRectTop(50);

    fireEvent.click(screen.getByRole('button', { name: 'Career Dashboard öffnen' }));

    expect(onOpenCareer).toHaveBeenCalledTimes(1);
    expect(onOpenStatus).not.toHaveBeenCalled();
    expect(scrollToSpy).not.toHaveBeenCalled();
    expect(
      within(screen.getByRole('navigation', { name: 'Navigieren' })).getByRole('button', {
        name: 'Bewerbungen',
      })
    ).toHaveAttribute('aria-current', 'page');
  });

  it('CompactCareerSummary status jump switches sections without a top scroll and keeps the status', async () => {
    window.history.replaceState({}, '', '/profil');
    const onOpenCareer = vi.fn();
    const onOpenStatus = vi.fn();
    const repository = mockRepository([fixtureApp('a1', 'rejected')]);
    renderDashboard({
      careerSummaryRepository: repository,
      onOpenApplicationsCareer: onOpenCareer,
      onOpenApplicationsStatus: onOpenStatus,
    });
    const summary = document.querySelector('.career-summary-card') as HTMLElement;
    await waitFor(() => expect(summary).toHaveAttribute('data-state', 'ready'));
    setStickyVars();
    setWindowScrollY(800);
    setMainRectTop(50);

    fireEvent.click(screen.getByRole('button', { name: /^Absagen:/ }));

    expect(onOpenStatus).toHaveBeenCalledWith('rejected');
    expect(onOpenCareer).not.toHaveBeenCalled();
    expect(scrollToSpy).not.toHaveBeenCalled();
    expect(
      within(screen.getByRole('navigation', { name: 'Navigieren' })).getByRole('button', {
        name: 'Bewerbungen',
      })
    ).toHaveAttribute('aria-current', 'page');
  });

  it('filter changes and detail toggles inside the applications area do not scroll the dashboard top', () => {
    window.history.replaceState({}, '', '/profil?tab=applications');
    renderDashboard({ applicationsSection: <LocalStateApplications /> });
    setStickyVars();
    setWindowScrollY(800);
    setMainRectTop(50);
    expect(scrollToSpy).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Statusfilter'), { target: { value: 'draft' } });
    expect(screen.getByTestId('local-state')).toHaveTextContent('draft-closed');
    expect(scrollToSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(screen.getByTestId('local-state')).toHaveTextContent('draft-open');
    expect(scrollToSpy).not.toHaveBeenCalled();
  });
});
