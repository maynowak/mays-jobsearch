import { useMemo, useState } from 'react';
import { useLang } from '../i18n';
import type { HrProcessDraft, HrProcessStep } from '../lib/hrAlphaContracts';
import { analyzeHrProcess, createHrProcessExample } from '../lib/hrProcessAnalysis';

const cloneDraft = (draft: HrProcessDraft): HrProcessDraft => ({ ...draft, steps: draft.steps.map((step) => ({ ...step, dependsOn: [...step.dependsOn] })) });
const newStep = (index: number): HrProcessStep => ({ id: `step-${Date.now()}-${index}`, title: '', responsibleRole: '', inputs: '', outputs: '', dependsOn: [], manual: true, approvalRequired: false });

export default function HrProcessWorkspace() {
  const { t } = useLang();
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
  const [pendingIssue, setPendingIssue] = useState<string | null>(null);
  const analysis = useMemo(() => analyzeHrProcess(original), [original]);
  const proposedAnalysis = useMemo(() => analyzeHrProcess(proposal), [proposal]);
  const updateDraft = (target: 'original' | 'proposal', patch: Partial<HrProcessDraft>) => {
    const update = (draft: HrProcessDraft) => ({ ...draft, ...patch });
    if (target === 'original') setOriginal(update); else setProposal(update);
  };
  const updateStep = (target: 'original' | 'proposal', id: string, patch: Partial<HrProcessStep>) => {
    const setter = target === 'original' ? setOriginal : setProposal;
    setter((draft) => ({ ...draft, steps: draft.steps.map((step) => step.id === id ? { ...step, ...patch } : step) }));
  };
  const addStep = () => setProposal((draft) => ({ ...draft, steps: [...draft.steps, newStep(draft.steps.length)] }));
  const moveStep = (id: string, direction: -1 | 1) => setProposal((draft) => {
    const index = draft.steps.findIndex((step) => step.id === id);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= draft.steps.length) return draft;
    const steps = [...draft.steps];
    [steps[index], steps[next]] = [steps[next], steps[index]];
    return { ...draft, steps };
  });
  const applySuggestion = (issueId: string) => {
    const issue = analysis.issues.find((item) => item.id === issueId);
    if (!issue) return;
    setProposal((draft) => ({
      ...draft,
      steps: issue.kind === 'duplicateActivity' && issue.affectedStepIds.length > 1
        ? draft.steps.filter((step) => step.id !== issue.affectedStepIds[issue.affectedStepIds.length - 1])
        : draft.steps.map((step) => issue.affectedStepIds.includes(step.id) && issue.kind === 'missingOwner' ? { ...step, responsibleRole: t('hrAlpha.process.defaultOwner') } : step),
    }));
    setPendingIssue(null);
  };
  const renderDraftFields = (target: 'original' | 'proposal', draft: HrProcessDraft) => (
    <>
    <label>{t('hrAlpha.process.name')}<input value={draft.name} onChange={(event) => updateDraft(target, { name: event.target.value })} /></label>
      <label>{t('hrAlpha.process.objective')}<textarea value={draft.objective} onChange={(event) => updateDraft(target, { objective: event.target.value })} /></label>
      {draft.steps.map((step, index) => <fieldset key={step.id}>
        <legend>{t('hrAlpha.process.step')} {index + 1}</legend>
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
          <button type="button" onClick={() => setProposal((current) => ({ ...current, steps: current.steps.filter((item) => item.id !== step.id) }))}>{t('hrAlpha.process.removeStep')}</button>
        </div>}
      </fieldset>)}
      {target === 'proposal' && <button type="button" onClick={addStep}>{t('hrAlpha.process.addStep')}</button>}
    </>
  );

  return <section className="hr-alpha-workspace" aria-labelledby="hr-process-title">
    <h2 id="hr-process-title">{t('hrAlpha.process.heading')}</h2>
    <p>{t('hrAlpha.process.localOnly')}</p>
    <button type="button" onClick={() => { const example = buildExample(); setOriginal(example); setProposal(cloneDraft(example)); setPendingIssue(null); }}>{t('hrAlpha.process.reset')}</button>
    <div className="hr-alpha-process__compare">
      <article><h3>{t('hrAlpha.process.original')}</h3>{renderDraftFields('original', original)}</article>
      <article><h3>{t('hrAlpha.process.proposal')}</h3>{renderDraftFields('proposal', proposal)}</article>
    </div>
    <section className="hr-alpha-process__analysis" aria-label={t('hrAlpha.process.originalAnalysis')}><h3>{t('hrAlpha.process.originalAnalysis')}</h3>
      {analysis.issues.length === 0 && <p>{t('hrAlpha.process.noIssues')}</p>}
      {analysis.issues.map((issue) => <article key={issue.id}><strong>{t(`hrAlpha.process.issueKind.${issue.kind}`)}</strong><p>{t(`hrAlpha.process.issueExplain.${issue.kind}`, { count: issue.affectedStepIds.length })}</p><p>{t(`hrAlpha.process.issueSuggestion.${issue.kind}`)}</p>
        {issue.kind !== 'potentialBottleneck' && <button type="button" onClick={() => setPendingIssue(issue.id)}>{t('hrAlpha.process.applyToProposal')}</button>}
        {pendingIssue === issue.id && <div role="alertdialog" aria-label={t('hrAlpha.process.confirmTitle')}><p>{t('hrAlpha.process.confirmText')}</p><button type="button" onClick={() => applySuggestion(issue.id)}>{t('hrAlpha.process.confirmApply')}</button><button type="button" onClick={() => setPendingIssue(null)}>{t('hrAlpha.process.cancel')}</button></div>}
      </article>)}
    </section>
    <section className="hr-alpha-process__analysis" aria-label={t('hrAlpha.process.proposalAnalysis')}><h3>{t('hrAlpha.process.proposalAnalysis')}</h3>
      {proposedAnalysis.issues.length === 0 ? <p>{t('hrAlpha.process.noIssues')}</p> : proposedAnalysis.issues.map((issue) => <article key={issue.id}><strong>{t(`hrAlpha.process.issueKind.${issue.kind}`)}</strong><p>{t(`hrAlpha.process.issueExplain.${issue.kind}`, { count: issue.affectedStepIds.length })}</p><p>{t(`hrAlpha.process.issueSuggestion.${issue.kind}`)}</p></article>)}
    </section>
  </section>;
}
