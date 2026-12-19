import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ApplicationRepository } from "../lib/applications/repositoryTypes";
import {
  previewMocefImport,
  repositoryContextKey,
  repositoryBinding,
  isRemoteApplicationRepository,
} from "../lib/mocef/preview";
import type { MocefPreview } from "../lib/mocef/preview";
import { ApplicationWorkflowEngine } from "../lib/applications/workflow/engine";
import type {
  ApplicationWorkflowMode,
  ApplicationWorkflowSnapshot,
} from "../lib/applications/workflow/types";
import { useLang } from "../i18n";
import ApplicationEditForm from "./ApplicationEditForm";
import NewApplicationForm from "./NewApplicationForm";
import type { ApplicationJobReferenceV1 } from "../lib/applications/contractTypes";
import type { SessionApplicationUpdateChanges } from "../lib/applications/sessionApplications";

interface Props {
  preview: MocefPreview;
  repository: ApplicationRepository;
  storageMode: "session" | "remote";
  /** Identity/context key bound into the preview fingerprint. */
  contextKey?: string;
  onChanged?: () => void;
  onClose?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}

function labels(lang: "de" | "en") {
  return lang === "de"
    ? {
        title: "Kontrollierter Application Workflow",
        intro:
          "Die Vorschau bleibt unverändert. Die Engine verwendet ausschließlich die bestehenden Repository-Operationen; pro Workflow läuft höchstens eine Schreiboperation.",
        step: "Schrittweise prüfen",
        sequential: "Bestätigt sequenziell",
        confirmAll: "Ich bestätige die vollständige Vorschau und die sequenzielle Ausführung.",
        start: "Workflow starten",
        confirm: "Aktuelle Bewerbung bestätigen",
        save: "Speichern und weiter",
        run: "Sequenziell ausführen",
        pause: "Pausieren",
        resume: "Fortsetzen",
        skip: "Bewerbung überspringen",
        cancel: "Workflow abbrechen",
        reconcile: "Read-only abgleichen",
        close: "Schließen",
        progress: "Fortschritt",
        applications: "Bewerbungen",
        operations: "Operationen",
        current: "Aktuell",
        none: "Keine Bewerbung in der Queue.",
        state: "Status",
        unknown: "Schreibergebnis ungewiss — kein automatischer Retry.",
        session: "Session-Repository",
        remote: "RIS/BFF-Repository (nicht atomar)",
        completed: "Abgeschlossen",
        pending: "Ausstehend",
        skipped: "Übersprungen",
        conflicts: "Konflikte",
        failed: "Fehler",
        review: "Prüfung erforderlich",
        empty: "Keine ausführbaren Bewerbungen.",
        error: "Der Workflow wurde angehalten. Der Fehler wird strukturiert angezeigt; abhängige Operationen laufen nicht weiter.",
        openForm: "Bestehendes Formular öffnen",
        formHint: "Werte prüfen und im bestehenden Formular ausdrücklich speichern; danach wird die nächste Bewerbung angeboten.",
        formCancel: "Formular schließen",
        formSave: "Speichern und zur nächsten Bewerbung",
        formSaved: "Bewerbung gespeichert.",
        markCompleted: "Als gespeichert markieren",
      }
    : {
        title: "Controlled Application Workflow",
        intro:
          "The preview is unchanged. The engine uses only the existing repository operations; at most one write is active per workflow.",
        step: "Review step by step",
        sequential: "Confirmed sequential",
        confirmAll: "I confirm the full preview and sequential execution.",
        start: "Start workflow",
        confirm: "Confirm current application",
        save: "Save and continue",
        run: "Run sequentially",
        pause: "Pause",
        resume: "Resume",
        skip: "Skip application",
        cancel: "Cancel workflow",
        reconcile: "Read-only reconcile",
        close: "Close",
        progress: "Progress",
        applications: "Applications",
        operations: "Operations",
        current: "Current",
        none: "No application in the queue.",
        state: "State",
        unknown: "Write outcome unknown — no automatic retry.",
        session: "Session repository",
        remote: "RIS/BFF repository (not atomic)",
        completed: "Completed",
        pending: "Pending",
        skipped: "Skipped",
        conflicts: "Conflicts",
        failed: "Failed",
        review: "Review required",
        empty: "No executable applications.",
        error: "The workflow stopped. The structured error is shown; dependent operations do not continue.",
        openForm: "Open existing form",
        formHint: "Review and explicitly save in the existing form; the next application is offered afterwards.",
        formCancel: "Close form",
        formSave: "Save and continue to next application",
        formSaved: "Application saved.",
        markCompleted: "Mark as saved",
      };
}

function stateLabel(state: string, lang: "de" | "en"): string {
  const de: Record<string, string> = {
    IDLE: "Bereit",
    RUNNING: "Läuft",
    PAUSED: "Pausiert",
    COMPLETED: "Abgeschlossen",
    BLOCKED: "Blockiert",
    CANCELLED: "Abgebrochen",
    PENDING: "Ausstehend",
    REVIEW_REQUIRED: "Prüfung erforderlich",
    PROCESSING: "Verarbeitung",
    CONFLICT: "Konflikt",
    FAILED: "Fehler",
    SKIPPED: "Übersprungen",
  };
  const en: Record<string, string> = {
    IDLE: "Ready",
    RUNNING: "Running",
    PAUSED: "Paused",
    COMPLETED: "Completed",
    BLOCKED: "Blocked",
    CANCELLED: "Cancelled",
    PENDING: "Pending",
    REVIEW_REQUIRED: "Review required",
    PROCESSING: "Processing",
    CONFLICT: "Conflict",
    FAILED: "Failed",
    SKIPPED: "Skipped",
  };
  return (lang === "de" ? de : en)[state] ?? state;
}

export default function MocefWorkflowPanel({
  preview,
  repository,
  storageMode,
  contextKey = "",
  onChanged,
  onClose,
  onDirtyChange,
}: Props) {
  const { lang } = useLang();
  const copy = useMemo(() => labels(lang), [lang]);
  const [mode, setMode] = useState<ApplicationWorkflowMode>("REVIEW_STEP_BY_STEP");
  const [confirmedAll, setConfirmedAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [engine, setEngine] = useState<ApplicationWorkflowEngine | null>(null);
  const [snapshot, setSnapshot] = useState<ApplicationWorkflowSnapshot | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [formNotice, setFormNotice] = useState("");
  const [formDirty, setFormDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  const expectedBinding = repositoryBinding(repository, contextKey);
  const previewContextKey = preview.contextKey ?? "";
  const blocked =
    storageMode !== "session" ||
    preview.storageMode !== "session" ||
    isRemoteApplicationRepository(repository) ||
    !preview.repositoryKey ||
    preview.repositoryKey !== repositoryContextKey(repository) ||
    previewContextKey !== contextKey ||
    (preview.bindingKey !== undefined && preview.bindingKey !== expectedBinding.bindingKey);

  useEffect(() => {
    const next = new ApplicationWorkflowEngine(preview, repository, {
      mode,
      documentId: preview.document.documentId,
      documentFingerprint: preview.fingerprint,
      previewFingerprint: preview.fingerprint,
      contextKey,
    });
    setEngine(next);
    setSnapshot(next.snapshot());
    setConfirmedAll(false);
    setError("");
    setFormNotice("");
  }, [preview, repository, mode, contextKey]);

  const current = snapshot?.applications[snapshot.currentIndex] ?? null;

  const applySnapshot = (next: ApplicationWorkflowSnapshot) => {
    setSnapshot(next);
    setError("");
    onChanged?.();
  };

  const handleFormDirty = useCallback((dirty: boolean) => {
    setFormDirty(dirty);
    if (!dirty) setConfirmClose(false);
  }, []);

  const closeForm = () => {
    if (formDirty && !confirmClose) {
      setConfirmClose(true);
      return;
    }
    setFormOpen(false);
    setFormDirty(false);
    setConfirmClose(false);
    setFormError("");
  };

  // FA02 review F1/F3: the existing forms may only be used for session
  // applications in a pending or review state. Remote storage is blocked by
  // contract, and a conflicting item must not be saved through a form.
  const canUseExistingForm = Boolean(
    !blocked &&
    storageMode === "session" &&
    current &&
    (current.state === "PENDING" || current.state === "REVIEW_REQUIRED") &&
    current.operations.length === 1 &&
    (current.operations[0].op === "create" || current.operations[0].op === "update")
  );

  // F4: the preview fingerprint must be recomputed against the current
  // repository state before any write. Passing the stored value to the engine
  // would only compare it with itself.
  const fingerprintRef = useRef(preview.fingerprint);
  const currentFingerprint = async () =>
    (await previewMocefImport(preview.document, repository, preview.storageMode, contextKey)).fingerprint;
  const ensureFreshPreview = async (): Promise<boolean> => {
    const fresh = await currentFingerprint();
    if (fresh !== fingerprintRef.current) {
      setFormError(copy.error);
      return false;
    }
    return true;
  };
  const adoptOwnState = async () => { fingerprintRef.current = await currentFingerprint(); };

  const saveEdit = async (changes: SessionApplicationUpdateChanges) => {
    if (blocked) return;
    if (!engine || !current?.before) return;
    setFormBusy(true);
    setFormError("");
    try {
      if (!(await ensureFreshPreview())) return;
      const updated = await repository.update(current.before.localId, {
        expectedVersion: current.before.version,
        changes,
      });
      const verified = await repository.get(updated.localId);
      if (!verified) throw new Error("Saved application could not be verified");
      setSnapshot(await engine.completeCurrentWith(verified));
      setFormOpen(false);
      await adoptOwnState();
      setFormNotice(copy.formSaved);
      onChanged?.();
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : copy.error);
    } finally {
      setFormBusy(false);
    }
  };

  const saveCreate = async (reference: ApplicationJobReferenceV1, formJob?: { title?: string; company_name?: string; location?: string[]; url?: string }) => {
    if (blocked) return;
    if (!engine || !current) return;
    const source = current.operations[0].source;
    if (source.op !== "create") return;
    setFormBusy(true);
    setFormError("");
    try {
      if (!(await ensureFreshPreview())) return;
      const existing = await repository.findByJob(source.input.job.jobId);
      if (existing) {
        setSnapshot(await engine.completeCurrentWith(existing));
        setFormOpen(false);
        await adoptOwnState();
        setFormNotice(copy.formSaved);
        onChanged?.();
        return;
      }
      const created = await repository.create({
        // The workflow owns the job identity; the form contributes user edits
        // (title, company, location, url) but must not replace the MOCEF jobId.
        // F7: explicit mapping. The form may refine the visible fields, but the
        // MOCEF identity, source and job origin always win.
        job: {
          jobId: source.input.job.jobId,
          title: formJob?.title?.trim() || reference.title || source.input.job.title,
          companyName: formJob?.company_name?.trim() || reference.companyName || source.input.job.companyName,
          location: formJob?.location?.length ? formJob.location : source.input.job.location,
          originalUrl: formJob?.url?.trim() || reference.originalUrl || source.input.job.originalUrl,
          source: source.input.job.source,
          ...(source.input.job.jobOrigin ? { jobOrigin: source.input.job.jobOrigin } : {}),
        },
        coverLetter: source.input.documents?.coverLetterDraft ?? "",
        ...(source.input.documents?.cvReference ? { cvReference: source.input.documents.cvReference } : {}),
      });
      const changes: SessionApplicationUpdateChanges = {};
      if (source.input.applicationDate !== undefined) changes.applicationDate = source.input.applicationDate;
      if (source.input.applicationChannel !== undefined) changes.applicationChannel = source.input.applicationChannel;
      if (source.input.contact !== undefined) changes.contact = source.input.contact;
      if (source.input.notes !== undefined) changes.notes = source.input.notes;
      if (source.input.salary !== undefined) changes.salary = source.input.salary;
      if (source.input.followUp !== undefined) changes.followUp = source.input.followUp;
      if (source.input.documents?.documentStatus !== undefined) changes.documentStatus = source.input.documents.documentStatus;
      if (Object.keys(changes).length > 0) {
        await repository.update(created.localId, { expectedVersion: created.version, changes });
      }
      const verified = await repository.get(created.localId);
      if (!verified) throw new Error("Created application could not be verified");
      setSnapshot(await engine.completeCurrentWith(verified));
      setFormOpen(false);
      await adoptOwnState();
      setFormNotice(copy.formSaved);
      onChanged?.();
    } catch (cause) {
      // The session repository rejects a second draft for the same job
      // atomically; that race is resolvable, not an error for the user.
      const message = cause instanceof Error ? cause.message : copy.error;
      if (/already exists/i.test(message)) {
        try {
          const raced = await repository.findByJob(source.input.job.jobId);
          if (raced) {
            setSnapshot(await engine.completeCurrentWith(raced));
            setFormOpen(false);
            await adoptOwnState();
            setFormNotice(copy.formSaved);
            onChanged?.();
            return;
          }
        } catch { /* fall through to the visible error */ }
      }
      setFormError(message);
    } finally {
      setFormBusy(false);
    }
  };

  const run = async (
    action: () => ApplicationWorkflowSnapshot | Promise<ApplicationWorkflowSnapshot>,
    notify = false
  ) => {
    if (blocked) return;
    if (!engine || busy) return;
    setBusy(true);
    setError("");
    try {
      applySnapshot(await action());
      if (notify) onChanged?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.error);
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    if (blocked) return;
    if (!engine) return;
    if (mode === "CONFIRMED_SEQUENTIAL") {
      if (!confirmedAll) {
        setError(copy.confirmAll);
        return;
      }
      try {
        engine.confirmAll();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : copy.error);
        return;
      }
    }
    await run(() => engine.start());
  };

  const next = async () => {
    if (blocked) return;
    if (!engine || !current) return;
    if (mode === "REVIEW_STEP_BY_STEP") {
      if (canUseExistingForm) {
        setFormError("");
        setFormNotice("");
        setFormDirty(false);
        setConfirmClose(false);
        setFormOpen(true);
        return;
      }
      const requiresExplicitSubmitConfirm = current.operations.some(
        (operation) => operation.source.op === "transition_status" && operation.source.to === "submitted"
      );
      // Step-by-step must not turn the generic "next" action into submission
      // confirmation: a submitted transition needs the explicit per-item
      // confirm button (confirmCurrent) before execution.
      if (requiresExplicitSubmitConfirm && current.confirmed !== true) {
        setError(copy.confirm);
        return;
      }
      try { if (current.state === "REVIEW_REQUIRED" || current.state === "PENDING") engine.confirmCurrent(); } catch (cause) { setError(cause instanceof Error ? cause.message : copy.error); return; }
      await run(() => engine.processCurrent(), true);
      return;
    }
    await run(() => engine.runSequential(), true);
  };

  useEffect(() => {
    onDirtyChange?.(formOpen && formDirty);
  }, [formOpen, formDirty, onDirtyChange]);

  const canStart = snapshot?.state === "IDLE";
  const canNext = snapshot?.state === "RUNNING" && Boolean(current);
  const canResume = snapshot?.state === "PAUSED";
  const canReconcile = Boolean(current?.writeOutcomeUnknown);

  return (
    <section className="mocef-workflow" id="mocef-workflow-panel" aria-label={copy.title} aria-busy={busy || formBusy}>
      <div className="mocef-workflow__head">
        <div>
          <h4>{copy.title}</h4>
          <p>{copy.intro}</p>
        </div>
        {onClose && <button type="button" className="btn-ghost" onClick={onClose}>{copy.close}</button>}
      </div>

      <div className="mocef-workflow__modes" role="group" aria-label={copy.title}>
        <label>
          <input
            type="radio"
            name="mocef-workflow-mode"
            checked={mode === "REVIEW_STEP_BY_STEP"}
            disabled={busy || formOpen} onChange={() => setMode("REVIEW_STEP_BY_STEP")}
          />
          {copy.step}
        </label>
        <label>
          <input
            type="radio"
            name="mocef-workflow-mode"
            checked={mode === "CONFIRMED_SEQUENTIAL"}
            disabled={busy || formOpen} onChange={() => setMode("CONFIRMED_SEQUENTIAL")}
          />
          {copy.sequential}
        </label>
      </div>

      <p className="mocef-hint">
        {storageMode === "session" ? copy.session : copy.remote}
      </p>

      {mode === "CONFIRMED_SEQUENTIAL" && snapshot?.state === "IDLE" && (
        <label className="mocef-confirm">
          <input type="checkbox" checked={confirmedAll} onChange={(event) => setConfirmedAll(event.currentTarget.checked)} />
          {copy.confirmAll}
        </label>
      )}

      {snapshot && (
        <>
          <div className="mocef-workflow__progress" role="status" aria-live="polite">
            <strong>{copy.progress}</strong>
            <span>{copy.applications}: {snapshot.counts.applicationsCompleted}/{snapshot.counts.applicationsTotal}</span>
            <span>{copy.operations}: {snapshot.counts.operationsCompleted}/{snapshot.counts.operationsTotal}</span>
            <span>{copy.pending}: {snapshot.counts.applicationsPending}</span>
            <span>{copy.skipped}: {snapshot.counts.applicationsSkipped}</span>
            <span>{copy.conflicts}: {snapshot.counts.applicationsConflict}</span>
            <span>{copy.failed}: {snapshot.counts.applicationsFailed}</span>
            <span>{copy.state}: {stateLabel(snapshot.state, lang)}</span>
          </div>

          {current ? (
            <div className="mocef-workflow__current">
              <div className="mocef-preview__line">
                <strong>{copy.current}: {current.title}</strong>
                <span className="mocef-pill">{stateLabel(current.state, lang)}</span>
                {current.writeOutcomeUnknown && <span className="mocef-warning">{copy.unknown}</span>}
              </div>
              <ul className="mocef-workflow__ops">
                {current.operations.map((operation) => (
                  <li key={operation.operationId}>
                    <span>{operation.op}</span>
                    <span className="mocef-pill">{stateLabel(operation.state, lang)}</span>
                    {operation.conflict && <span className="mocef-error">{operation.conflict.code}: {operation.conflict.message}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ) : <p className="mocef-hint">{copy.none}</p>}

          {snapshot.lastError && <p className="mocef-error" role="alert">{copy.error} {snapshot.lastError}</p>}
        </>
      )}

      {blocked && <p className="mocef-error" role="alert">{copy.error}</p>}
      {error && <p className="mocef-error" role="alert">{error}</p>}
      {formNotice && <p className="mocef-ok" role="status">{formNotice}</p>}

      {formOpen && current && (
        <div className="mocef-workflow__form">
          <p className="mocef-hint">{copy.formHint}</p>
          {formError && <p className="mocef-error" role="alert">{formError}</p>}
          {current.operations[0]?.op === "update" && current.before && (
            <ApplicationEditForm
              key={`edit-${current.key}`}
              application={current.before}
              busy={formBusy}
              error={formError}
              onSave={(changes) => { void saveEdit(changes); }}
              onDirtyChange={handleFormDirty}
              onCancel={closeForm}
            />
          )}
          {current.operations[0]?.op === "create" && current.operations[0].source.op === "create" && (
            <NewApplicationForm
              key={`create-${current.key}`}
              prefill={{
                title: current.operations[0].source.input.job.title,
                companyName: current.operations[0].source.input.job.companyName,
                location: current.operations[0].source.input.job.location,
                url: current.operations[0].source.input.job.originalUrl,
              }}
              canSaveDraft
              onSaveDraft={(job, reference) => saveCreate(reference, job)}
              onDirtyChange={handleFormDirty}
              onGenerate={() => undefined}
              onCancel={closeForm}
            />
          )}
          {current.operations[0]?.op === "update" && !current.before && <p className="mocef-error">{copy.error}</p>}
          {confirmClose && (
            <div className="mocef-workflow__confirm" role="alert">
              <span>{lang === "de" ? "Ungespeicherte Änderungen verwerfen?" : "Discard unsaved changes?"}</span>
              <button type="button" className="btn-ghost" onClick={closeForm}>{lang === "de" ? "Verwerfen" : "Discard"}</button>
              <button type="button" className="btn-ghost" onClick={() => setConfirmClose(false)}>{lang === "de" ? "Weiter bearbeiten" : "Continue editing"}</button>
            </div>
          )}
          <button type="button" className="btn-ghost" onClick={closeForm}>{copy.formCancel}</button>
        </div>
      )}

      <div className="mocef-workflow__actions">
        {canStart && <button type="button" className="letter-btn" disabled={busy} onClick={() => void start()}>{copy.start}</button>}
        {!blocked && snapshot?.state === "RUNNING" && current && !current.confirmed &&
          (current.state === "PENDING" || current.state === "REVIEW_REQUIRED") &&
          current.operations.some((operation) => operation.source.op === "transition_status") && (
            <button type="button" className="btn-ghost" disabled={busy || formOpen} onClick={() => void run(() => engine!.confirmCurrent())}>
              {copy.confirm}
            </button>
          )}
        {canNext && !formOpen && <button type="button" className="letter-btn" disabled={busy} onClick={() => void next()}>{mode === "REVIEW_STEP_BY_STEP" ? (canUseExistingForm ? copy.openForm : copy.save) : copy.run}</button>}
        {snapshot?.state === "RUNNING" && <button type="button" className="btn-ghost" disabled={busy || formOpen} onClick={() => void run(() => engine!.pause())}>{copy.pause}</button>}
        {canResume && <button type="button" className="btn-ghost" disabled={busy} onClick={() => void run(() => engine!.resume())}>{copy.resume}</button>}
        {canNext && <button type="button" className="btn-ghost" disabled={busy || formOpen} onClick={() => void run(() => engine!.skipCurrent())}>{copy.skip}</button>}
        {canReconcile && <button type="button" className="btn-ghost" disabled={busy} onClick={() => void run(() => engine!.reconcileCurrent())}>{copy.reconcile}</button>}
        {current?.conflict?.code === "WRITE_OUTCOME_UNKNOWN" && current.targetId && (
          <button type="button" className="btn-ghost" disabled={busy} onClick={() => void run(() => engine!.markCurrentCompletedByOwner(), true)}>{copy.markCompleted}</button>
        )}
        {snapshot?.state !== "COMPLETED" && snapshot?.state !== "CANCELLED" && (
          <button type="button" className="btn-ghost" disabled={busy || formOpen} onClick={() => void run(() => engine!.cancel())}>{copy.cancel}</button>
        )}
      </div>
    </section>
  );
}
