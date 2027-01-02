import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LangProvider } from '../i18n';
import HrJobDescriptionWorkspace from './HrJobDescriptionWorkspace';

afterEach(cleanup);

describe('HrJobDescriptionWorkspace', () => {
  it('separates grouped editing from a read-only preview and states the in-memory draft lifetime', () => {
    render(
      <LangProvider>
        <HrJobDescriptionWorkspace draft={{
          title: 'Synthetic UX role',
          originalDescription: 'Synthetic source description.',
          responsibilities: 'Documented responsibilities.',
          requiredQualifications: 'TypeScript.',
          optionalQualifications: '',
          employmentConditions: '40 hours per week.',
          benefits: 'Synthetic benefit statement.',
        }} />
      </LangProvider>,
    );
    const preview = document.querySelector<HTMLDetailsElement>('[data-hr-job-preview]')!;
    expect(preview.open).toBe(false);
    expect(screen.getByText(/This draft exists only in memory/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Read-only job description preview'));
    expect(preview.open).toBe(true);
    expect(preview.querySelectorAll('input, textarea')).toHaveLength(0);
    expect(preview.querySelector('[data-hr-job-preview-field="originalDescription"] dd')).toHaveTextContent('Synthetic source description.');
    expect(document.querySelectorAll('[data-hr-job-editor-section]')).toHaveLength(3);
  });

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
