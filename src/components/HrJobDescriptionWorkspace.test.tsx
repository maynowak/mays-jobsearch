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
    const original = screen.getByLabelText('Original description');
    fireEvent.change(original, { target: { value: 'Our flexible role remains as written.' } });
    expect(original).toHaveValue('Our flexible role remains as written.');
    const stage = screen.getByRole('button', { name: 'Review suggestion' });
    stage.focus();
    fireEvent.click(stage);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
    expect(screen.getByRole('button', { name: 'Apply confirmed replacement' })).toBeDisabled();
    expect(original).toHaveValue('Our flexible role remains as written.');
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(stage);
    expect(original).toHaveValue('Our flexible role remains as written.');
    fireEvent.click(stage);
    fireEvent.change(screen.getByLabelText('Proposed replacement'), {
      target: { value: 'hours and work location are mutually agreed' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply confirmed replacement' }));
    expect(original).toHaveValue('Our hours and work location are mutually agreed role remains as written.');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
    storageSpy.mockRestore();
  });
});
