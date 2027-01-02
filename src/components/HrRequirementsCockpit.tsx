import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useLang } from '../i18n';
import type {
  HrJobDescriptionDraft,
  HrRequirementCategory,
  HrRequirementImportance,
  HrRequirementIssue,
} from '../lib/hrAlphaContracts';
import {
  analyzeHrRequirements,
  applyHrRequirementCorrection,
  findHrWorkingArrangementConflicts,
  setHrRequirementIssueReviewStatus,
  updateHrRequirement,
  type HrRequirementCorrection,
} from '../lib/hrRequirementsAnalysis';
import { buildHrInterviewPlan } from '../lib/hrInterviewAssistant';
import { useAccessibleDialog } from '../lib/useAccessibleDialog';
import type { HrRequirementsWorkspaceSnapshot } from '../lib/hrWorkspaceData';
import type { HrSearchNavigationRequest } from '../lib/hrSearchIndex';

const EMPTY_DRAFT: HrJobDescriptionDraft = {
  title: '', originalDescription: '', responsibilities: '', requiredQualifications: '',
  optionalQualifications: '', employmentConditions: '', benefits: '',
};
const CATEGORIES: readonly HrRequirementCategory[] = ['technicalCompetency', 'professionalExperience', 'education', 'socialCompetency', 'other'];
const IMPORTANCE: readonly HrRequirementImportance[] = ['mandatory', 'optional'];
const VIEWS = ['overview', 'requirements', 'conflicts', 'interview', 'review'] as const;
type CockpitView = typeof VIEWS[number];
type RequirementFilter = 'all' | 'mandatory' | 'optional' | 'needsReview';
type PendingCorrection = { issueId: string; correction: HrRequirementCorrection };

interface Props {
  draft?: HrJobDescriptionDraft;
  onDraftChange?: (draft: HrJobDescriptionDraft) => void;
  onOpenInterview?: () => void;
  onSnapshotChange?: (snapshot: HrRequirementsWorkspaceSnapshot) => void;
  searchNavigationRequest?: HrSearchNavigationRequest | null;
}

const issueExplanationKey = (kind: HrRequirementIssue['kind']): string => `hrUx.requirements.issue.${kind}.explanation`;
const issueSuggestionKey = (kind: HrRequirementIssue['kind']): string => `hrUx.requirements.issue.${kind}.suggestion`;

export default function HrRequirementsCockpit({ draft: controlledDraft, onDraftChange, onOpenInterview, onSnapshotChange, searchNavigationRequest }: Props) {
  const { lang, t } = useLang();
  const [localDraft, setLocalDraft] = useState(EMPTY_DRAFT);
  const draft = controlledDraft ?? localDraft;
  const [analysis, setAnalysis] = useState(() => analyzeHrRequirements(controlledDraft ?? EMPTY_DRAFT));
  const [analysedDraftKey, setAnalysedDraftKey] = useState('');
  const [activeView, setActiveView] = useState<CockpitView>('overview');
  const [requirementFilter, setRequirementFilter] = useState<RequirementFilter>('all');
  const [externalReviewStatuses, setExternalReviewStatuses] = useState<Record<string, 'requiresReview' | 'reviewed'>>({});
  const [safetyReviewStatuses, setSafetyReviewStatuses] = useState<Record<string, 'requiresReview' | 'reviewed'>>({});
  const [pending, setPending] = useState<PendingCorrection | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  useAccessibleDialog(dialogRef, pending !== null, () => setPending(null));

  const currentDraftKey = JSON.stringify(draft);
  const analysisState = !analysedDraftKey ? 'notRun' : analysedDraftKey === currentDraftKey ? 'current' : 'stale';
  const workingArrangementIssues = useMemo(() => findHrWorkingArrangementConflicts(draft), [draft]);
  // Interview eligibility must always use current source text. While the
  // requirements review is stale/not-run, never pass its old rows downstream.
  const interviewRequirements = useMemo(
    () => analysisState === 'current' ? analysis : analyzeHrRequirements(draft),
    [analysis, analysisState, draft],
  );
  const interviewPlan = useMemo(() => buildHrInterviewPlan({ jobDescription: draft, requirements: interviewRequirements }, lang), [draft, interviewRequirements, lang]);
  const allIssues = [...analysis.issues, ...workingArrangementIssues];
  const requirementById = new Map(analysis.requirements.map((requirement) => [requirement.id, requirement]));
  const issueReviewKey = (item: HrRequirementIssue): string => `${item.id}\u0000${item.sourceText}`;
  const safetyReviewKey = (id: string, sourceText: string): string => `${id}\u0000${sourceText}`;
  const issueIsStale = (item: HrRequirementIssue): boolean =>
    analysisState !== 'current' && analysis.issues.some((candidate) => candidate.id === item.id);
  const externalStatus = (item: HrRequirementIssue): 'requiresReview' | 'reviewed' => issueIsStale(item)
    ? 'requiresReview'
    : externalReviewStatuses[issueReviewKey(item)] ?? item.reviewStatus;
  const reviewIds = new Set<string>();
  allIssues.forEach((item) => {
    if (externalStatus(item) !== 'requiresReview') return;
    if (item.affectedRequirementIds.length === 0) reviewIds.add(item.id);
    else item.affectedRequirementIds.forEach((id) => reviewIds.add(id));
  });
  interviewPlan.safetyWarnings.forEach((warning) => {
    if (safetyReviewStatuses[safetyReviewKey(warning.id, warning.sourceText)] !== 'reviewed') reviewIds.add(warning.requirementId);
  });

  useEffect(() => {
    const request = searchNavigationRequest;
    if (!request || request.result.area !== 'requirements') return;
    const tabId = request.result.navigationTarget.tabId;
    if (tabId && (VIEWS as readonly string[]).includes(tabId)) setActiveView(tabId as CockpitView);
    setRequirementFilter('all');
  }, [searchNavigationRequest]);

  useEffect(() => {
    onSnapshotChange?.({
      analysis,
      analysisState,
      reviewedIssueIds: analysis.issues.filter((issue) => externalStatus(issue) === 'reviewed').map((issue) => issue.id),
      reviewedSafetyRequirementIds: interviewPlan.safetyWarnings
        .filter((warning) => safetyReviewStatuses[safetyReviewKey(warning.id, warning.sourceText)] === 'reviewed')
        .map((warning) => warning.requirementId),
    });
  }, [analysis, analysisState, externalReviewStatuses, interviewPlan, onSnapshotChange, safetyReviewStatuses]);

  const duplicateCount = allIssues.filter((item) => ['duplicate', 'semanticDuplicate', 'partialOverlap'].includes(item.kind)).length;
  const contradictionCount = allIssues.filter((item) => [
    'mandatoryOptionalOverlap', 'contradictoryExperience', 'contradictoryWorkingArrangement', 'potentialContradiction',
  ].includes(item.kind)).length;
  const unclearCount = allIssues.filter((item) => item.kind === 'ambiguous').length;
  const summaryMetrics = [
    ['total', analysis.requirements.length],
    ['mandatory', analysis.requirements.filter((item) => item.importance === 'mandatory').length],
    ['optional', analysis.requirements.filter((item) => item.importance === 'optional').length],
    ['redundancies', duplicateCount],
    ['contradictions', contradictionCount],
    ['unclear', unclearCount],
    ['sensitive', interviewPlan.safetyWarnings.length],
    ['review', reviewIds.size],
  ] as const;

  const filteredRequirements = analysis.requirements.filter((item) => {
    if (requirementFilter === 'all') return true;
    if (requirementFilter === 'mandatory' || requirementFilter === 'optional') return item.importance === requirementFilter;
    return reviewIds.has(item.id);
  });

  const updateDraft = (updated: HrJobDescriptionDraft) => {
    if (onDraftChange) onDraftChange(updated);
    else setLocalDraft(updated);
  };
  const runAnalysis = () => {
    const next = analyzeHrRequirements(draft);
    setAnalysis(next);
    setAnalysedDraftKey(currentDraftKey);
    setExternalReviewStatuses({});
    setSafetyReviewStatuses({});
  };
  const editRequirement = (id: string, changes: Parameters<typeof updateHrRequirement>[2]) =>
    setAnalysis((current) => updateHrRequirement(current, id, changes));
  const setIssueReviewed = (issue: HrRequirementIssue) => {
    const nextStatus = externalStatus(issue) === 'reviewed' ? 'requiresReview' : 'reviewed';
    if (analysis.issues.some((item) => item.id === issue.id)) {
      setAnalysis((current) => setHrRequirementIssueReviewStatus(current, issue.id, nextStatus));
    } else {
      setExternalReviewStatuses((current) => ({ ...current, [issueReviewKey(issue)]: nextStatus }));
    }
  };
  const confirmCorrection = () => {
    if (!pending) return;
    if (analysisState !== 'current') {
      setPending(null);
      return;
    }
    setAnalysis((current) => applyHrRequirementCorrection(current, pending.issueId, pending.correction));
    setPending(null);
  };
  const selectTab = (next: CockpitView) => setActiveView(next);
  const onTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = VIEWS.indexOf(activeView);
    const nextIndex = event.key === 'ArrowRight' ? (currentIndex + 1) % VIEWS.length
      : event.key === 'ArrowLeft' ? (currentIndex - 1 + VIEWS.length) % VIEWS.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? VIEWS.length - 1 : -1;
    if (nextIndex < 0) return;
    event.preventDefault();
    const next = VIEWS[nextIndex];
    setActiveView(next);
    tabRefs.current[nextIndex]?.focus();
  };
  const focusInterviewWorkspace = () => {
    if (onOpenInterview) {
      onOpenInterview();
      return;
    }
    const target = document.getElementById('hr-interview-title');
    if (!target) return;
    target.scrollIntoView?.({ block: 'start' });
    target.focus({ preventScroll: true });
  };

  const renderIssue = (item: HrRequirementIssue, open = true, idPrefix: 'conflicts' | 'review' = 'conflicts') => (
    <details key={item.id} id={`hr-search-issue-${idPrefix}-${item.id}`} className="hr-ux-disclosure hr-ux-requirement-issue" open={open} data-hr-requirement-issue-kind={item.kind} data-review-status={externalStatus(item)} data-issue-stale={issueIsStale(item)}>
      <summary className="hr-ux-requirement-card__header">
        <strong>{t(`hrUx.requirements.issueKind.${item.kind}`)}</strong>
        <span className={`ui-badge ${externalStatus(item) === 'reviewed' ? 'ui-badge-active' : 'ui-badge-soon'}`}>
          {t(externalStatus(item) === 'reviewed' ? 'hrUx.requirements.reviewStatus.reviewed' : 'hrUx.requirements.reviewStatus.requiresReview')}
        </span>
      </summary>
      <div className="hr-ux-requirement-issue__details">
      <p>{t(issueExplanationKey(item.kind))}</p>
      {item.affectedRequirementIds.length > 0 ? (
        <ul data-hr-requirement-related>
          {item.affectedRequirementIds.map((id) => {
            const related = requirementById.get(id);
            return <li key={id}>{related?.originalText || related?.text || t('hrUx.requirements.unknownSource')}</li>;
          })}
        </ul>
      ) : null}
      <blockquote>{item.sourceText}</blockquote>
      <p data-hr-requirement-suggestion>{t(issueSuggestionKey(item.kind))}</p>
      {item.kind === 'duplicate' && item.affectedRequirementIds.length > 0 ? (
        <button type="button" data-hr-requirement-stage-correction={item.id} disabled={issueIsStale(item)} onClick={() => setPending({
          issueId: item.id,
          correction: { kind: 'removeDuplicate', requirementId: item.affectedRequirementIds.at(-1)! },
        })}>{t('hrAlpha.requirements.removeDuplicate')}</button>
      ) : item.kind === 'ambiguous' && item.affectedRequirementIds[0] ? (
        <button type="button" data-hr-requirement-stage-correction={item.id} disabled={issueIsStale(item)} onClick={() => setPending({
          issueId: item.id,
          correction: { kind: 'replaceText', requirementId: item.affectedRequirementIds[0], replacementText: '' },
        })}>{t('hrAlpha.requirements.stageCorrection')}</button>
      ) : null}
      <button type="button" data-hr-requirement-review={item.id} disabled={issueIsStale(item)} onClick={() => setIssueReviewed(item)}>
        {t(externalStatus(item) === 'reviewed' ? 'hrUx.requirements.markNeedsReview' : 'hrUx.requirements.markReviewed')}
      </button>
      </div>
    </details>
  );

  return (
    <section className="hr-alpha-workspace" data-dialog-scope aria-labelledby="hr-requirements-title" data-hr-requirements-cockpit>
      <h2 id="hr-requirements-title" data-dialog-return-focus tabIndex={-1}>{t('hrAlpha.requirements.title')}</h2>
      <p>{t('hrAlpha.requirements.localOnly')}</p>
      <p data-hr-ux-draft-lifetime>{t('hrUx.draft.inMemoryLifetime')}</p>
      <p data-hr-ux-draft-state={currentDraftKey === JSON.stringify(EMPTY_DRAFT) ? 'unchanged' : 'edited'}>
        {t(currentDraftKey === JSON.stringify(EMPTY_DRAFT) ? 'hrUx.draft.unchanged' : 'hrUx.draft.edited')}
      </p>

      <div role="tablist" aria-label={t('hrUx.requirements.views')} onKeyDown={onTabKeyDown} data-hr-requirements-tabs>
        {VIEWS.map((view, index) => (
          <button
            key={view}
            ref={(element) => { tabRefs.current[index] = element; }}
            type="button"
            role="tab"
            id={`hr-requirements-tab-${view}`}
            aria-selected={activeView === view}
            aria-controls={`hr-requirements-panel-${view}`}
            tabIndex={activeView === view ? 0 : -1}
            data-hr-requirements-view={view}
            onClick={() => selectTab(view)}
          >
            {t(`hrUx.requirements.view.${view}`)}
          </button>
        ))}
      </div>

      <div role="status" data-hr-requirements-freshness={analysisState}>
        <p data-hr-requirements-analysis-state={analysisState}>{t(`hrUx.analysis.${analysisState}`)}</p>
        {analysisState === 'stale' ? <p>{t('hrUx.requirements.staleDetails')}</p> : null}
        {analysisState !== 'current' ? <button type="button" data-hr-requirements-reanalyze onClick={runAnalysis}>{t('hrUx.requirements.reanalyze')}</button> : null}
      </div>

      <section id="hr-requirements-panel-overview" role="tabpanel" aria-labelledby="hr-requirements-tab-overview" hidden={activeView !== 'overview'} data-hr-requirements-summary>
        <header className="hr-ux-analysis-header">
          <h3>{t('hrUx.requirements.summary')}</h3>
        </header>
        <div className="hr-req-summary-grid">
          {summaryMetrics.map(([id, value]) => (
            <article key={id} data-hr-requirements-metric={id}>
              <h4>{t(`hrUx.requirements.metric.${id}`)}</h4>
              <p>{value}</p>
              <button type="button" onClick={() => setActiveView(id === 'contradictions' || id === 'redundancies' ? 'conflicts' : id === 'review' || id === 'sensitive' ? 'review' : 'requirements')}>
                {t('hrUx.requirements.inspect')}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section id="hr-requirements-panel-requirements" role="tabpanel" aria-labelledby="hr-requirements-tab-requirements" hidden={activeView !== 'requirements'} data-hr-requirements-list>
        <details className="hr-ux-disclosure" open data-hr-requirement-editor>
          <summary>{t('hrUx.requirements.sourceEditor')}</summary>
          <label data-hr-requirement-input="required">{t('hrAlpha.requirements.requiredInput')}<textarea value={draft.requiredQualifications} onChange={(event) => updateDraft({ ...draft, requiredQualifications: event.target.value })} /></label>
          <label data-hr-requirement-input="optional">{t('hrAlpha.requirements.optionalInput')}<textarea value={draft.optionalQualifications} onChange={(event) => updateDraft({ ...draft, optionalQualifications: event.target.value })} /></label>
          <button type="button" data-hr-requirements-analyze onClick={runAnalysis}>{t('hrAlpha.requirements.analyze')}</button>
        </details>
        <div role="group" aria-label={t('hrUx.requirements.filters')} data-hr-requirements-filters>
          {(['all', 'mandatory', 'optional', 'needsReview'] as const).map((filter) => (
            <button key={filter} type="button" data-hr-requirement-filter={filter} aria-pressed={requirementFilter === filter} onClick={() => setRequirementFilter(filter)}>
              {t(`hrUx.requirements.filter.${filter}`)}
            </button>
          ))}
        </div>
        <section aria-label={t('hrAlpha.requirements.results')}>
          <h3>{t('hrAlpha.requirements.results')} ({filteredRequirements.length})</h3>
          {filteredRequirements.length === 0 ? <p>{t('hrUx.requirements.empty')}</p> : null}
          {filteredRequirements.map((item, index) => {
            const relatedIssues = allIssues.filter((candidate) => candidate.affectedRequirementIds.includes(item.id));
            const needsReview = relatedIssues.some((candidate) => externalStatus(candidate) === 'requiresReview')
              || interviewPlan.safetyWarnings.some((warning) => warning.requirementId === item.id && safetyReviewStatuses[safetyReviewKey(warning.id, warning.sourceText)] !== 'reviewed');
            return (
              <details key={item.id} id={`hr-search-requirement-${item.id}`} className="hr-ux-disclosure" open={index === 0} data-hr-requirement-card={item.id}>
                <summary>
                  <strong>{item.originalText || item.text}</strong>
                  <span>{t(`hrAlpha.requirements.category.${item.category}`)}</span>
                  <span>{t(`hrAlpha.requirements.importance.${item.importance}`)}</span>
                  <span>{t(needsReview ? 'hrUx.requirements.reviewStatus.requiresReview' : 'hrUx.requirements.reviewStatus.reviewed')}</span>
                </summary>
                <p>{t('hrUx.requirements.originalSource')}: {item.originalText}</p>
                <p>{t('hrAlpha.requirements.source', { field: t(`hrAlpha.requirements.sourceField.${item.sourceField}`), text: item.sourceText })}</p>
                <label>{t('hrAlpha.requirements.text')}<input id={`hr-search-requirement-input-${item.id}`} data-hr-requirement-edit={item.id} value={item.text} onChange={(event) => editRequirement(item.id, { text: event.target.value })} /></label>
                <label>{t('hrAlpha.requirements.category')}<select value={item.category} onChange={(event) => editRequirement(item.id, { category: event.target.value as HrRequirementCategory })}>{CATEGORIES.map((category) => <option key={category} value={category}>{t(`hrAlpha.requirements.category.${category}`)}</option>)}</select></label>
                <label>{t('hrAlpha.requirements.importance')}<select value={item.importance} onChange={(event) => editRequirement(item.id, { importance: event.target.value as HrRequirementImportance })}>{IMPORTANCE.map((importance) => <option key={importance} value={importance}>{t(`hrAlpha.requirements.importance.${importance}`)}</option>)}</select></label>
                {relatedIssues.map((issue) => <p key={issue.id} data-hr-requirement-card-issue={issue.kind}>{t(`hrUx.requirements.issueKind.${issue.kind}`)}</p>)}
              </details>
            );
          })}
        </section>
      </section>

      <section id="hr-requirements-panel-conflicts" role="tabpanel" aria-labelledby="hr-requirements-tab-conflicts" hidden={activeView !== 'conflicts'} data-hr-requirements-conflicts>
        <h3>{t('hrUx.requirements.conflictsHeading')} ({allIssues.length})</h3>
        {allIssues.length === 0 ? <p>{t('hrUx.requirements.noConflicts')}</p> : allIssues.map((item, index) => renderIssue(item, index === 0, 'conflicts'))}
      </section>

      <section id="hr-requirements-panel-interview" role="tabpanel" aria-labelledby="hr-requirements-tab-interview" hidden={activeView !== 'interview'} data-hr-requirements-interview-handoff>
        <h3>{t('hrUx.requirements.interviewHeading')}</h3>
        <p>{t('hrUx.requirements.interviewSummary', { count: analysis.requirements.length, safety: interviewPlan.safetyWarnings.length })}</p>
        <button type="button" data-hr-requirements-open-interview onClick={() => focusInterviewWorkspace()}>{t('hrUx.requirements.openInterview')}</button>
      </section>

      <section id="hr-requirements-panel-review" role="tabpanel" aria-labelledby="hr-requirements-tab-review" hidden={activeView !== 'review'} data-hr-requirements-review-items>
        <h3>{t('hrUx.requirements.reviewHeading')} ({reviewIds.size})</h3>
        {allIssues.filter((item) => externalStatus(item) === 'requiresReview').map((item) => renderIssue(item, true, 'review'))}
        {interviewPlan.safetyWarnings.map((warning) => (
          <article key={warning.id} id={`hr-search-safety-warning-${warning.requirementId}`} tabIndex={-1} data-hr-requirement-safety-warning={warning.requirementId} data-review-status={safetyReviewStatuses[safetyReviewKey(warning.id, warning.sourceText)] ?? 'requiresReview'}>
            <h4>{t('hrAlpha.interview.safety')}</h4>
            <p>{warning.explanation}</p>
            <blockquote>{warning.sourceText}</blockquote>
            <button type="button" data-hr-requirement-safety-review={warning.id} onClick={() => setSafetyReviewStatuses((current) => {
              const key = safetyReviewKey(warning.id, warning.sourceText);
              return { ...current, [key]: current[key] === 'reviewed' ? 'requiresReview' : 'reviewed' };
            })}>
              {t(safetyReviewStatuses[safetyReviewKey(warning.id, warning.sourceText)] === 'reviewed' ? 'hrUx.requirements.markNeedsReview' : 'hrUx.requirements.markReviewed')}
            </button>
          </article>
        ))}
      </section>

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
            <button type="button" data-dialog-initial-focus disabled={analysisState !== 'current'} onClick={confirmCorrection}>{t('hrAlpha.requirements.confirmRemove')}</button>
          </>
        ) : (
          <>
            <p>{t('hrAlpha.requirements.confirmReplace', { text: analysis.requirements.find(({ id }) => id === pending.correction.requirementId)?.text ?? '' })}</p>
            <label>{t('hrAlpha.requirements.proposedText')}
              <textarea data-dialog-initial-focus value={pending.correction.replacementText} onChange={(event) => {
                const correction = pending.correction;
                if (correction.kind === 'replaceText') setPending({ issueId: pending.issueId, correction: { kind: 'replaceText', requirementId: correction.requirementId, replacementText: event.target.value } });
              }} />
            </label>
            <button type="button" disabled={analysisState !== 'current' || !pending.correction.replacementText.trim()} onClick={confirmCorrection}>{t('hrAlpha.requirements.confirmApply')}</button>
          </>
        )}
        <button type="button" onClick={() => setPending(null)}>{t('hrAlpha.requirements.cancel')}</button>
      </div> : null}
    </section>
  );
}
