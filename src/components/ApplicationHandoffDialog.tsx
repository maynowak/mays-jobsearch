import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLang } from "../i18n";
import type { Job } from "../types";
import type {
  ApplicationCvReferenceV1,
  CoverLetterVersionSource,
  CoverLetterVersionV1,
} from "../lib/applications/contractTypes";
import {
  ApplicationRepositoryError,
  type ApplicationRepository,
} from "../lib/applications/repositoryTypes";
import { ApplicationValidationError } from "../lib/applications/applicationValidation";
import type {
  SessionApplicationUpdateChanges,
  SessionApplicationV1,
} from "../lib/applications/sessionApplications";
import {
  bestAvailableJobDescription,
  jobFormIdentity,
  remoteReferenceCompatibilityProblem,
} from "../lib/applications/jobHandoff";
import { acquireBodyScrollLock, releaseBodyScrollLock } from "../lib/scrollLock";
import ApplicationEditForm from "./ApplicationEditForm";
import NewApplicationForm from "./NewApplicationForm";

export interface PendingLetterHandoff {
  content: string;
  cvReference?: ApplicationCvReferenceV1;
  versionSource?: CoverLetterVersionSource;
  language?: "de" | "en";
  model?: string | null;
}

export interface ApplicationHandoffRequest {
  job: Job;
  source: "apply" | "letter";
  letter?: PendingLetterHandoff;
}

interface Props {
  request: ApplicationHandoffRequest;
  repository: ApplicationRepository;
  storageMode: "session" | "remote";
  remoteWriteAllowed: boolean;
  isAuthenticated: boolean;
  onSaved: (application: SessionApplicationV1, outcome: "created" | "updated") => void;
  onCancel: () => void;
  onOpenLetter?: (job: Job) => void;
}

class HandoffPreflightError extends Error {
  readonly key: string;
  constructor(key: string) {
    super(key);
    this.name = "HandoffPreflightError";
    this.key = key;
  }
}

function newVersionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `letter-${crypto.randomUUID()}`;
  }
  return `letter-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function buildLetterVersion(jobId: string, letter: PendingLetterHandoff): CoverLetterVersionV1 {
  return {
    versionId: newVersionId(),
    jobId,
    createdAt: new Date().toISOString(),
    content: letter.content,
    source: letter.versionSource ?? "manual",
    ...(letter.language ? { language: letter.language } : {}),
    ...(letter.model ? { model: letter.model } : {}),
  };
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function ApplicationHandoffDialog({
  request,
  repository,
  storageMode,
  remoteWriteAllowed,
  isAuthenticated,
  onSaved,
  onCancel,
  onOpenLetter,
}: Props) {
  const { t, lang } = useLang();
  const titleId = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const busyRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [existing, setExisting] = useState<SessionApplicationV1 | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [pendingGeneratedJob, setPendingGeneratedJob] = useState<Job | null>(null);
  // The separate repository operations are not atomic: after a successful
  // adoptCoverLetter the returned record is authoritative even if the
  // following update fails, so a retry must not re-adopt or reuse an old
  // expectedVersion from the initial component state.
  const authoritativeExistingRef = useRef<SessionApplicationV1 | null>(null);
  const attachedVersionIdRef = useRef<string | null>(null);
  const { job, letter, source } = request;

  const partialLetterMessage =
    lang === "de"
      ? "Das Anschreiben wurde übernommen, aber die übrigen Änderungen konnten nicht gespeichert werden. Bitte speichere erneut."
      : "The cover letter was attached, but the other changes could not be saved. Please save again.";
  const raceNotice =
    source === "letter"
      ? lang === "de"
        ? "Für diese Stelle gibt es bereits eine Bewerbung. Das Anschreiben wird beim Speichern im bestehenden Formular übernommen."
        : "An application already exists for this job. The cover letter will be attached when you save in the existing form."
      : t("applications.apply.existing");

  const errorText = useCallback((err: unknown): string => {
    if (err instanceof HandoffPreflightError) return t(err.key);
    if (err instanceof ApplicationRepositoryError || err instanceof ApplicationValidationError) {
      return t(`applications.error.${err.code}`);
    }
    if (err instanceof Error && err.message.startsWith("applications.")) {
      return t(err.message);
    }
    return t("applications.actionError");
  }, [t]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    authoritativeExistingRef.current = null;
    attachedVersionIdRef.current = null;
    setLoading(true);
    setLoadError("");
    setExisting(null);
    setNotice("");
    repository
      .findByJob(job.slug, controller.signal)
      .then((found) => {
        if (!active) return;
        authoritativeExistingRef.current = found;
        attachedVersionIdRef.current = null;
        setExisting(found);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApplicationRepositoryError && err.code === "aborted") return;
        setLoadError(errorText(err));
        setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [repository, job.slug, errorText]);

  const requestClose = useCallback(() => {
    if (busyRef.current) return;
    if (dirty && !confirmClose) {
      setPendingGeneratedJob(null);
      setConfirmClose(true);
      return;
    }
    onCancel();
  }, [confirmClose, dirty, onCancel]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    acquireBodyScrollLock();
    const frame = window.requestAnimationFrame(() => {
      if (dialogRef.current?.contains(document.activeElement)) return;
      headingRef.current?.focus({ preventScroll: true });
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") {
        event.preventDefault();
        requestClose();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = dialogRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!panel.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === headingRef.current ||
          document.activeElement === panel)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      releaseBodyScrollLock();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [requestClose]);

  const createApplication = async (
    builtJob: Job,
    reference: SessionApplicationV1["job"]
  ) => {
    if (!isAuthenticated) throw new HandoffPreflightError("applications.new.authRequired");
    if (builtJob.slug !== job.slug || reference.jobId !== job.slug) {
      throw new HandoffPreflightError("applications.error.validation_error");
    }
    if (storageMode === "remote") {
      if (!remoteWriteAllowed) {
        throw new HandoffPreflightError("applications.error.storage_consent_required");
      }
      if (letter?.cvReference?.cvSource === "builder") {
        throw new HandoffPreflightError("applications.migration.reasons.builder_cv_unsupported");
      }
      const problem = remoteReferenceCompatibilityProblem(reference);
      if (problem) {
        throw new HandoffPreflightError(`applications.migration.reasons.${problem}`);
      }
    }
    const version = letter ? buildLetterVersion(builtJob.slug, letter) : undefined;
    try {
      const created = await repository.create({
        job: reference,
        coverLetter: letter?.content ?? "",
        ...(letter?.cvReference ? { cvReference: letter.cvReference } : {}),
        ...(version ? { coverLetterVersion: version } : {}),
        idempotencyKey: `${source === "letter" ? "adopt" : "apply"}:${job.slug}`,
      });
      onSaved(created, "created");
    } catch (err) {
      if (err instanceof ApplicationRepositoryError && err.code === "idempotency_conflict") {
        const raced = await repository.findByJob(job.slug);
        if (raced) {
          authoritativeExistingRef.current = raced;
          attachedVersionIdRef.current = null;
          setExisting(raced);
          setNotice(raceNotice);
          setSaveError("");
          return;
        }
      }
      throw err;
    }
  };

  const saveExisting = async (changes: SessionApplicationUpdateChanges) => {
    if (!existing) return;
    if (storageMode === "remote" && !remoteWriteAllowed) {
      throw new HandoffPreflightError("applications.error.storage_consent_required");
    }
    if (storageMode === "remote" && letter?.cvReference?.cvSource === "builder") {
      throw new HandoffPreflightError("applications.migration.reasons.builder_cv_unsupported");
    }
    let working = authoritativeExistingRef.current ?? existing;
    const latestVersion = working.documents.coverLetterVersions[working.documents.coverLetterVersions.length - 1];
    let letterAttached = Boolean(
      letter &&
        ((attachedVersionIdRef.current &&
          working.documents.coverLetterVersions.some(
            (version) => version.versionId === attachedVersionIdRef.current
          )) ||
          (latestVersion &&
            latestVersion.content === letter.content &&
            working.documents.coverLetterDraft === letter.content &&
            latestVersion.source === (letter.versionSource ?? "manual") &&
            (latestVersion.language ?? undefined) === (letter.language ?? undefined) &&
            (latestVersion.model ?? undefined) === (letter.model ?? undefined)))
    );
    if (letterAttached && latestVersion) {
      attachedVersionIdRef.current = latestVersion.versionId;
    }
    if (letter && !letterAttached) {
      const version = buildLetterVersion(working.job.jobId, letter);
      working = await repository.adoptCoverLetter(working.localId, {
        expectedVersion: working.version,
        version,
        ...(letter.cvReference ? { cvReference: letter.cvReference } : {}),
      });
      authoritativeExistingRef.current = working;
      attachedVersionIdRef.current = version.versionId;
      letterAttached = true;
    }
    let updated: SessionApplicationV1;
    try {
      updated = await repository.update(working.localId, {
        expectedVersion: working.version,
        changes,
      });
    } catch (err) {
      if (letterAttached) {
        try {
          const fresh = await repository.get(working.localId);
          if (fresh) {
            authoritativeExistingRef.current = fresh;
          }
        } catch {
          // Keep the authoritative adopt result for the retry.
        }
        setNotice(partialLetterMessage);
        setSaveError(errorText(err));
        return;
      }
      throw err;
    }
    authoritativeExistingRef.current = updated;
    attachedVersionIdRef.current = null;
    onSaved(updated, "updated");
  };

  const runSave = async (action: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setSaveError("");
    try {
      await action();
    } catch (err) {
      setSaveError(errorText(err));
      throw err;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleEditSave = (changes: SessionApplicationUpdateChanges) => {
    setSaveError("");
    setNotice("");
    void runSave(() => saveExisting(changes)).catch(() => undefined);
  };

  const handleOpenLetterRequest = (builtJob: Job) => {
    if (busyRef.current) return;
    if (dirty && !confirmClose) {
      setPendingGeneratedJob(builtJob);
      setConfirmClose(true);
      return;
    }
    setPendingGeneratedJob(null);
    setConfirmClose(false);
    onOpenLetter?.(builtJob);
  };

  const handleConfirmDiscard = () => {
    if (pendingGeneratedJob) {
      const target = pendingGeneratedJob;
      setPendingGeneratedJob(null);
      setConfirmClose(false);
      onOpenLetter?.(target);
      return;
    }
    onCancel();
  };

  const handleDraftSave = async (
    builtJob: Job,
    reference: SessionApplicationV1["job"]
  ) => {
    setSaveError("");
    await runSave(() => createApplication(builtJob, reference));
  };

  const formDirtyChange = useCallback((next: boolean) => {
    setDirty(next);
    if (!next) {
      setConfirmClose(false);
      setPendingGeneratedJob(null);
    }
  }, []);

  const identity = jobFormIdentity(job);
  const description = bestAvailableJobDescription(job);
  const titleKey = source === "letter" ? "letter.adoptApplication" : "applications.apply.dialogTitle";

  return createPortal(
    <div
      className="application-handoff-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <section
        ref={dialogRef}
        className="application-handoff-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="application-handoff-dialog__head">
          <div>
            <h2 id={titleId} ref={headingRef} tabIndex={-1}>
              {t(titleKey)}
            </h2>
            <p className="application-handoff-dialog__note">
              {t(source === "letter" ? "applications.handoff.letterNote" : "applications.handoff.applyNote")}
            </p>
            <p className="application-handoff-dialog__note">
              {t(
                storageMode === "remote"
                  ? "applications.apply.storageRemote"
                  : "applications.apply.storageSession"
              )}
            </p>
          </div>
          <button
            type="button"
            className="job-detail__close"
            onClick={requestClose}
            aria-label={t("applications.cancel")}
            disabled={busy}
          >
            ×
          </button>
        </header>

        <div className="application-handoff-dialog__body">
          {loading && (
            <p className="application-handoff-dialog__status" role="status">
              {t("applications.handoff.loading")}
            </p>
          )}

          {!loading && loadError && (
            <div className="application-handoff-dialog__error" role="alert">
              <p>{loadError}</p>
              <button type="button" className="btn-ghost" onClick={onCancel}>
                {t("applications.cancel")}
              </button>
            </div>
          )}

          {!loading && !loadError && (
            <>
              {notice && (
                <p className="applications-new__ok" role="status">
                  {notice}
                </p>
              )}
              {existing && (
                <p className="applications-new__ok" role="status">
                  {t("applications.handoff.existingNote")}
                </p>
              )}
              {existing ? (
                <ApplicationEditForm
                  key={`${existing.localId}-${existing.version}`}
                  application={existing}
                  busy={busy}
                  error={saveError}
                  onSave={handleEditSave}
                  onDirtyChange={formDirtyChange}
                  onCancel={requestClose}
                />
              ) : (
                <NewApplicationForm
                  key={`create-${job.slug}`}
                  prefill={{
                    title: job.title,
                    companyName: job.company_name,
                    location: job.location ?? [],
                    url: job.url ?? "",
                    descriptionPlain: description,
                  }}
                  jobIdentity={identity}
                  canSaveDraft={isAuthenticated}
                  onSaveDraft={handleDraftSave}
                  resolveDraftError={errorText}
                  onDirtyChange={formDirtyChange}
                  onGenerate={handleOpenLetterRequest}
                  onCancel={onCancel}
                />
              )}
            </>
          )}

          {confirmClose && (
            <div className="applications-confirm" role="alert">
              <p>{t("applications.new.discardConfirm")}</p>
              <button type="button" className="letter-btn" onClick={handleConfirmDiscard}>
                {t("applications.new.discard")}
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setConfirmClose(false);
                  setPendingGeneratedJob(null);
                }}
              >
                {t("applications.new.continueEditing")}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>,
    document.body
  );
}
