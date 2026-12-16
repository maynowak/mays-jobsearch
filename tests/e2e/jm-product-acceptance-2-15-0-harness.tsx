import { StrictMode, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import { LangProvider } from "../../src/i18n";
import UserHelpDialog from "../../src/components/UserHelpDialog";
import MocefHelpDialog from "../../src/components/MocefHelpDialog";
import MocefExchangeWorkspace from "../../src/components/MocefExchangeWorkspace";
import ApplicationHandoffDialog, {
  type ApplicationHandoffRequest,
} from "../../src/components/ApplicationHandoffDialog";
import { createSessionApplicationRepository } from "../../src/lib/applications/sessionRepository";
import {
  createSessionApplication,
  type SessionApplicationV1,
} from "../../src/lib/applications/sessionApplications";
import type {
  ApplicationRepository,
} from "../../src/lib/applications/repositoryTypes";
import { ApplicationRepositoryError } from "../../src/lib/applications/repositoryTypes";
import { serializeApplicationDocument } from "../../src/lib/mocef/serializer";
import type { MocefApplicationDocument } from "../../src/lib/mocef/types";
import type { Job } from "../../src/types";

const params = new URLSearchParams(window.location.search);
const scenario = params.get("scenario") ?? "help";
const lang = params.get("lang") === "en" ? "en" : "de";
const retryMode = params.get("mode") === "unavailable" ? "unavailable" : "version_conflict";
localStorage.setItem("mj-lang", lang);

function HelpHarness() {
  const [open, setOpen] = useState<"general" | "workflow" | "mocef" | null>(
    params.get("open") === "workflow"
      ? "workflow"
      : params.get("open") === "mocef"
        ? "mocef"
        : "general"
  );
  return (
    <main style={{ padding: 16 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" id="open-general" onClick={() => setOpen("general")}>
          General help
        </button>
        <button type="button" id="open-workflow" onClick={() => setOpen("workflow")}>
          Workflow help
        </button>
        <button type="button" id="open-mocef" onClick={() => setOpen("mocef")}>
          MOCEF help
        </button>
      </div>
      {open === "general" && <UserHelpDialog variant="general" onClose={() => setOpen(null)} />}
      {open === "workflow" && <UserHelpDialog variant="workflow" onClose={() => setOpen(null)} />}
      {open === "mocef" && <MocefHelpDialog onClose={() => setOpen(null)} />}
    </main>
  );
}

const MOCEF_JOB = {
  jobId: "acc-mocef-job-1",
  title: "Synthetic Role",
  companyName: "Synthetic GmbH",
  location: ["Berlin"],
  source: ["manual"],
  jobOrigin: "manual" as const,
};

function syntheticApp(): SessionApplicationV1 {
  const base = createSessionApplication({
    localId: "acc-mocef-local-1",
    now: "2026-12-08T09:00:00Z",
    job: MOCEF_JOB,
    coverLetter: "Synthetic cover letter draft",
    cvReference: { cvId: "cv-1", documentId: "doc-1", label: "Synthetic CV", cvSource: "uploaded" },
  });
  return {
    ...base,
    applicationDate: "2026-12-08T09:30:00Z",
    applicationChannel: "portal",
    contact: { name: "Synthetic Contact", email: "contact@example.test", phone: "+49 000 000" },
    notes: "SECRET NOTE 42",
    salary: { expectation: { amount: 65000, currency: "EUR", period: "year" } },
    followUp: { dueOn: "2026-12-20", status: "open", note: "Synthetic follow-up note" },
    documents: {
      ...base.documents,
      documentStatus: "draft",
      coverLetterVersions: [
        {
          versionId: "clv-1",
          jobId: MOCEF_JOB.jobId,
          createdAt: "2026-12-08T09:05:00Z",
          content: "Synthetic version content",
          source: "manual",
          language: "de",
        },
      ],
    },
  };
}

function syntheticExtraApp(index: 2 | 3): SessionApplicationV1 {
  const localId = `acc-mocef-local-${index}`;
  const jobId = `acc-mocef-job-${index}`;
  const title = index === 2 ? "Second Synthetic Role" : "Third Synthetic Role";
  const companyName = index === 2 ? "Second GmbH" : "Third GmbH";
  const base = createSessionApplication({
    localId,
    now: "2026-12-08T09:00:00Z",
    job: {
      jobId,
      title,
      companyName,
      location: ["Potsdam"],
      source: ["manual"],
      jobOrigin: "manual" as const,
    },
    coverLetter: `Synthetic cover letter draft ${index}`,
  });
  return {
    ...base,
    applicationDate: "2026-12-08T10:00:00Z",
    applicationChannel: "portal",
    notes: `Synthetic note ${index}`,
    salary: { expectation: { amount: 60000 + index, currency: "EUR", period: "year" } },
  };
}

function changesDocument(
  app: SessionApplicationV1
): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: "acc-changes-document",
    generatedAt: "2026-12-08T11:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations: [
      {
        operationId: "acc-update-1",
        op: "update",
        target: { storage: "session", id: app.localId },
        expectedVersion: app.version,
        changes: { notes: "APPLIED FROM PREVIEW" },
      },
      {
        operationId: "acc-create-1",
        op: "create",
        input: {
          job: {
            jobId: "acc-mocef-job-2",
            title: "Second Synthetic Role",
            companyName: "Second GmbH",
            location: ["Potsdam"],
            source: ["manual"],
            jobOrigin: "manual",
          },
        },
      },
    ],
    extensions: {},
  };
}

function conflictChangesDocument(
  app: SessionApplicationV1
): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: "acc-conflict-changes",
    generatedAt: "2026-12-08T11:30:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations: [
      {
        operationId: "acc-stale-update",
        op: "update",
        target: { storage: "session", id: app.localId },
        expectedVersion: 99,
        changes: { notes: "SHOULD NOT OVERWRITE" },
      },
    ],
    extensions: {},
  };
}

function MocefHarness() {
  const initialAppsRef = useRef<SessionApplicationV1[] | null>(null);
  if (!initialAppsRef.current) {
    const apps = [syntheticApp()];
    if (params.get("apps") === "multi") {
      apps.push(syntheticExtraApp(2), syntheticExtraApp(3));
    }
    initialAppsRef.current = apps;
  }
  const initialApps = initialAppsRef.current!;
  const initialApp = initialApps[0];
  const repositoryRef = useRef<ApplicationRepository | null>(null);
  if (!repositoryRef.current) {
    repositoryRef.current = createSessionApplicationRepository({ initial: initialApps });
  }
  const repository = repositoryRef.current;
  const [applications, setApplications] = useState<SessionApplicationV1[]>(initialApps);
  const [snapshot, setSnapshot] = useState({
    count: initialApps.length,
    notes: initialApp.notes,
    titles: initialApps.map((item) => item.job.title),
  });

  const reload = useCallback(async () => {
    const page = await repository.list({} as never).catch(() => null);
    const items = page?.items ?? [];
    setApplications(items);
    setSnapshot({
      count: items.length,
      notes: items.find((item) => item.localId === initialApp.localId)?.notes ?? "",
      titles: items.map((item) => item.job.title),
    });
  }, [repository, initialApp]);

  useEffect(() => {
    const hook = {
      changes: serializeApplicationDocument(changesDocument(initialApp) as never),
      conflict: serializeApplicationDocument(conflictChangesDocument(initialApp) as never),
      exportUrl: null as string | null,
    };
    (window as unknown as { __accMocef: typeof hook }).__accMocef = hook;
  }, [initialApp]);

  return (
    <main style={{ padding: 12 }}>
      <div data-testid="mocef-state" style={{ marginBottom: 8 }}>
        {JSON.stringify(snapshot)}
      </div>
      <MocefExchangeWorkspace
        repository={repository}
        applications={applications}
        storageMode="session"
        onChanged={() => { void reload(); }}
      />
    </main>
  );
}

const RETRY_JOB: Job = {
  slug: "acc-retry-job",
  title: "Retry Engineer",
  company_name: "Retry GmbH",
  location: ["Berlin"],
  remote: false,
  tags: ["react"],
  url: "https://example.invalid/jobs/acc-retry-job",
  source: ["arbeitnow"],
  description: "<p>Full retry job description for the synthetic acceptance flow.</p>",
  descriptionPlain: "Full retry job description for the synthetic acceptance flow.",
};

function RetryHarness() {
  const setup = useRef<{
    inner: ApplicationRepository;
    wrapped: ApplicationRepository;
    state: { adoptCount: number; updateCount: number; failedOnce: boolean };
  } | null>(null);
  const savedRef = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const [seededLocalId, setSeededLocalId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState({
    adoptCount: 0,
    updateCount: 0,
    versions: 0,
    status: "",
    saved: false,
    loaded: false,
  });

  if (!setup.current) {
    const inner = createSessionApplicationRepository();
    const state = { adoptCount: 0, updateCount: 0, failedOnce: false };
    const wrapped: ApplicationRepository = {
      list: (query) => inner.list(query),
      get: (localId, signal) => inner.get(localId, signal),
      findByJob: (jobId, signal) => inner.findByJob(jobId, signal),
      create: (input) => inner.create(input),
      update: (localId, input) => {
        state.updateCount += 1;
        if (!state.failedOnce) {
          state.failedOnce = true;
          return Promise.reject(
            new ApplicationRepositoryError(
              retryMode === "unavailable" ? "update failed" : "version conflict",
              retryMode === "unavailable" ? "unavailable" : "version_conflict"
            )
          );
        }
        return inner.update(localId, input);
      },
      transitionStatus: (localId, input) => inner.transitionStatus(localId, input),
      addHistory: (localId, input) => inner.addHistory(localId, input),
      addCoverLetterVersion: (localId, input) => inner.addCoverLetterVersion(localId, input),
      adoptCoverLetter: (localId, input) => {
        state.adoptCount += 1;
        return inner.adoptCoverLetter(localId, input);
      },
      export: (localId, signal) => inner.export(localId, signal),
      delete: (localId, input) => inner.delete(localId, input),
      invalidate: () => inner.invalidate(),
    };
    setup.current = { inner, wrapped, state };
  }
  const current = setup.current;

  const snapshotFor = useCallback(async (localId: string, didSave: boolean) => {
    const fresh = await current.inner.get(localId);
    if (!fresh) return;
    setSnapshot({
      adoptCount: current.state.adoptCount,
      updateCount: current.state.updateCount,
      versions: fresh.documents.coverLetterVersions.length,
      status: fresh.status,
      saved: didSave,
      loaded: true,
    });
  }, [current]);

  const seedPromiseRef = useRef<Promise<{ localId: string }> | null>(null);
  useEffect(() => {
    if (!seedPromiseRef.current) {
      seedPromiseRef.current = (async () => {
        const existing = await current.inner.findByJob(RETRY_JOB.slug).catch(() => null);
        const app = existing ?? await current.inner.create({
          job: {
            jobId: RETRY_JOB.slug,
            title: RETRY_JOB.title,
            companyName: RETRY_JOB.company_name,
            location: ["Berlin"],
            source: ["arbeitnow"],
            originalUrl: RETRY_JOB.url,
            jobOrigin: "source",
          },
          coverLetter: "",
        });
        return app;
      })();
    }
    let active = true;
    void seedPromiseRef.current.then((app) => {
      if (!active) return;
      setSeededLocalId(app.localId);
      setLoaded(true);
      void snapshotFor(app.localId, false);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [current, snapshotFor]);

  useEffect(() => {
    if (!loaded || !seededLocalId) return;
    let stopped = false;
    const tick = async () => {
      const fresh = await current.inner.get(seededLocalId).catch(() => null);
      if (stopped || !fresh) return;
      const next = {
        adoptCount: current.state.adoptCount,
        updateCount: current.state.updateCount,
        versions: fresh.documents.coverLetterVersions.length,
        status: fresh.status,
        saved: savedRef.current,
        loaded: true,
      };
      setSnapshot((previous) => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    };
    void tick();
    const timer = window.setInterval(() => { void tick(); }, 250);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [loaded, seededLocalId, current]);

  const request: ApplicationHandoffRequest = {
    job: RETRY_JOB,
    source: "letter",
    letter: { content: "Retry cover letter content", versionSource: "manual", language: "de" },
  };

  return (
    <main style={{ padding: 12 }}>
      <div data-testid="retry-state">{JSON.stringify(snapshot)}</div>
      {loaded && seededLocalId && (
        <ApplicationHandoffDialog
          request={request}
          repository={current.wrapped}
          storageMode="session"
          remoteWriteAllowed
          isAuthenticated
          onSaved={() => {
            savedRef.current = true;
            void snapshotFor(seededLocalId, true);
          }}
          onCancel={() => undefined}
        />
      )}
    </main>
  );
}

function Root() {
  return (
    <LangProvider>
      {scenario === "mocef" ? (
        <MocefHarness />
      ) : scenario === "retry" ? (
        <RetryHarness />
      ) : (
        <HelpHarness />
      )}
    </LangProvider>
  );
}

createRoot(document.getElementById("harness-root") as HTMLElement).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
