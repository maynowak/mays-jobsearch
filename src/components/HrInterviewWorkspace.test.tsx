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

  it('renders F01/F02 warnings and excludes flagged disability and native-speaker requirements from question cards and agenda IDs', () => {
    const sensitiveSources = [
      'No disabilities',
      'German native speakers only',
      'Nur Bewerbende unter 30 Jahren',
    ];
    const draft: HrJobDescriptionDraft = {
      ...BASE_DRAFT,
      requiredQualifications: [
        BASE_DRAFT.requiredQualifications,
        ...sensitiveSources,
        'Deutschkenntnisse auf C1-Niveau',
      ].join('\n'),
    };
    const { container } = render(<HrInterviewWorkspace draft={draft} />);

    const warnings = container.querySelectorAll('[data-hr-interview-safety-warning]');
    expect(warnings).toHaveLength(sensitiveSources.length);
    expect(
      Array.from(warnings).map((warning) => warning.getAttribute('data-hr-interview-safety-source')),
    ).toEqual(sensitiveSources);
    const flaggedRequirementIds = new Set(
      Array.from(warnings).map((warning) => warning.getAttribute('data-hr-interview-safety-warning') ?? ''),
    );
    expect(flaggedRequirementIds.size).toBe(sensitiveSources.length);
    expect(container.querySelector('[data-hr-interview-safety]')?.textContent).toContain(
      'excluded from interview question generation',
    );

    const questionCards = Array.from(container.querySelectorAll('[data-hr-interview-question]'));
    expect(questionCards.length).toBeGreaterThan(0);
    expect(container.querySelectorAll('[data-hr-interview-follow-ups]').length).toBeGreaterThan(0);
    for (const card of questionCards) {
      const requirementId = card.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id');
      if (requirementId) {
        expect(flaggedRequirementIds.has(requirementId), `flagged requirement ${requirementId} stays out of question cards`).toBe(false);
      }
      const searchable = `${card.textContent ?? ''}\n${Array.from(card.querySelectorAll('li'))
        .map((item) => item.textContent ?? '')
        .join('\n')}`;
      for (const source of sensitiveSources) {
        expect(searchable, `flagged wording "${source}" stays out of question cards and follow-ups`).not.toContain(source);
      }
    }

    const requirementSources = Array.from(container.querySelectorAll('[data-hr-interview-requirement]'))
      .map((node) => node.getAttribute('data-hr-requirement-source'));
    expect(requirementSources).toContain('TypeScript and React');
    expect(requirementSources).toContain('Deutschkenntnisse auf C1-Niveau');
    for (const source of sensitiveSources) {
      expect(requirementSources).not.toContain(source);
    }

    const agendaIds = Array.from(container.querySelectorAll('[data-hr-interview-agenda-question-ids]'))
      .flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(' ').filter(Boolean));
    expect(agendaIds.length).toBeGreaterThan(0);
    for (const agendaId of agendaIds) {
      for (const requirementId of flaggedRequirementIds) {
        expect(agendaId, `flagged requirement ${requirementId} stays out of selected agenda IDs`).not.toContain(requirementId);
      }
    }

    const followUpCategoryCards = Array.from(
      container.querySelectorAll('[data-hr-interview-question][data-hr-interview-category="followUp"]'),
    );
    expect(followUpCategoryCards.length).toBeGreaterThan(0);
    for (const card of followUpCategoryCards) {
      const requirementId = card.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id');
      if (requirementId) {
        expect(flaggedRequirementIds.has(requirementId)).toBe(false);
      }
    }
  });

  it('renders F06 warnings, blocks F06 question/agenda/toggle paths, and keeps allowed F07 controls generated', () => {
    const sensitiveSources = [
      'Candidates must be able-bodied',
      'Keine gesundheitlichen Einschränkungen',
      'Only native Germans may apply',
      'German-speaking natives only',
      'Applicants must be native in German',
    ];
    const allowedSources = [
      'TypeScript and React',
      'Deutschkenntnisse auf C1-Niveau',
      'Experience supporting accessibility and disability inclusion',
      'Knowledge of disability inclusion policies',
      'Experience with health data systems',
      'Native Mobile Applications',
      'Selbstständiges Arbeiten',
      'Inklusionskompetenz',
    ];
    const draft: HrJobDescriptionDraft = {
      ...BASE_DRAFT,
      requiredQualifications: [...allowedSources, ...sensitiveSources].join('\n'),
    };
    const { container } = render(<HrInterviewWorkspace draft={draft} />);

    const warnings = container.querySelectorAll('[data-hr-interview-safety-warning]');
    expect(warnings).toHaveLength(sensitiveSources.length);
    expect(
      Array.from(warnings).map((warning) => warning.getAttribute('data-hr-interview-safety-source')),
    ).toEqual(sensitiveSources);
    const flaggedRequirementIds = new Set(
      Array.from(warnings).map((warning) => warning.getAttribute('data-hr-interview-safety-warning') ?? ''),
    );
    expect(flaggedRequirementIds.size).toBe(sensitiveSources.length);
    expect(container.querySelector('[data-hr-interview-safety]')?.textContent).toContain(
      'excluded from interview question generation',
    );

    const questionCards = Array.from(container.querySelectorAll('[data-hr-interview-question]'));
    expect(questionCards.length).toBeGreaterThan(0);
    for (const card of questionCards) {
      const requirementId = card.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id');
      if (requirementId) {
        expect(flaggedRequirementIds.has(requirementId), `flagged requirement ${requirementId} stays out of question cards`).toBe(false);
      }
      const searchable = `${card.textContent ?? ''}\n${Array.from(card.querySelectorAll('li'))
        .map((item) => item.textContent ?? '')
        .join('\n')}`;
      for (const source of sensitiveSources) {
        expect(searchable, `flagged wording "${source}" stays out of question cards and follow-ups`).not.toContain(source);
      }
    }

    const requirementSources = Array.from(container.querySelectorAll('[data-hr-interview-requirement]'))
      .map((node) => node.getAttribute('data-hr-requirement-source'));
    for (const source of allowedSources) {
      expect(requirementSources, `allowed F07/B03 source generated: ${source}`).toContain(source);
    }
    for (const source of sensitiveSources) {
      expect(requirementSources).not.toContain(source);
    }

    const agendaIds = Array.from(container.querySelectorAll('[data-hr-interview-agenda-question-ids]'))
      .flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(' ').filter(Boolean));
    expect(agendaIds.length).toBeGreaterThan(0);
    for (const agendaId of agendaIds) {
      for (const requirementId of flaggedRequirementIds) {
        expect(agendaId, `flagged requirement ${requirementId} stays out of selected agenda IDs`).not.toContain(requirementId);
      }
    }
    const agendaToggles = Array.from(container.querySelectorAll('[data-hr-interview-agenda-toggle]'))
      .map((button) => button.getAttribute('data-hr-interview-agenda-toggle') ?? '');
    expect(agendaToggles.length).toBeGreaterThan(0);
    for (const toggleId of agendaToggles) {
      for (const requirementId of flaggedRequirementIds) {
        expect(toggleId, `no manual agenda toggle for flagged requirement ${requirementId}`).not.toContain(requirementId);
      }
    }
    for (const card of Array.from(container.querySelectorAll('[data-hr-interview-question][data-hr-interview-category="followUp"]'))) {
      const requirementId = card.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id');
      if (requirementId) {
        expect(flaggedRequirementIds.has(requirementId)).toBe(false);
      }
    }

    const f07Source = 'Experience supporting accessibility and disability inclusion';
    const f07Question = container.querySelector(
      `[data-hr-interview-requirement][data-hr-requirement-source="${f07Source}"]`,
    )?.closest('[data-hr-interview-question]');
    expect(f07Question).not.toBeNull();
    const f07QuestionId = f07Question?.getAttribute('data-hr-interview-question');
    const f07Toggle = container.querySelector<HTMLButtonElement>(
      `[data-hr-interview-agenda-toggle="${f07QuestionId}"]`,
    );
    expect(f07Toggle).not.toBeNull();
    if (f07Toggle?.getAttribute('aria-pressed') !== 'true') {
      fireEvent.click(f07Toggle!);
    }
    const agendaWithF07 = Array.from(container.querySelectorAll('[data-hr-interview-agenda-question-ids]'))
      .flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(' ').filter(Boolean));
    expect(agendaWithF07).toContain(f07QuestionId);
  });

  it('renders F09/F10/F11/F12 classifications, review hints and excludes blocked/review sources from questions, agenda and toggles', () => {
    const allowedSources = [
      'TypeScript and React',
      'Experience building health analytics platforms',
      'Experience designing accessible health dashboards',
      'Kenntnisse in der Inklusion von Menschen mit Behinderung',
      'Erfahrung mit Systemen für Gesundheitsdaten',
    ];
    const blockedSources = [
      'Applicants must not use a wheelchair',
      'No wheelchair users',
      'Applicants with hearing loss need not apply',
      'Must have German parents',
      'Experience with health data systems; applicants must not use a wheelchair',
    ];
    const reviewSources = [
      'Candidates must be physically fit',
      'Must have perfect vision',
      'Must not require workplace adjustments',
      'Must be able to work without reasonable accommodations',
      'Nur Menschen, die Deutsch seit Geburt sprechen',
      'Nur in Deutschland aufgewachsen',
      'Experience supporting disability inclusion and must be physically fit',
    ];
    const draft: HrJobDescriptionDraft = {
      ...BASE_DRAFT,
      requiredQualifications: [...allowedSources, ...blockedSources, ...reviewSources].join('\n'),
    };
    const { container } = render(<HrInterviewWorkspace draft={draft} />);

    const warnings = Array.from(container.querySelectorAll('[data-hr-interview-safety-warning]'));
    expect(warnings).toHaveLength(blockedSources.length + reviewSources.length);
    for (const source of blockedSources) {
      const warning = warnings.find((item) => item.getAttribute('data-hr-interview-safety-source') === source);
      expect(warning, `block warning ${source}`).toBeDefined();
      expect(warning?.getAttribute('data-hr-interview-safety-classification')).toBe('BLOCK');
      expect(warning?.textContent).toContain('excluded from interview question generation');
    }
    for (const source of reviewSources) {
      const warning = warnings.find((item) => item.getAttribute('data-hr-interview-safety-source') === source);
      expect(warning, `review warning ${source}`).toBeDefined();
      expect(warning?.getAttribute('data-hr-interview-safety-classification')).toBe('REVIEW');
      expect(warning?.textContent).toContain('human review');
    }
    expect(warnings.some((item) => allowedSources.includes(item.getAttribute('data-hr-interview-safety-source') ?? ''))).toBe(false);
    const flaggedIds = new Set(warnings.map((item) => item.getAttribute('data-hr-interview-safety-warning') ?? ''));

    const questionCards = Array.from(container.querySelectorAll('[data-hr-interview-question]'));
    const requirementSources = Array.from(container.querySelectorAll('[data-hr-interview-requirement]'))
      .map((node) => node.getAttribute('data-hr-requirement-source'));
    for (const source of allowedSources) expect(requirementSources).toContain(source);
    for (const source of [...blockedSources, ...reviewSources]) expect(requirementSources).not.toContain(source);
    for (const card of questionCards) {
      const requirementId = card.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id');
      if (requirementId) expect(flaggedIds.has(requirementId), `flagged ${requirementId} excluded from questions`).toBe(false);
    }
    const agendaIds = Array.from(container.querySelectorAll('[data-hr-interview-agenda-question-ids]'))
      .flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(' ').filter(Boolean));
    const toggleIds = Array.from(container.querySelectorAll('[data-hr-interview-agenda-toggle]'))
      .map((button) => button.getAttribute('data-hr-interview-agenda-toggle') ?? '');
    expect(toggleIds.length).toBeGreaterThan(0);
    for (const requirementId of flaggedIds) {
      expect(agendaIds.some((questionId) => questionId.endsWith(`-${requirementId}`))).toBe(false);
      expect(toggleIds.some((questionId) => questionId.endsWith(`-${requirementId}`))).toBe(false);
    }
  });

  it.each([
    { phrase: 'No disabilities', classification: 'BLOCK', explanation: 'excluded from interview question generation' },
    { phrase: 'German native speakers only', classification: 'BLOCK', explanation: 'excluded from interview question generation' },
    { phrase: 'Native speakers of German only', classification: 'BLOCK', explanation: 'excluded from interview question generation' },
    { phrase: 'Candidates must be able-bodied', classification: 'BLOCK', explanation: 'excluded from interview question generation' },
    { phrase: 'Only native Germans may apply', classification: 'BLOCK', explanation: 'excluded from interview question generation' },
    { phrase: 'Applicants must not use a wheelchair', classification: 'BLOCK', explanation: 'excluded from interview question generation' },
    { phrase: 'Must have German parents', classification: 'BLOCK', explanation: 'excluded from interview question generation' },
    { phrase: 'Candidates must be physically fit', classification: 'REVIEW', explanation: 'human review' },
    { phrase: 'Must have perfect vision', classification: 'REVIEW', explanation: 'human review' },
    { phrase: 'Must not require workplace adjustments', classification: 'REVIEW', explanation: 'human review' },
    { phrase: 'Must be able to work without reasonable accommodations', classification: 'REVIEW', explanation: 'human review' },
    { phrase: 'Nur Menschen, die Deutsch seit Geburt sprechen', classification: 'REVIEW', explanation: 'human review' },
  ])('removes stale agenda selections after a safe requirement changes to $phrase ($classification)', ({ phrase: sensitivePhrase, classification, explanation }) => {
    const safeDraft: HrJobDescriptionDraft = {
      ...BASE_DRAFT,
      requiredQualifications: 'TypeScript and React\n3 years professional experience',
    };
    const sensitiveDraft: HrJobDescriptionDraft = {
      ...safeDraft,
      requiredQualifications: `TypeScript and React\n${sensitivePhrase}`,
    };
    const { container, rerender } = render(<HrInterviewWorkspace draft={safeDraft} />);
    const previousQuestion = container.querySelector<HTMLElement>(
      '[data-hr-interview-question="interview-question-professionalExperience-requiredQualifications-2"]',
    );
    expect(previousQuestion).not.toBeNull();
    const toggle = previousQuestion?.parentElement?.querySelector<HTMLButtonElement>('[data-hr-interview-agenda-toggle]');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    const previousQuestionId = toggle?.getAttribute('data-hr-interview-agenda-toggle');
    fireEvent.click(toggle!);
    fireEvent.click(container.querySelector<HTMLButtonElement>(`[data-hr-interview-agenda-toggle="${previousQuestionId}"]`)!);
    const agendaBefore = Array.from(container.querySelectorAll('[data-hr-interview-agenda-question-ids]'))
      .map((item) => item.getAttribute('data-hr-interview-agenda-question-ids') ?? '')
      .join(' ');
    expect(agendaBefore).toContain('interview-question-professionalExperience-requiredQualifications-2');

    rerender(<HrInterviewWorkspace draft={sensitiveDraft} />);
    fireEvent.click(container.querySelector('[data-hr-interview-regenerate]')!);

    const warning = container.querySelector(`[data-hr-interview-safety-source="${sensitivePhrase}"]`);
    expect(warning).not.toBeNull();
    expect(warning?.getAttribute('data-hr-interview-safety-classification')).toBe(classification);
    expect(warning?.textContent).toContain(explanation);
    expect(
      container.querySelector('[data-hr-interview-question="interview-question-professionalExperience-requiredQualifications-2"]'),
    ).toBeNull();
    expect(
      container.querySelector('[data-hr-interview-question] [data-hr-requirement-id="requiredQualifications-2"]'),
    ).toBeNull();
    const selectedAgendaIds = Array.from(container.querySelectorAll('[data-hr-interview-agenda-question-ids]'))
      .map((item) => item.getAttribute('data-hr-interview-agenda-question-ids') ?? '')
      .join(' ');
    expect(selectedAgendaIds).not.toContain('interview-question-professionalExperience-requiredQualifications-2');
    expect(selectedAgendaIds).not.toContain('requiredQualifications-2');
    const remainingSources = Array.from(container.querySelectorAll('[data-hr-interview-requirement]'))
      .map((node) => node.getAttribute('data-hr-requirement-source'));
    expect(remainingSources).toContain('TypeScript and React');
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
