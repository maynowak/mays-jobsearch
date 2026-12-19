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
import "../career-context-collapsible.css";

export interface CareerContextExchangeProps {
  baseContext: CareerContextV1;
  onApply?: (context: CareerContextV1) => void;
  onReset?: () => void;
}

const ISSUE_KEYS: Record<string, string> = {
  size: "career.context.issue.size",
  format: "career.context.issue.format",
  schemaVersion: "career.context.issue.schemaVersion",
  validation: "career.context.issue.validation",
  envelope: "career.context.issue.envelope",
  json: "career.context.issue.json",
  depth: "career.context.issue.depth",
  "url-text": "career.context.issue.urlText",
  locator: "career.context.issue.locator",
  confirmation: "career.context.issue.confirmation",
  duplicate: "career.context.issue.duplicate",
};

export function CareerContextExchange({ baseContext, onApply, onReset }: CareerContextExchangeProps) {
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
  // FT02: local-only collapsed default; never persisted or restored.
  const [open, setOpen] = useState(false);
  const ownApplyRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);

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

  const issueLabel = (issue: CareerContextExchangeIssue) =>
    t(ISSUE_KEYS[issue.code] ?? "career.context.issue.generic");

  const fail = (cause: unknown, fallbackKey: string) => {
    if (cause instanceof CareerContextExchangeError) {
      setIssues(cause.issues);
    } else {
      setIssues([]);
    }
    setPreview(null);
    setApplied(null);
    setError(t(fallbackKey));
  };

  const prepare = () => {
    setApplied(null);
    setConfirmed(false);
    setError(null);
    setIssues([]);
    try {
      setPreview(parseAndPreviewCareerContextMarkdown(baseContext, markdown));
    } catch (cause) {
      fail(cause, "career.context.errorRead");
    }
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

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.md$/i.test(file.name) && file.type !== "text/markdown" && file.type !== "text/plain") {
      setIssues([]);
      setError(t("career.context.fileType"));
      return;
    }
    if (file.size > 1024 * 1024) {
      setIssues([]);
      setError(t("career.context.tooLarge"));
      return;
    }
    if (!confirmDiscard()) return;
    if (dirty) clearImportState();
    try {
      const text = await file.text();
      if (!text.trim()) {
        setMarkdown("");
        setSelectedFile(null);
        setPreview(null);
        setApplied(null);
        setConfirmed(false);
        setExported(false);
        setDownloadUrl(null);
        setIssues([]);
        setError(t("career.context.emptyFile"));
        return;
      }
      setMarkdown(text);
      setSelectedFile({ name: file.name, size: file.size });
      setPreview(null);
      setApplied(null);
      setConfirmed(false);
      setExported(false);
      setDownloadUrl(null);
      setIssues([]);
      setError(null);
    } catch {
      setMarkdown("");
      setSelectedFile(null);
      setPreview(null);
      setApplied(null);
      setConfirmed(false);
      setExported(false);
      setDownloadUrl(null);
      setIssues([]);
      setError(t("career.context.readFailed"));
    }
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    void readFile(file);
  };

  const blocked =
    !preview ||
    preview.errors.length > 0 ||
    preview.conflicts.length > 0 ||
    !confirmed;

  const toggleLabel = lang === "de"
    ? (open ? "Arbeitsbereich schließen" : "Arbeitsbereich öffnen")
    : (open ? "Close workspace" : "Open workspace");

  return (
    <section className="career-context-exchange" aria-labelledby="career-context-exchange-title">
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
                {issues.length > 0 ? (
                  <ul>
                    {issues.map((issue, index) => (
                      <li key={`${issue.code}-${index}`}>{issueLabel(issue)}</li>
                    ))}
                  </ul>
                ) : null}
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
                    <ul>
                      {preview.errors.map((issue, index) => (
                        <li key={`${issue.code}-${index}`}>{issueLabel(issue)}</li>
                      ))}
                    </ul>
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
    </section>
  );
}
