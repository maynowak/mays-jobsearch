import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LangProvider } from '../i18n';
import HrJobDescriptionWorkspace from './HrJobDescriptionWorkspace';

afterEach(cleanup);

describe('HrJobDescriptionWorkspace', () => {
  it('preserves original text and requires explicit confirmation before applying a staged candidate', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
    render(<LangProvider><HrJobDescriptionWorkspace /></LangProvider>);
    storageSpy.mockClear();
    const original = screen.getByLabelText('hrAlpha.job.field.original');
    fireEvent.change(original, { target: { value: 'Our flexible role remains as written.' } });
    expect(original).toHaveValue('Our flexible role remains as written.');
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.job.stageSuggestion' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(original).toHaveValue('Our flexible role remains as written.');
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.job.cancel' }));
    expect(original).toHaveValue('Our flexible role remains as written.');
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.job.stageSuggestion' }));
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.job.confirmApply' }));
    expect(original).toHaveValue('Our  role remains as written.');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
    storageSpy.mockRestore();
  });
});
