import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { LangProvider } from '../i18n';
import type { ApplicationStatus } from '../lib/applications/contractTypes';
import {
  ApplicationRepositoryError,
  type ApplicationPage,
  type ApplicationRepository,
} from '../lib/applications/repositoryTypes';
import type { SessionApplicationV1 } from '../lib/applications/sessionApplications';
import { createDemoDashboardApplications, DEMO_DASHBOARD_APPLICATION_COUNT } from '../lib/demoData';
import { loadingProfileStatusSignals } from '../lib/profileStatus';
import CompactCareerSummary from './CompactCareerSummary';
import DashboardV2, { DEMO_USER } from './DashboardV2';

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

function repositoryWithList(list: ApplicationRepository['list']): ApplicationRepository {
  return { list } as unknown as ApplicationRepository;
}

function resolvedRepository(items: SessionApplicationV1[]): ApplicationRepository {
  return repositoryWithList(vi.fn<ApplicationRepository['list']>().mockResolvedValue({ items, nextCursor: null }));
}

interface DeferredList {
  readonly list: ApplicationRepository['list'];
  readonly resolve: (page: ApplicationPage) => void;
  readonly reject: (error: unknown) => void;
}

function deferredList(): DeferredList {
  let resolve!: (page: ApplicationPage) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<ApplicationPage>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  const list = vi.fn<ApplicationRepository['list']>();
  list.mockImplementation(() => promise);
  return { list, resolve, reject };
}

interface RenderOptions {
  repository: ApplicationRepository;
  synthetic?: boolean;
  refreshToken?: number;
  sourcePending?: boolean;
  onOpenStatus?: (status: ApplicationStatus) => void;
  onOpenDashboard?: () => void;
}

function renderSummary({
  repository,
  synthetic,
  refreshToken,
  sourcePending,
  onOpenStatus = vi.fn(),
  onOpenDashboard = vi.fn(),
}: RenderOptions) {
  const renderTree = (props: RenderOptions) => (
    <LangProvider>
      <CompactCareerSummary
        repository={props.repository}
        synthetic={props.synthetic}
        refreshToken={props.refreshToken}
        sourcePending={props.sourcePending}
        onOpenDashboard={props.onOpenDashboard ?? onOpenDashboard}
        onOpenStatus={props.onOpenStatus ?? onOpenStatus}
      />
    </LangProvider>
  );
  const view = render(renderTree({ repository, synthetic, refreshToken, sourcePending, onOpenStatus, onOpenDashboard }));
  const root = view.container.querySelector<HTMLElement>('.career-summary-card');
  if (!root) throw new Error('compact career summary root missing');
  return {
    ...view,
    root,
    onOpenStatus,
    onOpenDashboard,
    rerenderSummary: (next: RenderOptions) => view.rerender(renderTree(next)),
  };
}

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem('mj-lang', 'de');
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('CompactCareerSummary — P1 explicit initial and ownership phases', () => {
  it('shows uninitialized then initial-loading without a false 0 before RIS initialization', async () => {
    const deferred = deferredList();
    const repository = repositoryWithList(deferred.list);
    const view = renderSummary({ repository, sourcePending: true });

    expect(view.root).toHaveAttribute('data-phase', 'uninitialized');
    expect(view.root).toHaveAttribute('data-state', 'loading');
    expect(view.root).toHaveAttribute('aria-busy', 'true');
    expect(repository.list).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('Bewerbungen werden geladen…');
    expect(screen.queryByText('Noch keine Bewerbungen vorhanden.')).not.toBeInTheDocument();
    expect(view.root.querySelector('.career-summary-card__count')).toBeNull();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    // Header/actions stay mounted for a stable card layout.
    expect(screen.getByRole('heading', { level: 2, name: 'Meine Bewerbungen' })).toBeInTheDocument();

    view.rerenderSummary({ repository, sourcePending: false });
    await waitFor(() => expect(repository.list).toHaveBeenCalledTimes(1));
    expect(view.root).toHaveAttribute('data-phase', 'initial-loading');
    expect(view.root).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Noch keine Bewerbungen vorhanden.')).not.toBeInTheDocument();

    await act(async () => {
      deferred.resolve({ items: fixtureApplications().slice(0, 3), nextCursor: null });
    });
    await waitFor(() => expect(view.root).toHaveAttribute('data-phase', 'loaded-with-data'));
    expect(view.root).toHaveAttribute('data-state', 'ready');
    expect(view.root).toHaveAttribute('aria-busy', 'false');
    expect(screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 3 insgesamt' })).toBeInTheDocument();
  });

  it('keeps the loading indicator for a delayed RIS answer and only then shows loaded-empty', async () => {
    const deferred = deferredList();
    const view = renderSummary({ repository: repositoryWithList(deferred.list) });

    await waitFor(() => expect(view.root).toHaveAttribute('data-phase', 'initial-loading'));
    expect(screen.queryByText('Noch keine Bewerbungen vorhanden.')).not.toBeInTheDocument();
    expect(view.root.querySelector('.career-summary-card__count')).toBeNull();

    await act(async () => {
      deferred.resolve({ items: [], nextCursor: null });
    });
    await waitFor(() => expect(view.root).toHaveAttribute('data-phase', 'loaded-empty'));
    expect(view.root).toHaveAttribute('data-state', 'empty');
    expect(view.root).toHaveAttribute('aria-busy', 'false');
    expect(screen.getByText('Noch keine Bewerbungen vorhanden.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 0 insgesamt' })).toBeInTheDocument();
  });

  it('renders loaded-with-data and all seven status rows after a successful non-empty load', async () => {
    const view = renderSummary({ repository: resolvedRepository(fixtureApplications()) });
    await waitFor(() => expect(view.root).toHaveAttribute('data-phase', 'loaded-with-data'));
    expect(view.root).toHaveAttribute('data-state', 'ready');
    expect(view.root).toHaveAttribute('aria-busy', 'false');
    const table = screen.getByRole('table', { name: 'Alle sieben Bewerbungsstatus' });
    expect(within(table).getAllByRole('row')).toHaveLength(8);
    expect(
      Array.from(view.root.querySelectorAll('.career-summary-card__count')).map((cell) => cell.textContent),
    ).toEqual(['2', '3', '1', '1', '1', '1', '1']);
  });

  it.each<[ApplicationRepositoryError['code'], string]>([
    ['unauthorized', '401'],
    ['forbidden', '403'],
    ['unavailable', '503'],
  ])('shows error-unavailable without a false empty state for %s (%s) and retries', async (code) => {
    const list = vi
      .fn<ApplicationRepository['list']>()
      .mockRejectedValueOnce(new ApplicationRepositoryError(`request failed with ${code}`, code))
      .mockResolvedValueOnce({ items: fixtureApplications(), nextCursor: null });
    const view = renderSummary({ repository: repositoryWithList(list) });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Bewerbungen konnten nicht geladen werden.');
    expect(view.root).toHaveAttribute('data-phase', 'error-unavailable');
    expect(view.root).toHaveAttribute('data-state', 'error');
    expect(view.root).toHaveAttribute('aria-busy', 'false');
    expect(screen.queryByText('Noch keine Bewerbungen vorhanden.')).not.toBeInTheDocument();
    expect(view.root.querySelector('.career-summary-card__count')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Erneut laden' }));
    await waitFor(() => expect(view.root).toHaveAttribute('data-phase', 'loaded-with-data'));
    expect(list).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('enters refreshing while keeping the loaded counts visible, then updates from the repository', async () => {
    let resolveRefresh!: (page: ApplicationPage) => void;
    const list = vi
      .fn<ApplicationRepository['list']>()
      .mockResolvedValueOnce({ items: fixtureApplications().slice(0, 3), nextCursor: null })
      .mockImplementationOnce(
        () =>
          new Promise<ApplicationPage>((resolve) => {
            resolveRefresh = resolve;
          }),
      );
    const repository = repositoryWithList(list);

    function Harness() {
      const [refreshToken, setRefreshToken] = useState(0);
      return (
        <>
          <button type="button" onClick={() => setRefreshToken((token) => token + 1)}>
            Neu laden
          </button>
          <CompactCareerSummary
            repository={repository}
            refreshToken={refreshToken}
            onOpenDashboard={vi.fn()}
            onOpenStatus={vi.fn()}
          />
        </>
      );
    }

    const view = render(
      <LangProvider>
        <Harness />
      </LangProvider>,
    );
    const root = view.container.querySelector<HTMLElement>('.career-summary-card');
    if (!root) throw new Error('root missing');
    await waitFor(() => expect(root).toHaveAttribute('data-phase', 'loaded-with-data'));
    expect(screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 3 insgesamt' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Neu laden' }));
    await waitFor(() => expect(root).toHaveAttribute('data-phase', 'refreshing'));
    expect(root).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Bewerbungen werden aktualisiert…');
    expect(screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 3 insgesamt' })).toBeInTheDocument();
    expect(root.querySelectorAll('.career-summary-card__count')).toHaveLength(7);

    await act(async () => {
      resolveRefresh({ items: fixtureApplications(), nextCursor: null });
    });
    await waitFor(() => expect(root).toHaveAttribute('data-phase', 'loaded-with-data'));
    expect(root).toHaveAttribute('aria-busy', 'false');
    expect(screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 10 insgesamt' })).toBeInTheDocument();
  });

  it('never shows stale counts or a transient 0 when the repository/identity owner changes', async () => {
    const previous = resolvedRepository([]);
    const deferred = deferredList();
    const next = repositoryWithList(deferred.list);
    const view = renderSummary({ repository: previous });
    await waitFor(() => expect(view.root).toHaveAttribute('data-phase', 'loaded-empty'));
    expect(screen.getByText('Noch keine Bewerbungen vorhanden.')).toBeInTheDocument();

    view.rerenderSummary({ repository: next });
    expect(['uninitialized', 'initial-loading']).toContain(view.root.getAttribute('data-phase'));
    expect(view.root).toHaveAttribute('data-state', 'loading');
    expect(view.root).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Noch keine Bewerbungen vorhanden.')).not.toBeInTheDocument();
    expect(view.root.querySelector('.career-summary-card__count')).toBeNull();
    await waitFor(() => expect(next.list).toHaveBeenCalledTimes(1));
    expect(view.root).toHaveAttribute('data-phase', 'initial-loading');

    await act(async () => {
      deferred.resolve({ items: fixtureApplications().slice(0, 2), nextCursor: null });
    });
    await waitFor(() => expect(view.root).toHaveAttribute('data-phase', 'loaded-with-data'));
    expect(screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 2 insgesamt' })).toBeInTheDocument();
  });

  it('drops previous non-empty counts synchronously on repository switch', async () => {
    const previous = resolvedRepository(fixtureApplications());
    const deferred = deferredList();
    const next = repositoryWithList(deferred.list);
    const view = renderSummary({ repository: previous });
    await waitFor(() => expect(view.root).toHaveAttribute('data-phase', 'loaded-with-data'));
    expect(screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 10 insgesamt' })).toBeInTheDocument();

    view.rerenderSummary({ repository: next });
    expect(['uninitialized', 'initial-loading']).toContain(view.root.getAttribute('data-phase'));
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(view.root.querySelector('.career-summary-card__count')).toBeNull();
    await waitFor(() => expect(next.list).toHaveBeenCalledTimes(1));
  });

  it('renders the synthetic demo stock with 32 applications without a false 0', async () => {
    const demo = createDemoDashboardApplications(new Date('2026-06-15T12:00:00.000Z'));
    expect(demo).toHaveLength(DEMO_DASHBOARD_APPLICATION_COUNT);
    expect(DEMO_DASHBOARD_APPLICATION_COUNT).toBe(32);
    const view = renderSummary({
      repository: resolvedRepository(demo),
      synthetic: true,
    });
    await waitFor(() => expect(view.root).toHaveAttribute('data-phase', 'loaded-with-data'));
    expect(view.root).toHaveAttribute('data-synthetic', 'true');
    expect(screen.getByText('Synthetisch')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 32 insgesamt' })).toBeInTheDocument();
    expect(view.root.querySelectorAll('.career-summary-card__count')).toHaveLength(7);
  });

  it('hands off all seven statuses with their exact status filters', async () => {
    const onOpenStatus = vi.fn();
    const view = renderSummary({
      repository: resolvedRepository(fixtureApplications()),
      onOpenStatus,
    });
    await waitFor(() => expect(view.root).toHaveAttribute('data-phase', 'loaded-with-data'));

    const buttons = Array.from(view.root.querySelectorAll<HTMLButtonElement>('.career-summary-card__status-button'));
    expect(buttons).toHaveLength(7);
    for (const button of buttons) fireEvent.click(button);
    expect(onOpenStatus.mock.calls.map(([status]) => status)).toEqual([
      'draft',
      'submitted',
      'feedback',
      'interview',
      'offer',
      'rejected',
      'withdrawn',
    ]);
  });

  it('renders loading, empty and refreshing copy in English (DE/EN)', async () => {
    window.localStorage.setItem('mj-lang', 'en');
    const deferred = deferredList();
    const view = renderSummary({ repository: repositoryWithList(deferred.list) });
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Loading applications…'));
    await act(async () => {
      deferred.resolve({ items: [], nextCursor: null });
    });
    await waitFor(() => expect(view.root).toHaveAttribute('data-phase', 'loaded-empty'));
    expect(screen.getByText('No applications yet.')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Count' })).toBeInTheDocument();
  });

  it('forwards sourcePending through DashboardV2 without rendering a false 0', async () => {
    const deferred = deferredList();
    const repository = repositoryWithList(deferred.list);
    const { container, rerender } = render(
      <LangProvider>
        <DashboardV2
          user={DEMO_USER}
          isDemo={false}
          careerSummaryRepository={repository}
          careerSummarySourcePending
        />
      </LangProvider>,
    );
    const summary = container.querySelector<HTMLElement>('.career-summary-card');
    expect(summary).not.toBeNull();
    expect(summary).toHaveAttribute('data-phase', 'uninitialized');
    expect(summary).toHaveAttribute('aria-busy', 'true');
    expect(summary?.querySelector('.career-summary-card__count')).toBeNull();
    expect(repository.list).not.toHaveBeenCalled();

    rerender(
      <LangProvider>
        <DashboardV2
          user={DEMO_USER}
          isDemo={false}
          careerSummaryRepository={repository}
          careerSummarySourcePending={false}
        />
      </LangProvider>,
    );
    await waitFor(() => expect(repository.list).toHaveBeenCalledTimes(1));
    expect(summary).toHaveAttribute('data-phase', 'initial-loading');
    await act(async () => {
      deferred.resolve({ items: fixtureApplications().slice(0, 4), nextCursor: null });
    });
    await waitFor(() => expect(summary).toHaveAttribute('data-phase', 'loaded-with-data'));
    expect(screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 4 insgesamt' })).toBeInTheDocument();
  });

  it('does not depend on unrelated CV/privacy loading signals in the profile overview', async () => {
    const signals = loadingProfileStatusSignals('issuer|sub', 'issuer|sub');
    signals.cvStorage.listLoading = true;
    signals.cvStorage.consent.loading = true;
    const { container } = render(
      <LangProvider>
        <DashboardV2
          user={DEMO_USER}
          isDemo={false}
          statusOverview={signals}
          careerSummaryRepository={resolvedRepository(fixtureApplications())}
          careerSummarySynthetic={false}
        />
      </LangProvider>,
    );
    const summary = container.querySelector<HTMLElement>('.career-summary-card');
    expect(summary).not.toBeNull();
    await waitFor(() => expect(summary).toHaveAttribute('data-phase', 'loaded-with-data'));
    expect(container.querySelector('[data-testid="profile-status-overview"]')).not.toBeNull();
    expect(summary).toHaveAttribute('data-state', 'ready');
  });
});
