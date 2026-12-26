import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LangProvider } from '../i18n';
import type { HrProcessDraft, HrProcessStep } from '../lib/hrAlphaContracts';
import HrProcessRedundancyPanel from './HrProcessRedundancyPanel';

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

interface HarnessProps {
  original: HrProcessDraft;
  onProposalChange: (next: HrProcessDraft) => void;
}

function Harness({ original, onProposalChange }: HarnessProps) {
  const [proposal, setProposal] = useState<HrProcessDraft>(() => structuredClone(original));
  return (
    <HrProcessRedundancyPanel
      original={original}
      proposal={proposal}
      onProposalChange={(next) => {
        onProposalChange(next);
        setProposal(next);
      }}
    />
  );
}

const renderPanel = (original: HrProcessDraft) => {
  const onProposalChange = vi.fn<(next: HrProcessDraft) => void>();
  render(<LangProvider><Harness original={original} onProposalChange={onProposalChange} /></LangProvider>);
  return onProposalChange;
};

const issueOfKind = (kind: string): HTMLElement =>
  screen.getAllByTestId('hr-redundancy-issue').find((node) => node.getAttribute('data-kind') === kind)!;

describe('HrProcessRedundancyPanel', () => {
  afterEach(cleanup);

  beforeEach(() => {
    localStorage.setItem('mj-lang', 'en');
    storageSpy.mockClear();
    fetchSpy.mockClear();
  });

  it('renders a read-only original beside an editable proposal and keeps the edit local', () => {
    const original = draft([
      step({ id: 'intake', title: 'Review interview request', responsibleRole: 'Coordinator', inputs: 'Role', outputs: 'Request' }),
    ]);
    const before = structuredClone(original);
    const onProposalChange = renderPanel(original);

    const originalBox = screen.getByTestId('hr-redundancy-original');
    expect(within(originalBox).queryAllByRole('textbox')).toHaveLength(0);
    expect(within(originalBox).getByText(/Review interview request/)).toBeInTheDocument();

    const proposalBox = screen.getByTestId('hr-redundancy-proposal');
    fireEvent.change(within(proposalBox).getByDisplayValue('Synthetic interview coordination'), {
      target: { value: 'Proposal only' },
    });
    expect(onProposalChange).toHaveBeenCalledTimes(1);
    const next = onProposalChange.mock.calls[0][0];
    expect(next.name).toBe('Proposal only');
    expect(next.steps).toEqual(original.steps);
    expect(screen.getByTestId('hr-redundancy-original')).toHaveTextContent('Synthetic interview coordination');
    expect(original).toEqual(before);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });

  it('lists every potential finding with its kind, source step IDs, source text and a potential note', () => {
    const original = draft([
      step({ id: 'dup-a', title: 'Screen applications', responsibleRole: 'Recruiter', inputs: 'Applications', outputs: 'Screening report' }),
      step({ id: 'dup-b', title: 'Screen applications', responsibleRole: 'Recruiting lead', inputs: 'Applications', outputs: 'Second report' }),
      step({ id: 'ownerless', title: 'Book the interview room' }),
    ]);
    const before = structuredClone(original);
    renderPanel(original);

    const kinds = screen.getAllByTestId('hr-redundancy-issue').map((node) => node.getAttribute('data-kind'));
    expect(kinds).toContain('duplicateActivity');
    expect(kinds).toContain('missingResponsibility');

    const duplicate = issueOfKind('duplicateActivity');
    expect(duplicate.querySelector('[data-source-step-id="dup-a"]')).toHaveTextContent('Screen applications');
    expect(duplicate.querySelector('[data-source-step-id="dup-b"]')).toHaveTextContent('Screen applications');
    expect(within(duplicate).getByTestId('hr-redundancy-potential-note')).toBeInTheDocument();

    const ownerless = issueOfKind('missingResponsibility');
    expect(ownerless.querySelector('[data-source-step-id="ownerless"]')).toHaveTextContent('Book the interview room');
    expect(within(ownerless).getByTestId('hr-redundancy-potential-note')).toBeInTheDocument();
    expect(within(ownerless).getAllByRole('listitem')).toHaveLength(2);

    expect(original).toEqual(before);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });

  it('changes the proposal only after explicit confirmation and never touches the original', () => {
    const original = draft([
      step({ id: 'dup-a', title: 'Screen applications', responsibleRole: 'Recruiter', inputs: 'Applications', outputs: 'Screening report' }),
      step({ id: 'dup-b', title: 'Screen applications', responsibleRole: 'Recruiter', inputs: 'Applications', outputs: 'Screening report' }),
    ]);
    const before = structuredClone(original);
    const onProposalChange = renderPanel(original);

    const review = screen.getByTestId('hr-redundancy-review');
    fireEvent.click(review);
    const confirm = screen.getByTestId('hr-redundancy-confirm');
    expect(confirm).toHaveAttribute('role', 'alertdialog');
    expect(confirm.contains(document.activeElement)).toBe(true);
    expect(within(confirm).getAllByRole('listitem')).toHaveLength(1);
    expect(onProposalChange).not.toHaveBeenCalled();

    fireEvent.click(within(confirm).getByTestId('hr-redundancy-cancel'));
    expect(screen.queryByTestId('hr-redundancy-confirm')).toBeNull();
    expect(onProposalChange).not.toHaveBeenCalled();
    expect(within(screen.getByTestId('hr-redundancy-proposal')).getAllByRole('group')).toHaveLength(2);

    fireEvent.click(screen.getByTestId('hr-redundancy-review'));
    fireEvent.click(screen.getByTestId('hr-redundancy-confirm-apply'));
    expect(onProposalChange).toHaveBeenCalledTimes(1);
    const next = onProposalChange.mock.calls[0][0];
    expect(next.steps.map((entry) => entry.id)).toEqual(['dup-a']);
    expect(within(screen.getByTestId('hr-redundancy-proposal')).getAllByRole('group')).toHaveLength(1);
    expect(original).toEqual(before);
    expect(screen.queryByTestId('hr-redundancy-confirm-apply')).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });

  it('never offers a proposal change for redundant approvals and never relaxes an approval flag', () => {
    const original = draft([
      step({ id: 'panel', title: 'Confirm panel', responsibleRole: 'Hiring manager', inputs: 'Slot', outputs: 'Panel', approvalRequired: true }),
      step({ id: 'panel-copy', title: 'Confirm panel', responsibleRole: 'Hiring manager', inputs: 'Slot', outputs: 'Panel', approvalRequired: true }),
    ]);
    const before = structuredClone(original);
    const onProposalChange = renderPanel(original);

    const duplicate = issueOfKind('duplicateActivity');
    expect(within(duplicate).queryByTestId('hr-redundancy-review')).toBeNull();
    expect(within(duplicate).getByTestId('hr-redundancy-no-change')).toBeInTheDocument();

    const redundant = issueOfKind('redundantApproval');
    expect(within(redundant).getByTestId('hr-redundancy-review-only')).toBeInTheDocument();
    expect(within(redundant).queryByTestId('hr-redundancy-review')).toBeNull();

    expect(screen.queryByTestId('hr-redundancy-confirm-apply')).toBeNull();
    expect(onProposalChange).not.toHaveBeenCalled();
    expect(original.steps.every((entry) => entry.approvalRequired)).toBe(true);
    expect(original).toEqual(before);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });

  it('assigns a provisional owner only after explicit confirmation', () => {
    const original = draft([
      step({ id: 'book', title: 'Book the interview room' }),
      step({ id: 'invite', title: 'Send the invitation', responsibleRole: 'Coordinator' }),
    ]);
    const before = structuredClone(original);
    const onProposalChange = renderPanel(original);

    expect(screen.getAllByTestId('hr-redundancy-review')).toHaveLength(1);
    fireEvent.click(screen.getByTestId('hr-redundancy-review'));
    const confirm = screen.getByTestId('hr-redundancy-confirm');
    expect(within(confirm).getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(within(confirm).getByTestId('hr-redundancy-confirm-apply'));

    expect(onProposalChange).toHaveBeenCalledTimes(1);
    const next = onProposalChange.mock.calls[0][0];
    expect(next.steps[0].responsibleRole.trim().length).toBeGreaterThan(0);
    expect(next.steps[1].responsibleRole).toBe('Coordinator');
    expect(next.steps.map((entry) => entry.id)).toEqual(['book', 'invite']);
    expect(original).toEqual(before);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });

  it('shows no findings for a clean process without offering any change', () => {
    const original = draft([
      step({ id: 'intake', title: 'Review intake', responsibleRole: 'Coordinator', inputs: 'Request form', outputs: 'Intake note' }),
      step({ id: 'schedule', title: 'Schedule interview', responsibleRole: 'Planner', inputs: 'Intake note, Availability', outputs: 'Interview slot', dependsOn: ['intake'] }),
      step({ id: 'approve', title: 'Approve the panel', responsibleRole: 'Hiring manager', inputs: 'Interview slot', outputs: 'Panel approval', dependsOn: ['schedule'], manual: false, approvalRequired: true }),
      step({ id: 'notify', title: 'Send confirmation', responsibleRole: 'Coordinator', inputs: 'Panel approval', outputs: 'Confirmation letter', dependsOn: ['approve'] }),
    ]);
    const onProposalChange = renderPanel(original);
    expect(screen.queryAllByTestId('hr-redundancy-issue')).toHaveLength(0);
    expect(screen.queryByTestId('hr-redundancy-review')).toBeNull();
    expect(onProposalChange).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });
});
