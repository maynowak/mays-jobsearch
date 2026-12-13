import { useEffect, useState } from "react";
import { useLang } from "../i18n";
import {
  applyCareerContextImport,
  parseAndPreviewCareerContextMarkdown,
  type CareerContextApplyResult,
  type CareerContextImportPreview,
} from "../lib/career/contextExchange";
import type { CareerContextV1 } from "../lib/career/knowledge";

export interface CareerContextExchangeProps {
  baseContext: CareerContextV1;
  onApply?: (context: CareerContextV1) => void;
}

export function CareerContextExchange({ baseContext, onApply }: CareerContextExchangeProps) {
  const { t, lang } = useLang();
  const [markdown, setMarkdown] = useState("");
  const [preview, setPreview] = useState<CareerContextImportPreview | null>(null);
  const [applied, setApplied] = useState<CareerContextApplyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  // B1: t() returns the key itself when it is missing. Only use a specific
  // message when it really exists, otherwise fall back to the generic one.
  const issueLabel = (code: string) => {
    const key = `career.context.issue.${code}`;
    const value = t(key);
    return value === key ? t("career.context.issueGeneric") : value;
  };
  // B2: library error texts are German; only show them in the German UI.
  const describeError = (cause: unknown, key: string) =>
    (lang === "de" && cause instanceof Error ? cause.message : t(key));

  useEffect(() => {
    // F2: a parent update after an apply must not wipe the success status.
    // The status is cleared on the next user interaction (typing, preview).
    setPreview(null);
    setConfirmed(false);
    setError(null);
  }, [baseContext]);

  const prepare = () => {
    setApplied(null);
    setConfirmed(false);
    try {
      setPreview(parseAndPreviewCareerContextMarkdown(baseContext, markdown));
      setError(null);
    } catch (cause) {
      setPreview(null);
      setError(describeError(cause, "career.context.errorRead"));
    }
  };

  const apply = () => {
    if (!preview) return;
    try {
      const result = applyCareerContextImport(baseContext, preview, confirmed);
      setApplied(result);
      onApply?.(result.context);
      setError(null);
    } catch (cause) {
      setError(describeError(cause, "career.context.errorApply"));
    }
  };

  const blocked =
    !preview ||
    preview.errors.length > 0 ||
    preview.conflicts.length > 0 ||
    !confirmed;

  return (
    <section aria-labelledby="career-context-exchange-title">
      <h2 id="career-context-exchange-title">{t("career.context.title")}</h2>
      <p>{t("career.context.intro")}</p>
      <p className="career-context__session" role="note">{t("career.context.sessionBoundary")}</p>
      <label htmlFor="career-context-markdown">{t("career.context.importLabel")}</label>
      <textarea
        id="career-context-markdown"
        value={markdown}
        onChange={(event) => {
          setMarkdown(event.target.value);
          setPreview(null);
          setApplied(null);
          setConfirmed(false);
          setError(null);
        }}
        rows={10}
        placeholder={t("career.context.placeholder")}
      />
      <div>
        <button type="button" onClick={prepare} disabled={!markdown.trim()}>
          {t("career.context.previewButton")}
        </button>
      </div>
      {error ? <p role="alert">{error}</p> : null}
      {preview ? (
        <div aria-label={t("career.context.previewAria")}>
          <h3>{t("career.context.previewTitle")}</h3>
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
                  <li key={`${issue.code}-${index}`}>
                    {issueLabel(issue.code)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {preview.duplicateIds.length > 0 ? (
            <p role="alert">{t("career.context.duplicateIds", { ids: preview.duplicateIds.join(", ") })}</p>
          ) : null}
          {preview.sourceErrors.length > 0 ? (
            <p role="alert">{t("career.context.sourceErrors", { errors: preview.sourceErrors.join("; ") })}</p>
          ) : null}
          {preview.conflicts.length > 0 ? (
            <p role="alert">
              {t("career.context.conflicts", { list: preview.conflicts.map((conflict) => `${conflict.entity}:${conflict.id}`).join(", ") })}
            </p>
          ) : null}
          <label>
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            {t("career.context.confirmLabel")}
          </label>
          <div>
            <button type="button" onClick={apply} disabled={blocked}>
              {t("career.context.applyButton")}
            </button>
          </div>
        </div>
      ) : null}
      {applied ? (
        <p role="status">{t("career.context.applied", { conflicts: applied.conflicts.length })}</p>
      ) : null}
    </section>
  );
}
