import { useRef, useState } from 'react';
import { useLang } from '../i18n';
import type { HrJobDescriptionDraft, HrRequirementCategory, HrRequirementImportance } from '../lib/hrAlphaContracts';
import { analyzeHrRequirements, applyHrRequirementCorrection, updateHrRequirement, type HrRequirementCorrection } from '../lib/hrRequirementsAnalysis';
import { useAccessibleDialog } from '../lib/useAccessibleDialog';

const EMPTY_DRAFT: HrJobDescriptionDraft = { title: '', originalDescription: '', responsibilities: '', requiredQualifications: '', optionalQualifications: '', employmentConditions: '', benefits: '' };
const CATEGORIES: readonly HrRequirementCategory[] = ['technicalCompetency', 'professionalExperience', 'education', 'socialCompetency', 'other'];
const IMPORTANCE: readonly HrRequirementImportance[] = ['mandatory', 'optional'];

interface Props {
  draft?: HrJobDescriptionDraft;
  onDraftChange?: (draft: HrJobDescriptionDraft) => void;
}

export default function HrRequirementsWorkspace({ draft: controlledDraft, onDraftChange }: Props) {
  const { t } = useLang();
  const [localDraft, setLocalDraft] = useState(EMPTY_DRAFT);
  const draft = controlledDraft ?? localDraft;
  const [analysis, setAnalysis] = useState(() => analyzeHrRequirements(EMPTY_DRAFT));
  const [analysedDraftKey, setAnalysedDraftKey] = useState('');
  const [pending, setPending] = useState<{
    issueId: string;
    correction: HrRequirementCorrection;
  } | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(dialogRef, pending !== null, () => setPending(null));
  const currentDraftKey = JSON.stringify(draft);
  const analysisState = analysedDraftKey === currentDraftKey ? 'current' : analysedDraftKey ? 'stale' : 'notRun';
  const runAnalysis = () => {
    setAnalysis(analyzeHrRequirements(draft));
    setAnalysedDraftKey(currentDraftKey);
  };
  const edit = (id: string, changes: Parameters<typeof updateHrRequirement>[2]) => setAnalysis((current) => updateHrRequirement(current, id, changes));
  const updateDraft = (updated: HrJobDescriptionDraft) => {
    if (onDraftChange) onDraftChange(updated);
    else setLocalDraft(updated);
  };
  const confirmCorrection = () => {
    if (!pending) return;
    setAnalysis((current) => applyHrRequirementCorrection(current, pending.issueId, pending.correction));
    setPending(null);
  };

  return <section className="hr-alpha-workspace" data-dialog-scope aria-labelledby="hr-requirements-title">
    <h2 id="hr-requirements-title" data-dialog-return-focus tabIndex={-1}>{t('hrAlpha.requirements.title')}</h2>
    <p>{t('hrAlpha.requirements.localOnly')}</p>
    <p data-hr-ux-draft-lifetime>{t('hrUx.draft.inMemoryLifetime')}</p>
    <details className="hr-ux-disclosure" open data-hr-requirement-editor>
      <summary>{t('hrUx.requirements.sourceEditor')}</summary>
      <label data-hr-requirement-input="required">{t('hrAlpha.requirements.requiredInput')}<textarea value={draft.requiredQualifications} onChange={(event) => updateDraft({ ...draft, requiredQualifications: event.target.value })} /></label>
      <label data-hr-requirement-input="optional">{t('hrAlpha.requirements.optionalInput')}<textarea value={draft.optionalQualifications} onChange={(event) => updateDraft({ ...draft, optionalQualifications: event.target.value })} /></label>
      <button type="button" onClick={runAnalysis}>{t('hrAlpha.requirements.analyze')}</button>
    </details>
    <section aria-label={t('hrAlpha.requirements.results')} data-hr-requirements-analysis-state={analysisState}>
    <h3>{t('hrAlpha.requirements.results')}</h3>
    <p data-hr-ux-analysis-state>{t(`hrUx.analysis.${analysisState}`)}</p>
    {analysis.requirements.map((item) => <article key={item.id}>
      <label>{t('hrAlpha.requirements.text')}<input value={item.text} onChange={(event) => edit(item.id, { text: event.target.value })} /></label>
      <label>{t('hrAlpha.requirements.category')}<select value={item.category} onChange={(event) => edit(item.id, { category: event.target.value as HrRequirementCategory })}>{CATEGORIES.map((category) => <option key={category} value={category}>{t(`hrAlpha.requirements.category.${category}`)}</option>)}</select></label>
      <label>{t('hrAlpha.requirements.importance')}<select value={item.importance} onChange={(event) => edit(item.id, { importance: event.target.value as HrRequirementImportance })}>{IMPORTANCE.map((importance) => <option key={importance} value={importance}>{t(`hrAlpha.requirements.importance.${importance}`)}</option>)}</select></label>
      <p>{t('hrAlpha.requirements.source', { field: t(`hrAlpha.requirements.sourceField.${item.sourceField}`), text: item.sourceText })}</p>
      <p>{t('hrAlpha.requirements.originalText', { text: item.originalText })}</p>
    </article>)}
    <h3>{t('hrAlpha.requirements.issues')}</h3>
    {analysis.issues.map((issue) => <article key={issue.id}>
      <p>{t(`hrAlpha.requirements.issueExplain.${issue.kind}`)}</p>
      <blockquote>{issue.sourceText}</blockquote>
      <p>{t(`hrAlpha.requirements.correctionSuggestion.${issue.kind}`)}</p>
      {issue.kind === 'duplicate' ? (
        <button type="button" onClick={() => setPending({
          issueId: issue.id,
          correction: { kind: 'removeDuplicate', requirementId: issue.affectedRequirementIds.at(-1)! },
        })}>{t('hrAlpha.requirements.removeDuplicate')}</button>
      ) : issue.kind === 'ambiguous' ? (
        <button type="button" onClick={() => setPending({
          issueId: issue.id,
          correction: { kind: 'replaceText', requirementId: issue.affectedRequirementIds[0], replacementText: '' },
        })}>{t('hrAlpha.requirements.stageCorrection')}</button>
      ) : null}
    </article>)}
    {pending ? <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="hr-requirements-confirm-title" tabIndex={-1}>
      <h3 id="hr-requirements-confirm-title">{t('hrAlpha.requirements.confirmTitle')}</h3>
      {pending.correction.kind === 'removeDuplicate' ? (
        <>
          <p>{t('hrAlpha.requirements.confirmRemoveDuplicate')}</p>
          {(() => {
            const target = analysis.requirements.find(({ id }) => id === pending.correction.requirementId);
            return target ? <blockquote>{t('hrAlpha.requirements.confirmTarget', {
              field: t(`hrAlpha.requirements.sourceField.${target.sourceField}`),
              importance: t(`hrAlpha.requirements.importance.${target.importance}`),
              text: target.text,
            })}</blockquote> : null;
          })()}
          <button type="button" data-dialog-initial-focus onClick={confirmCorrection}>{t('hrAlpha.requirements.confirmRemove')}</button>
        </>
      ) : (
        <>
          <p>{t('hrAlpha.requirements.confirmReplace', { text: analysis.requirements.find(({ id }) => id === pending.correction.requirementId)?.text ?? '' })}</p>
          <label>{t('hrAlpha.requirements.proposedText')}
            <textarea
              data-dialog-initial-focus
              value={pending.correction.replacementText}
              onChange={(event) => {
                const correction = pending.correction;
                if (correction.kind !== 'replaceText') return;
                setPending({
                  issueId: pending.issueId,
                  correction: {
                    kind: 'replaceText',
                    requirementId: correction.requirementId,
                    replacementText: event.target.value,
                  },
                });
              }}
            />
          </label>
          <button type="button" disabled={!pending.correction.replacementText.trim()} onClick={confirmCorrection}>{t('hrAlpha.requirements.confirmApply')}</button>
        </>
      )}
      <button type="button" onClick={() => setPending(null)}>{t('hrAlpha.requirements.cancel')}</button>
    </div> : null}
    <p>{t('hrAlpha.requirements.draftUnchanged')}</p>
    </section>
  </section>;
}
