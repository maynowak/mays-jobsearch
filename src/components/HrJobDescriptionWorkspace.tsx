import { useMemo, useRef, useState } from 'react';
import { useLang } from '../i18n';
import type { HrJobDescriptionDraft, HrJobDescriptionField } from '../lib/hrAlphaContracts';
import { analyzeHrJobDescription } from '../lib/hrJobDescriptionAnalysis';
import { useAccessibleDialog } from '../lib/useAccessibleDialog';
import HrWorkIntelligencePanel from './HrWorkIntelligencePanel';

const EMPTY_DRAFT: HrJobDescriptionDraft = {
  title: '', originalDescription: '', responsibilities: '', requiredQualifications: '',
  optionalQualifications: '', employmentConditions: '', benefits: '',
};

interface Props {
  draft?: HrJobDescriptionDraft;
  onDraftChange?: (draft: HrJobDescriptionDraft) => void;
}

const FIELD_KEYS: readonly { field: HrJobDescriptionField; key: string }[] = [
  { field: 'originalDescription', key: 'original' },
  { field: 'responsibilities', key: 'responsibilities' },
  { field: 'requiredQualifications', key: 'required' },
  { field: 'optionalQualifications', key: 'optional' },
  { field: 'employmentConditions', key: 'conditions' },
  { field: 'benefits', key: 'benefits' },
];

const HrJobDescriptionWorkspace = ({ draft: controlledDraft, onDraftChange }: Props) => {
  const { t } = useLang();
  const [localDraft, setLocalDraft] = useState<HrJobDescriptionDraft>(EMPTY_DRAFT);
  const draft = controlledDraft ?? localDraft;
  const [pending, setPending] = useState<{
    field: HrJobDescriptionField;
    source: string;
    proposed: string;
  } | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(dialogRef, pending !== null, () => setPending(null));
  const assessment = useMemo(() => analyzeHrJobDescription(draft), [draft]);
  const update = (field: keyof HrJobDescriptionDraft, value: string) => {
    const updated = { ...draft, [field]: value };
    if (onDraftChange) onDraftChange(updated);
    else setLocalDraft(updated);
  };
  const applyPendingReplacement = () => {
    if (!pending || !pending.proposed.trim()) return;
    const currentText = draft[pending.field];
    if (!currentText.includes(pending.source)) {
      setPending(null);
      return;
    }
    update(pending.field, currentText.replace(pending.source, pending.proposed.trim()));
    setPending(null);
  };

  return (
    <section className="hr-alpha-workspace" data-dialog-scope aria-labelledby="hr-job-workspace-title">
      <h2 id="hr-job-workspace-title" data-dialog-return-focus tabIndex={-1}>{t('hrAlpha.job.title')}</h2>
      <p>{t('hrAlpha.job.localOnly')}</p>
      <label>{t('hrAlpha.job.field.title')}
        <input value={draft.title} onChange={(event) => update('title', event.target.value)} />
      </label>
      {FIELD_KEYS.map(({ field, key }) => (
        <label key={field} data-hr-job-field={field}>
          {t(`hrAlpha.job.field.${key}`)}
          <textarea value={draft[field]} onChange={(event) => update(field, event.target.value)} />
        </label>
      ))}
      <section aria-label={t('hrAlpha.job.analysis')}>
        <h3>{t('hrAlpha.job.analysis')}</h3>
        <p>{t('hrAlpha.job.completeness', { percent: assessment.completenessPercent })}</p>
        {assessment.missingFields.map((field) => <p key={field}>{t('hrAlpha.job.missing', { field: t(`hrAlpha.job.field.${FIELD_KEYS.find((item) => item.field === field)?.key ?? 'original'}`) })}</p>)}
        {assessment.suggestions.map((suggestion) => (
          <article key={suggestion.id}>
            <p>{t(`hrAlpha.job.suggestion.${suggestion.kind}`, {
              field: t(`hrAlpha.job.field.${FIELD_KEYS.find((item) => item.field === suggestion.field)?.key ?? 'original'}`),
              phrase: suggestion.sourceText,
            })}</p>
            {suggestion.sourceText ? <blockquote>{suggestion.sourceText}</blockquote> : null}
            {suggestion.kind === 'ambiguous-wording' ? (
              <button type="button" onClick={() => setPending({ field: suggestion.field, source: suggestion.sourceText, proposed: '' })}>
                {t('hrAlpha.job.stageSuggestion')}
              </button>
            ) : null}
          </article>
        ))}
      </section>
      <section className="hr-alpha-workspace__preview" aria-label={t('hrAlpha.job.preview')}>
        <h3>{t('hrAlpha.job.preview')}</h3>
        <h4>{draft.title}</h4>
        {FIELD_KEYS.map(({ field, key }) => (
          <label key={field}>
            {t('hrAlpha.job.previewField', { field: t(`hrAlpha.job.field.${key}`) })}
            <textarea value={draft[field]} onChange={(event) => update(field, event.target.value)} />
          </label>
        ))}
      </section>
      <HrWorkIntelligencePanel
        draft={draft}
        onDraftChange={(updated) => {
          if (onDraftChange) onDraftChange(updated);
          else setLocalDraft(updated);
        }}
      />
      {pending ? (
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="hr-job-confirm-title" tabIndex={-1}>
          <h3 id="hr-job-confirm-title">{t('hrAlpha.job.confirmTitle')}</h3>
          <p>{t('hrAlpha.job.confirmBody', { text: pending.source })}</p>
          <label>{t('hrAlpha.job.proposedReplacement')}
            <textarea
              data-dialog-initial-focus
              value={pending.proposed}
              onChange={(event) => setPending({ ...pending, proposed: event.target.value })}
            />
          </label>
          <button type="button" disabled={!pending.proposed.trim()} onClick={applyPendingReplacement}>{t('hrAlpha.job.confirmApply')}</button>
          <button type="button" onClick={() => setPending(null)}>{t('hrAlpha.job.cancel')}</button>
        </div>
      ) : null}
    </section>
  );
};

export default HrJobDescriptionWorkspace;
