import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useLang } from '../i18n';
import { fileSizeLocale, formatFileSize } from '../lib/fileSize';
import {
  analyzeHrMocefImportFile,
  HrMocefImportError,
  type HrMocefImportAnalysis,
  type HrMocefImportErrorCode,
} from '../lib/mocef/hr/importAnalysis';
import {
  planHrMocefImportApplication,
  type HrMocefApplyContext,
  type HrMocefApplyEntry,
  type HrMocefApplyPlan,
  type HrMocefApplyStatus,
} from '../lib/mocef/hr/importApplyPlan';
import { HR_MOCEF_CATEGORIES, type HrMocefCategory } from '../lib/mocef/hr/types';
import { useAccessibleDialog } from '../lib/useAccessibleDialog';

interface Props {
  active: boolean;
  resetGeneration: number;
  applyContext?: HrMocefApplyContext;
  onApplyImport?: (plan: HrMocefApplyPlan) => boolean;
}

type ImportState =
  | { kind: 'idle'; notice?: 'cancelled' | 'applied' }
  | { kind: 'choosing' }
  | { kind: 'reading'; fileName: string; fileSize: number }
  | { kind: 'error'; fileName: string; fileSize: number; stage: 'INVALID_FILE' | 'INVALID_FORMAT' | 'INVALID_CONTRACT'; code: HrMocefImportErrorCode }
  | { kind: 'ready'; analysis: HrMocefImportAnalysis };

const APPLY_STATUS_LABELS: Record<HrMocefApplyStatus, string> = {
  NEU: 'NEU',
  UNVERAENDERT: 'UNVERÄNDERT',
  KONFLIKT: 'KONFLIKT',
  NICHT_UEBERNEHMBAR: 'NICHT ÜBERNEHMBAR',
};

const CATEGORY_LABEL_KEYS: Record<HrMocefCategory, string> = {
  'HR-JOB': 'workspace.hr.nav.recruiting',
  'HR-REQ': 'workspace.hr.nav.hrIntelligence',
  'HR-NW': 'hrAlpha.work.title',
  'HR-INT': 'hrAlpha.interview.title',
  'HR-PROC': 'workspace.hr.nav.processManagement',
  'HR-DEAD': 'hrAlpha.deadline.heading',
  'HR-COM': 'workspace.hr.nav.communication',
  'HR-APP': 'hrAlpha.approval.heading',
  'HR-REP': 'hr03.dashboard.heading',
};

type ImportFailureStage = Extract<ImportState, { kind: 'error' }>['stage'];

const errorKey = (stage: ImportFailureStage, code: HrMocefImportErrorCode): string => {
  if (stage === 'INVALID_FILE') {
    if (code === 'FILE_TOO_LARGE') return 'workspace.hr.dataWorkspace.import.error.tooLarge';
    if (code === 'INVALID_UTF8') return 'workspace.hr.dataWorkspace.import.error.invalidUtf8';
    if (code === 'MULTIPLE_BOM') return 'workspace.hr.dataWorkspace.import.error.multipleBom';
    if (code === 'EMPTY_FILE') return 'workspace.hr.dataWorkspace.import.error.emptyFile';
    return 'workspace.hr.dataWorkspace.import.error.fileRead';
  }
  if (code === 'UNSUPPORTED_EXTENSION') return 'workspace.hr.dataWorkspace.import.error.unsupportedExtension';
  if (code === 'EXTENSION_CONTENT_MISMATCH') return 'workspace.hr.dataWorkspace.import.error.extensionMismatch';
  if (code === 'AMBIGUOUS_CONTENT') return 'workspace.hr.dataWorkspace.import.error.ambiguous';
  if (stage === 'INVALID_CONTRACT') return 'workspace.hr.dataWorkspace.import.error.invalidContract';
  return 'workspace.hr.dataWorkspace.import.error.invalidFormat';
};

const formatApplyValue = (value: unknown): string => {
  if (value === undefined) return '—';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
};

const applyEntryFieldLabel = (
  entry: HrMocefApplyEntry,
  t: (key: string, vars?: Record<string, string | number>) => string,
): string =>
  entry.field === 'dataset'
    ? t('workspace.hr.dataWorkspace.import.apply.field.dataset')
    : entry.field;

export default function HrMocefImportSection({
  active,
  resetGeneration,
  applyContext,
  onApplyImport,
}: Props) {
  const { t, lang } = useLang();
  const [state, setState] = useState<ImportState>({ kind: 'idle' });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [applyError, setApplyError] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const readEpoch = useRef(0);
  const fileDialogPending = useRef(false);
  const lastResetGeneration = useRef(resetGeneration);
  const cancelFocusTimer = useRef<number | null>(null);
  const applyGuard = useRef(false);

  const clearState = (notice?: 'cancelled' | 'applied') => {
    readEpoch.current += 1;
    fileDialogPending.current = false;
    applyGuard.current = false;
    if (cancelFocusTimer.current !== null) {
      window.clearTimeout(cancelFocusTimer.current);
      cancelFocusTimer.current = null;
    }
    if (inputRef.current) inputRef.current.value = '';
    setConfirmOpen(false);
    setApplyError(false);
    setState({ kind: 'idle', ...(notice ? { notice } : {}) });
  };

  useAccessibleDialog(dialogRef, confirmOpen, () => setConfirmOpen(false));

  useEffect(() => {
    if (resetGeneration <= lastResetGeneration.current) return;
    lastResetGeneration.current = resetGeneration;
    clearState();
  }, [resetGeneration]);

  useEffect(() => {
    if (active) return;
    clearState();
  }, [active]);

  useEffect(() => {
    const handleWindowFocus = () => {
      if (!fileDialogPending.current) return;
      const chooserEpoch = readEpoch.current;
      cancelFocusTimer.current = window.setTimeout(() => {
        cancelFocusTimer.current = null;
        if (!fileDialogPending.current || readEpoch.current !== chooserEpoch) return;
        clearState('cancelled');
      }, 0);
    };
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      readEpoch.current += 1;
      fileDialogPending.current = false;
      window.removeEventListener('focus', handleWindowFocus);
      if (cancelFocusTimer.current !== null) window.clearTimeout(cancelFocusTimer.current);
    };
  }, []);

  const applyPlan = useMemo(() => {
    if (state.kind !== 'ready' || !applyContext || !onApplyImport) return null;
    return planHrMocefImportApplication(state.analysis.document, applyContext);
  }, [state, applyContext, onApplyImport]);

  const handleFileClick = () => {
    readEpoch.current += 1;
    fileDialogPending.current = true;
    applyGuard.current = false;
    setConfirmOpen(false);
    setApplyError(false);
    setState({ kind: 'choosing' });
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    fileDialogPending.current = false;
    applyGuard.current = false;
    setConfirmOpen(false);
    setApplyError(false);
    if (cancelFocusTimer.current !== null) {
      window.clearTimeout(cancelFocusTimer.current);
      cancelFocusTimer.current = null;
    }
    event.currentTarget.value = '';
    if (!file) {
      clearState('cancelled');
      return;
    }

    const requestEpoch = ++readEpoch.current;
    setState({ kind: 'reading', fileName: file.name, fileSize: file.size });
    try {
      const analysis = await analyzeHrMocefImportFile(file);
      if (requestEpoch !== readEpoch.current) return;
      setState({ kind: 'ready', analysis });
    } catch (error) {
      if (requestEpoch !== readEpoch.current) return;
      if (error instanceof HrMocefImportError) {
        setState({
          kind: 'error',
          fileName: file.name,
          fileSize: file.size,
          stage: error.stage,
          code: error.code,
        });
      } else {
        setState({ kind: 'error', fileName: file.name, fileSize: file.size, stage: 'INVALID_FILE', code: 'FILE_READ_FAILED' });
      }
    }
  };

  const handleConfirmApply = () => {
    if (!applyPlan || !applyPlan.canApply || !onApplyImport || applyGuard.current) return;
    applyGuard.current = true;
    let applied = false;
    try {
      applied = onApplyImport(applyPlan);
    } catch {
      applied = false;
    }
    if (applied) {
      clearState('applied');
      applyGuard.current = true;
    } else {
      applyGuard.current = false;
      setConfirmOpen(false);
      setApplyError(true);
    }
  };

  const fileSizeText = (size: number): string => formatFileSize(size, fileSizeLocale(lang));
  const applySummaryText = applyPlan
    ? t('workspace.hr.dataWorkspace.import.apply.summary', {
      newCount: applyPlan.summary.new,
      unchangedCount: applyPlan.summary.unchanged,
      conflictCount: applyPlan.summary.conflict,
      notApplicableCount: applyPlan.summary.notApplicable,
    })
    : '';

  return (
    <section className="hr-data-workspace__import" aria-labelledby="hr-data-workspace-import-title" data-hr-import>
      <h3 id="hr-data-workspace-import-title">{t('workspace.hr.dataWorkspace.import.title')}</h3>
      <p className="field-hint">{t('workspace.hr.dataWorkspace.import.hint')}</p>
      <p className="field-hint" data-hr-import-local-only>{t('workspace.hr.dataWorkspace.import.localOnly')}</p>
      <p className="field-hint" data-hr-import-size-limit>{t('workspace.hr.dataWorkspace.import.sizeLimit')}</p>

      <label className="hr-data-workspace__import-file" htmlFor="hr-mocef-import-file">
        <span>{t('workspace.hr.dataWorkspace.import.fileLabel')}</span>
        <input
          ref={inputRef}
          id="hr-mocef-import-file"
          type="file"
          accept=".json,.md,application/json,text/markdown,text/plain"
          onClick={handleFileClick}
          onChange={(event) => { void handleFileChange(event); }}
          data-hr-import-file-input
          data-testid="hr-mocef-import-file"
        />
      </label>

      {state.kind === 'choosing' ? (
        <p className="field-hint" role="status" data-hr-import-status="choosing">{t('workspace.hr.dataWorkspace.import.choosing')}</p>
      ) : null}
      {state.kind === 'reading' ? (
        <p className="field-hint" role="status" data-hr-import-status="reading">{t('workspace.hr.dataWorkspace.import.reading', { fileName: state.fileName })}</p>
      ) : null}
      {state.kind === 'idle' && state.notice ? (
        <p className="field-hint" role="status" data-hr-import-status={state.notice}>
          {t(state.notice === 'cancelled'
            ? 'workspace.hr.dataWorkspace.import.cancelled'
            : 'workspace.hr.dataWorkspace.import.applied')}
        </p>
      ) : null}

      {state.kind === 'error' ? (
        <div className="hr-data-workspace__import-error" role="alert" data-hr-import-error={state.stage}>
          <strong>{t(errorKey(state.stage, state.code))}</strong>
          <dl className="hr-data-workspace__import-summary">
            <div><dt>{t('workspace.hr.dataWorkspace.import.fileName')}</dt><dd>{state.fileName}</dd></div>
            <div><dt>{t('workspace.hr.dataWorkspace.import.fileSize')}</dt><dd>{fileSizeText(state.fileSize)}</dd></div>
          </dl>
          <button type="button" className="btn-ghost" onClick={() => clearState()} data-hr-import-clear>
            {t('workspace.hr.dataWorkspace.import.clear')}
          </button>
        </div>
      ) : null}

      {state.kind === 'ready' ? (
        <>
          <dl className="hr-data-workspace__import-summary" data-hr-import-file-info>
            <div><dt>{t('workspace.hr.dataWorkspace.import.fileName')}</dt><dd>{state.analysis.fileName}</dd></div>
            <div><dt>{t('workspace.hr.dataWorkspace.import.fileSize')}</dt><dd>{fileSizeText(state.analysis.fileSize)}</dd></div>
            <div><dt>{t('workspace.hr.dataWorkspace.import.format')}</dt><dd>{t(state.analysis.format === 'json' ? 'workspace.hr.dataWorkspace.import.formatJson' : 'workspace.hr.dataWorkspace.import.formatMarkdown')}</dd></div>
            <div><dt>{t('workspace.hr.dataWorkspace.import.contract')}</dt><dd>{state.analysis.document.format}</dd></div>
            <div><dt>{t('workspace.hr.dataWorkspace.import.version')}</dt><dd>{state.analysis.document.schemaVersion}</dd></div>
            <div><dt>{t('workspace.hr.dataWorkspace.import.categories')}</dt><dd>{state.analysis.categoryCount}</dd></div>
            <div><dt>{t('workspace.hr.dataWorkspace.import.datasets')}</dt><dd>{state.analysis.datasetCount}</dd></div>
            <div><dt>{t('workspace.hr.dataWorkspace.import.fields')}</dt><dd>{state.analysis.fieldCount}</dd></div>
          </dl>

          <section aria-labelledby="hr-mocef-import-validation-title" data-hr-import-validation>
            <h4 id="hr-mocef-import-validation-title">{t('workspace.hr.dataWorkspace.import.validation.title')}</h4>
            <ul className="hr-data-workspace__import-status-list">
              <li data-hr-import-format-status={state.analysis.formatStatus}>
                <strong>{t('workspace.hr.dataWorkspace.import.validation.format')}</strong>
                <span>{t('workspace.hr.dataWorkspace.import.validation.valid')}</span>
              </li>
              <li data-hr-import-contract-status={state.analysis.contractStatus}>
                <strong>{t('workspace.hr.dataWorkspace.import.validation.contract')}</strong>
                <span>{t('workspace.hr.dataWorkspace.import.validation.valid')}</span>
              </li>
              <li data-hr-import-semantic-status={state.analysis.semanticStatus}>
                <strong>{t('workspace.hr.dataWorkspace.import.validation.semantic')}</strong>
                <span>{t(`workspace.hr.dataWorkspace.import.validation.${state.analysis.semanticStatus.toLowerCase()}`)}</span>
              </li>
            </ul>
            <p className="field-hint" role="status" data-hr-import-read-only-result>
              {t(applyPlan
                ? 'workspace.hr.dataWorkspace.import.previewOnlyResult'
                : 'workspace.hr.dataWorkspace.import.readOnlyResult')}
            </p>
          </section>

          {state.analysis.findings.length > 0 ? (
            <section className="hr-data-workspace__import-findings" aria-labelledby="hr-mocef-import-findings-title" data-hr-import-findings>
              <h4 id="hr-mocef-import-findings-title">{t('workspace.hr.dataWorkspace.import.findings.title')}</h4>
              <ul>
                {state.analysis.findings.map((finding, index) => (
                  <li key={`${finding.datasetId}-${finding.field}-${index}`} data-hr-import-finding={finding.status}>
                    <strong>{t(`workspace.hr.dataWorkspace.import.validation.${finding.status.toLowerCase()}`)}</strong>
                    <span>{t(CATEGORY_LABEL_KEYS[finding.category])} · {finding.datasetId} · {finding.field}</span>
                    {finding.missingDatasetIds?.length ? (
                      <span>{t('workspace.hr.dataWorkspace.import.findings.missingDatasets', { datasetIds: finding.missingDatasetIds.join(', ') })}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {applyPlan ? (
            <section className="hr-data-workspace__import-apply" aria-labelledby="hr-mocef-import-apply-title" data-hr-import-apply-plan>
              <h4 id="hr-mocef-import-apply-title">{t('workspace.hr.dataWorkspace.import.apply.title')}</h4>
              <p className="field-hint">{t('workspace.hr.dataWorkspace.import.apply.hint')}</p>
              {applyPlan.recomputedCategories.length > 0 ? (
                <p className="field-hint" data-hr-import-apply-recomputed>
                  {t('workspace.hr.dataWorkspace.import.apply.derivedHint', {
                    categories: applyPlan.recomputedCategories.map((category) => t(CATEGORY_LABEL_KEYS[category])).join(', '),
                  })}
                </p>
              ) : null}
              <p className="field-hint" data-hr-import-apply-summary>{applySummaryText}</p>
              <ul className="hr-data-workspace__import-apply-list">
                {applyPlan.entries.map((entry) => (
                  <li
                    key={entry.key}
                    data-hr-import-apply-entry={entry.status}
                    data-hr-import-apply-blocking={entry.blocking ? 'true' : 'false'}
                  >
                    <div className="hr-data-workspace__import-apply-heading">
                      <strong data-hr-import-apply-status>{APPLY_STATUS_LABELS[entry.status]}</strong>
                      <span>
                        {t(CATEGORY_LABEL_KEYS[entry.category])} · {entry.datasetId} · {applyEntryFieldLabel(entry, t)}
                      </span>
                    </div>
                    {entry.reason ? (
                      <p
                        className="field-hint"
                        data-hr-import-apply-reason={entry.reason}
                      >
                        {t(`workspace.hr.dataWorkspace.import.apply.reason.${entry.reason}`)}
                      </p>
                    ) : null}
                    {entry.before !== undefined || entry.after !== undefined ? (
                      <dl className="hr-data-workspace__import-apply-diff">
                        <div>
                          <dt>{t('workspace.hr.dataWorkspace.import.apply.before')}</dt>
                          <dd><pre>{formatApplyValue(entry.before)}</pre></dd>
                        </div>
                        <div>
                          <dt>{t('workspace.hr.dataWorkspace.import.apply.after')}</dt>
                          <dd><pre>{formatApplyValue(entry.after)}</pre></dd>
                        </div>
                      </dl>
                    ) : null}
                  </li>
                ))}
              </ul>
              {!applyPlan.canApply && applyPlan.blockedReason ? (
                <p
                  className="hr-data-workspace__import-apply-blocked"
                  role="status"
                  data-hr-import-apply-blocked={applyPlan.blockedReason}
                >
                  {t(`workspace.hr.dataWorkspace.import.apply.blocked.${applyPlan.blockedReason}`)}
                </p>
              ) : null}
              {applyError ? (
                <p className="hr-data-workspace__import-apply-blocked" role="alert" data-hr-import-apply-error>
                  {t('workspace.hr.dataWorkspace.import.apply.error')}
                </p>
              ) : null}
              <button
                type="button"
                className="letter-btn"
                data-hr-import-apply-button
                data-dialog-return-focus
                disabled={!applyPlan.canApply}
                onClick={() => {
                  setApplyError(false);
                  setConfirmOpen(true);
                }}
              >
                {t('workspace.hr.dataWorkspace.import.apply.button')}
              </button>
            </section>
          ) : null}

          <section className="hr-data-workspace__import-content" aria-labelledby="hr-mocef-import-content-title" data-hr-import-content data-testid="hr-mocef-import-content">
            <h4 id="hr-mocef-import-content-title">{t('workspace.hr.dataWorkspace.import.content.title')}</h4>
            {HR_MOCEF_CATEGORIES.filter((category) => state.analysis.document.datasets.some((dataset) => dataset.category === category)).map((category) => (
              <section key={category} className="hr-data-workspace__import-category" data-hr-import-category={category}>
                <h5>{t(CATEGORY_LABEL_KEYS[category])}</h5>
                {state.analysis.document.datasets.filter((dataset) => dataset.category === category).map((dataset) => (
                  <article key={dataset.datasetId} className="hr-data-workspace__import-dataset" data-hr-import-dataset={dataset.datasetId}>
                    <h6>{dataset.title}</h6>
                    <dl className="hr-data-workspace__import-summary">
                      <div><dt>{t('workspace.hr.dataWorkspace.import.datasetId')}</dt><dd>{dataset.datasetId}</dd></div>
                      <div><dt>{t('workspace.hr.dataWorkspace.import.origin')}</dt><dd>{t(`workspace.hr.dataWorkspace.origin.${dataset.origin.kind}`)}</dd></div>
                      <div><dt>{t('workspace.hr.dataWorkspace.import.sensitivity')}</dt><dd>{t(`workspace.hr.dataWorkspace.sensitivity.${dataset.sensitivity}`)}</dd></div>
                      <div><dt>{t('workspace.hr.dataWorkspace.import.includedFields')}</dt><dd>{dataset.includedFields.join(', ')}</dd></div>
                    </dl>
                    <details>
                      <summary>{t('workspace.hr.dataWorkspace.import.content.expand')}</summary>
                      <pre>{JSON.stringify(dataset.content, null, 2)}</pre>
                    </details>
                  </article>
                ))}
              </section>
            ))}
          </section>

          <button type="button" className="btn-ghost" onClick={() => clearState()} data-hr-import-clear>
            {t('workspace.hr.dataWorkspace.import.clear')}
          </button>

          {applyPlan && confirmOpen ? (
            <div className="hr-data-workspace__export-dialog-backdrop">
              <div
                ref={dialogRef}
                className="hr-data-workspace__export-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="hr-mocef-apply-dialog-title"
                aria-describedby="hr-mocef-apply-dialog-body"
                tabIndex={-1}
                data-hr-import-apply-dialog
              >
                <h3 id="hr-mocef-apply-dialog-title">{t('workspace.hr.dataWorkspace.import.apply.dialogTitle')}</h3>
                <p id="hr-mocef-apply-dialog-body">
                  {t('workspace.hr.dataWorkspace.import.apply.dialogBody', { summary: applySummaryText })}
                </p>
                <div className="hr-data-workspace__export-dialog-actions">
                  <button
                    type="button"
                    className="btn-ghost"
                    data-dialog-initial-focus
                    data-hr-import-apply-cancel
                    onClick={() => setConfirmOpen(false)}
                  >
                    {t('workspace.hr.dataWorkspace.import.apply.dialogCancel')}
                  </button>
                  <button
                    type="button"
                    className="letter-btn"
                    data-hr-import-apply-confirm
                    onClick={handleConfirmApply}
                  >
                    {t('workspace.hr.dataWorkspace.import.apply.dialogConfirm')}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
