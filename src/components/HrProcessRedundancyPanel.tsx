import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useLang } from '../i18n';
import type { HrProcessDraft, HrProcessStep } from '../lib/hrAlphaContracts';
import type { HrRedundancyIssue } from '../lib/hrExpansionContracts';
import {
  analyzeHrProcessRedundancy,
  applyHrRedundancySuggestion,
  HR_REDUNDANCY_TRANSFORMABLE_KINDS,
  type HrRedundancyProposalChange,
} from '../lib/hrProcessRedundancy';
import { useAccessibleDialog } from '../lib/useAccessibleDialog';

export interface HrProcessRedundancyPanelProps {
  /** Read-only source process; this panel never writes to it. */
  original: HrProcessDraft;
  /** Editable comparison side; all edits go through `onProposalChange`. */
  proposal: HrProcessDraft;
  /** Local proposal update only — no storage, network or process execution. */
  onProposalChange: (next: HrProcessDraft) => void;
  /**
   * When mounted inside an editor that already renders the original/proposal
   * comparison (HrProcessWorkspace), omit the duplicate editors and show only
   * the findings. The parent still owns the editable comparison.
   */
  embedded?: boolean;
}

/**
 * Local, deterministic comparison of an original HR process against an editable
 * improvement proposal. Findings are potential heuristic signals with exact
 * source step IDs and source text; every suggested proposal transformation needs
 * an explicit confirmation step. Mandatory approvals and controls are never
 * removed or relaxed here, and nothing is fetched, stored or executed.
 */
export default function HrProcessRedundancyPanel({ original, proposal, onProposalChange, embedded = false }: HrProcessRedundancyPanelProps) {
  const { t } = useLang();
  const [pendingIssueId, setPendingIssueId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(dialogRef, pendingIssueId !== null, () => setPendingIssueId(null));

  const findings = useMemo(() => analyzeHrProcessRedundancy(original), [original]);
  const provisionalOwner = t('hrAlpha.redundancy.provisionalOwner');

  const editProposal = (patch: Partial<HrProcessDraft>) => onProposalChange({ ...proposal, ...patch });
  const editProposalStep = (id: string, patch: Partial<HrProcessStep>) => onProposalChange({
    ...proposal,
    steps: proposal.steps.map((step) => (step.id === id ? { ...step, ...patch } : step)),
  });

  const describeChange = (change: HrRedundancyProposalChange) => {
    if (change.action === 'removeDuplicateStep') {
      return t('hrAlpha.redundancy.changePreview.removeDuplicateStep', { title: change.stepTitle });
    }
    return t('hrAlpha.redundancy.changePreview.assignProvisionalOwner', {
      role: change.assignedRole ?? '',
      title: change.stepTitle,
    });
  };

  const stepTitle = (draft: HrProcessDraft, id: string): string => {
    const step = draft.steps.find((candidate) => candidate.id === id);
    return step?.title.trim() || t('hr03.common.unnamedStep');
  };

  const renderReadOnlyStep = (step: HrProcessStep, index: number) => (
    <fieldset key={step.id}>
      <legend>{t('hrAlpha.process.step')} {index + 1}</legend>
      <p>{t('hrAlpha.process.title')}: {step.title}</p>
      <p>{t('hrAlpha.process.role')}: {step.responsibleRole}</p>
      <p>{t('hrAlpha.process.inputs')}: {step.inputs}</p>
      <p>{t('hrAlpha.process.outputs')}: {step.outputs}</p>
      <p>{t('hrAlpha.process.dependencies')}: {step.dependsOn.join(', ')}</p>
      <p>{t('hrAlpha.process.manual')}: {t(step.manual ? 'hrAlpha.redundancy.flagOn' : 'hrAlpha.redundancy.flagOff')}</p>
      <p>{t('hrAlpha.process.approval')}: {t(step.approvalRequired ? 'hrAlpha.redundancy.flagOn' : 'hrAlpha.redundancy.flagOff')}</p>
    </fieldset>
  );

  const renderEditableStep = (step: HrProcessStep, index: number) => (
    <fieldset key={step.id}>
      <legend>{t('hrAlpha.process.step')} {index + 1}</legend>
      <label>{t('hrAlpha.process.title')}
        <input value={step.title} onChange={(event) => editProposalStep(step.id, { title: event.target.value })} />
      </label>
      <label>{t('hrAlpha.process.role')}
        <input value={step.responsibleRole} onChange={(event) => editProposalStep(step.id, { responsibleRole: event.target.value })} />
      </label>
      <label>{t('hrAlpha.process.inputs')}
        <textarea value={step.inputs} onChange={(event) => editProposalStep(step.id, { inputs: event.target.value })} />
      </label>
      <label>{t('hrAlpha.process.outputs')}
        <textarea value={step.outputs} onChange={(event) => editProposalStep(step.id, { outputs: event.target.value })} />
      </label>
      <label>{t('hrAlpha.process.dependencies')}
        <input
          value={step.dependsOn.join(', ')}
          onChange={(event) => editProposalStep(step.id, {
            dependsOn: event.target.value.split(',').map((value) => value.trim()).filter(Boolean),
          })}
        />
      </label>
      <p>{t('hrAlpha.process.manual')}: {t(step.manual ? 'hrAlpha.redundancy.flagOn' : 'hrAlpha.redundancy.flagOff')}</p>
      <p>{t('hrAlpha.process.approval')}: {t(step.approvalRequired ? 'hrAlpha.redundancy.flagOn' : 'hrAlpha.redundancy.flagOff')}</p>
    </fieldset>
  );

  const renderIssue = (issue: HrRedundancyIssue) => {
    const transformable = HR_REDUNDANCY_TRANSFORMABLE_KINDS.includes(issue.kind);
    const pending = pendingIssueId === issue.id;
    const preview = transformable ? applyHrRedundancySuggestion(proposal, issue, provisionalOwner) : null;
    const canApply = Boolean(preview?.applied);
    let review: ReactNode = null;
    if (!transformable) {
      review = <p data-testid="hr-redundancy-review-only">{t('hrAlpha.redundancy.reviewOnly')}</p>;
    } else if (!pending && !canApply) {
      review = <p data-testid="hr-redundancy-no-change">{t('hrAlpha.redundancy.noSafeChange')}</p>;
    } else if (!pending) {
      review = (
        <button type="button" data-testid="hr-redundancy-review" onClick={() => setPendingIssueId(issue.id)}>
          {t('hrAlpha.redundancy.reviewChange')}
        </button>
      );
    } else if (preview && preview.applied) {
      review = (
        <div
          ref={dialogRef}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="hr-redundancy-confirm-title"
          tabIndex={-1}
          data-testid="hr-redundancy-confirm"
        >
          <h4 id="hr-redundancy-confirm-title">{t('hrAlpha.redundancy.confirmTitle')}</h4>
          <p>{t('hrAlpha.redundancy.confirmText')}</p>
          <ul>{preview.changes.map((change) => <li key={`${change.action}-${change.stepId}`}>{describeChange(change)}</li>)}</ul>
          <button
            type="button"
            data-dialog-initial-focus
            data-testid="hr-redundancy-confirm-apply"
            onClick={() => { onProposalChange(preview.draft); setPendingIssueId(null); }}
          >
            {t('hrAlpha.redundancy.confirmApply')}
          </button>
          <button type="button" data-testid="hr-redundancy-cancel" onClick={() => setPendingIssueId(null)}>{t('hrAlpha.redundancy.cancel')}</button>
        </div>
      );
    } else {
      review = (
        <div data-testid="hr-redundancy-no-change">
          <p>{t('hrAlpha.redundancy.staleSuggestion')}</p>
          <p>{t('hrAlpha.redundancy.noSafeChange')}</p>
          <button type="button" data-testid="hr-redundancy-cancel" onClick={() => setPendingIssueId(null)}>{t('hrAlpha.redundancy.cancel')}</button>
        </div>
      );
    }
    return (
      <article key={issue.id} id={`hr-search-redundancy-${issue.id}`} data-testid="hr-redundancy-issue" data-kind={issue.kind}>
        <strong>{t(`hrAlpha.redundancy.issueKind.${issue.kind}`)}</strong>
        <p>{t(`hrAlpha.redundancy.issueExplain.${issue.kind}`, { count: issue.sourceStepIds.length })}</p>
        <p data-testid="hr-redundancy-potential-note">{t('hrAlpha.redundancy.potentialNote')}</p>
        <p>{t('hrAlpha.redundancy.sourceSteps')}</p>
        <ul>{issue.sourceStepIds.map((id) => <li key={id} data-source-step-id={id}>{stepTitle(original, id)}</li>)}</ul>
        <p>{t('hrAlpha.redundancy.sourceText')}</p>
        <ul>{issue.sourceText.map((text, index) => <li key={`${issue.id}-source-${index}`}>{text}</li>)}</ul>
        <p>{t(`hrAlpha.redundancy.issueSuggestion.${issue.kind}`)}</p>
        {review}
      </article>
    );
  };

  return (
    <section className="hr-alpha-workspace" data-testid="hr-redundancy-panel" data-dialog-scope aria-labelledby="hr-redundancy-title">
      <h2 id="hr-redundancy-title" data-dialog-return-focus tabIndex={-1}>{t('hrAlpha.redundancy.heading')}</h2>
      <p>{t('hrAlpha.redundancy.localOnly')}</p>
      {!embedded ? (
        <div className="hr-alpha-process__compare">
          <article data-testid="hr-redundancy-original">
            <h3>{t('hrAlpha.redundancy.original')}</h3>
            <p>{t('hrAlpha.process.name')}: {original.name}</p>
            <p>{t('hrAlpha.process.objective')}: {original.objective}</p>
            {original.steps.map((step, index) => renderReadOnlyStep(step, index))}
          </article>
          <article data-testid="hr-redundancy-proposal">
            <h3>{t('hrAlpha.redundancy.proposal')}</h3>
            <label>{t('hrAlpha.process.name')}
              <input value={proposal.name} onChange={(event) => editProposal({ name: event.target.value })} />
            </label>
            <label>{t('hrAlpha.process.objective')}
              <textarea value={proposal.objective} onChange={(event) => editProposal({ objective: event.target.value })} />
            </label>
            {proposal.steps.map((step, index) => renderEditableStep(step, index))}
          </article>
        </div>
      ) : null}
      <section
        className="hr-alpha-process__analysis"
        data-testid="hr-redundancy-issues"
        aria-label={t('hrAlpha.redundancy.analysis')}
      >
        <h3>{t('hrAlpha.redundancy.analysis')}</h3>
        {findings.issues.length === 0 && <p>{t('hrAlpha.redundancy.noIssues')}</p>}
        {findings.issues.map((issue) => renderIssue(issue))}
      </section>
    </section>
  );
}
