import { useEffect, useMemo, useState } from "react";
import type { ApplicationRepository } from "../lib/applications/repositoryTypes";
import type { MocefPreview } from "../lib/mocef/preview";
import { ApplicationWorkflowEngine } from "../lib/applications/workflow/engine";
import type {
  ApplicationWorkflowMode,
  ApplicationWorkflowSnapshot,
} from "../lib/applications/workflow/types";
import { useLang } from "../i18n";

interface Props {
  preview: MocefPreview;
  repository: ApplicationRepository;
  storageMode: "session" | "remote";
  onChanged?: () => void;
  onClose?: () => void;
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
  onChanged,
  onClose,
}: Props) {
  const { lang } = useLang();
  const copy = useMemo(() => labels(lang), [lang]);
  const [mode, setMode] = useState<ApplicationWorkflowMode>("REVIEW_STEP_BY_STEP");
  const [confirmedAll, setConfirmedAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [engine, setEngine] = useState<ApplicationWorkflowEngine | null>(null);
  const [snapshot, setSnapshot] = useState<ApplicationWorkflowSnapshot | null>(null);

  useEffect(() => {
    const next = new ApplicationWorkflowEngine(preview, repository, {
      mode,
      documentId: preview.document.documentId,
      documentFingerprint: preview.document.documentId,
      previewFingerprint: preview.fingerprint,
    });
    setEngine(next);
    setSnapshot(next.snapshot());
    setConfirmedAll(false);
    setError("");
  }, [preview, repository, mode]);

  const current = snapshot?.applications[snapshot.currentIndex] ?? null;

  const applySnapshot = (next: ApplicationWorkflowSnapshot) => {
    setSnapshot(next);
    setError("");
    onChanged?.();
  };

  const run = async (action: () => ApplicationWorkflowSnapshot | Promise<ApplicationWorkflowSnapshot>) => {
    if (!engine || busy) return;
    setBusy(true);
    setError("");
    try {
      applySnapshot(await action());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.error);
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    if (!engine) return;
    if (mode === "CONFIRMED_SEQUENTIAL") {
      if (!confirmedAll) {
        setError(copy.confirmAll);
        return;
      }
      engine.confirmAll();
    }
    await run(() => engine.start());
  };

  const next = async () => {
    if (!engine || !current) return;
    if (mode === "REVIEW_STEP_BY_STEP") {
      if (current.state === "REVIEW_REQUIRED" || current.state === "PENDING") engine.confirmCurrent();
      await run(() => engine.processCurrent());
      return;
    }
    await run(() => engine.runSequential());
  };

  const canStart = snapshot?.state === "IDLE";
  const canNext = snapshot?.state === "RUNNING" && Boolean(current);
  const canResume = snapshot?.state === "PAUSED";
  const canReconcile = Boolean(current?.writeOutcomeUnknown);

  return (
    <section className="mocef-workflow" aria-label={copy.title}>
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
            onChange={() => setMode("REVIEW_STEP_BY_STEP")}
            disabled={busy}
          />
          {copy.step}
        </label>
        <label>
          <input
            type="radio"
            name="mocef-workflow-mode"
            checked={mode === "CONFIRMED_SEQUENTIAL"}
            onChange={() => setMode("CONFIRMED_SEQUENTIAL")}
            disabled={busy}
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

      {error && <p className="mocef-error" role="alert">{error}</p>}

      <div className="mocef-workflow__actions">
        {canStart && <button type="button" className="letter-btn" disabled={busy} onClick={() => void start()}>{copy.start}</button>}
        {canNext && <button type="button" className="letter-btn" disabled={busy} onClick={() => void next()}>{mode === "REVIEW_STEP_BY_STEP" ? copy.save : copy.run}</button>}
        {snapshot?.state === "RUNNING" && <button type="button" className="btn-ghost" disabled={busy} onClick={() => void run(() => engine!.pause())}>{copy.pause}</button>}
        {canResume && <button type="button" className="btn-ghost" disabled={busy} onClick={() => void run(() => engine!.resume())}>{copy.resume}</button>}
        {canNext && <button type="button" className="btn-ghost" disabled={busy} onClick={() => void run(() => engine!.skipCurrent())}>{copy.skip}</button>}
        {canReconcile && <button type="button" className="btn-ghost" disabled={busy} onClick={() => void run(() => engine!.reconcileCurrent())}>{copy.reconcile}</button>}
        {snapshot?.state !== "COMPLETED" && snapshot?.state !== "CANCELLED" && (
          <button type="button" className="btn-ghost" disabled={busy} onClick={() => void run(() => engine!.cancel())}>{copy.cancel}</button>
        )}
      </div>
    </section>
  );
}
