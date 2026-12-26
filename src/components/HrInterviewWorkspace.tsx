import { useMemo, useState } from 'react';
import { useLang } from '../i18n';
import type { HrJobDescriptionDraft } from '../lib/hrAlphaContracts';
import type {
  HrInterviewAgendaItem,
  HrInterviewPlan,
  HrInterviewQuestionCategory,
} from '../lib/hrExpansionContracts';
import { buildHrInterviewPlan, createHrInterviewExample } from '../lib/hrInterviewAssistant';
import { analyzeHrRequirements } from '../lib/hrRequirementsAnalysis';

const EMPTY_DRAFT: HrJobDescriptionDraft = {
  title: '',
  originalDescription: '',
  responsibilities: '',
  requiredQualifications: '',
  optionalQualifications: '',
  employmentConditions: '',
  benefits: '',
};

const QUESTION_CATEGORIES: readonly HrInterviewQuestionCategory[] = [
  'technical',
  'professionalExperience',
  'competency',
  'followUp',
];

interface Props {
  draft?: HrJobDescriptionDraft;
  onDraftChange?: (draft: HrJobDescriptionDraft) => void;
}

interface AgendaDraftState {
  plan: HrInterviewPlan;
  items: readonly HrInterviewAgendaItem[];
}

export default function HrInterviewWorkspace({
  draft: controlledDraft,
  onDraftChange,
}: Props) {
  const { t } = useLang();
  const [localDraft, setLocalDraft] = useState<HrJobDescriptionDraft>(EMPTY_DRAFT);
  const draft = controlledDraft ?? localDraft;
  const plan = useMemo(() => {
    const requirements = analyzeHrRequirements(draft);
    return buildHrInterviewPlan({ jobDescription: draft, requirements });
  }, [draft]);
  const [agendaDraft, setAgendaDraft] = useState<AgendaDraftState | null>(null);
  const agenda = agendaDraft && agendaDraft.plan === plan
    ? agendaDraft.items
    : plan.agenda;
  const suggestedDurationMinutes = agenda.reduce(
    (total, item) => total + (
      Number.isFinite(item.durationMinutes) ? Math.max(0, item.durationMinutes) : 0
    ),
    0,
  );

  const updateDraft = (updated: HrJobDescriptionDraft) => {
    if (onDraftChange) onDraftChange(updated);
    else setLocalDraft(updated);
  };

  const loadExample = () => {
    const example = createHrInterviewExample();
    updateDraft({ ...example.jobDescription });
  };

  const updateAgendaItem = (
    id: string,
    changes: Partial<Pick<HrInterviewAgendaItem, 'title' | 'durationMinutes'>>,
  ) => {
    setAgendaDraft((current) => {
      const base = current && current.plan === plan ? current.items : plan.agenda;
      const items = base.map((item) => item.id === id ? { ...item, ...changes } : item);
      return { plan, items };
    });
  };

  return (
    <section
      className="hr-alpha-workspace"
      data-hr-interview-workspace
      aria-labelledby="hr-interview-title"
    >
      <h2 id="hr-interview-title" data-dialog-return-focus tabIndex={-1}>
        {t('hrAlpha.interview.title')}
      </h2>
      <p data-hr-interview-local-only>{t('hrAlpha.interview.localOnly')}</p>
      <button type="button" data-hr-interview-load-example onClick={loadExample}>
        {t('hrAlpha.interview.loadExample')}
      </button>

      <section aria-label={t('hrAlpha.interview.objective')} data-hr-interview-objective>
        <h3>{t('hrAlpha.interview.objective')}</h3>
        <p>{plan.objective}</p>
        <p
          data-hr-interview-suggested-duration
          data-hr-interview-minutes={suggestedDurationMinutes}
        >
          {t('hrAlpha.interview.suggestedDuration', { minutes: suggestedDurationMinutes })}
        </p>
      </section>

      <section aria-label={t('hrAlpha.interview.questions')} data-hr-interview-questions>
        <h3>{t('hrAlpha.interview.questions')}</h3>
        {plan.questions.length === 0 ? <p>{t('hrAlpha.interview.noQuestions')}</p> : null}
        {QUESTION_CATEGORIES.map((category) => {
          const questions = plan.questions.filter((question) => question.category === category);
          if (questions.length === 0) return null;
          return (
            <section
              key={category}
              data-hr-interview-question-group={category}
              aria-label={t(`hrAlpha.interview.category.${category}`)}
            >
              <h4>{t(`hrAlpha.interview.category.${category}`)}</h4>
              {questions.map((question) => (
                <article
                  key={question.id}
                  data-hr-interview-question={question.id}
                  data-hr-interview-category={question.category}
                >
                  <p data-hr-interview-question-text>{question.question}</p>
                  {question.requirementId ? (
                    <p
                      data-hr-interview-requirement={question.requirementId}
                      data-hr-requirement-id={question.requirementId}
                      data-hr-requirement-source={question.requirementSourceText ?? ''}
                    >
                      {t('hrAlpha.interview.requirementSource', {
                        requirementId: question.requirementId,
                        sourceText: question.requirementSourceText ?? '',
                      })}
                    </p>
                  ) : null}
                  {question.followUps.length > 0 ? (
                    <div data-hr-interview-follow-ups>
                      <h5>{t('hrAlpha.interview.followUps')}</h5>
                      <ul>
                        {question.followUps.map((followUp, index) => (
                          <li key={`${question.id}-follow-up-${index}`}>{followUp}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </article>
              ))}
            </section>
          );
        })}
      </section>

      <section aria-label={t('hrAlpha.interview.agenda')} data-hr-interview-agenda>
        <h3>{t('hrAlpha.interview.agenda')}</h3>
        {agenda.map((item) => (
          <article key={item.id} data-hr-interview-agenda-item={item.id}>
            <label>
              {t('hrAlpha.interview.agendaTitle')}
              <input
                data-hr-interview-agenda-title-input={item.id}
                value={item.title}
                onChange={(event) => updateAgendaItem(item.id, { title: event.target.value })}
              />
            </label>
            <label>
              {t('hrAlpha.interview.agendaDuration')}
              <input
                type="number"
                min={0}
                step={5}
                data-hr-interview-agenda-duration-input={item.id}
                value={item.durationMinutes}
                onChange={(event) => {
                  const parsed = Number(event.target.value);
                  updateAgendaItem(item.id, {
                    durationMinutes: Number.isFinite(parsed) ? Math.max(0, parsed) : 0,
                  });
                }}
              />
            </label>
            <p
              data-hr-interview-agenda-questions={item.id}
              data-hr-interview-agenda-question-ids={item.questionIds.join(' ')}
            >
              {t('hrAlpha.interview.agendaQuestions', { count: item.questionIds.length })}
            </p>
          </article>
        ))}
      </section>

      <section aria-label={t('hrAlpha.interview.safety')} data-hr-interview-safety>
        <h3>{t('hrAlpha.interview.safety')}</h3>
        {plan.safetyWarnings.length === 0 ? (
          <p data-hr-interview-no-safety-warnings>{t('hrAlpha.interview.noSafetyWarnings')}</p>
        ) : null}
        {plan.safetyWarnings.map((warning) => (
          <article
            key={warning.id}
            data-hr-interview-safety-warning={warning.requirementId}
            data-hr-interview-safety-source={warning.sourceText}
          >
            <p
              data-hr-interview-safety-source-text
              data-hr-requirement-id={warning.requirementId}
            >
              {t('hrAlpha.interview.safetySource', {
                requirementId: warning.requirementId,
                sourceText: warning.sourceText,
              })}
            </p>
            <blockquote>{warning.sourceText}</blockquote>
            <p>{warning.explanation}</p>
          </article>
        ))}
        <p data-hr-interview-safety-excluded>{t('hrAlpha.interview.safetyExcluded')}</p>
      </section>
    </section>
  );
}
