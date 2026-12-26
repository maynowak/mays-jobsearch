import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { HrProcessDraft } from '../lib/hrAlphaContracts';
import type { HrDeadlineDraft } from '../lib/hrExpansionContracts';
import { createHrDeadlineExample } from '../lib/hrDeadlineIntelligence';
import HrDeadlineWorkspace from './HrDeadlineWorkspace';

vi.mock('../i18n', () => ({
  useLang: () => ({
    lang: 'en',
    setLang: () => {},
    t: (key: string, values?: Record<string, string | number>) => {
      if (!values) return key;
      return `${key}:${Object.entries(values).map(([name, value]) => `${name}=${value}`).join(',')}`;
    },
  }),
}));

const PROCESS: HrProcessDraft = {
  name: 'Synthetic offer handover',
  objective: 'Synthetic process used only for this component test.',
  steps: [
    {
      id: 'draft-offer',
      title: 'Draft offer',
      responsibleRole: 'HR business partner',
      inputs: 'Salary band',
      outputs: 'Draft offer letter',
      dependsOn: [],
      manual: true,
      approvalRequired: false,
    },
    {
      id: 'approve-offer',
      title: 'Approve offer',
      responsibleRole: 'Hiring manager',
      inputs: 'Draft offer letter',
      outputs: 'Approved offer',
      dependsOn: ['draft-offer'],
      manual: true,
      approvalRequired: true,
    },
    {
      id: 'send-offer',
      title: 'Send offer',
      responsibleRole: 'Recruiting coordinator',
      inputs: 'Approved offer',
      outputs: 'Sent offer',
      dependsOn: ['approve-offer'],
      manual: true,
      approvalRequired: false,
    },
  ],
};

const renderWorkspace = (process?: HrProcessDraft) =>
  render(<HrDeadlineWorkspace {...(process ? { process } : {})} />);

const sectionCount = (container: HTMLElement, kind: string): number =>
  container.querySelectorAll(`[data-hr-deadline-section="${kind}"] [data-hr-deadline-issue]`).length;

describe('HrDeadlineWorkspace', () => {
  afterEach(cleanup);

  it('renders the synthetic example with the local-only notice, as-of date and load-example button', () => {
    const { container } = renderWorkspace();
    expect(container.querySelector('[data-hr-deadline-workspace]')).not.toBeNull();
    expect(container.querySelector('[data-hr-deadline-local-only]')?.textContent).toBe(
      'hrAlpha.deadline.localOnly',
    );
    expect(container.textContent).toContain('hrAlpha.deadline.noScheduler');
    expect(screen.getByRole('button', { name: 'hrAlpha.deadline.loadExample' })).toBeInTheDocument();
    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-as-of-input]')?.value).toBe(
      '2026-12-01',
    );
    expect(container.querySelector('[data-hr-deadline-evaluated-as-of]')?.getAttribute(
      'data-hr-deadline-evaluated-as-of',
    )).toBe('2026-12-01');
    expect(container.querySelector('[data-hr-deadline-evaluated-as-of]')?.textContent).toBe(
      'hrAlpha.deadline.evaluatedAsOf:date=2026-12-01',
    );
    const activities = container.querySelectorAll('[data-hr-deadline-activity]');
    expect(activities).toHaveLength(4);
    expect(screen.getAllByLabelText('hrAlpha.deadline.activityTitle')).toHaveLength(4);
    expect(screen.getAllByLabelText('hrAlpha.deadline.dueDate')).toHaveLength(4);
  });

  it('shows every analysis section with explanations, suggestions and critical dependency highlights', () => {
    const { container } = renderWorkspace();
    const kinds = [
      'overdue',
      'schedulingConflict',
      'criticalDependency',
      'invalidDependency',
      'unconfirmedEstimate',
    ];
    kinds.forEach((kind) => {
      expect(container.querySelector(`[data-hr-deadline-section="${kind}"]`)).not.toBeNull();
    });
    expect(sectionCount(container, 'overdue')).toBe(2);
    expect(sectionCount(container, 'schedulingConflict')).toBe(1);
    expect(sectionCount(container, 'criticalDependency')).toBe(3);
    expect(sectionCount(container, 'invalidDependency')).toBe(0);
    expect(sectionCount(container, 'unconfirmedEstimate')).toBe(2);
    expect(container.querySelector('[data-hr-deadline-section="invalidDependency"]')?.textContent).toContain(
      'hrAlpha.deadline.noIssues',
    );

    const criticalSection = container.querySelector('[data-hr-deadline-section="criticalDependency"]');
    expect(criticalSection?.textContent).toContain('hr03.deadline.explanation.criticalDependency');
    expect(criticalSection?.textContent).toContain('hrAlpha.deadline.suggestionLabel');
    expect(criticalSection?.textContent).toContain('hrAlpha.deadline.affectedActivities');

    const criticalActivities = container.querySelectorAll('[data-hr-deadline-critical="true"]');
    expect(criticalActivities).toHaveLength(3);
    expect(
      Array.from(criticalActivities).map((node) => node.getAttribute('data-hr-deadline-activity')),
    ).toEqual(['deadline-intake', 'deadline-schedule', 'deadline-approval']);
    expect(container.querySelectorAll('[data-hr-deadline-critical-note]')).toHaveLength(3);
    // Suggestions are display-only: the workspace exposes exactly one button.
    expect(container.querySelectorAll('button')).toHaveLength(1);
  });

  it('visually distinguishes estimated deadlines from confirmed deadlines', () => {
    const { container } = renderWorkspace();
    const badges = Array.from(container.querySelectorAll('[data-hr-deadline-badge]'));
    expect(badges).toHaveLength(4);
    expect(badges.map((badge) => badge.getAttribute('data-hr-deadline-badge-kind'))).toEqual([
      'confirmed',
      'estimate',
      'confirmed',
      'estimate',
    ]);
    expect(badges[0].textContent).toBe('hrAlpha.deadline.badge.confirmed');
    expect(badges[1].textContent).toBe('hrAlpha.deadline.badge.estimate');
    expect(container.querySelector('[data-hr-deadline-badge="deadline-schedule"]')?.textContent).toBe(
      'hrAlpha.deadline.badge.estimate',
    );
    const confirmedInputs = container.querySelectorAll<HTMLInputElement>('[data-hr-deadline-confirmed-input]');
    expect(Array.from(confirmedInputs).map((input) => input.checked)).toEqual([
      true,
      false,
      true,
      false,
    ]);
  });

  it('keeps edits local and re-runs the analysis for due dates, status, confirmation and dependencies', () => {
    const { container } = renderWorkspace();
    expect(sectionCount(container, 'overdue')).toBe(2);
    expect(sectionCount(container, 'unconfirmedEstimate')).toBe(2);
    expect(sectionCount(container, 'invalidDependency')).toBe(0);

    // Move a future activity into the past -> new overdue finding.
    const notifyDue = container.querySelector<HTMLInputElement>(
      '[data-hr-deadline-due-input="deadline-notify"]',
    );
    expect(notifyDue?.value).toBe('2026-12-05');
    fireEvent.change(notifyDue!, { target: { value: '2026-11-20' } });
    expect(sectionCount(container, 'overdue')).toBe(3);

    // Confirm the estimated activity -> its estimate finding disappears.
    const scheduleConfirmed = container.querySelector<HTMLInputElement>(
      '[data-hr-deadline-confirmed-input="deadline-schedule"]',
    );
    expect(scheduleConfirmed?.checked).toBe(false);
    fireEvent.click(scheduleConfirmed!);
    expect(sectionCount(container, 'unconfirmedEstimate')).toBe(1);
    expect(
      container.querySelector('[data-hr-deadline-badge="deadline-schedule"]')?.getAttribute(
        'data-hr-deadline-badge-kind',
      ),
    ).toBe('confirmed');

    // Mark an overdue activity complete -> overdue finding disappears.
    const intakeStatus = container.querySelector<HTMLSelectElement>(
      '[data-hr-deadline-status-input="deadline-intake"]',
    );
    fireEvent.change(intakeStatus!, { target: { value: 'complete' } });
    expect(sectionCount(container, 'overdue')).toBe(2);

    // Unknown dependency id -> invalid dependency finding.
    const notifyDependencies = container.querySelector<HTMLInputElement>(
      '[data-hr-deadline-dependencies-input="deadline-notify"]',
    );
    fireEvent.change(notifyDependencies!, { target: { value: 'ghost-activity' } });
    expect(sectionCount(container, 'invalidDependency')).toBe(1);
    expect(container.querySelector('[data-hr-deadline-invalid-reference="ghost-activity"]')?.textContent).toContain('ghost-activity');

    // Duration edit re-evaluates the conflict section.
    const approvalDuration = container.querySelector<HTMLInputElement>(
      '[data-hr-deadline-duration-input="deadline-approval"]',
    );
    fireEvent.change(approvalDuration!, { target: { value: '9' } });
    expect(sectionCount(container, 'schedulingConflict')).toBe(1);

    // Title edit stays in local state only.
    const notifyTitle = container.querySelector<HTMLInputElement>(
      '[data-hr-deadline-activity="deadline-notify"] input',
    );
    fireEvent.change(notifyTitle!, { target: { value: 'Send confirmation email' } });
    expect(notifyTitle!.value).toBe('Send confirmation email');
  });

  it('restores the synthetic example with the load-example button after edits', () => {
    const { container } = renderWorkspace();
    const dueInput = container.querySelector<HTMLInputElement>(
      '[data-hr-deadline-due-input="deadline-notify"]',
    );
    fireEvent.change(dueInput!, { target: { value: '2026-11-20' } });
    expect(sectionCount(container, 'overdue')).toBe(3);
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.deadline.loadExample' }));
    expect(container.querySelector<HTMLInputElement>(
      '[data-hr-deadline-due-input="deadline-notify"]',
    )?.value).toBe('2026-12-05');
    expect(sectionCount(container, 'overdue')).toBe(2);
  });

  it('derives activities from the provided process and never mutates the original process', () => {
    const snapshot = JSON.stringify(PROCESS);
    const { container } = renderWorkspace(PROCESS);
    const activities = container.querySelectorAll('[data-hr-deadline-activity]');
    expect(activities).toHaveLength(3);
    expect(Array.from(activities).map((node) => node.getAttribute('data-hr-deadline-activity'))).toEqual([
      'deadline-draft-offer',
      'deadline-approve-offer',
      'deadline-send-offer',
    ]);
    expect(container.textContent).toContain('Draft offer');
    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-activity="deadline-draft-offer"] input')?.value)
      .toBe('Draft offer');
    expect(Array.from(container.querySelectorAll<HTMLInputElement>('[data-hr-deadline-activity="deadline-draft-offer"] input'))[1]?.value)
      .toBe('HR business partner');

    const titleInput = container.querySelector<HTMLInputElement>(
      '[data-hr-deadline-activity="deadline-draft-offer"] input',
    );
    fireEvent.change(titleInput!, { target: { value: 'Rewritten locally' } });
    const dueInput = container.querySelector<HTMLInputElement>(
      '[data-hr-deadline-due-input="deadline-send-offer"]',
    );
    fireEvent.change(dueInput!, { target: { value: '2026-01-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.deadline.loadExample' }));

    expect(JSON.stringify(PROCESS)).toBe(snapshot);
    expect(PROCESS.steps[0].title).toBe('Draft offer');
    expect(PROCESS.steps[2].dependsOn).toEqual(['approve-offer']);
  });

  it('synchronizes changed process source fields while preserving edits and retaining removed-step drafts', () => {
    const process = structuredClone(PROCESS);
    const { container, rerender } = render(<HrDeadlineWorkspace process={process} />);
    const due = container.querySelector<HTMLInputElement>('[data-hr-deadline-due-input="deadline-draft-offer"]')!;
    fireEvent.change(due, { target: { value: '2027-01-03' } });
    const editedTitle = container.querySelector<HTMLInputElement>('[data-hr-deadline-activity="deadline-approve-offer"] input')!;
    fireEvent.change(editedTitle, { target: { value: 'User-owned deadline title' } });

    const changed: HrProcessDraft = {
      ...PROCESS,
      steps: [
        { ...PROCESS.steps[0]!, title: 'Draft offer (updated)', responsibleRole: 'Updated HR partner' },
        { ...PROCESS.steps[1]!, title: 'Approve offer (updated)', responsibleRole: 'Updated manager' },
        { id: 'new-step', title: 'Archive offer', responsibleRole: 'Coordinator', inputs: '', outputs: '', dependsOn: ['approve-offer'], manual: true, approvalRequired: false },
      ],
    };
    rerender(<HrDeadlineWorkspace process={changed} />);

    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-due-input="deadline-draft-offer"]')?.value).toBe('2027-01-03');
    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-activity="deadline-draft-offer"] input')?.value).toBe('Draft offer (updated)');
    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-activity="deadline-approve-offer"] input')?.value).toBe('User-owned deadline title');
    expect(container.querySelector('[data-hr-deadline-activity="deadline-send-offer"]')?.getAttribute('data-hr-deadline-orphaned')).toBe('true');
    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-due-input="deadline-new-step"]')?.value).toBe('');
  });

  it('keeps invalid dependencies until explicit confirmation and supports cancel', () => {
    const { container } = renderWorkspace();
    const dependencies = container.querySelector<HTMLInputElement>('[data-hr-deadline-dependencies-input="deadline-notify"]')!;
    fireEvent.change(dependencies, { target: { value: 'ghost-activity' } });
    const resolve = container.querySelector<HTMLButtonElement>('[data-hr-deadline-resolve-dependency="deadline-notify:ghost-activity"]')!;
    fireEvent.click(resolve);
    expect(container.querySelector('[data-hr-deadline-resolution-dialog]')).toBeInTheDocument();
    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-dependencies-input="deadline-notify"]')?.value).toBe('ghost-activity');
    fireEvent.click(container.querySelector('[data-hr-deadline-cancel-resolution]')!);
    expect(container.querySelector('[data-hr-deadline-resolution-dialog]')).toBeNull();
    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-dependencies-input="deadline-notify"]')?.value).toBe('ghost-activity');

    fireEvent.click(container.querySelector('[data-hr-deadline-resolve-dependency="deadline-notify:ghost-activity"]')!);
    fireEvent.click(container.querySelector('[data-hr-deadline-confirm-resolution]')!);
    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-dependencies-input="deadline-notify"]')?.value).toBe('');
    expect(sectionCount(container, 'invalidDependency')).toBe(0);
  });

  it('offers explicit correction for cyclic dependency references', () => {
    const { container } = renderWorkspace();
    const intakeDependencies = container.querySelector<HTMLInputElement>('[data-hr-deadline-dependencies-input="deadline-intake"]')!;
    fireEvent.change(intakeDependencies, { target: { value: 'deadline-schedule' } });
    const resolveCycleEdge = container.querySelector<HTMLButtonElement>(
      '[data-hr-deadline-resolve-dependency="deadline-intake:deadline-schedule"]',
    );
    expect(resolveCycleEdge).not.toBeNull();
    fireEvent.click(resolveCycleEdge!);
    fireEvent.click(container.querySelector('[data-hr-deadline-confirm-resolution]')!);
    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-dependencies-input="deadline-intake"]')?.value).toBe('');
    expect(sectionCount(container, 'invalidDependency')).toBe(0);
  });

  it('keeps orphaned rows until an explicit confirmed removal and supports controlled draft updates', () => {
    const controlledDraft: HrDeadlineDraft = createHrDeadlineExample(PROCESS);
    const onDraftChange = vi.fn<(draft: HrDeadlineDraft) => void>();
    const nextProcess: HrProcessDraft = { ...PROCESS, steps: PROCESS.steps.slice(0, 2) };
    const { container } = render(
      <HrDeadlineWorkspace process={nextProcess} draft={{
        ...controlledDraft,
        activities: controlledDraft.activities,
      }} onDraftChange={onDraftChange} />,
    );
    const orphan = container.querySelector('[data-hr-deadline-activity="deadline-send-offer"]');
    expect(orphan).toHaveAttribute('data-hr-deadline-orphaned', 'true');
    fireEvent.click(container.querySelector('[data-hr-deadline-remove-orphan="deadline-send-offer"]')!);
    expect(container.querySelector('[data-hr-deadline-activity="deadline-send-offer"]')).toBeInTheDocument();
    fireEvent.click(container.querySelector('[data-hr-deadline-confirm-resolution]')!);
    expect(onDraftChange).toHaveBeenCalledOnce();
    expect(onDraftChange.mock.calls[0]?.[0].activities.some((activity) => activity.id === 'deadline-send-offer')).toBe(false);
  });

  it('never calls fetch, browser storage or timers', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem');
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem');
    const timeoutSpy = vi.spyOn(globalThis, 'setTimeout');
    const intervalSpy = vi.spyOn(globalThis, 'setInterval');
    const { container } = renderWorkspace();

    const dueInput = container.querySelector<HTMLInputElement>(
      '[data-hr-deadline-due-input="deadline-notify"]',
    );
    fireEvent.change(dueInput!, { target: { value: '2026-11-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.deadline.loadExample' }));

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(getItemSpy).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();
    expect(removeItemSpy).not.toHaveBeenCalled();
    expect(timeoutSpy).not.toHaveBeenCalled();
    expect(intervalSpy).not.toHaveBeenCalled();

    fetchSpy.mockRestore();
    getItemSpy.mockRestore();
    setItemSpy.mockRestore();
    removeItemSpy.mockRestore();
    timeoutSpy.mockRestore();
    intervalSpy.mockRestore();
  });
});
