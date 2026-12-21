import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useLang } from "../i18n";
import { fileSizeLocale, formatFileSize } from "../lib/fileSize";
import {
  applyCareerContextImport,
  CareerContextExchangeError,
  exportCareerContextMarkdown,
  parseAndPreviewCareerContextMarkdown,
  type CareerContextExchangeIssue,
  type CareerContextImportPreview,
} from "../lib/career/contextExchange";
import type { CareerContextV1 } from "../lib/career/knowledge";
import {
  detectExchangeImport,
  type DetectedExchangeImport,
  type ExchangeImportFilePayload,
  type ExchangeImportTarget,
  type ExchangeIncomingImport,
} from "../lib/import/exchangeImportDetection";
import ExchangeImportDialog from "./ExchangeImportDialog";
import "../career-context-collapsible.css";

export interface CareerContextExchangeProps {
  baseContext: CareerContextV1;
  onApply?: (context: CareerContextV1) => void;
  onReset?: () => void;
  /** Optional: forwards a file detected for the other target area. */
  onOpenExternalImport?: (target: ExchangeImportTarget, file: ExchangeImportFilePayload) => boolean | void;
  /** Optional: an import handed over from the other exchange area. */
  incomingImport?: ExchangeIncomingImport | null;
  /** Optional: acknowledges a consumed incoming import. */
  onIncomingImportHandled?: (id: number) => void;
  /** Optional: identity/context key; a change discards a pending dialog. */
  contextKey?: string;
  /** Optional: transient jump-navigation highlight on the section. */
  jumpHighlighted?: boolean;
}

const ISSUE_KEYS: Record<string, string> = {
  size: "career.context.issue.size",
  format: "career.context.issue.format",
  schemaVersion: "career.context.issue.schemaVersion",
  validation: "career.context.issue.validation",
  envelope: "career.context.issue.envelope",
  json: "career.context.issue.json",
  "json-blocks": "career.context.issue.jsonBlocks",
  structure: "career.context.issue.structure",
  depth: "career.context.issue.depth",
  "url-text": "career.context.issue.urlText",
  url: "career.context.issue.url",
  locator: "career.context.issue.locator",
  confirmation: "career.context.issue.confirmation",
  duplicate: "career.context.issue.duplicate",
  "source-reference": "career.context.issue.sourceReference",
  conflict: "career.context.issue.conflict",
  "mocef-format": "career.context.issue.mocef",
};

const VALIDATION_ISSUE_CODES = new Set([
  "structure",
  "validation",
  "size",
  "depth",
  "duplicate",
  "source-reference",
  "url",
  "url-text",
  "locator",
]);

interface GroupedCareerIssue {
  key: string;
  label: string;
  count: number;
  fields: string[];
}

export function CareerContextExchange({
  baseContext,
  onApply,
  onReset,
  onOpenExternalImport,
  incomingImport = null,
  onIncomingImportHandled,
  contextKey = "",
  jumpHighlighted = false,
}: CareerContextExchangeProps) {
  const { t, lang } = useLang();
  const [markdown, setMarkdown] = useState("");
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number } | null>(null);
  const [preview, setPreview] = useState<CareerContextImportPreview | null>(null);
  const [applied, setApplied] = useState<{ conflicts: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<CareerContextExchangeIssue[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [exported, setExported] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  // 01F: a selected file only opens the shared review dialog; the editor is
  // untouched until the user explicitly confirms the target action.
  const [pendingImport, setPendingImport] = useState<{
    file: ExchangeImportFilePayload;
    detection: DetectedExchangeImport;
  } | null>(null);
  // FT02: local-only collapsed default; never persisted or restored.
  const [open, setOpen] = useState(false);
  const ownApplyRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const incomingHandledRef = useRef(onIncomingImportHandled);
  const readEpochRef = useRef(0);

  // Unsaved Markdown input or a live preview must be explicitly discarded.
  const dirty = markdown.length > 0 || preview !== null;

  useEffect(() => {
    // FA04: a stale preview and its confirmation must never survive a parent
    // update — otherwise the same import could be applied twice. Only the
    // success status survives an apply that this component performed itself.
    setPreview(null);
    setConfirmed(false);
    setIssues([]);
    setExported(false);
    setDownloadUrl(null);
    if (ownApplyRef.current) {
      ownApplyRef.current = false;
      return;
    }
    setApplied(null);
    setError(null);
  }, [baseContext]);

  useEffect(() => () => {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  }, [downloadUrl]);

  const groupIssues = (items: CareerContextExchangeIssue[]): GroupedCareerIssue[] => {
    const groups = new Map<string, { count: number; fields: Set<string> }>();
    for (const issue of items) {
      const key = ISSUE_KEYS[issue.code] ?? "career.context.issue.generic";
      const existing = groups.get(key) ?? { count: 0, fields: new Set<string>() };
      existing.count += 1;
      if (issue.field) existing.fields.add(issue.field);
      groups.set(key, existing);
    }
    return [...groups.entries()].map(([key, group]) => ({
      key,
      label: t(key),
      count: group.count,
      fields: [...group.fields].sort(),
    }));
  };

  const renderIssueList = (items: CareerContextExchangeIssue[]) => {
    const groups = groupIssues(items);
    if (groups.length === 0) return null;
    return (
      <ul>
        {groups.map((group) => (
          <li key={group.key}>
            {group.count > 1
              ? t("career.context.issue.grouped", { label: group.label, count: group.count })
              : group.label}
            {group.fields.length > 0
              ? ` ${t("career.context.issue.fields", { fields: group.fields.join(", ") })}`
              : ""}
          </li>
        ))}
      </ul>
    );
  };

  const parseFallbackKey = (issues: CareerContextExchangeIssue[]): string => {
    if (issues.some((issue) => issue.code === "mocef-format")) return "career.context.errorMocef";
    if (issues.some((issue) => issue.code === "format" || issue.code === "schemaVersion")) {
      return "career.context.errorFormat";
    }
    if (issues.some((issue) => VALIDATION_ISSUE_CODES.has(issue.code))) {
      return "career.context.errorValidation";
    }
    return "career.context.errorRead";
  };

  const fail = (cause: unknown, fallbackKey: string, classifyParse = false) => {
    const causeIssues = cause instanceof CareerContextExchangeError ? cause.issues : [];
    setPreview(null);
    setApplied(null);
    if (causeIssues.some((issue) => issue.code === "mocef-format")) {
      // One targeted format hint, no repeated generic structure list.
      setIssues([]);
      setError(t("career.context.errorMocef"));
      return;
    }
    setIssues(causeIssues);
    setError(t(classifyParse ? parseFallbackKey(causeIssues) : fallbackKey));
  };

  const prepareText = (text: string) => {
    setApplied(null);
    setConfirmed(false);
    setError(null);
    setIssues([]);
    try {
      setPreview(parseAndPreviewCareerContextMarkdown(baseContext, text));
    } catch (cause) {
      fail(cause, "career.context.errorRead", true);
    }
  };

  const prepare = () => {
    prepareText(markdown);
  };

  const apply = () => {
    if (!preview) return;
    try {
      const result = applyCareerContextImport(baseContext, preview, confirmed);
      ownApplyRef.current = true;
      setApplied({ conflicts: result.conflicts.length });
      onApply?.(result.context);
      setError(null);
      setIssues([]);
    } catch (cause) {
      fail(cause, "career.context.errorApply");
    }
  };

  const resetFileInput = () => {
    if (fileRef.current) fileRef.current.value = "";
  };

  const confirmDiscard = () => {
    if (!dirty) return true;
    if (typeof window === "undefined" || typeof window.confirm !== "function") return false;
    return window.confirm(t("career.context.discardPrompt"));
  };

  const clearImportState = () => {
    readEpochRef.current += 1;
    setMarkdown("");
    setSelectedFile(null);
    setPreview(null);
    setApplied(null);
    setConfirmed(false);
    setError(null);
    setIssues([]);
    setExported(false);
    setDownloadUrl(null);
    resetFileInput();
  };

  const exportContext = () => {
    if (!confirmDiscard()) return;
    try {
      const exportedMarkdown = exportCareerContextMarkdown(baseContext, { includeLocator: false });
      setMarkdown(exportedMarkdown);
      setSelectedFile(null);
      setPreview(null);
      setApplied(null);
      setConfirmed(false);
      setError(null);
      setIssues([]);
      setExported(true);
      resetFileInput();
      if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        const blob = new Blob([exportedMarkdown], { type: "text/markdown;charset=utf-8" });
        setDownloadUrl(URL.createObjectURL(blob));
      }
    } catch (cause) {
      fail(cause, "career.context.errorExport");
    }
  };

  const reset = () => {
    if (!confirmDiscard()) return;
    clearImportState();
    onReset?.();
  };

  const dismissPendingImport = () => {
    readEpochRef.current += 1;
    setPendingImport(null);
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    // 01F: every new selection invalidates an older in-flight read; only the
    // newest read may open the shared dialog. File name and MIME type are
    // metadata only — the validated content alone decides.
    const epoch = ++readEpochRef.current;
    if (file.size > 1024 * 1024) {
      setPendingImport(null);
      setIssues([]);
      setError(t("career.context.tooLarge"));
      return;
    }
    // 01F: the existing editor input stays untouched. The file only opens the
    // shared dialog; replacement is guarded by confirmDiscard on explicit use.
    setPendingImport(null);
    try {
      const text = await file.text();
      if (epoch !== readEpochRef.current) return;
      if (!text.trim()) {
        // 01F: an empty file never clears the editor; it only reports why the
        // selection cannot be imported.
        setError(t("career.context.emptyFile"));
        return;
      }
      // A previous editor/preview error stays visible: the dialog only adds
      // the file review on top and the editor content is unchanged.
      setPendingImport({
        file: { name: file.name, size: file.size, markdown: text },
        detection: detectExchangeImport(text, "career-context"),
      });
    } catch {
      if (epoch !== readEpochRef.current) return;
      // 01F: a read failure keeps the current editor content and only reports
      // the failed selection.
      setError(t("career.context.readFailed"));
    }
  };

  const openImportTarget = (target: ExchangeImportTarget) => {
    if (!pendingImport) return;
    const { file } = pendingImport;
    if (target !== "career-context") {
      // Wrong target area: never touch this editor, hand the file over.
      setPendingImport(null);
      if (onOpenExternalImport) {
        onOpenExternalImport(target, file);
        return;
      }
      setIssues([]);
      setError(t("career.context.errorMocef"));
      return;
    }
    if (!confirmDiscard()) return;
    clearImportState();
    setPendingImport(null);
    setOpen(true);
    setMarkdown(file.markdown);
    setSelectedFile({ name: file.name, size: file.size });
    prepareText(file.markdown);
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    void readFile(file);
  };

  useEffect(() => {
    incomingHandledRef.current = onIncomingImportHandled;
  });

  useEffect(() => {
    // 01F: an identity/context switch discards a pending dialog and any
    // in-flight file read without applying anything — the file belongs to the
    // previous context.
    readEpochRef.current += 1;
    setPendingImport(null);
  }, [contextKey, baseContext]);

  useEffect(() => () => {
    // A pending read must never resolve into an unmounted component.
    readEpochRef.current += 1;
  }, []);

  useEffect(() => {
    // 01F: a file handed over from the other exchange area opens this area
    // explicitly; unsaved input is guarded by the existing discard prompt and
    // stays untouched when the prompt is cancelled.
    if (!incomingImport || incomingImport.target !== "career-context") return;
    const { id, file } = incomingImport;
    readEpochRef.current += 1;
    setPendingImport(null);
    setOpen(true);
    if (!confirmDiscard()) {
      incomingHandledRef.current?.(id);
      return;
    }
    clearImportState();
    setMarkdown(file.markdown);
    setSelectedFile({ name: file.name, size: file.size });
    prepareText(file.markdown);
    incomingHandledRef.current?.(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingImport]);

  const blocked =
    !preview ||
    preview.errors.length > 0 ||
    preview.conflicts.length > 0 ||
    !confirmed;

  const toggleLabel = lang === "de"
    ? (open ? "Arbeitsbereich schließen" : "Arbeitsbereich öffnen")
    : (open ? "Close workspace" : "Open workspace");

  return (
    <section
      id="career-context-exchange"
      tabIndex={-1}
      className={`career-context-exchange${jumpHighlighted ? " applications-jump-target" : ""}`}
      aria-labelledby="career-context-exchange-title"
    >
      <div className="career-context-exchange__head">
        <h4 id="career-context-exchange-title" className="career-context-exchange__title">{t("career.context.title")}</h4>
        <button
          type="button"
          className="career-context-exchange__toggle"
          aria-expanded={open}
          aria-controls="career-context-exchange-workspace"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="career-context-exchange__toggle-label">{toggleLabel}</span>
          <span className="career-context-exchange__chevron" aria-hidden="true" />
        </button>
      </div>
      <div
        id="career-context-exchange-workspace"
        className="career-context-exchange__workspace"
        hidden={!open}
      >
        {open ? (
          <>
            <p className="career-context-exchange__intro">{t("career.context.intro")}</p>
            <p className="career-context-exchange__session-note">{t("career.context.sessionOnly")}</p>
            <div className="career-context-exchange__editor">
              <label className="career-context-exchange__label" htmlFor="career-context-markdown">{t("career.context.importLabel")}</label>
              <textarea
                id="career-context-markdown"
                className="jm-cockpit-markdown-editor career-context-exchange__textarea"
                value={markdown}
                onChange={(event) => {
                  setMarkdown(event.target.value);
                  setPreview(null);
                  setApplied(null);
                  setConfirmed(false);
                  setError(null);
                  setIssues([]);
                  setExported(false);
                }}
                rows={12}
                placeholder={t("career.context.placeholder")}
              />
            </div>
            <div className="career-context-exchange__file">
              <label className="career-context-exchange__label" htmlFor="career-context-markdown-file">
                {t("career.context.fileLabel")}
              </label>
              <input
                ref={fileRef}
                id="career-context-markdown-file"
                className="visually-hidden"
                type="file"
                accept=".md,text/markdown,text/plain"
                onChange={onFile}
              />
              <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>
                {t("career.context.chooseFile")}
              </button>
              {selectedFile ? (
                <p role="status">
                  {t("career.context.selectedFile", {
                    name: selectedFile.name,
                    size: formatFileSize(selectedFile.size, fileSizeLocale(lang)),
                  })}
                </p>
              ) : null}
            </div>
            <div className="career-context-exchange__actions">
              <button type="button" className="letter-btn" onClick={exportContext}>
                {t("career.context.export")}
              </button>
              <button type="button" className="btn-ghost" onClick={prepare} disabled={!markdown.trim()}>
                {t("career.context.previewAction")}
              </button>
              <button type="button" className="btn-ghost" onClick={reset}>
                {t("career.context.reset")}
              </button>
              {downloadUrl ? (
                <a className="btn-ghost career-context-exchange__download" href={downloadUrl} download="career-context.md">
                  {t("career.context.download")}
                </a>
              ) : null}
            </div>
            {exported ? <p role="status">{t("career.context.exported")}</p> : null}
            {error ? (
              <div role="alert">
                <p>{error}</p>
                {issues.length > 0 ? renderIssueList(issues) : null}
              </div>
            ) : null}
            {preview ? (
              <div className="career-context-exchange__preview" aria-label={t("career.context.previewLabel")}>
                <h5>{t("career.context.previewTitle")}</h5>
                <p>
                  {t("career.context.additions", {
                    sources: preview.additions.sources ?? 0,
                    facts: preview.additions.facts ?? 0,
                    recommendations: preview.additions.recommendations ?? 0,
                  })}
                </p>
                <p>{t("career.context.synthetic", { value: preview.synthetic ? t("career.context.yes") : t("career.context.no") })}</p>
                {preview.errors.length > 0 ? (
                  <div role="alert">
                    <p>{t("career.context.validationErrors")}</p>
                    {renderIssueList(preview.errors)}
                  </div>
                ) : null}
                {preview.duplicateIds.length > 0 ? (
                  <p role="alert">{t("career.context.duplicateIds", { ids: preview.duplicateIds.join(", ") })}</p>
                ) : null}
                {preview.sourceErrors.length > 0 ? (
                  <p role="alert">{t("career.context.sourceErrors", { count: preview.sourceErrors.length })}</p>
                ) : null}
                {preview.conflicts.length > 0 ? (
                  <p role="alert">
                    {t("career.context.conflicts", {
                      list: preview.conflicts.map((conflict) => `${conflict.entity}:${conflict.id}`).join(", "),
                    })}
                  </p>
                ) : null}
                <label>
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(event) => setConfirmed(event.target.checked)}
                  />
                  {t("career.context.confirm")}
                </label>
                <div className="career-context-exchange__apply">
                  <button type="button" className="letter-btn" onClick={apply} disabled={blocked || applied !== null}>
                    {t("career.context.apply")}
                  </button>
                </div>
              </div>
            ) : null}
            {applied ? (
              <p role="status">{t("career.context.applied", { conflicts: applied.conflicts })}</p>
            ) : null}
          </>
        ) : null}
      </div>
      {pendingImport && (
        <ExchangeImportDialog
          file={pendingImport.file}
          detection={pendingImport.detection}
          currentTarget="career-context"
          onOpenTarget={openImportTarget}
          onCancel={dismissPendingImport}
        />
      )}
    </section>
  );
}
