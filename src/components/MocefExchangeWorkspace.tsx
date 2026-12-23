import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import type { ApplicationRepository } from "../lib/applications/repositoryTypes";
import type { SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { useLang } from "../i18n";
import { parseMocefMarkdown } from "../lib/mocef/parser";
import { fileSizeLocale, formatFileSize } from "../lib/fileSize";
import {
  buildChangesTemplate,
  buildConflictReport,
  buildPortfolioFiles,
  buildSyntheticExample,
  buildTemplate,
  collectAllApplications,
  type MocefConflictReportInput,
  type MocefExportSelection,
} from "../lib/mocef/export";
import {
  applyMocefImport,
  isBlockingPreview,
  previewMocefImport,
  type MocefPreview,
  type MocefPreviewItem,
} from "../lib/mocef/preview";
import {
  buildMocefImportPresentation,
  diagnoseConflictSafeReason,
  MOCEF_POLICY_SAFE_REASON,
  type MocefImportPresentationItem,
} from "../lib/mocef/importPresentation";
import type { MocefApplicationDocument, MocefStorage } from "../lib/mocef/types";
import { compareMocefPortfolio, type MocefPortfolioComparison, type MocefPortfolioOptionalGroup } from "../lib/mocef/portfolio";
import {
  parseProfileRouteState,
  writeProfileRouteState,
  type ProfileMocefTab,
} from "../lib/profileRoute";
import MocefHelpDialog from "./MocefHelpDialog";
import MocefWorkflowPanel from "./MocefWorkflowPanel";
import ExchangeImportDialog from "./ExchangeImportDialog";
import {
  detectExchangeImport,
  mocefImportErrorKey,
  type DetectedExchangeImport,
  type ExchangeImportFilePayload,
  type ExchangeImportTarget,
  type ExchangeIncomingImport,
} from "../lib/import/exchangeImportDetection";

interface Props {
  repository: ApplicationRepository;
  applications: SessionApplicationV1[];
  storageMode: "session" | "remote";
  /** Identity/context key bound into preview/apply/workflow fingerprints. */
  contextKey?: string;
  onChanged?: () => void;
  /** Optional: lets the surrounding area follow the workspace open/closed state. */
  onOpenChange?: (open: boolean) => void;
  /** Optional: propagates unsaved workflow-form input to the surrounding area. */
  onDirtyChange?: (dirty: boolean) => void;
  /** Optional: transient jump-navigation highlight on the workspace section. */
  jumpHighlighted?: boolean;
  /** Optional: incrementing value requests opening the workspace (area navigation). */
  openRequest?: number;
  /** Optional: incrementing value requests closing the workspace (area navigation). */
  closeRequest?: number;
  /** Optional: incrementing value requests an already-confirmed close/discard (no second prompt). */
  confirmedCloseRequest?: number;
  /** Optional: reports whether a parent close request actually closed the workspace. */
  onCloseResult?: (closed: boolean) => void;
  /** Optional: incrementing value requests collapsing the workspace without discarding input. */
  collapseRequest?: number;
  /** Optional: reports whether a parent collapse request collapsed the workspace. */
  onCollapseResult?: (collapsed: boolean) => void;
  /** Optional: forwards a file detected for the other target area. */
  onOpenExternalImport?: (target: ExchangeImportTarget, file: ExchangeImportFilePayload) => boolean | void;
  /** Optional: an import handed over from the other exchange area. */
  incomingImport?: ExchangeIncomingImport | null;
  /** Optional: acknowledges a consumed incoming import. */
  onIncomingImportHandled?: (id: number) => void;
}

function downloadFile(fileName: string, markdown: string) {
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function statusLabel(t: (key: string) => string, status: MocefPreviewItem["status"]): string {
  return t(`mocef.preview.status.${status}`);
}

function formatSelectionDate(value: string | undefined, locale: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

function formatSelectionApplicationDate(value: string | undefined, locale: string): string | null {
  if (!value) return null;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    if (Number.isFinite(date.getTime())) {
      return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(date);
    }
  }
  return formatSelectionDate(value, locale);
}

const CONFLICT_EXPLANATION_KEYS: Record<string, string> = {
  duplicate: "mocef.conflict.explain.duplicate",
  version_conflict: "mocef.conflict.explain.version_conflict",
  unknown_target: "mocef.conflict.explain.unknown_target",
  storage_conflict: "mocef.conflict.explain.storage_conflict",
  unsupported: "mocef.conflict.explain.unsupported",
  blocked: "mocef.conflict.explain.blocked",
};

// Status-specific safe next action shown inline below the cause so the
// diagnosis is possible without downloading a conflict report.
const CONFLICT_NEXT_KEYS: Record<string, string> = {
  duplicate: "mocef.conflict.next.duplicate",
  version_conflict: "mocef.conflict.next.version_conflict",
  unknown_target: "mocef.conflict.next.unknown_target",
  storage_conflict: "mocef.conflict.next.storage_conflict",
  unsupported: "mocef.conflict.next.unsupported",
  generic: "mocef.conflict.next.generic",
};

const PORTFOLIO_GROUP_KEYS: Record<MocefPortfolioOptionalGroup, string> = {
  contact: "mocef.export.contact",
  notes: "mocef.export.notes",
  coverLetters: "mocef.export.coverLetters",
  cvReference: "mocef.export.cvReference",
  salary: "mocef.export.salary",
  followUp: "mocef.portfolio.group.followUp",
  history: "mocef.export.history",
};

function errorCode(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : "";
  }
  return "";
}

function friendlyImportError(error: unknown, t: (key: string) => string): string {
  return t(mocefImportErrorKey(errorCode(error)));
}

function friendlyApplyError(error: unknown, t: (key: string) => string): string {
  switch (errorCode(error)) {
    case "mocef_preview_stale":
      return t("mocef.import.applyError.stale");
    case "mocef_conflict":
      return t("mocef.import.applyError.conflict");
    case "mocef_confirmation_required":
      return t("mocef.import.confirmFirst");
    case "mocef_ris_import_blocked":
      return t("mocef.import.risBlocked");
    default:
      return t("mocef.import.applyFailed");
  }
}

function friendlyExportError(error: unknown, t: (key: string) => string): string {
  switch (errorCode(error)) {
    case "mocef_application_date_invalid":
      return t("mocef.export.error.invalidDate");
    case "mocef_too_large":
      return t("mocef.export.error.tooLarge");
    default:
      return t("mocef.export.failed");
  }
}

function looksLikeCareerContextFile(markdown: string): boolean {
  // Only an actual JSON `format` key identifies a Career Context document.
  // A substring in notes/prose/other fields must not mislabel a MOCEF file.
  return /"format"\s*:\s*"mays\.career-context"/.test(markdown);
}

function isCareerContextParseError(error: unknown): boolean {
  return [
    "mocef_block_missing",
    "mocef_block_ambiguous",
    "mocef_schema_unsupported",
    "mocef_kind_invalid",
    "mocef_schema_invalid",
  ].includes(errorCode(error));
}

function understandableWarning(warning: string, t: (key: string) => string): string {
  if (/deadline/i.test(warning) && /planning-only/i.test(warning)) {
    return t("mocef.import.warning.planningDeadline");
  }
  return warning;
}

type Translate = (key: string, vars?: Record<string, string | number>) => string;

function previewSummaryLine(t: Translate, changes: number, blockers: number): string {
  const changesKey =
    changes === 1 ? "mocef.preview.summary.changesOne" : "mocef.preview.summary.changesOther";
  const blockersKey =
    blockers === 1 ? "mocef.preview.summary.blockersOne" : "mocef.preview.summary.blockersOther";
  return `${t(changesKey, { count: changes })} · ${t(blockersKey, { count: blockers })}`;
}

// U03: unambiguous DE/EN singular/plural for the separate count metrics.
function countLine(t: Translate, baseKey: string, count: number): string {
  return t(`${baseKey}${count === 1 ? "One" : "Other"}`, { count });
}

// Known preview reasons are localized for display only. Conflict reports keep
// the contract's raw safe reasons and unknown/dynamic strings pass through
// unchanged.
const PREVIEW_REASON_KEYS: Record<string, string> = {
  "An application for this job already exists": "mocef.conflict.reason.duplicate",
  "Target application was not found": "mocef.conflict.reason.unknownTarget",
  "Target storage does not match the active repository": "mocef.conflict.reason.storageConflict",
  "RIS mass import is blocked; existing data stays unchanged":
    "mocef.conflict.reason.risBlocked",
  "Specified version does not match the current application version": "mocef.conflict.reason.versionMismatch",
  "Submission requires explicit user confirmation": "mocef.preview.reason.confirmationRequired",
  "History cannot be added to a draft": "mocef.preview.reason.historyDraft",
  "History event ID already exists": "mocef.preview.reason.historyEventExists",
  "Cover-letter version belongs to another job": "mocef.preview.reason.coverLetterJobMismatch",
  "Invalid cover-letter version timestamp": "mocef.preview.reason.coverLetterTimestamp",
  "Invalid history event": "mocef.preview.reason.invalidHistoryEvent",
  "Invalid follow-up": "mocef.preview.reason.invalidFollowUp",
  "Invalid cover-letter version": "mocef.preview.reason.invalidCoverLetterVersion",
  "Invalid create input": "mocef.preview.reason.invalidCreateInput",
  "Unsupported update": "mocef.preview.reason.unsupportedUpdate",
  "Invalid transition": "mocef.preview.reason.invalidTransition",
};

function localizedPreviewReason(reason: string, t: Translate): string {
  const versionMatch = /^Expected version (\d+), current (\d+)$/.exec(reason);
  if (versionMatch) {
    return t("mocef.conflict.reason.versionConflict", {
      expected: versionMatch[1],
      actual: versionMatch[2],
    });
  }
  const transitionMatch = /^Invalid status transition (\w+) -> (\w+)$/.exec(reason);
  if (transitionMatch) {
    return t("mocef.preview.reason.invalidStatusTransition", {
      from: transitionMatch[1],
      to: transitionMatch[2],
    });
  }
  const key = PREVIEW_REASON_KEYS[reason];
  return key ? t(key) : reason;
}

const PREVIEW_OP_KEYS: Record<string, string> = {
  create: "mocef.preview.op.create",
  update: "mocef.preview.op.update",
  transition_status: "mocef.preview.op.transition_status",
  append_history: "mocef.preview.op.append_history",
  set_follow_up: "mocef.preview.op.set_follow_up",
  add_cover_letter_version: "mocef.preview.op.add_cover_letter_version",
};

function operationLabel(op: string, t: Translate): string {
  const key = PREVIEW_OP_KEYS[op];
  return key ? t(key) : op;
}

// Normal preview rows already show the status ("Neu"/"Update"). For plain
// create/update operations that status fully communicates the action, so the
// operation label is omitted there to avoid "Neu Neu"/"Update Update".
// Other operations (status change, history, follow-up, cover letter) and
// unchanged/conflict rows keep the localized operation label.
function showsOperationLabelInNormalItem(item: MocefPreviewItem): boolean {
  if (item.status === "new" && item.op === "create") return false;
  if (item.status === "update" && item.op === "update") return false;
  return true;
}

// Conflict cards already show target/version metadata plus a status-specific
// action hint for these statuses, so repeating the raw reason adds no value.
// Unsupported reasons stay visible because they often carry dynamic details.
const REDUNDANT_CONFLICT_REASON_STATUSES = new Set<MocefPreviewItem["status"]>([
  "duplicate",
  "version_conflict",
  "unknown_target",
  "storage_conflict",
  "blocked",
]);

function exportSelectionFrom(selection: MocefExportSelection, summaryOnly: boolean): MocefExportSelection {
  const { includeSalary, ...rest } = selection;
  return {
    ...rest,
    // Salary is personal data: only an explicitly ticked box turns it into an
    // explicit `true`; unchecked/undefined never carries salary implicitly.
    ...(includeSalary === true && !summaryOnly ? { includeSalary: true } : {}),
    includeDocuments:
      selection.includeCoverLetters === true ||
      selection.includeCvReference === true ||
      selection.includeDocuments === true,
    ...(summaryOnly ? { summaryOnly: true } : {}),
  };
}

function conflictReportInputFor(
  document: MocefApplicationDocument,
  item: MocefPreviewItem,
  fallbackStorage: MocefStorage,
): MocefConflictReportInput | null {
  const operation = document.operations.find((entry) => entry.operationId === item.operationId);
  if (!operation) return null;
  // U03: a policy-blocked proposal reports its own allowlist-safe reason so
  // the report is diagnosable without a download; real conflicts keep the
  // existing status-based reason.
  const safeReason = item.policyBlocked === true
    ? MOCEF_POLICY_SAFE_REASON
    : `Import blocked (${item.status})`;
  if (operation.op === "create") {
    return {
      storage: fallbackStorage,
      targetId: operation.input.job.jobId,
      operationId: operation.operationId,
      safeReason,
    };
  }
  const expectedVersion = Number.isInteger(operation.expectedVersion) ? operation.expectedVersion : undefined;
  const actualVersion = item.before && Number.isInteger(item.before.version) ? item.before.version : undefined;
  return {
    storage: operation.target.storage,
    targetId: operation.target.id,
    ...(expectedVersion !== undefined ? { expectedVersion } : {}),
    ...(actualVersion !== undefined ? { actualVersion } : {}),
    operationId: operation.operationId,
    safeReason,
  };
}

function ExportTabIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 3v12" />
      <path d="M7 10l5 5 5-5" />
      <path d="M4 19h16" />
    </svg>
  );
}

function ImportTabIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 16V4" />
      <path d="M7 9l5-5 5 5" />
      <path d="M4 19h16" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

function CollapseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M6 15l6-6 6 6" />
    </svg>
  );
}

function DiffContent({ item }: { item: MocefPreviewItem }) {
  const { t } = useLang();
  return (
    <div className="mocef-preview__diff-grid">
      <div>
        <strong>{t("mocef.preview.before")}</strong>
        <pre>{JSON.stringify(item.before ?? null, null, 2)}</pre>
      </div>
      <div>
        <strong>{t("mocef.preview.after")}</strong>
        <pre>{JSON.stringify(item.after ?? null, null, 2)}</pre>
      </div>
    </div>
  );
}

export default function MocefExchangeWorkspace({
  repository,
  applications,
  storageMode,
  contextKey = "",
  onChanged,
  onOpenChange,
  onDirtyChange,
  jumpHighlighted = false,
  openRequest,
  closeRequest,
  confirmedCloseRequest,
  onCloseResult,
  collapseRequest,
  onCollapseResult,
  onOpenExternalImport,
  incomingImport = null,
  onIncomingImportHandled,
}: Props) {
  const { t, lang } = useLang();
  const locale = lang === "de" ? "de-DE" : "en-GB";
  // C13: restore the workspace open/tab/selection from the profile history
  // entry when mounted on /profil. Standalone component usage is untouched.
  const routeEnabled =
    typeof window !== "undefined" && window.location.pathname === "/profil";
  const initialRouteRef = useRef(routeEnabled ? parseProfileRouteState() : null);
  const [open, setOpen] = useState(() => Boolean(initialRouteRef.current?.mocefTab));
  // UX-03: the panel body mounts on first open and then stays mounted while
  // collapsed, so workflow form state survives; it is not rendered at all
  // before the first open, avoiding duplicate hidden content in the page.
  const [panelMounted, setPanelMounted] = useState(open);
  const [workflowDirty, setWorkflowDirty] = useState(false);
  const [tab, setTab] = useState<ProfileMocefTab>(() => initialRouteRef.current?.mocefTab ?? "export");
  const [selection, setSelection] = useState<MocefExportSelection>({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(initialRouteRef.current?.mocefSelectedIds ?? [])
  );
  const [importText, setImportText] = useState("");
  // U07: explicit import provenance. `selectedFile` is the file the current
  // content came from; `sourceEdited` turns it into "manually edited" as soon
  // as the raw Markdown is changed, so the file name is never presented as the
  // current provenance of edited content.
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number } | null>(null);
  const [sourceEdited, setSourceEdited] = useState(false);
  const [preview, setPreview] = useState<MocefPreview | null>(null);
  const [readOnlyConflict, setReadOnlyConflict] = useState<MocefApplicationDocument | null>(null);
  const [portfolioComparison, setPortfolioComparison] = useState<MocefPortfolioComparison | null>(null);
  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [importError, setImportError] = useState("");
  const [exportError, setExportError] = useState("");
  const [message, setMessage] = useState("");
  const [importSummary, setImportSummary] = useState<{
    created: number;
    updated: number;
    unchanged: number;
    before: number;
    after: number;
  } | null>(null);
  const [rawOpen, setRawOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [lastExport, setLastExport] = useState<
    Array<{ fileName: string; markdown: string; size: number }> | null
  >(null);
  // 01F: a selected file only opens the shared review dialog; the import
  // input and the workflow form stay untouched until the explicit action.
  const [pendingImport, setPendingImport] = useState<{
    file: ExchangeImportFilePayload;
    detection: DetectedExchangeImport;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const incomingHandledRef = useRef(onIncomingImportHandled);
  const importTextRef = useRef("");
  const previewEpochRef = useRef(0);
  const previewRunsRef = useRef(0);
  const helpButtonRef = useRef<HTMLButtonElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const focusOpenOnCloseRef = useRef(false);
  const onOpenChangeRef = useRef(onOpenChange);
  const onDirtyChangeRef = useRef(onDirtyChange);
  const onCloseResultRef = useRef(onCloseResult);
  const onCollapseResultRef = useRef(onCollapseResult);
  const previousOpenRequestRef = useRef(openRequest);
  const previousCloseRequestRef = useRef(closeRequest);
  const previousConfirmedCloseRequestRef = useRef(confirmedCloseRequest);
  const previousCollapseRequestRef = useRef(collapseRequest);
  const selectAllRef = useRef<HTMLInputElement>(null);

  // P2: distinguish read-only no-op comparisons from real unsaved import
  // drafts. A freshly re-imported unchanged portfolio snapshot is a read-only
  // comparison only; it must not block normal area/filter navigation. Raw
  // edits (`sourceEdited`), pending changes previews, conflict reports and
  // workflow forms stay protected as unsaved input.
  const readOnlyNoopComparison =
    portfolioComparison?.unchanged === true &&
    preview === null &&
    readOnlyConflict === null;
  const hasImportInput =
    importText.length > 0 ||
    selectedFile !== null ||
    preview !== null ||
    readOnlyConflict !== null ||
    portfolioComparison !== null;
  const importDirty = hasImportInput && !readOnlyNoopComparison;
  const combinedDirty = workflowDirty || importDirty;

  const resetFileInput = () => {
    if (fileRef.current) fileRef.current.value = "";
  };

  const resetImportInput = () => {
    previewEpochRef.current += 1;
    setPendingImport(null);
    setImportText("");
    importTextRef.current = "";
    setSelectedFile(null);
    setSourceEdited(false);
    setPreview(null);
    setReadOnlyConflict(null);
    setPortfolioComparison(null);
    setConfirmed(false);
    setImportError("");
    setImportSummary(null);
    setRawOpen(false);
    resetFileInput();
  };

  const beginPreviewRun = () => {
    previewRunsRef.current += 1;
    setPreviewBusy(true);
  };
  const endPreviewRun = () => {
    previewRunsRef.current = Math.max(0, previewRunsRef.current - 1);
    if (previewRunsRef.current === 0) setPreviewBusy(false);
  };

  const confirmDiscardWorkflow = () => {
    if (!combinedDirty) return true;
    if (typeof window === "undefined" || typeof window.confirm !== "function") return false;
    const promptKey = workflowDirty ? "mocef.workflow.discardPrompt" : "mocef.import.discardPrompt";
    return window.confirm(t(promptKey));
  };

  const invalidatePreview = (confirmDirty = true) => {
    // Unsaved workflow form or import input must not be dropped silently for
    // user actions. Repository/data refreshes invalidate the preview without a
    // blocking prompt; the apply path still checks the fingerprint and fails stale.
    if (confirmDirty && !confirmDiscardWorkflow()) return;
    previewEpochRef.current += 1;
    setPreview(null);
    setReadOnlyConflict(null);
    setPortfolioComparison(null);
    setConfirmed(false);
    setImportError("");
  };

  const closeWorkspace = (confirmed = false) => {
    if (!confirmed && !confirmDiscardWorkflow()) return false;
    focusOpenOnCloseRef.current = true;
    setWorkflowDirty(false);
    resetImportInput();
    setOpen(false);
    return true;
  };

  // UX-03: collapsing only hides the panel. Import input, previews, export
  // selection/status and workflow form state stay untouched (no confirm, no
  // discard reset). Data loss remains exclusive to the discard close path.
  const collapseWorkspace = () => {
    if (!open) return true;
    focusOpenOnCloseRef.current = true;
    setOpen(false);
    return true;
  };

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
    onDirtyChangeRef.current = onDirtyChange;
    onCloseResultRef.current = onCloseResult;
    onCollapseResultRef.current = onCollapseResult;
  });
  useEffect(() => {
    onOpenChangeRef.current?.(open);
  }, [open]);
  useEffect(() => {
    if (open) setPanelMounted(true);
  }, [open]);
  useEffect(() => {
    onDirtyChangeRef.current?.(combinedDirty);
  }, [combinedDirty]);
  useEffect(() => {
    // Only an unmounted workflow panel cannot keep unsaved form input dirty;
    // collapsing the workspace keeps the panel mounted (hidden) and dirty.
    if (!workflowOpen || !preview) setWorkflowDirty(false);
  }, [workflowOpen, preview]);
  useEffect(() => {
    // The open button only exists while closed, so move focus after the
    // workspace area re-renders with the single unified return control gone.
    if (open || !focusOpenOnCloseRef.current) return;
    focusOpenOnCloseRef.current = false;
    openButtonRef.current?.focus();
  }, [open]);
  useEffect(() => {
    if (previousOpenRequestRef.current === openRequest) return;
    previousOpenRequestRef.current = openRequest;
    setOpen(true);
  }, [openRequest]);
  useEffect(() => {
    if (previousCloseRequestRef.current === closeRequest) return;
    previousCloseRequestRef.current = closeRequest;
    const closed = closeWorkspace();
    onCloseResultRef.current?.(closed);
  }, [closeRequest]);
  useEffect(() => {
    // The parent already confirmed discard in its own pending-navigation
    // dialog; close/reset without a duplicate native confirmation.
    if (previousConfirmedCloseRequestRef.current === confirmedCloseRequest) return;
    previousConfirmedCloseRequestRef.current = confirmedCloseRequest;
    const closed = closeWorkspace(true);
    onCloseResultRef.current?.(closed);
  }, [confirmedCloseRequest]);
  useEffect(() => {
    if (previousCollapseRequestRef.current === collapseRequest) return;
    previousCollapseRequestRef.current = collapseRequest;
    const collapsed = collapseWorkspace();
    onCollapseResultRef.current?.(collapsed);
  }, [collapseRequest]);

  useEffect(() => {
    // G1: a repository, storage-mode or identity-context change invalidates
    // every preview and closes/unmounts the workflow even while it is open.
    // A stale preview can therefore never survive a context switch; a pending
    // import dialog belongs to the previous context and is discarded.
    setWorkflowOpen(false);
    setWorkflowDirty(false);
    setConfirmed(false);
    setPendingImport(null);
    setLastExport(null);
    setMessage("");
    invalidatePreview(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repository, storageMode, contextKey]);

  useEffect(() => {
    // Data refreshes from the open workflow's own repository writes must not
    // unmount the panel; every write is still guarded by the preview
    // fingerprint (including repository/context binding).
    if (workflowOpen) return;
    invalidatePreview(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applications, workflowOpen]);

  useEffect(() => {
    importTextRef.current = importText;
  }, [importText]);

  // C13: keep the profile route entry in sync with the workspace state using
  // the URL/history only (never web storage). Browser back/forward restores it.
  useEffect(() => {
    if (!routeEnabled) return;
    writeProfileRouteState(
      {
        mocefTab: open ? tab : null,
        mocefSelectedIds: open ? [...selectedIds] : [],
      },
      "replace",
      { preserveHash: true }
    );
  }, [routeEnabled, open, tab, selectedIds]);

  useEffect(() => {
    if (!routeEnabled) return;
    const onPopState = () => {
      if (window.location.pathname !== "/profil") return;
      const next = parseProfileRouteState();
      setOpen(next.mocefTab !== null);
      setTab(next.mocefTab ?? "export");
      setSelectedIds(new Set(next.mocefSelectedIds));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [routeEnabled]);

  const selected = useMemo(
    () => applications.filter((application) => selectedIds.has(application.localId)),
    [applications, selectedIds]
  );
  const allSelected = applications.length > 0 && selected.length === applications.length;
  const someSelected = selected.length > 0 && !allSelected;
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = someSelected;
  }, [someSelected]);
  const storage: MocefStorage = storageMode === "remote" ? "ris" : "session";
  const exportSelection: MocefExportSelection = exportSelectionFrom(selection, false);
  const activeOptionalLabels: string[] = [];
  if (selection.includeContact === true) activeOptionalLabels.push(t("mocef.export.contact"));
  if (selection.includeNotes === true) activeOptionalLabels.push(t("mocef.export.notes"));
  if (selection.includeCoverLetters === true) activeOptionalLabels.push(t("mocef.export.coverLetters"));
  if (selection.includeHistory === true) activeOptionalLabels.push(t("mocef.export.history"));
  if (selection.includeCvReference === true) activeOptionalLabels.push(t("mocef.export.cvReference"));
  if (selection.includeSalary === true) activeOptionalLabels.push(t("mocef.export.salary"));
  const activeCategoriesText = activeOptionalLabels.length
    ? t("mocef.export.activeCategories", { categories: activeOptionalLabels.join(", ") })
    : t("mocef.export.activeCategoriesNone");

  const textByteSize = (markdown: string): number =>
    typeof TextEncoder !== "undefined"
      ? new TextEncoder().encode(markdown).length
      : markdown.length;

  const download = (files: Array<{ fileName: string; markdown: string }>) => {
    for (const file of files) downloadFile(file.fileName, file.markdown);
    // UX-03: remember the exact exported Markdown so the user can import the
    // just-exported file again from the inline export status, without any
    // automatic navigation, preview or apply.
    setLastExport(
      files.map((file) => ({
        fileName: file.fileName,
        markdown: file.markdown,
        size: textByteSize(file.markdown),
      }))
    );
    // UX-03: the inline export status is the single success message; do not
    // duplicate it with the legacy transient message banner.
    setMessage("");
  };

  const runExport = (action: () => void) => {
    setExportError("");
    try {
      action();
    } catch (error) {
      setLastExport(null);
      setMessage("");
      setExportError(friendlyExportError(error, t));
    }
  };

  const exportTemplate = () => {
    runExport(() => {
      const file = buildTemplate(lang === "de" ? "de" : "en");
      download([file]);
    });
  };

  const exportSynthetic = () => {
    runExport(() => {
      download([buildSyntheticExample()]);
    });
  };

  const exportSelected = () => {
    if (!selected.length) { setMessage(t("mocef.export.selectFirst")); return; }
    runExport(() => download(buildPortfolioFiles(selected, storage, "selected_fields", exportSelection)));
  };

  const exportSummary = () => {
    const apps = selected.length ? selected : applications;
    runExport(() => download(buildPortfolioFiles(apps, storage, "selected_fields", exportSelectionFrom(selection, true))));
  };

  const exportChangesTemplate = () => {
    runExport(() => {
      download([buildChangesTemplate(selected.length ? selected : applications, storage)]);
    });
  };

  const exportAll = async () => {
    setBusy(true);
    setMessage("");
    setExportError("");
    try {
      const all = await collectAllApplications(repository);
      download(buildPortfolioFiles(all, storage, "full_authorized", exportSelection));
    } catch (error) {
      setLastExport(null);
      setMessage("");
      setExportError(friendlyExportError(error, t));
    } finally {
      setBusy(false);
    }
  };

  const parseAndPreview = async (markdown: string) => {
    const epoch = ++previewEpochRef.current;
    setMessage("");
    setImportError("");
    setPreview(null);
    setReadOnlyConflict(null);
    setPortfolioComparison(null);
    setConfirmed(false);
    if (!markdown.trim()) {
      setImportError(t("mocef.import.emptyFile"));
      return;
    }
    beginPreviewRun();
    try {
      const parsed = parseMocefMarkdown(markdown);
      if (epoch !== previewEpochRef.current) return;
      if (parsed.kind === "conflict") {
        // Conflict reports are read-only and never an apply input.
        setReadOnlyConflict(parsed.document as MocefApplicationDocument);
        return;
      }
      if (parsed.kind === "career-context") {
        setImportError(t("mocef.import.careerContextHint"));
        return;
      }
      if (parsed.kind === "portfolio") {
        // Portfolio snapshots are read-only input. Compare them against the
        // current applications without ever producing operations or writes.
        setPortfolioComparison(
          compareMocefPortfolio(parsed.document as MocefApplicationDocument, applications, storageMode)
        );
        return;
      }
      if (parsed.kind === "template") {
        setImportError(t("mocef.import.templateHint"));
        return;
      }
      if (parsed.kind !== "changes") {
        setImportError(t("mocef.import.onlyChanges"));
        return;
      }
      const result = await previewMocefImport(
        parsed.document as MocefApplicationDocument,
        repository,
        storageMode,
        contextKey,
      );
      if (epoch !== previewEpochRef.current || markdown !== importTextRef.current) return;
      setPreview(result);
    } catch (error) {
      if (epoch !== previewEpochRef.current) return;
      if (looksLikeCareerContextFile(markdown) && isCareerContextParseError(error)) {
        setImportError(t("mocef.import.careerContextHint"));
      } else {
        setImportError(friendlyImportError(error, t));
      }
    } finally {
      endPreviewRun();
    }
  };

  const reimportExport = async (file: { fileName: string; markdown: string; size: number }) => {
    // UX-03: explicit user action only. Unsaved import/workflow input keeps its
    // existing discard prompt; cancelling leaves export tab and status intact.
    if (!confirmDiscardWorkflow()) return;
    resetImportInput();
    setOpen(true);
    setTab("import");
    setMessage("");
    setImportText(file.markdown);
    importTextRef.current = file.markdown;
    setSelectedFile({ name: file.fileName, size: file.size });
    setSourceEdited(false);
    document.getElementById("mocef-tab-import")?.focus();
    await parseAndPreview(file.markdown);
  };

  const readFile = async (file: File | undefined) => {
    if (!file) {
      setPendingImport(null);
      setImportError(t("mocef.import.noFile"));
      return;
    }
    if (file.size > 1024 * 1024) { setPendingImport(null); setImportError(t("mocef.import.tooLarge")); return; }
    // 01F: the existing import input and workflow form stay untouched. The
    // file only opens the shared dialog; replacement is guarded on explicit
    // use. File name and MIME type are metadata only — the validated content
    // alone decides (the size limit above still applies).
    setPendingImport(null);
    const epoch = ++previewEpochRef.current;
    try {
      const text = await file.text();
      if (epoch !== previewEpochRef.current) return;
      if (!text.trim()) {
        // 01F: an empty file never clears the import input; it only reports
        // why the selection cannot be imported.
        setImportError(t("mocef.import.emptyFile"));
        return;
      }
      setImportError("");
      setPendingImport({
        file: { name: file.name, size: file.size, markdown: text },
        detection: detectExchangeImport(text, "mocef"),
      });
    } catch {
      // 01F: a read failure keeps the current import input and preview and
      // only reports the failed selection.
      if (epoch === previewEpochRef.current) {
        setImportError(t("mocef.import.readFailed"));
      }
    }
  };

  const openImportTarget = (target: ExchangeImportTarget) => {
    if (!pendingImport) return;
    const { file } = pendingImport;
    if (target !== "mocef") {
      // Wrong target area: never touch this import input, hand the file over.
      setPendingImport(null);
      if (onOpenExternalImport) {
        const opened = onOpenExternalImport(target, file);
        if (opened === false) {
          // The target area is not mounted (e.g. career context with zero
          // applications). No pending handoff is kept; the user gets a clear
          // message and can select the file again after creating an application.
          setImportError(t("mocef.import.targetUnavailable"));
        }
        return;
      }
      setImportError(t("mocef.import.careerContextHint"));
      return;
    }
    if (!confirmDiscardWorkflow()) return;
    resetImportInput();
    setOpen(true);
    setTab("import");
    setImportText(file.markdown);
    importTextRef.current = file.markdown;
    setSelectedFile({ name: file.name, size: file.size });
    setSourceEdited(false);
    setBusy(true);
    void parseAndPreview(file.markdown).finally(() => setBusy(false));
  };

  useEffect(() => {
    incomingHandledRef.current = onIncomingImportHandled;
  });

  useEffect(() => {
    // 01F: a file handed over from the other exchange area opens this area
    // explicitly; unsaved input is guarded by the existing discard prompt and
    // stays untouched when the prompt is cancelled.
    if (!incomingImport || incomingImport.target !== "mocef") return;
    const { id, file } = incomingImport;
    setPendingImport(null);
    setOpen(true);
    setTab("import");
    if (!confirmDiscardWorkflow()) {
      incomingHandledRef.current?.(id);
      return;
    }
    resetImportInput();
    setImportText(file.markdown);
    importTextRef.current = file.markdown;
    setSelectedFile({ name: file.name, size: file.size });
    setSourceEdited(false);
    void parseAndPreview(file.markdown);
    incomingHandledRef.current?.(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingImport]);

  const downloadConflictReport = (item: MocefPreviewItem) => {
    if (!preview) return;
    const input = conflictReportInputFor(preview.document, item, storage);
    if (!input) return;
    try {
      const file = buildConflictReport(input);
      downloadFile(file.fileName, file.markdown);
      setMessage(t("mocef.conflict.reportDone"));
    } catch {
      setImportError(t("mocef.conflict.reportFailed"));
    }
  };

  const downloadAllConflictReports = () => {
    if (!preview) return;
    // Build every report before downloading so a contract error cannot leave a
    // partial set behind. Downloads are read-only and never touch the repository.
    const inputs: MocefConflictReportInput[] = [];
    for (const item of conflictItems) {
      const input = conflictReportInputFor(preview.document, item, storage);
      if (input) inputs.push(input);
    }
    if (inputs.length === 0) return;
    try {
      const files = inputs.map((input) => buildConflictReport(input));
      for (const file of files) downloadFile(file.fileName, file.markdown);
      setMessage(t("mocef.conflict.reportAllDone", { count: files.length }));
    } catch {
      setImportError(t("mocef.conflict.reportFailed"));
    }
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    void readFile(file);
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    resetFileInput();
    void readFile(file);
  };

  const apply = async () => {
    if (!preview) return;
    if (storageMode !== "session" || preview.storageMode !== "session") {
      setImportError(t("mocef.import.risBlocked"));
      return;
    }
    if (!confirmed) { setImportError(t("mocef.import.confirmFirst")); return; }
    setBusy(true);
    setImportError("");
    try {
      const appliedItems = await applyMocefImport(
        preview.document,
        repository,
        storageMode,
        preview.fingerprint,
        true,
        contextKey,
      );
      const before = preview.beforeCount ?? applications.length;
      const created = appliedItems.filter((entry) => entry.status === "new").length;
      const updated = appliedItems.filter(
        (entry) => entry.status === "update" || entry.status === "needs_confirmation",
      ).length;
      const unchanged = appliedItems.filter((entry) => entry.status === "unchanged").length;
      resetImportInput();
      setImportSummary({ created, updated, unchanged, before, after: before + created });
      setMessage(t("mocef.import.done"));
      onChanged?.();
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? (error as { code?: string }).code : undefined;
      if (code === "mocef_preview_stale") invalidatePreview();
      setImportError(friendlyApplyError(error, t));
    } finally {
      setBusy(false);
    }
  };

  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const item of preview?.items ?? []) out[item.status] = (out[item.status] ?? 0) + 1;
    return out;
  }, [preview]);
  const conflictItems = useMemo(
    () => (preview?.items ?? []).filter((item) => isBlockingPreview(item)),
    [preview]
  );
  const normalItems = useMemo(
    () => (preview?.items ?? []).filter((item) => !isBlockingPreview(item)),
    [preview]
  );
  const reportableConflictCount = useMemo(() => {
    if (!preview) return 0;
    return conflictItems.filter((item) => conflictReportInputFor(preview.document, item, storage) !== null).length;
  }, [preview, conflictItems, storage]);
  // U02: one common presentation model. Policy-blocked proposals are grouped
  // separately from real conflicts and every operation is counted in exactly
  // one metric; unknown statuses fail closed and are never applicable.
  const presentation = useMemo(() => buildMocefImportPresentation(preview), [preview]);
  const policyBlockedItems = useMemo(
    (): MocefImportPresentationItem[] =>
      (presentation?.items ?? []).filter((entry) => entry.bucket === "policyBlocked"),
    [presentation]
  );
  const realConflictItems = useMemo(
    () => (presentation?.items ?? []).filter((entry) => entry.bucket === "conflict" || entry.bucket === "unknown"),
    [presentation]
  );
  const conflictGroups = useMemo(() => {
    const groups: Array<{ status: MocefPreviewItem["status"]; count: number }> = [];
    for (const item of realConflictItems) {
      const existing = groups.find((entry) => entry.status === item.item.status);
      if (existing) existing.count += 1;
      else groups.push({ status: item.item.status, count: 1 });
    }
    return groups;
  }, [realConflictItems]);
  const readOnlyConflictBody = readOnlyConflict?.conflict ?? null;
  const readOnlyDiagnosis = useMemo(
    () => (readOnlyConflictBody ? diagnoseConflictSafeReason(readOnlyConflictBody.safeReason) : null),
    [readOnlyConflictBody]
  );

  return (
    <section
      id="mocef-workspace"
      className={`mocef-workspace${open ? " mocef-workspace--open" : ""}${
        jumpHighlighted ? " applications-jump-target" : ""
      }`}
      aria-labelledby="mocef-workspace-section-title"
      tabIndex={-1}
    >
      <div className="jm-cockpit-section-head mocef-workspace__section-head">
        <span className="jm-cockpit-section-position">
          {t("applications.cockpit.position", { index: 1, total: 3 })}
        </span>
        <h3 id="mocef-workspace-section-title">{t("applications.areas.mocef")}</h3>
      </div>
      <div className="mocef-workspace__bar">
        <div className="mocef-workspace__heading">
          <h4 id="mocef-workspace-title" className="mocef-workspace__title">{t("mocef.title")}</h4>
          <p>{t("mocef.subtitle")}</p>
          <p className="mocef-workspace__storage-note">
            {storageMode === "remote" ? t("mocef.storage.remoteNote") : t("mocef.storage.sessionNote")}
          </p>
        </div>
        <div className="mocef-workspace__bar-actions">
          <button ref={helpButtonRef} type="button" className="btn-ghost" onClick={() => setHelpOpen(true)}>{t("mocef.help.open")}</button>
          {/* UX-14/UX-03: one unified collapse action; no parallel close button.
              Collapsing keeps all input/selection/preview/export state. */}
          {open ? (
            <button
              type="button"
              className="btn-ghost mocef-workspace__return"
              aria-expanded={true}
              aria-controls="mocef-workspace-panel"
              onClick={() => { collapseWorkspace(); }}
            >
              <span className="mocef-workspace__return-icon" aria-hidden="true"><CollapseIcon /></span>
              {t("mocef.collapse")}
            </button>
          ) : (
            <button
              ref={openButtonRef}
              type="button"
              className="btn-ghost"
              aria-expanded={false}
              aria-controls="mocef-workspace-panel"
              onClick={() => setOpen(true)}
            >
              {t("mocef.open")}
            </button>
          )}
        </div>
      </div>

      <div id="mocef-workspace-panel" className="mocef-workspace__panel" hidden={!open}>
        {panelMounted && (
          <>
          <div className="mocef-tabs" role="tablist" aria-label={t("mocef.title")}>
            <button
              id="mocef-tab-export"
              type="button"
              role="tab"
              aria-selected={tab === "export"}
              aria-controls="mocef-panel-export"
              aria-label={t("mocef.tab.export")}
              onClick={() => setTab("export")}
            >
              <span className="mocef-tab__icon" aria-hidden="true"><ExportTabIcon /></span>
              <span className="mocef-tab__text">
                <span className="mocef-tab__label">{t("mocef.tab.export")}</span>
                <span className="mocef-tab__hint" aria-hidden="true">{t("mocef.tab.exportHint")}</span>
              </span>
            </button>
            <button
              id="mocef-tab-import"
              type="button"
              role="tab"
              aria-selected={tab === "import"}
              aria-controls="mocef-panel-import"
              aria-label={t("mocef.tab.import")}
              onClick={() => setTab("import")}
            >
              <span className="mocef-tab__icon" aria-hidden="true"><ImportTabIcon /></span>
              <span className="mocef-tab__text">
                <span className="mocef-tab__label">{t("mocef.tab.import")}</span>
                <span className="mocef-tab__hint" aria-hidden="true">{t("mocef.tab.importHint")}</span>
              </span>
            </button>
          </div>

          {tab === "export" && (
            <div id="mocef-panel-export" role="tabpanel" aria-labelledby="mocef-tab-export" className="mocef-export">
              <p className="mocef-callout">{t("mocef.export.privacyHint")}</p>
              <div className="mocef-export__import">
                <p className="mocef-hint">{t("mocef.export.importHint")}</p>
                <button
                  type="button"
                  className="btn-ghost mocef-export__import-action"
                  onClick={() => {
                    setTab("import");
                    document.getElementById("mocef-tab-import")?.focus();
                  }}
                >
                  <span className="mocef-tab__icon" aria-hidden="true"><ImportTabIcon /></span>
                  {t("mocef.export.importAction")}
                </button>
              </div>
              <div className="mocef-export__grid">
                <div className="mocef-export__column mocef-export__column--selection">
                  <div className="mocef-selection">
                    <div className="mocef-selection__head">
                      <strong>{t("mocef.export.selected")}</strong>
                      <span className="mocef-selection__count" aria-live="polite">
                        {t("mocef.export.selectedCount", { selected: selected.length, total: applications.length })}
                      </span>
                    </div>
                    {applications.length === 0 ? <p>{t("mocef.export.none")}</p> : (
                      <>
                        <label className="mocef-selection__all">
                          <input
                            ref={selectAllRef}
                            type="checkbox"
                            checked={allSelected}
                            onChange={(event) => {
                              const checked = event.currentTarget.checked;
                              setSelectedIds(checked ? new Set(applications.map((application) => application.localId)) : new Set());
                            }}
                          />
                          <span>{t("mocef.export.selectAll")}</span>
                        </label>
                        <ul>
                          {applications.map((application) => {
                            const appliedDate = formatSelectionApplicationDate(application.applicationDate, locale);
                            const createdDate = appliedDate ? null : formatSelectionDate(application.createdAt, locale);
                            return (
                              <li
                                key={application.localId}
                                className="mocef-selection__item"
                                data-application-id={application.localId}
                                data-application-status={application.status}
                              >
                                <label>
                                  <input type="checkbox" checked={selectedIds.has(application.localId)} onChange={() => {
                                    setSelectedIds((previous) => {
                                      const next = new Set(previous);
                                      if (next.has(application.localId)) next.delete(application.localId); else next.add(application.localId);
                                      return next;
                                    });
                                  }} />
                                  <span className="mocef-selection__title">{application.job.title}</span>
                                </label>
                                <span className="mocef-selection__meta">
                                  <span className="mocef-selection__company">{application.job.companyName}</span>
                                  <span className="mocef-selection__status">{t(`applications.status.${application.status}`)}</span>
                                  <span className="mocef-selection__date">
                                    {appliedDate
                                      ? `${t("mocef.export.item.applicationDate")}: ${appliedDate}`
                                      : `${t("mocef.export.item.createdOn")}: ${createdDate ?? t("mocef.export.item.dateUnknown")}`}
                                  </span>
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </>
                    )}
                  </div>
                  {/* Round 2: essential scope/privacy notes sit under the compact
                      selection list so they are fully visible above the fold on
                      desktop without scrolling, before any export action. */}
                  <div className="mocef-export__notes">
                    <p className="mocef-hint mocef-export__scope-essential">{t("mocef.export.scopeEssential")}</p>
                    <details className="mocef-privacy mocef-scope mocef-privacy-details">
                      <summary>{t("mocef.export.scopeTitle")}</summary>
                      <div className="mocef-privacy-details__body">
                        <p><strong>{t("mocef.export.scopeAlwaysTitle")}</strong> {t("mocef.export.scopeAlways")}</p>
                        <p><strong>{t("mocef.export.scopeOptionalTitle")}</strong> {t("mocef.export.scopeOptional")}</p>
                        <p><strong>{t("mocef.export.scopeNeverTitle")}</strong> {t("mocef.export.scopeNever")}</p>
                        <p className="mocef-hint">{t("mocef.export.scopeSummary")}</p>
                        <ul>
                          <li>{t("mocef.export.scopeActionSelected")}</li>
                          <li>{t("mocef.export.scopeActionSummary")}</li>
                          <li>{t("mocef.export.scopeActionAll")}</li>
                          <li>{t("mocef.export.scopeActionTemplate")}</li>
                        </ul>
                      </div>
                    </details>
                  </div>
                </div>
                <div className="mocef-export__column mocef-export__column--scope">
                  <fieldset className="mocef-privacy mocef-privacy--options">
                    <legend>{t("mocef.export.include")}</legend>
                    {([
                      ["includeContact", "mocef.export.contact"],
                      ["includeNotes", "mocef.export.notes"],
                      ["includeCoverLetters", "mocef.export.coverLetters"],
                      ["includeHistory", "mocef.export.history"],
                      ["includeCvReference", "mocef.export.cvReference"],
                      ["includeSalary", "mocef.export.salary"],
                    ] as const).map(([key, label]) => (
                      <label key={key}><input type="checkbox" checked={selection[key] === true} onChange={(event) => {
                        const checked = event.currentTarget.checked;
                        setSelection((previous) => ({ ...previous, [key]: checked }));
                      }} /> {t(label)}</label>
                    ))}
                    <p className="mocef-hint">{t("mocef.export.salaryHint")}</p>
                    <p className="mocef-hint">{t("mocef.export.documentsHint")}</p>
                    <p className="mocef-privacy__default">{t("mocef.export.defaultExcluded")}</p>
                    <p className="mocef-hint mocef-export__active-categories">{activeCategoriesText}</p>
                  </fieldset>
                </div>
              </div>
              <div className="mocef-export__actions">
                <div
                  className="mocef-export__action-group mocef-export__action-group--primary"
                  role="group"
                  aria-label={t("mocef.export.groupPrimary")}
                  data-export-group="primary"
                >
                  <button type="button" className="letter-btn" onClick={exportSelected} disabled={!selected.length}>{t("mocef.export.selectedAction")}</button>
                  <button type="button" className="btn-ghost" onClick={exportSummary} disabled={!applications.length}>{t("mocef.export.summary")}</button>
                </div>
                <div
                  className="mocef-export__action-group mocef-export__action-group--all"
                  role="group"
                  aria-label={t("mocef.export.groupAll")}
                  data-export-group="all"
                >
                  <button type="button" className="btn-ghost mocef-export__all" onClick={() => void exportAll()} disabled={busy}>{t("mocef.export.all")}</button>
                </div>
                <div
                  className="mocef-export__action-group mocef-export__action-group--templates"
                  role="group"
                  aria-label={t("mocef.export.groupTemplates")}
                  data-export-group="templates"
                >
                  <button type="button" className="btn-ghost" onClick={exportTemplate}>{t("mocef.export.template")}</button>
                  <button type="button" className="btn-ghost" onClick={exportSynthetic}>{t("mocef.export.synthetic")}</button>
                  <button type="button" className="btn-ghost" onClick={exportChangesTemplate} disabled={!applications.length}>{t("mocef.export.changesTemplate")}</button>
                </div>
              </div>
              {exportError && <p className="mocef-error" role="alert">{exportError}</p>}
              {lastExport && lastExport.length > 0 && (
                <section
                  className="mocef-export-status"
                  data-export-status=""
                  aria-label={t("mocef.export.statusTitle")}
                >
                  {/* Live region contains only the summary announcement; the
                      interactive re-import controls stay outside role=status. */}
                  <div
                    className="mocef-export-status__summary"
                    role="status"
                    aria-live="polite"
                  >
                    <div className="mocef-export-status__head">
                      <CheckIcon />
                      <strong>{t("mocef.export.statusTitle")}</strong>
                    </div>
                    <p className="mocef-hint">{t("mocef.export.statusHint")}</p>
                  </div>
                  <ul className="mocef-export-status__files">
                    {lastExport.map((file, index) => (
                      <li
                        className="mocef-export-status__file"
                        key={`${file.fileName}-${index}`}
                      >
                        <span className="mocef-export-status__meta">
                          <strong className="mocef-export-status__name">{file.fileName}</strong>
                          <span className="mocef-export-status__size">
                            {formatFileSize(file.size, fileSizeLocale(lang))}
                          </span>
                        </span>
                        <button
                          type="button"
                          className="btn-ghost mocef-export-status__reimport"
                          onClick={() => { void reimportExport(file); }}
                        >
                          <span className="mocef-tab__icon" aria-hidden="true"><ImportTabIcon /></span>
                          {t("mocef.export.reimport")}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <p className="mocef-hint">{t("mocef.export.noUpload")}</p>
            </div>
          )}

          {tab === "import" && (
            <div id="mocef-panel-import" role="tabpanel" aria-labelledby="mocef-tab-import" className="mocef-import">
              {storageMode === "remote" && !preview && <p className="mocef-warning" role="status">{t("mocef.import.risBlocked")}</p>}
              <div className="mocef-drop" onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
                <p>{t("mocef.import.drop")}</p>
                <input ref={fileRef} id="mocef-import-markdown-file" className="visually-hidden" type="file" accept=".md,text/markdown,text/plain" onChange={onFile} aria-label={t("mocef.import.file")} />
                <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>{t("mocef.import.choose")}</button>
              </div>
              {selectedFile && !sourceEdited && (
                <p className="mocef-hint mocef-import__selected-file" role="status">
                  {t("mocef.import.selectedFile", {
                    name: selectedFile.name,
                    size: formatFileSize(selectedFile.size, fileSizeLocale(lang)),
                  })}
                </p>
              )}
              {selectedFile && sourceEdited && (
                <p className="mocef-hint mocef-import__provenance" role="status">
                  {t("mocef.import.editedFile", {
                    name: selectedFile.name,
                    size: formatFileSize(selectedFile.size, fileSizeLocale(lang)),
                    current: formatFileSize(textByteSize(importText), fileSizeLocale(lang)),
                  })}
                </p>
              )}
              {!selectedFile && importText.trim() !== "" && (
                <p className="mocef-hint mocef-import__provenance" role="status">
                  {t("mocef.import.manualInput", {
                    size: formatFileSize(textByteSize(importText), fileSizeLocale(lang)),
                  })}
                </p>
              )}
              <details className="mocef-import__raw" open={rawOpen}>
                <summary
                  onClick={(event) => {
                    event.preventDefault();
                    setRawOpen((value) => !value);
                  }}
                >
                  {t("mocef.import.rawSummary")}
                </summary>
                <div className="mocef-import__raw-body">
                  <label className="mocef-import__paste">
                    <span>{t("mocef.import.paste")}</span>
                    <textarea className="jm-cockpit-markdown-editor" value={importText} onChange={(event) => {
                      const value = event.currentTarget.value;
                      setImportText(value);
                      importTextRef.current = value;
                      // U07: raw editing makes the file provenance stale and
                      // immediately invalidates preview/conflict/comparison/
                      // confirmation/error; a new validation binds a new preview.
                      setSourceEdited(true);
                      // Typing/pasting marks dirty without prompting per keystroke.
                      invalidatePreview(false);
                    }} rows={8} spellCheck={false} />
                  </label>
                </div>
              </details>
              <button type="button" className="letter-btn" disabled={busy || previewBusy || !importText.trim()} onClick={() => void parseAndPreview(importText)}>{t("mocef.import.preview")}</button>
              {(busy || previewBusy) && <p role="status">{t("mocef.loading")}</p>}
              {importError && <p className="mocef-error" role="alert">{importError}</p>}
              {readOnlyConflictBody && (
                <section className="mocef-privacy mocef-conflict-report" aria-label={t("mocef.conflict.reportTitle")}>
                  <strong>{t("mocef.conflict.reportTitle")}</strong>
                  <p className="mocef-warning" role="status">{t("mocef.conflict.readOnlyHint")}</p>
                  <p><strong>{t("mocef.conflict.target")}:</strong> {readOnlyConflictBody.target.storage}: {readOnlyConflictBody.target.id}</p>
                  {readOnlyConflictBody.expectedVersion !== undefined && (
                    <p><strong>{t("mocef.conflict.expectedVersion")}:</strong> {readOnlyConflictBody.expectedVersion}</p>
                  )}
                  {readOnlyConflictBody.actualVersion !== undefined && (
                    <p><strong>{t("mocef.conflict.actualVersion")}:</strong> {readOnlyConflictBody.actualVersion}</p>
                  )}
                  {readOnlyConflictBody.operationId && (
                    <p><strong>{t("mocef.conflict.operationId")}:</strong> {readOnlyConflictBody.operationId}</p>
                  )}
                  {readOnlyDiagnosis?.safeReason && (
                    <p><strong>{t("mocef.conflict.safeReason")}:</strong> {readOnlyDiagnosis.safeReason}</p>
                  )}
                  {readOnlyDiagnosis && (
                    <>
                      <p className="mocef-conflict-report__diagnosis">
                        <strong>{t("mocef.conflict.diagnosis")}:</strong> {t(readOnlyDiagnosis.explainKey)}
                      </p>
                      <p className="mocef-hint mocef-conflict-report__next">{t(readOnlyDiagnosis.nextKey)}</p>
                    </>
                  )}
                  <p className="mocef-hint">{t("mocef.conflict.reportNoApply")}</p>
                </section>
              )}
              {portfolioComparison && (
                <section className="mocef-privacy mocef-portfolio" role="region" aria-label={t("mocef.portfolio.title")}>
                  <strong>{t("mocef.portfolio.title")}</strong>
                  {portfolioComparison.unchanged ? (
                    <p role="status">{t("mocef.portfolio.unchanged")}</p>
                  ) : (
                    <>
                      <p className="mocef-warning">
                        {t("mocef.portfolio.diffTitle", { count: portfolioComparison.differences.length })}
                      </p>
                      <ul>
                        {portfolioComparison.differences.map((difference, index) => {
                          const key = `${difference.kind}-${difference.applicationId ?? index}-${index}`;
                          if (difference.kind === "storage_mismatch") {
                            return (
                              <li key={key}>
                                {t("mocef.portfolio.storageMismatch", {
                                  documentStorage: portfolioComparison.documentStorage,
                                  currentStorage: portfolioComparison.currentStorage,
                                })}
                              </li>
                            );
                          }
                          if (difference.kind === "storage_unknown") {
                            return <li key={key}>{t("mocef.portfolio.storageUnknown")}</li>;
                          }
                          if (difference.kind === "metadata_invalid") {
                            return <li key={key}>{t("mocef.portfolio.metadataInvalid")}</li>;
                          }
                          const values = {
                            title: difference.title ?? "",
                            id: difference.applicationId ?? "",
                            fields: difference.fields.join(", "),
                          };
                          if (difference.kind === "missing_in_repository") {
                            return <li key={key}>{t("mocef.portfolio.diff.missingInRepository", values)}</li>;
                          }
                          if (difference.kind === "missing_in_export") {
                            return <li key={key}>{t("mocef.portfolio.diff.missingInExport", values)}</li>;
                          }
                          if (difference.kind === "duplicate_in_export") {
                            return <li key={key}>{t("mocef.portfolio.diff.duplicateInExport", values)}</li>;
                          }
                          return <li key={key}>{t("mocef.portfolio.diff.changed", values)}</li>;
                        })}
                      </ul>
                    </>
                  )}
                  {portfolioComparison.omittedOptionalGroups.length > 0 && (
                    <p className="mocef-hint mocef-portfolio__omitted">
                      {t("mocef.portfolio.omittedGroups", {
                        groups: portfolioComparison.omittedOptionalGroups
                          .map((group) => t(PORTFOLIO_GROUP_KEYS[group]))
                          .join(", "),
                      })}
                    </p>
                  )}
                  {portfolioComparison.multipart && (
                    <p className="mocef-hint mocef-portfolio__parts">
                      {t("mocef.portfolio.multipart", {
                        part: portfolioComparison.part,
                        totalParts: portfolioComparison.totalParts,
                      })}
                    </p>
                  )}
                  <p className="mocef-hint">
                    {portfolioComparison.exportScope === "selected_fields"
                      ? t("mocef.portfolio.scopeSelected")
                      : t("mocef.portfolio.scopeFull")}
                  </p>
                  <p className="mocef-hint">{t("mocef.portfolio.readOnlyNote")}</p>
                </section>
              )}
              {preview && (() => {
                const ready = preview.canApply && conflictItems.length === 0;
                const effectiveChanges =
                  (counts.new ?? 0) + (counts.update ?? 0) + (counts.needs_confirmation ?? 0);
                const beforeCount = preview.beforeCount ?? applications.length;
                const afterCount = preview.afterCount ?? beforeCount + (counts.new ?? 0);
                // A file with only unchanged no-ops writes nothing and has no
                // conflicts or policy blocks; it must not be presented as a
                // blocked import or policy count in either storage mode.
                const unchangedOnly =
                  preview.items.length > 0 &&
                  effectiveChanges === 0 &&
                  conflictItems.length === 0 &&
                  preview.items.every((entry) => entry.status === "unchanged");
                return (
                <div className="mocef-preview">
                  <section className="mocef-preview__overview" aria-label={t("mocef.preview.overviewTitle")}>
                    <div className="mocef-preview__overview-head">
                      <strong className="mocef-preview__overview-title">{t("mocef.preview.overviewTitle")}</strong>
                      <span className={`mocef-preview__readiness ${ready || unchangedOnly ? "is-ready" : "is-blocked"}`}>
                        {unchangedOnly
                          ? t("mocef.preview.status.unchanged")
                          : ready
                            ? t("mocef.preview.ready")
                            : t("mocef.preview.blocked")}
                      </span>
                    </div>
                    <p className="mocef-preview__meta">
                      {previewSummaryLine(t, effectiveChanges, conflictItems.length)}
                    </p>
                    <p className="mocef-preview__stock">
                      {ready || unchangedOnly
                        ? t("mocef.preview.stock.ready", {
                            before: beforeCount,
                            after: unchangedOnly ? beforeCount : afterCount,
                          })
                        : t("mocef.preview.stock.blocked", { before: beforeCount })}
                    </p>
                    <div className="mocef-preview__summary">
                      {Object.entries(counts).map(([status, count]) => <span key={status} className={`mocef-pill is-${status}`}>{statusLabel(t, status as MocefPreviewItem["status"])}: {count}</span>)}
                    </div>
                    {presentation && (
                      <ul className="mocef-preview__counts" aria-label={t("mocef.preview.counts.title")}>
                        <li className="mocef-preview__count">
                          {countLine(t, "mocef.preview.counts.recognized", presentation.counts.recognized)}
                        </li>
                        <li className="mocef-preview__count">
                          {countLine(t, "mocef.preview.counts.effective", presentation.counts.effective)}
                        </li>
                        <li className="mocef-preview__count">
                          {countLine(t, "mocef.preview.counts.policyBlocked", presentation.counts.policyBlocked)}
                        </li>
                        <li className="mocef-preview__count">
                          {countLine(t, "mocef.preview.counts.conflict", presentation.counts.conflicts)}
                        </li>
                        <li className="mocef-preview__count">
                          {countLine(t, "mocef.preview.counts.applied", presentation.counts.applied)}
                        </li>
                      </ul>
                    )}
                    {storageMode === "remote" &&
                      presentation?.validDocument === true &&
                      presentation.counts.policyBlocked > 0 &&
                      presentation.counts.conflicts === 0 && (
                        <p className="mocef-hint mocef-preview__remote-valid" role="status">
                          {t("mocef.import.remoteValidFile")}
                        </p>
                      )}
                    {(counts.new ?? 0) > 0 && (
                      <p className="mocef-hint mocef-preview__create-defaults">
                        {t("mocef.preview.createDefaults")}
                      </p>
                    )}
                    {preview.warnings.length > 0 && (
                      <section className="mocef-privacy mocef-preview__warnings" aria-label={t("mocef.import.warningsTitle")}>
                        <strong>{t("mocef.import.warningsTitle")}</strong>
                        {preview.warnings.map((warning) => (
                          <p className="mocef-warning" key={warning}>{understandableWarning(warning, t)}</p>
                        ))}
                      </section>
                    )}
                  </section>
                  {policyBlockedItems.length > 0 && (
                    <section className="mocef-privacy mocef-policy" aria-label={t("mocef.policy.title")}>
                      <strong>{t("mocef.policy.title")}</strong>
                      <p className="mocef-warning" role="status">{t("mocef.policy.intro")}</p>
                      <ul className="mocef-policy__list">
                        {policyBlockedItems.map((entry) => {
                          const operation = preview.document.operations.find(
                            (candidate) => candidate.operationId === entry.operationId
                          );
                          const reportInput = conflictReportInputFor(preview.document, entry.item, storage);
                          const operationTarget = operation && "target" in operation ? operation.target : null;
                          const target = reportInput
                            ? { storage: reportInput.storage, id: reportInput.targetId }
                            : operationTarget;
                          return (
                            <li key={entry.operationId} className="mocef-preview__item is-policy-blocked">
                              <div className="mocef-preview__line">
                                <strong className="mocef-preview__title">{entry.title}</strong>
                                <span className="mocef-pill is-policy-blocked">
                                  {t("mocef.preview.plannedAction", { action: operationLabel(entry.op, t) })}
                                </span>
                                {target && <span className="mocef-preview__target">{target.storage}: {target.id}</span>}
                              </div>
                              <p className="mocef-policy__cause">{t("mocef.policy.cause")}</p>
                              <p className="mocef-policy__next">{t("mocef.policy.nextAction")}</p>
                              <p className="mocef-hint mocef-policy__not-compared">{t("mocef.preview.notCompared")}</p>
                              {reportInput && (
                                <button
                                  type="button"
                                  className="btn-ghost mocef-conflicts__download"
                                  onClick={() => downloadConflictReport(entry.item)}
                                >
                                  {t("mocef.conflict.download")}
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  )}
                  {realConflictItems.length > 0 && (
                    <section className="mocef-privacy mocef-conflicts" aria-label={t("mocef.conflict.title")}>
                      <strong>{t("mocef.conflict.title")}</strong>
                      <p className="mocef-warning" role="alert">{t("mocef.conflict.blockedHint")}</p>
                      <p className="mocef-hint mocef-conflicts__guide">{t("mocef.conflict.guide")}</p>
                      <ul className="mocef-conflicts__groups" aria-label={t("mocef.conflict.groups")}>
                        {conflictGroups.map((group) => (
                          <li key={group.status}>
                            <span className={`mocef-conflict-group is-${group.status}`}>
                              {statusLabel(t, group.status)} ({group.count})
                            </span>
                          </li>
                        ))}
                      </ul>
                      <ul className="mocef-conflicts__list">
                        {realConflictItems.map((presentationItem) => {
                          const item = presentationItem.item;
                          const reportInput = conflictReportInputFor(preview.document, item, storage);
                          const operation = preview.document.operations.find((entry) => entry.operationId === item.operationId);
                          const operationTarget = operation && "target" in operation ? operation.target : null;
                          const target = reportInput
                            ? { storage: reportInput.storage, id: reportInput.targetId }
                            : operationTarget;
                          const hasDiff = item.before !== undefined && item.after !== undefined;
                          return (
                            <li key={item.operationId} className={`mocef-conflicts__item is-${item.status}`}>
                              <div className="mocef-preview__line">
                                <strong className={`mocef-preview__status is-${item.status}`}>{statusLabel(t, item.status)}</strong>
                                <span className="mocef-preview__op">{operationLabel(item.op, t)}</span>
                                <span className="mocef-preview__title">{item.title}</span>
                              </div>
                              {(target || reportInput?.expectedVersion !== undefined || reportInput?.actualVersion !== undefined) && (
                                <dl className="mocef-conflicts__meta">
                                  {target && (
                                    <div>
                                      <dt>{t("mocef.conflict.target")}</dt>
                                      <dd>{target.storage}: {target.id}</dd>
                                    </div>
                                  )}
                                  {reportInput?.expectedVersion !== undefined && (
                                    <div>
                                      <dt>{t("mocef.conflict.expectedVersion")}</dt>
                                      <dd>{reportInput.expectedVersion}</dd>
                                    </div>
                                  )}
                                  {reportInput?.actualVersion !== undefined && (
                                    <div>
                                      <dt>{t("mocef.conflict.actualVersion")}</dt>
                                      <dd>{reportInput.actualVersion}</dd>
                                    </div>
                                  )}
                                </dl>
                              )}
                              {!REDUNDANT_CONFLICT_REASON_STATUSES.has(item.status) && [...new Set(item.reasons)].map((reason) => <p className="mocef-conflicts__reason" key={reason}>{localizedPreviewReason(reason, t)}</p>)}
                              <p className="mocef-hint">{t(CONFLICT_EXPLANATION_KEYS[item.status] ?? "mocef.conflict.explain.generic")}</p>
                              <p className="mocef-hint mocef-conflicts__next">{t(CONFLICT_NEXT_KEYS[item.status] ?? "mocef.conflict.next.generic")}</p>
                              {hasDiff && (
                                <details className="mocef-preview__details">
                                  <summary>{t("mocef.preview.diff")}</summary>
                                  <div className="mocef-preview__details-body">
                                    <DiffContent item={item} />
                                  </div>
                                </details>
                              )}
                              {reportInput && (
                                <button type="button" className="btn-ghost mocef-conflicts__download" onClick={() => downloadConflictReport(item)}>
                                  {t("mocef.conflict.download")}
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                      {reportableConflictCount > 1 && (
                        <button type="button" className="btn-ghost mocef-conflicts__download-all" onClick={downloadAllConflictReports}>
                          {t("mocef.conflict.downloadAll")}
                        </button>
                      )}
                    </section>
                  )}
                  {storageMode === "remote" && <p className="mocef-warning" role="alert">{t("mocef.import.risBlocked")}</p>}
                  {normalItems.length > 0 ? (
                    <ul className="mocef-preview__list">
                      {normalItems.map((item) => {
                        const operation = preview.document.operations.find((entry) => entry.operationId === item.operationId);
                        const target = operation && "target" in operation ? operation.target : null;
                        return (
                          <li key={item.operationId} className={`mocef-preview__item is-${item.status}`}>
                            <div className="mocef-preview__line">
                              <strong className={`mocef-preview__status is-${item.status}`}>{statusLabel(t, item.status)}</strong>
                              {showsOperationLabelInNormalItem(item) && (
                                <span className="mocef-preview__op">{operationLabel(item.op, t)}</span>
                              )}
                              <span className="mocef-preview__title">{item.title}</span>
                              {target && <span className="mocef-preview__target">{target.storage}: {target.id}</span>}
                            </div>
                            <details className="mocef-preview__details">
                              <summary>{t("mocef.preview.diff")}</summary>
                              <div className="mocef-preview__details-body">
                                {item.op === "create" && (
                                  <div className="mocef-preview__create-meta">
                                    <p>{t("mocef.preview.createStatusLine")}</p>
                                    <p>
                                      {t("mocef.preview.createDateLine", {
                                        value:
                                          typeof item.after?.applicationDate === "string" && item.after.applicationDate
                                            ? item.after.applicationDate
                                            : t("mocef.preview.createDateMissing"),
                                      })}
                                    </p>
                                  </div>
                                )}
                                {[...new Set(item.reasons)].map((reason) => <p key={reason}>{localizedPreviewReason(reason, t)}</p>)}
                                <DiffContent item={item} />
                              </div>
                            </details>
                          </li>
                        );
                      })}
                    </ul>
                  ) : realConflictItems.length > 0 ? (
                    <p className="mocef-hint mocef-preview__only-conflicts">{t("mocef.preview.onlyConflicts")}</p>
                  ) : policyBlockedItems.length > 0 ? (
                    <p className="mocef-hint mocef-preview__only-policy">{t("mocef.preview.onlyPolicyBlocked")}</p>
                  ) : (
                    <p className="mocef-hint mocef-preview__empty">{t("mocef.preview.empty")}</p>
                  )}
                  <div className="mocef-preview__actions">
                    {!ready && !unchangedOnly && <p className="mocef-hint mocef-preview__blocked-hint">{t("mocef.import.applyBlockedHint")}</p>}
                    <label className="mocef-confirm">
                      <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.currentTarget.checked)} />
                      {t("mocef.import.confirm")}
                    </label>
                    <button type="button" className="letter-btn" disabled={!preview.canApply || busy || previewBusy || !confirmed || preview.items.some(isBlockingPreview)} onClick={() => void apply()}>{t("mocef.import.apply")}</button>
                    {storageMode === "session" && (
                      <button type="button" className="btn-ghost" onClick={() => setWorkflowOpen((value) => !value)} aria-expanded={workflowOpen} aria-controls="mocef-workflow-panel">
                        {t("mocef.workflow.open")}
                      </button>
                    )}
                  </div>
                </div>
                );
              })()}
              {preview && workflowOpen && storageMode === "session" && preview.storageMode === "session" && (
                <MocefWorkflowPanel
                  preview={preview}
                  repository={repository}
                  storageMode={storageMode}
                  contextKey={contextKey}
                  onChanged={onChanged}
                  onDirtyChange={setWorkflowDirty}
                />
              )}
            </div>
          )}
          {message && (
            <p className="mocef-ok" role="status">
              <span>{message}</span>
              {message === t("mocef.import.done") && importSummary && (
                <span className="mocef-ok__detail">
                  {t("mocef.import.doneDetail", {
                    created: importSummary.created,
                    updated: importSummary.updated,
                    unchanged: importSummary.unchanged,
                    before: importSummary.before,
                    after: importSummary.after,
                  })}
                </span>
              )}
            </p>
          )}
          </>
        )}
      </div>
      {pendingImport && (
        <ExchangeImportDialog
          file={pendingImport.file}
          detection={pendingImport.detection}
          currentTarget="mocef"
          onOpenTarget={openImportTarget}
          onCancel={() => setPendingImport(null)}
        />
      )}
      {helpOpen && <MocefHelpDialog onClose={() => { setHelpOpen(false); helpButtonRef.current?.focus(); }} />}
    </section>
  );
}
