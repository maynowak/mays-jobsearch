import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '../i18n';
import type { HrJobDescriptionDraft } from '../lib/hrAlphaContracts';
import type { HrWorkDimensionFinding } from '../lib/hrExpansionContracts';
import type { HrSearchNavigationRequest } from '../lib/hrSearchIndex';
import { analyzeHrWorkDimensions } from '../lib/hrWorkIntelligence';
import { useAccessibleDialog } from '../lib/useAccessibleDialog';

const EMPTY_DRAFT: HrJobDescriptionDraft = {
  title: '',
  originalDescription: '',
  responsibilities: '',
  requiredQualifications: '',
  optionalQualifications: '',
  employmentConditions: '',
  benefits: '',
};

type EditableField = Exclude<keyof HrJobDescriptionDraft, 'title' | 'originalDescription'>;
type WorkStatusFilter = 'all' | HrJobWorkStatus;

type HrJobWorkStatus = HrWorkDimensionFinding['status'];

const TARGET_FIELD: Record<HrWorkDimensionFinding['dimension'], EditableField> = {
  workingTime: 'employmentConditions',
  remoteHybrid: 'employmentConditions',
  flexibility: 'employmentConditions',
  professionalDevelopment: 'benefits',
  benefits: 'benefits',
  roleTransparency: 'responsibilities',
  responsibilityAutonomy: 'responsibilities',
  collaborationCulture: 'responsibilities',
};

const FIELD_KEY: Record<EditableField, string> = {
  responsibilities: 'responsibilities',
  requiredQualifications: 'required',
  optionalQualifications: 'optional',
  employmentConditions: 'conditions',
  benefits: 'benefits',
};

interface Props {
  draft?: HrJobDescriptionDraft;
  onDraftChange?: (draft: HrJobDescriptionDraft) => void;
  searchNavigationRequest?: HrSearchNavigationRequest | null;
}

const HrWorkIntelligencePanel = ({ draft: controlledDraft, onDraftChange, searchNavigationRequest }: Props) => {
  const { t } = useLang();
  const [localDraft, setLocalDraft] = useState<HrJobDescriptionDraft>(EMPTY_DRAFT);
  const draft = controlledDraft ?? localDraft;
  const findings = useMemo(() => analyzeHrWorkDimensions(draft), [draft]);
  const [pending, setPending] = useState<{
    finding: HrWorkDimensionFinding;
    proposed: string;
    suggestionSelected?: boolean;
  } | null>(null);
  const [statusFilter, setStatusFilter] = useState<WorkStatusFilter>('all');
  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(dialogRef, pending !== null, () => setPending(null));

  useEffect(() => {
    if (searchNavigationRequest?.result.area === 'newWork') setStatusFilter('all');
  }, [searchNavigationRequest]);

  const targetField = pending ? TARGET_FIELD[pending.finding.dimension] : null;
  const targetFieldLabel = targetField
    ? t(`hrAlpha.job.field.${FIELD_KEY[targetField]}`)
    : '';
  const proposedText = pending?.proposed.trim() ?? '';
  const pendingSuggestion = pending
    ? t(`hr03.work.suggestion.${pending.finding.status}`, {
      dimension: t(`hrAlpha.work.dimension.${pending.finding.dimension}`),
    })
    : '';
  const canApply = pending !== null
    && targetField !== null
    && proposedText.length > 0
    && (proposedText !== pendingSuggestion.trim() || pending.suggestionSelected === true);
  const visibleFindings = statusFilter === 'all'
    ? findings
    : findings.filter((finding) => finding.status === statusFilter);
  const counts = {
    missing: findings.filter((finding) => finding.status === 'missing').length,
    ambiguous: findings.filter((finding) => finding.status === 'ambiguous').length,
    mentioned: findings.filter((finding) => finding.status === 'mentioned').length,
  };

  const applyConfirmedText = () => {
    if (!pending || !targetField || !canApply) return;
    const existing = draft[targetField];
    const nextValue = existing.trim() ? `${existing}\n${proposedText}` : proposedText;
    const updated: HrJobDescriptionDraft = { ...draft, [targetField]: nextValue };
    if (onDraftChange) onDraftChange(updated);
    else if (controlledDraft === undefined) setLocalDraft(updated);
    setPending(null);
  };

  return (
    <section
      className="hr-alpha-workspace hr-work-intelligence"
      data-dialog-scope
      data-hr-work-panel
      aria-labelledby="hr-work-intelligence-title"
    >
      <h2 id="hr-work-intelligence-title" data-dialog-return-focus tabIndex={-1}>
        {t('hrAlpha.work.title')}
      </h2>
      <p>{t('hrAlpha.work.localOnly')}</p>
      <p data-hr-work-unapplied>{t('hrUx.work.unapplied')}</p>
      <nav aria-label={t('hrUx.work.statusFilters')} data-hr-work-status-filters>
        {(['all', 'missing', 'ambiguous', 'mentioned'] as const).map((filter) => (
          <button
            key={filter}
            type="button"
            data-hr-work-filter={filter}
            aria-pressed={statusFilter === filter}
            onClick={() => setStatusFilter(filter)}
          >
            {t(`hrAlpha.work.filter.${filter}`, { count: filter === 'all' ? findings.length : counts[filter] })}
          </button>
        ))}
      </nav>
      <section aria-label={t('hrAlpha.work.listLabel')}>
        {visibleFindings.length === 0 ? <p>{t('hrUx.work.noFindings')}</p> : null}
        {visibleFindings.map((finding) => (
          <article
            key={finding.dimension}
            id={`hr-search-work-${finding.dimension}`}
            data-hr-work-dimension={finding.dimension}
            data-hr-work-status={finding.status}
          >
            <h3>{t(`hrAlpha.work.dimension.${finding.dimension}`)}</h3>
            <p data-hr-work-status-label>{t(`hrAlpha.work.status.${finding.status}`)}</p>
            <p data-hr-work-explanation>
              {t(`hr03.work.finding.${finding.status}`, {
                dimension: t(`hrAlpha.work.dimension.${finding.dimension}`),
              })}
            </p>
            <p>
              {t('hrAlpha.work.sourceLabel')}
              {' '}
              {t(`hrAlpha.work.dimension.${finding.dimension}`)}
            </p>
            {finding.sourceText ? (
              <blockquote data-hr-work-source>{finding.sourceText}</blockquote>
            ) : (
              <p data-hr-work-source="">{t('hrAlpha.work.sourceNone')}</p>
            )}
            <p>
              <strong>{t('hrAlpha.work.suggestionLabel')}</strong>
              {' '}
              {t(`hr03.work.suggestion.${finding.status}`, {
                dimension: t(`hrAlpha.work.dimension.${finding.dimension}`),
              })}
            </p>
            <button
              type="button"
              id={`hr-search-work-review-${finding.dimension}`}
              data-hr-work-review={finding.dimension}
              onClick={() => setPending({ finding, proposed: '' })}
            >
              {t('hrAlpha.work.review')}
            </button>
          </article>
        ))}
      </section>
      {pending && targetField ? (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="hr-work-confirm-title"
          tabIndex={-1}
          data-hr-work-dialog={pending.finding.dimension}
        >
          <h3 id="hr-work-confirm-title">{t('hrAlpha.work.confirmTitle')}</h3>
          <p>{t('hrAlpha.work.confirmBody', { field: targetFieldLabel })}</p>
          <p data-hr-work-target={targetField}>
            {t('hrAlpha.work.targetField', { field: targetFieldLabel })}
          </p>
          <p data-hr-work-source-ref data-hr-work-source-text={pending.finding.sourceText}>
            {t('hrAlpha.work.sourceReference', {
              source: pending.finding.sourceText || t('hrAlpha.work.sourceNone'),
            })}
          </p>
      <p data-hr-work-default-suggestion>{pendingSuggestion}</p>
            <button
              type="button"
              data-hr-work-use-suggestion
              onClick={() => setPending({ ...pending, proposed: pendingSuggestion, suggestionSelected: true })}
            >
              {t('hr03.work.useSuggestion')}
            </button>
            <label>
            {t('hrAlpha.work.proposedLabel')}
            <textarea
              data-dialog-initial-focus
              data-hr-work-proposed
              value={pending.proposed}
              onChange={(event) => setPending({ ...pending, proposed: event.target.value, suggestionSelected: false })}
            />
          </label>
          <p>{t('hrAlpha.work.proposedHelp')}</p>
          <button
            type="button"
            data-hr-work-apply
            disabled={!canApply}
            onClick={applyConfirmedText}
          >
            {t('hrAlpha.work.confirmApply')}
          </button>
          <button type="button" data-hr-work-cancel onClick={() => setPending(null)}>
            {t('hrAlpha.work.cancel')}
          </button>
        </div>
      ) : null}
    </section>
  );
};

export default HrWorkIntelligencePanel;
