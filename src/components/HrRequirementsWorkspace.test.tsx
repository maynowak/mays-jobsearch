import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HrRequirementsWorkspace from './HrRequirementsWorkspace';

vi.mock('../i18n', () => ({ useLang: () => ({
  t: (key: string, values?: Record<string, string>) => key === 'hrAlpha.requirements.confirmTarget' && values
    ? `${key} ${values.field} ${values.importance} ${values.text}`
    : key,
}) }));

describe('HrRequirementsWorkspace', () => {
  afterEach(cleanup);

  it('applies an explicit replacement to one analysis row and preserves source text', () => {
    render(<HrRequirementsWorkspace />);
    fireEvent.click(screen.getByRole('tab', { name: 'hrUx.requirements.view.requirements' }));
    fireEvent.change(screen.getAllByLabelText('hrAlpha.requirements.requiredInput')[0], { target: { value: 'Team player' } });
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.requirements.analyze' }));
    fireEvent.click(screen.getByRole('tab', { name: 'hrUx.requirements.view.conflicts' }));
    expect(screen.getAllByText(/hrUx\.requirements\.issueKind\.ambiguous/).length).toBeGreaterThan(0);
    const stage = screen.getByRole('button', { name: 'hrAlpha.requirements.stageCorrection' });
    stage.focus();
    fireEvent.click(stage);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.contains(document.activeElement)).toBe(true);
    const replacement = screen.getByLabelText('hrAlpha.requirements.proposedText');
    fireEvent.change(replacement, { target: { value: 'Describe observable collaboration behaviors' } });
    expect(screen.getAllByDisplayValue('Team player').length).toBeGreaterThan(0);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(stage);
    expect(screen.getAllByDisplayValue('Team player').length).toBeGreaterThan(0);
    fireEvent.click(stage);
    fireEvent.change(screen.getByLabelText('hrAlpha.requirements.proposedText'), { target: { value: 'Describe observable collaboration behaviors' } });
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.requirements.confirmApply' }));
    expect(screen.getByDisplayValue('Describe observable collaboration behaviors')).toBeInTheDocument();
    expect(screen.getByLabelText('hrAlpha.requirements.requiredInput')).toHaveValue('Team player');
    expect(screen.getByText(/hrUx\.requirements\.originalSource/)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('removes only one confirmed duplicate analysis row and keeps the source unchanged', () => {
    render(<HrRequirementsWorkspace />);
    fireEvent.click(screen.getByRole('tab', { name: 'hrUx.requirements.view.requirements' }));
    const source = screen.getAllByLabelText('hrAlpha.requirements.requiredInput')[0];
    fireEvent.change(source, { target: { value: 'Python\nPython' } });
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.requirements.analyze' }));
    fireEvent.click(screen.getByRole('tab', { name: 'hrUx.requirements.view.conflicts' }));
    expect(screen.getAllByDisplayValue('Python')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.requirements.removeDuplicate' }));
    expect(screen.getByText('hrAlpha.requirements.confirmRemoveDuplicate')).toBeInTheDocument();
    expect(screen.getByText(/hrAlpha\.requirements\.confirmTarget.*requiredQualifications.*mandatory.*Python/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.requirements.confirmRemove' }));
    expect(screen.getAllByDisplayValue('Python')).toHaveLength(1);
    expect(source).toHaveValue('Python\nPython');
  });

  it('updates the human-review queue only after the user marks a finding reviewed', () => {
    render(<HrRequirementsWorkspace />);
    fireEvent.click(screen.getByRole('tab', { name: 'hrUx.requirements.view.requirements' }));
    fireEvent.change(screen.getAllByLabelText('hrAlpha.requirements.requiredInput')[0], { target: { value: 'Team player' } });
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.requirements.analyze' }));
    fireEvent.click(screen.getByRole('tab', { name: 'hrUx.requirements.view.review' }));
    const finding = document.querySelector('[data-hr-requirements-review-items] [data-hr-requirement-issue-kind="ambiguous"]');
    expect(finding).toHaveAttribute('data-review-status', 'requiresReview');
    fireEvent.click(within(finding as HTMLElement).getByRole('button', { name: 'hrUx.requirements.markReviewed' }));
    expect(document.querySelector('[data-hr-requirements-review-items] [data-hr-requirement-issue-kind="ambiguous"]')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'hrUx.requirements.view.overview' }));
    expect(document.querySelector('[data-hr-requirements-metric="review"] p')).toHaveTextContent('0');
  });

  it('marks prior findings stale after a source edit and requires explicit re-analysis before review/apply', () => {
    render(<HrRequirementsWorkspace />);
    fireEvent.click(screen.getByRole('tab', { name: 'hrUx.requirements.view.requirements' }));
    const source = screen.getAllByLabelText('hrAlpha.requirements.requiredInput')[0];
    fireEvent.change(source, { target: { value: 'Team player' } });
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.requirements.analyze' }));
    expect(document.querySelector('[data-hr-requirements-analysis-state]')).toHaveAttribute('data-hr-requirements-analysis-state', 'current');

    fireEvent.change(source, { target: { value: 'Python' } });
    expect(document.querySelector('[data-hr-requirements-analysis-state]')).toHaveAttribute('data-hr-requirements-analysis-state', 'stale');
    fireEvent.click(screen.getByRole('tab', { name: 'hrUx.requirements.view.conflicts' }));
    const staleIssue = document.querySelector('[data-hr-requirements-conflicts] [data-hr-requirement-issue-kind="ambiguous"]');
    expect(staleIssue).toHaveAttribute('data-issue-stale', 'true');
    expect(within(staleIssue as HTMLElement).getByRole('button', { name: 'hrAlpha.requirements.stageCorrection' })).toBeDisabled();
    expect(within(staleIssue as HTMLElement).getByRole('button', { name: 'hrUx.requirements.markReviewed' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'hrUx.requirements.reanalyze' }));
    expect(document.querySelector('[data-hr-requirements-analysis-state]')).toHaveAttribute('data-hr-requirements-analysis-state', 'current');
    expect(document.querySelector('[data-hr-requirements-conflicts] [data-hr-requirement-issue-kind="ambiguous"]')).toBeNull();
  });

  it('does not call fetch or browser storage', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const getSpy = vi.spyOn(Storage.prototype, 'getItem');
    const setSpy = vi.spyOn(Storage.prototype, 'setItem');
    render(<HrRequirementsWorkspace />);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(getSpy).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore(); getSpy.mockRestore(); setSpy.mockRestore();
  });
});
