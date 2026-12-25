import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LangProvider } from '../i18n';
import HrProcessWorkspace from './HrProcessWorkspace';

const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
const fetchSpy = vi.spyOn(globalThis, 'fetch');
const renderWorkspace = () => render(<LangProvider><HrProcessWorkspace /></LangProvider>);

describe('HrProcessWorkspace', () => {
  beforeEach(() => { storageSpy.mockClear(); fetchSpy.mockClear(); });

  it('renders the synthetic process, edits the proposal separately, and keeps edits local', () => {
    renderWorkspace();
    expect(screen.getAllByDisplayValue('Synthetic candidate interview coordination')).toHaveLength(2);
    const objectives = screen.getAllByDisplayValue(/Coordinate a consistent interview/);
    fireEvent.change(objectives[1], { target: { value: 'Proposal objective only' } });
    expect(screen.getByDisplayValue('Proposal objective only')).toBeInTheDocument();
    expect(screen.getByDisplayValue(/Coordinate a consistent interview/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.process.addStep' }));
    expect(screen.getAllByRole('group')).toHaveLength(9);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });

  it('requires explicit confirmation before applying an analysis suggestion to the proposal', () => {
    renderWorkspace();
    const originalSteps = screen.getAllByDisplayValue('Review interview request');
    fireEvent.change(originalSteps[0], { target: { value: 'Coordinate interview availability' } });
    const applyButtons = screen.getAllByRole('button', { name: 'hrAlpha.process.applyToProposal' });
    fireEvent.click(applyButtons[0]);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getAllByDisplayValue('Coordinate interview availability')).toHaveLength(5);
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.process.confirmApply' }));
    expect(screen.getAllByDisplayValue('Coordinate interview availability')).toHaveLength(4);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
  });
});
