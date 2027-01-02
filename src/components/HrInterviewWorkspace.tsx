import { useEffect, useMemo, useState } from 'react';
import { useLang } from '../i18n';
import type { HrJobDescriptionDraft } from '../lib/hrAlphaContracts';
import type {
  HrInterviewAgendaItem,
  HrInterviewQuestionCategory,
} from '../lib/hrExpansionContracts';
import { buildHrInterviewPlan, createHrInterviewExample } from '../lib/hrInterviewAssistant';
import { analyzeHrRequirements } from '../lib/hrRequirementsAnalysis';
import type { HrInterviewWorkspaceSnapshot } from '../lib/hrWorkspaceData';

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
  onSnapshotChange?: (snapshot: HrInterviewWorkspaceSnapshot) => void;
  onDatasetsReset?: (datasetIds: string[]) => void;
}

export default function HrInterviewWorkspace({
  draft: controlledDraft,
  onDraftChange,
  onSnapshotChange,
  onDatasetsReset,
}: Props) {
  const { t, lang } = useLang();
  const [localDraft, setLocalDraft] = useState<HrJobDescriptionDraft>(EMPTY_DRAFT);
  const draft = controlledDraft ?? localDraft;
  const draftStateKey = JSON.stringify(draft) === JSON.stringify(EMPTY_DRAFT)
    ? 'hrUx.draft.unchanged'
    : 'hrUx.draft.edited';
  const [planGeneration, setPlanGeneration] = useState(0);
  const plan = useMemo(() => {
    const requirements = analyzeHrRequirements(draft);
    return buildHrInterviewPlan({ jobDescription: draft, requirements }, lang);
  }, [draft, lang, planGeneration]);
  const [agendaOverrides, setAgendaOverrides] = useState<Record<string, Partial<Pick<HrInterviewAgendaItem, 'title' | 'durationMinutes'>>>>({});
  const [agendaSelections, setAgendaSelections] = useState<Record<string, string[]>>({});
  const [agendaOrder, setAgendaOrder] = useState<string[]>([]);
  const [interviewMode, setInterviewMode] = useState<'short' | 'initial' | 'standard' | 'technical' | 'individual' | 'pool'>('standard');
  const [individualMinutes, setIndividualMinutes] = useState(45);
  const defaultQuestionIds = (item: HrInterviewAgendaItem): string[] => item.questionIds.slice(0, 1);
  const agenda = useMemo(() => plan.agenda.map((item) => {
    // Keep selections only when the current safety-screened plan still exposes
    // that question. A source edit can make a previously selected requirement
    // ineligible; stale IDs must not leak into the operational agenda.
    const currentlyEligibleQuestionIds = new Set(item.questionIds);
    const questionIds = (agendaSelections[item.id] ?? defaultQuestionIds(item))
      .filter((id) => currentlyEligibleQuestionIds.has(id));
    const defaultDuration = item.questionIds.length === 0
      ? item.durationMinutes
      : questionIds.length * (item.id.endsWith('followUp') ? 5 : 10);
    return { ...item, questionIds, durationMinutes: agendaOverrides[item.id]?.durationMinutes ?? defaultDuration, ...agendaOverrides[item.id] };
  }).sort((left, right) => {
    if (agendaOrder.length === 0) return 0;
    const leftIndex = agendaOrder.indexOf(left.id);
    const rightIndex = agendaOrder.indexOf(right.id);
    return (leftIndex < 0 ? plan.agenda.findIndex((item) => item.id === left.id) : leftIndex)
      - (rightIndex < 0 ? plan.agenda.findIndex((item) => item.id === right.id) : rightIndex);
  }), [agendaOverrides, agendaOrder, agendaSelections, plan]);
  const suggestedDurationMinutes = agenda.reduce(
    (total, item) => total + (
      Number.isFinite(item.durationMinutes) ? Math.max(0, item.durationMinutes) : 0
    ),
    0,
  );
  const modeTargetMinutes = interviewMode === 'short' ? 15
    : interviewMode === 'initial' ? 30
      : interviewMode === 'standard' ? 45
        : interviewMode === 'technical' ? 60
          : interviewMode === 'individual' ? individualMinutes : null;
  const durationConflict = modeTargetMinutes !== null && suggestedDurationMinutes > modeTargetMinutes;
  const agendaEdited = Object.keys(agendaOverrides).length > 0
    || Object.keys(agendaSelections).length > 0
    || agendaOrder.length > 0
    || interviewMode !== 'standard'
    || individualMinutes !== 45;

  useEffect(() => {
    onSnapshotChange?.({ plan, agenda, mode: interviewMode, suggestedDurationMinutes, edited: agendaEdited });
  }, [agenda, agendaEdited, interviewMode, onSnapshotChange, plan, suggestedDurationMinutes]);

  const updateDraft = (updated: HrJobDescriptionDraft) => {
    if (onDraftChange) onDraftChange(updated);
    else setLocalDraft(updated);
  };

  const loadExample = () => {
    const example = createHrInterviewExample(lang);
    updateDraft({ ...example.jobDescription });
    setAgendaOverrides({});
    setAgendaSelections({});
    setAgendaOrder([]);
    onDatasetsReset?.([
      'hr-job-description-current',
      'hr-requirements-current',
      'hr-new-work-current',
      'hr-interview-current',
    ]);
  };

  const updateAgendaItem = (
    id: string,
    changes: Partial<Pick<HrInterviewAgendaItem, 'title' | 'durationMinutes'>>,
  ) => {
    setAgendaOverrides((current) => ({ ...current, [id]: { ...current[id], ...changes } }));
  };

  const toggleAgendaQuestion = (questionId: string, agendaId: string) => {
    const agendaItem = plan.agenda.find((item) => item.id === agendaId);
    if (!agendaItem) return;
    const eligibleIds = new Set(agendaItem.questionIds);
    const currentIds = (agendaSelections[agendaId] ?? defaultQuestionIds(agendaItem))
      .filter((id) => eligibleIds.has(id));
    setAgendaSelections((current) => ({
      ...current,
      [agendaId]: currentIds.includes(questionId)
        ? currentIds.filter((id) => id !== questionId)
        : [...currentIds, questionId],
    }));
  };

  const moveAgendaItem = (id: string, offset: -1 | 1) => {
    const ids = agenda.map((item) => item.id);
    const from = ids.indexOf(id);
    const to = from + offset;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    setAgendaOrder(ids);
  };

  const moveAgendaQuestion = (agendaId: string, questionId: string, offset: -1 | 1) => {
    const item = plan.agenda.find((candidate) => candidate.id === agendaId);
    if (!item) return;
    const eligibleIds = new Set(item.questionIds);
    const ids = [...(agendaSelections[agendaId] ?? defaultQuestionIds(item))]
      .filter((id) => eligibleIds.has(id));
    const from = ids.indexOf(questionId);
    const to = from + offset;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    setAgendaSelections((current) => ({ ...current, [agendaId]: ids }));
  };

  const resetAgenda = () => {
    setAgendaOverrides({});
    setAgendaSelections({});
    setAgendaOrder([]);
    onDatasetsReset?.(['hr-interview-current']);
  };

  const selectedQuestionIdsFor = (category: HrInterviewQuestionCategory): string[] => {
    const agendaId = `interview-agenda-${category}`;
    const item = plan.agenda.find((candidate) => candidate.id === agendaId);
    return agendaSelections[agendaId] ?? (item ? defaultQuestionIds(item) : []);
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
      <p data-hr-ux-draft-lifetime>{t('hrUx.draft.inMemoryLifetime')}</p>
      <p data-hr-ux-draft-state={draftStateKey.endsWith('edited') ? 'edited' : 'unchanged'}>{t(draftStateKey)}</p>
      <button type="button" data-hr-interview-load-example onClick={loadExample}>
        {t('hrAlpha.interview.loadExample')}
      </button>
      <button type="button" data-hr-interview-regenerate onClick={() => setPlanGeneration((current) => current + 1)}>
        {t('hrUx.interview.regenerate')}
      </button>

      <section id="hr-search-interview-objective" aria-label={t('hrAlpha.interview.objective')} data-hr-interview-objective>
        <h3>{t('hrAlpha.interview.objective')}</h3>
        <p>{plan.objective}</p>
        <label>{t('hrUx.interview.mode')}
          <select data-hr-interview-mode value={interviewMode} onChange={(event) => setInterviewMode(event.target.value as typeof interviewMode)}>
            {(['short', 'initial', 'standard', 'technical', 'individual', 'pool'] as const).map((mode) => (
              <option key={mode} value={mode}>{t(`hrUx.interview.mode.${mode}`)}</option>
            ))}
          </select>
        </label>
        {interviewMode === 'individual' ? <label>{t('hrUx.interview.individualMinutes')}
          <input type="number" min={5} step={5} data-hr-interview-individual-minutes value={individualMinutes} onChange={(event) => setIndividualMinutes(Math.max(5, Number(event.target.value) || 5))} />
        </label> : null}
        <p data-hr-interview-mode-target={modeTargetMinutes ?? 'unbounded'}>
          {modeTargetMinutes === null ? t('hrUx.interview.unboundedPool') : t('hrUx.interview.modeTarget', { minutes: modeTargetMinutes })}
        </p>
        <p
          data-hr-interview-suggested-duration
          data-hr-interview-minutes={suggestedDurationMinutes}
          data-hr-interview-duration-conflict={durationConflict}
        >
          {t('hrAlpha.interview.suggestedDuration', { minutes: suggestedDurationMinutes })}
          {durationConflict ? ` — ${t('hrUx.interview.durationConflict')}` : ''}
        </p>
      </section>

      <section aria-label={t('hrAlpha.interview.questions')} data-hr-interview-questions>
        <h3>{t('hrAlpha.interview.questions')}</h3>
        {plan.questions.length === 0 ? <p>{t('hrAlpha.interview.noQuestions')}</p> : null}
        {QUESTION_CATEGORIES.map((category) => {
          const questions = plan.questions.filter((question) => question.category === category);
          if (questions.length === 0) return null;
          return (
            <details
              className="hr-ux-disclosure hr-ux-interview-question-group"
              key={category}
              data-hr-interview-question-group={category}
              aria-label={t(`hrAlpha.interview.category.${category}`)}
              open={category === 'technical'}
            >
              <summary>
                <strong>{t(`hrAlpha.interview.category.${category}`)}</strong>
                <span>{questions.length}</span>
              </summary>
              {questions.map((question) => (
                <article key={question.id} className="hr-ux-interview-question-card">
                  <details
                    className="hr-ux-disclosure hr-ux-interview-question"
                    id={`hr-search-interview-question-${question.id}`}
                    data-hr-interview-question={question.id}
                    data-hr-interview-category={question.category}
                  >
                    <summary id={`hr-search-interview-summary-${question.id}`}><span data-hr-interview-question-text>{question.question}</span></summary>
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
                  </details>
                  <button
                    type="button"
                    data-hr-interview-agenda-toggle={question.id}
                    aria-pressed={selectedQuestionIdsFor(question.category).includes(question.id)}
                    onClick={() => toggleAgendaQuestion(question.id, `interview-agenda-${question.category}`)}
                  >
                    {t(selectedQuestionIdsFor(question.category).includes(question.id) ? 'hrUx.interview.removeFromAgenda' : 'hrUx.interview.addToAgenda')}
                  </button>
                </article>
              ))}
            </details>
          );
        })}
      </section>

      <section aria-label={t('hrAlpha.interview.agenda')} data-hr-interview-agenda>
        <h3>{t('hrAlpha.interview.agenda')}</h3>
        <button type="button" data-hr-interview-agenda-reset onClick={resetAgenda}>{t('hrUx.interview.resetAgenda')}</button>
        {agenda.map((item) => (
          <article key={item.id} id={`hr-search-interview-agenda-${item.id}`} data-hr-interview-agenda-item={item.id}>
            <button type="button" data-hr-interview-agenda-move="up" disabled={agenda[0]?.id === item.id} onClick={() => moveAgendaItem(item.id, -1)}>{t('hrUx.interview.moveUp')}</button>
            <button type="button" data-hr-interview-agenda-move="down" disabled={agenda.at(-1)?.id === item.id} onClick={() => moveAgendaItem(item.id, 1)}>{t('hrUx.interview.moveDown')}</button>
            <label>
              {t('hrAlpha.interview.agendaTitle')}
              <input
                id={`hr-search-interview-agenda-title-${item.id}`}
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
            <ol data-hr-interview-agenda-question-list>
              {item.questionIds.map((questionId) => {
                const question = plan.questions.find((candidate) => candidate.id === questionId);
                if (!question) return null;
                return <li key={questionId} data-hr-interview-agenda-question={questionId}>
                  <span>{question.question}</span>
                  <button type="button" data-hr-interview-agenda-question-move="up" disabled={item.questionIds[0] === questionId} onClick={() => moveAgendaQuestion(item.id, questionId, -1)}>{t('hrUx.interview.moveUp')}</button>
                  <button type="button" data-hr-interview-agenda-question-move="down" disabled={item.questionIds.at(-1) === questionId} onClick={() => moveAgendaQuestion(item.id, questionId, 1)}>{t('hrUx.interview.moveDown')}</button>
                </li>;
              })}
            </ol>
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
            id={`hr-search-interview-safety-${warning.requirementId}`}
            tabIndex={-1}
            data-hr-interview-safety-warning={warning.requirementId}
            data-hr-interview-safety-source={warning.sourceText}
            data-hr-interview-safety-classification={warning.classification}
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
