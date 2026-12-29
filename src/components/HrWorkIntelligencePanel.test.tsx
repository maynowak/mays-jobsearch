import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LangProvider } from '../i18n';
import type { HrJobDescriptionDraft } from '../lib/hrAlphaContracts';
import HrWorkIntelligencePanel from './HrWorkIntelligencePanel';

const BASE_DRAFT: HrJobDescriptionDraft = {
  title: 'Engineer',
  originalDescription: 'Protected original text mentions flexible wording.',
  responsibilities: '',
  requiredQualifications: '',
  optionalQualifications: '',
  employmentConditions: 'Remote möglich.',
  benefits: '',
};

afterEach(cleanup);

describe('HrWorkIntelligencePanel', () => {
  it('renders all eight dimensions and applies a user-authored, explicitly confirmed text to the target field only', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
    const onDraftChange = vi.fn();
    const { container } = render(
      <LangProvider>
        <HrWorkIntelligencePanel draft={BASE_DRAFT} onDraftChange={onDraftChange} />
      </LangProvider>,
    );
    storageSpy.mockClear();

    const articles = container.querySelectorAll('[data-hr-work-dimension]');
    expect(articles).toHaveLength(8);
    const flexibility = container.querySelector('[data-hr-work-dimension="flexibility"]');
    expect(flexibility?.getAttribute('data-hr-work-status')).toBe('ambiguous');
    expect(flexibility?.querySelector('[data-hr-work-source]')?.textContent).toBe(
      'Protected original text mentions flexible wording.',
    );

    const reviewButton = container.querySelector<HTMLButtonElement>('[data-hr-work-review="flexibility"]');
    expect(reviewButton).not.toBeNull();
    reviewButton?.focus();
    fireEvent.click(reviewButton!);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(dialog.querySelector('[data-hr-work-target]')?.getAttribute('data-hr-work-target')).toBe(
      'employmentConditions',
    );
    const sourceRef = dialog.querySelector('[data-hr-work-source-ref]');
    expect(sourceRef?.getAttribute('data-hr-work-source-text')).toBe(
      'Protected original text mentions flexible wording.',
    );
    expect(dialog.querySelector('[data-hr-work-target]')?.getAttribute('data-hr-work-target')).toBe(
      'employmentConditions',
    );
    const apply = dialog.querySelector<HTMLButtonElement>('[data-hr-work-apply]');
    const proposed = dialog.querySelector<HTMLTextAreaElement>('[data-hr-work-proposed]');
    const defaultSuggestion = dialog.querySelector('[data-hr-work-default-suggestion]')?.textContent ?? '';
    expect(apply?.disabled).toBe(true);
    expect(proposed?.value).toBe('');
    expect(onDraftChange).not.toHaveBeenCalled();

    fireEvent.change(proposed!, { target: { value: defaultSuggestion } });
    expect(apply?.disabled).toBe(true);
    expect(onDraftChange).not.toHaveBeenCalled();

    fireEvent.change(proposed!, { target: { value: '   ' } });
    expect(apply?.disabled).toBe(true);

    fireEvent.click(dialog.querySelector('[data-hr-work-use-suggestion]')!);
    expect(proposed?.value).toBe(defaultSuggestion);
    expect(apply?.disabled).toBe(false);

    const confirmedText = 'Confirmed: fixed weekly schedule agreed in writing.';
    fireEvent.change(proposed!, { target: { value: ` ${confirmedText} ` } });
    expect(apply?.disabled).toBe(false);
    expect(onDraftChange).not.toHaveBeenCalled();

    fireEvent.click(apply!);
    expect(onDraftChange).toHaveBeenCalledTimes(1);
    const updated = onDraftChange.mock.calls[0][0] as HrJobDescriptionDraft;
    expect(updated.originalDescription).toBe(BASE_DRAFT.originalDescription);
    expect(updated.employmentConditions).toBe(`Remote möglich.\n${confirmedText}`);
    expect(updated.responsibilities).toBe('');
    expect(updated.benefits).toBe('');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onDraftChange).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
    storageSpy.mockRestore();
  });

  it('lets the user cancel or dismiss a staged suggestion without changing the draft', () => {
    const onDraftChange = vi.fn();
    const { container } = render(
      <LangProvider>
        <HrWorkIntelligencePanel draft={BASE_DRAFT} onDraftChange={onDraftChange} />
      </LangProvider>,
    );
    const reviewButton = container.querySelector<HTMLButtonElement>('[data-hr-work-review="workingTime"]');
    reviewButton?.focus();
    fireEvent.click(reviewButton!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('dialog').querySelector<HTMLButtonElement>('[data-hr-work-apply]')?.disabled).toBe(true);

    fireEvent.click(screen.getByRole('dialog').querySelector('[data-hr-work-cancel]')!);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onDraftChange).not.toHaveBeenCalled();

    fireEvent.click(reviewButton!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(reviewButton);
    expect(onDraftChange).not.toHaveBeenCalled();
  });

  it('requires confirmed text for a missing dimension and updates the panel after applying', () => {
    const original = 'Synthetic role description that stays untouched.';
    const initial: HrJobDescriptionDraft = {
      title: 'Synthetic role',
      originalDescription: original,
      responsibilities: '',
      requiredQualifications: '',
      optionalQualifications: '',
      employmentConditions: '',
      benefits: '',
    };
    const Harness = () => {
      const [draft, setDraft] = useState(initial);
      return (
        <LangProvider>
          <HrWorkIntelligencePanel draft={draft} onDraftChange={setDraft} />
        </LangProvider>
      );
    };
    const { container } = render(<Harness />);
    const article = () => container.querySelector('[data-hr-work-dimension="workingTime"]');
    expect(article()?.getAttribute('data-hr-work-status')).toBe('missing');
    expect(container.querySelector('[data-hr-work-dimension="benefits"]')?.getAttribute('data-hr-work-status')).toBe('missing');

    fireEvent.click(container.querySelector('[data-hr-work-review="workingTime"]')!);
    const dialog = screen.getByRole('dialog');
    const apply = dialog.querySelector<HTMLButtonElement>('[data-hr-work-apply]');
    const proposed = dialog.querySelector<HTMLTextAreaElement>('[data-hr-work-proposed]');
    expect(apply?.disabled).toBe(true);
    fireEvent.change(proposed!, { target: { value: 'Confirmed by hiring team: 32 hours per week.' } });
    expect(apply?.disabled).toBe(false);
    fireEvent.click(apply!);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(article()?.getAttribute('data-hr-work-status')).toBe('mentioned');
    expect(article()?.querySelector('[data-hr-work-source]')?.textContent).toBe(
      'Confirmed by hiring team: 32 hours per week.',
    );
    expect(container.querySelector('[data-hr-work-dimension="benefits"]')?.getAttribute('data-hr-work-status')).toBe('missing');
    expect(original).toBe(initial.originalDescription);
  });

  it('works as a local-only fallback panel without props', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { container } = render(
      <LangProvider>
        <HrWorkIntelligencePanel />
      </LangProvider>,
    );
    expect(container.querySelectorAll('[data-hr-work-dimension]')).toHaveLength(8);
    expect(container.querySelectorAll('[data-hr-work-status="missing"]')).toHaveLength(8);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('filters missing, ambiguous and mentioned findings without changing the source draft', () => {
    const filterDraft = { ...BASE_DRAFT, employmentConditions: '40 hours per week; remote possible.' };
    const snapshot = structuredClone(filterDraft);
    const { container } = render(
      <LangProvider>
        <HrWorkIntelligencePanel draft={filterDraft} onDraftChange={() => {}} />
      </LangProvider>,
    );
    for (const status of ['missing', 'ambiguous', 'mentioned'] as const) {
      fireEvent.click(container.querySelector(`[data-hr-work-filter="${status}"]`)!);
      const visible = Array.from(container.querySelectorAll('[data-hr-work-dimension]'));
      expect(visible.length).toBeGreaterThan(0);
      expect(visible.every((item) => item.getAttribute('data-hr-work-status') === status)).toBe(true);
      expect(container.querySelector(`[data-hr-work-filter="${status}"]`)).toHaveAttribute('aria-pressed', 'true');
    }
    expect(filterDraft).toEqual(snapshot);
    fireEvent.click(container.querySelector('[data-hr-work-filter="all"]')!);
    expect(container.querySelectorAll('[data-hr-work-dimension]')).toHaveLength(8);
  });
});
