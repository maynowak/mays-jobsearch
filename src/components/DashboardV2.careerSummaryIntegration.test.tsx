import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { LangProvider } from '../i18n';
import type { ApplicationStatus } from '../lib/applications/contractTypes';
import type { ApplicationRepository } from '../lib/applications/repositoryTypes';
import type { SessionApplicationV1 } from '../lib/applications/sessionApplications';
import DashboardV2, { DEMO_USER } from './DashboardV2';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8');

function fixtureApp(localId: string, status: ApplicationStatus): SessionApplicationV1 {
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

function fixtureApplications(): SessionApplicationV1[] {
  return [
    fixtureApp('synthetic-01', 'draft'),
    fixtureApp('synthetic-02', 'draft'),
    fixtureApp('synthetic-03', 'submitted'),
    fixtureApp('synthetic-04', 'submitted'),
    fixtureApp('synthetic-05', 'submitted'),
    fixtureApp('synthetic-06', 'feedback'),
    fixtureApp('synthetic-07', 'interview'),
    fixtureApp('synthetic-08', 'offer'),
    fixtureApp('synthetic-09', 'rejected'),
    fixtureApp('synthetic-10', 'withdrawn'),
  ];
}

function mockRepository(): ApplicationRepository {
  const list = vi
    .fn<ApplicationRepository['list']>()
    .mockResolvedValue({ items: fixtureApplications(), nextCursor: null });
  return { list } as unknown as ApplicationRepository;
}

interface RenderOptions {
  repository?: ApplicationRepository | null;
  onOpenStatus?: (status: ApplicationStatus) => void;
  onOpenCareer?: () => void;
}

function renderOverview({
  repository = mockRepository(),
  onOpenStatus = vi.fn(),
  onOpenCareer = vi.fn(),
}: RenderOptions = {}) {
  return render(
    <LangProvider>
      <DashboardV2
        user={DEMO_USER}
        isDemo
        applicationsSection={<section aria-label="Bewerbungsinhalt">Applications content</section>}
        careerSummaryRepository={repository}
        onOpenApplicationsStatus={onOpenStatus}
        onOpenApplicationsCareer={onOpenCareer}
      />
    </LangProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('mj-lang', 'de');
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});

describe('JM-CAREER-DASHBOARD-ANALYTICS-01J: overview career summary integration', () => {
  it('loads the compact summary in the overview above the profile card', async () => {
    const { container } = renderOverview();

    const summary = container.querySelector<HTMLElement>('.career-summary-card');
    expect(summary).not.toBeNull();
    await waitFor(() => expect(summary).toHaveAttribute('data-state', 'ready'));

    expect(screen.getByRole('heading', { name: 'Meine Bewerbungen' })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Alle sieben Bewerbungsstatus' });
    expect(within(table).getAllByRole('row')).toHaveLength(8);
    expect(
      screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 10 insgesamt' }),
    ).toBeInTheDocument();

    const profileCard = container.querySelector('.dashboard-v2__profile-card');
    expect(profileCard).not.toBeNull();
    expect(
      Boolean(
        (summary as Node).compareDocumentPosition(profileCard as Node) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);
  });

  it('switches to applications with the requested status filter after a status click', async () => {
    const onOpenStatus = vi.fn();
    const { container } = renderOverview({ onOpenStatus });
    const summary = container.querySelector<HTMLElement>('.career-summary-card');
    await waitFor(() => expect(summary).toHaveAttribute('data-state', 'ready'));

    fireEvent.click(screen.getByRole('button', { name: /^Beworben:/ }));
    expect(onOpenStatus).toHaveBeenCalledTimes(1);
    expect(onOpenStatus).toHaveBeenCalledWith('submitted');

    expect(screen.getByText('Applications content')).toBeInTheDocument();
    const navigation = screen.getByRole('navigation', { name: 'Navigieren' });
    expect(
      within(navigation).getByRole('button', { name: 'Bewerbungen' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('switches to applications after the Career Dashboard button', async () => {
    const onOpenCareer = vi.fn();
    const { container } = renderOverview({ onOpenCareer });
    const summary = container.querySelector<HTMLElement>('.career-summary-card');
    await waitFor(() => expect(summary).toHaveAttribute('data-state', 'ready'));

    fireEvent.click(screen.getByRole('button', { name: 'Career Dashboard öffnen' }));
    expect(onOpenCareer).toHaveBeenCalledTimes(1);

    expect(screen.getByText('Applications content')).toBeInTheDocument();
    const navigation = screen.getByRole('navigation', { name: 'Navigieren' });
    expect(
      within(navigation).getByRole('button', { name: 'Bewerbungen' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('opens the existing MOCEF workspace from the summary action', async () => {
    window.history.replaceState({}, '', '/profil');
    const scrollIntoView = vi.fn();
    const original = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollIntoView;

    try {
      render(
        <LangProvider>
          <DashboardV2
            user={DEMO_USER}
            isDemo
            applicationsSection={
              <section id="mocef-workspace" tabIndex={-1} aria-label="MOCEF-Arbeitsbereich">
                MOCEF workspace content
              </section>
            }
            careerSummaryRepository={mockRepository()}
          />
        </LangProvider>,
      );

      const summary = document.querySelector<HTMLElement>('.career-summary-card');
      expect(summary).not.toBeNull();
      await waitFor(() => expect(summary).toHaveAttribute('data-state', 'ready'));

      const link = within(summary as HTMLElement).getByRole('link', {
        name: 'MOCEF-Austausch',
      });
      expect(link).toHaveAttribute('href', '/profil?tab=applications#mocef-workspace');
      fireEvent.click(link);

      expect(screen.getByText('MOCEF workspace content')).toBeInTheDocument();
      expect(window.location.search).toBe('?tab=applications');
      expect(window.location.hash).toBe('#mocef-workspace');
      await waitFor(() =>
        expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'start' })),
      );
      await waitFor(() =>
        expect(document.getElementById('mocef-workspace')).toHaveFocus(),
      );
      const navigation = screen.getByRole('navigation', { name: 'Navigieren' });
      expect(within(navigation).getByRole('button', { name: 'Bewerbungen' })).toHaveAttribute(
        'aria-current',
        'page',
      );
    } finally {
      HTMLElement.prototype.scrollIntoView = original;
    }
  });

  it('renders no summary when no repository is supplied', () => {
    const { container } = render(
      <LangProvider>
        <DashboardV2 user={DEMO_USER} isDemo />
      </LangProvider>,
    );
    expect(container.querySelector('.career-summary-card')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Meine Bewerbungen' })).not.toBeInTheDocument();
  });

  it('renders no summary when the repository is null', () => {
    const { container } = renderOverview({ repository: null });
    expect(container.querySelector('.career-summary-card')).toBeNull();
  });

  it('keeps the summary spanning the full dashboard grid', () => {
    expect(css).toMatch(
      /\.layout-profile-command \.dashboard-v2__main > \.career-summary-card \{[^}]*grid-column: 1 \/ -1;[^}]*min-width: 0;[^}]*\}/,
    );
  });
});
