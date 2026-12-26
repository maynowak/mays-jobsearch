import { useState } from 'react';
import { useLang } from '../i18n';
import type { HrJobDescriptionDraft, HrRequirementCategory, HrRequirementImportance } from '../lib/hrAlphaContracts';
import { analyzeHrRequirements, applyHrRequirementCorrection, updateHrRequirement } from '../lib/hrRequirementsAnalysis';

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
  const [pendingIssue, setPendingIssue] = useState<string | null>(null);
  const runAnalysis = () => setAnalysis(analyzeHrRequirements(draft));
  const edit = (id: string, changes: Parameters<typeof updateHrRequirement>[2]) => setAnalysis((current) => updateHrRequirement(current, id, changes));
  const updateDraft = (updated: HrJobDescriptionDraft) => {
    if (onDraftChange) onDraftChange(updated);
    else setLocalDraft(updated);
  };

  return <section aria-labelledby="hr-requirements-title">
    <h2 id="hr-requirements-title">{t('hrAlpha.requirements.title')}</h2>
    <p>{t('hrAlpha.requirements.localOnly')}</p>
    <label data-hr-requirement-input="required">{t('hrAlpha.requirements.requiredInput')}<textarea value={draft.requiredQualifications} onChange={(event) => updateDraft({ ...draft, requiredQualifications: event.target.value })} /></label>
    <label data-hr-requirement-input="optional">{t('hrAlpha.requirements.optionalInput')}<textarea value={draft.optionalQualifications} onChange={(event) => updateDraft({ ...draft, optionalQualifications: event.target.value })} /></label>
    <button type="button" onClick={runAnalysis}>{t('hrAlpha.requirements.analyze')}</button>
    <h3>{t('hrAlpha.requirements.results')}</h3>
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
      <button type="button" onClick={() => setPendingIssue(issue.id)}>{t('hrAlpha.requirements.stageCorrection')}</button>
    </article>)}
    {pendingIssue ? <div role="dialog" aria-modal="true" aria-labelledby="hr-requirements-confirm-title">
      <h3 id="hr-requirements-confirm-title">{t('hrAlpha.requirements.confirmTitle')}</h3>
      <p>{t('hrAlpha.requirements.confirmBody')}</p>
      <button type="button" onClick={() => { setAnalysis((current) => applyHrRequirementCorrection(current, pendingIssue, true)); setPendingIssue(null); }}>{t('hrAlpha.requirements.confirmApply')}</button>
      <button type="button" onClick={() => setPendingIssue(null)}>{t('hrAlpha.requirements.cancel')}</button>
    </div> : null}
    <p>{t('hrAlpha.requirements.draftUnchanged')}</p>
  </section>;
}
