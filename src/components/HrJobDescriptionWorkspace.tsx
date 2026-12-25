import { useMemo, useState } from 'react';
import { useLang } from '../i18n';
import type { HrJobDescriptionDraft, HrJobDescriptionField } from '../lib/hrAlphaContracts';
import { analyzeHrJobDescription } from '../lib/hrJobDescriptionAnalysis';

const EMPTY_DRAFT: HrJobDescriptionDraft = {
  title: '', originalDescription: '', responsibilities: '', requiredQualifications: '',
  optionalQualifications: '', employmentConditions: '', benefits: '',
};

const FIELD_KEYS: readonly { field: HrJobDescriptionField; key: string }[] = [
  { field: 'originalDescription', key: 'original' },
  { field: 'responsibilities', key: 'responsibilities' },
  { field: 'requiredQualifications', key: 'required' },
  { field: 'optionalQualifications', key: 'optional' },
  { field: 'employmentConditions', key: 'conditions' },
  { field: 'benefits', key: 'benefits' },
];

const HrJobDescriptionWorkspace = () => {
  const { t } = useLang();
  const [draft, setDraft] = useState<HrJobDescriptionDraft>(EMPTY_DRAFT);
  const [pending, setPending] = useState<{ field: HrJobDescriptionField; value: string } | null>(null);
  const assessment = useMemo(() => analyzeHrJobDescription(draft), [draft]);
  const update = (field: keyof HrJobDescriptionDraft, value: string) => setDraft((current) => ({ ...current, [field]: value }));

  return (
    <section aria-labelledby="hr-job-workspace-title">
      <h2 id="hr-job-workspace-title">{t('hrAlpha.job.title')}</h2>
      <p>{t('hrAlpha.job.localOnly')}</p>
      <label>{t('hrAlpha.job.field.title')}
        <input value={draft.title} onChange={(event) => update('title', event.target.value)} />
      </label>
      {FIELD_KEYS.map(({ field, key }) => (
        <label key={field}>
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
            <p>{suggestion.explanation}</p>
            {suggestion.sourceText ? <blockquote>{suggestion.sourceText}</blockquote> : null}
            {suggestion.kind === 'ambiguous-wording' ? (
              <button type="button" onClick={() => setPending({ field: suggestion.field, value: suggestion.sourceText })}>
                {t('hrAlpha.job.stageSuggestion')}
              </button>
            ) : null}
          </article>
        ))}
      </section>
      <section aria-label={t('hrAlpha.job.preview')}>
        <h3>{t('hrAlpha.job.preview')}</h3>
        <h4>{draft.title}</h4>
        {FIELD_KEYS.map(({ field, key }) => <div key={field}><h5>{t(`hrAlpha.job.field.${key}`)}</h5><p>{draft[field]}</p></div>)}
      </section>
      {pending ? (
        <div role="dialog" aria-modal="true" aria-labelledby="hr-job-confirm-title">
          <h3 id="hr-job-confirm-title">{t('hrAlpha.job.confirmTitle')}</h3>
          <p>{t('hrAlpha.job.confirmBody', { text: pending.value })}</p>
          <button type="button" onClick={() => { update(pending.field, draft[pending.field].replace(pending.value, '')); setPending(null); }}>{t('hrAlpha.job.confirmApply')}</button>
          <button type="button" onClick={() => setPending(null)}>{t('hrAlpha.job.cancel')}</button>
        </div>
      ) : null}
    </section>
  );
};

export default HrJobDescriptionWorkspace;
