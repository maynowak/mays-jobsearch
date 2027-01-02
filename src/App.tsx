import { useEffect, useMemo, useRef, useState } from "react";
import { DemoBanner } from "./components/DemoBanner";
import { createPortal } from "react-dom";
import { acquireBodyScrollLock, releaseBodyScrollLock } from "./lib/scrollLock";
import { applyRouteSeoHead } from "./lib/seoHead";
import type { Job, Match, Profile, StatusMessage, CvDocument, CvProcessingState, AnonymizationMode, ProcessingGoal, EmploymentType } from "./types";
import { fetchJobs, fetchMatches, isFreeQuotaExceeded, isModelUnavailable, withModelFallback, createProfile, analyzeATS, applyCvImprovement, computeMatchImpact, ApiError } from "./api";
import { useLang } from "./i18n";
import { modelDisplayName } from "./lib/modelDisplayName";
import { extractPdfText } from "./lib/pdf";
import { anonymizeText } from "./lib/anonymize";
import Navbar from "./components/Navbar";
import type { NavbarRoute } from "./components/Navbar";
import LandingHero from "./components/LandingHero";
import Hero from "./components/Hero";
import SearchForm from "./components/SearchForm";
import JobSources from "./components/JobSources";
import ModelSelector from "./components/ModelSelector";
import Status from "./components/Status";
import Results, {
  type JobApplicationStatusEntry,
  type JobApplicationStatusReadState,
} from "./components/Results";
import ApplicationHandoffDialog, {
  type ApplicationHandoffRequest,
  type PendingLetterHandoff,
} from "./components/ApplicationHandoffDialog";
import JobWatchlist from "./components/JobWatchlist";
import SearchResultsSummary from "./components/SearchResultsSummary";
import SearchIntelligence from "./components/SearchIntelligence";
import AlertCard from "./components/AlertCard";
import Footer from "./components/Footer";
import LetterModal, { type LetterPreparationContext } from "./components/LetterModal";
import ATSModal from "./components/AtsOverlay";
import { useSearchWorldMotion } from "./hooks/useSearchWorldMotion";
import RegisterForm from "./components/RegisterForm";
import LoginForm from "./components/LoginForm";
import AuthCallback from "./components/AuthCallback";
import EmailConfirmation from "./components/EmailConfirmation";
import { DashboardDevPreview } from "./components/Dashboard";
import UiComponentsPreview from "./components/UiComponentsPreview";
import DashboardV2, { DEMO_USER } from "./components/DashboardV2";
import ProfileParticles from "./components/ProfileParticles";
import DashboardV2AuthenticatedPreview from "./components/DashboardV2AuthenticatedPreview";
import DashboardV2CvSection from "./components/DashboardV2CvSection";
import ApplicationsSection, { type ApplicationsOpenRequest } from "./components/ApplicationsSection";
import CvDocumentList from "./components/CvDocumentList";
import CvBuilderEditor from "./components/CvBuilderEditor";
import CvBuilderImportDialog from "./components/CvBuilderImportDialog";
import CvBuilderDraftPrompt from "./components/CvBuilderDraftPrompt";
import type { CvBuilderImportReviewSummary } from "./components/CvBuilderImportReview";
import {
  applyWorkspaceEditorReturn,
  invalidateWorkspaceHandoffs,
  openCvBuilderWorkspace,
  workspaceOwnershipRejection,
  type CvBuilderImportSession,
  type CvBuilderWorkspaceOwnership,
  type CvBuilderWorkspaceReturnPayload,
  type CvBuilderWorkspaceReturnStatus,
} from "./lib/cvBuilder/workspaceHandoff";
import type { WorkspaceMode } from "./lib/workspaceMode";
import CvConsentGate from "./components/CvConsentGate";
import CvProcessingStatus from "./components/CvProcessingStatus";
import CvProcessingSteps from "./components/CvProcessingSteps";
import CvGoalSelection from "./components/CvGoalSelection";
import Imprint from "./components/Imprint";
import Privacy from "./components/Privacy";
import Principles from "./components/Principles";

import CvAnonymizationChoice from "./components/CvAnonymizationChoice";
import CvProfileResult from "./components/CvProfileResult";
import ProfileStorageChoice, { type ProfileStorageChoiceValue } from "./components/ProfileStorageChoice";
import CvProfilesOverlay from "./components/CvProfilesOverlay";
import {
  deleteCvProfileBucket,
  purgeLegacyCvListsFromLocalStorage, 
  readCvProfileLists, 
  resetCvProfileLists, 
  restoreCvProfileBucket,
  snapshotCvProfileBuckets,
  subscribeCvProfileStore,
  findSavedSearchProfile, 
  assignCvAtsProfileToSearchProfile,
  updateCvAtsProfileSkills,
  type CvProfileLists
} from "./lib/cvProfileStore";
import {
  clearOtherSessionRecoveries,
  clearSessionRecovery,
  clearSessionRecoveryForPurpose,
  readSessionRecovery,
  removeCvFromSessionRecovery,
  saveSessionRecovery,
  type SessionRecoveryDataV1,
} from "./lib/sessionRecovery";
import {
  decodeWatchlist,
  encodeWatchlist,
  removeWatchlistEntry,
  toggleWatchlistEntry,
  type WatchlistJobSnapshot,
} from "./lib/jobWatchlist";
import ErrorBoundary from "./components/ErrorBoundary";
import { useAvailableModels } from "./hooks/useAvailableModels";
import { useRisConsentLive } from "./hooks/useRisConsentLive";
import { privacySectionFromHash } from "./lib/privacyNavigation";
import { sessionApplicationForJob, type SessionApplicationV1 } from "./lib/applications/sessionApplications";
import { beginNewApplicationSession, createSessionApplicationRepository } from "./lib/applications/sessionRepository";
import { createRemoteApplicationRepository } from "./lib/applications/remoteSessionRepository";
import { createApplicationMigration } from "./lib/applications/applicationMigration";
import { createRisApplicationRepository, isRisRemoteStorageEnabled } from "./lib/applications/risRemoteRepository";
import { CvStorageApiError, downloadCvFile, isRisCvStorageEnabled, type PersistentCv } from "./lib/cvStorageApi";
import { persistentCvProcessBlocker } from "./lib/cvProcessingHandoff";
import { cvStorageErrorMessage, usePersistentCvStorage } from "./lib/usePersistentCvStorage";
import { useCvBuilderPdfRisStorage } from "./lib/useCvBuilderPdfRisStorage";
import { isRisSearchProfileStorageEnabled } from "./lib/searchProfilesApi";
import { atsProfileSaveMessageKey } from "./lib/profiles/atsProfileSaveError";
import { usePersistentSearchProfiles } from "./lib/usePersistentSearchProfiles";
import { useCvProfileHydration } from "./lib/useCvProfileHydration";
import { isPersistentProfileEntry, mergeCvProfileLists } from "./lib/cvProfileHydration";
import {
  checkRisRemoteApplicationAccessState,
  isRemoteCapabilityForProfile,
  type RisRemoteCapability,
} from "./lib/applications/remoteCapability";
import { beginNewManualJobSession } from "./lib/applications/manualJobSession";
import { ApplicationRepositoryError } from "./lib/applications/repositoryTypes";
import type { ApplicationRepository } from "./lib/applications/repositoryTypes";
import type { ApplicationCvReferenceV1, ApplicationStatus, CoverLetterVersionSource } from "./lib/applications/contractTypes";
export {
  buildApplicationJobReference,
  normalizeApplicationDateInput,
  remoteJobReferenceCompatibilityProblem,
  remoteReferenceCompatibilityProblem,
} from "./lib/applications/jobHandoff";
import {
  createEmptyCvBuilderDraft,
  hasCvBuilderContent,
  type CvBuilderDraftV1,
} from "./lib/cvBuilder/contractTypes";
import type { CvBuilderTemplate } from "./lib/cvBuilder/templates";
import {
  beginNewCvBuilderSession,
  createCvBuilderProfileRepository,
  currentCvBuilderSessionGeneration,
} from "./lib/cvBuilder/profileRepository";
import {
  cloneCvBuilderDraft,
  type CvBuilderProfileV1,
} from "./lib/cvBuilder/profileTypes";
import { isDevOnlyRoute } from "./lib/devRoute";
import { buildCvSearchProfile } from "./lib/cvSearchConfig";
import { partitionCvFiles, validateCvFile } from "./lib/cvFileValidation";
import { isCvFileReadError } from "./lib/cvFileRead";
import ManualSearchProfilesSection from "./components/ManualSearchProfilesSection";
import {
  createManualSearchProfileRepository,
  toSearchProfile,
} from "./lib/manualSearchProfiles";
import type {
  ManualSearchProfile,
  ManualSearchProfileDraft,
  ManualSearchProfileRepository,
} from "./lib/manualSearchProfiles";
import {
  beginNewProfileSession,
  createSessionProfileRepositories,
  ProfileSessionEndedError,
} from "./lib/profiles/sessionRepositories";
import type { SessionProfileRepositories } from "./lib/profiles/repositoryTypes";
import type { ATSSearchProfileV1, CreateManualSearchProfileInputV1, CVSearchProfileV1 } from "./lib/profiles/contractTypes";
import { profileToSearchConfiguration } from "./lib/profiles/profileMappers";
import { buildPersistentProfileSearch, PersistentProfileSearchError } from "./lib/persistentProfileSearch";
import { defaultProfileStorageChoice, isDurableAtsParentValid, profileStorageUnavailableReason } from "./lib/cvDerivedProfileStorage";
import { useAuth } from "react-oidc-context";
import { isLogoutInProgress } from "./lib/authFlow";
import { clearDemoMode, isDemoMode } from "./lib/demoMode";
import { createDemoDashboardApplications } from "./lib/demoData";
import { CROSS_TAB_CONSENT_EVENT, CROSS_TAB_DATA_EVENT } from "./lib/tabSession";
import {
  deriveAuthProfileKey,
  deriveAuthTransitionKey,
  isVerifiedAuthProfileKey,
  UNVERIFIED_AUTH_KEY,
} from "./lib/authIdentity";
import type { ProfileStatusRowId, ProfileStatusSignals } from "./lib/profileStatus";


type Phase = "idle" | "searching" | "scoring" | "matching";

function arraysEqual<T>(a: T[] | null | undefined, b: T[] | null | undefined): boolean {
  const left = a ?? [];
  const right = b ?? [];
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function hasSearchCriteria(profile: Profile): boolean {
  return profile.skills.trim().length > 0 || profile.targetRoles.some((role) => role.trim().length > 0);
}

const EMPTY_CV_PROFILE_LISTS: CvProfileLists = {
  searchProfiles: [],
  atsProfiles: [],
};

// PROFILE-TAB-STATE-01: Ausgangswert der manuellen Suchmaske (Manual Tab).
// Dient auch als Reset-Ziel, wenn die Maske ein entferntes Profil zeigte.
const INITIAL_MANUAL_PROFILE: Profile = {
  skills: "",
  targetRoles: [],
  city: "",
  radiusKm: null,
  workModes: [],
  employmentTypes: ["full_time"],
};

function cloneSearchProfile(profile: Profile | null): Profile | null {
  return profile
    ? {
        ...profile,
        targetRoles: [...(profile.targetRoles ?? [])],
        workModes: [...(profile.workModes ?? [])],
        employmentTypes: [...(profile.employmentTypes ?? [])],
      }
    : null;
}

// JM-PROFILE-UI-HARDENING-05: single reset target for auth identity changes.
// JM-MOBILE-SESSION-CONTINUITY-01: optionally seeded from approved tab-local
// session recovery (derived metadata only; the PDF File is never restored).
const createInitialCvState = (recovery?: SessionRecoveryDataV1 | null): CvProcessingState => {
  const base: CvProcessingState = {
    step: "idle",
    documents: [],
    selectedDocumentIds: [],
    consentGiven: false,
    anonymizationMode: "anonymized",
    processingGoal: "ats",
    error: null,
    profile: null,
    suggestedProfile: null,
    fallbackNote: false,
    isProcessing: false,
    atsResult: null,
    aiSearchResult: null,
    improvementRecommendations: null,
    selectedImprovementIds: [],
    improvementResult: null,
    originalProfile: null,
    beforeAtsResult: null,
    afterAtsResult: null,
    reanalysisResult: null,
    matchImpactBefore: null,
    matchImpactAfter: null,
    matchImpactDelta: null,
    matchImpactChanges: null,
    matchImpactJob: null,
    selectedSkills: [],
    cvProfile: null,
    inferredSkills: [],
  };
  if (!recovery || recovery.documents.length === 0) return base;
  const documents: CvDocument[] = recovery.documents.map((doc) => ({
    id: doc.id,
    name: doc.name,
    size: doc.size,
    selected: doc.selected,
    // Metadata-only placeholder: the raw PDF Blob/File is never recovered.
    file: new File([], doc.name, { type: "application/pdf" }),
    recovered: true,
    ...(doc.hash ? { hash: doc.hash } : {}),
    ...(doc.processedAt === undefined ? {} : { processedAt: doc.processedAt }),
    ...(doc.risCvId ? { risCvId: doc.risCvId } : {}),
    ...(doc.skills && doc.skills.length > 0 ? { skills: [...doc.skills] } : {}),
  }));
  const selected = recovery.selectedDocumentIds.filter((id) =>
    documents.some((doc) => doc.id === id)
  );
  const selectedDocumentIds = selected.length > 0
    ? selected
    : documents[0]
      ? [documents[0].id]
      : [];
  const hasDerivedResult =
    Boolean(recovery.suggestedProfile) &&
    documents.some((doc) => Boolean(doc.hash) && typeof doc.processedAt === "number");
  const suggestedProfile = recovery.suggestedProfile
    ? {
        skills: [...recovery.suggestedProfile.skills],
        experienceLevel: recovery.suggestedProfile.experienceLevel,
        targetRoles: [...recovery.suggestedProfile.targetRoles],
        location: recovery.suggestedProfile.location,
      }
    : null;
  return {
    ...base,
    documents,
    selectedDocumentIds,
    consentGiven: recovery.consentGiven,
    anonymizationMode: recovery.anonymizationMode,
    processingGoal: recovery.processingGoal,
    suggestedProfile,
    cvProfile: cloneSearchProfile(recovery.cvProfile),
    selectedSkills: [...recovery.selectedSkills],
    step: hasDerivedResult ? "profile-ready" : "document-selected",
  };
};

interface JobDataset {
  jobs: Job[];
  profile: Profile;
}

export default function App() {
  const { t, lang } = useLang();
  // Route aus URL ableiten (reaktiv bei Navigation)
  const route: NavbarRoute = (() => {
    const path = window.location.pathname;
    if (path === "/impressum") return "impressum";
    // REGISTRATION-UI-01: reine GUI-Routen (kein Backend, keine Session).
    if (path === "/registrieren") return "register";
    if (path === "/anmelden") return "login";
    // JOBMATCHER-RIS-COGNITO-INTEGRATION-04: E-Mail-Bestätigung nach SignUp.
    if (path === "/email-bestaetigen") return "emailconfirm";
    // JOBMATCHER-PROFILE-ROUTING-FIX-01: /profil ist eine eigene Route.
    // Vorher fiel der Pfad auf "landing" zurück und wurde vom
    // Landing-Early-Return abgefangen -> Profilseite nie erreichbar.
    if (path === "/profil") return "profil";
    return path === "/search" ? "matcher" : "landing";
  })();
  const isAuthCallback = window.location.pathname === "/auth/callback";
  const isProfile = window.location.pathname === "/profil";
  const isDevDashboard = isDevOnlyRoute(window.location.pathname, import.meta.env.DEV) && window.location.pathname === "/dev/dashboard";
const isSearch = window.location.pathname === "/search";
  const isDevUiComponents = isDevOnlyRoute(window.location.pathname, import.meta.env.DEV) && window.location.pathname === "/dev/ui-components";
  const isDevDashboardV2 = isDevOnlyRoute(window.location.pathname, import.meta.env.DEV) && window.location.pathname === "/dev/dashboard-v2";
  const isDevDashboardV2Auth = isDevOnlyRoute(window.location.pathname, import.meta.env.DEV) && window.location.pathname === "/dev/dashboard-v2-auth";
  const isPrivacy = window.location.pathname === "/datenschutz";
  const isPrinciples = window.location.pathname === "/datenschutzprinzipien";

  // MAYS-SEARCH-UX-02: Auth state for admin visibility control
  // The production tree supplies AuthProvider. Tests and embedded previews may
  // render App without it; treat that context as a guest rather than exposing
  // session profiles.
  const auth = useAuth() ?? { isAuthenticated: false, user: undefined };
  const authIsLoading = (auth as { isLoading?: boolean }).isLoading === true;
  const isAuth = auth.isAuthenticated;
  // `iss` + `sub` is the stable identity combination. Email is not used as an
  // identity fallback because identical addresses must not merge users.
  const authProfileKey = deriveAuthProfileKey(isAuth, auth.user?.profile);
  // Ephemeral key for in-memory resets/component isolation. It never replaces
  // the verified persistence key above and must not be passed to remote/session
  // storage adapters (which treat `auth:unverified` as non-persistable).
  const authTransitionKey = deriveAuthTransitionKey(
    isAuth,
    auth.user?.profile,
    auth.user
  );

  // JM-MOBILE-SESSION-CONTINUITY-01: recovery bootstrap/identity guards.
  const recoveryBootstrapDoneRef = useRef(false);
  const recoverySkipPersistRef = useRef(false);
  const recoveryStateOwnerRef = useRef<string | null | undefined>(authProfileKey);
  const initialAuthLoadingRef = useRef(authIsLoading);
  const consentWithdrawnHandlersRef = useRef<{ cv: () => void; search: () => void }>({
    cv: () => {},
    search: () => {},
  });
  const cvConsentStatusRef = useRef<string | null>(null);
  const searchConsentStatusRef = useRef<string | null>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [foundJobs, setFoundJobs] = useState<Job[]>([]);
  // WG-D1: session watchlist of bookmarked job snapshots. Lives in App state so
  // it survives new searches, and persists only through the existing approved
  // session recovery envelope (watchlist field, absolute 12h TTL).
  const [watchlist, setWatchlist] = useState<WatchlistJobSnapshot[]>([]);
  // UX-01: local UI signal only (not persisted). A genuinely new search
  // collapses the Merkliste again without changing the recovery payload.
  const [watchlistCollapseSignal, setWatchlistCollapseSignal] = useState(0);
  const [resultsExpandAllSignal, setResultsExpandAllSignal] = useState(0);
  const handleToggleWatchlist = (job: Job) => {
    setWatchlist((current) => toggleWatchlistEntry(current, job));
  };
  const handleRemoveFromWatchlist = (slug: string) => {
    setWatchlist((current) => removeWatchlistEntry(current, slug));
  };
  const previousFoundJobsRef = useRef(false);
  const [profile, setProfile] = useState<Profile>({ ...INITIAL_MANUAL_PROFILE });
  const [letterJob, setLetterJob] = useState<{
    job: Job;
    prepare: string;
    context?: LetterPreparationContext;
  } | null>(null);
  const [sessionApplications, setSessionApplications] = useState<SessionApplicationV1[]>([]);
  const sessionApplicationsRef = useRef(sessionApplications);
  sessionApplicationsRef.current = sessionApplications;
  const [applicationRepository, setApplicationRepository] = useState(() => createSessionApplicationRepository());
  // JM-CAREER-DASHBOARD-ANALYTICS-01I: dedicated in-memory repository for the
  // public demo mode only. Never shared with guest or authenticated sessions.
  const demoApplicationRepositoryRef = useRef<ApplicationRepository | null>(null);
  const [applicationRefreshToken, setApplicationRefreshToken] = useState(0);
  const [applicationNavigation, setApplicationNavigation] = useState<{
    localId?: string | null;
    tab?: "overview" | "communication" | "documents" | "history";
  } | null>(null);
  // JM-CAREER-DASHBOARD-ANALYTICS-01J: one-shot request from the overview
  // career summary into the applications workspace (no routing, no reload).
  const [applicationOpenRequest, setApplicationOpenRequest] =
    useState<ApplicationsOpenRequest | null>(null);
  const applicationOpenRequestNonceRef = useRef(0);
  const handleOpenApplicationsStatus = (status: ApplicationStatus) => {
    applicationOpenRequestNonceRef.current += 1;
    setApplicationOpenRequest({
      kind: "status",
      status,
      nonce: applicationOpenRequestNonceRef.current,
    });
  };
  const handleOpenApplicationsCareer = () => {
    applicationOpenRequestNonceRef.current += 1;
    setApplicationOpenRequest({
      kind: "career",
      nonce: applicationOpenRequestNonceRef.current,
    });
  };
  const handleApplicationOpenRequestHandled = () => {
    setApplicationOpenRequest(null);
  };
  const lastAdoptedApplicationIdRef = useRef<string | null>(null);
  const [applicationHandoff, setApplicationHandoff] = useState<ApplicationHandoffRequest | null>(null);
  const pendingLetterHandoffRef = useRef<{
    resolve: (result: "created" | "updated") => void;
    reject: (error: unknown) => void;
  } | null>(null);
  const applicationStatusScope = authTransitionKey ?? "guest";
  const applicationStatusScopeRef = useRef(applicationStatusScope);
  applicationStatusScopeRef.current = applicationStatusScope;
  const applicationRepositoryRef = useRef(applicationRepository);
  applicationRepositoryRef.current = applicationRepository;
  const [jobApplicationStatuses, setJobApplicationStatuses] = useState<{
    scope: string;
    source: ApplicationRepository;
    entries: Record<string, JobApplicationStatusEntry>;
    readState: JobApplicationStatusReadState;
  }>(() => ({
    scope: applicationStatusScope,
    source: applicationRepository,
    entries: {},
    readState: "idle",
  }));
  const jobApplicationStatusView =
    jobApplicationStatuses.scope === applicationStatusScope &&
    jobApplicationStatuses.source === applicationRepository
      ? jobApplicationStatuses
      : {
          scope: applicationStatusScope,
          source: applicationRepository,
          entries: {} as Record<string, JobApplicationStatusEntry>,
          readState: "loading" as JobApplicationStatusReadState,
        };

  const recordConfirmedApplication = (application: SessionApplicationV1) => {
    setSessionApplications((current) =>
      current.some((item) => item.localId === application.localId)
        ? current.map((item) => (item.localId === application.localId ? application : item))
        : [...current, application]
    );
    const scope = applicationStatusScopeRef.current;
    const repository = applicationRepositoryRef.current;
    setJobApplicationStatuses((previous) => {
      const base =
        previous.scope === scope && previous.source === repository
          ? previous
          : {
              scope,
              source: repository,
              entries: {} as Record<string, JobApplicationStatusEntry>,
              readState: "loading" as JobApplicationStatusReadState,
            };
      return {
        ...base,
        entries: {
          ...base.entries,
          [application.job.jobId]: {
            localId: application.localId,
            status: application.status,
            version: application.version,
          },
        },
      };
    });
  };

  const handleApplicationsChanged = (items: SessionApplicationV1[]) => {
    setSessionApplications(items);
    const scope = applicationStatusScopeRef.current;
    const repository = applicationRepositoryRef.current;
    setJobApplicationStatuses((previous) => {
      if (previous.scope !== scope || previous.source !== repository) return previous;
      const entries = { ...previous.entries };
      for (const application of items) {
        entries[application.job.jobId] = {
          localId: application.localId,
          status: application.status,
          version: application.version,
        };
      }
      return { ...previous, entries };
    });
  };

  // WG-D D6: derive application statuses for job search from the repository,
  // never from sessionApplications (which is empty when only /search is
  // mounted). A failed or incomplete read is "unknown", not "not applied".
  useEffect(() => {
    const scope = applicationStatusScope;
    const repository = applicationRepository;
    let active = true;
    const controller = new AbortController();
    setJobApplicationStatuses((previous) => {
      if (previous.scope !== scope || previous.source !== repository) {
        return {
          scope,
          source: repository,
          entries: {},
          readState: "loading",
        };
      }
      return previous.readState === "idle" ? { ...previous, readState: "loading" } : previous;
    });
    (async () => {
      try {
        const entries: Record<string, JobApplicationStatusEntry> = {};
        let cursor: string | undefined;
        const seenCursors = new Set<string>();
        let complete = false;
        for (let pageIndex = 0; pageIndex < 10; pageIndex += 1) {
          const page = await repository.list({
            limit: 100,
            cursor,
            signal: controller.signal,
          });
          for (const application of page.items) {
            if (!entries[application.job.jobId]) {
              entries[application.job.jobId] = {
                localId: application.localId,
                status: application.status,
                version: application.version,
              };
            }
          }
          if (!page.nextCursor) {
            complete = true;
            break;
          }
          if (seenCursors.has(page.nextCursor)) break;
          seenCursors.add(page.nextCursor);
          cursor = page.nextCursor;
        }
        if (!active) return;
        setJobApplicationStatuses({
          scope,
          source: repository,
          entries,
          readState: complete ? "ready" : "unavailable",
        });
      } catch (err) {
        if (!active) return;
        if (
          err instanceof ApplicationRepositoryError &&
          (err.code === "aborted" || err.code === "session_ended")
        ) {
          return;
        }
        setJobApplicationStatuses((previous) =>
          previous.scope === scope && previous.source === repository
            ? { ...previous, readState: "unavailable" }
            : { scope, source: repository, entries: {}, readState: "unavailable" }
        );
      }
    })();
    return () => {
      active = false;
      controller.abort();
    };
  }, [applicationRepository, applicationRefreshToken, isAuth, applicationStatusScope]);
  // CV-BUILDER-02B: structured CV profiles are session-only. The editor uses
  // a working draft; repository updates happen on explicit save.
  const cvProfileRepositoryRef = useRef<ReturnType<typeof createCvBuilderProfileRepository> | null>(null);
  if (!cvProfileRepositoryRef.current) {
    cvProfileRepositoryRef.current = createCvBuilderProfileRepository();
  }
  const [cvProfiles, setCvProfiles] = useState<CvBuilderProfileV1[]>(() =>
    cvProfileRepositoryRef.current?.list() ?? []
  );
  const [cvBuilderProfileId, setCvBuilderProfileId] = useState<string | null>(null);
  const [cvBuilderDraft, setCvBuilderDraft] = useState<CvBuilderDraftV1>(createEmptyCvBuilderDraft);
  const [cvBuilderTemplate, setCvBuilderTemplate] = useState<CvBuilderTemplate>("classic");
  const [cvBuilderOpen, setCvBuilderOpen] = useState(false);
  const [cvBuilderImportOpen, setCvBuilderImportOpen] = useState(false);
  const [cvBuilderDraftPromptOpen, setCvBuilderDraftPromptOpen] = useState(false);
  const [cvBuilderPendingName, setCvBuilderPendingName] = useState("");
  const [cvBuilderDirty, setCvBuilderDirty] = useState(false);
  const [cvBuilderSaved, setCvBuilderSaved] = useState(false);
  const [cvBuilderSaving, setCvBuilderSaving] = useState(false);
  const [cvBuilderImportReview, setCvBuilderImportReview] = useState<CvBuilderImportReviewSummary | null>(null);
  const [cvBuilderSaveError, setCvBuilderSaveError] = useState("");
  const cvBuilderHasContent = hasCvBuilderContent(cvBuilderDraft);

  useEffect(() => {
    if (sessionApplications.length === 0 && !cvBuilderHasContent && cvProfiles.length === 0) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isLogoutInProgress()) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [sessionApplications.length, cvBuilderHasContent, cvProfiles.length]);
  const [pendingLetterContext, setPendingLetterContext] = useState<{
    job: Job;
    prepare: string;
    context: LetterPreparationContext;
  } | null>(null);
  const [atsJob, setAtsJob] = useState<Job | null>(null);
  const [atsDescriptionOrigin, setAtsDescriptionOrigin] = useState<"original" | "reloaded" | "manual">("original");
  // CV-PROFILE-LISTS-01: Profil-Overlay pro CV (benannte Such-/ATS-Profile)
  const [profilesDocId, setProfilesDocId] = useState<string | null>(null);
  // Name fuer den ATS-Profil-Eintrag (Skills-Step bei Ziel ATS)
  const [atsProfileName, setAtsProfileName] = useState("");
  // CV-UPLOAD-UX-07: aktiv gewaehltes ATS-Profil (Liste des CVs) — wird bei
  // der per-Job-ATS-Analyse (AtsOverlay) als Profil verwendet.
  const [activeAtsEntryId, setActiveAtsEntryId] = useState<string | null>(null);
  const [cvProfileStoreVersion, setCvProfileStoreVersion] = useState(0);
  // CV-UPLOAD-UX-08: gewaehltes gespeichertes Suchprofil + Edit-Kontext
  // (prefill Name beim Edit-Sprung; gleicher Name ueberschreibt beim Speichern)
  const [selectedSavedSearchId, setSelectedSavedSearchId] = useState<string | null>(null);
  // DIRECT-SELECT-03: active durable RIS CV. It is independent from a session
  // CV/hash and is shown before any upload or processing.
  const [selectedDurableCvId, setSelectedDurableCvId] = useState<string | null>(null);
  const [editingSearchName, setEditingSearchName] = useState<string | null>(null);
  // Consent-Overlay (BUG-07): Benutzer kann das Overlay schließen, ohne die
  // Zustimmung zu erteilen. Der Consent bleibt dann ausstehend und kann über
  // "Einwilligung anzeigen" erneut geöffnet werden.
  const [consentDismissed, setConsentDismissed] = useState(false);
  const [navigationVersion, setNavigationVersion] = useState(0);
  const cvOperationRef = useRef<string | null>(null);
  // BUG-19: aktiven CV-Step fokussieren (Scroll-Handling siehe Effekt unten)
  const cvWorkflowRef = useRef<HTMLElement | null>(null);
  const [dataset, setDataset] = useState<JobDataset | null>(null);
  const [modelExhausted, setModelExhausted] = useState(false);
  const busyRef = useRef(false);
  const pendingProfileSearchRef = useRef<Profile | null>(null);
  const [pendingProfileSearchToken, setPendingProfileSearchToken] = useState(0);

  // Handoff callbacks are created when a tab is opened. The ref always reflects
  // the identity at the moment a return is written to the repository.
  const authTransitionKeyRef = useRef(authTransitionKey);
  authTransitionKeyRef.current = authTransitionKey;
  const [applicationStorageMode, setApplicationStorageMode] = useState<"session" | "remote">("session");
  // Remote application lists are server-authoritative. Re-read them when a
  // background tab becomes visible or another tab announces a change; never
  // use a cross-tab snapshot as an authorization source.
  useEffect(() => {
    if (applicationStorageMode !== "remote" || !isAuth) return;
    let frame: number | null = null;
    const refresh = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        setApplicationRefreshToken((value) => value + 1);
      });
    };
    const onVisibility = () => { if (document.visibilityState === "visible") refresh(); };
    window.addEventListener(CROSS_TAB_DATA_EVENT, refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      window.removeEventListener(CROSS_TAB_DATA_EVENT, refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [applicationStorageMode, isAuth]);

  const [cvStorageMode, setCvStorageMode] = useState<"session" | "persistent">("session");
  const cvStorageAutoSelectedRef = useRef(false);
  const [remoteCapability, setRemoteCapability] = useState<RisRemoteCapability | null>(null);
  // JM-PROFILE-LOADING-UX-01: manueller Retry der serverseitigen
  // Fähigkeits-Prüfung für den Bewerbungs-Speicher.
  const [applicationCapabilityRetryToken, setApplicationCapabilityRetryToken] = useState(0);
  const authRef = useRef(auth);
  authRef.current = auth;
  const remoteCapabilityRef = useRef(remoteCapability);
  remoteCapabilityRef.current = remoteCapability;
  // Remote persistence is opt-in and never activated silently. Guests,
  // unconfigured environments and identities without a confirmed server-side
  // capability always keep the session repository.
  const createApplicationRepositoryForAuth = () => {
    const hasRemoteCapability = isRemoteCapabilityForProfile(
      remoteCapabilityRef.current,
      authProfileKey
    );
    if (
      isRisRemoteStorageEnabled() &&
      isAuth &&
      authRef.current?.user?.access_token &&
      hasRemoteCapability
    ) {
      setApplicationStorageMode("remote");
      return createRemoteApplicationRepository(
        createRisApplicationRepository({
          enabled: true,
          getAccessToken: async () => authRef.current?.user?.access_token ?? null,
          getOwnerId: () => authRef.current?.user?.profile?.sub ?? null,
          writeAllowed: remoteCapabilityRef.current?.writeAllowed === true,
        })
      );
    }
    setApplicationStorageMode("session");
    return createSessionApplicationRepository();
  };

  // MAYS-SEARCH-PROFILE-MANUAL-01: unabhaengige manuelle Suchprofile.
  // In-Memory-Repository fuer die laufende Sitzung (kein localStorage, kein
  // Backend, kein CV-Bezug). Die Sitzung kann eine temporaere tab-lokale
  // Wiederherstellungskopie (max. 12h) im sessionStorage halten.
  const manualProfileStoreRef = useRef<ManualSearchProfileRepository | null>(null);
  if (!manualProfileStoreRef.current) {
    manualProfileStoreRef.current = createManualSearchProfileRepository();
  }
  const [manualProfiles, setManualProfiles] = useState<ManualSearchProfile[]>(() =>
    manualProfileStoreRef.current ? manualProfileStoreRef.current.list() : []
  );
  const profileRepositoriesRef = useRef<SessionProfileRepositories | null>(null);
  if (!profileRepositoriesRef.current && manualProfileStoreRef.current) {
    profileRepositoriesRef.current = createSessionProfileRepositories({
      manualRepository: manualProfileStoreRef.current,
    });
  }
  const migrationMockEnabled =
    String(import.meta.env.VITE_RIS_APPLICATION_MIGRATION_MOCK ?? "").toLowerCase() === "true";
  const applicationMigration = useMemo(() => {
    if (!migrationMockEnabled || !isAuth || !authRef.current?.user?.access_token) return null;
    const port = createRisApplicationRepository({
      enabled: true,
      getAccessToken: async () => authRef.current?.user?.access_token ?? null,
      getOwnerId: () => authRef.current?.user?.profile?.sub ?? null,
    });
    return createApplicationMigration({
      sessionRepository: {
        get: async (localId) =>
          sessionApplicationsRef.current.find((application) => application.localId === localId) ?? null,
      },
      remotePort: port,
      storageConsent: async () => true,
      consentSource: "simulated",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [migrationMockEnabled, isAuth, authProfileKey]);
  const identityVerified = isVerifiedAuthProfileKey(authProfileKey);
  const cvStorageAccessToken = auth.user?.access_token ?? "";
  const cvStorageEnabled = isRisCvStorageEnabled() && identityVerified;
  const persistentCvStorage = usePersistentCvStorage(cvStorageAccessToken, cvStorageEnabled, {
    onConsentWithdrawn: () => consentWithdrawnHandlersRef.current.cv(),
  });
  const pdfRisStorage = useCvBuilderPdfRisStorage(
    persistentCvStorage,
    identityVerified,
    authProfileKey
  );
  const searchProfileStorageEnabled = isRisSearchProfileStorageEnabled() && identityVerified;
  const persistentSearchProfiles = usePersistentSearchProfiles(
    cvStorageAccessToken,
    searchProfileStorageEnabled,
    { onConsentWithdrawn: () => consentWithdrawnHandlersRef.current.search() }
  );
  cvConsentStatusRef.current = persistentCvStorage.consent?.consent?.status ?? null;
  searchConsentStatusRef.current = persistentSearchProfiles.consent?.consent?.status ?? null;
  // JM-PROFILE-LOADING-UX-01: serverseitiger Einwilligungs-Status für den
  // Bewerbungs-Speicher — läuft parallel zu den bestehenden Abfragen und wird
  // nie geraten (Fehler = "unbekannt", nie "nicht eingewilligt").
  const applicationConsentLiveEnabled =
    import.meta.env.VITE_RIS_CONSENT_UI_ENABLED === "true" && identityVerified && isAuth;
  const applicationConsentLive = useRisConsentLive(
    cvStorageAccessToken,
    applicationConsentLiveEnabled
  );
  // Gezieltes erneutes Laden nur der betroffenen Bereiche der Statusübersicht.
  const handleRetryProfileStatus = (row: ProfileStatusRowId) => {
    if (row === "cvs" || row === "privacy") {
      void persistentCvStorage.refresh();
    }
    if (row === "privacy") {
      void persistentSearchProfiles.refresh();
      applicationConsentLive.reload();
    }
    if (row === "applications") {
      applicationConsentLive.reload();
      setApplicationCapabilityRetryToken((value) => value + 1);
    }
  };
  const effectiveManualProfiles = persistentSearchProfiles.persistentView
    ? persistentSearchProfiles.manualProfiles
    : manualProfiles;

  // If the operator has already granted the separate CV storage consent, show
  // the durable CV list automatically after login. The user can still switch
  // back to session mode; the automatic selection happens only once per
  // authenticated identity.
  useEffect(() => {
    if (!cvStorageEnabled) {
      cvStorageAutoSelectedRef.current = false;
      return;
    }
    if (cvStorageAutoSelectedRef.current) return;
    if (persistentCvStorage.consent?.consent?.status === "GRANTED") {
      setCvStorageMode("persistent");
      cvStorageAutoSelectedRef.current = true;
    }
  }, [cvStorageEnabled, persistentCvStorage.consent?.consent?.status]);
  const previousAuthProfileKeyRef = useRef<string | null | undefined>(undefined);
  // JM-HR-WORKSPACE-SETTINGS-01: lokaler Arbeitsbereichs-Modus als reine
  // UI-Präferenz pro Tab. CAREER ist der Standard; es gibt keine Speicherung
  // (kein localStorage/sessionStorage/Cookie/DB/Remote) und keine Wirkung auf
  // Login, Rolle, Berechtigung oder Mandant. Beim Schließen des Tabs fällt
  // der Zustand automatisch wieder auf CAREER zurück.
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("CAREER");
  // JM-PROFILE-UI-HARDENING-05: async operations capture this epoch and must not
  // apply late results after a user switch/logout.
  const sessionEpochRef = useRef(0);
  // JM-PROFILE-LOADING-UX-01: Identität, der die angezeigten Statusdaten
  // gehören. Solange die Aufräumwirkung nach einem Kontowechsel noch greift,
  // behandelt die Ableitung veraltete Signale als Ladezustand statt als Daten
  // des neuen Kontos zu zeigen.
  const profileStatusOwnerRef = useRef<string | null>(null);
  const createFreshProfileStores = () => {
    const manualStore = createManualSearchProfileRepository();
    manualProfileStoreRef.current = manualStore;
    profileRepositoriesRef.current = createSessionProfileRepositories({
      manualRepository: manualStore,
    });
  };
  useEffect(() => {
    const previous = previousAuthProfileKeyRef.current;
    if (previous !== undefined && previous !== authTransitionKey) {
      // JM-MOBILE-SESSION-CONTINUITY-01: tab-local recovery belongs strictly to
      // one identity. The initial OIDC loading -> resolved transition is a
      // bootstrap (restore the resolved identity's own record in the restore
      // effect); every later identity change and logout drops all recovery.
      // F5: an unverified -> verified transition is verification completion,
      // not an identity switch, and re-arms the bootstrap restore.
      const wasUnverified =
        previous !== null && !isVerifiedAuthProfileKey(previous);
      const isBootstrapTransition =
        !recoveryBootstrapDoneRef.current &&
        (wasUnverified
          ? isVerifiedAuthProfileKey(authProfileKey)
          : initialAuthLoadingRef.current);
      recoverySkipPersistRef.current = true;
      recoveryStateOwnerRef.current = authProfileKey;
      if (authProfileKey === UNVERIFIED_AUTH_KEY) {
        recoveryBootstrapDoneRef.current = false;
        clearSessionRecovery();
      } else if (isBootstrapTransition) {
        clearOtherSessionRecoveries(authProfileKey);
      } else {
        clearSessionRecovery();
      }
      sessionEpochRef.current += 1;
      // A handoff from the previous identity can never return into the new one.
      invalidateWorkspaceHandoffs();
      // Invalidate every repository instance created for the previous identity
      // so a late operation cannot write into the new session.
      beginNewProfileSession();
      createFreshProfileStores();
      cvOperationRef.current = null;
      setManualProfiles([]);
      setProfile({ ...INITIAL_MANUAL_PROFILE });
      // Temporary CV/profile data belongs to the previous identity. Clear the
      // in-memory CV hash buckets and every active selection reference.
      resetCvProfileLists();
      setCvState(createInitialCvState());
      setSelectedDurableCvId(null);
      setSelectedSavedSearchId(null);
      setActiveAtsEntryId(null);
      setProfilesDocId(null);
      setAtsProfileName("");
      setConsentDismissed(false);
      setLetterJob(null);
      setPendingLetterContext(null);
      setApplicationHandoff(null);
      if (pendingLetterHandoffRef.current) {
        const pending = pendingLetterHandoffRef.current;
        pendingLetterHandoffRef.current = null;
        pending.reject(new ApplicationRepositoryError("Session ended", "session_ended"));
      }
      applicationRepository.invalidate();
      beginNewApplicationSession();
      beginNewManualJobSession();
      setSessionApplications([]);
      setCvStorageMode("session");
      setProfileStorageChoice("session");
      setDurableSearchProfileId(null);
      setDurableSearchProfiles([]);
      setDurableSearchProfilesError(null);
      setDurableParentSearchProfileId("");
      setPersistentProfilesFocusCvId(null);
      profileStorageChoiceTouchedRef.current = false;
      profileSaveOperationRef.current = null;
      setProfileSaveBusy(false);
      cvStorageAutoSelectedRef.current = false;
      setApplicationRepository(createApplicationRepositoryForAuth());
      setApplicationRefreshToken(0);
      setApplicationNavigation(null);
      setApplicationOpenRequest(null);
      lastAdoptedApplicationIdRef.current = null;
      beginNewCvBuilderSession();
      cvProfileRepositoryRef.current?.invalidate();
      cvProfileRepositoryRef.current = createCvBuilderProfileRepository();
      setCvProfiles([]);
      setCvBuilderProfileId(null);
      setCvBuilderDraft(createEmptyCvBuilderDraft());
      setCvBuilderTemplate("classic");
      setCvBuilderOpen(false);
      setCvBuilderImportOpen(false);
      setCvBuilderPendingName("");
      setCvBuilderDirty(false);
      setCvBuilderSaved(false);
      setCvBuilderSaving(false);
      setCvBuilderSaveError("");
      setStatus(null);
      setAtsJob(null);
      setAtsDescriptionOrigin("original");
      setDataset(null);
      setMatches([]);
      setFoundJobs([]);
      setWatchlist([]);
      setPhase("idle");
      // JM-HR-WORKSPACE-SETTINGS-01: der Arbeitsbereichs-Modus gehört zur
      // Identität dieser Sitzung. Kontowechsel/Logout kehren ohne das
      // bestehende Reset anzutasten zum sicheren Standard CAREER zurück.
      setWorkspaceMode("CAREER");
    }
    previousAuthProfileKeyRef.current = authTransitionKey;
    // JM-PROFILE-LOADING-UX-01: Statusdaten gehören erst ab hier zum neuen Konto.
    profileStatusOwnerRef.current = authTransitionKey;
  }, [authProfileKey, authTransitionKey]);

  // JM-MOBILE-SESSION-CONTINUITY-01: restore approved derived session data
  // from this tab's sessionStorage once identity AND any required server
  // consent state are resolved. Restore must never bypass consent
  // revalidation: while a consent fetch is pending nothing is applied; a
  // withdrawn or unknown/failed consent prunes the matching slice fail-safe.
  // Never reads cross-tab payloads; corrupt/expired/foreign records are
  // discarded by the recovery module.
  useEffect(() => {
    if (recoveryBootstrapDoneRef.current) return;
    if (authIsLoading) return;
    if (authProfileKey === UNVERIFIED_AUTH_KEY) {
      // F5: do not mark the bootstrap done while identity is unverified; a
      // later verification in the same tab must still revalidate consent and
      // restore. Nothing is persisted while unverified (persist effect guard).
      clearSessionRecovery();
      recoveryStateOwnerRef.current = authProfileKey;
      return;
    }
    const cvConsentRequired = cvStorageEnabled;
    const searchConsentRequired = searchProfileStorageEnabled;
    if (cvConsentRequired && persistentCvStorage.consentSettled !== true) return;
    if (searchConsentRequired && persistentSearchProfiles.consentSettled !== true) return;
    recoveryBootstrapDoneRef.current = true;
    clearOtherSessionRecoveries(authProfileKey);
    // Consent revalidation fail-safe: withdrawn, not-granted or unknown/failed
    // consent removes the matching recovery slice before anything is restored.
    // NOT_GRANTED means "consent required and absent" (see consentStatus.ts).
    if (cvConsentRequired) {
      const status = persistentCvStorage.consent?.consent?.status ?? null;
      if (status === "WITHDRAWN" || status === "NOT_GRANTED" || status === null) {
        clearSessionRecoveryForPurpose("cv-storage");
      }
    }
    if (searchConsentRequired) {
      const status = persistentSearchProfiles.consent?.consent?.status ?? null;
      if (status === "WITHDRAWN" || status === "NOT_GRANTED" || status === null) {
        clearSessionRecoveryForPurpose("search-profile-storage");
      }
    }
    recoveryStateOwnerRef.current = authProfileKey;
    const record = readSessionRecovery(authProfileKey, Date.now());
    if (!record) return;
    const now = Date.now();
    const searchIds = new Set<string>();
    const atsIds = new Set<string>();
    for (const [hash, bucket] of Object.entries(record.data.cvBuckets)) {
      const expiresAt = Math.min(bucket.expiresAt, record.expiresAt);
      if (expiresAt <= now) continue;
      restoreCvProfileBucket(
        hash,
        { searchProfiles: bucket.searchProfiles, atsProfiles: bucket.atsProfiles },
        expiresAt,
        now
      );
      for (const entry of bucket.searchProfiles) searchIds.add(entry.id);
      for (const entry of bucket.atsProfiles) atsIds.add(entry.id);
    }
    const store = manualProfileStoreRef.current;
    if (store) {
      for (const saved of record.data.manualProfiles) store.save(saved);
      profileRepositoriesRef.current = createSessionProfileRepositories({
        manualRepository: store,
      });
      setManualProfiles(store.list());
    }
    setProfile(
      record.data.selectedProfile
        ? cloneSearchProfile(record.data.selectedProfile) ?? { ...INITIAL_MANUAL_PROFILE }
        : { ...INITIAL_MANUAL_PROFILE }
    );
    setCvState(createInitialCvState(record.data));
    setWatchlist(decodeWatchlist(record.data.watchlist));
    // Only restore selection IDs that exist in the restored, unexpired lists.
    setSelectedSavedSearchId(
      record.data.selectedSavedSearchId && searchIds.has(record.data.selectedSavedSearchId)
        ? record.data.selectedSavedSearchId
        : null
    );
    setActiveAtsEntryId(
      record.data.activeAtsEntryId && atsIds.has(record.data.activeAtsEntryId)
        ? record.data.activeAtsEntryId
        : null
    );
    setCvProfileStoreVersion((version) => version + 1);
    // Skip the persistence effect for this commit: it still sees the empty
    // pre-restore state. The next render writes back the restored state while
    // preserving the original absolute createdAt/expiresAt.
    recoverySkipPersistRef.current = true;
  }, [
    authIsLoading,
    authProfileKey,
    cvStorageEnabled,
    searchProfileStorageEnabled,
    persistentCvStorage.consentSettled,
    persistentCvStorage.consent?.consent?.status,
    persistentSearchProfiles.consentSettled,
    persistentSearchProfiles.consent?.consent?.status,
  ]);

  useEffect(
    () => subscribeCvProfileStore(() => setCvProfileStoreVersion((version) => version + 1)),
    []
  );

  // Opt-in remote preview: the public flag only enables the capability probe.
  // The BFF decides via auth + its server-side test allowlist; the browser keeps no
  // issuer/sub allowlist. Guests, logged-out users and failed probes stay in
  // session mode.
  useEffect(() => {
    if (!isRisRemoteStorageEnabled()) {
      setRemoteCapability(null);
      return;
    }
    const token = authRef.current?.user?.access_token ?? "";
    if (!isAuth || !token || !authProfileKey || !isVerifiedAuthProfileKey(authProfileKey)) {
      setRemoteCapability(null);
      return;
    }
    const key = authProfileKey;
    let active = true;
    // JM-PROFILE-LOADING-UX-01: Jeder erneute Lauf startet bei "unbekannt",
    // damit die Statuszeile einen echten Ladezustand zeigt und nie ein
    // Ergebnis eines anderen Kontos oder eines älteren Laufs behält.
    setRemoteCapability(null);
    checkRisRemoteApplicationAccessState(token).then((access) => {
      if (!active) return;
      setRemoteCapability({ key, allowed: access.allowed, writeAllowed: access.writeAllowed });
    });
    return () => { active = false; };
  }, [isAuth, authProfileKey, applicationCapabilityRetryToken, applicationConsentLive.status]);

  // Switch to RIS only after the capability was confirmed for this identity.
  // A failed or still-pending probe keeps the existing session repository, so
  // session applications are never transferred automatically.
  useEffect(() => {
    if (!isRisRemoteStorageEnabled()) return;
    if (!isRemoteCapabilityForProfile(remoteCapability, authProfileKey)) return;
    const next = createApplicationRepositoryForAuth();
    setApplicationRepository((previous) => {
      previous.invalidate();
      return next;
    });
    setApplicationRefreshToken((value) => value + 1);
    return () => next.invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteCapability, isAuth, authProfileKey]);

  // CV Processing State (Phases 6.1/6.2/6.3/6.4/6.5/6.6/6.7/6.8/6.9)
  const [cvState, setCvState] = useState<CvProcessingState>(createInitialCvState);
  // JM-RIS-CV-DERIVED-PROFILE-STORAGE-01: session-only choice and parent state.
  const [profileStorageChoice, setProfileStorageChoice] = useState<ProfileStorageChoiceValue>("session");
  const [durableSearchProfileId, setDurableSearchProfileId] = useState<string | null>(null);
  const [durableSearchProfiles, setDurableSearchProfiles] = useState<CVSearchProfileV1[]>([]);
  const [durableSearchProfilesLoading, setDurableSearchProfilesLoading] = useState(false);
  const [durableSearchProfilesError, setDurableSearchProfilesError] = useState<string | null>(null);
  const [durableParentSearchProfileId, setDurableParentSearchProfileId] = useState("");
  const [durableProfilesReloadToken, setDurableProfilesReloadToken] = useState(0);
  const [persistentProfilesFocusCvId, setPersistentProfilesFocusCvId] = useState<string | null>(null);
  const [persistentProfilesVersion, setPersistentProfilesVersion] = useState(0);
  const [profileSaveBusy, setProfileSaveBusy] = useState(false);
  const profileSaveOperationRef = useRef<object | null>(null);
  const profileStorageChoiceTouchedRef = useRef(false);

  // JM-MOBILE-SESSION-CONTINUITY-01: persist the approved derived session
  // fields into tab-local sessionStorage only. Raw PDF/File, extracted CV
  // text, letterText and tokens are never part of this object.
  useEffect(() => {
    if (authIsLoading) return;
    if (!recoveryBootstrapDoneRef.current) return;
    if (recoverySkipPersistRef.current) {
      recoverySkipPersistRef.current = false;
      return;
    }
    if (recoveryStateOwnerRef.current !== authProfileKey) return;
    if (authProfileKey === UNVERIFIED_AUTH_KEY) return;
    const now = Date.now();
    const snapshot = snapshotCvProfileBuckets(now);
    const cvBuckets: SessionRecoveryDataV1["cvBuckets"] = {};
    for (const [hash, bucket] of Object.entries(snapshot)) {
      cvBuckets[hash] = {
        expiresAt: bucket.expiresAt,
        searchProfiles: bucket.searchProfiles.map((entry) => ({
          id: entry.id,
          name: entry.name,
          savedAt: entry.savedAt,
          profile: cloneSearchProfile(entry.profile) ?? { ...INITIAL_MANUAL_PROFILE },
          ...(entry.description === undefined ? {} : { description: entry.description }),
          ...(entry.origin === "session" ? { origin: "session" as const } : {}),
        })),
        atsProfiles: bucket.atsProfiles.map((entry) => ({
          id: entry.id,
          name: entry.name,
          savedAt: entry.savedAt,
          targetRoles: [...entry.targetRoles],
          skills: [...entry.skills],
          ...(entry.searchProfileId === undefined
            ? {}
            : { searchProfileId: entry.searchProfileId }),
          ...(entry.criteria
            ? {
                criteria: {
                  schemaVersion: entry.criteria.schemaVersion,
                  ...(entry.criteria.requiredSkills === undefined
                    ? {}
                    : { requiredSkills: [...entry.criteria.requiredSkills] }),
                  ...(entry.criteria.preferredSkills === undefined
                    ? {}
                    : { preferredSkills: [...entry.criteria.preferredSkills] }),
                  ...(entry.criteria.excludedTerms === undefined
                    ? {}
                    : { excludedTerms: [...entry.criteria.excludedTerms] }),
                },
              }
            : {}),
          ...(entry.origin === "session" ? { origin: "session" as const } : {}),
        })),
      };
    }
    const data: SessionRecoveryDataV1 = {
      documents: cvState.documents.map((doc) => ({
        id: doc.id,
        name: doc.name,
        size: doc.size,
        selected: doc.selected,
        ...(typeof doc.hash === "string" && doc.hash.length > 0 ? { hash: doc.hash } : {}),
        ...(typeof doc.processedAt === "number" ? { processedAt: doc.processedAt } : {}),
        ...(doc.risCvId ? { risCvId: doc.risCvId } : {}),
        ...(doc.skills && doc.skills.length > 0 ? { skills: [...doc.skills] } : {}),
      })),
      selectedDocumentIds: [...cvState.selectedDocumentIds],
      consentGiven: cvState.consentGiven,
      anonymizationMode: cvState.anonymizationMode,
      processingGoal: cvState.processingGoal,
      selectedSkills: [...cvState.selectedSkills],
      suggestedProfile: cvState.suggestedProfile
        ? {
            skills: [...cvState.suggestedProfile.skills],
            experienceLevel: cvState.suggestedProfile.experienceLevel,
            targetRoles: [...cvState.suggestedProfile.targetRoles],
            location: cvState.suggestedProfile.location,
          }
        : null,
      cvProfile: cloneSearchProfile(cvState.cvProfile),
      selectedProfile: cloneSearchProfile(profile),
      selectedSavedSearchId,
      activeAtsEntryId,
      cvBuckets,
      manualProfiles: manualProfiles.map((entry) => ({
        ...entry,
        searchConfig: cloneSearchProfile(entry.searchConfig) ?? { ...INITIAL_MANUAL_PROFILE },
        matchingPreferences: {
          requiredSkills: [...entry.matchingPreferences.requiredSkills],
          preferredSkills: [...entry.matchingPreferences.preferredSkills],
          excludedTerms: [...entry.matchingPreferences.excludedTerms],
        },
      })),
      ...(watchlist.length > 0 ? { watchlist: encodeWatchlist(watchlist) } : {}),
    };
    saveSessionRecovery(authProfileKey, data, now);
  }, [
    authIsLoading,
    authProfileKey,
    cvState.documents,
    cvState.selectedDocumentIds,
    cvState.consentGiven,
    cvState.anonymizationMode,
    cvState.processingGoal,
    cvState.selectedSkills,
    cvState.suggestedProfile,
    cvState.cvProfile,
    profile,
    selectedSavedSearchId,
    activeAtsEntryId,
    manualProfiles,
    cvProfileStoreVersion,
    watchlist,
  ]);

  // F6: the one-commit restore skip must never leak into a later render where
  // the persistence effect did not run (e.g. restore triggered by consent
  // settlement, which is not a persistence dependency). Clear it after every
  // commit so the next legitimate state change is always persisted.
  useEffect(() => {
    recoverySkipPersistRef.current = false;
  });

  const selectedCvDocumentId = cvState.selectedDocumentIds[0] ?? null;
  const activeCvDocument = selectedCvDocumentId
    ? cvState.documents.find((document) => document.id === selectedCvDocumentId) ?? null
    : cvState.documents[0] ?? null;
  const profileStorageReason = profileStorageUnavailableReason(
    activeCvDocument?.risCvId,
    persistentSearchProfiles.active
  );
  const profileStorageAvailable = profileStorageReason === null;
  // Hydration-01: preload durable CV/ATS profiles after login (consent-gated)
  // so the existing CV dropdowns can show them without a second manager. This
  // only performs list reads; it never creates profiles or starts a search.
  const cvProfileHydration = useCvProfileHydration(
    [
      ...persistentCvStorage.documents
        .filter((document) => document.processingStatus === "ready")
        .map((document) => document.cvId),
      ...(activeCvDocument?.risCvId ? [activeCvDocument.risCvId] : []),
    ],
    persistentSearchProfiles,
    authProfileKey,
    persistentProfilesVersion
  );

  useEffect(() => {
    if (!selectedDurableCvId) return;
    const exists = persistentCvStorage.documents.some(
      (document) => document.cvId === selectedDurableCvId
    );
    if (!persistentSearchProfiles.active || !exists) {
      setSelectedDurableCvId(null);
      setSelectedSavedSearchId(null);
      setActiveAtsEntryId(null);
    }
  }, [
    selectedDurableCvId,
    persistentCvStorage.documents,
    persistentSearchProfiles.active,
  ]);

  useEffect(() => {
    setProfileStorageChoice("session");
    setDurableSearchProfileId(null);
    setDurableSearchProfiles([]);
    setDurableSearchProfilesError(null);
    setDurableParentSearchProfileId("");
    setPersistentProfilesFocusCvId(null);
    profileStorageChoiceTouchedRef.current = false;
    profileSaveOperationRef.current = null;
    setProfileSaveBusy(false);
  }, [selectedCvDocumentId]);

  useEffect(() => {
    if (cvState.step !== "profile-ready" || profileStorageChoiceTouchedRef.current) return;
    setProfileStorageChoice(defaultProfileStorageChoice(
      activeCvDocument?.risCvId,
      persistentSearchProfiles.active
    ));
  }, [activeCvDocument?.risCvId, cvState.step, persistentSearchProfiles.active]);

  const handleProfileStorageChoiceChange = (value: ProfileStorageChoiceValue) => {
    profileStorageChoiceTouchedRef.current = true;
    setProfileStorageChoice(value);
  };


  useEffect(() => {
    if (cvState.step !== "skill-selection" || cvState.processingGoal !== "ats" ||
        profileStorageChoice !== "persistent") return;
    const cvId = activeCvDocument?.risCvId;
    if (!cvId || !persistentSearchProfiles.active) {
      setDurableSearchProfiles([]);
      setDurableParentSearchProfileId("");
      return;
    }
    const epoch = sessionEpochRef.current;
    let cancelled = false;
    setDurableSearchProfilesLoading(true);
    setDurableSearchProfilesError(null);
    void persistentSearchProfiles.listCv(cvId).then((items) => {
      if (cancelled || sessionEpochRef.current !== epoch) return;
      setDurableSearchProfiles(items);
      setDurableParentSearchProfileId((current) => {
        if (current && items.some((item) => item.searchProfileId === current)) return current;
        if (durableSearchProfileId && items.some((item) => item.searchProfileId === durableSearchProfileId)) {
          return durableSearchProfileId;
        }
        return items[0]?.searchProfileId ?? "";
      });
    }).catch((error) => {
      if (cancelled || sessionEpochRef.current !== epoch) return;
      setDurableSearchProfiles([]);
      setDurableParentSearchProfileId("");
      setDurableSearchProfilesError(
        error instanceof Error && error.message ? error.message : t("cv.atsParentLoadError")
      );
    }).finally(() => {
      if (!cancelled && sessionEpochRef.current === epoch) setDurableSearchProfilesLoading(false);
    });
    return () => { cancelled = true; };
  }, [activeCvDocument?.risCvId, cvState.processingGoal, cvState.step, durableProfilesReloadToken, durableSearchProfileId, persistentSearchProfiles.active, persistentSearchProfiles.listCv, profileStorageChoice, t]);
  // JM-PROFILE-CAPACITY-02-LIMIT: inline feedback on the profile-ready step.
  const [cvProfileSaveError, setCvProfileSaveError] = useState<string | null>(null);

  useEffect(() => {
    const handlePopState = () => setNavigationVersion((version) => version + 1);
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // JM-MARKETING-01A: never leave the landing-page canonical on an application route.
  useEffect(() => {
    applyRouteSeoHead(window.location.pathname);
  }, [navigationVersion]);

  const navigateInApp = (href: string) => {
    if (window.location.pathname + window.location.search === href) return;
    window.history.pushState({}, "", href);
    setNavigationVersion((version) => version + 1);
    window.scrollTo(0, 0);
  };

  const {
    state: modelsState,
    models,
    defaultModel,
    fallbackModel,
    recommendedModel,
  } = useAvailableModels();
  const [selectedModel, setSelectedModel] = useState<string | null>(null);

  const effectiveModel =
    modelsState === "ready"
      ? selectedModel && models.some((m) => m.id === selectedModel)
        ? selectedModel
        : models.some((m) => m.id === defaultModel)
          ? defaultModel
          : fallbackModel && models.some((m) => m.id === fallbackModel)
            ? fallbackModel
            : (models[0]?.id ?? null)
      : selectedModel;

  useEffect(() => {
    // JM-PRIVACY-CONSENT-CENTER-01: deep links into the consent center must
    // survive the auth transition; only unrelated hashes are cleared.
    if (window.location.hash && !privacySectionFromHash()) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    // CV-PROFILE-LISTS-02 (Privacy): Altlasten der v1-Listen im localStorage
    // einmalig entfernen — die Listen leben jetzt nur im Session-Speicher.
    purgeLegacyCvListsFromLocalStorage();
  }, []);

  // BUG-19: Kein manueller Scroll zwischen CV-Steps. Auf Desktop/Tablet liegt
  // der Workflow in einem fixed Overlay (Fokus genügt); mobil wird die
  // Inline-Card automatisch in den sichtbaren Bereich gescrollt.
  // CV-UPLOAD-UX-02: Overlay gilt jetzt auf allen Viewports — Fokus genügt.
  useEffect(() => {
    if (cvState.step === "idle") return;
    const el = cvWorkflowRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
  }, [cvState.step]);

  const profilesEqual = (a: Profile, b: Profile) =>
    a.skills === b.skills &&
    arraysEqual(a.targetRoles, b.targetRoles) &&
    a.city === b.city &&
    a.radiusKm === b.radiusKm &&
    arraysEqual(a.workModes, b.workModes) &&
    arraysEqual(a.employmentTypes, b.employmentTypes);

  const modelLabel = (id: string | null | undefined): string => {
    if (!id) return t("model.none");
    return modelDisplayName(models.find((m) => m.id === id) ?? null) || id;
  };

  const describeError = (err: unknown): string =>
    isFreeQuotaExceeded(err)
      ? t("model.quotaExceeded")
      : isModelUnavailable(err)
        ? t("model.unavailable")
        : (err as Error).message || t("status.genericError");

  const performMatch = async (nextDataset: JobDataset, model: string | null, isExplicitMatch = false) => {
    const requestEpoch = sessionEpochRef.current;
    setStatus(null);
    if (!isExplicitMatch) {
      setPhase("scoring");
    } else if (phase !== "matching") {
      setPhase("matching");
    }
    try {
      const { data: matchResult, usedFallback, attempts } = await withModelFallback({
        initialModel: model,
        availableModels: models.map((m) => m.id),
        recommendedModel,
        request: (m, attempt) =>
          fetchMatches(nextDataset.profile, nextDataset.jobs, m, attempt, lang),
      });

      if (sessionEpochRef.current !== requestEpoch) return;

      // The old displayed results stay visible until the new search is complete.
      // Only now do we replace them (even for the zero-evaluation case).
      setFoundJobs(nextDataset.jobs);
      setMatches(matchResult.matches);
      setModelExhausted(false);

      if (matchResult.matches.length) {
        const found = t("status.found", {
          count: nextDataset.jobs.length,
          evaluated: matchResult.meta?.evaluated ?? matchResult.matches.length,
        });
        const message = usedFallback
          ? `${found} ${t("model.fallbackSuccess", {
              failed: modelLabel(attempts.filter((a) => !a.ok).at(-1)?.model ?? null),
              used: modelLabel(attempts.find((a) => a.ok)?.model ?? null),
            })}`
          : found;
        setStatus({ type: "info", message });
      } else {
        setStatus({
          type: "warn",
          message: matchResult.meta?.note || t("status.noMatches"),
        });
      }
    } catch (err) {
      if (sessionEpochRef.current !== requestEpoch) return;
      if (isModelUnavailable(err)) {
        setModelExhausted(true);
        setStatus({ type: "error", message: t("model.fallbackExhausted") });
      } else {
        setModelExhausted(false);
        setStatus({ type: "error", message: describeError(err) });
      }
    } finally {
      if (sessionEpochRef.current === requestEpoch) setPhase("idle");
    }
  };

  const runSearch = async (submitted: Profile) => {
    if (busyRef.current) return;
    const requestEpoch = sessionEpochRef.current;
    busyRef.current = true;
    setProfile(submitted);
    setStatus(null);
    setModelExhausted(false);
    setDataset(null);
    setFoundJobs([]);
    setMatches([]);

    const hasTargetRoles = Array.isArray(submitted.targetRoles) && submitted.targetRoles.length > 0;
    if (!submitted.skills && !hasTargetRoles) {
      setStatus({ type: "error", message: t("status.noSkills") });
      busyRef.current = false;
      return;
    }

    setWatchlistCollapseSignal((value) => value + 1);
    setPhase("searching");
    try {
      const board = await fetchJobs(submitted);
      if (sessionEpochRef.current !== requestEpoch) return;

      if (!board.jobs.length) {
        const query = submitted.skills || (Array.isArray(submitted.targetRoles) ? submitted.targetRoles.join(", ") : submitted.targetRoles || "");
        setStatus({
          type: "warn",
          message: submitted.city
            ? t("status.noJobsCity", { q: query, city: submitted.city })
            : t("status.noJobs", { q: query }),
        });
        return;
      }

      const nextDataset: JobDataset = { jobs: board.jobs, profile: submitted };
      setDataset(nextDataset);
      setFoundJobs(board.jobs);
    } catch (err) {
      if (sessionEpochRef.current === requestEpoch) {
        setStatus({ type: "error", message: describeError(err) });
      }
    } finally {
      busyRef.current = false;
      if (sessionEpochRef.current === requestEpoch) setPhase("idle");
    }
  };

  const runCvSearch = async (submittedOverride?: Profile) => {
    if (busyRef.current) return;
    const requestEpoch = sessionEpochRef.current;
    busyRef.current = true;
    // cvProfile aus dem State — oder direkt uebergeben (Listener-Aufrufe duerfen
    // nicht auf einen veralteten State-Closure zeigen)
    const submitted = submittedOverride ?? cvState.cvProfile;
    const hasTargetRoles = Array.isArray(submitted?.targetRoles) && submitted.targetRoles.length > 0;
    if (!submitted || (!submitted.skills && !hasTargetRoles)) {
      setStatus({ type: "error", message: t("status.noSkills") });
      busyRef.current = false;
      return;
    }

    setStatus(null);
    setModelExhausted(false);
    setDataset(null);
    setFoundJobs([]);
    setMatches([]);

    setWatchlistCollapseSignal((value) => value + 1);
    setPhase("searching");
    try {
      const board = await fetchJobs(submitted);
      if (sessionEpochRef.current !== requestEpoch) return;

      if (!board.jobs.length) {
        const query = submitted.skills || (Array.isArray(submitted.targetRoles) ? submitted.targetRoles.join(", ") : submitted.targetRoles || "");
        setStatus({
          type: "warn",
          message: submitted.city
            ? t("status.noJobsCity", { q: query, city: submitted.city })
            : t("status.noJobs", { q: query }),
        });
        return;
      }

      const nextDataset: JobDataset = { jobs: board.jobs, profile: submitted };
      setDataset(nextDataset);
      setFoundJobs(board.jobs);
    } catch (err) {
      if (sessionEpochRef.current === requestEpoch) {
        console.error("[runCvSearch] error:", err);
        setStatus({ type: "error", message: describeError(err) });
      }
    } finally {
      busyRef.current = false;
      if (sessionEpochRef.current === requestEpoch) setPhase("idle");
    }
  };

  const handleMatchWithAI = async () => {
    if (busyRef.current || !dataset) return;
    busyRef.current = true;
    setStatus(null);
    setModelExhausted(false);
    setPhase("matching");
    try {
      await performMatch(dataset, effectiveModel, true);
    } finally {
      busyRef.current = false;
      setPhase("idle");
    }
  };

  const handleProfileChange = (next: Profile) => {
    setProfile(next);
    if (dataset && !profilesEqual(next, dataset.profile)) {
      setDataset(null);
      setModelExhausted(false);
    }
  };

  const handleModelChange = (model: string) => {
    if (busyRef.current) return;
    setSelectedModel(model);
    setModelExhausted(false);
    // A previous model failure belongs to the old selection. Keep the user on
    // the model step and clear the error before another explicit attempt.
    setCvState((prev) =>
      prev.step === "model-selection" && prev.errorBackStep === "model-selection"
        ? { ...prev, error: null, errorBackStep: null }
        : prev
    );
  };

  // CV Processing Handlers (Phases 6.1/6.2)
  const generateDocumentId = () => `cv-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  function normalizeText(text: string): string {
    return text.replace(/\s+/g, " ").trim();
  }

  async function sha256Hex(text: string): Promise<string | null> {
    try {
      if (!crypto?.subtle) return null;
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
    } catch {
      return null;
    }
  }

  // CV-UPLOAD-UX-01: Quick-Upload (Pfad A) startet direkt den CV-Workflow
  // (Pfad B) im Overlay — Einwilligung, Modellwahl, Anonymisierung und
  // Profil-Erstellung laufen dort einheitlich (kein Inline-Consent in der
  // Suchmaske mehr; der Dateiname ueberlappte den Consent-Rahmen).
  // Beim Schliessen/Abbrechen des Consents bleibt das Dokument in der Liste
  // unter der Suchmaske erhalten (consentDismissed -> Inline-Karte).
  const handleCvUploadStart = (file: File, options?: { risCvId?: string }) => {
    // Defense-in-depth: auch der Quick-Upload akzeptiert keine leeren Dateien.
    const rejection = validateCvFile(file);
    if (rejection) {
      setStatus({
        type: "error",
        message: t(rejection === "empty" ? "cv.emptyFile" : rejection === "too-large" ? "cv.tooLarge" : "cv.notPdf"),
      });
      return null;
    }
    cvOperationRef.current = null;
    setSelectedDurableCvId(null);
    setSelectedSavedSearchId(null);
    setActiveAtsEntryId(null);
    const doc: CvDocument = {
      id: generateDocumentId(),
      name: file.name,
      size: file.size,
      selected: true,
      file,
      ...(options?.risCvId ? { risCvId: options.risCvId } : {}),
    };
    setConsentDismissed(false);
    // JM-CV-MOBILE-UPLOAD-02: Eine erneute Auswahl derselben Datei (z. B. nach
    // abgebrochenem Consent oder nach einem fehlgeschlagenen Lesefehler) darf
    // keinen zweiten Eintrag in der Dokumentenliste anlegen. Ein noch nicht
    // verarbeiteter Eintrag mit gleichem Namen und gleicher Groesse wird
    // wiederverwendet: er bekommt die frische Datei-Referenz und die neue ID,
    // abgeleitete Felder (hash/letterText/processedAt) werden zurueckgesetzt.
    setCvState((prev) => {
      const reusable = prev.documents.find(
        (existing) =>
          (existing.processedAt ?? null) === null &&
          existing.name === doc.name &&
          existing.size === doc.size &&
          (existing.risCvId ?? null) === (doc.risCvId ?? null)
      );
      const documents = reusable
        ? prev.documents.map((existing) =>
            existing.id === reusable.id
              ? {
                  ...existing,
                  id: doc.id,
                  file: doc.file,
                  hash: null,
                  letterText: undefined,
                  processedAt: null,
                }
              : existing
          )
        : [...prev.documents, doc].slice(0, 10);
      const selectedDocumentIds = [
        doc.id,
        ...prev.selectedDocumentIds.filter((id) => id !== doc.id && id !== reusable?.id),
      ];
      return {
        ...prev,
        documents,
        selectedDocumentIds,
        // Consent bereits erteilt (Sitzung): direkt zu den Optionen; sonst
        // zuerst die Einwilligung im Overlay (Consent vor jedem AI-Call).
        step: prev.consentGiven ? "creating-profile" : "consent-required",
        error: null,
        errorBackStep: null,
      };
    });
    return doc.id;
  };

  // JM-UX-NAV-HELP-01: A durable RIS CV is downloaded through the existing
  // authenticated BFF/presigned URL, then handed to the existing workflow as a
  // normal session File. No second upload, analysis engine or consent path.
  const handleProcessPersistentCv = async (cv: PersistentCv) => {
    const requestEpoch = sessionEpochRef.current;
    const blocker = persistentCvProcessBlocker(
      cv,
      {
        identityVerified,
        accessToken: cvStorageAccessToken,
        storageEnabled: persistentCvStorage.enabled,
        consentStatus: persistentCvStorage.consent?.consent?.status,
      },
      cvState.documents.length
    );
    if (blocker) {
      const messageKey = blocker === "identity"
        ? "cvStorage.processIdentityRequired"
        : blocker === "consent"
          ? "cvStorage.processConsentRequired"
          : blocker === "not-ready"
            ? "cvStorage.processNotReady"
            : "cvStorage.processCapacity";
      throw new Error(t(messageKey));
    }

    let file: File;
    try {
      file = await downloadCvFile(cvStorageAccessToken, cv.cvId, cv.filename);
    } catch (err) {
      // A stale RIS metadata row can remain visible after its PDF document was
      // removed or after an account switch. Reconcile the list without
      // deleting/migrating data and surface a concrete reason.
      if (err instanceof CvStorageApiError && err.status === 404) {
        await persistentCvStorage.refresh();
      }
      throw new Error(cvStorageErrorMessage(err));
    }
    // A logout/identity switch invalidates the in-flight download. Do not
    // carry the old account's CV into the next session.
    if (sessionEpochRef.current !== requestEpoch) {
      throw new Error(t("cvStorage.processIdentityRequired"));
    }
    // The storage consent is deliberately not forwarded as AI consent.
    // handleCvUploadStart uses the existing separate CV/AI consent gate.
    const documentId = handleCvUploadStart(file, { risCvId: cv.cvId });
    if (!documentId) throw new Error(t("cvStorage.processError"));
    setStatus({ type: "info", message: t("cvStorage.processSuccess") });
    // Keep the durable list visible after handing the downloaded PDF to the
    // existing session workflow. Switching modes here hid the original
    // persistent CV and made it look as if it had disappeared.
  };

  const handleAddCvFromLetter = (file: File, context: LetterPreparationContext) => {
    if (!letterJob) return;
    const previous = { job: letterJob.job, prepare: letterJob.prepare };
    const newDocumentId = handleCvUploadStart(file);
    if (!newDocumentId) return;
    setPendingLetterContext({
      ...previous,
      context: { ...context, cvChoice: "existing", selectedCvId: newDocumentId },
    });
    setLetterJob(null);
  };

  const handleAddCvFiles = (files: FileList | File[], skills?: string[]) => {
    // CV-FILESIZE-DISPLAY-01: Mehrfach-Uploads laufen durch dieselbe Validierung
    // wie der Single-Upload. 0-Byte-Dateien gelten nicht als verarbeitungsbereit;
    // Dateityp- und 10-MB-Limit bleiben unveraendert.
    const { accepted, rejected } = partitionCvFiles(files);
    if (rejected.length > 0) {
      const hasNonEmptyRejection = rejected.some((entry) => entry.reason !== "empty");
      setStatus({
        type: accepted.length > 0 ? "warn" : "error",
        message: t(hasNonEmptyRejection ? "cv.invalidFilesSkipped" : "cv.emptyFilesSkipped"),
      });
    }
    if (accepted.length === 0) return;

    const newDocuments: CvDocument[] = accepted.map((file) => ({
      id: generateDocumentId(),
      name: file.name,
      size: file.size,
      selected: false,
      file,
      ...(skills && skills.length > 0 ? { skills } : {}),
    }));
    setCvState((prev) => {
      // Enforce max 10 CVs limit
      const combined = [...prev.documents, ...newDocuments];
      if (combined.length > 10) {
        // Keep only first 10
        return {
          ...prev,
          documents: combined.slice(0, 10),
          step: "document-selected",
        };
      }
      return {
        ...prev,
        documents: combined,
        step: "document-selected",
      };
    });
  };

  const handleSelectCvDocument = (id: string, selected: boolean) => {
    cvOperationRef.current = null;
    setSelectedDurableCvId(null);
    setSelectedSavedSearchId(null);
    setActiveAtsEntryId(null);
    setCvState((prev) => ({
      ...prev,
      documents: prev.documents.map((doc) =>
        doc.id === id ? { ...doc, selected } : doc
      ),
      selectedDocumentIds: selected
        ? [id, ...prev.selectedDocumentIds.filter((docId) => docId !== id)]
        : prev.selectedDocumentIds.filter((docId) => docId !== id),
      step: "document-selected",
    }));
  };

  const handleDashboardCvSelect = (id: string) => {
    cvOperationRef.current = null;
    setSelectedDurableCvId(null);
    setSelectedSavedSearchId(null);
    setActiveAtsEntryId(null);
    setCvState((prev) => ({
      ...prev,
      documents: prev.documents.map((doc) => ({ ...doc, selected: doc.id === id })),
      selectedDocumentIds: [id],
      step: "document-selected",
    }));
  };

  const clearDurableCvSelection = () => {
    setSelectedDurableCvId(null);
    setSelectedSavedSearchId(null);
    setActiveAtsEntryId(null);
  };

  const handleSelectDurableCv = (cvId: string) => {
    if (!persistentSearchProfiles.active) return;
    if (selectedDurableCvId !== cvId) {
      setSelectedSavedSearchId(null);
      setActiveAtsEntryId(null);
    }
    setSelectedDurableCvId(cvId);
    setCvStorageMode("persistent");
  };

  const handleCvStorageModeChange = (mode: "session" | "persistent") => {
    setCvStorageMode(mode);
    if (mode === "session") clearDurableCvSelection();
  };

  const handleRemoveCvDocument = (id: string) => {
    cvOperationRef.current = null;
    // Explicit single-CV deletion: remove the named profiles that belong to
    // this CV hash as well, and clear workflow state derived from the CV.
    const removedHash = cvState.documents.find((doc) => doc.id === id)?.hash ?? null;
    deleteCvProfileBucket(removedHash);
    removeCvFromSessionRecovery(authProfileKey, { documentId: id, hash: removedHash });
    if (profilesDocId === id) setProfilesDocId(null);
    setAtsProfileName("");
    setEditingSearchName(null);
    setSelectedSavedSearchId(null);
    setActiveAtsEntryId(null);
    setCvState((prev) => {
      const remaining = prev.documents.filter((doc) => doc.id !== id);
      const wasSelected = prev.selectedDocumentIds.includes(id);
      const remainingSelectedIds = prev.selectedDocumentIds.filter((docId) => docId !== id);
      const selectedDocumentIds =
        wasSelected && remainingSelectedIds.length === 0 && remaining.length > 0
          ? [remaining[0].id]
          : remainingSelectedIds;
      return {
        ...createInitialCvState(),
        // Session-level consent/options stay valid for remaining documents.
        consentGiven: prev.consentGiven,
        anonymizationMode: prev.anonymizationMode,
        processingGoal: prev.processingGoal,
        documents: remaining.map((doc) => ({ ...doc, selected: selectedDocumentIds.includes(doc.id) })),
        selectedDocumentIds,
        step: remaining.length > 0 ? "document-selected" : "idle",
      };
    });
  };

  const handleCvProcess = (documentId?: string) => {
    const selectedDocs = documentId
      ? cvState.documents.filter((document) => document.id === documentId)
      : cvState.documents.filter(
          (document) => document.selected || cvState.selectedDocumentIds.includes(document.id)
        );
    if (!selectedDocs.length && !documentId && cvState.documents.length === 1) {
      selectedDocs.push(cvState.documents[0]);
    }
    if (!selectedDocs.length) return;

    if (documentId) {
      setCvState((prev) => ({
        ...prev,
        documents: prev.documents.map((document) => ({ ...document, selected: document.id === documentId })),
        selectedDocumentIds: [documentId],
      }));
    }

    // First-Use Recognition: Check if consent already given
    if (!cvState.consentGiven) {
      setConsentDismissed(false);
      setCvState((prev) => ({ ...prev, step: "consent-required" }));
      return;
    }

    setCvState((prev) => ({ ...prev, step: "creating-profile", isProcessing: false }));
  };

  const handleProcessCvFromLetter = (id: string, context: LetterPreparationContext) => {
    if (!letterJob) return;
    setPendingLetterContext({
      job: letterJob.job,
      prepare: letterJob.prepare,
      context: { ...context, cvChoice: "existing", selectedCvId: id },
    });
    setLetterJob(null);
    handleCvProcess(id);
  };

  const settlePendingLetterHandoff = (result: "created" | "updated" | null) => {
    const pending = pendingLetterHandoffRef.current;
    pendingLetterHandoffRef.current = null;
    if (!pending) return;
    if (result) pending.resolve(result);
    else pending.reject(new ApplicationRepositoryError("Application adoption was cancelled", "aborted"));
  };

  const handleAdoptLetterAsApplication = async (payload: {
    job: Job;
    letter: string;
    cvReference?: ApplicationCvReferenceV1;
    versionSource?: CoverLetterVersionSource;
    language?: "de" | "en";
    model?: string | null;
  }): Promise<"created" | "updated"> => {
    if (!isAuth) {
      const message = t("applications.new.authRequired");
      setStatus({ type: "error", message });
      throw new ApplicationRepositoryError(message, "unauthorized");
    }
    if (pendingLetterHandoffRef.current) {
      throw new ApplicationRepositoryError("Application handoff already active", "conflict");
    }
    const letter: PendingLetterHandoff = {
      content: payload.letter,
      ...(payload.cvReference ? { cvReference: payload.cvReference } : {}),
      ...(payload.versionSource ? { versionSource: payload.versionSource } : {}),
      ...(payload.language ? { language: payload.language } : {}),
      ...(payload.model ? { model: payload.model } : {}),
    };
    const pending = new Promise<"created" | "updated">((resolve, reject) => {
      pendingLetterHandoffRef.current = { resolve, reject };
    });
    // Keep the letter modal mounted+suspended so cancelling the handoff
    // returns to the same in-memory letter without regeneration.
    setStatus(null);
    setApplicationHandoff({ job: payload.job, source: "letter", letter });
    return pending;
  };

  const handleApplyJob = (job: Job) => {
    if (!isAuth) return;
    setStatus(null);
    setApplicationHandoff({ job, source: "apply" });
  };

  const handleApplicationHandoffSaved = (
    application: SessionApplicationV1,
    outcome: "created" | "updated"
  ) => {
    lastAdoptedApplicationIdRef.current = application.localId;
    recordConfirmedApplication(application);
    setApplicationRefreshToken((current) => current + 1);
    setApplicationHandoff(null);
    setLetterJob(null);
    setStatus({
      type: "info",
      message: t(
        outcome === "updated"
          ? "applications.handoff.updated"
          : "applications.handoff.savedDraft"
      ),
    });
    settlePendingLetterHandoff(outcome);
  };

  const handleApplicationHandoffCancel = () => {
    setApplicationHandoff(null);
    settlePendingLetterHandoff(null);
  };

  const handleApplicationHandoffOpenLetter = (job: Job) => {
    setApplicationHandoff(null);
    settlePendingLetterHandoff(null);
    setLetterJob({ job, prepare: "" });
  };

  const handleOpenApplication = (_jobId: string, localId: string) => {
    lastAdoptedApplicationIdRef.current = localId;
    setApplicationNavigation({ localId, tab: "overview" });
    navigateInApp("/profil?tab=applications");
  };

  // CV-PROFILE-LISTS-04 (Privacy): Alle CV-Daten entfernen — Session-Listen
  // + Legacy-localStorage + Dokumente/Workflow-States. Danach ist ein
  // erneutes Hochladen noetig (Hinweis im Bestaetigungsdialog).
  const handleCvRemoveData = () => {
    // PROFILE-TAB-STATE-01: Zeigt die Manual-Maske gerade ein gespeichertes
    // Suchprofil, das hiermit entfernt wird (Load via "Jobs Finden" aus der
    // Profil-Box), muss auch die Maske geleert werden — sonst bleiben die
    // Werte des geloeschten Profils sichtbar (State gesetzt, Form stale).
    // Eine unabhaengige manuelle Eingabe (ungleich allen entfernten Eintraegen)
    // bleibt erhalten (Tab-Grenze). Pruefung VOR dem Leeren der Listen.
    const manualShowsRemovedProfile = cvState.documents.some((doc) =>
      readCvProfileLists(doc.hash ?? null).searchProfiles.some((entry) =>
        profilesEqual(entry.profile, profile)
      )
    );
    cvOperationRef.current = null;
    clearSessionRecoveryForPurpose("ai-processing");
    resetCvProfileLists();
    purgeLegacyCvListsFromLocalStorage();
    setProfilesDocId(null);
    setAtsProfileName("");
    // CV-UPLOAD-UX-10: Auswahl-IDs zuruecksetzen (Listen sind entfernt)
    setSelectedSavedSearchId(null);
    setActiveAtsEntryId(null);
    setEditingSearchName(null);
    setAtsJob(null);
    setAtsDescriptionOrigin("original");
    setCvProfileStoreVersion((version) => version + 1);
    setConsentDismissed(false);
    setLetterJob(null);
    setPendingLetterContext(null);
    cvProfileRepositoryRef.current?.clear();
    setCvProfiles([]);
    setCvBuilderProfileId(null);
    setCvBuilderDraft(createEmptyCvBuilderDraft());
    setCvBuilderTemplate("classic");
    setCvBuilderOpen(false);
    setCvBuilderDirty(false);
    setCvBuilderSaved(false);
    setCvBuilderSaveError("");
    if (manualShowsRemovedProfile) {
      setProfile({ ...INITIAL_MANUAL_PROFILE });
    }
    setCvState({
      step: "idle",
      documents: [],
      selectedDocumentIds: [],
      consentGiven: false,
      anonymizationMode: "anonymized",
      processingGoal: "ats",
      error: null,
      errorBackStep: null,
      profile: null,
      suggestedProfile: null,
      fallbackNote: false,
      isProcessing: false,
      atsResult: null,
      aiSearchResult: null,
      improvementRecommendations: null,
      selectedImprovementIds: [],
      improvementResult: null,
      originalProfile: null,
      beforeAtsResult: null,
      afterAtsResult: null,
      reanalysisResult: null,
      matchImpactBefore: null,
      matchImpactAfter: null,
      matchImpactDelta: null,
      matchImpactChanges: null,
      matchImpactJob: null,
      selectedSkills: [],
      cvProfile: null,
      inferredSkills: [],
    });
  };

  // JM-MOBILE-SESSION-CONTINUITY-01 / Decision 3: purpose-scoped consent
  // withdrawal purges only the affected tab recovery slice and its in-memory
  // caches. Server-side deletion/retention contracts remain separate.
  const purgeCvStorageConsentSessionData = () => {
    cvOperationRef.current = null;
    profileSaveOperationRef.current = null;
    setProfileSaveBusy(false);
    clearSessionRecoveryForPurpose("cv-storage");
    // Invalidate stale profile operations while keeping the unrelated manual
    // search-profile workspace.
    const preservedManualProfiles = manualProfileStoreRef.current?.list() ?? [];
    beginNewProfileSession();
    const nextManualStore = createManualSearchProfileRepository();
    for (const entry of preservedManualProfiles) nextManualStore.save(entry);
    manualProfileStoreRef.current = nextManualStore;
    profileRepositoriesRef.current = createSessionProfileRepositories({
      manualRepository: nextManualStore,
    });
    setManualProfiles(nextManualStore.list());
    resetCvProfileLists();
    setCvProfileStoreVersion((version) => version + 1);
    setCvState(createInitialCvState());
    setProfile({ ...INITIAL_MANUAL_PROFILE });
    setSelectedDurableCvId(null);
    setSelectedSavedSearchId(null);
    setActiveAtsEntryId(null);
    setProfilesDocId(null);
    setAtsProfileName("");
    setEditingSearchName(null);
    setConsentDismissed(false);
    setLetterJob(null);
    setPendingLetterContext(null);
    setAtsJob(null);
    setAtsDescriptionOrigin("original");
    setCvStorageMode("session");
    setDurableSearchProfileId(null);
    setDurableSearchProfiles([]);
    setDurableSearchProfilesError(null);
    setDurableParentSearchProfileId("");
    setPersistentProfilesFocusCvId(null);
    profileStorageChoiceTouchedRef.current = false;
    setProfileStorageChoice("session");
    cvStorageAutoSelectedRef.current = false;
  };

  const purgeSearchProfileConsentSessionData = () => {
    profileSaveOperationRef.current = null;
    setProfileSaveBusy(false);
    clearSessionRecoveryForPurpose("search-profile-storage");
    beginNewProfileSession();
    createFreshProfileStores();
    setManualProfiles([]);
    resetCvProfileLists();
    setCvProfileStoreVersion((version) => version + 1);
    setSelectedSavedSearchId(null);
    setActiveAtsEntryId(null);
    setProfilesDocId(null);
    setEditingSearchName(null);
    setProfile({ ...INITIAL_MANUAL_PROFILE });
    setDurableSearchProfileId(null);
    setDurableSearchProfiles([]);
    setDurableSearchProfilesError(null);
    setDurableParentSearchProfileId("");
    setPersistentProfilesFocusCvId(null);
    setCvState((prev) => ({
      ...prev,
      cvProfile: null,
      selectedSkills: [],
      ...(prev.step === "goal-selection" || prev.step === "skill-selection"
        ? { step: prev.suggestedProfile ? "profile-ready" : "document-selected" }
        : {}),
    }));
  };

  consentWithdrawnHandlersRef.current = {
    cv: purgeCvStorageConsentSessionData,
    search: purgeSearchProfileConsentSessionData,
  };

  // Server-confirmed withdrawal from another tab / reload: purge the matching
  // tab slice once per transition (never a blanket deletion for other purposes).
  const previousConsentStatusRef = useRef<{
    identity: string | null | undefined;
    cv: string | null;
    search: string | null;
  } | null>(null);
  useEffect(() => {
    const cvStatus = persistentCvStorage.consent?.consent?.status ?? null;
    const searchStatus = persistentSearchProfiles.consent?.consent?.status ?? null;
    const previous = previousConsentStatusRef.current;
    previousConsentStatusRef.current = {
      identity: authTransitionKey,
      cv: cvStatus,
      search: searchStatus,
    };
    const sameIdentity = previous?.identity === authTransitionKey;
    if (cvStatus === "WITHDRAWN" && (!sameIdentity || previous?.cv !== "WITHDRAWN")) {
      clearSessionRecoveryForPurpose("cv-storage");
      consentWithdrawnHandlersRef.current.cv();
    }
    if (searchStatus === "WITHDRAWN" && (!sameIdentity || previous?.search !== "WITHDRAWN")) {
      clearSessionRecoveryForPurpose("search-profile-storage");
      consentWithdrawnHandlersRef.current.search();
    }
  }, [
    authTransitionKey,
    persistentCvStorage.consent?.consent?.status,
    persistentSearchProfiles.consent?.consent?.status,
  ]);

  // F1: a cross-tab consent withdrawal must purge this tab immediately once
  // the refreshed consent for the purpose is WITHDRAWN, without waiting for a
  // reload. The hooks refresh on the same event; the status effect above also
  // covers the asynchronous transition, while this handler covers an already
  // refreshed WITHDRAWN status by purging the slice and in-memory caches.
  useEffect(() => {
    const onCrossTabConsent = () => {
      if (cvConsentStatusRef.current === "WITHDRAWN") {
        clearSessionRecoveryForPurpose("cv-storage");
        consentWithdrawnHandlersRef.current.cv();
      }
      if (searchConsentStatusRef.current === "WITHDRAWN") {
        clearSessionRecoveryForPurpose("search-profile-storage");
        consentWithdrawnHandlersRef.current.search();
      }
    };
    window.addEventListener(CROSS_TAB_CONSENT_EVENT, onCrossTabConsent);
    return () => window.removeEventListener(CROSS_TAB_CONSENT_EVENT, onCrossTabConsent);
  }, []);

  const refreshCvProfiles = (): CvBuilderProfileV1[] => {
    const profiles = cvProfileRepositoryRef.current?.list() ?? [];
    setCvProfiles(profiles);
    return profiles;
  };

  const workspaceExpectation = (): CvBuilderWorkspaceOwnership => ({
    identityKey: authTransitionKeyRef.current,
    epoch: sessionEpochRef.current,
    cvGeneration: currentCvBuilderSessionGeneration(),
  });

  const workspaceOpenFailure = (reason: "blocked" | "timeout" | "closed" | "invalid") => {
    const key = reason === "blocked"
      ? "cvBuilder.workspace.popupBlocked"
      : reason === "closed"
        ? "cvBuilder.workspace.handoffClosed"
        : "cvBuilder.workspace.handoffNotAccepted";
    setStatus({ type: "error", message: t(key) });
  };

  const handleOpenImportWorkspace = (session: CvBuilderImportSession) => {
    const expected = workspaceExpectation();
    void openCvBuilderWorkspace(
      { kind: "import", identityKey: expected.identityKey, session },
      (payload) => handleWorkspaceReturn(payload, expected)
    ).then((result) => {
      if (!result.ok) {
        // The import dialog stays open with every decision intact.
        workspaceOpenFailure(result.reason);
        return;
      }
      setCvBuilderImportOpen(false);
    });
  };

  const handleOpenEditorWorkspace = () => {
    const profile = cvBuilderProfileId
      ? cvProfileRepositoryRef.current?.get(cvBuilderProfileId) ?? null
      : null;
    const expected = workspaceExpectation();
    void openCvBuilderWorkspace(
      {
        kind: "editor",
        identityKey: expected.identityKey,
        editor: {
          draft: cloneCvBuilderDraft(cvBuilderDraft),
          template: cvBuilderTemplate,
          profile,
          baseVersion: profile?.version ?? null,
          pendingName: cvBuilderPendingName,
          importReview: cvBuilderImportReview,
          dirty: cvBuilderDirty,
        },
      },
      (payload) => handleWorkspaceReturn(payload, expected)
    ).then((result) => {
      if (!result.ok) {
        workspaceOpenFailure(result.reason);
        return;
      }
      setCvBuilderOpen(false);
    });
  };

  const handleWorkspaceReturn = (
    payload: CvBuilderWorkspaceReturnPayload,
    expected: CvBuilderWorkspaceOwnership
  ): CvBuilderWorkspaceReturnStatus => {
    // These checks run immediately before the repository write. Do not rely on
    // the identity/session values captured when the tab was opened.
    const rejection = workspaceOwnershipRejection(
      payload.identityKey,
      expected,
      {
        identityKey: authTransitionKeyRef.current,
        epoch: sessionEpochRef.current,
        cvGeneration: currentCvBuilderSessionGeneration(),
      }
    );
    if (rejection === "identity_changed") {
      invalidateWorkspaceHandoffs();
      setStatus({ type: "error", message: t("cvBuilder.workspace.identityChanged") });
      return "identity_changed";
    }
    if (rejection === "session_ended") {
      invalidateWorkspaceHandoffs();
      setStatus({ type: "error", message: t("cvBuilder.workspace.sessionEnded") });
      return "session_ended";
    }
    const repository = cvProfileRepositoryRef.current;
    if (!repository) {
      setStatus({ type: "error", message: t("cvBuilder.profiles.error") });
      return "error";
    }
    const editor = payload.editor;
    try {
      const result = applyWorkspaceEditorReturn(
        repository,
        editor,
        t("cvBuilder.profiles.defaultName", { count: cvProfiles.length + 1 })
      );
      if (result.status === "conflict") {
        setCvBuilderOpen(true);
        setCvBuilderSaveError(t("cvBuilder.workspace.conflict"));
        setStatus({ type: "error", message: t("cvBuilder.workspace.conflict") });
        return "conflict";
      }
      if (result.status === "created" || result.status === "updated") {
        refreshCvProfiles();
        setCvBuilderProfileId(result.profile.cvId);
        setCvBuilderDraft(cloneCvBuilderDraft(result.profile.cvData));
        setCvBuilderTemplate(result.profile.template);
        setCvBuilderPendingName("");
        setCvBuilderDirty(false);
        setCvBuilderSaved(true);
        setCvBuilderSaveError("");
        setCvBuilderImportReview(editor.importReview);
        setCvBuilderOpen(true);
        setStatus({ type: "info", message: t("cvBuilder.workspace.returnSuccess") });
        return "applied";
      }
      setCvBuilderProfileId(null);
      setCvBuilderDraft(cloneCvBuilderDraft(editor.draft));
      setCvBuilderTemplate(editor.template);
      setCvBuilderPendingName(editor.pendingName);
      setCvBuilderDirty(true);
      setCvBuilderSaved(false);
      setCvBuilderSaveError("");
      setCvBuilderImportReview(editor.importReview);
      setCvBuilderOpen(true);
      setStatus({ type: "info", message: t("cvBuilder.workspace.returnSuccess") });
      return "applied";
    } catch {
      setCvBuilderOpen(true);
      setCvBuilderSaveError(t("cvBuilder.profiles.error"));
      setStatus({ type: "error", message: t("cvBuilder.profiles.error") });
      return "error";
    }
  };

  const handleOpenCvBuilderImport = () => {
    if (hasCvBuilderContent(cvBuilderDraft) && !cvBuilderProfileId) {
      setCvBuilderDraftPromptOpen(true);
      return;
    }
    setCvBuilderImportOpen(true);
  };

  const continueExistingCvDraft = () => {
    setCvBuilderDraftPromptOpen(false);
    setCvBuilderOpen(true);
  };

  const adoptExistingCvDraft = () => {
    setCvBuilderDraftPromptOpen(false);
    setCvBuilderOpen(false);
    if (handleAdoptCvDraft({ openEditor: false })) setCvBuilderImportOpen(true);
  };

  const discardExistingCvDraft = () => {
    setCvBuilderDraftPromptOpen(false);
    setCvBuilderOpen(false);
    setCvBuilderDraft(createEmptyCvBuilderDraft());
    setCvBuilderTemplate("classic");
    setCvBuilderProfileId(null);
    setCvBuilderPendingName("");
    setCvBuilderDirty(false);
    setCvBuilderSaved(false);
    setCvBuilderSaveError("");
    setCvBuilderImportReview(null);
    setCvBuilderImportOpen(true);
  };

  const handleCreateCvProfile = () => {
    setCvBuilderImportOpen(false);
    setCvBuilderPendingName("");
    const name = t("cvBuilder.profiles.defaultName", { count: cvProfiles.length + 1 });
    try {
      const profile = cvProfileRepositoryRef.current?.create({ name });
      if (!profile) return false;
      refreshCvProfiles();
      setCvBuilderProfileId(profile.cvId);
      setCvBuilderDraft(createEmptyCvBuilderDraft());
      setCvBuilderTemplate(profile.template);
      setCvBuilderOpen(true);
      setCvBuilderDirty(false);
      setCvBuilderSaved(true);
      setCvBuilderSaveError("");
      setCvBuilderImportReview(null);
      return true;
    } catch (err) {
      setStatus({ type: "error", message: err instanceof Error ? err.message : t("cvBuilder.profiles.error") });
      return false;
    }
  };

  const handleAdoptCvDraft = (options?: { openEditor?: boolean }): boolean => {
    if (!hasCvBuilderContent(cvBuilderDraft)) return false;
    const name = t("cvBuilder.profiles.defaultName", { count: cvProfiles.length + 1 });
    try {
      const profile = cvProfileRepositoryRef.current?.create({
        name,
        cvData: cvBuilderDraft,
        template: cvBuilderTemplate,
      });
      if (!profile) return false;
      refreshCvProfiles();
      setCvBuilderProfileId(profile.cvId);
      setCvBuilderDraft(cloneCvBuilderDraft(profile.cvData));
      setCvBuilderTemplate(profile.template);
      if (options?.openEditor !== false) setCvBuilderOpen(true);
      setCvBuilderDirty(false);
      setCvBuilderSaved(true);
      setCvBuilderSaveError("");
      setCvBuilderImportReview(null);
      return true;
    } catch (err) {
      setStatus({ type: "error", message: err instanceof Error ? err.message : t("cvBuilder.profiles.error") });
      return false;
    }
  };

  const handleEditCvProfile = (cvId: string) => {
    const profile = cvProfileRepositoryRef.current?.get(cvId);
    if (!profile) {
      setStatus({ type: "error", message: t("cvBuilder.profiles.error") });
      return;
    }
    setCvBuilderProfileId(profile.cvId);
    setCvBuilderDraft(cloneCvBuilderDraft(profile.cvData));
    setCvBuilderTemplate(profile.template);
    setCvBuilderOpen(true);
    setCvBuilderDirty(false);
    setCvBuilderSaved(true);
    setCvBuilderSaveError("");
    setCvBuilderImportReview(null);
  };

  const handleImportedCvBuilderDraft = (
    draft: CvBuilderDraftV1,
    sourceName: string,
    reviewSummary?: CvBuilderImportReviewSummary
  ) => {
    setCvBuilderImportOpen(false);
    setCvBuilderProfileId(null);
    setCvBuilderPendingName(
      t("cvBuilder.import.defaultName", { name: sourceName || t("cvBuilder.title") })
    );
    setCvBuilderDraft(cloneCvBuilderDraft(draft));
    setCvBuilderTemplate("classic");
    setCvBuilderOpen(true);
    setCvBuilderDirty(true);
    setCvBuilderSaved(false);
    setCvBuilderSaveError("");
    setCvBuilderImportReview(reviewSummary ?? null);
  };

  const handleDownloadRisForImport = async (cv: PersistentCv): Promise<File> => {
    const requestEpoch = sessionEpochRef.current;
    if (!persistentCvStorage.enabled) {
      const error = new Error("session_ended") as Error & { code: string };
      error.code = "session_ended";
      throw error;
    }
    try {
      const file = await downloadCvFile(cvStorageAccessToken, cv.cvId, cv.filename);
      if (sessionEpochRef.current !== requestEpoch) {
        const error = new Error("session_ended") as Error & { code: string };
        error.code = "session_ended";
        throw error;
      }
      return file;
    } catch (err) {
      if ((err as { code?: string })?.code === "session_ended") throw err;
      const error = new Error("download_failed") as Error & { code: string };
      error.code = "download_failed";
      throw error;
    }
  };

  const handleSaveCvProfile = async () => {
    if (!cvProfileRepositoryRef.current) return;
    setCvBuilderSaving(true);
    setCvBuilderSaveError("");
    try {
      if (!cvBuilderProfileId) {
        const created = cvProfileRepositoryRef.current.create({
          name: cvBuilderPendingName.trim() ||
            t("cvBuilder.profiles.defaultName", { count: cvProfiles.length + 1 }),
          cvData: cvBuilderDraft,
          template: cvBuilderTemplate,
        });
        refreshCvProfiles();
        setCvBuilderProfileId(created.cvId);
        setCvBuilderPendingName("");
        setCvBuilderDraft(cloneCvBuilderDraft(created.cvData));
        setCvBuilderTemplate(created.template);
        setCvBuilderDirty(false);
        setCvBuilderSaved(true);
        return;
      }
      const current = cvProfileRepositoryRef.current.get(cvBuilderProfileId);
      if (!current) {
        setCvBuilderSaveError(t("cvBuilder.profiles.error"));
        throw new Error("CV profile was not found");
      }
      const updated = cvProfileRepositoryRef.current.update(
        current.cvId,
        current.version,
        { cvData: cvBuilderDraft, template: cvBuilderTemplate }
      );
      refreshCvProfiles();
      setCvBuilderDraft(cloneCvBuilderDraft(updated.cvData));
      setCvBuilderTemplate(updated.template);
      setCvBuilderDirty(false);
      setCvBuilderSaved(true);
    } catch (err) {
      setCvBuilderSaveError(err instanceof Error ? err.message : t("cvBuilder.profiles.error"));
      throw err;
    } finally {
      setCvBuilderSaving(false);
    }
  };

  const handleDuplicateCvProfile = (cvId: string) => {
    const profile = cvProfileRepositoryRef.current?.get(cvId);
    if (!profile) {
      setStatus({ type: "error", message: t("cvBuilder.profiles.error") });
      return;
    }
    try {
      cvProfileRepositoryRef.current?.duplicate(
        cvId,
        profile.version,
        t("cvBuilder.profiles.duplicateName", { name: profile.name })
      );
      refreshCvProfiles();
      setStatus({ type: "info", message: t("cvBuilder.profiles.duplicated") });
    } catch (err) {
      setStatus({ type: "error", message: err instanceof Error ? err.message : t("cvBuilder.profiles.error") });
      throw err;
    }
  };

  const handleRenameCvProfile = (cvId: string, name: string) => {
    const profile = cvProfileRepositoryRef.current?.get(cvId);
    if (!profile) throw new Error(t("cvBuilder.profiles.error"));
    cvProfileRepositoryRef.current?.rename(cvId, profile.version, name);
    refreshCvProfiles();
  };

  const handleDeleteCvProfile = (cvId: string) => {
    const profile = cvProfileRepositoryRef.current?.get(cvId);
    if (!profile) throw new Error(t("cvBuilder.profiles.error"));
    cvProfileRepositoryRef.current?.delete(cvId, profile.version);
    refreshCvProfiles();
    if (cvBuilderProfileId === cvId) {
      setCvBuilderProfileId(null);
      setCvBuilderDraft(createEmptyCvBuilderDraft());
      setCvBuilderTemplate("classic");
      setCvBuilderOpen(false);
      setCvBuilderDirty(false);
      setCvBuilderSaved(false);
      setCvBuilderSaveError("");
    }
    setStatus({ type: "info", message: t("cvBuilder.profiles.deleted") });
  };

  const handleDownloadCvProfile = (cvId: string) => {
    const profile = cvProfileRepositoryRef.current?.get(cvId);
    if (!profile) return;
    void import("./lib/cvBuilder/pdfExport")
      .then(async (pdfExport) => {
        const bytes = await pdfExport.createCvBuilderPdf(
          profile.cvData,
          profile.template,
          { language: lang }
        );
        pdfExport.downloadCvBuilderPdf(
          bytes,
          pdfExport.cvBuilderProfileFileName(profile.name)
        );
      })
      .catch(() => {
        setStatus({ type: "error", message: t("cvBuilder.exportError") });
      });
  };

  // CV-UPLOAD-UX-08: gespeichertes Suchprofil im Profil-Step vorbefuellt
  // bearbeiten (Speichern mit gleichem Namen ueberschreibt den Eintrag).
  const editSavedSearchProfile = () => {
    const doc = cvState.documents.find((d) => d.selected) ?? cvState.documents[0];
    if (!doc) return;
    const entry = readCvProfileLists(doc.hash ?? null).searchProfiles.find(
      (e) => e.id === selectedSavedSearchId
    );
    if (!entry) return;
    setEditingSearchName(entry.name);
    setCvState((prev) => ({
      ...prev,
      suggestedProfile: {
        skills: entry.profile.skills.split(",").map((s) => s.trim()).filter(Boolean),
        experienceLevel: "",
        targetRoles: entry.profile.targetRoles ?? [],
        location: entry.profile.city,
      },
      cvProfile: entry.profile,
      selectedDocumentIds: prev.selectedDocumentIds.includes(doc.id)
        ? prev.selectedDocumentIds
        : [doc.id],
      step: "profile-ready",
      error: null,
      errorBackStep: null,
      fallbackNote: false,
      isProcessing: false,
    }));
  };

  // CV-UPLOAD-UX-08: gespeichertes ATS-Profil im Skills-Step vorbefuellt
  // bearbeiten (Name + Skills vorausgewaehlt; gleicher Name ueberschreibt).
  const editSavedAtsProfile = () => {
    const doc = cvState.documents.find((d) => d.selected) ?? cvState.documents[0];
    if (!doc) return;
    const entry = readCvProfileLists(doc.hash ?? null).atsProfiles.find(
      (e) => e.id === activeAtsEntryId
    );
    if (!entry) return;
    setAtsProfileName(entry.name);
    setCvState((prev) => ({
      ...prev,
      processingGoal: "ats",
      suggestedProfile: {
        skills: [...entry.skills],
        experienceLevel: "",
        targetRoles: entry.targetRoles ?? [],
        location: "",
      },
      selectedSkills: [...entry.skills],
      step: "skill-selection",
      error: null,
      errorBackStep: null,
      isProcessing: false,
    }));
  };

  // CV-UPLOAD-UX-08/10: Jobsuche startet nur mit einem gewaehlten
  // gespeicherten Suchprofil (kein Start mit leerer Auswahl).
  const startSearchWithSavedProfile = () => {
    const lists = listSourceLists;
    const searchEntry = findSavedSearchProfile(lists, selectedSavedSearchId);
    if (!searchEntry) {
      // Kein stiller Abbruch: der Klick muss immer eine sichtbare Reaktion haben
      setStatus({ type: "error", message: t("cv.startSearchMissing") });
      return;
    }

    // MAYS-CV-LINK-AND-ATS-SEARCH-01: ATS is an exclusive search
    // configuration. Keep the parent's location/radius/work filters, but
    // replace its skills and target roles with the selected child variant.
    const atsEntry = selectedSavedSearchId
      ? lists.atsProfiles.find(
          (entry) =>
            entry.id === activeAtsEntryId &&
            entry.searchProfileId === selectedSavedSearchId
        )
      : null;
    const searchProfile = buildCvSearchProfile(searchEntry.profile, atsEntry);

    handleProfileChange(searchProfile);
    handleSubmit(searchProfile);
  };

  const handleDashboardSearchProfileSelect = (id: string | null) => {
    setSelectedSavedSearchId(id);
    if (activeAtsEntryId) {
      const atsEntry = listSourceLists.atsProfiles.find((entry) => entry.id === activeAtsEntryId);
      if (atsEntry && atsEntry.searchProfileId !== id) setActiveAtsEntryId(null);
    }
  };

  const handleDashboardAtsProfileSelect = (id: string | null) => {
    if (id) {
      const valid = listSourceLists.atsProfiles.some(
        (entry) => entry.id === id && entry.searchProfileId === selectedSavedSearchId
      );
      if (!valid) return;
    }
    setActiveAtsEntryId(id);
  };

  const handleSearchWithSelectedCvs = () => {
    const selectedDocs = cvState.documents.filter((d) => d.selected);
    if (!selectedDocs.length) return;

    // Use the first selected document for profile creation, but merge skills from all selected
    const allSkills = selectedDocs
      .flatMap((doc) => doc.skills || [])
      .filter((skill, index, arr) => arr.indexOf(skill) === index);

    // Create a merged profile with skills from all selected CVs.
    // Quelle: bestaetigtes CV-Profil zuerst (cvProfile) — CV-UPLOAD-UX-01 legt
    // Uploads ohne Inline-Profil an, die Skills kommen dann aus dem Workflow.
    const baseProfile = cvState.cvProfile ?? cvState.profile ?? { skills: "", targetRoles: [], city: "", radiusKm: null, workModes: [], employmentTypes: ["full_time"] as EmploymentType[] };
    const mergedProfile = {
      ...baseProfile,
      skills: [...new Set([...(baseProfile.skills?.split(", ") || []), ...allSkills])].filter(Boolean).join(", "),
    };

    // Store in cvProfile (separate from manual search profile)
    setCvState((prev) => ({
      ...prev,
      cvProfile: mergedProfile,
      step: "goal-selection",
    }));
    // mergedProfile direkt uebergeben: der State ist in dieser Closure noch alt
    void runCvSearch(mergedProfile);
  };

  const handleCvConsentAccept = () => {
    const selectedDoc = cvState.documents.find((d) => cvState.selectedDocumentIds.includes(d.id));
    if (!selectedDoc) return;

    // CV-UPLOAD-UX-03: Reihenfolge der Privacy Boundary folgen — nach der
    // Einwilligung kommen zuerst die Optionen inkl. ANONYMISIERUNGS-Modus
    // (creating-profile), danach erst die Modellwahl. Erster Modell-Call
    // erfolgt im anonymizing-Step — also nach Festlegung der Anonymisierung.
    setCvState((prev) => ({
      ...prev,
      consentGiven: true,
      step: "creating-profile",
      isProcessing: false,
    }));
  };

  const handleCvContinue = (doc: CvDocument) => {
    createProfileFromPdf(doc);
  };

  const createProfileFromPdf = async (doc: CvDocument) => {
    // JM-MOBILE-SESSION-CONTINUITY-01: recovered metadata has no PDF File;
    // reprocessing requires selecting the PDF again (never fabricates text).
    if (doc.recovered) {
      setCvState((prev) => ({
        ...prev,
        step: "error",
        isProcessing: false,
        error: t("cv.recoveredNeedUpload"),
        errorBackStep: "document-selected",
      }));
      return;
    }
    // S14: a synchronous in-flight lock prevents a second /api/profile AI
    // call from a double tap, synthetic click or resumed-page trigger while
    // the first processing operation is still running.
    if (cvOperationRef.current) return;
    // Snapshot the selected mode before any asynchronous extraction work. The
    // model-bound text must follow the choice made in the options step, never
    // a later/default state value.
    const selectedAnonymizationMode = cvState.anonymizationMode;
    const operationToken = `${doc.id}:${Date.now()}:${Math.random()}`;
    const sessionEpoch = sessionEpochRef.current;
    cvOperationRef.current = operationToken;
    const isCurrentOperation = () =>
      cvOperationRef.current === operationToken && sessionEpochRef.current === sessionEpoch;
    setCvState((prev) => ({
      ...prev,
      step: "anonymizing",
      isProcessing: true,
      error: null,
    }));

    try {
      // Extract text from PDF
      const text = await extractPdfText(doc.file);
      if (!isCurrentOperation()) return;
      if (text.replace(/\s/g, "").length < 20) {
        setCvState((prev) => ({
          ...prev,
          step: "error",
          isProcessing: false,
          error: t("cv.scannedError"),
        }));
        return;
      }

      // Apply anonymization if selected
      let processedText = text;
      if (selectedAnonymizationMode === "anonymized") {
        processedText = anonymizeText(text);
      }

      const normalized = normalizeText(processedText);
      const hash = await sha256Hex(normalized);
      if (!isCurrentOperation()) return;

      // Das Anschreiben braucht spaeter denselben anonymisierten CV-Text.
      // Fuer bereits verarbeitete CVs darf die PDF-Datei nicht erneut gelesen
      // werden muessen; nur dieser anonymisierte Sitzungstext wird gehalten.
      const letterText = normalizeText(
        selectedAnonymizationMode === "anonymized" ? processedText : anonymizeText(text)
      );

      // CV-PROFILE-LISTS-01: Hash am Dokument merken — Schluessel fuer die
      // benannten Profil-Listen (Suchprofile/ATS-Profile) dieses CVs.
      setCvState((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === doc.id ? { ...d, hash, letterText } : d
        ),
      }));

      // Determine model to use
      const modelToUse = effectiveModel;

      // Create profile using existing API with model fallback
      const { data: suggestedProfile, usedFallback } = await withModelFallback({
        initialModel: modelToUse,
        availableModels: models.map((m) => m.id),
        recommendedModel,
        request: (m, attempt) => createProfile(normalized, m, attempt),
      });

      if (!isCurrentOperation()) return;

      setCvState((prev) => ({
        ...prev,
        documents: prev.documents.map((item) =>
          item.id === doc.id ? { ...item, processedAt: Date.now() } : item
        ),
        suggestedProfile,
        step: "profile-ready",
        isProcessing: false,
        fallbackNote: usedFallback,
      }));
    } catch (err) {
      if (!isCurrentOperation()) return;
      // CV-UPLOAD-UX-01: model_not_free/model_invalid (nicht transient, werden
      // von withModelFallback nicht intern weitergereicht) fuehren ebenfalls
      // zur Modellauswahl-Recovery am Ort — kein Ruecksprung zum Dokument.
      const modelError =
        isModelUnavailable(err) ||
        (err instanceof ApiError && (err.code === "model_not_free" || err.code === "model_invalid"));
      setCvState((prev) => ({
        ...prev,
        // Model failures stay on the model step: the selector and its error
        // remain in place instead of jumping back to the document step.
        step: modelError ? "model-selection" : "error",
        isProcessing: false,
        error:
          isFreeQuotaExceeded(err)
            ? t("model.quotaExceeded")
            : // JM-CV-MOBILE-UPLOAD-02: mobile Lesefehler (NotReadableError/
              // Timeout auf echten Geraeten) bekommen einen konkreten,
              // handlungsfaehigen Hinweis statt der generischen Meldung.
              isCvFileReadError(err)
            ? t("cv.readError")
            : modelError
            ? t("model.unavailable")
            : t("cv.processError"),
        errorBackStep: modelError ? "model-selection" : null,
      }));
    } finally {
      if (cvOperationRef.current === operationToken) cvOperationRef.current = null;
    }
  };

  // BUG-07: Abbrechen schließt das Consent-Overlay, ohne die Zustimmung zu
  // erteilen. Der Schritt bleibt "consent-required" (Consent ausstehend), das
  // Dokument bleibt erhalten und die Verarbeitung startet nicht. Über
  // "Einwilligung anzeigen" kann das Overlay erneut geöffnet werden.
  const handleCvConsentCancel = () => {
    setConsentDismissed(true);
  };

  const handleAnonymizationChange = (mode: string) => {
    setCvState((prev) => ({ ...prev, anonymizationMode: mode as AnonymizationMode }));
  };

  const handleGoalChange = (goal: ProcessingGoal) => {
    setCvState((prev) => ({ ...prev, processingGoal: goal }));
  };

  const handleGoalExecute = () => {
    // CV-UPLOAD-UX-04: Skills-Bestaetigung kommt VOR der Ausfuehrung — fuer
    // BEIDE Ziele (ATS-Analyse + KI-Jobsuche). Ohne bestaetigte Skills wuerde
    // die ATS-Analyse den CV still gegen seine eigenen (vorgeschlagenen)
    // Skills pruefen — faktisch bedeutungslos. Erst nach dem Skill-Confirm
    // startet die jeweilige Verarbeitung (siehe handleSkillSelectionConfirm).
    // CV-PROFILE-LISTS-03/05: Namensvorschlag fuer das ATS-Profil —
    // "<Zielrolle> - ATS1", "<Zielrolle> - ATS2", … (Zaehler aus der ATS-
    // Liste dieses CVs).
    if (cvState.processingGoal === "ats") {
      const doc = cvState.documents.find((d) => d.id === cvState.selectedDocumentIds[0]);
      const count = readCvProfileLists(doc?.hash ?? null).atsProfiles.length + 1;
      const base = String(
        cvState.cvProfile?.targetRoles?.[0] || cvState.suggestedProfile?.targetRoles[0] || "ATS"
      ).trim() || "ATS";
      setAtsProfileName(`${base} - ATS${count}`);
    }
    // isProcessing bleibt false: skill-selection benoetigt bedienbare
    // Checkboxen (BUG-16).
    // CV-UPLOAD-UX-06: Default = ALLE erkannten Skills vorausgewaehlt
    // (Schritt dient der Bestaetigung/Abwahl, nicht der Leer-Auswahl).
    setCvState((prev) => ({
      ...prev,
      step: "skill-selection",
      isProcessing: false,
      selectedSkills: [...(prev.suggestedProfile?.skills ?? [])],
    }));
  };

  const handleSkillSelectionChange = (skills: string[]) => {
    setCvState((prev) => ({ ...prev, selectedSkills: skills }));
  };

  const atsProfileSaveMessage = (error: unknown): string =>
    t(atsProfileSaveMessageKey(error));

  const handleSkillSelectionConfirm = async () => {
    if (cvState.selectedSkills.length === 0) {
      return;
    }
    const atsName = atsProfileName.trim();
    if (cvState.processingGoal === "ats" && !atsName) {
      setStatus({ type: "error", message: t("cv.atsProfileNameRequired") });
      return;
    }
    // CV-UPLOAD-UX-04/07: ATS-Ziel — die bestaetigten Skills werden als
    // benanntes ATS-Profil gespeichert (CV-PROFILE-LISTS-01) und der Workflow
    // SCHLIESST danach zum CV-Bereich; keine automatische Analyse mehr an
    // dieser Stelle (ATS-Analyse laeuft pro Treffer-Job, s. AtsOverlay).
    if (cvState.processingGoal === "ats") {
      const doc = cvState.documents.find((d) => d.id === cvState.selectedDocumentIds[0]);
      const selectedParent = listSourceLists.searchProfiles.find(
        (entry) => entry.id === selectedSavedSearchId
      );
      const selectedParentIsPersistent = isPersistentProfileEntry(selectedParent);
      // Hydration-01: a durable parent cannot be written into the session
      // repository. Its ATS child is therefore saved through the existing
      // durable RIS path, even when the session choice was preselected.
      const usePersistentAts = profileStorageChoice === "persistent" || selectedParentIsPersistent;
      if (usePersistentAts) {
        if (profileStorageChoice === "persistent" && durableSearchProfilesLoading) return;
        if (!doc?.risCvId) {
          setStatus({ type: "error", message: t("profileStorage.errorPersistent") });
          return;
        }
        if (!persistentSearchProfiles.active) {
          setStatus({ type: "error", message: t("searchProfiles.searchConsentRequired") });
          return;
        }
        const parentId = selectedParentIsPersistent
          ? selectedSavedSearchId ?? ""
          : durableParentSearchProfileId;
        const parentIds = selectedParentIsPersistent
          ? listSourceLists.searchProfiles
              .filter((entry) => entry.origin === "persistent")
              .map((entry) => entry.id)
          : durableSearchProfiles.map((profile) => profile.searchProfileId);
        if (!isDurableAtsParentValid(parentId, parentIds)) {
          setStatus({ type: "error", message: t("cv.atsNoDurableParent") });
          return;
        }
        const epoch = sessionEpochRef.current;
        setCvState((prev) => ({ ...prev, isProcessing: true }));
        try {
          const created = await persistentSearchProfiles.createAts(parentId, {
            name: atsName,
            skills: cvState.selectedSkills,
            targetRoles: cvState.cvProfile?.targetRoles ?? cvState.suggestedProfile?.targetRoles ?? [],
          });
          if (sessionEpochRef.current !== epoch) return;
          setCvState((prev) => ({
            ...prev,
            step: "document-selected",
            isProcessing: false,
            error: null,
          }));
          setCvStorageMode("persistent");
          setPersistentProfilesFocusCvId(doc.risCvId);
          setPersistentProfilesVersion((version) => version + 1);
          setStatus({
            type: "info",
            message: t("cv.atsProfileSavedPersistent", { name: created.name }),
          });
        } catch (error) {
          if (sessionEpochRef.current === epoch) {
            setCvState((prev) => ({ ...prev, isProcessing: false }));
            setStatus({ type: "error", message: atsProfileSaveMessage(error) });
          }
        }
        return;
      }
      let savedName: string | null = null;
      if (doc?.hash) {
        // Rule: Every new ATS profile belongs to exactly one search profile.
        if (!selectedSavedSearchId) {
          setStatus({ type: "error", message: t("cv.errorNoSearchProfileSelected") });
          return;
        }

        // Rule: Max 5 ATS profiles per search profile.
        const currentLists = readCvProfileLists(doc.hash);
        const assignedCount = currentLists.atsProfiles.filter(e => e.searchProfileId === selectedSavedSearchId).length;
        if (assignedCount >= 5) {
          setStatus({ type: "error", message: t("cv.errorTooManyAtsProfiles") });
          return;
        }

        const repositories = profileRepositoriesRef.current;
        if (!repositories) {
          setStatus({ type: "error", message: t("cv.errorAtsProfileSave") });
          return;
        }
        const epoch = sessionEpochRef.current;
        setCvState((prev) => ({ ...prev, isProcessing: true }));
        try {
          const created = await repositories.atsSearchProfiles.create(doc.hash, selectedSavedSearchId, {
            name: atsName,
            skills: cvState.selectedSkills,
            targetRoles: cvState.cvProfile?.targetRoles ?? cvState.suggestedProfile?.targetRoles ?? [],
          });
          if (sessionEpochRef.current !== epoch) return;
          savedName = created.name;
          setCvProfileStoreVersion((version) => version + 1);
        } catch (error) {
          if (error instanceof ProfileSessionEndedError) return;
          if (sessionEpochRef.current === epoch) {
            setCvState((prev) => ({ ...prev, isProcessing: false }));
            setStatus({ type: "error", message: atsProfileSaveMessage(error) });
          }
          return;
        }
      }
      setCvState((prev) => ({
        ...prev,
        step: "document-selected",
        isProcessing: false,
        error: null,
      }));
      setCvStorageMode("session");
      setStatus({ type: "info", message: t("cv.atsProfileSaved", { name: savedName ?? "" }) });
      return;
    }
    setCvState((prev) => ({ ...prev, isProcessing: true }));
    // Use selected skills for the search profile - JSON encode to preserve
    // multi-word skill boundaries. Quelle: bestaetigtes CV-Profil zuerst
    // (cvProfile), Legacy-Fallback cvState.profile.
    const baseProfile = cvState.cvProfile ?? cvState.profile ?? { skills: "", targetRoles: [], city: "", radiusKm: null, workModes: [], employmentTypes: ["full_time"] };
    const searchProfile = { ...baseProfile, skills: JSON.stringify(cvState.selectedSkills) };
    runAiSearchWithProfile(searchProfile, t);
  };

  const runAiSearchWithProfile = async (
    searchProfile: Profile,
    t: (key: string, vars?: Record<string, string | number>) => string
  ) => {
    if (!searchProfile || !searchProfile.skills) {
      setCvState((prev) => ({
        ...prev,
        step: "error",
        isProcessing: false,
        error: t("cv.aiSearchNoProfile"),
      }));
      return;
    }

    try {
      // First, search for jobs using the existing job search API
      const jobsResponse = await fetchJobs(searchProfile);

      if (!jobsResponse.jobs.length) {
        setCvState((prev) => ({
          ...prev,
          step: "ai-complete",
          isProcessing: false,
          aiSearchResult: { jobs: [], meta: { totalScanned: 0, totalFiltered: 0 } },
        }));
        return;
      }

      // Then, use AI to match/score the jobs
      const { data: matchResult } = await withModelFallback({
        initialModel: effectiveModel,
        availableModels: models.map((m) => m.id),
        recommendedModel,
        request: (m, attempt) => fetchMatches(searchProfile, jobsResponse.jobs, m, attempt),
      });

      // Create a compatible JobsResponse meta from matchResult
      const aiSearchMeta = {
        totalScanned: jobsResponse.meta?.totalScanned,
        totalFiltered: jobsResponse.meta?.totalFiltered,
        city: jobsResponse.meta?.city,
        keywords: jobsResponse.meta?.keywords,
        sources: jobsResponse.meta?.sources,
        sourceCounts: jobsResponse.meta?.sourceCounts,
        jobsCombined: jobsResponse.meta?.jobsCombined,
        evaluated: matchResult.meta?.evaluated,
        note: matchResult.meta?.note,
        totalFound: matchResult.meta?.totalFound,
        displayedInitially: matchResult.meta?.displayedInitially,
      };

      setCvState((prev) => ({
        ...prev,
        step: "ai-complete",
        isProcessing: false,
        aiSearchResult: { jobs: jobsResponse.jobs, meta: aiSearchMeta },
        matches: matchResult.matches,
        foundJobs: jobsResponse.jobs,
      }));
    } catch (err) {
      setCvState((prev) => ({
        ...prev,
        step: "error",
        isProcessing: false,
        error:
          isFreeQuotaExceeded(err)
            ? t("model.quotaExceeded")
            : isModelUnavailable(err)
            ? t("model.unavailable")
            : t("cv.aiSearchError"),
        errorBackStep: isModelUnavailable(err) ? "model-selection" : null,
      }));
    }
  };

  const runAtsProcessing = async (t: (key: string, vars?: Record<string, string | number>) => string) => {
    // BUG-20: Quelle der Wahrheit für den ATS-Pfad im CV-Workflow ist das
    // bestätigte CV-Profil (cvState.cvProfile). cvState.profile ist ein
    // verwaister Legacy-State, der im CV-Flow nie befüllt wird (dadurch
    // bisher immer cv.atsNoProfile). Das App-weite Such-Profile (manuelle
    // Suche) wird bewusst NICHT verwendet — Tab-Isolation bleibt erhalten.
    const atsProfile = cvState.cvProfile ?? cvState.profile;
    const selectedDoc = cvState.documents.find((d) => d.id === cvState.selectedDocumentIds[0]);
    const jobForAts = selectedDoc ? {
      title: cvState.suggestedProfile?.targetRoles[0] || atsProfile?.targetRoles?.[0] || "",
      // CV-UPLOAD-UX-04: Primaere Basis sind die vom Benutzer bestaetigten
      // Skills (Skills-Auswahl laeuft vor der ATS-Analyse); Fallback: die vom
      // CV vorgeschlagenen Skills.
      tags: cvState.selectedSkills.length > 0
        ? cvState.selectedSkills
        : cvState.suggestedProfile?.skills || atsProfile?.skills?.split(",") || [],
      slug: "cv-ats-" + Date.now(),
    } : null;

    if (!atsProfile || !atsProfile.skills) {
      setCvState((prev) => ({
        ...prev,
        step: "error",
        isProcessing: false,
        error: t("cv.atsNoProfile"),
      }));
      return;
    }

    try {
      const result = await analyzeATS(
        jobForAts || { title: "", tags: [], slug: "" },
        { skills: atsProfile.skills },
        // BUG-22: aktuell gewähltes Modell an den ATS-Request durchreichen
        { enabled: false, ...(effectiveModel ? { model: effectiveModel } : {}) }
      );

      setCvState((prev) => ({
        ...prev,
        step: "ats-complete",
        isProcessing: false,
        atsResult: result,
      }));
    } catch (err) {
      if (isModelUnavailable(err)) {
        // BUG-22: Bei Modellfehler am ATS-Punkt bleiben: dokumente, consent,
        // cvProfile und ATS-Eingaben bleiben erhalten; nur das Modell wird
        // neu gewählt und ausschließlich ATS erneut gestartet.
        setCvState((prev) => ({
          ...prev,
          step: "ats-model-recovery",
          isProcessing: false,
          error: t("cv.atsModelUnavailable"),
        }));
        return;
      }
      setCvState((prev) => ({
        ...prev,
        step: "error",
        isProcessing: false,
        error:
          isFreeQuotaExceeded(err)
            ? t("model.quotaExceeded")
            : t("cv.atsProcessError"),
        errorBackStep: null,
      }));
    }
  };

  const handleImprovementSelectionChange = (ids: string[]) => {
    setCvState((prev) => ({ ...prev, selectedImprovementIds: ids }));
  };

  const handleImprovementExecute = async () => {
    const selectedIds = cvState.selectedImprovementIds;
    if (selectedIds.length === 0) {
      setCvState((prev) => ({
        ...prev,
        step: "error",
        isProcessing: false,
        error: t("cv.improvementNoSelectionError"),
      }));
      return;
    }

    if (!cvState.improvementRecommendations || cvState.improvementRecommendations.length === 0) {
      setCvState((prev) => ({
        ...prev,
        step: "error",
        isProcessing: false,
        error: t("cv.improvementNoSelectionError"),
      }));
      return;
    }

    // Store original profile before improvements
    const originalProfile = cvState.profile ? { ...cvState.profile } : null;

    setCvState((prev) => ({
      ...prev,
      step: "improving",
      isProcessing: true,
    }));

    try {
      const result = await applyCvImprovement({
        profile: cvState.profile!,
        selectedRecommendationIds: cvState.selectedImprovementIds,
        allRecommendations: cvState.improvementRecommendations!,
      });

      if (result.data.appliedCount === 0) {
        setCvState((prev) => ({
          ...prev,
          step: "improved",
          isProcessing: false,
          improvementResult: {
            improvedProfile: cvState.profile!,
            appliedCount: 0,
            appliedRecommendations: [],
          },
          originalProfile: originalProfile,
        }));
      } else {
        const improvedProfile = result.data.improvedProfile;
        // Store original profile and transition to improved step (not reanalysis yet)
        setCvState((prev) => ({
          ...prev,
          step: "improved",
          isProcessing: false,
          improvementResult: {
            improvedProfile: improvedProfile,
            appliedCount: result.data.appliedCount,
            appliedRecommendations: result.data.appliedRecommendations,
          },
          originalProfile: originalProfile,
          beforeAtsResult: null,
          afterAtsResult: null,
          reanalysisResult: null,
        }));
        // Update the main profile to the improved version
        setProfile(improvedProfile);
      }
    } catch (err) {
      setCvState((prev) => ({
        ...prev,
        step: "error",
        isProcessing: false,
        error: t("cv.improvementError"),
      }));
    }
  };

  const handleImprovementBack = () => {
    setCvState((prev) => ({
      ...prev,
      step: "goal-selection",
      improvementRecommendations: null,
      selectedImprovementIds: [],
      improvementResult: null,
      originalProfile: null,
    }));
  };

  const handleReanalysisExecute = async () => {
    if (!cvState.originalProfile || !cvState.profile) {
      setCvState((prev) => ({
        ...prev,
        step: "error",
        isProcessing: false,
        error: t("cv.reanalysisError"),
      }));
      return;
    }

    // Create a job object for ATS analysis from the current profile
    const jobForAts = {
      title: cvState.suggestedProfile?.targetRoles[0] || cvState.profile?.targetRoles?.[0] || "",
      tags: cvState.suggestedProfile?.skills || cvState.profile?.skills?.split(",") || [],
      slug: "cv-ats-reanalysis-" + Date.now(),
    };

    setCvState((prev) => ({
      ...prev,
      step: "reanalysis",
      isProcessing: true,
    }));

    try {
      // Run ATS analysis on original profile
      const beforeResponse = await analyzeATS(
        jobForAts,
        { skills: cvState.originalProfile.skills },
        { enabled: false }
      );

      // Run ATS analysis on improved profile
      const afterResponse = await analyzeATS(
        jobForAts,
        { skills: cvState.profile!.skills },
        { enabled: false }
      );

      const beforeAnalysis = beforeResponse.analysis;
      const afterAnalysis = afterResponse.analysis;

      // Compute delta
      const delta = {
        scoreDelta: afterAnalysis.score - beforeAnalysis.score,
        coverageDelta: afterAnalysis.keywordCoverage.overall - beforeAnalysis.keywordCoverage.overall,
      };

      setCvState((prev) => ({
        ...prev,
        step: "comparison",
        isProcessing: false,
        beforeAtsResult: beforeAnalysis,
        afterAtsResult: afterAnalysis,
        reanalysisResult: {
          before: beforeAnalysis,
          after: afterAnalysis,
          delta,
        },
      }));
    } catch (err) {
      setCvState((prev) => ({
        ...prev,
        step: "error",
        isProcessing: false,
        error:
          isFreeQuotaExceeded(err)
            ? t("model.quotaExceeded")
            : isModelUnavailable(err)
            ? t("model.unavailable")
            : t("cv.reanalysisError"),
        errorBackStep: isModelUnavailable(err) ? "model-selection" : null,
      }));
    }
  };

  const handleReanalysisBack = () => {
    setCvState((prev) => ({
      ...prev,
      step: "improved",
      reanalysisResult: null,
      beforeAtsResult: null,
      afterAtsResult: null,
    }));
  };

  const handleMatchImpactExecute = async (job: Job) => {
    if (!cvState.originalProfile || !cvState.profile) {
      setCvState((prev) => ({
        ...prev,
        step: "error",
        isProcessing: false,
        error: t("cv.matchImpactError"),
      }));
      return;
    }

    setCvState((prev) => ({
      ...prev,
      step: "comparison",
      isProcessing: true,
      matchImpactJob: job,
    }));

    try {
      const result = await computeMatchImpact({
        job: { title: job.title, tags: job.tags, slug: job.slug },
        originalProfile: { skills: cvState.originalProfile.skills, targetRoles: cvState.originalProfile.targetRoles, city: cvState.originalProfile.city },
        improvedProfile: { skills: cvState.profile!.skills, targetRoles: cvState.profile!.targetRoles, city: cvState.profile!.city },
      });

      setCvState((prev) => ({
        ...prev,
        step: "comparison",
        isProcessing: false,
        matchImpactBefore: result.data.before,
        matchImpactAfter: result.data.after,
        matchImpactDelta: result.data.delta,
        matchImpactChanges: result.data.changes,
        matchImpactJob: job,
      }));
    } catch (err) {
      setCvState((prev) => ({
        ...prev,
        step: "error",
        isProcessing: false,
        error:
          isFreeQuotaExceeded(err)
            ? t("model.quotaExceeded")
            : isModelUnavailable(err)
            ? t("model.unavailable")
            : t("cv.matchImpactError"),
        errorBackStep: isModelUnavailable(err) ? "model-selection" : null,
      }));
    }
  };

  const handleMatchImpactBack = () => {
    setCvState((prev) => ({
      ...prev,
      step: "comparison",
      matchImpactBefore: null,
      matchImpactAfter: null,
      matchImpactDelta: null,
      matchImpactJob: null,
    }));
  };

  const handleSubmit = (submitted: Profile) => {
    if (busyRef.current) return;
    if (dataset && profilesEqual(submitted, dataset.profile)) {
      // This case should not happen anymore since rematch is now explicit via "Mit KI bewerten"
      // But keep for safety - treat as new search
      void runSearch(submitted);
    } else {
      void runSearch(submitted);
    }
  };

  useEffect(() => {
    if (!pendingProfileSearchToken) return;
    if (window.location.pathname !== "/search") return;
    const requested = pendingProfileSearchRef.current;
    if (!requested) return;
    pendingProfileSearchRef.current = null;
    handleProfileChange(requested);
    handleSubmit(requested);
    // The token is the explicit start signal after the route change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingProfileSearchToken]);

  // MAYS-SEARCH-PROFILE-MANUAL-01: CRUD fuer manuelle Suchprofile.
  // Alle Aktionen sind rein lokal (Session-Speicher) und loesen KEINEN
  // Modellaufruf, keine CV-Verarbeitung und keine Jobsuche aus.
  const refreshManualProfiles = () => {
    const store = manualProfileStoreRef.current;
    if (store) setManualProfiles(store.list());
  };

  const manualDraftToContractInput = (draft: ManualSearchProfileDraft): CreateManualSearchProfileInputV1 => ({
    name: draft.name,
    ...(draft.description.trim() ? { description: draft.description } : {}),
    searchConfig: draft.searchConfig,
    matchingPreferences: draft.matchingPreferences,
  });

  const handleSaveManualProfile = async (draft: ManualSearchProfileDraft, existingId: string | null) => {
    if (persistentSearchProfiles.persistentView) {
      if (!persistentSearchProfiles.active) throw new Error("consent_required");
      await persistentSearchProfiles.saveManual(draft, existingId);
      return;
    }
    const store = manualProfileStoreRef.current;
    const repositories = profileRepositoriesRef.current;
    if (!store || !repositories) throw new Error("profile repository unavailable");
    const epoch = sessionEpochRef.current;
    const input = manualDraftToContractInput(draft);
    if (existingId) {
      await repositories.manualSearchProfiles.update(existingId, input);
    } else {
      await repositories.manualSearchProfiles.create(input);
    }
    if (sessionEpochRef.current !== epoch) throw new ProfileSessionEndedError();
    refreshManualProfiles();
  };

  const handleDeleteManualProfile = async (id: string) => {
    if (persistentSearchProfiles.persistentView) {
      await persistentSearchProfiles.deleteManual(id);
      return;
    }
    const repositories = profileRepositoriesRef.current;
    if (!repositories) throw new Error("profile repository unavailable");
    const epoch = sessionEpochRef.current;
    await repositories.manualSearchProfiles.delete(id);
    if (sessionEpochRef.current !== epoch) throw new ProfileSessionEndedError();
    refreshManualProfiles();
  };

  const handleDuplicateManualProfile = async (id: string) => {
    if (persistentSearchProfiles.persistentView) {
      if (!persistentSearchProfiles.active) throw new Error("consent_required");
      await persistentSearchProfiles.duplicateManual(id);
      return;
    }
    const store = manualProfileStoreRef.current;
    const repositories = profileRepositoriesRef.current;
    if (!store || !repositories) throw new Error("profile repository unavailable");
    const source = store.get(id);
    if (!source) throw new Error("profile not found");
    const epoch = sessionEpochRef.current;
    await repositories.manualSearchProfiles.create({
      name: `${source.name} ${t("manualProfiles.copySuffix")}`,
      ...(source.description ? { description: source.description } : {}),
      searchConfig: source.searchConfig,
      matchingPreferences: source.matchingPreferences,
    });
    if (sessionEpochRef.current !== epoch) throw new ProfileSessionEndedError();
    refreshManualProfiles();
  };

  // JM-ATS-UNASSIGNED-UX-08: re-assign an unassigned ATS session profile to an
  // existing CV search profile. The adapter enforces hash/parent/capacity.
  const handleAssignUnassignedAts = async (
    cvHash: string,
    atsSessionId: string,
    targetSearchProfileId: string
  ) => {
    const repositories = profileRepositoriesRef.current;
    if (!repositories) throw new Error("profile repository unavailable");
    const epoch = sessionEpochRef.current;
    await repositories.atsSearchProfiles.assignUnassigned(cvHash, atsSessionId, targetSearchProfileId);
    if (sessionEpochRef.current !== epoch) throw new ProfileSessionEndedError();
    setCvProfileStoreVersion((version) => version + 1);
  };

  // Uebernimmt die Profilkonfiguration in die bestehende Suchmaske und startet
  // GENAU EINE Suche ueber den vorhandenen /api/jobs-Pfad: kein zweiter
  // Endpunkt, keine parallele Suche, kein CV, kein Modellaufruf durch die
  // Profilaktion selbst.
  const handleSearchWithManualProfile = (profile: ManualSearchProfile) => {
    const searchProfile = toSearchProfile(profile);
    handleProfileChange(searchProfile);
    handleSubmit(searchProfile);
    navigateInApp("/search");
  };

  const queueProfileSearch = (searchProfile: Profile) => {
    if (busyRef.current || pendingProfileSearchRef.current) {
      throw new Error(t("searchProfiles.searchBusy"));
    }
    if (!hasSearchCriteria(searchProfile)) {
      throw new Error(t("searchProfiles.searchMissingCriteria"));
    }
    pendingProfileSearchRef.current = searchProfile;
    handleProfileChange(searchProfile);
    navigateInApp("/search");
    setPendingProfileSearchToken((token) => token + 1);
  };

  const handleSearchPersistentProfile = (
    cvId: string,
    parent: CVSearchProfileV1,
    ats?: ATSSearchProfileV1
  ) => {
    if (!persistentSearchProfiles.persistentView) {
      throw new Error(t("searchProfiles.searchConsentRequired"));
    }
    if (parent.cvId !== cvId) {
      throw new Error(t("searchProfiles.searchInvalidCv"));
    }
    try {
      queueProfileSearch(buildPersistentProfileSearch(cvId, parent, ats));
    } catch (err) {
      if (err instanceof PersistentProfileSearchError) {
        const key = err.code === "invalid_cv"
          ? "searchProfiles.searchInvalidCv"
          : err.code === "invalid_parent"
            ? "searchProfiles.searchInvalidParent"
            : "searchProfiles.searchMissingCriteria";
        throw new Error(t(key));
      }
      throw err;
    }
  };

  // SEARCH-WORLD-04: schreibt beim Scrollen nur die CSS-Property
  // `--sw-progress` (kein State, kein Re-Rendering der App).
  const searchWorldRef = useSearchWorldMotion();

  const isSearching = phase === "searching" || phase === "scoring";
  const isMatching = phase === "matching";
  const canRematch = !!dataset && profilesEqual(dataset.profile, profile);
  const hasFoundJobs = !!dataset && foundJobs.length > 0;

  const hasResults = matches.length > 0 || foundJobs.length > 0;

  useEffect(() => {
    if (!hasResults) return;
    const element = document.querySelector<HTMLElement>(".search-sidebar--scrollable");
    if (!element) return;
    const navbar = document.querySelector<HTMLElement>("header.navbar");
    let offset = 0;

    const apply = () => {
      element.style.transform = offset ? `translateY(${-offset}px)` : "";
    };

    const maxOffset = () => {
      const rect = element.getBoundingClientRect();
      // rect.top moves with our transform; reconstruct the untransformed base
      // position so the limit remains correct at both menu ends.
      const baseTop = rect.top + offset;
      const available = window.innerHeight - baseTop - 16;
      return Math.max(0, rect.height - available);
    };

    const clampOffset = () => {
      const max = maxOffset();
      if (offset > max) {
        offset = max;
        apply();
      }
    };

    const syncNavbarState = () => {
      const hidden = Boolean(navbar?.classList.contains("scrolled"));
      element.dataset.navbarHidden = hidden ? "true" : "false";
      // The CSS top transition changes the available viewport space. Recompute
      // after the browser has applied the class/top change, then clamp without
      // creating a second independent scroll container.
      window.requestAnimationFrame(() => window.requestAnimationFrame(clampOffset));
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || window.matchMedia("(max-width: 899px)").matches) return;
      const max = maxOffset();
      if (max <= 0) return;
      const next = Math.max(0, Math.min(max, offset + event.deltaY));
      if (next === offset) return; // let natural page scrolling take over at a boundary
      event.preventDefault();
      offset = next;
      apply();
    };

    const onResize = () => {
      clampOffset();
    };
    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.propertyName === "top") clampOffset();
    };

    const observer = typeof MutationObserver === "undefined"
      ? null
      : new MutationObserver(syncNavbarState);
    syncNavbarState();
    element.addEventListener("wheel", onWheel, { passive: false });
    element.addEventListener("transitionend", onTransitionEnd);
    window.addEventListener("resize", onResize, { passive: true });
    observer?.observe(navbar ?? element, { attributes: true, attributeFilter: ["class"] });
    return () => {
      element.removeEventListener("wheel", onWheel);
      element.removeEventListener("transitionend", onTransitionEnd);
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
      delete element.dataset.navbarHidden;
      element.style.transform = "";
    };
  }, [hasResults]);

  const intelligencePhase = status?.type === "error"
    ? "error"
    : phase === "matching" || phase === "scoring"
      ? "matching"
      : isSearching
        ? "searching"
        : matches.length > 0
          ? "complete"
          : hasFoundJobs
            ? "jobs"
            : "idle";

  useEffect(() => {
    if (!hasFoundJobs || isSearching) {
      previousFoundJobsRef.current = false;
      return;
    }
    if (previousFoundJobsRef.current) return;
    previousFoundJobsRef.current = true;
    const summary = document.getElementById("search-results-summary");
    if (!summary || typeof summary.scrollIntoView !== "function") return;
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    summary.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [hasFoundJobs, isSearching]);

  const jumpToSearchResults = () => {
    setResultsExpandAllSignal((value) => value + 1);
    const reveal = () => {
      const section = document.getElementById("matches");
      if (!section) return;
      const reducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      section.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
      document.getElementById("matches-heading")?.focus({ preventScroll: true });
    };
    window.requestAnimationFrame(() => window.requestAnimationFrame(reveal));
  };

  // JOBMATCHER-PROFILE-ROUTING-FIX-01: Der Landing-Early-Return darf die
  // Profilseite nicht abfangen (Defensiv-Guard zusätzlich zur Route oben).
  // WICHTIG: /auth/callback muss vor diesem Early-Return behandelt werden,
  // damit AuthCallback den OIDC-Flow abwickeln kann.
  if (route === "landing" && !isSearching && !isProfile && !isAuthCallback && !isPrivacy && !isPrinciples && !isDevDashboard && !isDevUiComponents && !isDevDashboardV2 && !isDevDashboardV2Auth) {
    return (
      <div className="landing">
        <Navbar route="landing" onNavigate={navigateInApp} />
        <LandingHero />
      </div>
    );
  }

  // CV-UPLOAD-UX-07/08: Use the same explicit active-document ID as the
  // Dashboard. The boolean `document.selected` is still kept for Searchpage
  // multi-selection, but must not decide which profile lists are displayed.
  const listSourceDoc =
    cvState.documents.find((document) => document.id === cvState.selectedDocumentIds[0]) ??
    cvState.documents[0] ??
    null;
  const sessionListSourceLists = readCvProfileLists(listSourceDoc?.hash ?? null);
  const hydratedListSourceLists = listSourceDoc?.risCvId
    ? cvProfileHydration.byCvId[listSourceDoc.risCvId] ?? null
    : null;
  const selectedDurableCv = selectedDurableCvId
    ? persistentCvStorage.documents.find((document) => document.cvId === selectedDurableCvId) ?? null
    : null;
  const durableListSourceLists = selectedDurableCvId
    ? cvProfileHydration.byCvId[selectedDurableCvId] ?? null
    : null;
  const isDurableProfileContext = Boolean(selectedDurableCvId);
  const listSourceKey = isDurableProfileContext
    ? `durable-${selectedDurableCvId ?? "none"}`
    : listSourceDoc?.hash ?? null;
  const listSourceLists = isDurableProfileContext
    ? durableListSourceLists ?? EMPTY_CV_PROFILE_LISTS
    : mergeCvProfileLists(sessionListSourceLists, hydratedListSourceLists);
  const hasSessionProfileContext =
    cvState.step === "document-selected" && Boolean(listSourceDoc?.hash);
  const readyDurableCvs = persistentCvStorage.documents.filter(
    (document) => document.processingStatus === "ready"
  );
  const showDurableSearchPicker =
    isAuth &&
    identityVerified &&
    persistentCvStorage.enabled &&
    persistentSearchProfiles.active &&
    persistentCvStorage.consent?.consent?.status === "GRANTED" &&
    (isDurableProfileContext || !hasSessionProfileContext);
  const visibleAtsProfiles = selectedSavedSearchId
    ? listSourceLists.atsProfiles.filter(
        (entry) => entry.searchProfileId === selectedSavedSearchId
      )
    : [];
  const activeAtsEntry =
    listSourceLists.atsProfiles.find(
      (e) => e.id === activeAtsEntryId && e.searchProfileId === selectedSavedSearchId
    ) ?? null;
  const selectedSavedSearchEntry =
    listSourceLists.searchProfiles.find((entry) => entry.id === selectedSavedSearchId) ?? null;
  const selectedSavedSearchIsPersistent = isPersistentProfileEntry(selectedSavedSearchEntry);
  const selectedAtsIsPersistent = isPersistentProfileEntry(activeAtsEntry);
  const listSourceDocId = listSourceDoc?.id ?? null;
  // Keep selections only while they still belong to the active CV/hash. A
  // valid selection survives a store refresh (for example after saving an
  // edited profile); a removed or expired entry is cleared.
  useEffect(() => {
    const searchProfileIsValid = listSourceLists.searchProfiles.some(
      (entry) => entry.id === selectedSavedSearchId
    );
    const atsProfileIsValid = listSourceLists.atsProfiles.some(
      (entry) =>
        entry.id === activeAtsEntryId &&
        (entry.searchProfileId === selectedSavedSearchId || !entry.searchProfileId)
    );
    if (selectedSavedSearchId && !searchProfileIsValid) setSelectedSavedSearchId(null);
    if (activeAtsEntryId && !atsProfileIsValid) setActiveAtsEntryId(null);
  }, [listSourceDocId, selectedDurableCvId, listSourceLists, selectedSavedSearchId, activeAtsEntryId]);

  const searchCard = (
    <section className="card search-card">
      <SearchForm
        phase={phase}
        value={profile}
        onChange={handleProfileChange}
        onSubmit={handleSubmit}
        matching={isMatching}
        hasJobs={hasFoundJobs}
        rematch={canRematch}
        onWorkflowStart={handleCvUploadStart}
        onOpenBuilder={handleOpenCvBuilderImport}
        openCvUpload={new URLSearchParams(window.location.search).get("cv") === "upload"}
        manualProfiles={manualProfiles}
        authenticated={isAuth && identityVerified}
      />
      {/* CV-UPLOAD-UX-08: Box fuer gespeicherte Profile UNTER dem
          CV-Upload-Bereich (Suchmaske): Suchprofil + ATS-Profil waehlen,
          jeweils per kleinem Button direkt zum vorbefuellten Bearbeitungs-
          Step springen; darunter der Job-Search-Startbutton. */}
      {(showDurableSearchPicker ||
        isDurableProfileContext ||
        (cvState.step === "document-selected" &&
          listSourceDoc?.hash &&
          (listSourceLists.searchProfiles.length > 0 || listSourceLists.atsProfiles.length > 0))) && (
          <div className="cv-saved-profiles" role="region" aria-label={t("cv.profilesRegionAria")}>
            {showDurableSearchPicker && (
              <>
                <div className="field cv-saved-profiles__field">
                  <label htmlFor="cv-saved-durable-cv">{t("cvStorage.selectDurableCv")}</label>
                  <select
                    id="cv-saved-durable-cv"
                    value={selectedDurableCvId ?? ""}
                    disabled={
                      cvState.isProcessing ||
                      persistentCvStorage.loading ||
                      readyDurableCvs.length === 0
                    }
                    onChange={(event) => {
                      const cvId = event.target.value;
                      if (!cvId) {
                        clearDurableCvSelection();
                        return;
                      }
                      handleSelectDurableCv(cvId);
                    }}
                  >
                    <option value="">{t("cvStorage.selectDurableCvPlaceholder")}</option>
                    {readyDurableCvs.map((document) => (
                      <option key={document.cvId} value={document.cvId}>
                        {document.filename} · {document.cvId.slice(-8)}
                      </option>
                    ))}
                  </select>
                </div>
                {persistentCvStorage.loading && (
                  <p className="field-hint" role="status">{t("cvStorage.loading")}</p>
                )}
                {persistentCvStorage.error && (
                  <div role="alert">
                    <p className="field-error">{persistentCvStorage.error}</p>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => { void persistentCvStorage.refresh(); }}
                    >
                      {t("cvStorage.retry")}
                    </button>
                  </div>
                )}
                {!persistentCvStorage.loading &&
                  !persistentCvStorage.error &&
                  readyDurableCvs.length === 0 && (
                    <p className="field-hint">{t("cvStorage.empty")}</p>
                  )}
                {!selectedDurableCvId && readyDurableCvs.length > 0 && (
                  <p className="field-hint">{t("cvStorage.selectDurableHint")}</p>
                )}
              </>
            )}
            {isDurableProfileContext && (
              <p className="field-hint">
                {t("cvStorage.selectedProfilesTitle", {
                  name: selectedDurableCv?.filename ?? "CV",
                })}
              </p>
            )}
            {isDurableProfileContext && !durableListSourceLists && cvProfileHydration.loading && (
              <p className="field-hint" role="status">{t("searchProfiles.loading")}</p>
            )}
            {isDurableProfileContext && cvProfileHydration.error && (
              <div role="alert">
                <p className="field-error">{t("cvStorage.profileCountsError")}</p>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setPersistentProfilesVersion((version) => version + 1)}
                >
                  {t("cvStorage.retry")}
                </button>
              </div>
            )}
            {isDurableProfileContext &&
              durableListSourceLists &&
              listSourceLists.searchProfiles.length === 0 &&
              listSourceLists.atsProfiles.length === 0 &&
              !cvProfileHydration.loading &&
              !cvProfileHydration.error && (
                <p className="field-hint">{t("cvStorage.profileCountsEmpty")}</p>
              )}
            {listSourceLists.searchProfiles.length > 0 && (
              <div className="field cv-saved-profiles__field">
                <label htmlFor="cv-saved-search-profile">{t("cv.chooseSearchProfile")}</label>
                <div className="cv-saved-profiles__row">
                  <select
                    id="cv-saved-search-profile"
                    key={`search-profile-${listSourceKey}`}
                    value={selectedSavedSearchId ?? ""}
                    onChange={(e) => {
                      const newId = e.target.value || null;
                      setSelectedSavedSearchId(newId);
                      // Rule 4: Reset ATS selection if the current ATS profile 
                      // no longer belongs to the newly selected search profile.
                      if (activeAtsEntryId) {
                        const atsEntry = listSourceLists.atsProfiles.find(
                          (entry) => entry.id === activeAtsEntryId
                        );
                        if (atsEntry && atsEntry.searchProfileId !== newId) {
                          setActiveAtsEntryId(null);
                        }
                      }
                    }}
                    disabled={cvState.isProcessing}
                  >
                    <option value="">{t("cv.choosePlaceholder")}</option>
                    {listSourceLists.searchProfiles.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.name}
                      </option>
                    ))}
                  </select>
                  {!selectedSavedSearchIsPersistent && (
                    <button
                      type="button"
                      className="btn-ghost cv-saved-profiles__edit"
                      disabled={!selectedSavedSearchId || cvState.isProcessing}
                      onClick={editSavedSearchProfile}
                    >
                      {t("cv.editShort")}
                    </button>
                  )}
                </div>
              </div>
            )}
            {visibleAtsProfiles.length > 0 && (
              <div className="field cv-saved-profiles__field">
                <label htmlFor="cv-saved-ats-profile">{t("cv.chooseAtsProfile")}</label>
                <div className="cv-saved-profiles__row">
                  <select
                    id="cv-saved-ats-profile"
                    key={`ats-profile-${listSourceKey}-${selectedSavedSearchId ?? "none"}`}
                    value={activeAtsEntryId ?? ""}
                    onChange={(e) => {
                      const newId = e.target.value || null;
                      setActiveAtsEntryId(newId);
                      // Rule 7: Safe assignment for unassigned profiles.
                      if (newId && selectedSavedSearchId && listSourceDoc?.hash) {
                        const entry = listSourceLists.atsProfiles.find(ev => ev.id === newId);
                        if (entry && !entry.searchProfileId) {
                          assignCvAtsProfileToSearchProfile(listSourceDoc.hash, newId, selectedSavedSearchId);
                        }
                      }
                    }}
                    disabled={cvState.isProcessing}
                  >
                    <option value="">{t("cv.choosePlaceholder")}</option>
                     {visibleAtsProfiles.map((entry) => (
                        <option key={entry.id} value={entry.id}>
                          {entry.name}{!entry.searchProfileId ? ` ${t("cv.atsUnassigned")}` : ""}</option>
                      ))}
                  </select>
                  {!selectedAtsIsPersistent && (
                    <button
                      type="button"
                      className="btn-ghost cv-saved-profiles__edit"
                      disabled={!activeAtsEntryId || cvState.isProcessing}
                      onClick={editSavedAtsProfile}
                    >
                      {t("cv.editShort")}
                    </button>
                  )}
                </div>
              </div>
            )}
            {/* CV-UPLOAD-UX-10: Start erst mit gewaehltem Suchprofil;
                Hinweis, solange nichts ausgewaehlt ist */}
            {listSourceLists.searchProfiles.length > 0 && (
              <>
                <button
                  type="button"
                  className="cv-continue-btn cv-saved-profiles__start"
                  onClick={startSearchWithSavedProfile}
                  disabled={cvState.isProcessing || !selectedSavedSearchId || isSearching || isMatching}
                >
                  <span className="btn-label">{isSearching ? t("search.searching") : t("cv.startSearch")}</span>
                  {isSearching && <span className="spinner" />}
                </button>
                {!selectedSavedSearchId && (
                  <p className="cv-saved-profiles__hint">{t("cv.startSearchHint")}</p>
                )}
              </>
            )}
          </div>
        )}
      <JobSources jobs={foundJobs} />
      <div className="model-divider" aria-hidden="true" />
      <ModelSelector
        state={modelsState}
        models={models}
        defaultModel={defaultModel}
        recommendedModel={recommendedModel}
        value={effectiveModel}
        onChange={handleModelChange}
        disabled={isSearching || isMatching || cvState.isProcessing}
        attention={modelExhausted}
      />
      <Status status={status} />
    </section>
  );

  // CV Processing UI - rendered when CV flow is active
  // BUG-14..19 + CV-UPLOAD-UX-02: EIN gemeinsames Overlay für den
  // CV-Verarbeitungs-Workflow auf ALLEN Viewports (Inhalt wechselt je nach
  // cvState.step), ab der Einwilligung.
  // Inline bleiben:
  // - document-selected (CV-Liste): sie ist der Einstiegspunkt und bleibt ohne
  //   Backdrop sichtbar, damit der bestehende Upload-/Schnellsuch-Pfad
  //   (CvUpload -> "Speichern") ungestoert funktioniert.
  // ATS-HOLOGRAPHIC-STUDIO-01: Button-Text ist jetzt "Speichern" (i18n cv.confirm).
  // FUNKTION BEIBEHALTEN (dokumentiert): cv.confirm -> onConfirm in App.tsx
  // speichert das Suchprofil (saveCvSearchProfile) und wechselt anschliessend
  // auf step "goal-selection". Die Jobsuche wird NICHT automatisch gestartet —
  // sie laeuft erst ueber den Goal-Step (executeGoal -> Suche). "Speichern"
  // beschreibt das Verhalten damit korrekt.
  // - consent-required im geschlossenen Zustand (ausstehend + "Einwilligung anzeigen").
  // - ats-complete (ATSModal ist selbst ein Overlay — kein verschachtelter Modal-Stack).
  const cvOverlayActive =
    cvState.step !== "document-selected" &&
    !(cvState.step === "consent-required" && consentDismissed) &&
    cvState.step !== "ats-complete";

  // SEARCH-SCROLL-REGRESSION-01 (Root Cause, verifiziert):
  // `cvOverlayActive` ist auch fuer step "idle" TRUE (die Bedingung filtert
  // nur document-selected / consent-dismissed / ats-complete). Der Dialog ist
  // aber nur bei step !== "idle" wirklich sichtbar — das alte Rendering
  // hatte deshalb den zusaetzlichen Guard `step !== "idle"`. Der Scroll-Lock
  // (CV-MODAL-ISOLATION-01) war nur an `cvOverlayActive` gekoppelt und hat
  // dadurch schon beim Laden von /search `body.style.overflow = "hidden"`
  // gesetzt: die Seite war nicht mehr scrollbar. Lock + Portal binden sich
  // jetzt an den WIRKLICH geoeffneten Dialog.
  const cvDialogOpen = cvState.step !== "idle" && cvOverlayActive;

  // CV-UPLOAD-UX-09: Overlay in JEDEM Step schliessen (X im Karten-Kopf).
  // Zustand + Dokumente bleiben erhalten; Ziel = Dokumentliste inline unter
  // der Suchmaske (bzw. idle, wenn keine Dokumente). Im Consent-Step zaehlt
  // Schliessen als "ausstehend" (wieder oeffnbar, wie Abbrechen).
  const handleCvWorkflowClose = () => {
    // Invalidate extraction/hash/model continuations. The current File may be
    // reopened later, but a closed workflow must not be resurrected by a late
    // async result from its previous run.
    cvOperationRef.current = null;
    profileSaveOperationRef.current = null;
    setProfileSaveBusy(false);
    setEditingSearchName(null);
    if (cvState.step === "consent-required") {
      // Im Consent-Step zaehlt Schliessen als "ausstehend" (wieder oeffnbar
      // ueber "Einwilligung anzeigen") — kein Step-Wechsel.
      setConsentDismissed(true);
    } else {
      setCvState((prev) => ({
        ...prev,
        step: prev.documents.length > 0 ? "document-selected" : "idle",
        isProcessing: false,
      }));
    }

    // CL-03: A CV added from the cover-letter assistant returns to that
    // assistant with the job, review and new document context preserved.
    if (pendingLetterContext) {
      const pending = pendingLetterContext;
      setPendingLetterContext(null);
      setLetterJob({
        job: pending.job,
        prepare: pending.prepare,
        context: pending.context,
      });
    }
  };

  // CV-MODAL-ISOLATION-01: A11y + Isolation des Dialogs.
  // - Hintergrundscrollen sperren, solange der Dialog offen ist.
  // - Escape schliesst den Dialog.
  // - Fokus in den Dialog beim Öffnen, Rückgabe des Fokus beim Schliessen.
  const cvDialogOpenRef = useRef(cvDialogOpen);
  cvDialogOpenRef.current = cvDialogOpen;
  const cvCloseRef = useRef(handleCvWorkflowClose);
  cvCloseRef.current = handleCvWorkflowClose;
  const cvPreviousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!cvDialogOpen) return;
    cvPreviousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    // Zentraler Lock (Zaehler): sichert den Originalwert und gibt ihn beim
    // letzten Freigeben exakt wieder her — auch bei konkurrierenden Locks.
    acquireBodyScrollLock();

    // Fokus in den Dialog (Karte hat tabIndex={-1} + ref). Verzoegert auf
    // den naechsten Tick, damit der Portal-Commit abgeschlossen ist.
    window.setTimeout(() => cvWorkflowRef.current?.focus(), 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        cvCloseRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      releaseBodyScrollLock();
      // Fokusrueckgabe: das vorherige Element kann durch das Step-Wechsel-
      // Re-Rendering bereits aus dem DOM entfernt worden sein — dann faellt
      // der Fokus auf das CV-Panel zurueck (tabIndex -1), nicht auf body.
      // Verzoegert (0-ms-Task), damit die Folgerenderung abgeschlossen ist.
      window.setTimeout(() => {
        const previous = cvPreviousFocusRef.current;
        // body ist kein sinnvolles Fokusziel (kein Fokusursprung) — dann auf
        // das CV-Panel ausweichen.
        if (previous && previous !== document.body && previous.isConnected) {
          previous.focus();
          return;
        }
        document.getElementById("cv-panel")?.focus();
      }, 0);
    };
  }, [cvDialogOpen]);

  const cvProcessingCard = (
    <section
      ref={cvWorkflowRef}
      tabIndex={-1}
      className="card cv-processing-card"
      aria-labelledby="cv-processing-title"
    >
      <div className="cv-processing-card__head">
        <h2 id="cv-processing-title" className="cv-processing-title">{cvState.step === "skill-selection" && cvState.processingGoal === "ats"
          ? t("cv.statusTitleSkillSelection")
          : t("cv.statusTitle")}</h2>
        {/* CV-UPLOAD-UX-09: Schliessen in jedem Overlay-Step */}
        {cvDialogOpen && (
          <div className="cv-processing-card__head-actions">
            {pendingLetterContext && (
              <button
                type="button"
                className="cv-return-letter"
                onClick={handleCvWorkflowClose}
              >
                {t("cv.returnToLetter")}
              </button>
            )}
            <button
              type="button"
              className="cv-processing-card__close"
              aria-label={t("cv.workflowClose")}
              onClick={handleCvWorkflowClose}
            >
              ×
            </button>
          </div>
        )}
      </div>

      <CvProcessingStatus step={cvState.step} error={cvState.error} documentName={cvState.documents.find((d) => d.id === cvState.selectedDocumentIds[0])?.name ?? null} />

      {/* CV-UPLOAD-UX-03: Anzeige = tatsaechliche Reihenfolge: Optionen
          (Anonymisierung) VOR Modellwahl VOR Profil-Erstellung (erster
          Modell-Call); profile-ready zeigt ERSTMALS "Profil" als abgeschlossen
          bzw. aktuell (zuvor Fallback auf "document"). */}
      <CvProcessingSteps currentStep={
        cvState.step === "document-selected" ? "document" :
        cvState.step === "consent-required" || cvState.step === "consent-given" ? "consent" :
        cvState.step === "creating-profile" ? "anonymization" :
        cvState.step === "model-selection" ? "model" :
        cvState.step === "anonymizing" ? "profile" :
        cvState.step === "profile-ready" ? "profile" :
        cvState.step === "goal-selection" ? "goal" :
        cvState.step === "skill-selection" ? "skill" :
        // CV-UPLOAD-UX-05: Verbesserung/Re-Analyse/Match-Impact mappen auf
        // ihre eigenen Schritte (statt alle auf "target")
        cvState.step === "ats-processing" || cvState.step === "ats-model-recovery" ? "target" :
        cvState.step === "ai-searching" ? "processing" :
        cvState.step === "improvement-selection" ? "improvement" :
        cvState.step === "improving" ? "processing" :
        cvState.step === "improved" ? "complete" :
        cvState.step === "reanalysis" ? "reanalysis" :
        cvState.step === "comparison" ? "complete" :
        cvState.step === "match-impact-select" ? "match-impact" :
        cvState.step === "success" ? "complete" : "document"
      } />

      {/* BUG-07: Die Liste bleibt auch im Consent-Schritt sichtbar (disabled),
          damit das hochgeladene Dokument nach dem Schließen des Overlays
          erhalten und sichtbar bleibt. */}

      {(cvState.step === "document-selected" || cvState.step === "consent-required") && (
        <CvDocumentList
          documents={cvState.documents}
          onSelect={handleSelectCvDocument}
          onRemove={handleRemoveCvDocument}
          onAddFiles={handleAddCvFiles}
          onProcess={handleCvProcess}
          onSearch={handleSearchWithSelectedCvs}
          onShowProfiles={setProfilesDocId}
          onRemoveData={handleCvRemoveData}
          disabled={cvState.isProcessing || cvState.step !== "document-selected"}
          processing={cvState.isProcessing}
          searching={isSearching || isMatching}
        />
      )}

      {cvState.step === "consent-required" && (
        consentDismissed ? (
          <div className="cv-consent-pending" role="status">
            <p>{t("cv.consentPending")}</p>
            <button
              type="button"
              className="cv-continue-btn"
              onClick={() => setConsentDismissed(false)}
              disabled={cvState.isProcessing}
            >
              {t("cv.showConsent")}
            </button>
          </div>
        ) : (
          <CvConsentGate
            fileName={cvState.documents.find((d) => cvState.selectedDocumentIds.includes(d.id))?.name ?? cvState.documents[0]?.name ?? ""}
            onAccept={handleCvConsentAccept}
            onCancel={handleCvConsentCancel}
            processingInfo={cvState.processingGoal === "ats" ? t("cv.goalATSLabel") : t("cv.goalAISearchLabel")}
            externalAI={true}
            disabled={cvState.isProcessing}
          />
        )
      )}

      {cvState.step === "model-selection" && (
        <div className="cv-model-selection" role="region" aria-labelledby="cv-model-selection-title">
          <h3 id="cv-model-selection-title" className="cv-model-selection__title">
            {t("cv.modelSelect")}
          </h3>
          <p className="cv-model-selection__description">{t("cv.modelSelectDescription")}</p>
          {cvState.error && cvState.errorBackStep === "model-selection" && (
            <p className="alert alert-error" role="alert">
              {cvState.error}
            </p>
          )}
          <ModelSelector
            state={modelsState}
            models={models}
            defaultModel={defaultModel}
            recommendedModel={recommendedModel}
            value={effectiveModel}
            onChange={handleModelChange}
            disabled={cvState.isProcessing || isSearching || isMatching}
            attention={modelExhausted}
          />
          {cvState.isProcessing && (
            <p className="cv-model-selection__locked">{t("cv.modelSelectionLocked")}</p>
          )}
          <div className="cv-model-selection__actions">
            {/* CV-UPLOAD-UX-03: Weiter startet jetzt direkt die Verarbeitung
                (anonymizing): Anonymisierungs-Modus wurde im Schritt davor
                (creating-profile) festgelegt — Anonymisierung erfolgt vor dem
                ersten Modell-Call. */}
            <button
              type="button"
              className="cv-continue-btn"
              onClick={() => {
                const selectedDoc = cvState.documents.find((d) => d.id === cvState.selectedDocumentIds[0]);
                if (selectedDoc) handleCvContinue(selectedDoc);
              }}
              disabled={cvState.isProcessing || modelsState !== "ready" || !effectiveModel}
            >
              {cvState.isProcessing ? t("cv.continueProcessing") : t("cv.processWithModel")}
              {cvState.isProcessing && <span className="spinner" />}
            </button>
            {/* BUG-11: klarer Zurückweg, CV-State bleibt erhalten */}
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setCvState((prev) => ({ ...prev, step: "creating-profile" }))}
              disabled={cvState.isProcessing}
            >
              {t("cv.backToOptions")}
            </button>
          </div>
        </div>
      )}

      {cvState.step === "creating-profile" && (
        <>
          {/* CV-UPLOAD-UX-03: Optionen inkl. Anonymisierungs-Modus kommen VOR
              der Modellwahl — die Anonymisierung wird damit festgelegt, bevor
              irgendein Modell-Call erfolgen kann (Privacy Boundary). */}
          <CvAnonymizationChoice
            value={cvState.anonymizationMode}
            onChange={handleAnonymizationChange}
            disabled={cvState.isProcessing}
          />
          <CvGoalSelection
            value={cvState.processingGoal}
            onChange={handleGoalChange}
            disabled={cvState.isProcessing}
          />
          <div className="cv-continue-actions">
            <button
              type="button"
              className="cv-continue-btn"
              onClick={() => setCvState((prev) => ({ ...prev, step: "model-selection" }))}
              disabled={cvState.isProcessing}
            >
              {t("cv.continue")}
            </button>
            {/* BUG-11: klarer Zurückweg, CV-State bleibt erhalten */}
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setCvState((prev) => ({ ...prev, step: "document-selected" }))}
              disabled={cvState.isProcessing}
            >
              {t("cv.backToDocuments")}
            </button>
          </div>
        </>
      )}

      {cvState.step === "anonymizing" && (
        <div className="cv-anonymizing" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <p>{cvState.anonymizationMode === "anonymized" ? t("cv.anonymizingText") : t("cv.preparingProfile")}</p>
        </div>
      )}

      {cvState.step === "profile-ready" && cvState.suggestedProfile && (
        <CvProfileResult
          suggested={cvState.suggestedProfile}
          busy={cvState.isProcessing || profileSaveBusy}
          loadingLabel={t("cv.savingProfile")}
          error={cvProfileSaveError}
          storageChoice={profileStorageChoice}
          onStorageChoiceChange={handleProfileStorageChoiceChange}
          persistentAvailable={profileStorageAvailable}
          persistentUnavailableReason={profileStorageReason === "durable-cv"
            ? t("profileStorage.durableCvRequired")
            : t("profileStorage.consentRequired")}
          canEnablePersistent={Boolean(activeCvDocument?.risCvId) &&
            persistentSearchProfiles.available &&
            persistentSearchProfiles.consent?.grantAllowed === true}
          onEnablePersistent={async () => { await persistentSearchProfiles.grantConsent(); }}
          // CV-PROFILE-LISTS-03/05 + CV-UPLOAD-UX-08: im Edit-Modus der
          // bestehende Name; sonst Vorschlag "<Zielrolle> - Profil<n>"
          defaultName={
            editingSearchName ??
            `${
              cvState.suggestedProfile.targetRoles[0] || "Profil"
            } - Profil${
              readCvProfileLists(
                cvState.documents.find((d) => d.id === cvState.selectedDocumentIds[0])?.hash ?? null
              ).searchProfiles.length + 1
            }`
          }
          onConfirm={(profile, profileName) => {
            // CV-PROFILE-LISTS-01/08 + JM-RIS-CV-DERIVED-PROFILE-STORAGE-01:
            // session profiles remain local; durable profiles use the separate
            // search-profile consent and the existing RIS cvId.
            const doc = cvState.documents.find((d) => d.id === cvState.selectedDocumentIds[0]);
            const epoch = sessionEpochRef.current;
            const operation = {};
            profileSaveOperationRef.current = operation;
            setCvProfileSaveError(null);
            setProfileSaveBusy(true);
            void (async () => {
              try {
                if (profileStorageChoice === "persistent") {
                  if (!doc?.risCvId || !persistentSearchProfiles.active) {
                    setCvProfileSaveError(t("profileStorage.errorPersistent"));
                    return;
                  }
                  try {
                    const saved = await persistentSearchProfiles.createCv(doc.risCvId, {
                      name: profileName,
                      searchConfig: profileToSearchConfiguration(profile),
                    });
                    if (sessionEpochRef.current !== epoch || profileSaveOperationRef.current !== operation) return;
                    setDurableSearchProfileId(saved.searchProfileId);
                    setDurableParentSearchProfileId(saved.searchProfileId);
                    setDurableSearchProfiles((current) =>
                      current.some((item) => item.searchProfileId === saved.searchProfileId)
                        ? current
                        : [...current, saved]
                    );
                    setSelectedSavedSearchId(null);
                    setCvStorageMode("persistent");
                    setPersistentProfilesFocusCvId(doc.risCvId);
                    setPersistentProfilesVersion((version) => version + 1);
                    setStatus({ type: "info", message: t("profileStorage.savedPersistent") });
                  } catch {
                    if (sessionEpochRef.current === epoch && profileSaveOperationRef.current === operation) {
                      setCvProfileSaveError(t("profileStorage.errorPersistent"));
                    }
                    return;
                  }
                } else if (doc?.hash) {
                  const repositories = profileRepositoriesRef.current;
                  if (!repositories) {
                    setStatus({ type: "error", message: t("cv.errorProfileSave") });
                    return;
                  }
                  try {
                    const saved = await repositories.cvSearchProfiles.create(doc.hash, {
                      name: profileName,
                      searchConfig: profile,
                    });
                    if (sessionEpochRef.current !== epoch || profileSaveOperationRef.current !== operation) return;
                    setDurableSearchProfileId(null);
                    setSelectedSavedSearchId(saved.sessionId);
                    setCvProfileStoreVersion((version) => version + 1);
                    setCvStorageMode("session");
                    setStatus({ type: "info", message: t("profileStorage.savedSession") });
                  } catch (error) {
                    if (error instanceof ProfileSessionEndedError) return;
                    if (sessionEpochRef.current === epoch && profileSaveOperationRef.current === operation) {
                      setCvProfileSaveError(
                        (error as { code?: string })?.code === "capacity_exceeded"
                          ? t("cv.errorProfileCapacity")
                          : t("cv.errorProfileSave")
                      );
                    }
                    return;
                  }
                }
                if (sessionEpochRef.current !== epoch || profileSaveOperationRef.current !== operation) return;
                setCvProfileSaveError(null);
                setEditingSearchName(null);
                setCvState((prev) => ({
                  ...prev,
                  cvProfile: profile,
                  step: "goal-selection",
                  // suggestedProfile bleibt erhalten: der Skill-Auswahl-Step
                  // benötigt die extrahierten Skills (BUG-16).
                  fallbackNote: false,
                }));
              } finally {
                if (profileSaveOperationRef.current === operation) {
                  profileSaveOperationRef.current = null;
                  setProfileSaveBusy(false);
                }
              }
            })();
          }}
          onBack={() => {
            profileSaveOperationRef.current = null;
            setProfileSaveBusy(false);
            setCvProfileSaveError(null);
            setEditingSearchName(null);
            setCvState((prev) => ({
              ...prev,
              step: "document-selected",
              suggestedProfile: null,
              fallbackNote: false,
            }));
          }}
        />
      )}

      {cvState.step === "goal-selection" && (
        <div className="cv-goal-execution" role="region" aria-labelledby="cv-goal-execution-title">
          <h3 id="cv-goal-execution-title" className="cv-goal-execution__title">
            {t("cv.goalExecutionTitle")}
          </h3>
          <p className="cv-goal-execution__description">{t("cv.goalExecutionDescription")}</p>
          {durableSearchProfileId && (
            <p className="field-hint cv-durable-save-status" role="status">
              {t("profileStorage.savedPersistent")}
            </p>
          )}
          <CvGoalSelection
            value={cvState.processingGoal}
            onChange={handleGoalChange}
            disabled={cvState.isProcessing}
          />
          <div className="cv-goal-execution__actions">
            <button
              type="button"
              className="cv-continue-btn"
              onClick={handleGoalExecute}
              disabled={cvState.isProcessing}
            >
              {cvState.isProcessing ? t("cv.executingGoal") : t("cv.executeGoal")}
              {cvState.isProcessing && <span className="spinner" />}
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setCvState((prev) => ({ ...prev, step: "profile-ready" }))}
              disabled={cvState.isProcessing}
            >
              {t("cv.backToProfile")}
            </button>
          </div>
        </div>
      )}

      {/* CV-UPLOAD-UX-04: Skills-Auswahl gilt fuer BEIDE Ziele (ATS +
          KI-Jobsuche) — die Ausfuehrung startet erst nach der Bestaetigung
          der Skills. */}
      {cvState.step === "skill-selection" && cvState.suggestedProfile && (
        <div className="cv-skill-selection" role="region" aria-labelledby="cv-skill-selection-title">
          <h3 id="cv-skill-selection-title" className="cv-skill-selection__title">
            {cvState.processingGoal === "ats" ? t("cv.skillSelectTitleAts") : t("cv.skillSelectTitle")}
          </h3>
          <p className="cv-skill-selection__description">
            {cvState.processingGoal === "ats" ? t("cv.skillSelectDescriptionAts") : t("cv.skillSelectDescription")}
          </p>
          <p className="cv-skill-selection__count" role="status">
            {t("cv.skillSelectCount", {
              selected: cvState.selectedSkills.length,
              total: cvState.suggestedProfile.skills.length,
            })}
          </p>
          {/* CV-PROFILE-LISTS-01/05: Name fuer den ATS-Profil-Eintrag (Liste
              des CVs) — ganz oben in der Eingabereihenfolge des Steps */}
          {cvState.processingGoal === "ats" && (
            <div className="field">
              <label htmlFor="cv-ats-profile-name">{t("cv.atsProfileNameLabel")}</label>
              <input
                id="cv-ats-profile-name"
                type="text"
                value={atsProfileName}
                onChange={(e) => setAtsProfileName(e.target.value)}
                disabled={cvState.isProcessing}
                maxLength={200}
                autoComplete="off"
                placeholder={t("cv.atsProfileNamePlaceholder")}
                // CV-PROFILE-LISTS-03: Klick markiert den ganzen Vorschlag
                onFocus={(e) => e.currentTarget.select()}
              />
            </div>
          )}
          {cvState.processingGoal === "ats" && (
            <>
              <ProfileStorageChoice
                value={profileStorageChoice}
                onChange={handleProfileStorageChoiceChange}
                persistentAvailable={profileStorageAvailable}
                persistentUnavailableReason={
                  profileStorageReason === "durable-cv"
                    ? t("profileStorage.durableCvRequired")
                    : t("profileStorage.consentRequired")
                }
                canEnablePersistent={Boolean(activeCvDocument?.risCvId) &&
                  persistentSearchProfiles.available &&
                  persistentSearchProfiles.consent?.grantAllowed === true}
                onEnablePersistent={async () => { await persistentSearchProfiles.grantConsent(); }}
                disabled={cvState.isProcessing}
              />
              {profileStorageChoice === "persistent" && (
                <div className="field">
                  <label htmlFor="cv-ats-durable-parent">{t("cv.atsParentLabel")}</label>
                  {durableSearchProfilesLoading ? (
                    <p className="field-hint" role="status">{t("searchProfiles.loading")}</p>
                  ) : durableSearchProfilesError ? (
                    <div role="alert">
                      <p className="field-error">{durableSearchProfilesError}</p>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => setDurableProfilesReloadToken((token) => token + 1)}
                        disabled={cvState.isProcessing}
                      >
                        {t("cv.atsParentRetry")}
                      </button>
                    </div>
                  ) : durableSearchProfiles.length === 0 ? (
                    <p className="field-hint">{t("cv.atsNoDurableParent")}</p>
                  ) : (
                    <select
                      id="cv-ats-durable-parent"
                      value={durableParentSearchProfileId}
                      onChange={(event) => setDurableParentSearchProfileId(event.target.value)}
                      disabled={cvState.isProcessing}
                    >
                      <option value="">{t("cv.atsParentPlaceholder")}</option>
                      {durableSearchProfiles.map((profile) => (
                        <option key={profile.searchProfileId} value={profile.searchProfileId}>
                          {profile.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </>
          )}
          {/* CV-UPLOAD-UX-06: Bulk-Auswahl — alle Skills selektieren bzw.
              abwaehlen (Default beim Betreten: alle selektiert). */}
          <div className="cv-skill-selection__bulk-actions">
            <button
              type="button"
              className="btn-ghost cv-skill-selection__bulk-btn"
              onClick={() => handleSkillSelectionChange([...(cvState.suggestedProfile?.skills ?? [])])}
              disabled={cvState.isProcessing}
            >
              {t("cv.selectAll")}
            </button>
            <button
              type="button"
              className="btn-ghost cv-skill-selection__bulk-btn"
              onClick={() => handleSkillSelectionChange([])}
              disabled={cvState.isProcessing}
            >
              {t("cv.deselectAll")}
            </button>
          </div>
          <div className="cv-skill-selection__list" role="listbox" aria-label={t("cv.skillSelectTitle")}>
            {cvState.suggestedProfile.skills.map((skill, index) => (
              <label key={index} className={`cv-skill-selection__item${cvState.selectedSkills.includes(skill) ? " selected" : ""}`}>
                <input
                  type="checkbox"
                  checked={cvState.selectedSkills.includes(skill)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      handleSkillSelectionChange([...cvState.selectedSkills, skill]);
                    } else {
                      handleSkillSelectionChange(cvState.selectedSkills.filter(s => s !== skill));
                    }
                  }}
                  disabled={cvState.isProcessing}
                  className="cv-skill-selection__checkbox"
                  aria-label={skill}
                />
                <span className="cv-skill-selection__label">{skill}</span>
              </label>
            ))}
          </div>
          <div className="cv-skill-selection__add">
            <input
              type="text"
              placeholder={t("cv.skillSelectPlaceholder")}
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.currentTarget.value.trim()) {
                  const newSkill = e.currentTarget.value.trim();
                  if (!cvState.selectedSkills.includes(newSkill)) {
                    handleSkillSelectionChange([...cvState.selectedSkills, newSkill]);
                  }
                  e.currentTarget.value = "";
                }
              }}
              disabled={cvState.isProcessing}
              className="cv-skill-selection__input"
              aria-label={t("cv.skillSelectAdd")}
            />
          </div>
          {cvState.selectedSkills.length === 0 && (
            <p className="cv-skill-selection__error">{t("cv.skillSelectNoSkills")}</p>
          )}
          <div className="cv-skill-selection__actions">
            <button
              type="button"
              className="cv-continue-btn"
              onClick={handleSkillSelectionConfirm}
              disabled={
                cvState.isProcessing ||
                cvState.selectedSkills.length === 0 ||
                (cvState.processingGoal === "ats" && !atsProfileName.trim()) ||
                (cvState.processingGoal === "ats" &&
                  profileStorageChoice === "persistent" &&
                  durableSearchProfilesLoading)
              }
            >
              {cvState.isProcessing ? t("cv.executingGoal") : t("cv.skillSelectContinue")}
              {cvState.isProcessing && <span className="spinner" />}
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setCvState((prev) => ({ ...prev, step: "goal-selection", selectedSkills: [] }))}
              disabled={cvState.isProcessing}
            >
              {t("cv.backToProfile")}
            </button>
          </div>
        </div>
      )}

      {cvState.step === "improvement-selection" && cvState.improvementRecommendations && (
        <div className="cv-improvement-execution" role="region" aria-labelledby="cv-improvement-title">
          <h3 id="cv-improvement-title" className="cv-improvement__title">
            {t("cv.improvementTitle")}
          </h3>
          <p className="cv-improvement__description">{t("cv.improvementDescription")}</p>
          <p className="cv-improvement__select-label">{t("cv.improvementSelectLabel")}</p>
          <div className="cv-improvement__options" role="listbox" aria-label={t("cv.improvementSelectLabel")}>
            {cvState.improvementRecommendations.map((rec) => (
              <label
                key={rec.requirementId}
                className={`cv-improvement__option${cvState.selectedImprovementIds.includes(rec.requirementId) ? " selected" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={cvState.selectedImprovementIds.includes(rec.requirementId)}
                  onChange={() => {
                    const newIds = cvState.selectedImprovementIds.includes(rec.requirementId)
                      ? cvState.selectedImprovementIds.filter((id) => id !== rec.requirementId)
                      : [...cvState.selectedImprovementIds, rec.requirementId];
                    handleImprovementSelectionChange(newIds);
                  }}
                  disabled={cvState.isProcessing}
                  className="cv-improvement__checkbox"
                  aria-label={`${rec.changeTypeLabel}: ${rec.proposedChange}`}
                />
                <div className="cv-improvement__option-content">
                  <span className="cv-improvement__label">{rec.changeTypeLabel}</span>
                  <span className="cv-improvement__description">{rec.proposedChange}</span>
                  <span className="cv-improvement__rationale">{rec.rationale}</span>
                </div>
              </label>
            ))}
          </div>
          <div className="cv-improvement__actions">
            <button
              type="button"
              className="cv-continue-btn"
              onClick={handleImprovementExecute}
              disabled={cvState.isProcessing || cvState.selectedImprovementIds.length === 0}
            >
              {cvState.isProcessing ? t("cv.applyingImprovement") : t("cv.applyImprovement")}
              {cvState.isProcessing && <span className="spinner" />}
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleImprovementBack}
              disabled={cvState.isProcessing}
            >
              {t("cv.backToGoalSelection")}
            </button>
          </div>
        </div>
      )}

      {cvState.step === "improved" && cvState.improvementResult && (
        <div className="cv-improved" role="region" aria-labelledby="cv-improved-title">
          <h3 id="cv-improved-title" className="cv-improved__title">
            {t("cv.improvementApplied")}
          </h3>
          <p className="cv-improved__message">
            {t("cv.improvementAppliedCountMsg", { count: cvState.improvementResult.appliedCount })}
          </p>
          {cvState.improvementResult.appliedRecommendations.length > 0 && (
            <div className="cv-improved__applied">
              <h4>{t("cv.improvementAppliedSkills", { skills: cvState.improvementResult.appliedRecommendations.join(", ") })}</h4>
            </div>
          )}
          <div className="cv-improved__actions">
            <button
              type="button"
              className="cv-continue-btn"
              onClick={handleReanalysisExecute}
              disabled={cvState.isProcessing}
            >
              {cvState.isProcessing ? t("cv.reanalysisRunning") : t("cv.reanalysisTitle")}
              {cvState.isProcessing && <span className="spinner" />}
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleImprovementBack}
              disabled={cvState.isProcessing}
            >
              {t("cv.backToGoalSelection")}
            </button>
          </div>
        </div>
      )}

      {cvState.step === "ats-processing" && (
        <div className="cv-ats-processing" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <p>{t("cv.atsProcessing")}</p>
        </div>
      )}

      {/* BUG-22: ATS-Recovery am ATS-Punkt — Modell wechseln, nur ATS erneut starten. */}
      {cvState.step === "ats-model-recovery" && (
        <div className="cv-ats-recovery" role="alert">
          <p className="alert alert-error">{cvState.error}</p>
          <div className="cv-model-selection" role="region" aria-labelledby="cv-ats-model-recovery-title">
            <h3 id="cv-ats-model-recovery-title" className="cv-model-selection__title">
              {t("cv.modelSelect")}
            </h3>
            <ModelSelector
              state={modelsState}
              models={models}
              defaultModel={defaultModel}
              recommendedModel={recommendedModel}
              value={effectiveModel}
              onChange={handleModelChange}
              disabled={cvState.isProcessing || isSearching || isMatching}
              attention={true}
            />
          </div>
          <div className="cv-continue-actions">
            <button
              type="button"
              className="cv-continue-btn"
              onClick={() => {
                setCvState((prev) => ({ ...prev, step: "ats-processing", isProcessing: true, error: null }));
                void runAtsProcessing(t);
              }}
              disabled={cvState.isProcessing}
            >
              {cvState.isProcessing ? t("cv.atsProcessing") : t("cv.atsRetry")}
              {cvState.isProcessing && <span className="spinner" />}
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setCvState((prev) => ({ ...prev, step: "goal-selection", error: null }))}
              disabled={cvState.isProcessing}
            >
              {t("cv.backToGoalSelection")}
            </button>
          </div>
        </div>
      )}

      {cvState.step === "ats-complete" && cvState.atsResult && (cvState.cvProfile ?? cvState.profile) && (
        <ATSModal
          job={{
            title: "CV ATS Analysis",
            company_name: "",
            location: [],
            remote: false,
            tags: [],
            url: "",
            slug: "cv-ats-analysis",
          }}
          profile={(cvState.cvProfile ?? cvState.profile)!}
          onClose={() => setCvState((prev) => ({ ...prev, step: "goal-selection", atsResult: null }))}
          // E03-C: CV-flow mount wires the existing confirm-present skill
          // routine into the confirmed CV profile (no CV reprocessing).
          onSkillAdded={async (skill) => {
            const normalized = skill.trim();
            if (!normalized) throw new Error(t("cv.errorStoreUpdateFailed"));
            const baseProfile = cvState.cvProfile ?? cvState.profile;
            if (!baseProfile) throw new Error(t("cv.errorProfileMissing"));
            const existing = (baseProfile.skills ?? "")
              .split(",")
              .map((entry) => entry.trim())
              .filter(Boolean);
            if (existing.some((entry) => entry.toLowerCase() === normalized.toLowerCase())) {
              return;
            }
            setCvState((prev) => {
              const prevProfile = prev.cvProfile ?? prev.profile;
              if (!prevProfile) return prev;
              const prevSkills = (prevProfile.skills ?? "")
                .split(",")
                .map((entry) => entry.trim())
                .filter(Boolean);
              if (prevSkills.some((entry) => entry.toLowerCase() === normalized.toLowerCase())) {
                return prev;
              }
              const updatedProfile = {
                ...prevProfile,
                skills: [...prevSkills, normalized].join(", "),
              };
              const nextSelectedSkills =
                prev.selectedSkills.length === 0 ||
                prev.selectedSkills.some((entry) => entry.toLowerCase() === normalized.toLowerCase())
                  ? prev.selectedSkills
                  : [...prev.selectedSkills, normalized];
              return {
                ...prev,
                cvProfile: prev.cvProfile ? updatedProfile : prev.cvProfile,
                profile: prev.cvProfile ? prev.profile : updatedProfile,
                selectedSkills: nextSelectedSkills,
              };
            });
          }}
        />
      )}

      {cvState.step === "ai-searching" && (
        <div className="cv-ai-searching" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <p>{t("cv.aiSearching")}</p>
        </div>
      )}

      {cvState.step === "ai-complete" && cvState.aiSearchResult && (
        <div className="cv-ai-complete">
          {cvState.aiSearchResult.jobs.length > 0 ? (
            <p className="cv-ai-complete__message">{t("cv.aiSearchComplete", { count: cvState.aiSearchResult.jobs.length })}</p>
          ) : (
            <p className="cv-ai-complete__message">{t("cv.aiSearchNoResults")}</p>
          )}
          <div className="cv-ai-complete__actions">
            <button
              type="button"
              className="cv-continue-btn"
              onClick={() => setCvState((prev) => ({ ...prev, step: "goal-selection", aiSearchResult: null, matches: [], foundJobs: [] }))}
            >
              {t("cv.backToGoalSelection")}
            </button>
          </div>
        </div>
      )}

      {cvState.step === "reanalysis" && (
        <div className="cv-reanalysis" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <p>{cvState.isProcessing ? t("cv.reanalysisRunning") : t("cv.reanalysisDescription")}</p>
        </div>
      )}

      {cvState.step === "comparison" && cvState.reanalysisResult && (
        <div className="cv-comparison" role="region" aria-labelledby="cv-comparison-title">
          <h3 id="cv-comparison-title" className="cv-comparison__title">
            {t("cv.comparisonTitle")}
          </h3>
          <p className="cv-comparison__description">{t("cv.comparisonDescription")}</p>

          <div className="cv-comparison__scores">
            <div className="cv-comparison__score-card">
              <span className="cv-comparison__label">{t("cv.comparisonScoreLabel")}</span>
              <div className="cv-comparison__values">
                <span className="cv-comparison__before">{t("cv.comparisonBefore", { score: cvState.reanalysisResult.before.score })}</span>
                <span className="cv-comparison__arrow">→</span>
                <span className="cv-comparison__after">{t("cv.comparisonAfter", { score: cvState.reanalysisResult.after.score })}</span>
              </div>
              <span className={`cv-comparison__delta ${cvState.reanalysisResult.delta.scoreDelta >= 0 ? "positive" : "negative"}`}>
                {cvState.reanalysisResult.delta.scoreDelta >= 0 ? "+" : ""}{cvState.reanalysisResult.delta.scoreDelta}
              </span>
            </div>
            <div className="cv-comparison__score-card">
              <span className="cv-comparison__label">{t("cv.comparisonCoverageLabel")}</span>
              <div className="cv-comparison__values">
                <span className="cv-comparison__before">{cvState.reanalysisResult.before.keywordCoverage.overall}%</span>
                <span className="cv-comparison__arrow">→</span>
                <span className="cv-comparison__after">{cvState.reanalysisResult.after.keywordCoverage.overall}%</span>
              </div>
              <span className={`cv-comparison__delta ${cvState.reanalysisResult.delta.coverageDelta >= 0 ? "positive" : "negative"}`}>
                {cvState.reanalysisResult.delta.coverageDelta >= 0 ? "+" : ""}{cvState.reanalysisResult.delta.coverageDelta}%
              </span>
            </div>
          </div>

          <div className="cv-comparison__requirements">
            <h4>{t("cv.comparisonRequirementsLabel")}</h4>
            <div className="cv-comparison__requirements-list">
              {cvState.reanalysisResult.delta.requirementsImproved && cvState.reanalysisResult.delta.requirementsImproved > 0 && (
                <div className="cv-comparison__category improved">
                  <span className="cv-comparison__category-label">{t("cv.comparisonImproved")} ({cvState.reanalysisResult.delta.requirementsImproved})</span>
                  <ul>
                    {cvState.reanalysisResult.delta.requirementsImprovedDetails?.map((req, i) => (
                      <li key={i}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}
              {cvState.reanalysisResult.delta.requirementsUnchanged && cvState.reanalysisResult.delta.requirementsUnchanged > 0 && (
                <div className="cv-comparison__category unchanged">
                  <span className="cv-comparison__category-label">{t("cv.comparisonUnchanged")} ({cvState.reanalysisResult.delta.requirementsUnchanged})</span>
                  <ul>
                    {cvState.reanalysisResult.delta.requirementsUnchangedDetails?.map((req, i) => (
                      <li key={i}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}
              {cvState.reanalysisResult.delta.requirementsRegressed && cvState.reanalysisResult.delta.requirementsRegressed > 0 && (
                <div className="cv-comparison__category regressed">
                  <span className="cv-comparison__category-label">{t("cv.comparisonRegressed")} ({cvState.reanalysisResult.delta.requirementsRegressed})</span>
                  <ul>
                    {cvState.reanalysisResult.delta.requirementsRegressedDetails?.map((req, i) => (
                      <li key={i}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}
              {!cvState.reanalysisResult.delta.requirementsImproved &&
               !cvState.reanalysisResult.delta.requirementsUnchanged &&
               !cvState.reanalysisResult.delta.requirementsRegressed && (
                <p className="cv-comparison__no-changes">{t("cv.comparisonNoChanges")}</p>
              )}
            </div>
          </div>

          <div className="cv-comparison__actions">
            <button
              type="button"
              className="cv-continue-btn"
              onClick={handleReanalysisBack}
              disabled={cvState.isProcessing}
            >
              {t("cv.comparisonBack")}
            </button>
            {foundJobs.length > 0 && (
              <button
                type="button"
                className="cv-continue-btn"
                onClick={() => setCvState((prev) => ({ ...prev, step: "match-impact-select" }))}
                disabled={cvState.isProcessing}
              >
                {t("cv.matchImpactRunAnalysis")}
              </button>
            )}
          </div>
        </div>
      )}

      {cvState.step === "match-impact-select" && foundJobs.length > 0 && (
        <div className="cv-match-impact-select" role="region" aria-labelledby="cv-match-impact-select-title">
          <h3 id="cv-match-impact-select-title" className="cv-match-impact__title">
            {t("cv.matchImpactTitle")}
          </h3>
          <p className="cv-match-impact__description">{t("cv.matchImpactDescription")}</p>
          <p>Select a job to compare match scores:</p>
          <div className="cv-match-impact__job-list">
            {foundJobs.slice(0, 10).map((job) => (
              <button
                key={job.slug}
                type="button"
                className="cv-match-impact__job-item"
                onClick={() => handleMatchImpactExecute(job)}
                disabled={cvState.isProcessing}
              >
                <span className="cv-match-impact__job-title">{job.title}</span>
                <span className="cv-match-impact__job-company">{job.company_name}</span>
                <span className="cv-match-impact__job-location">{(job.location || []).join(", ") || (job.remote ? t("match.remote") : t("match.locationNotStated"))}</span>
              </button>
            ))}
          </div>
          <div className="cv-match-impact__actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setCvState((prev) => ({ ...prev, step: "comparison" }))}
              disabled={cvState.isProcessing}
            >
              {t("cv.matchImpactBack")}
            </button>
          </div>
        </div>
      )}

      {cvState.step === "comparison" && cvState.matchImpactDelta && cvState.matchImpactJob && (
        <div className="cv-match-impact" role="region" aria-labelledby="cv-match-impact-title">
          <h3 id="cv-match-impact-title" className="cv-match-impact__title">
            {t("cv.matchImpactTitle")}
          </h3>
          <p className="cv-match-impact__job-info">
            {cvState.matchImpactJob.title} — {cvState.matchImpactJob.company_name}
          </p>

          <div className="cv-match-impact__scores">
            <div className="cv-match-impact__score-card">
              <span className="cv-match-impact__label">{t("cv.matchImpactBeforeLabel")}</span>
              <span className="cv-match-impact__score">{cvState.matchImpactBefore?.score ?? 0}</span>
            </div>
            <div className="cv-match-impact__score-card">
              <span className="cv-match-impact__label">{t("cv.matchImpactAfterLabel")}</span>
              <span className="cv-match-impact__score">{cvState.matchImpactAfter?.score ?? 0}</span>
            </div>
            <div className="cv-match-impact__score-card delta">
              <span className="cv-match-impact__label">{t("cv.matchImpactDeltaLabel")}</span>
              <span className={`cv-match-impact__delta ${cvState.matchImpactDelta.score >= 0 ? "positive" : "negative"}`}>
                {cvState.matchImpactDelta.score >= 0 ? "+" : ""}{cvState.matchImpactDelta.score}
              </span>
            </div>
          </div>

          <div className="cv-match-impact__changes">
            <h4>{t("cv.comparisonRequirementsLabel")}</h4>
            <div className="cv-match-impact__changes-list">
              {cvState.matchImpactChanges && cvState.matchImpactChanges.improved.length > 0 && (
                <div className="cv-match-impact__category improved">
                  <span className="cv-match-impact__category-label">{t("cv.matchImpactImproved")}</span>
                  <ul>
                    {cvState.matchImpactChanges.improved.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {cvState.matchImpactChanges && cvState.matchImpactChanges.unchanged.length > 0 && (
                <div className="cv-match-impact__category unchanged">
                  <span className="cv-match-impact__category-label">{t("cv.matchImpactUnchanged")}</span>
                  <ul>
                    {cvState.matchImpactChanges.unchanged.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {cvState.matchImpactChanges && cvState.matchImpactChanges.regressed.length > 0 && (
                <div className="cv-match-impact__category regressed">
                  <span className="cv-match-impact__category-label">{t("cv.matchImpactRegressed")}</span>
                  <ul>
                    {cvState.matchImpactChanges.regressed.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {!cvState.matchImpactChanges || (cvState.matchImpactChanges.improved.length === 0 &&
               cvState.matchImpactChanges.unchanged.length === 0 &&
               cvState.matchImpactChanges.regressed.length === 0) && (
                <p className="cv-match-impact__no-changes">{t("cv.matchImpactNoChanges")}</p>
              )}
            </div>
          </div>

          <div className="cv-match-impact__actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={handleMatchImpactBack}
              disabled={cvState.isProcessing}
            >
              {t("cv.matchImpactBack")}
            </button>
          </div>
        </div>
      )}

      {cvState.step === "error" && cvState.error && (
        <div className="cv-error-state" role="alert">
          <p className="alert alert-error">{cvState.error}</p>
          {cvState.errorBackStep === "model-selection" ? (
            // BUG-21B: Modell-Verfügbarkeitsfehler -> direkt zurück zur
            // Modellauswahl (Dokumente/Profil bleiben erhalten)
            <button
              type="button"
              className="btn-ghost"
              onClick={() =>
                setCvState((prev) => ({ ...prev, step: "model-selection", error: null, errorBackStep: null }))
              }
            >
              {t("cv.backToModelSelection")}
            </button>
          ) : (
            <button type="button" className="btn-ghost" onClick={() => setCvState((prev) => ({ ...prev, step: "document-selected", error: null, errorBackStep: null }))}>
              {t("cv.backToDocuments")}
            </button>
          )}
        </div>
      )}
    </section>
  );

  // BUG-14..19 + CV-UPLOAD-UX-02: gemeinsames Overlay auf allen Viewports
  // (bzw. Inline fuer document-selected/consent-dismissed/ats-complete oben)
  // CV-MODAL-ISOLATION-01: Das Overlay wird per React-Portal direkt unter
  // document.body gerendert. Grund: es liegt sonst innerhalb von
  // `.search-world` (isolation: isolate -> eigener Stacking-Context), sodass
  // ein `position: fixed; z-index: 70` zwar gross ist, aber den Wurzel-
  // Stacking-Context nie verlässt — die Navbar (z-index 40) und der Hero
  // lagen dadurch ÜBER dem Dialog. Das Portal hebt den Dialog in die
  // Wurzelebene; z-index 70 > Navbar 40 genügt dann.
  const cvOverlayNode = cvDialogOpen && typeof document !== "undefined"
    ? createPortal(
        <div
          className="cv-workflow-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cv-processing-title"
        >
          {cvProcessingCard}
        </div>,
        document.body
      )
    : null;

  const cvProcessingUI = cvState.step !== "idle" && (
    (isDevDashboardV2 || isDevDashboardV2Auth || isProfile) && !cvDialogOpen
      ? null
      : cvOverlayNode ?? cvProcessingCard
  );

  const cvBuilderNode = cvBuilderOpen ? (
    <CvBuilderEditor
      draft={cvBuilderDraft}
      onChange={(draft) => {
        setCvBuilderDraft(draft);
        setCvBuilderDirty(true);
      }}
      layoutMode="modal"
      onOpenWorkspace={handleOpenEditorWorkspace}
      onClose={() => {
        setCvBuilderOpen(false);
        setCvBuilderDirty(false);
        if (!cvBuilderProfileId) {
          setCvBuilderDraft(createEmptyCvBuilderDraft());
          setCvBuilderPendingName("");
        }
      }}
      initialTemplate={cvBuilderTemplate}
      onTemplateChange={(template) => {
        setCvBuilderTemplate(template);
        setCvBuilderDirty(true);
      }}
      onSave={handleSaveCvProfile}
      dirty={cvBuilderDirty}
      saved={cvBuilderSaved}
      saving={cvBuilderSaving}
      saveError={cvBuilderSaveError}
      importReview={cvBuilderImportReview}
      onSavePdfToRis={async (file) => {
        const saved = await pdfRisStorage.save(file);
        if (saved) setCvStorageMode("persistent");
        return saved;
      }}
      pdfRisStatus={pdfRisStorage.status}
    />
  ) : null;

  const cvBuilderImportNode = cvBuilderImportOpen ? (
    <CvBuilderImportDialog
      open={cvBuilderImportOpen}
      layoutMode="modal"
      onOpenWorkspace={handleOpenImportWorkspace}
      onSessionChange={() => undefined}
      onClose={() => setCvBuilderImportOpen(false)}
      onCreateEmpty={handleCreateCvProfile}
      risAvailable={persistentCvStorage.enabled}
      risLoading={persistentCvStorage.loading}
      persistentCvs={persistentCvStorage.documents.filter((cv) => cv.processingStatus === "ready")}
      onDownloadRis={handleDownloadRisForImport}
      onImported={handleImportedCvBuilderDraft}
    />
  ) : null;

  const cvBuilderUi = (
    <>
      {cvBuilderNode}
      {cvBuilderImportNode}
      <CvBuilderDraftPrompt
        open={cvBuilderDraftPromptOpen}
        title={t("cvBuilder.draftPrompt.title")}
        text={t("cvBuilder.draftPrompt.text")}
        cancelLabel={t("cvBuilder.draftPrompt.cancel")}
        onCancel={() => setCvBuilderDraftPromptOpen(false)}
        actions={[
          {
            label: t("cvBuilder.draftPrompt.continue"),
            onClick: continueExistingCvDraft,
          },
          {
            label: t("cvBuilder.draftPrompt.adopt"),
            onClick: adoptExistingCvDraft,
          },
          {
            label: t("cvBuilder.draftPrompt.discard"),
            onClick: discardExistingCvDraft,
          },
        ]}
      />
    </>
  );

  // CV-PROFILE-LISTS-01: Zum Profil-Overlay gehoeriges Dokument aufloesen
  const profilesDoc = profilesDocId
    ? (cvState.documents.find((d) => d.id === profilesDocId) ?? null)
    : null;

  const dashboardCvSection = (
    <DashboardV2CvSection
      documents={cvState.documents}
      selectedDocumentId={cvState.selectedDocumentIds[0] ?? null}
      selectedSearchProfileId={selectedSavedSearchId}
      selectedAtsProfileId={activeAtsEntryId}
      profileLists={listSourceLists}
      processing={cvState.isProcessing}
      searching={isSearching}
      message={status}
      onSelectDocument={handleDashboardCvSelect}
      onRemoveDocument={handleRemoveCvDocument}
      onAddFiles={handleAddCvFiles}
      onProcess={(id) => handleCvProcess(id)}
      onSearch={startSearchWithSavedProfile}
      onRemoveData={handleCvRemoveData}
      onSelectSearchProfile={handleDashboardSearchProfileSelect}
      onSelectAtsProfile={handleDashboardAtsProfileSelect}
      onOpenCvBuilder={handleOpenCvBuilderImport}
      onProcessPersistentCv={handleProcessPersistentCv}
      cvProfiles={cvProfiles}
      activeCvProfileId={cvBuilderProfileId}
      canAdoptCvDraft={hasCvBuilderContent(cvBuilderDraft) && cvProfiles.length === 0}
      assignedCvIds={sessionApplications.flatMap((application) => {
        const reference = application.documents.cvReference;
        return reference?.cvSource === "builder" ? [reference.cvId] : [];
      })}
      onCreateCvProfile={handleOpenCvBuilderImport}
      onAdoptCvDraft={handleAdoptCvDraft}
      onEditCvProfile={handleEditCvProfile}
      onDuplicateCvProfile={handleDuplicateCvProfile}
      onRenameCvProfile={handleRenameCvProfile}
      onDeleteCvProfile={handleDeleteCvProfile}
      onDownloadCvProfile={handleDownloadCvProfile}
      cvStorageEnabled={persistentCvStorage.enabled}
      cvStorageMode={cvStorageMode}
      onCvStorageModeChange={handleCvStorageModeChange}
      persistentCvStorage={persistentCvStorage}
      persistentSearchProfiles={persistentSearchProfiles}
      persistentProfilesVersion={persistentProfilesVersion}
      selectedDurableCvId={selectedDurableCvId}
      durableProfileLists={durableListSourceLists}
      durableProfilesLoading={cvProfileHydration.loading}
      durableProfilesError={cvProfileHydration.error}
      onSelectDurableCv={(cv) => handleSelectDurableCv(cv.cvId)}
      onRetryDurableProfiles={() => setPersistentProfilesVersion((version) => version + 1)}
      focusPersistentCvId={persistentProfilesFocusCvId}
      focusPersistentProfilesEnabled={cvState.step === "idle" || cvState.step === "document-selected"}
      onPersistentProfilesFocusHandled={() => setPersistentProfilesFocusCvId(null)}
      onAssignUnassigned={handleAssignUnassignedAts}
      onSearchPersistentProfile={handleSearchPersistentProfile}
      onPersistentProfilesChanged={() => setPersistentProfilesVersion((version) => version + 1)}
    />
  );

  // MAYS-SEARCH-PROFILE-MANUAL-01: "Job-Praferenzen" im Dashboard.
  const dashboardPreferencesSection = (
    <ManualSearchProfilesSection
      profiles={effectiveManualProfiles}
      busy={isSearching || isMatching}
      onSave={handleSaveManualProfile}
      onDelete={handleDeleteManualProfile}
      onDuplicate={handleDuplicateManualProfile}
      onSearch={handleSearchWithManualProfile}
      storageMode={persistentSearchProfiles.persistentView ? "persistent" : "session"}
      readOnly={persistentSearchProfiles.persistentView && !persistentSearchProfiles.active}
      persistenceAvailable={persistentSearchProfiles.available}
      consentState={persistentSearchProfiles.consent}
      consentBusy={persistentSearchProfiles.loading}
      consentError={persistentSearchProfiles.error}
      storageDenied={persistentSearchProfiles.denied}
      onGrantConsent={async () => { await persistentSearchProfiles.grantConsent(); }}
      onWithdrawConsent={async () => { await persistentSearchProfiles.withdrawConsent(); }}
    />
  );

  const dashboardApplicationsSection = (
    <ApplicationsSection
      authProfileKey={authProfileKey ?? undefined}
      key={authTransitionKey ?? "guest"}
      repository={applicationRepository}
      storageMode={applicationStorageMode}
      migration={applicationMigration ?? undefined}
      onChanged={handleApplicationsChanged}
      models={models}
      defaultModel={defaultModel}
      recommendedModel={recommendedModel}
      onOpenLetter={(job) => setLetterJob({ job, prepare: "" })}
      isAuthenticated={isAuth}
      refreshToken={applicationRefreshToken}
      cvDocuments={cvState.documents}
      cvBuilderProfiles={cvProfiles}
      persistentCvs={persistentCvStorage.documents}
      onOpenCvProfile={handleEditCvProfile}
      navigationTarget={applicationNavigation}
      openRequest={applicationOpenRequest}
      onOpenRequestHandled={handleApplicationOpenRequestHandled}
    />
  );

  const applicationHandoffNode = applicationHandoff ? (
    <ApplicationHandoffDialog
      key={`${applicationHandoff.job.slug}-${applicationHandoff.source}`}
      request={applicationHandoff}
      repository={applicationRepository}
      storageMode={applicationStorageMode}
      remoteWriteAllowed={remoteCapabilityRef.current?.writeAllowed === true}
      isAuthenticated={isAuth}
      onSaved={handleApplicationHandoffSaved}
      onCancel={handleApplicationHandoffCancel}
      onOpenLetter={handleApplicationHandoffOpenLetter}
    />
  ) : null;

  const letterModalNode = letterJob ? (
    <LetterModal
      key={letterJob.job.slug}
      job={letterJob.job}
      prepare={letterJob.prepare}
      profile={profile}
      model={effectiveModel}
      modelsState={modelsState}
      models={models}
      defaultModel={defaultModel}
      availableModels={models.map((model) => model.id)}
      recommendedModel={recommendedModel}
      cvDocuments={cvState.documents}
      cvBuilderProfiles={cvProfiles}
      resolveCvBuilderProfile={(cvId) =>
        cvProfileRepositoryRef.current?.get(cvId) ?? null
      }
      initialContext={letterJob.context}
      onAddCv={handleAddCvFromLetter}
      onProcessCv={handleProcessCvFromLetter}
      isAuthenticated={isAuth}
      hasSessionApplications={sessionApplications.length > 0}
      onSignIn={() => {
        setLetterJob(null);
        navigateInApp("/anmelden");
      }}
      onOpenApplications={() => {
        setApplicationNavigation({
          localId: lastAdoptedApplicationIdRef.current,
          tab: "overview",
        });
        setLetterJob(null);
        navigateInApp("/profil?tab=applications");
      }}
      onOpenApplicationDocuments={() => {
        setApplicationNavigation({
          localId: lastAdoptedApplicationIdRef.current,
          tab: "documents",
        });
        setLetterJob(null);
        navigateInApp("/profil?tab=applications");
      }}
      onAdoptAsApplication={isAuth ? handleAdoptLetterAsApplication : undefined}
      hasApplicationDraft={Boolean(
        jobApplicationStatusView.entries[letterJob.job.slug] ||
        sessionApplicationForJob(sessionApplications, letterJob.job.slug)
      )}
      suspended={applicationHandoff !== null}
      onClose={() => setLetterJob(null)}
    />
  ) : null;

// SEARCH-WORLD-09: Das halbrunde Podium (bisher `.search-world__floor`) ist der
  // LETZTE visuelle Abschluss der Future Search World und liegt hinter dem Footer.
  // Es wird deshalb nicht mehr im World-Fluss gefuehrt, sondern zusammen mit dem
  // Footer gerendert. Voraussetzung ist exakt dieselbe Bedingung wie fuer den
  // World-Zweig weiter unten — das Podium existiert nur, wo es die World gibt.
  const showsSearchWorld =
    route !== "impressum" &&
    route !== "register" &&
    route !== "login" &&
    !(route === "landing" && !isSearching);

  if (isAuthCallback) {
    return <AuthCallback />;
  }

  // Dev-only dashboard preview (only in development mode)
  if (isDevDashboard) {
    return (
      <ErrorBoundary
        title={t("error.boundaryTitle")}
        message={t("error.boundaryMessage")}
        reloadLabel={t("error.boundaryReload")}
      >
        {/* DASHBOARD-08: Navbar blendet beim Scrollen aus (hideOnScroll) und
            der vorhandene Seiten-Footer erscheint NACH dem Dashboard-Inhalt —
            identische Struktur wie der Default-Return weiter unten. */}
          <Navbar route="profil" glass hideOnScroll onNavigate={navigateInApp} />
        <main className="container legal-main layout-dashboard">
          <DashboardDevPreview />
        </main>
        <Footer />
      </ErrorBoundary>
    );
  }

  if (isDevUiComponents) {
    return (
      <ErrorBoundary
        title={t("error.boundaryTitle")}
        message={t("error.boundaryMessage")}
        reloadLabel={t("error.boundaryReload")}
      >
          <Navbar route="matcher" onNavigate={navigateInApp} />
        <main className="container legal-main layout-dashboard">
          <UiComponentsPreview />
        </main>
        <Footer />
      </ErrorBoundary>
    );
  }

  if (isDevDashboardV2) {
    return (
      <ErrorBoundary
        title={t("error.boundaryTitle")}
        message={t("error.boundaryMessage")}
        reloadLabel={t("error.boundaryReload")}
      >
          <Navbar route="profil" glass hideOnScroll onNavigate={navigateInApp} />
        <main className="container legal-main layout-dashboard layout-profile-command">
          <ProfileParticles />
          <DashboardV2
            user={DEMO_USER}
            isDemo
            cvSection={dashboardCvSection}
            applicationsSection={dashboardApplicationsSection}
            preferencesSection={dashboardPreferencesSection}
            careerSummaryRepository={applicationRepository}
            careerSummarySynthetic={false}
            onOpenApplicationsStatus={handleOpenApplicationsStatus}
            onOpenApplicationsCareer={handleOpenApplicationsCareer}
            workspaceMode={workspaceMode}
            onWorkspaceModeChange={setWorkspaceMode}
          />
        </main>
        {workspaceMode === 'CAREER' && cvProcessingUI}
        {workspaceMode === 'CAREER' && cvBuilderUi}
        {workspaceMode === 'CAREER' && letterModalNode}
        {workspaceMode === 'CAREER' && applicationHandoffNode}
        <Footer />
      </ErrorBoundary>
    );
  }

  if (isDevDashboardV2Auth) {
    return (
      <ErrorBoundary
        title={t("error.boundaryTitle")}
        message={t("error.boundaryMessage")}
        reloadLabel={t("error.boundaryReload")}
      >
          <Navbar route="profil" glass hideOnScroll onNavigate={navigateInApp} />
        <main className="container legal-main layout-dashboard layout-profile-command">
          <ProfileParticles />
          <DashboardV2AuthenticatedPreview
            cvSection={dashboardCvSection}
            applicationsSection={dashboardApplicationsSection}
            preferencesSection={dashboardPreferencesSection}
            cvStorageEnabled={persistentCvStorage.enabled}
            cvStorageConsentStatus={persistentCvStorage.consent?.consent?.status ?? null}
            searchProfileStorageEnabled={persistentSearchProfiles.available}
            searchProfileConsentStatus={persistentSearchProfiles.consent?.consent?.status ?? null}
            careerSummaryRepository={applicationRepository}
            careerSummarySynthetic={false}
            onOpenApplicationsStatus={handleOpenApplicationsStatus}
            onOpenApplicationsCareer={handleOpenApplicationsCareer}
            workspaceMode={workspaceMode}
            onWorkspaceModeChange={setWorkspaceMode}
          />
        </main>
        {workspaceMode === 'CAREER' && cvProcessingUI}
        {workspaceMode === 'CAREER' && cvBuilderUi}
        {workspaceMode === 'CAREER' && letterModalNode}
        {workspaceMode === 'CAREER' && applicationHandoffNode}
        <Footer />
      </ErrorBoundary>
    );
  }

  // P1 2.17.3: While the RIS application repository is being resolved for an
  // authenticated identity, the provisional session repository must not be
  // rendered as a loaded empty profile overview (no transient false 0).
  const applicationSourcePending =
    authIsLoading ||
    (isRisRemoteStorageEnabled() &&
      isAuth &&
      Boolean(auth.user?.access_token) &&
      isVerifiedAuthProfileKey(authProfileKey) &&
      (remoteCapability === null ||
        remoteCapability.key !== authProfileKey ||
        (isRemoteCapabilityForProfile(remoteCapability, authProfileKey) &&
          applicationStorageMode !== "remote")));

  if (isProfile) {
    // STEP 1: Demo-Modus für anonyme Benutzer priorisieren.
    // Authentifizierte Nutzer sehen immer ihr eigenes Profil; synthetische
    // Demo-Daten dürfen deren Daten niemals überlagern.
    const demoMode = isDemoMode();

    // JM-PROFILE-LOADING-UX-01: Statussignale aus den tatsächlichen
    // technischen Zuständen — kein geratener Consent-Status, keine Daten eines
    // anderen Kontos (ownerKey gegen activeOwnerKey).
    const profileStatusSignals: ProfileStatusSignals = {
      ownerKey: profileStatusOwnerRef.current,
      activeOwnerKey: authTransitionKey,
      auth: {
        loading: false,
        error: false,
        authenticated: isAuth,
        profileAvailable: Boolean(auth.user?.profile),
      },
      cvStorage: {
        available: persistentCvStorage.enabled,
        listLoading: persistentCvStorage.loading,
        error: persistentCvStorage.error !== null,
        consent: {
          loading: persistentCvStorage.consentLoading,
          error: persistentCvStorage.error !== null && persistentCvStorage.consent === null,
          checked: persistentCvStorage.consent !== null,
          status: persistentCvStorage.consent?.consent?.status ?? null,
        },
      },
      searchProfiles: {
        available: persistentSearchProfiles.available,
        loading: persistentSearchProfiles.loading,
        error: persistentSearchProfiles.error !== null,
        consent: {
          loading: false,
          error:
            persistentSearchProfiles.error !== null && persistentSearchProfiles.consent === null,
          checked: persistentSearchProfiles.consent !== null,
          status: persistentSearchProfiles.consent?.consent?.status ?? null,
        },
      },
      applicationStorage: {
        released: applicationConsentLiveEnabled,
        capabilityEnabled: isRisRemoteStorageEnabled(),
        probing:
          isRisRemoteStorageEnabled() &&
          isAuth &&
          (remoteCapability === null || remoteCapability.key !== authProfileKey),
        allowed:
          remoteCapability && remoteCapability.key === authProfileKey
            ? remoteCapability.allowed
            : null,
        consent: {
          loading: applicationConsentLive.loading,
          error: applicationConsentLive.error,
          checked: applicationConsentLive.checked,
          status: applicationConsentLive.status,
        },
      },
    };

    // Demo mode gets its own stable in-memory repository seeded with the
    // deterministic synthetic dataset; it never mixes into app state.
    const demoActive = !isAuth && demoMode;
    if (demoActive && !demoApplicationRepositoryRef.current) {
      demoApplicationRepositoryRef.current = createSessionApplicationRepository({
        initial: createDemoDashboardApplications(),
      });
    }
    const demoApplicationRepository = demoActive ? demoApplicationRepositoryRef.current : null;
    const demoDashboardApplicationsSection = demoApplicationRepository ? (
      <ApplicationsSection
        key="demo"
        synthetic
        repository={demoApplicationRepository}
        storageMode="session"
        models={models}
        defaultModel={defaultModel}
        recommendedModel={recommendedModel}
        onOpenLetter={(job) => setLetterJob({ job, prepare: "" })}
        isAuthenticated={false}
        cvDocuments={cvState.documents}
        cvBuilderProfiles={cvProfiles}
        persistentCvs={persistentCvStorage.documents}
        onOpenCvProfile={handleEditCvProfile}
        openRequest={applicationOpenRequest}
        onOpenRequestHandled={handleApplicationOpenRequestHandled}
      />
    ) : null;

    const profileDashboard = !isAuth && demoMode ? (
      // Anonymer Benutzer mit aktivem Demo-Modus → synthetisches Demo-Profil
      <DashboardV2
        user={DEMO_USER}
        isDemo
        onExitDemo={() => {
          // Demo-Status entfernen und zur Startseite navigieren.
          // window.location.replace verhindert einen neuen History-Eintrag,
          // was bei manchen Navigationen einen weißen Bildschirm verhindern kann.
          clearDemoMode();
          window.location.replace("/");
        }}
        cvSection={dashboardCvSection}
        applicationsSection={demoDashboardApplicationsSection}
        preferencesSection={dashboardPreferencesSection}
        careerSummaryRepository={demoApplicationRepository}
        careerSummarySynthetic
        onOpenApplicationsStatus={handleOpenApplicationsStatus}
        onOpenApplicationsCareer={handleOpenApplicationsCareer}
        workspaceMode={workspaceMode}
        onWorkspaceModeChange={setWorkspaceMode}
      />
    ) : (
      // Authentifizierter Benutzer oder anonymer Benutzer ohne Demo-Modus
      <DashboardV2AuthenticatedPreview
        cvSection={dashboardCvSection}
        applicationsSection={dashboardApplicationsSection}
        preferencesSection={dashboardPreferencesSection}
        cvStorageEnabled={persistentCvStorage.enabled}
        cvStorageConsentStatus={persistentCvStorage.consent?.consent?.status ?? null}
        searchProfileStorageEnabled={persistentSearchProfiles.available}
        searchProfileConsentStatus={persistentSearchProfiles.consent?.consent?.status ?? null}
        statusOverview={profileStatusSignals}
        onRetryStatus={handleRetryProfileStatus}
        careerSummaryRepository={applicationRepository}
        careerSummarySynthetic={false}
        careerSummarySourcePending={applicationSourcePending}
        onOpenApplicationsStatus={handleOpenApplicationsStatus}
        onOpenApplicationsCareer={handleOpenApplicationsCareer}
        privacyConsent={{
          token: cvStorageAccessToken,
          applicationConsent: {
            status: applicationConsentLive.status ?? "NOT_GRANTED",
            loaded: applicationConsentLive.checked && !applicationConsentLive.loading,
            error: applicationConsentLive.error,
          },
          onApplicationConsentChanged: applicationConsentLive.reload,
          cvConsent: persistentCvStorage.consent,
          cvLoading: persistentCvStorage.consentLoading,
          cvError: persistentCvStorage.error,
          onCvGrant: persistentCvStorage.grantConsent,
          onCvWithdraw: persistentCvStorage.withdrawConsent,
          onCvReload: persistentCvStorage.refresh,
          searchConsent: persistentSearchProfiles.consent,
          searchLoading: persistentSearchProfiles.loading,
          searchError: persistentSearchProfiles.error,
          onSearchGrant: persistentSearchProfiles.grantConsent,
          onSearchWithdraw: persistentSearchProfiles.withdrawConsent,
          onSearchReload: persistentSearchProfiles.refresh,
        }}
        workspaceMode={workspaceMode}
        onWorkspaceModeChange={setWorkspaceMode}
      />
    );

    return (
      <ErrorBoundary
        title={t("error.boundaryTitle")}
        message={t("error.boundaryMessage")}
        reloadLabel={t("error.boundaryReload")}
      >
        <Navbar route={route} glass hideOnScroll onNavigate={navigateInApp} />
        <main className="container legal-main layout-dashboard layout-profile-command">
          <ProfileParticles />
          {/* JM-MOBILE-RESPONSIVE-01/JM-30: Demo-Hinweis NACH dem Header und
              VOR dem Dashboard-Inhalt — vorher am Ende von <main> mit
              position:fixed top:0 überdeckte er den Header. */}
          <DemoBanner />
          {profileDashboard}
        </main>
        {workspaceMode === 'CAREER' && cvProcessingUI}
        {workspaceMode === 'CAREER' && cvBuilderUi}
        {workspaceMode === 'CAREER' && letterModalNode}
        {workspaceMode === 'CAREER' && applicationHandoffNode}
        <Footer />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary
      title={t("error.boundaryTitle")}
      message={t("error.boundaryMessage")}
      reloadLabel={t("error.boundaryReload")}
    >
      <Navbar route={route} onNavigate={navigateInApp} />
      {isPrinciples ? (
        <main className="container legal-main">
          <Principles />
        </main>
      ) : isPrivacy ? (
        <main className="container legal-main">
          <Privacy />
          <section className="card legal-main__recovery-note" role="note" aria-label={t("privacyStorage.sessionTitle")}>
            <p className="field-hint">{t("privacyStorage.recoveryNotice")}</p>
          </section>
        </main>
      ) : route === "impressum" ? (
        <main className="container legal-main">
          <Imprint />
        </main>
      ) : route === "register" || route === "login" || route === "emailconfirm" ? (
        // REGISTRATION-UI-01: Auth-Masken als reine GUI (kein Backend,
        // keine Session, keine Gast-State-Berührung).
        // JOBMATCHER-RIS-COGNITO-INTEGRATION-04: emailconfirm =
        // E-Mail-Bestätigung nach SignUp (ConfirmSignUp/ResendConfirmationCode).
        // NEURAL-GATEWAY-01: dreistufiger Hintergrund für Auth-Seiten —
        // Layer 1: statisches Bild, Layer 2: SVG-Lichtbahnen, Layer 3: Karte.
        <main className="container legal-main auth-main">
          <div className="auth-gateway" aria-hidden="true">
            <div className="auth-gateway__image" />
            <svg
              className="auth-gateway__conduits"
              viewBox="0 0 1200 800"
              preserveAspectRatio="none"
              focusable="false"
            >
              <path className="conduit conduit--lt" d="M -60 140 C 300 200 450 280 600 360" />
              <path className="conduit conduit--lb" d="M -60 660 C 300 600 450 520 600 400" />
              <path className="conduit conduit--rt" d="M 1260 140 C 900 200 750 280 600 360" />
              <path className="conduit conduit--rb" d="M 1260 660 C 900 600 750 520 600 400" />
              <path className="conduit conduit--bc" d="M 600 820 C 540 700 560 560 600 460" />
            </svg>
            <span className="light-dot light-dot--lt" />
            <span className="light-dot light-dot--lb" />
            <span className="light-dot light-dot--rt" />
            <span className="light-dot light-dot--rb" />
            <span className="light-dot light-dot--bc" />
            <div className="auth-gateway__glow" />
          </div>
          <div className="auth-page">
            {route === "register" ? (
              <RegisterForm />
            ) : route === "emailconfirm" ? (
              <EmailConfirmation />
            ) : (
              <LoginForm />
            )}
          </div>
        </main>
      ) : (
        <>
          <Hero />
          {/* JM-MOBILE-RESPONSIVE-01/JM-30: Demo-Hinweis direkt unter dem
              Seitenkopf statt am Ende der Seite (fixiert über dem Header). */}
          {isSearch && <DemoBanner />}
          {/* SEARCH-WORLD-01/-02: durchgehende futuristische „Future Search World"
              vom Hero bis zum Footer. Reines CSS-Layering, KEINE Animation.
              Bestehende Such-/Notification-UI bleibt unverändert und liegt
              per z-index vor dem Hintergrund. */}
          <div className="search-world" ref={searchWorldRef}>
            <div className="search-world__background" aria-hidden="true" />
            {/* SEARCH-WORLD-02: architektonisches Lichtportal zwischen Hero
                und Search World (rein dekorativ). */}
            <div className="search-world__top-light" aria-hidden="true" />
            <div className="search-world__content">
              <main className="container layout-search">
                <aside className={`search-sidebar${hasResults ? " search-sidebar--scrollable" : ""}`}>
                  {searchCard}
                  {hasResults && (
                    <SearchIntelligence phase={intelligencePhase} compact announce={false} showActivity={!hasResults} />
                  )}
                  {cvProcessingUI}
                </aside>

                {hasResults ? (
                  <section className="results-workspace">
                    <SearchIntelligence phase={intelligencePhase} variant="flow" compact announce={false} showActivity />
                    {hasFoundJobs && !isSearching && (
                      <SearchResultsSummary
                        count={foundJobs.length}
                        scoredCount={matches.length}
                        unscoredCount={Math.max(0, foundJobs.length - matches.length)}
                        matching={isMatching}
                        onJump={jumpToSearchResults}
                        onMatch={() => void handleMatchWithAI()}
                      />
                    )}
                    <JobWatchlist
                      entries={watchlist}
                      collapseSignal={watchlistCollapseSignal}
                      onRemove={handleRemoveFromWatchlist}
                      onGenerateLetter={(job, prepare) => setLetterJob({ job, prepare })}
                      onAtsEvaluate={(job, descriptionOrigin) => {
                        setAtsJob(job);
                        setAtsDescriptionOrigin(descriptionOrigin ?? "original");
                      }}
                      applicationStatuses={jobApplicationStatusView.entries}
                      applicationStatusReadState={jobApplicationStatusView.readState}
                      onApply={isAuth ? handleApplyJob : undefined}
                      onOpenApplication={handleOpenApplication}
                    />
                    <Results
                      matches={matches}
                      foundJobs={foundJobs}
                      onGenerateLetter={(job, prepare) => setLetterJob({ job, prepare })}
                      onAtsEvaluate={(job, descriptionOrigin) => {
                        setAtsJob(job);
                        setAtsDescriptionOrigin(descriptionOrigin ?? "original");
                      }}
                      analyzingJobSlug={atsJob?.slug ?? null}
                      expandAllSignal={resultsExpandAllSignal}
                      watchlist={watchlist}
                      onToggleWatchlist={handleToggleWatchlist}
                      isAuthenticated={isAuth}
                      applicationStatuses={jobApplicationStatusView.entries}
                      applicationStatusReadState={jobApplicationStatusView.readState}
                      onApplyJob={handleApplyJob}
                      onOpenApplication={handleOpenApplication}
                    />
                  </section>
                ) : (
                  <section className="alerts-section">
                    <JobWatchlist
                      entries={watchlist}
                      collapseSignal={watchlistCollapseSignal}
                      onRemove={handleRemoveFromWatchlist}
                      onGenerateLetter={(job, prepare) => setLetterJob({ job, prepare })}
                      onAtsEvaluate={(job, descriptionOrigin) => {
                        setAtsJob(job);
                        setAtsDescriptionOrigin(descriptionOrigin ?? "original");
                      }}
                      applicationStatuses={jobApplicationStatusView.entries}
                      applicationStatusReadState={jobApplicationStatusView.readState}
                      onApply={isAuth ? handleApplyJob : undefined}
                      onOpenApplication={handleOpenApplication}
                    />
                    <SearchIntelligence
                      phase={intelligencePhase}
                      variant={isSearching || isMatching ? "core" : "hero"}
                      compact={isSearching || isMatching}
                      announce
                      showActivity={isSearching || isMatching}
                      scrollOnActive={isSearching || isMatching}
                    />
                    <AlertCard profile={profile} />
                  </section>
                )}
              </main>
            </div>
            {/* SEARCH-WORLD-03: drei vertikale Intelligence Columns
                (AI / MATCH / ATS) vom Deck bis in den Boden. Rein
                dekorativ, z-index 3 — unter Deck (4), Boden (5), UI (10). */}
            <div className="search-world__columns" aria-hidden="true">
              <span className="intelligence-column intelligence-column--ai">AI</span>
              <span className="intelligence-column intelligence-column--match">MATCH</span>
              <span className="intelligence-column intelligence-column--ats">ATS</span>
            </div>
            {/* SEARCH-WORLD-02: Lower Intelligence Deck + halbrunder Boden. */}
            <div className="search-world__intelligence" aria-hidden="true">
              <span className="search-world__chip search-world__chip--ai">AI</span>
              <span className="search-world__chip search-world__chip--jobs">JOBS</span>
              <span className="search-world__connector" />
              <span className="search-world__label">INTELLIGENCE</span>
              <span className="search-world__micro search-world__micro--match">MATCH</span>
              <span className="search-world__micro search-world__micro--ats">ATS</span>
              <span className="search-world__micro search-world__micro--profile">PROFILE</span>
              <span className="search-world__micro search-world__micro--skills">SKILLS</span>
              <span className="search-world__panel search-world__panel--a" />
              <span className="search-world__panel search-world__panel--b" />
              <span className="search-world__panel search-world__panel--c" />
              <span className="search-world__panel search-world__panel--d" />
              <span className="search-world__lines" />
              <span className="search-world__particles" />
            </div>
            <div className="search-world__fade" aria-hidden="true" />
          </div>
        </>
      )}
      {route !== "impressum" && (
        <>
          {letterModalNode}
          {applicationHandoffNode}

          {atsJob && (activeAtsEntry || profile) && (
            <ATSModal
              job={atsJob}
              // CV-UPLOAD-UX-07: gewaehltes ATS-Profil (im CV-Bereich) hat Vorrang
              // vor dem allgemeinen Suchprofil
              profile={
                activeAtsEntry
                  ? {
                      skills: activeAtsEntry.skills.join(", "),
                      targetRoles: activeAtsEntry.targetRoles ?? [],
                      city: "",
                      radiusKm: null,
                      workModes: [],
                      employmentTypes: ["full_time"],
                    }
                  : profile
              }
              onClose={() => setAtsJob(null)}
              cvHash={listSourceDoc?.hash}
              activeAtsId={activeAtsEntryId}
              activeSearchId={selectedSavedSearchId}
              criteria={activeAtsEntry?.criteria}
              descriptionOrigin={atsDescriptionOrigin}
              onSkillAdded={async (skill) => {
                if (!listSourceDoc?.hash || !activeAtsEntryId || !selectedSavedSearchId || !activeAtsEntry) {
                  throw new Error(t("cv.errorProfileMissing"));
                }
                const currentSkills = activeAtsEntry.skills ?? [];
                const normalizedNew = skill.trim();
                if (currentSkills.some(s => s.toLowerCase() === normalizedNew.toLowerCase())) {
                  return; // Idempotent, bereits vorhanden
                }
                const success = updateCvAtsProfileSkills(
                  listSourceDoc.hash,
                  activeAtsEntryId,
                  selectedSavedSearchId,
                  [...currentSkills, normalizedNew]
                );
                if (!success) {
                  throw new Error(t("cv.errorStoreUpdateFailed"));
                }
                setCvProfileStoreVersion((version) => version + 1);
                // Erfolg wird bereits im AtsOverlay via runReevaluation() aktualisiert
              }}
            />
          )}

          {profilesDoc && (
            <CvProfilesOverlay
              key={profilesDoc.id}
              docName={profilesDoc.name}
              docHash={profilesDoc.hash ?? null}
              onClose={() => setProfilesDocId(null)}
              onAssignUnassigned={
                profilesDoc.hash
                  ? (atsSessionId, targetSearchProfileId) =>
                      handleAssignUnassignedAts(profilesDoc.hash as string, atsSessionId, targetSearchProfileId)
                  : undefined
              }
            />
          )}
          {cvBuilderUi}
          <Footer />
          {/* SEARCH-WORLD-09: Halbrundes Podium als letzter visueller Abschluss.
              Das BESTEHENDE Boden-Element wird hier weiterverwendet und nur
              raeumlich verschoben: es liegt hinter dem Footer (z-index 0 gegen
              Footer z-index 1), ist rein dekorativ (aria-hidden, pointer-events
              none) und markiert das Ende der Seite. Keine neue Grafik, keine
              neue Komponente, kein neues Design. */}
          {showsSearchWorld && <div className="search-world__floor" aria-hidden="true" />}
        </>
      )}
    </ErrorBoundary>
  );
}
