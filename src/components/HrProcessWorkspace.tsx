import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '../i18n';
import type { HrProcessDraft, HrProcessStep } from '../lib/hrAlphaContracts';
import type { HrProcessImportRequest, HrProcessWorkspaceSnapshot } from '../lib/hrWorkspaceData';
import { analyzeHrProcess, applyHrProcessSuggestion, createHrProcessExample, type HrProcessSuggestionChange } from '../lib/hrProcessAnalysis';
import type { HrProcessIssue } from '../lib/hrAlphaContracts';
import { useAccessibleDialog } from '../lib/useAccessibleDialog';
import { createHrDeadlineExample, reconcileHrDeadlineDraft } from '../lib/hrDeadlineIntelligence';
import HrProcessRedundancyPanel from './HrProcessRedundancyPanel';
import HrApprovalWorkflowPanel from './HrApprovalWorkflowPanel';
import HrDeadlineWorkspace from './HrDeadlineWorkspace';
import HrBureaucracyDashboard from './HrBureaucracyDashboard';
import type { HrApprovalWorkflowAnalysis, HrDeadlineDraft } from '../lib/hrExpansionContracts';

const cloneDraft = (draft: HrProcessDraft): HrProcessDraft => ({ ...draft, steps: draft.steps.map((step) => ({ ...step, dependsOn: [...step.dependsOn] })) });
const newStep = (index: number): HrProcessStep => ({ id: `step-${Date.now()}-${index}`, title: '', responsibleRole: '', inputs: '', outputs: '', dependsOn: [], manual: true, approvalRequired: false });

const localizeUneditedFields = (current: HrProcessDraft, previous: HrProcessDraft, next: HrProcessDraft): HrProcessDraft => {
  const previousSteps = new Map(previous.steps.map((step) => [step.id, step]));
  const nextSteps = new Map(next.steps.map((step) => [step.id, step]));
  return {
    ...current,
    name: current.name === previous.name ? next.name : current.name,
    objective: current.objective === previous.objective ? next.objective : current.objective,
    steps: current.steps.map((step) => {
      const before = previousSteps.get(step.id);
      const after = nextSteps.get(step.id);
      if (!before || !after) return step;
      return {
        ...step,
        title: step.title === before.title ? after.title : step.title,
        responsibleRole: step.responsibleRole === before.responsibleRole ? after.responsibleRole : step.responsibleRole,
        inputs: step.inputs === before.inputs ? after.inputs : step.inputs,
        outputs: step.outputs === before.outputs ? after.outputs : step.outputs,
      };
    }),
  };
};

interface Props {
  importRequest?: HrProcessImportRequest | null;
  onSnapshotChange?: (snapshot: HrProcessWorkspaceSnapshot) => void;
  onDatasetsReset?: (datasetIds: string[]) => void;
}

const cloneDeadlineDraft = (draft: HrDeadlineDraft): HrDeadlineDraft => ({
  asOfDate: draft.asOfDate,
  activities: draft.activities.map((activity) => ({
    ...activity,
    dependsOnActivityIds: [...activity.dependsOnActivityIds],
  })),
});

export default function HrProcessWorkspace({ importRequest, onSnapshotChange, onDatasetsReset }: Props) {
  const { lang, t } = useLang();
  const [languageAtExample, setLanguageAtExample] = useState(lang);
  const buildExample = () => createHrProcessExample({
    name: t('hrAlpha.process.example.name'),
    objective: t('hrAlpha.process.example.objective'),
    steps: [
      { title: t('hrAlpha.process.example.step.intake'), responsibleRole: t('hrAlpha.process.example.role.coordinator'), inputs: t('hrAlpha.process.example.input.request'), outputs: t('hrAlpha.process.example.output.request') },
      { title: t('hrAlpha.process.example.step.schedule'), responsibleRole: t('hrAlpha.process.example.role.coordinator'), inputs: t('hrAlpha.process.example.input.availability'), outputs: t('hrAlpha.process.example.output.slot') },
      { title: t('hrAlpha.process.example.step.approval'), responsibleRole: t('hrAlpha.process.example.role.manager'), inputs: t('hrAlpha.process.example.input.panel'), outputs: t('hrAlpha.process.example.output.panel') },
      { title: t('hrAlpha.process.example.step.notify'), responsibleRole: t('hrAlpha.process.example.role.coordinator'), inputs: t('hrAlpha.process.example.input.confirm'), outputs: t('hrAlpha.process.example.output.confirm') },
    ],
  });
  const [original, setOriginal] = useState<HrProcessDraft>(buildExample);
  const [proposal, setProposal] = useState<HrProcessDraft>(() => cloneDraft(buildExample()));
  const [deadlineDraft, setDeadlineDraft] = useState(() => createHrDeadlineExample(original));
  const [originalEdited, setOriginalEdited] = useState(false);
  const [proposalEdited, setProposalEdited] = useState(false);
  const [deadlineEdited, setDeadlineEdited] = useState(false);
  const [approvalSnapshot, setApprovalSnapshot] = useState<HrApprovalWorkflowAnalysis | null>(null);
  const [demoResetGeneration, setDemoResetGeneration] = useState(0);
  const deadlineSourceRef = useRef(original);
  const previousExampleRef = useRef(original);
  const importPinnedOriginalRef = useRef(false);
  const importPinnedProposalRef = useRef(false);
  const skipNextDeadlineReconcileRef = useRef(false);
  const lastImportRequestGeneration = useRef(0);
  const [pendingIssue, setPendingIssue] = useState<HrProcessIssue | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(dialogRef, pendingIssue !== null, () => setPendingIssue(null));
  const analysis = useMemo(() => analyzeHrProcess(original), [original]);
  const proposedAnalysis = useMemo(() => analyzeHrProcess(proposal), [proposal]);
  const suggestionPreview = pendingIssue
    ? applyHrProcessSuggestion(proposal, pendingIssue, t('hrAlpha.process.defaultOwner'))
    : null;
  const describeChange = (change: HrProcessSuggestionChange) => {
    if (change.action === 'removeDuplicate') {
      return t('hrAlpha.process.changePreview.removeDuplicate', { step: change.stepTitle, id: change.stepId });
    }
    if (change.action === 'assignOwner') {
      return t('hrAlpha.process.changePreview.assignOwner', {
        step: change.stepTitle,
        id: change.stepId,
        role: change.assignedRole ?? '',
      });
    }
    return t('hrAlpha.process.changePreview.removeDependencies', {
      step: change.stepTitle,
      count: change.removedDependencyIds?.length ?? 0,
    });
  };

  useEffect(() => {
    if (languageAtExample === lang) return;
    const example = buildExample();
    const previous = previousExampleRef.current;
    setOriginal((current) => (
      importPinnedOriginalRef.current ? current : localizeUneditedFields(current, previous, example)
    ));
    setProposal((current) => (
      importPinnedProposalRef.current ? current : localizeUneditedFields(current, previous, example)
    ));
    previousExampleRef.current = example;
    setLanguageAtExample(lang);
  }, [languageAtExample, lang, t]);

  // W4 MOCEF apply: the shell only sends a prevalidated, conflict-free patch
  // in one request. All local drafts are updated in the same batched render;
  // this effect performs plain state assignments and never persists data.
  useEffect(() => {
    if (!importRequest || importRequest.generation <= lastImportRequestGeneration.current) return;
    lastImportRequestGeneration.current = importRequest.generation;
    let nextOriginal: HrProcessDraft | null = null;
    if (importRequest.original) {
      nextOriginal = cloneDraft(importRequest.original);
      setOriginal(nextOriginal);
      setOriginalEdited(true);
      importPinnedOriginalRef.current = true;
    }
    if (importRequest.proposal) {
      setProposal(cloneDraft(importRequest.proposal));
      setProposalEdited(true);
      importPinnedProposalRef.current = true;
    }
    if (importRequest.deadlineDraft) {
      setDeadlineDraft(cloneDeadlineDraft(importRequest.deadlineDraft));
      setDeadlineEdited(true);
      if (nextOriginal) {
        deadlineSourceRef.current = nextOriginal;
        skipNextDeadlineReconcileRef.current = true;
      }
    }
    setPendingIssue(null);
  }, [importRequest]);

  const updateDraft = (target: 'original' | 'proposal', patch: Partial<HrProcessDraft>) => {
    const update = (draft: HrProcessDraft) => ({ ...draft, ...patch });
    if (target === 'original') {
      setOriginal(update);
      setOriginalEdited(true);
    } else {
      setProposal(update);
      setProposalEdited(true);
    }
  };
  const updateStep = (target: 'original' | 'proposal', id: string, patch: Partial<HrProcessStep>) => {
    const setter = target === 'original' ? setOriginal : setProposal;
    setter((draft) => ({ ...draft, steps: draft.steps.map((step) => step.id === id ? { ...step, ...patch } : step) }));
    if (target === 'original') setOriginalEdited(true); else setProposalEdited(true);
  };
  const addStep = () => {
    setProposal((draft) => ({ ...draft, steps: [...draft.steps, newStep(draft.steps.length)] }));
    setProposalEdited(true);
  };
  const removeProposalStep = (id: string) => {
    setProposal((current) => ({ ...current, steps: current.steps.filter((item) => item.id !== id) }));
    setProposalEdited(true);
  };
  const resetExample = () => {
    const example = buildExample();
    setOriginal(example);
    setProposal(cloneDraft(example));
    setDeadlineDraft(createHrDeadlineExample(example));
    setOriginalEdited(false);
    setProposalEdited(false);
    setDeadlineEdited(false);
    importPinnedOriginalRef.current = false;
    importPinnedProposalRef.current = false;
    skipNextDeadlineReconcileRef.current = false;
    setDemoResetGeneration((current) => current + 1);
    deadlineSourceRef.current = example;
    previousExampleRef.current = example;
    setLanguageAtExample(lang);
    setPendingIssue(null);
    onDatasetsReset?.([
      'hr-process-original',
      'hr-process-proposal',
      'hr-deadlines-current',
      'hr-approval-current',
      'hr-report-bureaucracy-current',
    ]);
  };
  const moveStep = (id: string, direction: -1 | 1) => {
    const index = proposal.steps.findIndex((step) => step.id === id);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= proposal.steps.length) return;
    setProposal((draft) => {
      const currentIndex = draft.steps.findIndex((step) => step.id === id);
      const currentNext = currentIndex + direction;
      if (currentIndex < 0 || currentNext < 0 || currentNext >= draft.steps.length) return draft;
      const steps = [...draft.steps];
      [steps[currentIndex], steps[currentNext]] = [steps[currentNext], steps[currentIndex]];
      return { ...draft, steps };
    });
    setProposalEdited(true);
  };
  const applySuggestion = (issueId: string) => {
    const issue = analysis.issues.find((item) => item.id === issueId);
    if (!issue) return;
    const result = applyHrProcessSuggestion(proposal, issue, t('hrAlpha.process.defaultOwner'));
    if (!result.applied) return;
    setProposal(result.draft);
    setProposalEdited(true);
    setPendingIssue(null);
  };
  useEffect(() => {
    if (skipNextDeadlineReconcileRef.current) {
      skipNextDeadlineReconcileRef.current = false;
      deadlineSourceRef.current = original;
      return;
    }
    const previous = deadlineSourceRef.current;
    if (previous === original) return;
    setDeadlineDraft((current) => reconcileHrDeadlineDraft(previous, original, current));
    deadlineSourceRef.current = original;
  }, [original]);
  useEffect(() => {
    onSnapshotChange?.({
      original,
      proposal,
      deadlineDraft,
      approval: approvalSnapshot,
      originalEdited,
      proposalEdited,
      deadlineEdited,
    });
  }, [approvalSnapshot, deadlineDraft, deadlineEdited, onSnapshotChange, original, originalEdited, proposal, proposalEdited]);
  const renderDraftFields = (target: 'original' | 'proposal', draft: HrProcessDraft) => {
    const completeSteps = draft.steps.filter((step) =>
      step.title.trim() && step.responsibleRole.trim() && step.inputs.trim() && step.outputs.trim()).length;
    const visibleStepTitle = (step: HrProcessStep): string => step.title.trim() || t('hrUx.process.unnamedStep');
    const visibleDependencies = (step: HrProcessStep): string => step.dependsOn.map((dependencyId) =>
      draft.steps.find((candidate) => candidate.id === dependencyId)?.title.trim() || t('hrUx.process.unknownDependency'),
    ).join(', ') || t('hrAlpha.approval.noDependencies');
    return (
      <>
        <p data-hr-process-completion={target}>
          {t('hrUx.process.progress', { completed: completeSteps, total: draft.steps.length })}
        </p>
        <progress
          value={completeSteps}
          max={Math.max(1, draft.steps.length)}
          aria-label={t('hrUx.process.progressLabel')}
          data-hr-process-progress={target}
        />
        <label>{t('hrAlpha.process.name')}<input id={`hr-search-process-${target}-name`} value={draft.name} onChange={(event) => updateDraft(target, { name: event.target.value })} /></label>
        <label>{t('hrAlpha.process.objective')}<textarea id={`hr-search-process-${target}-objective`} value={draft.objective} onChange={(event) => updateDraft(target, { objective: event.target.value })} /></label>
        {draft.steps.map((step, index) => <fieldset key={step.id} id={`hr-search-process-${target}-step-${step.id}`} className="hr-ux-process-step" data-hr-process-step={step.id}>
          <legend>{t('hrAlpha.process.step')} {index + 1}</legend>
          <details className="hr-ux-disclosure hr-ux-process-step__details" open={index === 0}>
            <summary data-hr-process-step-summary>
              <strong>{visibleStepTitle(step)}</strong>
              <span>{t('hrAlpha.process.role')}: {step.responsibleRole.trim() || t('hrUx.process.unassignedRole')}</span>
              <span>{t('hrAlpha.process.dependencies')}: {visibleDependencies(step)}</span>
              {step.approvalRequired ? <span data-hr-process-step-approval>{t('hrAlpha.process.approval')}</span> : null}
            </summary>
            <label>{t('hrAlpha.process.title')}<input value={step.title} onChange={(event) => updateStep(target, step.id, { title: event.target.value })} /></label>
            <label>{t('hrAlpha.process.role')}<input value={step.responsibleRole} onChange={(event) => updateStep(target, step.id, { responsibleRole: event.target.value })} /></label>
            <label>{t('hrAlpha.process.inputs')}<textarea value={step.inputs} onChange={(event) => updateStep(target, step.id, { inputs: event.target.value })} /></label>
            <label>{t('hrAlpha.process.outputs')}<textarea value={step.outputs} onChange={(event) => updateStep(target, step.id, { outputs: event.target.value })} /></label>
            <label>{t('hrAlpha.process.dependencies')}<input value={step.dependsOn.join(', ')} onChange={(event) => updateStep(target, step.id, { dependsOn: event.target.value.split(',').map((value) => value.trim()).filter(Boolean) })} /></label>
            <label><input type="checkbox" checked={step.manual} onChange={(event) => updateStep(target, step.id, { manual: event.target.checked })} />{t('hrAlpha.process.manual')}</label>
            <label><input type="checkbox" checked={step.approvalRequired} onChange={(event) => updateStep(target, step.id, { approvalRequired: event.target.checked })} />{t('hrAlpha.process.approval')}</label>
            {target === 'proposal' && <div>
              <button type="button" onClick={() => moveStep(step.id, -1)} aria-label={t('hrAlpha.process.moveUp')}>↑</button>
              <button type="button" onClick={() => moveStep(step.id, 1)} aria-label={t('hrAlpha.process.moveDown')}>↓</button>
              <button type="button" onClick={() => removeProposalStep(step.id)}>{t('hrAlpha.process.removeStep')}</button>
            </div>}
          </details>
        </fieldset>)}
        {target === 'proposal' && <button type="button" onClick={addStep}>{t('hrAlpha.process.addStep')}</button>}
      </>
    );
  };

  return <section className="hr-alpha-workspace" data-dialog-scope aria-labelledby="hr-process-title">
    <h2 id="hr-process-title" data-dialog-return-focus tabIndex={-1}>{t('hrAlpha.process.heading')}</h2>
    <p>{t('hrAlpha.process.localOnly')}</p>
    <p data-hr-ux-draft-lifetime>{t('hrUx.draft.inMemoryLifetime')}</p>
    <button type="button" data-hr-process-reset onClick={resetExample}>{t('hrAlpha.process.reset')}</button>
    <div className="hr-alpha-process__compare">
      <article data-hr-process-source-state="original">
        <h3>{t('hrAlpha.process.original')}</h3>
        <p>{t('hrUx.process.originalReadOnly')}</p>
        <details className="hr-ux-disclosure hr-ux-process-source-details" data-hr-process-source-details>
          <summary>{t('hrUx.process.expandOriginal')}</summary>
          {renderDraftFields('original', original)}
        </details>
      </article>
      <article data-hr-ux-proposal-state={JSON.stringify(original) === JSON.stringify(proposal) ? 'unchanged' : 'edited'}>
        <h3>{t('hrAlpha.process.proposal')}</h3>
        <p data-hr-process-proposal-status>{t(JSON.stringify(original) === JSON.stringify(proposal) ? 'hrUx.process.proposalUnchanged' : 'hrUx.process.proposalEdited')}</p>
        <details className="hr-ux-disclosure hr-ux-process-proposal-details" open data-hr-process-proposal-details>
          <summary>{t('hrUx.process.expandProposal')}</summary>
          {renderDraftFields('proposal', proposal)}
        </details>
      </article>
    </div>
      <section id="hr03-process-original-analysis" className="hr-alpha-process__analysis" aria-label={t('hrAlpha.process.originalAnalysis')}><h3>{t('hrAlpha.process.originalAnalysis')}</h3>
      <p data-hr-ux-analysis-state>{t('hrUx.analysis.liveCurrent')}</p>
      {analysis.issues.length === 0 && <p>{t('hrAlpha.process.noIssues')}</p>}
      {analysis.issues.map((issue) => <article key={issue.id} id={`hr-search-process-issue-original-${issue.id}`} data-process-issue-id={issue.id}><strong>{t(`hrAlpha.process.issueKind.${issue.kind}`)}</strong><p>{t(`hrAlpha.process.issueExplain.${issue.kind}`, { count: issue.affectedStepIds.length })}</p>
             <p>{t('hrAlpha.process.affectedSteps')}</p>
        <ul>{issue.affectedStepIds.map((id) => <li key={id} data-process-step-id={id}>{original.steps.find((step) => step.id === id)?.title || t('hr03.common.unnamedStep')}</li>)}</ul>
        <p>{t(`hrAlpha.process.issueSuggestion.${issue.kind}`)}</p>
        {issue.kind !== 'potentialBottleneck' && <button type="button" disabled={!applyHrProcessSuggestion(proposal, issue, t('hrAlpha.process.defaultOwner')).applied} onClick={() => setPendingIssue(issue)}>{t('hrAlpha.process.applyToProposal')}</button>}
        {pendingIssue?.id === issue.id && suggestionPreview ? (
          <div ref={dialogRef} role="alertdialog" aria-modal="true" aria-labelledby="hr-process-confirm-title" aria-describedby="hr-process-confirm-text" tabIndex={-1}>
            <h4 id="hr-process-confirm-title">{t('hrAlpha.process.confirmTitle')}</h4>
            {suggestionPreview.applied ? (
              <ul id="hr-process-confirm-text">{suggestionPreview.changes.map((change) => <li key={`${change.action}-${change.stepId}`}>{describeChange(change)}</li>)}</ul>
            ) : <p id="hr-process-confirm-text">{t('hrAlpha.process.staleSuggestion')}</p>}
            <button type="button" data-dialog-initial-focus disabled={!suggestionPreview.applied} onClick={() => applySuggestion(issue.id)}>{t('hrAlpha.process.confirmApply')}</button>
            <button type="button" onClick={() => setPendingIssue(null)}>{t('hrAlpha.process.cancel')}</button>
          </div>
        ) : null}
      </article>)}
    </section>
    <section className="hr-alpha-process__analysis" aria-label={t('hrAlpha.process.proposalAnalysis')}><h3>{t('hrAlpha.process.proposalAnalysis')}</h3>
      <p data-hr-ux-analysis-state>{t('hrUx.analysis.liveCurrent')}</p>
      {proposedAnalysis.issues.length === 0 ? <p>{t('hrAlpha.process.noIssues')}</p> : proposedAnalysis.issues.map((issue) => <article key={issue.id} id={`hr-search-process-issue-proposal-${issue.id}`} data-process-issue-id={issue.id}><strong>{t(`hrAlpha.process.issueKind.${issue.kind}`)}</strong><p>{t(`hrAlpha.process.issueExplain.${issue.kind}`, { count: issue.affectedStepIds.length })}</p><p>{t(`hrAlpha.process.issueSuggestion.${issue.kind}`)}</p></article>)}
    </section>
    <div id="hr03-process-redundancy">
      <HrProcessRedundancyPanel original={original} proposal={proposal} onProposalChange={(draft) => { setProposal(draft); setProposalEdited(true); }} embedded />
    </div>
    <div id="hr03-approval-workflow"><HrApprovalWorkflowPanel key={demoResetGeneration} process={original} onSnapshotChange={setApprovalSnapshot} /></div>
    <div id="hr03-deadline-workspace">
      <HrDeadlineWorkspace process={original} draft={deadlineDraft} onDraftChange={(draft) => { setDeadlineDraft(draft); setDeadlineEdited(true); }} />
    </div>
    <HrBureaucracyDashboard original={original} proposal={proposal} deadlineDraft={deadlineDraft} />
  </section>;
}
