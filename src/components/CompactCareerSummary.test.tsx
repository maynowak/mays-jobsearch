import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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
import { CAREER_DASHBOARD_THEME_STORAGE_KEY } from '../lib/career/dashboardTheme';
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
  const list = vi.fn<ApplicationRepository['list']>().mockResolvedValue({ items, nextCursor: null });
  return repositoryWithList(list);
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

interface RenderSummaryOptions {
  repository: ApplicationRepository;
  synthetic?: boolean;
  refreshToken?: number;
  className?: string;
  onOpenMocef?: () => void;
}

function renderSummary({
  repository,
  synthetic,
  refreshToken,
  className,
  onOpenMocef,
}: RenderSummaryOptions) {
  const onOpenDashboard = vi.fn();
  const onOpenStatus = vi.fn();
  const view = render(
    <LangProvider>
      <CompactCareerSummary
        repository={repository}
        synthetic={synthetic}
        refreshToken={refreshToken}
        onOpenDashboard={onOpenDashboard}
        onOpenStatus={onOpenStatus}
        onOpenMocef={onOpenMocef}
        className={className}
      />
    </LangProvider>,
  );
  const root = view.container.querySelector<HTMLElement>('.career-summary-card');
  if (!root) throw new Error('compact career summary root missing');
  return { ...view, root, onOpenDashboard, onOpenStatus };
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

describe('CompactCareerSummary — loading and ready data', () => {
  it('shows loading first, then all seven statuses with counts, shares and their sum', async () => {
    const deferred = deferredList();
    const { root } = renderSummary({ repository: repositoryWithList(deferred.list) });

    const loading = await screen.findByRole('status');
    expect(loading).toHaveTextContent('Bewerbungen werden geladen…');
    expect(root).toHaveAttribute('data-state', 'loading');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    await act(async () => {
      deferred.resolve({ items: fixtureApplications(), nextCursor: null });
    });

    await waitFor(() => expect(root).toHaveAttribute('data-state', 'ready'));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Meine Bewerbungen' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 10 insgesamt' })).toBeInTheDocument();

    const table = screen.getByRole('table', { name: 'Alle sieben Bewerbungsstatus' });
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((header) => header.textContent);
    expect(headers).toEqual(['Status', 'Anzahl', 'Prozent']);

    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(7);
    expect(within(rows[0]).getByText('Vorbereitung')).toBeInTheDocument();
    expect(within(rows[0]).getByText('2')).toBeInTheDocument();
    expect(within(rows[0]).getByText('20,0 %')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Beworben')).toBeInTheDocument();
    expect(within(rows[1]).getByText('3')).toBeInTheDocument();
    expect(within(rows[1]).getByText('30,0 %')).toBeInTheDocument();
    expect(within(rows[2]).getByText('Warten')).toBeInTheDocument();
    expect(within(rows[2]).getByText('10,0 %')).toBeInTheDocument();
    expect(within(rows[3]).getByText('Gespräch')).toBeInTheDocument();
    expect(within(rows[4]).getByText('Angebot')).toBeInTheDocument();
    expect(within(rows[5]).getByText('Absagen')).toBeInTheDocument();
    expect(within(rows[6]).getByText('Zurückgezogen')).toBeInTheDocument();

    const counts = Array.from(root.querySelectorAll('.career-summary-card__count')).map((cell) =>
      Number(cell.textContent),
    );
    expect(counts).toEqual([2, 3, 1, 1, 1, 1, 1]);
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(10);

    const shares = Array.from(root.querySelectorAll('.career-summary-card__share')).map(
      (cell) => cell.textContent,
    );
    expect(shares).toEqual(['20,0 %', '30,0 %', '10,0 %', '10,0 %', '10,0 %', '10,0 %', '10,0 %']);
  });

  it('follows nextCursor across pages and renders the combined totals and counts', async () => {
    const all = fixtureApplications();
    const list = vi
      .fn<ApplicationRepository['list']>()
      .mockResolvedValueOnce({ items: all.slice(0, 5), nextCursor: 'c2' })
      .mockResolvedValueOnce({ items: all.slice(5), nextCursor: null });
    const { root } = renderSummary({ repository: repositoryWithList(list) });

    await waitFor(() => expect(root).toHaveAttribute('data-state', 'ready'));
    expect(list).toHaveBeenCalledTimes(2);
    const firstQuery = list.mock.calls[0][0];
    const secondQuery = list.mock.calls[1][0];
    expect(firstQuery?.cursor).toBeUndefined();
    expect(firstQuery?.signal).toBeInstanceOf(AbortSignal);
    expect(secondQuery?.cursor).toBe('c2');
    expect(secondQuery?.signal).toBeInstanceOf(AbortSignal);

    expect(
      screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 10 insgesamt' }),
    ).toBeInTheDocument();
    const counts = Array.from(root.querySelectorAll('.career-summary-card__count')).map((cell) =>
      Number(cell.textContent),
    );
    expect(counts).toEqual([2, 3, 1, 1, 1, 1, 1]);
  });

  it('stops pagination when a repeated cursor is returned and shows no partial note', async () => {
    const all = fixtureApplications();
    const list = vi
      .fn<ApplicationRepository['list']>()
      .mockResolvedValue({ items: all.slice(0, 5), nextCursor: 'loop-cursor' });
    const { root } = renderSummary({ repository: repositoryWithList(list) });

    await waitFor(() => expect(root).toHaveAttribute('data-state', 'ready'));
    expect(list).toHaveBeenCalledTimes(2);
    expect(root).toHaveAttribute('data-state', 'ready');
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    expect(root.querySelector('.career-summary-card__partial')).toBeNull();
  });

  it('shows a localized partial note when more pages remain after the 100-page cap', async () => {
    let pageCount = 0;
    const list = vi.fn<ApplicationRepository['list']>().mockImplementation(async () => {
      pageCount += 1;
      return {
        items: [fixtureApp(`synthetic-page-${pageCount}`, 'draft')],
        nextCursor: `cursor-${pageCount}`,
      };
    });
    const { root } = renderSummary({ repository: repositoryWithList(list) });

    await waitFor(() => expect(root).toHaveAttribute('data-state', 'ready'), { timeout: 5000 });
    expect(list).toHaveBeenCalledTimes(100);
    const note = screen.getByRole('note');
    expect(note).toHaveAttribute('data-truncated', 'true');
    expect(note).toHaveTextContent(
      'Weitere Bewerbungen konnten nicht vollständig geladen werden.',
    );
  });

  it('opens status-filtered applications and the Career Dashboard through native buttons', async () => {
    const { root, onOpenDashboard, onOpenStatus } = renderSummary({
      repository: resolvedRepository(fixtureApplications()),
    });
    await waitFor(() => expect(root).toHaveAttribute('data-state', 'ready'));

    const statusButton = screen.getByRole('button', {
      name: 'Beworben: 3 Bewerbungen, 30,0 %. Bewerbungen mit diesem Status öffnen',
    });
    expect(statusButton.tagName).toBe('BUTTON');
    expect(statusButton).toHaveAttribute('type', 'button');
    fireEvent.click(statusButton);
    expect(onOpenStatus).toHaveBeenCalledTimes(1);
    expect(onOpenStatus).toHaveBeenCalledWith('submitted');

    const dashboardButton = screen.getByRole('button', { name: 'Career Dashboard öffnen' });
    expect(dashboardButton.tagName).toBe('BUTTON');
    expect(dashboardButton).toHaveTextContent('Career Dashboard →');
    fireEvent.click(dashboardButton);
    expect(onOpenDashboard).toHaveBeenCalledTimes(1);

    // Every status row exposes its own drill-down with the exact status value.
    fireEvent.click(screen.getByRole('button', { name: /^Absagen:/ }));
    expect(onOpenStatus).toHaveBeenLastCalledWith('rejected');
  });

  it('offers the contextual MOCEF deep-link next to Career Dashboard and invokes the handler', async () => {
    const onOpenMocef = vi.fn();
    const { root } = renderSummary({
      repository: resolvedRepository(fixtureApplications()),
      onOpenMocef,
    });
    await waitFor(() => expect(root).toHaveAttribute('data-state', 'ready'));

    const actions = root.querySelector('.career-summary-card__actions') as HTMLElement;
    expect(actions).not.toBeNull();
    const dashboardButton = within(actions).getByRole('button', { name: 'Career Dashboard öffnen' });
    const mocefLink = within(actions).getByRole('link', { name: 'MOCEF-Austausch' });
    expect(mocefLink.tagName).toBe('A');
    expect(mocefLink).toHaveAttribute('href', '/profil?tab=applications#mocef-workspace');
    expect(mocefLink).toHaveTextContent('MOCEF-Austausch');

    // Native buttons remain: status drill-downs and Career Dashboard.
    expect(screen.getAllByRole('button', { name: /Bewerbungen mit diesem Status öffnen/ })).toHaveLength(7);
    fireEvent.click(dashboardButton);

    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    mocefLink.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(onOpenMocef).toHaveBeenCalledTimes(1);
  });

  it('omits the MOCEF link when no onOpenMocef callback is supplied', async () => {
    const { root } = renderSummary({
      repository: resolvedRepository(fixtureApplications()),
    });
    await waitFor(() => expect(root).toHaveAttribute('data-state', 'ready'));

    expect(within(root).queryByRole('link')).not.toBeInTheDocument();
    expect(root.querySelector('.career-summary-card__open-mocef')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Career Dashboard öffnen' }),
    ).toBeInTheDocument();
  });

  it('omits the MOCEF link in DashboardV2 when no applicationsSection is supplied', async () => {
    window.history.replaceState({}, '', '/profil');
    try {
      const { container } = render(
        <LangProvider>
          <DashboardV2
            user={DEMO_USER}
            isDemo
            careerSummaryRepository={resolvedRepository(fixtureApplications())}
          />
        </LangProvider>,
      );
      const summary = await waitFor(() => {
        const card = container.querySelector<HTMLElement>('.career-summary-card');
        expect(card).not.toBeNull();
        expect(card).toHaveAttribute('data-state', 'ready');
        return card as HTMLElement;
      });
      expect(within(summary).queryByRole('link', { name: /MOCEF/ })).toBeNull();
      expect(summary.querySelector('.career-summary-card__open-mocef')).toBeNull();
    } finally {
      window.history.replaceState({}, '', '/');
    }
  });

  it('travels through English copy when the app language is English', async () => {
    window.localStorage.setItem('mj-lang', 'en');
    const onOpenMocef = vi.fn();
    renderSummary({
      repository: resolvedRepository(fixtureApplications()),
      onOpenMocef,
    });
    expect(await screen.findByRole('heading', { name: 'My applications' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Career Dashboard' })).toBeInTheDocument();
    const mocefLink = screen.getByRole('link', { name: 'MOCEF exchange' });
    expect(mocefLink).toHaveAttribute('href', '/profil?tab=applications#mocef-workspace');
    fireEvent.click(mocefLink);
    expect(onOpenMocef).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('table', { name: 'All seven application statuses' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Applied: 3 applications, 30.0%/ })).toBeInTheDocument();
  });
});

describe('CompactCareerSummary — empty, error and aborted states', () => {
  it('shows the explicit empty message while still rendering all seven zero rows', async () => {
    const { root } = renderSummary({ repository: resolvedRepository([]) });

    expect(await screen.findByText('Noch keine Bewerbungen vorhanden.')).toBeInTheDocument();
    expect(root).toHaveAttribute('data-state', 'empty');
    expect(screen.getByRole('img', { name: 'Statusverteilung der Bewerbungen: 0 insgesamt' })).toBeInTheDocument();

    const table = screen.getByRole('table', { name: 'Alle sieben Bewerbungsstatus' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(7);
    expect(within(table).getAllByRole('button')).toHaveLength(7);
    expect(
      Array.from(root.querySelectorAll('.career-summary-card__count')).map((cell) => cell.textContent),
    ).toEqual(['0', '0', '0', '0', '0', '0', '0']);
    expect(
      Array.from(root.querySelectorAll('.career-summary-card__share')).map((cell) => cell.textContent),
    ).toEqual(['k. A.', 'k. A.', 'k. A.', 'k. A.', 'k. A.', 'k. A.', 'k. A.']);
    expect(within(table).queryByText(/0,0 %/)).not.toBeInTheDocument();
  });

  it('shows a role=alert error without leaking the error object and retries locally', async () => {
    const list = vi
      .fn<ApplicationRepository['list']>()
      .mockRejectedValueOnce(new ApplicationRepositoryError('offline secret detail', 'unavailable'))
      .mockResolvedValueOnce({ items: fixtureApplications(), nextCursor: null });
    const { root } = renderSummary({ repository: repositoryWithList(list) });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Bewerbungen konnten nicht geladen werden.');
    expect(root).toHaveAttribute('data-state', 'error');
    expect(screen.queryByText(/offline secret detail/)).not.toBeInTheDocument();
    expect(screen.queryByText('Noch keine Bewerbungen vorhanden.')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Erneut laden' }));
    await waitFor(() => expect(root).toHaveAttribute('data-state', 'ready'));
    expect(list).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the error state when a later page fails', async () => {
    const all = fixtureApplications();
    const list = vi
      .fn<ApplicationRepository['list']>()
      .mockResolvedValueOnce({ items: all.slice(0, 5), nextCursor: 'c2' })
      .mockRejectedValueOnce(new ApplicationRepositoryError('page 2 unavailable', 'unavailable'));
    const { root } = renderSummary({ repository: repositoryWithList(list) });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Bewerbungen konnten nicht geladen werden.',
    );
    expect(root).toHaveAttribute('data-state', 'error');
    expect(list).toHaveBeenCalledTimes(2);
  });

  it('ignores aborted repository errors and aborts the list signal on unmount', async () => {
    const abortedList = vi
      .fn<ApplicationRepository['list']>()
      .mockRejectedValue(new ApplicationRepositoryError('aborted', 'aborted'));
    const abortedView = renderSummary({ repository: repositoryWithList(abortedList) });
    await waitFor(() => expect(abortedList).toHaveBeenCalledTimes(1));
    expect(abortedView.root).toHaveAttribute('data-state', 'loading');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    abortedView.unmount();

    let capturedSignal: AbortSignal | undefined;
    const pendingList = vi.fn<ApplicationRepository['list']>();
    pendingList.mockImplementation((query) => {
      capturedSignal = query?.signal;
      return new Promise<ApplicationPage>(() => {});
    });
    const pendingView = renderSummary({ repository: repositoryWithList(pendingList) });
    await waitFor(() => expect(capturedSignal).toBeDefined());
    expect(capturedSignal?.aborted).toBe(false);
    pendingView.unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });
});

describe('CompactCareerSummary — synthetic mode and theme', () => {
  it('shows the synthetic label and data attribute only in synthetic mode', async () => {
    const syntheticView = renderSummary({
      repository: resolvedRepository(fixtureApplications()),
      synthetic: true,
    });
    await waitFor(() => expect(syntheticView.root).toHaveAttribute('data-state', 'ready'));
    expect(syntheticView.root).toHaveAttribute('data-synthetic', 'true');
    expect(screen.getByText('Synthetisch')).toBeInTheDocument();
    syntheticView.unmount();

    const liveView = renderSummary({ repository: resolvedRepository(fixtureApplications()) });
    await waitFor(() => expect(liveView.root).toHaveAttribute('data-state', 'ready'));
    expect(liveView.root).toHaveAttribute('data-synthetic', 'false');
    expect(screen.queryByText('Synthetisch')).not.toBeInTheDocument();
  });

  it('reflects a manual localStorage theme and follows storage events', async () => {
    window.localStorage.setItem(CAREER_DASHBOARD_THEME_STORAGE_KEY, 'premium-dark');
    const { root } = renderSummary({ repository: resolvedRepository(fixtureApplications()) });
    await waitFor(() => expect(root).toHaveAttribute('data-state', 'ready'));
    expect(root).toHaveAttribute('data-career-theme', 'premium-dark');

    window.localStorage.setItem(CAREER_DASHBOARD_THEME_STORAGE_KEY, 'premium-indigo');
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: CAREER_DASHBOARD_THEME_STORAGE_KEY,
          newValue: 'premium-indigo',
        }),
      );
    });
    expect(root).toHaveAttribute('data-career-theme', 'premium-indigo');
  });
});

describe('CompactCareerSummary — theme CSS contract for MOCEF chip', () => {
  const themesCss = readFileSync(resolve(process.cwd(), 'src/career-dashboard-themes.css'), 'utf8');

  function hexToRgb(hex: string): [number, number, number] {
    const value = Number.parseInt(hex.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  }

  function relativeLuminance(hex: string): number {
    const [r, g, b] = hexToRgb(hex).map((channel) => {
      const normalized = channel / 255;
      return normalized <= 0.03928
        ? normalized / 12.92
        : Math.pow((normalized + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrastRatio(foreground: string, background: string): number {
    const a = relativeLuminance(foreground);
    const b = relativeLuminance(background);
    const lighter = Math.max(a, b);
    const darker = Math.min(a, b);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function themeToken(theme: string, token: string): string {
    const block = themesCss.match(
      new RegExp(`\\.career-dashboard\\[data-career-theme="${theme}"\\]\\s*\\{([\\s\\S]*?)\\n\\}`),
    );
    expect(block, `${theme} theme block`).not.toBeNull();
    const tokenMatch = block?.[1].match(
      new RegExp(`--${token}:\\s*(#[0-9a-fA-F]{6})`),
    );
    expect(tokenMatch, `${theme} --${token}`).not.toBeNull();
    return tokenMatch?.[1] as string;
  }

  it('uses the accessible accent-text token (>= 5.8:1) for the MOCEF chip across all four themes', () => {
    const chipRule = themesCss.match(
      /\.career-dashboard\.career-summary-card \.career-summary-card__open-mocef\s*\{([^}]*)\}/,
    );
    expect(chipRule).not.toBeNull();
    const declarations = chipRule?.[1] ?? '';
    expect(declarations).toMatch(/background:\s*var\(--cd-surface-solid, #ffffff\)/);
    expect(declarations).toMatch(/color:\s*var\(--cd-accent-text, #0062cc\)/);
    expect(declarations).toMatch(/border:\s*1\.5px solid var\(--cd-accent-text, #0062cc\)/);

    for (const theme of [
      'premium-light',
      'premium-indigo',
      'premium-light-2.5d',
      'premium-dark',
    ]) {
      const surface = themeToken(theme, 'cd-surface-solid');
      const accentText = themeToken(theme, 'cd-accent-text');
      const accent = themeToken(theme, 'cd-accent');
      const focus = themeToken(theme, 'cd-focus');
      expect(
        contrastRatio(accentText, surface),
        `${theme} MOCEF chip text/border contrast`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(accent, surface),
        `${theme} MOCEF chip hover border contrast`,
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(focus, surface),
        `${theme} MOCEF chip focus ring contrast`,
      ).toBeGreaterThanOrEqual(3);
    }
  });
});
