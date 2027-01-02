import { useEffect, useMemo, useState } from 'react';
import { useLang } from '../i18n';
import type { HrProcessDraft } from '../lib/hrAlphaContracts';
import type { HrApprovalMode, HrApprovalStage } from '../lib/hrExpansionContracts';
import { analyzeHrApprovalWorkflow } from '../lib/hrApprovalWorkflow';

export interface HrApprovalWorkflowPanelProps {
  /** Read-only source process; this panel never writes to it. */
  process: HrProcessDraft;
  /** Optional initial approval modes; local UI state starts from this prop. */
  modeByStepId?: Readonly<Record<string, HrApprovalMode>>;
  onSnapshotChange?: (analysis: ReturnType<typeof analyzeHrApprovalWorkflow>) => void;
}

/**
 * Local, deterministic visualisation of an HR approval workflow plus its
 * analysis findings and suggestions. Sequential/parallel toggling is local
 * component state only (initialised from the prop, never persisted), and the
 * panel performs no fetch, storage write, AI request or process execution.
 * Suggestions are displayed for human review and are never executed here;
 * mandatory approvals are never removed or relaxed.
 */
export default function HrApprovalWorkflowPanel({ process, modeByStepId, onSnapshotChange }: HrApprovalWorkflowPanelProps) {
  const { t } = useLang();
  const [localModes, setLocalModes] = useState<Readonly<Record<string, HrApprovalMode>>>(() => ({
    ...(modeByStepId ?? {}),
  }));
  useEffect(() => {
    setLocalModes({ ...(modeByStepId ?? {}) });
  }, [modeByStepId]);

  const analysis = useMemo(
    () => analyzeHrApprovalWorkflow({ process, modeByStepId: localModes }),
    [process, localModes],
  );
  useEffect(() => {
    onSnapshotChange?.(analysis);
  }, [analysis, onSnapshotChange]);

  const stageById = new Map<string, HrApprovalStage>(analysis.stages.map((stage) => [stage.id, stage]));
  const label = (stage: HrApprovalStage): string => stage.title.trim() || t('hr03.common.unnamedStep');
  const stageLabel = (id: string): string => {
    const stage = stageById.get(id);
    return stage ? label(stage) : t('hr03.common.unnamedStep');
  };
  const dependencyTitles = (stage: HrApprovalStage): string =>
    stage.dependsOnStageIds.map((id) => stageLabel(id)).join(', ');

  const setStageMode = (sourceStepId: string, mode: HrApprovalMode): void => {
    setLocalModes((previous) => ({ ...previous, [sourceStepId]: mode }));
  };

  const suggestionKey = (id: string): string => {
    if (id.startsWith('evaluate-parallel-approval-')) return 'hr03.approval.suggestion.parallelPair';
    if (id === 'assign-missing-responsibility') return 'hr03.approval.suggestion.missingResponsibility';
    if (id === 'clarify-required-inputs') return 'hr03.approval.suggestion.missingInputs';
    if (id === 'review-sequential-approval-chain') return 'hr03.approval.suggestion.sequentialChain';
    return 'hr03.approval.suggestion.fanOut';
  };

  const renderStage = (stage: HrApprovalStage, index: number) => (
    <article
      key={stage.id}
      id={`hr-search-approval-${stage.sourceStepId}`}
      data-testid="hr-approval-stage"
      data-stage-id={stage.id}
      data-source-step-id={stage.sourceStepId}
      data-mode={stage.mode}
    >
      <h4>{t('hrAlpha.approval.stage', { index: index + 1 })}</h4>
      <p data-testid="hr-approval-stage-title">{label(stage)}</p>
      <p>
        {t('hrAlpha.approval.role')}:{' '}
        {stage.responsibleRole.trim() || t('hrAlpha.approval.valueMissing')}
      </p>
      <p data-testid="hr-approval-stage-inputs">
        {t('hrAlpha.approval.inputs')}: {stage.requiredInputs.trim() || t('hrAlpha.approval.valueMissing')}
      </p>
      <p data-testid="hr-approval-stage-dependencies">
        {t('hrAlpha.approval.dependencies')}:{' '}
        {stage.dependsOnStageIds.length > 0 ? dependencyTitles(stage) : t('hrAlpha.approval.noDependencies')}
      </p>
      <p>{t('hrAlpha.approval.sourceStep')}: {label(stage)}</p>
      <p data-testid="hr-approval-stage-mode" data-mode={stage.mode}>
        {stage.mode === 'parallel' ? t('hrAlpha.approval.modeParallel') : t('hrAlpha.approval.modeSequential')}
      </p>
      <div role="group" aria-label={t('hrAlpha.approval.modeToggle', { title: label(stage) })}>
        <button
          type="button"
          data-testid={`hr-approval-mode-sequential-${stage.sourceStepId}`}
          aria-pressed={stage.mode === 'sequential'}
          onClick={() => setStageMode(stage.sourceStepId, 'sequential')}
        >
          {t('hrAlpha.approval.modeSequential')}
        </button>
        <button
          type="button"
          data-testid={`hr-approval-mode-parallel-${stage.sourceStepId}`}
          aria-pressed={stage.mode === 'parallel'}
          onClick={() => setStageMode(stage.sourceStepId, 'parallel')}
        >
          {t('hrAlpha.approval.modeParallel')}
        </button>
      </div>
    </article>
  );

  const renderIdList = (testId: string, ids: readonly string[], emptyKey: string) =>
    ids.length === 0 ? (
      <p data-testid={`${testId}-none`}>{t(emptyKey)}</p>
    ) : (
      <ul data-testid={testId}>
        {ids.map((id) => (
          <li key={id} data-testid={`${testId}-item`} data-stage-id={id}>
            {stageLabel(id)}
          </li>
        ))}
      </ul>
    );

  return (
    <section
      className="hr-alpha-workspace"
      data-testid="hr-approval-workflow-panel"
      aria-labelledby="hr-approval-workflow-title"
    >
      <h2 id="hr-approval-workflow-title" data-dialog-return-focus tabIndex={-1}>{t('hrAlpha.approval.heading')}</h2>
      <p data-testid="hr-approval-local-notice">{t('hrAlpha.approval.localOnly')}</p>
      <p data-testid="hr-approval-mode-notice">{t('hrAlpha.approval.modeLocalNote')}</p>

      <section aria-label={t('hrAlpha.approval.stagesHeading')} data-testid="hr-approval-stages">
        <h3>{t('hrAlpha.approval.stagesHeading')}</h3>
        {analysis.stages.length === 0 ? (
          <p data-testid="hr-approval-no-stages">{t('hrAlpha.approval.noStages')}</p>
        ) : (
          <div className="hr-alpha-demo__shortcuts" data-testid="hr-approval-stage-grid">
            {analysis.stages.map(renderStage)}
          </div>
        )}
      </section>

      <section
        className="hr-alpha-process__analysis"
        data-testid="hr-approval-analysis"
        aria-label={t('hrAlpha.approval.analysisHeading')}
      >
        <h3>{t('hrAlpha.approval.analysisHeading')}</h3>

        <h4>{t('hrAlpha.approval.missingResponsibilitiesHeading')}</h4>
        {renderIdList(
          'hr-approval-missing-responsibilities',
          analysis.missingResponsibilities,
          'hrAlpha.approval.missingResponsibilitiesNone',
        )}

        <h4>{t('hrAlpha.approval.bottlenecksHeading')}</h4>
        {renderIdList('hr-approval-bottlenecks', analysis.potentialBottlenecks, 'hrAlpha.approval.bottlenecksNone')}

        <h4>{t('hrAlpha.approval.suggestionsHeading')}</h4>
        {analysis.suggestions.length === 0 ? (
          <p data-testid="hr-approval-suggestions-none">{t('hrAlpha.approval.suggestionsNone')}</p>
        ) : (
          <div id="hr-search-approval-suggestions" data-testid="hr-approval-suggestions">
            {analysis.suggestions.map((suggestion) => (
              <article
                key={suggestion.id}
                data-testid="hr-approval-suggestion"
                data-suggestion-id={suggestion.id}
              >
                <p>{t(suggestionKey(suggestion.id))}</p>
                <p>{t('hrAlpha.approval.suggestionSources')}</p>
                <ul data-testid="hr-approval-suggestion-sources">
                  {suggestion.sourceStageIds.map((id) => (
                    <li key={id} data-stage-id={id}>
                      {stageLabel(id)}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
