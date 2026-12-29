import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LangProvider } from '../i18n';
import type { HrProcessDraft, HrProcessStep } from '../lib/hrAlphaContracts';
import type { HrApprovalMode } from '../lib/hrExpansionContracts';
import HrApprovalWorkflowPanel from './HrApprovalWorkflowPanel';

const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
const fetchSpy = vi.spyOn(globalThis, 'fetch');

const step = (partial: Partial<HrProcessStep> & { id: string }): HrProcessStep => ({
  title: '',
  responsibleRole: '',
  inputs: '',
  outputs: '',
  dependsOn: [],
  manual: true,
  approvalRequired: false,
  ...partial,
});

const draft = (steps: HrProcessStep[]): HrProcessDraft => ({
  name: 'Synthetic interview coordination',
  objective: 'Local synthetic objective for review only.',
  steps,
});

const renderPanel = (process: HrProcessDraft, modeByStepId?: Readonly<Record<string, HrApprovalMode>>) =>
  render(
    <LangProvider>
      <HrApprovalWorkflowPanel process={process} modeByStepId={modeByStepId} />
    </LangProvider>,
  );

const stageCard = (sourceStepId: string): HTMLElement =>
  screen.getAllByTestId('hr-approval-stage').find((node) => node.getAttribute('data-source-step-id') === sourceStepId)!;

const twoStageProcess = (): HrProcessDraft =>
  draft([
    step({ id: 'intake', title: 'Review request', responsibleRole: 'Coordinator', inputs: 'Role' }),
    step({ id: 'screen', title: 'Screen applications', responsibleRole: 'Recruiter', inputs: 'Applications', dependsOn: ['intake'], approvalRequired: true }),
    step({ id: 'panel', title: 'Approve panel', responsibleRole: 'Hiring manager', inputs: 'Panel, slot', dependsOn: ['screen'], approvalRequired: true }),
    step({ id: 'notify', title: 'Send confirmation', responsibleRole: 'Coordinator', dependsOn: ['panel'] }),
  ]);

describe('HrApprovalWorkflowPanel', () => {
  afterEach(cleanup);

  beforeEach(() => {
    localStorage.setItem('mj-lang', 'en');
    storageSpy.mockClear();
    fetchSpy.mockClear();
  });

  it('renders approval stages as cards with role, inputs, dependencies and a sequential indicator', () => {
    const process = twoStageProcess();
    const before = structuredClone(process);
    renderPanel(process);

    expect(screen.getByTestId('hr-approval-workflow-panel')).toBeInTheDocument();
    expect(screen.getByTestId('hr-approval-local-notice')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
    expect(screen.getAllByTestId('hr-approval-stage')).toHaveLength(2);

    const screenCard = stageCard('screen');
    expect(within(screenCard).getByTestId('hr-approval-stage-title')).toHaveTextContent('Screen applications');
    expect(within(screenCard).getByText(/Recruiter/)).toBeInTheDocument();
    expect(within(screenCard).getByTestId('hr-approval-stage-inputs')).toHaveTextContent('Applications');
    // `intake` is not an approval stage, so there is no approval-stage dependency.
    expect(within(screenCard).getByTestId('hr-approval-stage-dependencies')).not.toHaveTextContent('intake');
    expect(screenCard.getAttribute('data-mode')).toBe('sequential');
    expect(within(screenCard).getByTestId('hr-approval-stage-mode')).toHaveAttribute('data-mode', 'sequential');
    expect(within(screenCard).getByTestId('hr-approval-mode-sequential-screen')).toHaveAttribute('aria-pressed', 'true');

    const panelCard = stageCard('panel');
    expect(within(panelCard).getByText(/Hiring manager/)).toBeInTheDocument();
    expect(within(panelCard).getByTestId('hr-approval-stage-dependencies')).toHaveTextContent('Screen applications');
    expect(within(panelCard).getByTestId('hr-approval-stage-dependencies')).not.toHaveTextContent('stage:screen');

    // Non-approval steps never become stage cards.
    const renderedStepIds = screen.getAllByTestId('hr-approval-stage').map((node) => node.getAttribute('data-source-step-id'));
    expect(renderedStepIds).toEqual(['screen', 'panel']);
    expect(process).toEqual(before);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });

  it('toggles sequential/parallel mode in local state only and never mutates the process', () => {
    const process = twoStageProcess();
    const before = structuredClone(process);
    renderPanel(process);

    fireEvent.click(screen.getByTestId('hr-approval-mode-parallel-screen'));
    expect(stageCard('screen').getAttribute('data-mode')).toBe('parallel');
    expect(screen.getByTestId('hr-approval-mode-parallel-screen')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('hr-approval-mode-sequential-screen')).toHaveAttribute('aria-pressed', 'false');
    // The other stage keeps its own mode.
    expect(stageCard('panel').getAttribute('data-mode')).toBe('sequential');

    fireEvent.click(screen.getByTestId('hr-approval-mode-sequential-screen'));
    expect(stageCard('screen').getAttribute('data-mode')).toBe('sequential');

    expect(process).toEqual(before);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });

  it('initialises the local mode from the modeByStepId prop without persisting it', () => {
    const process = twoStageProcess();
    const before = structuredClone(process);
    renderPanel(process, { panel: 'parallel' });

    expect(stageCard('panel').getAttribute('data-mode')).toBe('parallel');
    expect(screen.getByTestId('hr-approval-mode-parallel-panel')).toHaveAttribute('aria-pressed', 'true');
    expect(stageCard('screen').getAttribute('data-mode')).toBe('sequential');

    fireEvent.click(screen.getByTestId('hr-approval-mode-sequential-panel'));
    expect(stageCard('panel').getAttribute('data-mode')).toBe('sequential');
    expect(process).toEqual(before);
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('resynchronizes locally displayed approval modes when the source mode prop changes', () => {
    const process = twoStageProcess();
    const view = renderPanel(process, { panel: 'parallel' });
    expect(stageCard('panel').getAttribute('data-mode')).toBe('parallel');
    view.rerender(
      <LangProvider>
        <HrApprovalWorkflowPanel process={process} modeByStepId={{ panel: 'sequential' }} />
      </LangProvider>,
    );
    expect(stageCard('panel').getAttribute('data-mode')).toBe('sequential');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });

  it('shows missing responsibilities, bottlenecks and explainable suggestions with their source stages', () => {
    const process = draft([
      step({ id: 's1', title: 'Screen applications', responsibleRole: 'Recruiter', inputs: 'Applications', approvalRequired: true }),
      step({ id: 's2', title: 'Approve panel', responsibleRole: 'Hiring manager', inputs: 'Panel', dependsOn: ['s1'], approvalRequired: true }),
      step({ id: 's3', title: 'Approve budget', responsibleRole: 'Finance partner', inputs: 'Budget', dependsOn: ['s1'], approvalRequired: true }),
      step({ id: 'ownerless', title: 'Final sign-off', responsibleRole: '', inputs: '', approvalRequired: true }),
    ]);
    renderPanel(process);

    const missing = screen.getByTestId('hr-approval-missing-responsibilities');
    expect(within(missing).getByText('Final sign-off')).toBeInTheDocument();
    expect(missing.querySelector('[data-stage-id="stage:ownerless"]')).toBeInTheDocument();

    const bottlenecks = screen.getByTestId('hr-approval-bottlenecks');
    const bottleneckIds = within(bottlenecks).getAllByTestId('hr-approval-bottlenecks-item').map((node) => node.getAttribute('data-stage-id'));
    expect(bottleneckIds).toContain('stage:s1');
    expect(bottleneckIds).toContain('stage:ownerless');

    const suggestionIds = screen.getAllByTestId('hr-approval-suggestion').map((node) => node.getAttribute('data-suggestion-id'));
    expect(suggestionIds).toContain('assign-missing-responsibility');
    expect(suggestionIds).toContain('review-approval-fan-out');
    expect(new Set(suggestionIds).size).toBe(suggestionIds.length);

    const missingSuggestion = screen
      .getAllByTestId('hr-approval-suggestion')
      .find((node) => node.getAttribute('data-suggestion-id') === 'assign-missing-responsibility')!;
    expect(within(missingSuggestion).getByTestId('hr-approval-suggestion-sources').querySelector('[data-stage-id="stage:ownerless"]')).toHaveTextContent('Final sign-off');
    expect(missingSuggestion.textContent).toContain('Assign and verify an accountable role');
    expect(screen.getByTestId('hr-approval-local-notice')).toHaveTextContent('No approval is executed');
  });

  it('renders an explicit empty state when the process has no approval stage', () => {
    const process = draft([
      step({ id: 'intake', title: 'Review request', responsibleRole: 'Coordinator', inputs: 'Role' }),
      step({ id: 'work', title: 'Prepare documents', responsibleRole: 'Coordinator', dependsOn: ['intake'] }),
    ]);
    renderPanel(process);

    expect(screen.getByTestId('hr-approval-no-stages')).toBeInTheDocument();
    expect(screen.queryAllByTestId('hr-approval-stage')).toHaveLength(0);
    expect(screen.getByTestId('hr-approval-missing-responsibilities-none')).toBeInTheDocument();
    expect(screen.getByTestId('hr-approval-bottlenecks-none')).toBeInTheDocument();
    expect(screen.getByTestId('hr-approval-suggestions-none')).toBeInTheDocument();
    expect(screen.getByTestId('hr-approval-local-notice')).toBeInTheDocument();
  });
});
