import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LangProvider } from '../i18n';
import { createHrProcessExample } from '../lib/hrProcessAnalysis';
import { createHrDeadlineExample } from '../lib/hrDeadlineIntelligence';
import HrBureaucracyDashboard from './HrBureaucracyDashboard';

afterEach(cleanup);

describe('HrBureaucracyDashboard', () => {
  it('renders provenance, calculated dashboard metrics, original/proposal complexity, and analysis links', () => {
    const process = createHrProcessExample();
    const proposal = { ...process, steps: process.steps.map((step) => ({ ...step })) };
    render(
      <LangProvider>
        <HrBureaucracyDashboard original={process} proposal={proposal} deadlineDraft={createHrDeadlineExample(process)} />
      </LangProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Bureaucracy dashboard' })).toBeInTheDocument();
    expect(screen.getByText(/No measured-time data is available/)).toBeInTheDocument();
    expect(document.querySelectorAll('[data-hr03-dashboard-metric]')).toHaveLength(13);
    expect(document.querySelector('[data-hr03-dashboard-metric="approvalWaitingTimeDays"]')).toHaveAttribute('data-basis', 'unavailable');
    expect(document.querySelector('[data-hr03-dashboard-side="original"]')).toBeInTheDocument();
    expect(document.querySelector('[data-hr03-dashboard-side="proposal"]')).toBeInTheDocument();
    expect(document.querySelector('a[href="#hr03-process-redundancy"]')).toBeInTheDocument();
    expect(document.querySelector('a[href="#hr03-approval-workflow"]')).toBeInTheDocument();
    expect(document.querySelector('a[href="#hr03-deadline-workspace"]')).toBeInTheDocument();
  });
});
