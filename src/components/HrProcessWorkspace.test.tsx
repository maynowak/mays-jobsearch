import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LangProvider } from '../i18n';
import HrProcessWorkspace from './HrProcessWorkspace';

const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
const fetchSpy = vi.spyOn(globalThis, 'fetch');
const renderWorkspace = () => render(<LangProvider><HrProcessWorkspace /></LangProvider>);

describe('HrProcessWorkspace', () => {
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
    expect(screen.getAllByRole('group')).toHaveLength(9);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });

  it('requires explicit confirmation before applying an analysis suggestion to the proposal', () => {
    renderWorkspace();
    const originalSteps = screen.getAllByDisplayValue('Review interview request');
    fireEvent.change(originalSteps[0], { target: { value: 'Coordinate availability' } });
    const applyButtons = screen.getAllByRole('button', { name: 'Review proposal change' });
    fireEvent.click(applyButtons[0]);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    const stagedCount = screen.getAllByDisplayValue('Coordinate availability').length;
    fireEvent.click(screen.getByRole('button', { name: 'Apply to proposal' }));
    expect(screen.getAllByDisplayValue('Coordinate availability')).toHaveLength(stagedCount - 1);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });
});
