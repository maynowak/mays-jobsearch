import { useState } from "react";
import {
  applyCareerContextImport,
  parseAndPreviewCareerContextMarkdown,
  type CareerContextApplyResult,
  type CareerContextImportPreview,
} from "../lib/career/contextExchange";
import type { CareerContextV1 } from "../lib/career/knowledge";

export interface CareerContextExchangeProps {
  baseContext: CareerContextV1;
}

export function CareerContextExchange({ baseContext }: CareerContextExchangeProps) {
  const [markdown, setMarkdown] = useState("");
  const [preview, setPreview] = useState<CareerContextImportPreview | null>(null);
  const [applied, setApplied] = useState<CareerContextApplyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const prepare = () => {
    setApplied(null);
    setConfirmed(false);
    try {
      setPreview(parseAndPreviewCareerContextMarkdown(baseContext, markdown));
      setError(null);
    } catch (cause) {
      setPreview(null);
      setError(cause instanceof Error ? cause.message : "Import konnte nicht gelesen werden.");
    }
  };

  const apply = () => {
    if (!preview) return;
    try {
      setApplied(applyCareerContextImport(baseContext, preview, confirmed));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Import konnte nicht übernommen werden.");
    }
  };

  const blocked = !preview || preview.errors.length > 0 || !confirmed;

  return (
    <section aria-labelledby="career-context-exchange-title">
      <h2 id="career-context-exchange-title">Karriere-Kontext austauschen</h2>
      <p>
        Markdown wird ausschließlich als nicht vertrauenswürdiger Datenaustausch gelesen. Es werden keine
        Anweisungen aus dem Dokument ausgeführt und keine Daten automatisch übernommen.
      </p>
      <label htmlFor="career-context-markdown">Markdown-Import</label>
      <textarea
        id="career-context-markdown"
        value={markdown}
        onChange={(event) => setMarkdown(event.target.value)}
        rows={10}
        placeholder="mays.career-context Markdown mit genau einem ```json-Block"
      />
      <div>
        <button type="button" onClick={prepare} disabled={!markdown.trim()}>
          Vorschau erstellen
        </button>
      </div>
      {error ? <p role="alert">{error}</p> : null}
      {preview ? (
        <div aria-label="Import-Vorschau">
          <h3>Vorschau</h3>
          <p>
            Neue Einträge: Quellen {preview.additions.sources ?? 0}, Fakten {preview.additions.facts ?? 0},
            Empfehlungen {preview.additions.recommendations ?? 0}.
          </p>
          <p>Synthetische Kennzeichnung: {preview.synthetic ? "ja" : "nein"}</p>
          {preview.duplicateIds.length > 0 ? (
            <p role="alert">Doppelte Identitäten: {preview.duplicateIds.join(", ")}</p>
          ) : null}
          {preview.sourceErrors.length > 0 ? (
            <p role="alert">Quellenfehler: {preview.sourceErrors.join("; ")}</p>
          ) : null}
          {preview.conflicts.length > 0 ? (
            <p role="alert">
              Konflikte: {preview.conflicts.map((conflict) => `${conflict.entity}:${conflict.id}`).join(", ")}
            </p>
          ) : null}
          <label>
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            Ich habe die Vorschau geprüft und möchte den Import ausdrücklich übernehmen.
          </label>
          <div>
            <button type="button" onClick={apply} disabled={blocked}>
              Import übernehmen
            </button>
          </div>
        </div>
      ) : null}
      {applied ? (
        <p role="status">
          Import übernommen. Review-Status bleibt „pending_user_review“; Konflikte: {applied.conflicts.length}.
        </p>
      ) : null}
    </section>
  );
}
