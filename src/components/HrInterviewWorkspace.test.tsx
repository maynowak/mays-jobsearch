import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { HrJobDescriptionDraft } from '../lib/hrAlphaContracts';
import HrInterviewWorkspace from './HrInterviewWorkspace';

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

const BASE_DRAFT: HrJobDescriptionDraft = {
  title: 'Synthetic Test Role',
  originalDescription: 'Protected original description that must stay unchanged.',
  responsibilities: '',
  requiredQualifications: 'TypeScript and React\nCommunication and collaboration with cross-functional teams',
  optionalQualifications: '3 years of professional experience in frontend development',
  employmentConditions: '',
  benefits: '',
};

const agendaDurationSum = (container: HTMLElement): number =>
  Array.from(container.querySelectorAll<HTMLInputElement>('input[type="number"]'))
    .reduce((total, input) => total + Number(input.value), 0);

describe('HrInterviewWorkspace', () => {
  afterEach(cleanup);

  it('loads the synthetic example and renders the objective, grouped questions, requirement sources and follow-ups', () => {
    const { container } = render(<HrInterviewWorkspace />);
    expect(container.querySelector('[data-hr-interview-local-only]')).not.toBeNull();
    expect(container.querySelector('[data-hr-interview-load-example]')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.interview.loadExample' }));

    const objective = container.querySelector('[data-hr-interview-objective]');
    expect(objective?.textContent).toContain('Frontend Developer (Synthetic Demo)');

    const groups = container.querySelectorAll('[data-hr-interview-question-group]');
    expect(groups).toHaveLength(4);
    expect(
      Array.from(groups).map((group) => group.getAttribute('data-hr-interview-question-group')),
    ).toEqual(['technical', 'professionalExperience', 'competency', 'followUp']);

    const questions = container.querySelectorAll('[data-hr-interview-question]');
    expect(questions.length).toBeGreaterThan(0);
    const requirementReference = container.querySelector('[data-hr-interview-requirement]');
    expect(requirementReference?.getAttribute('data-hr-requirement-id')).toBeTruthy();
    expect(requirementReference?.getAttribute('data-hr-requirement-source')).toBeTruthy();
    expect(requirementReference?.textContent).toContain('TypeScript and React');
    expect(container.querySelectorAll('[data-hr-interview-follow-ups]').length).toBeGreaterThan(0);
    expect(container.querySelector('[data-hr-interview-follow-ups]')?.textContent).toContain(
      'hrAlpha.interview.followUps',
    );

    const duration = container.querySelector('[data-hr-interview-suggested-duration]');
    expect(duration?.getAttribute('data-hr-interview-minutes')).toBe(
      String(agendaDurationSum(container)),
    );
    expect(duration?.getAttribute('data-hr-interview-minutes')).not.toBe('5');
  });

  it('allows editing agenda titles and durations and keeps the suggested duration in sync', () => {
    const { container } = render(<HrInterviewWorkspace />);
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.interview.loadExample' }));

    const agendaItems = container.querySelectorAll('[data-hr-interview-agenda-item]');
    expect(agendaItems.length).toBeGreaterThan(1);
    const initialDuration = Number(
      container.querySelector('[data-hr-interview-suggested-duration]')?.getAttribute('data-hr-interview-minutes'),
    );
    expect(initialDuration).toBe(agendaDurationSum(container));

    const introDuration = container.querySelector<HTMLInputElement>(
      '[data-hr-interview-agenda-duration-input="interview-agenda-introduction"]',
    );
    expect(introDuration?.value).toBe('5');
    fireEvent.change(introDuration!, { target: { value: '25' } });
    expect(introDuration?.value).toBe('25');
    expect(
      Number(container.querySelector('[data-hr-interview-suggested-duration]')?.getAttribute('data-hr-interview-minutes')),
    ).toBe(initialDuration + 20);
    expect(agendaDurationSum(container)).toBe(initialDuration + 20);
    expect(
      container.querySelector('[data-hr-interview-suggested-duration]')?.textContent,
    ).toContain(`minutes=${initialDuration + 20}`);

    const introTitle = container.querySelector<HTMLInputElement>(
      '[data-hr-interview-agenda-title-input="interview-agenda-introduction"]',
    );
    expect(introTitle?.value).toBe('Introduction and role overview');
    fireEvent.change(introTitle!, { target: { value: 'Custom introduction' } });
    expect(introTitle?.value).toBe('Custom introduction');

    const agendaQuestionIds = container.querySelector(
      '[data-hr-interview-agenda-questions="interview-agenda-technical"]',
    )?.getAttribute('data-hr-interview-agenda-question-ids');
    expect(agendaQuestionIds?.split(' ').length).toBeGreaterThan(0);
  });

  it('keeps the full question pool separate from a selectable, reorderable agenda with duration modes', () => {
    const { container } = render(<HrInterviewWorkspace />);
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.interview.loadExample' }));

    const poolCount = container.querySelectorAll('[data-hr-interview-question]').length;
    const selectedCount = Array.from(container.querySelectorAll('[data-hr-interview-agenda-questions]'))
      .reduce((total, item) => total + (item.getAttribute('data-hr-interview-agenda-question-ids')?.split(' ').filter(Boolean).length ?? 0), 0);
    expect(poolCount).toBeGreaterThan(selectedCount);

    const mode = container.querySelector<HTMLSelectElement>('[data-hr-interview-mode]');
    fireEvent.change(mode!, { target: { value: 'short' } });
    expect(container.querySelector('[data-hr-interview-mode-target]')?.getAttribute('data-hr-interview-mode-target')).toBe('15');
    expect(container.querySelector('[data-hr-interview-suggested-duration]')?.getAttribute('data-hr-interview-duration-conflict')).toBe('true');
    fireEvent.change(mode!, { target: { value: 'individual' } });
    const individual = container.querySelector<HTMLInputElement>('[data-hr-interview-individual-minutes]');
    fireEvent.change(individual!, { target: { value: '35' } });
    expect(container.querySelector('[data-hr-interview-mode-target]')?.getAttribute('data-hr-interview-mode-target')).toBe('35');
    fireEvent.change(mode!, { target: { value: 'pool' } });
    expect(container.querySelector('[data-hr-interview-mode-target]')?.getAttribute('data-hr-interview-mode-target')).toBe('unbounded');

    const technicalQuestions = container.querySelectorAll<HTMLElement>('[data-hr-interview-question-group="technical"] [data-hr-interview-question]');
    expect(technicalQuestions.length).toBeGreaterThan(1);
    const secondQuestionId = technicalQuestions[1].getAttribute('data-hr-interview-question');
    fireEvent.click(technicalQuestions[1].parentElement?.querySelector('button[data-hr-interview-agenda-toggle]')!);
    const technicalAgenda = container.querySelector('[data-hr-interview-agenda-questions="interview-agenda-technical"]');
    expect(technicalAgenda?.getAttribute('data-hr-interview-agenda-question-ids')?.split(' ')).toContain(secondQuestionId);
    fireEvent.click(container.querySelector(`[data-hr-interview-agenda-question="${secondQuestionId}"] [data-hr-interview-agenda-question-move="up"]`)!);
    expect(technicalAgenda?.getAttribute('data-hr-interview-agenda-question-ids')?.split(' ')[0]).toBe(secondQuestionId);

    const technicalAgendaItem = container.querySelector('[data-hr-interview-agenda-item="interview-agenda-technical"]')!;
    fireEvent.click(technicalAgendaItem.querySelector('[data-hr-interview-agenda-move="up"]')!);
    expect(container.querySelector('[data-hr-interview-agenda-item]')?.getAttribute('data-hr-interview-agenda-item')).toBe('interview-agenda-technical');
    fireEvent.click(screen.getByRole('button', { name: 'hrUx.interview.resetAgenda' }));
    expect(container.querySelector('[data-hr-interview-agenda-item]')?.getAttribute('data-hr-interview-agenda-item')).toBe('interview-agenda-introduction');
  });

  it('excludes sensitive requirements from rendered questions and displays safety warnings', () => {
    const draft: HrJobDescriptionDraft = {
      ...BASE_DRAFT,
      requiredQualifications: `${BASE_DRAFT.requiredQualifications}\nMust be under 30 years old\nApplication photo required`,
    };
    const { container } = render(<HrInterviewWorkspace draft={draft} />);

    const warnings = container.querySelectorAll('[data-hr-interview-safety-warning]');
    expect(warnings).toHaveLength(2);
    const warningSources = Array.from(warnings).map((warning) =>
      warning.getAttribute('data-hr-interview-safety-source'),
    );
    expect(warningSources).toEqual(['Must be under 30 years old', 'Application photo required']);
    expect(container.querySelector('[data-hr-interview-safety]')?.textContent).toContain(
      'hrAlpha.interview.safety',
    );
    expect(container.querySelector('[data-hr-interview-safety-warning]')?.textContent).toContain(
      'excluded from interview question generation',
    );

    for (const question of Array.from(container.querySelectorAll('[data-hr-interview-question]'))) {
      expect(question.textContent).not.toContain('Must be under 30 years old');
      expect(question.textContent).not.toContain('Application photo required');
    }
    expect(container.querySelector('[data-hr-interview-safety-source="Must be under 30 years old"]')).not.toBeNull();
  });

  it('re-screens changed requirements and removes newly ineligible questions from an existing agenda', () => {
    const safeDraft: HrJobDescriptionDraft = {
      ...BASE_DRAFT,
      requiredQualifications: 'TypeScript and React\n3 years professional experience',
    };
    const sensitiveDraft: HrJobDescriptionDraft = {
      ...safeDraft,
      requiredQualifications: 'TypeScript and React\nNur Bewerbende unter 30 Jahren',
    };
    const { container, rerender } = render(<HrInterviewWorkspace draft={safeDraft} />);
    const previousProfessionalQuestion = container.querySelector<HTMLElement>(
      '[data-hr-interview-question="interview-question-professionalExperience-requiredQualifications-2"]',
    );
    expect(previousProfessionalQuestion).not.toBeNull();
    const toggle = previousProfessionalQuestion?.parentElement?.querySelector<HTMLButtonElement>('[data-hr-interview-agenda-toggle]');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    const previousQuestionId = toggle?.getAttribute('data-hr-interview-agenda-toggle');
    fireEvent.click(toggle!);
    fireEvent.click(container.querySelector<HTMLButtonElement>(`[data-hr-interview-agenda-toggle="${previousQuestionId}"]`)!);

    rerender(<HrInterviewWorkspace draft={sensitiveDraft} />);
    fireEvent.click(container.querySelector('[data-hr-interview-regenerate]')!);
    expect(container.querySelector('[data-hr-interview-safety-source="Nur Bewerbende unter 30 Jahren"]')).not.toBeNull();
    expect(container.querySelector('[data-hr-interview-question="interview-question-professionalExperience-requiredQualifications-2"]')).toBeNull();
    const selectedAgendaIds = Array.from(container.querySelectorAll('[data-hr-interview-agenda-question-ids]'))
      .map((item) => item.getAttribute('data-hr-interview-agenda-question-ids') ?? '')
      .join(' ');
    expect(selectedAgendaIds).not.toContain('interview-question-professionalExperience-requiredQualifications-2');
  });

  it('preserves the original draft and updates controlled drafts only through onDraftChange', () => {
    const original: HrJobDescriptionDraft = { ...BASE_DRAFT };
    const snapshot = JSON.stringify(original);
    const onDraftChange = vi.fn();
    const { container } = render(
      <HrInterviewWorkspace draft={original} onDraftChange={onDraftChange} />,
    );

    const durationInput = container.querySelector<HTMLInputElement>(
      '[data-hr-interview-agenda-duration-input="interview-agenda-introduction"]',
    );
    fireEvent.change(durationInput!, { target: { value: '30' } });
    expect(onDraftChange).not.toHaveBeenCalled();
    expect(JSON.stringify(original)).toBe(snapshot);
    expect(original.originalDescription).toBe(BASE_DRAFT.originalDescription);

    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.interview.loadExample' }));
    expect(onDraftChange).toHaveBeenCalledTimes(1);
    const updatedDraft = onDraftChange.mock.calls[0][0] as HrJobDescriptionDraft;
    expect(updatedDraft.originalDescription).not.toBe(BASE_DRAFT.originalDescription);
    expect(updatedDraft.originalDescription).toContain('Synthetic demo role');
    expect(original.originalDescription).toBe(BASE_DRAFT.originalDescription);
    expect(JSON.stringify(original)).toBe(snapshot);
  });

  it('loads the synthetic example into a controlled parent through onDraftChange', () => {
    const original: HrJobDescriptionDraft = { ...BASE_DRAFT };
    const Harness = () => {
      const [draft, setDraft] = useState(original);
      return <HrInterviewWorkspace draft={draft} onDraftChange={setDraft} />;
    };
    const { container } = render(<Harness />);
    expect(container.querySelector('[data-hr-interview-objective]')?.textContent).toContain(
      'Synthetic Test Role',
    );
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.interview.loadExample' }));
    expect(container.querySelector('[data-hr-interview-objective]')?.textContent).toContain(
      'Frontend Developer (Synthetic Demo)',
    );
    expect(original.originalDescription).toBe(BASE_DRAFT.originalDescription);
  });

  it('never calls fetch or browser storage and exposes no applicant scoring or ranking', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem');
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem');
    const { container } = render(<HrInterviewWorkspace />);

    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.interview.loadExample' }));
    const titleInput = container.querySelector<HTMLInputElement>(
      '[data-hr-interview-agenda-title-input="interview-agenda-introduction"]',
    );
    fireEvent.change(titleInput!, { target: { value: 'Edited locally' } });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(getItemSpy).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();
    expect(removeItemSpy).not.toHaveBeenCalled();
    expect(container.innerHTML).not.toMatch(/data-hr-interview-(?:score|rank|rating)/iu);
    expect(container.textContent).not.toMatch(/applicant\s+(?:score|rating|rank)/iu);

    fetchSpy.mockRestore();
    getItemSpy.mockRestore();
    setItemSpy.mockRestore();
    removeItemSpy.mockRestore();
  });
});
