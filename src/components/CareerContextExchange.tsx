import { useEffect, useRef, useState } from "react";
import { useLang } from "../i18n";
import {
  applyCareerContextImport,
  CareerContextExchangeError,
  exportCareerContextMarkdown,
  parseAndPreviewCareerContextMarkdown,
  type CareerContextExchangeIssue,
  type CareerContextImportPreview,
} from "../lib/career/contextExchange";
import type { CareerContextV1 } from "../lib/career/knowledge";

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
  const { t } = useLang();
  const [markdown, setMarkdown] = useState("");
  const [preview, setPreview] = useState<CareerContextImportPreview | null>(null);
  const [applied, setApplied] = useState<{ conflicts: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<CareerContextExchangeIssue[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [exported, setExported] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const ownApplyRef = useRef(false);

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

  const exportContext = () => {
    try {
      const exportedMarkdown = exportCareerContextMarkdown(baseContext, { includeLocator: false });
      setMarkdown(exportedMarkdown);
      setPreview(null);
      setApplied(null);
      setConfirmed(false);
      setError(null);
      setIssues([]);
      setExported(true);
      if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        const blob = new Blob([exportedMarkdown], { type: "text/markdown;charset=utf-8" });
        setDownloadUrl(URL.createObjectURL(blob));
      }
    } catch (cause) {
      fail(cause, "career.context.errorExport");
    }
  };

  const reset = () => {
    setMarkdown("");
    setPreview(null);
    setApplied(null);
    setConfirmed(false);
    setError(null);
    setIssues([]);
    setExported(false);
    setDownloadUrl(null);
    onReset?.();
  };

  const blocked =
    !preview ||
    preview.errors.length > 0 ||
    preview.conflicts.length > 0 ||
    !confirmed;

  return (
    <section className="career-context-exchange" aria-labelledby="career-context-exchange-title">
      <h4 id="career-context-exchange-title" className="career-context-exchange__title">{t("career.context.title")}</h4>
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
    </section>
  );
}
