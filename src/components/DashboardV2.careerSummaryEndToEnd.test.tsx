import { useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it as test } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LangProvider } from '../i18n';
import {
  createSessionApplication,
  transitionSessionStatus,
  type SessionApplicationV1,
} from '../lib/applications/sessionApplications';
import { createSessionApplicationRepository } from '../lib/applications/sessionRepository';
import type { ApplicationStatus } from '../lib/applications/contractTypes';
import type { ApplicationRepository } from '../lib/applications/repositoryTypes';
import ApplicationsSection, { type ApplicationsOpenRequest } from './ApplicationsSection';
import DashboardV2, { DEMO_USER } from './DashboardV2';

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

function rejectedApp(localId: string, title: string): SessionApplicationV1 {
  return transitionSessionStatus(submittedApp(localId, title), {
    expectedVersion: 2,
    to: 'rejected',
    at: '2026-11-02T12:00:00.000Z',
  });
}

function syntheticFixtures(): SessionApplicationV1[] {
  return [
    draftApp('synthetic-draft', 'Draft Role'),
    submittedApp('synthetic-submitted', 'Submitted Role'),
    rejectedApp('synthetic-rejected', 'Rejected Role'),
  ];
}

/**
 * App-like wrapper: owns the one-shot openRequest/nonce state exactly like
 * App.tsx and keeps the same ApplicationsSection element key across renders.
 */
function CareerSummaryEndToEnd({
  repository,
}: {
  repository: ApplicationRepository;
}) {
  const [openRequest, setOpenRequest] = useState<ApplicationsOpenRequest | null>(null);
  const nonceRef = useRef(0);

  const handleOpenStatus = (status: ApplicationStatus) => {
    nonceRef.current += 1;
    setOpenRequest({ kind: 'status', status, nonce: nonceRef.current });
  };
  const handleOpenCareer = () => {
    nonceRef.current += 1;
    setOpenRequest({ kind: 'career', nonce: nonceRef.current });
  };
  const handleOpenRequestHandled = () => {
    setOpenRequest(null);
  };

  return (
    <LangProvider>
      <DashboardV2
        user={DEMO_USER}
        isDemo
        applicationsSection={
          <ApplicationsSection
            key="e2e"
            repository={repository}
            storageMode="session"
            isAuthenticated={false}
            synthetic={false}
            openRequest={openRequest}
            onOpenRequestHandled={handleOpenRequestHandled}
          />
        }
        careerSummaryRepository={repository}
        onOpenApplicationsStatus={handleOpenStatus}
        onOpenApplicationsCareer={handleOpenCareer}
      />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('mj-lang', 'de');
  window.history.replaceState({}, '', '/profil');
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, '', '/');
});

describe('JM-CAREER-DASHBOARD-ANALYTICS-01J: summary → applications end to end', () => {
  test('status handoff filters the real list, then the career handoff focuses the career area', async () => {
    const repository = createSessionApplicationRepository({
      initial: syntheticFixtures(),
    });
    const { container } = render(<CareerSummaryEndToEnd repository={repository} />);

    const summary = container.querySelector<HTMLElement>('.career-summary-card');
    expect(summary).not.toBeNull();
    await waitFor(() => expect(summary).toHaveAttribute('data-state', 'ready'));

    // Status drill-down from the summary: the real ApplicationsSection filter
    // must follow and the visible list must contain only the rejected item.
    fireEvent.click(screen.getByRole('button', { name: /^Absagen:/ }));

    await waitFor(() =>
      expect(screen.getByLabelText('Statusfilter')).toHaveValue('rejected'),
    );
    await waitFor(() =>
      expect(document.querySelectorAll('.applications-list__item')).toHaveLength(1),
    );
    const items = Array.from(document.querySelectorAll('.applications-list__item'));
    expect(items[0]).toHaveTextContent('Rejected Role');
    expect(items[0]).not.toHaveTextContent('Draft Role');
    expect(items[0]).not.toHaveTextContent('Submitted Role');

    // Back to the overview through the regular profile navigation.
    const sidebar = screen.getByRole('navigation', { name: 'Navigieren' });
    fireEvent.click(
      Array.from(sidebar.querySelectorAll('button')).find(
        (button) => button.textContent?.trim() === 'Übersicht',
      ) as HTMLButtonElement,
    );

    const overviewSummary = await waitFor(() => {
      const card = container.querySelector<HTMLElement>('.career-summary-card');
      expect(card).not.toBeNull();
      expect(card).toHaveAttribute('data-state', 'ready');
      return card as HTMLElement;
    });
    expect(overviewSummary).toBeInTheDocument();

    // Career Dashboard handoff from the summary.
    fireEvent.click(screen.getByRole('button', { name: 'Career Dashboard öffnen' }));

    await waitFor(() => {
      const careerArea = document.querySelector<HTMLButtonElement>(
        '.applications-area-button[data-area="career"]',
      );
      expect(careerArea).not.toBeNull();
      // K08: no persistent active tab state or aria-current on jump buttons.
      expect(careerArea).not.toHaveAttribute('aria-current');
      expect(careerArea).not.toHaveClass('applications-area-button--active');
    });
    await waitFor(() =>
      expect(document.getElementById('applications-career-title')).toHaveFocus(),
    );
  });
});
