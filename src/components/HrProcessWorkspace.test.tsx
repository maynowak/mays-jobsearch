import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LangProvider, useLang } from '../i18n';
import HrProcessWorkspace from './HrProcessWorkspace';

const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
const fetchSpy = vi.spyOn(globalThis, 'fetch');
const renderWorkspace = () => render(<LangProvider><HrProcessWorkspace /></LangProvider>);

describe('HrProcessWorkspace', () => {
  afterEach(cleanup);

  beforeEach(() => {
    localStorage.setItem('mj-lang', 'en');
    storageSpy.mockClear();
    fetchSpy.mockClear();
  });

  it('renders the synthetic process, edits the proposal separately, and keeps edits local', () => {
    renderWorkspace();
    expect(screen.getAllByDisplayValue('Synthetic interview coordination')).toHaveLength(2);
    const objectives = screen.getAllByDisplayValue(/Coordinate a consistent interview/);
    fireEvent.change(objectives[1], { target: { value: 'Proposal objective only' } });
    expect(screen.getByDisplayValue('Proposal objective only')).toBeInTheDocument();
    expect(screen.getByDisplayValue(/Coordinate a consistent interview/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add proposal step' }));
    const compare = document.querySelector<HTMLElement>('.hr-alpha-process__compare')!;
    expect(compare.querySelectorAll('fieldset')).toHaveLength(9);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });

  it('keeps deadline drafts synchronized with source changes without overwriting user-authored deadline fields', () => {
    const { container } = renderWorkspace();
    const compare = container.querySelector<HTMLElement>('.hr-alpha-process__compare')!;
    const sourceTitle = within(compare).getAllByDisplayValue('Review interview request')[0]!;
    const dueDate = container.querySelector<HTMLInputElement>('[data-hr-deadline-due-input="deadline-intake"]')!;
    fireEvent.change(dueDate, { target: { value: '2027-01-05' } });
    fireEvent.change(sourceTitle, { target: { value: 'Review updated request' } });

    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-activity="deadline-intake"] input')?.value).toBe('Review updated request');
    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-due-input="deadline-intake"]')?.value).toBe('2027-01-05');

    const deadlineTitle = container.querySelector<HTMLInputElement>('[data-hr-deadline-activity="deadline-intake"] input')!;
    fireEvent.change(deadlineTitle, { target: { value: 'My deadline label' } });
    const updatedSource = within(compare).getAllByDisplayValue('Review updated request')[0]!;
    fireEvent.change(updatedSource, { target: { value: 'Review source changed again' } });
    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-activity="deadline-intake"] input')?.value).toBe('My deadline label');
    expect(container.querySelector('[data-hr-bureaucracy-dashboard]')).toBeInTheDocument();
  });

  it('resets process, deadline draft and local approval-mode edits together', () => {
    const { container } = renderWorkspace();
    fireEvent.click(container.querySelector('[data-testid="hr-approval-mode-parallel-approval"]')!);
    expect(container.querySelector('[data-testid="hr-approval-stage"]')?.getAttribute('data-mode')).toBe('parallel');
    fireEvent.change(container.querySelector('[data-hr-deadline-due-input="deadline-intake"]')!, {
      target: { value: '2027-01-08' },
    });

    fireEvent.click(container.querySelector('[data-hr-process-reset]')!);
    expect(container.querySelector<HTMLInputElement>('[data-hr-deadline-due-input="deadline-intake"]')?.value).toBe('2026-11-24');
    expect(container.querySelector('[data-testid="hr-approval-stage"]')?.getAttribute('data-mode')).toBe('sequential');
  });

  it('requires explicit confirmation before applying an analysis suggestion to the proposal', () => {
    renderWorkspace();
    const originalSteps = screen.getAllByDisplayValue('Review interview request');
    fireEvent.change(originalSteps[0], { target: { value: 'Coordinate availability' } });
    fireEvent.change(originalSteps[1], { target: { value: 'Coordinate availability' } });
    expect(Array.from(document.querySelectorAll('[data-hr-ux-analysis-state]'))
      .every((status) => status.textContent?.includes('Analysis recalculates from this local draft.'))).toBe(true);
    const applyButton = screen.getByRole('button', { name: 'Review proposal change' });
    expect(applyButton).toBeEnabled();
    applyButton.focus();
    fireEvent.click(applyButton);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByRole('alertdialog')).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Remove duplicate step “Coordinate availability” from the proposal.')).toBeInTheDocument();
    expect(screen.getByRole('alertdialog').contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('alertdialog')).toBeNull();
    const compare = document.querySelector<HTMLElement>('.hr-alpha-process__compare')!;
    expect(within(compare).getAllByDisplayValue('Coordinate availability')).toHaveLength(4);
    fireEvent.click(screen.getByRole('button', { name: 'Review proposal change' }));
    const stagedCount = within(compare).getAllByDisplayValue('Coordinate availability').length;
    fireEvent.click(screen.getByRole('button', { name: 'Apply to proposal' }));
    expect(within(compare).getAllByDisplayValue('Coordinate availability')).toHaveLength(stagedCount - 1);
    expect(document.activeElement).toBe(document.getElementById('hr-process-title'));
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });

  it('does not apply an original duplicate issue to an already-diverged proposal', () => {
    renderWorkspace();
    const originalNames = screen.getAllByDisplayValue('Review interview request');
    fireEvent.change(originalNames[0], { target: { value: 'Coordinate availability' } });
    fireEvent.change(originalNames[1], { target: { value: 'Unique proposal activity' } });
    const staleSuggestion = screen.getByRole('button', { name: 'Review proposal change' });
    expect(staleSuggestion).toBeDisabled();
    expect(screen.getByDisplayValue('Unique proposal activity')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('localizes a pristine synthetic example on language change and preserves edited process data', async () => {
    const LanguageButton = () => {
      const { lang, setLang } = useLang();
      return <button type="button" onClick={() => setLang(lang === 'en' ? 'de' : 'en')}>Switch language</button>;
    };
    render(<LangProvider><LanguageButton /><HrProcessWorkspace /></LangProvider>);
    expect(screen.getAllByDisplayValue('Synthetic interview coordination')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Switch language' }));
    expect(await screen.findAllByDisplayValue('Synthetische Interviewkoordination')).toHaveLength(2);
    const editedName = screen.getAllByLabelText('Prozessname')[1];
    fireEvent.change(editedName, { target: { value: 'Eigener Vorschlag' } });
    fireEvent.click(screen.getByRole('button', { name: 'Switch language' }));
    expect(await screen.findByDisplayValue('Eigener Vorschlag')).toBeInTheDocument();
    expect(screen.getAllByLabelText('Process name')[1]).toHaveValue('Eigener Vorschlag');
  });
});
