import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import type { ApplicationRepository } from "../lib/applications/repositoryTypes";
import type { SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { useLang } from "../i18n";
import { parseMocefMarkdown } from "../lib/mocef/parser";
import {
  buildChangesTemplate,
  buildPortfolioFiles,
  buildTemplate,
  collectAllApplications,
  type MocefExportSelection,
} from "../lib/mocef/export";
import {
  applyMocefImport,
  isBlockingPreview,
  previewMocefImport,
  type MocefPreview,
  type MocefPreviewItem,
} from "../lib/mocef/preview";
import type { MocefApplicationDocument, MocefStorage } from "../lib/mocef/types";
import { serializeApplicationDocument, nowIso } from "../lib/mocef/serializer";
import MocefHelpDialog from "./MocefHelpDialog";
import MocefWorkflowPanel from "./MocefWorkflowPanel";

interface Props {
  repository: ApplicationRepository;
  applications: SessionApplicationV1[];
  storageMode: "session" | "remote";
  onChanged?: () => void;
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

function syntheticExample(): string {
  const document: MocefApplicationDocument = {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "portfolio",
    documentId: `mocef-synthetic-${Date.now()}`,
    generatedAt: nowIso(),
    language: "de",
    producer: { kind: "jobsearch", name: "mays-job-matcher" },
    exportScope: "selected_fields",
    snapshot: [{
      applicationId: "synthetic-example-application",
      version: 1,
      job: {
        jobId: "synthetic-example-job",
        title: "Cloud Engineer (synthetisch)",
        companyName: "Beispiel GmbH (synthetisch)",
        location: ["Darmstadt"],
        source: ["manual"],
        jobOrigin: "manual",
      },
      status: "draft",
      documents: { documentStatus: "draft" },
    }],
    operations: [],
    extensions: {},
  };
  return serializeApplicationDocument(document, "MOCEF — Synthetisches Beispiel");
}

function statusLabel(t: (key: string) => string, status: MocefPreviewItem["status"]): string {
  return t(`mocef.preview.status.${status}`);
}

function Diff({ item }: { item: MocefPreviewItem }) {
  const { t } = useLang();
  return (
    <details className="mocef-preview__diff">
      <summary>{t("mocef.preview.diff")}</summary>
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
    </details>
  );
}

export default function MocefExchangeWorkspace({ repository, applications, storageMode, onChanged }: Props) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [workflowDirty, setWorkflowDirty] = useState(false);
  const [tab, setTab] = useState<"export" | "import">("export");
  const [selection, setSelection] = useState<MocefExportSelection>({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [importText, setImportText] = useState("");
  const [preview, setPreview] = useState<MocefPreview | null>(null);
  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [importError, setImportError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const importTextRef = useRef("");
  const previewEpochRef = useRef(0);
  const previewRunsRef = useRef(0);
  const helpButtonRef = useRef<HTMLButtonElement>(null);

  const beginPreviewRun = () => {
    previewRunsRef.current += 1;
    setPreviewBusy(true);
  };
  const endPreviewRun = () => {
    previewRunsRef.current = Math.max(0, previewRunsRef.current - 1);
    if (previewRunsRef.current === 0) setPreviewBusy(false);
  };

  const confirmDiscardWorkflow = () => {
    if (!workflowDirty) return true;
    if (typeof window === "undefined" || typeof window.confirm !== "function") return false;
    return window.confirm(t("mocef.workflow.discardPrompt"));
  };

  const invalidatePreview = (confirmDirty = true) => {
    // Unsaved workflow form input must not be dropped silently for user actions.
    // Repository/data refreshes invalidate the preview without a blocking prompt;
    // the apply path still checks the fingerprint and fails stale.
    if (confirmDirty && !confirmDiscardWorkflow()) return;
    previewEpochRef.current += 1;
    setPreview(null);
    setConfirmed(false);
    setImportError("");
  };

  useEffect(() => {
    // A repository, storage-mode or session/applications change invalidates any
    // preview and confirmation that belongs to the previous state.
    // While the workflow panel is open, its own repository writes update the
    // application list. Do not invalidate the preview or unmount the panel;
    // every write is still guarded by the preview fingerprint.
    if (workflowOpen) return;
    invalidatePreview(false);
  }, [repository, storageMode, applications, workflowOpen]);

  useEffect(() => {
    importTextRef.current = importText;
  }, [importText]);

  const selected = useMemo(
    () => applications.filter((application) => selectedIds.has(application.localId)),
    [applications, selectedIds]
  );
  const storage: MocefStorage = storageMode === "remote" ? "ris" : "session";
  const exportSelection: MocefExportSelection = {
    ...selection,
    includeDocuments: selection.includeCoverLetters || selection.includeCvReference || selection.includeDocuments,
  };

  const download = (files: ReturnType<typeof buildPortfolioFiles>) => {
    for (const file of files) downloadFile(file.fileName, file.markdown);
    setMessage(t("mocef.export.done", { count: files.length }));
  };

  const exportTemplate = () => {
    const file = buildTemplate(lang === "de" ? "de" : "en");
    downloadFile(file.fileName, file.markdown);
    setMessage(t("mocef.export.done", { count: 1 }));
  };

  const exportSynthetic = () => {
    downloadFile("mocef-synthetic-example.md", syntheticExample());
    setMessage(t("mocef.export.done", { count: 1 }));
  };

  const exportSelected = () => {
    if (!selected.length) { setMessage(t("mocef.export.selectFirst")); return; }
    download(buildPortfolioFiles(selected, storage, "selected_fields", exportSelection));
  };

  const exportSummary = () => {
    const apps = selected.length ? selected : applications;
    download(buildPortfolioFiles(apps, storage, "selected_fields", { ...exportSelection, summaryOnly: true }));
  };

  const exportChangesTemplate = () => {
    const file = buildChangesTemplate(selected.length ? selected : applications, storage);
    downloadFile(file.fileName, file.markdown);
    setMessage(t("mocef.export.done", { count: 1 }));
  };

  const exportAll = async () => {
    setBusy(true);
    setMessage("");
    try {
      const all = await collectAllApplications(repository);
      download(buildPortfolioFiles(all, storage, "full_authorized", exportSelection));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("mocef.export.failed"));
    } finally {
      setBusy(false);
    }
  };

  const parseAndPreview = async (markdown: string) => {
    const epoch = ++previewEpochRef.current;
    setImportError("");
    setPreview(null);
    setConfirmed(false);
    beginPreviewRun();
    try {
      const parsed = parseMocefMarkdown(markdown);
      if (epoch !== previewEpochRef.current) return;
      if (parsed.kind === "career-context" || parsed.kind === "portfolio" || parsed.kind === "template") {
        setImportError(t("mocef.import.onlyChanges"));
        return;
      }
      const result = await previewMocefImport(parsed.document as MocefApplicationDocument, repository, storageMode);
      if (epoch !== previewEpochRef.current || markdown !== importTextRef.current) return;
      setPreview(result);
    } catch (error) {
      if (epoch === previewEpochRef.current) setImportError(error instanceof Error ? error.message : t("mocef.import.invalid"));
    } finally {
      endPreviewRun();
    }
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.md$/i.test(file.name) && file.type !== "text/markdown" && file.type !== "text/plain") {
      setImportError(t("mocef.import.fileType"));
      return;
    }
    if (file.size > 1024 * 1024) { setImportError(t("mocef.import.tooLarge")); return; }
    setBusy(true);
    try {
      const text = await file.text();
      setImportText(text);
      importTextRef.current = text;
      await parseAndPreview(text);
    } catch {
      setImportError(t("mocef.import.invalid"));
    } finally {
      setBusy(false);
    }
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => { void readFile(event.target.files?.[0]); };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    void readFile(event.dataTransfer.files?.[0]);
  };

  const apply = async () => {
    if (!preview) return;
    if (!confirmed) { setImportError(t("mocef.import.confirmFirst")); return; }
    setBusy(true);
    setImportError("");
    try {
      await applyMocefImport(preview.document, repository, storageMode, preview.fingerprint, true);
      setMessage(t("mocef.import.done"));
      setPreview(null);
      setImportText("");
      setConfirmed(false);
      onChanged?.();
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? (error as { code?: string }).code : undefined;
      if (code === "mocef_preview_stale") invalidatePreview();
      setImportError(error instanceof Error ? error.message : t("mocef.import.applyFailed"));
    } finally {
      setBusy(false);
    }
  };

  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const item of preview?.items ?? []) out[item.status] = (out[item.status] ?? 0) + 1;
    return out;
  }, [preview]);

  return (
    <section id="mocef-workspace" className="mocef-workspace" aria-labelledby="mocef-workspace-title" tabIndex={-1}>
      <div className="mocef-workspace__bar">
        <div>
          <h3 id="mocef-workspace-title">{t("mocef.title")}</h3>
          <p>{t("mocef.subtitle")}</p>
        </div>
        <div className="mocef-workspace__bar-actions">
          <button ref={helpButtonRef} type="button" className="btn-ghost" onClick={() => setHelpOpen(true)}>{t("mocef.help.open")}</button>
          <button type="button" className="btn-ghost" aria-expanded={open} aria-controls="mocef-workspace-panel" onClick={() => { if (!confirmDiscardWorkflow()) return; setOpen((value) => !value); }}>
            {open ? t("mocef.close") : t("mocef.open")}
          </button>
        </div>
      </div>

      {open && (
        <div id="mocef-workspace-panel" className="mocef-workspace__panel">
          <div className="mocef-tabs" role="tablist" aria-label={t("mocef.title")}>
            <button id="mocef-tab-export" type="button" role="tab" aria-selected={tab === "export"} aria-controls="mocef-panel-export" onClick={() => setTab("export")}>{t("mocef.tab.export")}</button>
            <button id="mocef-tab-import" type="button" role="tab" aria-selected={tab === "import"} aria-controls="mocef-panel-import" onClick={() => setTab("import")}>{t("mocef.tab.import")}</button>
          </div>

          {tab === "export" && (
            <div id="mocef-panel-export" role="tabpanel" aria-labelledby="mocef-tab-export" className="mocef-export">
              <p className="mocef-callout">{t("mocef.export.privacyHint")}</p>
              <div className="mocef-selection">
                <strong>{t("mocef.export.selected")}</strong>
                {applications.length === 0 ? <p>{t("mocef.export.none")}</p> : (
                  <ul>
                    {applications.map((application) => (
                      <li key={application.localId}>
                        <label>
                          <input type="checkbox" checked={selectedIds.has(application.localId)} onChange={() => {
                            setSelectedIds((previous) => {
                              const next = new Set(previous);
                              if (next.has(application.localId)) next.delete(application.localId); else next.add(application.localId);
                              return next;
                            });
                          }} />
                          {application.job.title}
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <fieldset className="mocef-privacy">
                <legend>{t("mocef.export.include")}</legend>
                {([
                  ["includeContact", "mocef.export.contact"],
                  ["includeNotes", "mocef.export.notes"],
                  ["includeCoverLetters", "mocef.export.coverLetters"],
                  ["includeHistory", "mocef.export.history"],
                  ["includeCvReference", "mocef.export.cvReference"],
                ] as const).map(([key, label]) => (
                  <label key={key}><input type="checkbox" checked={selection[key] === true} onChange={(event) => {
                    const checked = event.currentTarget.checked;
                    setSelection((previous) => ({ ...previous, [key]: checked }));
                  }} /> {t(label)}</label>
                ))}
                <p className="mocef-privacy__default">{t("mocef.export.defaultExcluded")}</p>
              </fieldset>
              <div className="mocef-export__actions">
                <button type="button" className="btn-ghost" onClick={exportTemplate}>{t("mocef.export.template")}</button>
                <button type="button" className="btn-ghost" onClick={exportSynthetic}>{t("mocef.export.synthetic")}</button>
                <button type="button" className="btn-ghost" onClick={exportSelected} disabled={!selected.length}>{t("mocef.export.selectedAction")}</button>
                <button type="button" className="btn-ghost" onClick={exportSummary} disabled={!applications.length}>{t("mocef.export.summary")}</button>
                <button type="button" className="btn-ghost" onClick={exportChangesTemplate} disabled={!applications.length}>{t("mocef.export.changesTemplate")}</button>
                <button type="button" className="letter-btn" onClick={() => void exportAll()} disabled={busy}>{t("mocef.export.all")}</button>
              </div>
              <p className="mocef-hint">{t("mocef.export.noUpload")}</p>
            </div>
          )}

          {tab === "import" && (
            <div id="mocef-panel-import" role="tabpanel" aria-labelledby="mocef-tab-import" className="mocef-import">
              {storageMode === "remote" && <p className="mocef-warning" role="status">{t("mocef.import.risBlocked")}</p>}
              <div className="mocef-drop" onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
                <p>{t("mocef.import.drop")}</p>
                <input ref={fileRef} type="file" accept=".md,text/markdown,text/plain" onChange={onFile} aria-label={t("mocef.import.file")} />
                <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>{t("mocef.import.choose")}</button>
              </div>
              <label className="mocef-import__paste">
                <span>{t("mocef.import.paste")}</span>
                <textarea className="jm-cockpit-markdown-editor" value={importText} onChange={(event) => {
                  const value = event.currentTarget.value;
                  setImportText(value);
                  importTextRef.current = value;
                  invalidatePreview();
                }} rows={8} spellCheck={false} />
              </label>
              <button type="button" className="letter-btn" disabled={busy || previewBusy || !importText.trim()} onClick={() => void parseAndPreview(importText)}>{t("mocef.import.preview")}</button>
              {(busy || previewBusy) && <p role="status">{t("mocef.loading")}</p>}
              {importError && <p className="mocef-error" role="alert">{importError}</p>}
              {preview && (
                <div className="mocef-preview">
                  <div className="mocef-preview__summary">
                    {Object.entries(counts).map(([status, count]) => <span key={status} className={`mocef-pill is-${status}`}>{statusLabel(t, status as MocefPreviewItem["status"])}: {count}</span>)}
                  </div>
                  {preview.warnings.map((warning) => <p className="mocef-warning" key={warning}>{warning}</p>)}
                  {storageMode === "remote" && <p className="mocef-warning" role="alert">{t("mocef.import.risBlocked")}</p>}
                  <ul className="mocef-preview__list">
                    {preview.items.map((item) => (
                      <li key={item.operationId} className={`mocef-preview__item is-${item.status}`}>
                        <div className="mocef-preview__line"><strong>{statusLabel(t, item.status)}</strong> <span>{item.op}</span> <span>{item.title}</span></div>
                        {item.reasons.map((reason) => <p key={reason}>{reason}</p>)}
                        <Diff item={item} />
                      </li>
                    ))}
                  </ul>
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
              )}
              {preview && workflowOpen && (
                <MocefWorkflowPanel
                  preview={preview}
                  repository={repository}
                  storageMode={storageMode}
                  onChanged={onChanged}
                  onDirtyChange={setWorkflowDirty}
                />
              )}
            </div>
          )}
          {message && <p className="mocef-ok" role="status">{message}</p>}
        </div>
      )}
      {helpOpen && <MocefHelpDialog onClose={() => { setHelpOpen(false); helpButtonRef.current?.focus(); }} />}
    </section>
  );
}
