import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LangProvider } from '../i18n';
import ApplicationsSection, { type ApplicationsOpenRequest } from './ApplicationsSection';
import {
  createSessionApplication,
  transitionSessionStatus,
  type SessionApplicationV1,
} from '../lib/applications/sessionApplications';
import { createSessionApplicationRepository } from '../lib/applications/sessionRepository';
import {
  ApplicationRepositoryError,
  type ApplicationRepository,
} from '../lib/applications/repositoryTypes';

const NOW = '2026-11-02T10:00:00.000Z';

function draftApp(localId: string, title: string): SessionApplicationV1 {
  return createSessionApplication({
    localId,
    now: NOW,
    coverLetter: 'Dear team,\n\nSynthetic application.',
    job: {
      jobId: `job-${localId}`,
      title,
      companyName: 'Synthetic Company',
      location: ['Berlin'],
      source: ['manual'],
      jobOrigin: 'manual',
    },
  });
}

function submittedApp(localId: string, title: string): SessionApplicationV1 {
  return transitionSessionStatus(draftApp(localId, title), {
    expectedVersion: 1,
    to: 'submitted',
    at: '2026-11-02T11:00:00.000Z',
    confirmed: true,
  });
}

function interviewApp(localId: string, title: string): SessionApplicationV1 {
  return transitionSessionStatus(submittedApp(localId, title), {
    expectedVersion: 2,
    to: 'interview',
    at: '2026-11-02T12:00:00.000Z',
  });
}

function fixtures(): SessionApplicationV1[] {
  return [
    draftApp('synthetic-draft', 'Draft Role'),
    submittedApp('synthetic-submitted', 'Submitted Role'),
    interviewApp('synthetic-interview', 'Interview Role'),
  ];
}

function renderWithRequest(
  openRequest: ApplicationsOpenRequest,
  onOpenRequestHandled = vi.fn(),
) {
  const repository = createSessionApplicationRepository({ initial: fixtures() });
  const view = render(
    <LangProvider>
      <ApplicationsSection
        repository={repository}
        storageMode="session"
        isAuthenticated={false}
        openRequest={openRequest}
        onOpenRequestHandled={onOpenRequestHandled}
      />
    </LangProvider>,
  );
  return { ...view, onOpenRequestHandled };
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('mj-lang', 'de');
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});

describe('JM-CAREER-DASHBOARD-ANALYTICS-01J: ApplicationsSection open requests', () => {
  it('applies a status request after load, filters the list and acknowledges once', async () => {
    const { onOpenRequestHandled } = renderWithRequest({
      kind: 'status',
      status: 'submitted',
      nonce: 1,
    });

    await waitFor(() => expect(onOpenRequestHandled).toHaveBeenCalledTimes(1));
    expect(screen.getByLabelText('Statusfilter')).toHaveValue('submitted');
    expect(screen.getByRole('button', { name: 'Versendet' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const items = Array.from(document.querySelectorAll('.applications-list__item'));
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Submitted Role');
    await waitFor(() => expect(document.getElementById('applications-title')).toHaveFocus());
  });

  it('opens the Career Dashboard area on a career request and acknowledges once', async () => {
    const { onOpenRequestHandled } = renderWithRequest({ kind: 'career', nonce: 2 });

    await waitFor(() => expect(onOpenRequestHandled).toHaveBeenCalledTimes(1));
    const careerArea = document.querySelector<HTMLButtonElement>(
      '.applications-area-button[data-area="career"]',
    );
    expect(careerArea).not.toBeNull();
    expect(careerArea).toHaveTextContent('Career Dashboard');
    // K08: area buttons are jump navigation, not persistent tabs.
    expect(careerArea).not.toHaveAttribute('aria-current');
    expect(careerArea).not.toHaveClass('applications-area-button--active');
    await waitFor(() =>
      expect(document.getElementById('applications-career-title')).toHaveFocus(),
    );
  });

  it('loads all pages and reports the full accumulated list', async () => {
    const all = fixtures();
    const base = createSessionApplicationRepository({ initial: all });
    const list = vi
      .fn<ApplicationRepository['list']>()
      .mockResolvedValueOnce({ items: all.slice(0, 1), nextCursor: 'c2' })
      .mockResolvedValueOnce({ items: all.slice(1), nextCursor: null });
    const repository: ApplicationRepository = { ...base, list };
    const onChanged = vi.fn();
    render(
      <LangProvider>
        <ApplicationsSection
          repository={repository}
          storageMode="session"
          isAuthenticated={false}
          onChanged={onChanged}
        />
      </LangProvider>,
    );

    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
    expect(list.mock.calls[0][0]?.cursor).toBeUndefined();
    expect(list.mock.calls[1][0]?.cursor).toBe('c2');
    expect(list.mock.calls[0][0]?.signal).toBeInstanceOf(AbortSignal);

    await waitFor(() =>
      expect(document.querySelectorAll('.applications-list__item')).toHaveLength(3),
    );
    const titles = Array.from(
      document.querySelectorAll<HTMLElement>('.applications-list__item strong'),
    ).map((node) => node.textContent);
    expect(titles).toEqual(
      expect.arrayContaining(['Draft Role', 'Submitted Role', 'Interview Role']),
    );
    expect(onChanged).toHaveBeenLastCalledWith(all);
  });

  it('defers a status request while MOCEF is open and applies it after the workspace closes', async () => {
    const repository = createSessionApplicationRepository({ initial: fixtures() });
    const onOpenRequestHandled = vi.fn();
    const renderSection = (openRequest: ApplicationsOpenRequest | null) => (
      <LangProvider>
        <ApplicationsSection
          repository={repository}
          storageMode="session"
          isAuthenticated={false}
          openRequest={openRequest}
          onOpenRequestHandled={onOpenRequestHandled}
        />
      </LangProvider>
    );
    const { rerender } = render(renderSection(null));
    await waitFor(() =>
      expect(document.querySelectorAll('.applications-list__item')).toHaveLength(3),
    );

    fireEvent.click(
      document.querySelector<HTMLButtonElement>('.applications-area-button[data-area="mocef"]')!,
    );
    await waitFor(() =>
      expect(document.getElementById('mocef-workspace')).toHaveClass('mocef-workspace--open'),
    );

    rerender(renderSection({ kind: 'status', status: 'submitted', nonce: 1 }));

    await waitFor(() => expect(onOpenRequestHandled).toHaveBeenCalledTimes(1));
    expect(document.getElementById('mocef-workspace')).not.toHaveClass('mocef-workspace--open');
    expect(screen.getByLabelText('Statusfilter')).toHaveValue('submitted');
    const items = Array.from(document.querySelectorAll('.applications-list__item'));
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Submitted Role');
  });

  it('keeps open MOCEF dirty input when the request-triggered close is cancelled and applies after confirm', async () => {
    const repository = createSessionApplicationRepository({ initial: fixtures() });
    const onOpenRequestHandled = vi.fn();
    const renderSection = (openRequest: ApplicationsOpenRequest | null) => (
      <LangProvider>
        <ApplicationsSection
          repository={repository}
          storageMode="session"
          isAuthenticated={false}
          openRequest={openRequest}
          onOpenRequestHandled={onOpenRequestHandled}
        />
      </LangProvider>
    );
    const { rerender } = render(renderSection(null));
    await waitFor(() =>
      expect(document.querySelectorAll('.applications-list__item')).toHaveLength(3),
    );

    fireEvent.click(
      document.querySelector<HTMLButtonElement>('.applications-area-button[data-area="mocef"]')!,
    );
    await waitFor(() =>
      expect(document.getElementById('mocef-workspace')).toHaveClass('mocef-workspace--open'),
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Import-Vorschau' }));
    const draft = 'Ungespeicherter MOCEF-Entwurf';
    fireEvent.change(screen.getByLabelText('MOCEF-Markdown einfügen'), {
      target: { value: draft },
    });

    // Cancel: the discard prompt keeps the workspace open with dirty input,
    // consumes the request once and leaves the existing filter untouched.
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    rerender(renderSection({ kind: 'status', status: 'submitted', nonce: 1 }));
    await waitFor(() => expect(confirmSpy).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onOpenRequestHandled).toHaveBeenCalledTimes(1));
    expect(document.getElementById('mocef-workspace')).toHaveClass('mocef-workspace--open');
    expect(screen.getByLabelText('MOCEF-Markdown einfügen')).toHaveValue(draft);
    expect(screen.getByLabelText('Statusfilter')).toHaveValue('all');
    expect(document.querySelectorAll('.applications-list__item')).toHaveLength(3);

    // Confirm: the close succeeds, then the deferred status request applies.
    confirmSpy.mockReturnValue(true);
    rerender(renderSection({ kind: 'status', status: 'submitted', nonce: 2 }));
    await waitFor(() =>
      expect(document.getElementById('mocef-workspace')).not.toHaveClass('mocef-workspace--open'),
    );
    await waitFor(() => expect(onOpenRequestHandled).toHaveBeenCalledTimes(2));
    expect(screen.getByLabelText('Statusfilter')).toHaveValue('submitted');
    const items = Array.from(document.querySelectorAll('.applications-list__item'));
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Submitted Role');
  });

  it('consumes a pending request once when the initial load fails so a retry does not apply it', async () => {
    const all = fixtures();
    const base = createSessionApplicationRepository({ initial: all });
    const list = vi
      .fn<ApplicationRepository['list']>()
      .mockRejectedValueOnce(new ApplicationRepositoryError('offline secret detail', 'unavailable'))
      .mockResolvedValueOnce({ items: all, nextCursor: null });
    const repository: ApplicationRepository = { ...base, list };
    const onOpenRequestHandled = vi.fn();
    render(
      <LangProvider>
        <ApplicationsSection
          repository={repository}
          storageMode="session"
          isAuthenticated={false}
          openRequest={{ kind: 'status', status: 'submitted', nonce: 7 }}
          onOpenRequestHandled={onOpenRequestHandled}
        />
      </LangProvider>,
    );

    await waitFor(() => expect(onOpenRequestHandled).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Bewerbungen konnten nicht geladen werden',
    );
    expect(screen.queryByText(/offline secret detail/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Erneut laden' }));
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(document.querySelectorAll('.applications-list__item')).toHaveLength(3),
    );

    expect(onOpenRequestHandled).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Statusfilter')).toHaveValue('all');
  });
});
