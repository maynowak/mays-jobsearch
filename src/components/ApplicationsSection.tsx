import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLang } from "../i18n";
import type {
  SessionApplicationUpdateChanges,
  SessionApplicationV1,
} from "../lib/applications/sessionApplications";
import type { ApplicationMigrationPortV1, ApplicationRepository } from "../lib/applications/repositoryTypes";
import type { CvDocument, Job, ModelOption } from "../types";
import type { PersistentCv } from "../lib/cvStorageApi";
import type { CvBuilderProfileV1 } from "../lib/cvBuilder/profileTypes";
import CareerDashboard, { type CareerDashboardDrillDown } from "./CareerDashboard";
import { computeCareerDashboard } from "../lib/career/dashboard";
import CareerPlanningPanel from "./CareerPlanningPanel";
import { CareerContextExchange } from "./CareerContextExchange";
import { buildCareerPlanning } from "../lib/career/planning";
import { createCareerContext, type CareerContextV1 } from "../lib/career/knowledge";
import { createDemoCareerContext } from "../lib/demoData";
import { clearCareerContextSession, clearOtherCareerContextSessions, readCareerContextSession, writeCareerContextSession } from "../lib/career/contextSession";
import { UNVERIFIED_AUTH_KEY } from "../lib/authIdentity";
import { hasCvBuilderTextContent } from "../lib/cvBuilder/toAnonymizedText";
import { ApplicationRepositoryError } from "../lib/applications/repositoryTypes";
import type {
  ApplicationFollowUpV1,
  ApplicationJobReferenceV1,
  ApplicationSalaryV1,
  ApplicationStatus,
  CoverLetterVersionV1,
} from "../lib/applications/contractTypes";
import { ApplicationValidationError } from "../lib/applications/applicationValidation";
import { canTransitionApplicationStatus } from "../lib/applications/applicationDomain";
import ApplicationEditForm, { type ApplicationEditFormHandle } from "./ApplicationEditForm";
import ApplicationEditMask from "./ApplicationEditMask";
import PremiumNavigationDots from "./PremiumNavigationDots";
import ApplicationOwnLetterEditor, { type ApplicationOwnLetterEditorHandle } from "./ApplicationOwnLetterEditor";
import ApplicationCard from "./ApplicationCard";
import ApplicationListNavigator from "./ApplicationListNavigator";
import ApplicationMigrationDialog from "./ApplicationMigrationDialog";
import ApplicationLetterComparison, {
  type ApplicationLetterComparisonHandle,
} from "./ApplicationLetterComparison";
import NewApplicationForm from "./NewApplicationForm";
import ManualJobDescriptionPrompt from "./ManualJobDescriptionPrompt";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import type {
  ExchangeImportFilePayload,
  ExchangeImportTarget,
  ExchangeIncomingImport,
} from "../lib/import/exchangeImportDetection";
import {
  parseProfileRouteState,
  writeProfileRouteState,
  type ProfileRouteState,
} from "../lib/profileRoute";
import { getManualJobSession } from "../lib/applications/manualJobSession";
import { sourceLabels } from "./SourceBadge";
import {
  daysFromToday,
  followUpShortLabel,
  followUpSummaryLabel,
  isValidCalendarDate,
} from "../lib/applications/followUp";

export type ApplicationsOpenRequest =
  | { kind: "status"; status: ApplicationStatus; nonce: number }
  | { kind: "career"; nonce: number };

interface Props {
  repository: ApplicationRepository;
  storageMode?: "session" | "remote";
  migration?: Pick<ApplicationMigrationPortV1, "preview" | "commit">;
  onChanged?: (applications: SessionApplicationV1[]) => void;
  models?: ModelOption[];
  defaultModel?: string | null;
  recommendedModel?: string | null;
  onOpenLetter?: (job: Job) => void;
  isAuthenticated?: boolean;
  /** R01: binds the career-context session to the actual identity. */
  authProfileKey?: string;
  refreshToken?: number;
  cvDocuments?: CvDocument[];
  cvBuilderProfiles?: CvBuilderProfileV1[];
  persistentCvs?: PersistentCv[];
  onOpenCvProfile?: (cvId: string) => void;
  navigationTarget?: {
    localId?: string | null;
    tab?: ApplicationTab;
  } | null;
  /** JM-CAREER-DASHBOARD-ANALYTICS-01I: demo-only synthetic data mode. */
  synthetic?: boolean;
  /** JM-CAREER-DASHBOARD-ANALYTICS-01J: cross-component open request (no routing). */
  openRequest?: ApplicationsOpenRequest | null;
  onOpenRequestHandled?: () => void;
}

type ApplicationTab = "overview" | "communication" | "documents" | "history";
type MobilePane = "list" | "detail";
type PendingNavigation = {
  target:
    | { kind: "tab"; tab: ApplicationTab }
    | { kind: "application"; localId: string; tab?: ApplicationTab }
    | { kind: "area"; area: WorkspaceArea }
    | { kind: "close" }
    // U08: a filter/search view change that would switch or clear the
    // selection is staged here until continue/discard/save decides.
    | { kind: "view"; filter: ApplicationFilter; search: string };
  source: "edit" | "ownLetter" | "letter" | "mocef";
};
type PendingMocefAction =
  | { kind: "select"; localId: string; tab?: ApplicationTab }
  | { kind: "area"; area: Exclude<WorkspaceArea, "mocef"> };
type ApplicationFilter = "all" | ApplicationStatus | "followUpOpen" | "followUpOverdue";
type ApplicationSort = "newest" | "oldest" | "followUp";
type WorkspaceArea = "applications" | "career" | "mocef";

const TARGET_HIGHLIGHT_MS = 1200;
const JUMP_HIGHLIGHT_MS = 1000;
// 01F: cross-import jumps arrive after the dialog unmounts and the target
// preview commits, so the scroll/highlight gets a slightly longer, calmer
// window than a plain area-button jump.
const IMPORT_TARGET_HIGHLIGHT_MS = 1800;
const CROSS_IMPORT_JUMP_DELAY_MS = 60;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function isTargetVisibleInViewport(element: HTMLElement): boolean {
  if (typeof window === "undefined") return false;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 && rect.height <= 0) return false;
  const rootStyle =
    typeof window.getComputedStyle === "function"
      ? window.getComputedStyle(document.documentElement)
      : null;
  const parsedNavbar = Number.parseFloat(rootStyle?.getPropertyValue("--navbar-height") ?? "");
  const navbar = Number.isFinite(parsedNavbar) && parsedNavbar > 0 ? parsedNavbar : 74;
  const usableTop = navbar + 12;
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
  if (viewportHeight <= 0) return false;
  return rect.top >= usableTop && rect.top < viewportHeight - 24;
}

const QUICK_FILTERS: readonly { id: ApplicationFilter; labelKey: string }[] = [
  { id: "all", labelKey: "applications.cockpit.all" },
  { id: "draft", labelKey: "applications.cockpit.draft" },
  { id: "submitted", labelKey: "applications.cockpit.submitted" },
  { id: "interview", labelKey: "applications.cockpit.interview" },
  { id: "followUpOpen", labelKey: "applications.cockpit.openFollowUps" },
  { id: "followUpOverdue", labelKey: "applications.cockpit.overdue" },
];

const APPLICATION_TABS: readonly ApplicationTab[] = [
  "overview",
  "communication",
  "documents",
  "history",
];

const STATUS_ORDER: readonly ApplicationStatus[] = [
  "draft",
  "submitted",
  "feedback",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
];

function nowIso(): string {
  return new Date().toISOString();
}

function localId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `local-${crypto.randomUUID()}`;
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatDate(value: string | undefined, locale: string): string {
  if (!value) return "-";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
}

function formatApplicationDate(value: string | undefined, locale: string): string {
  if (!value) return "-";
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return value;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

function formatSalary(
  salary: ApplicationSalaryV1 | undefined,
  t: (key: string) => string
): string {
  if (!salary) return "-";
  return `${salary.amount.toLocaleString()} ${salary.currency} / ${t(`applications.period.${salary.period}`)}`;
}

function statusLabel(t: (key: string) => string, status: ApplicationStatus): string {
  return t(`applications.status.${status}`);
}

// 01L correction: local inventory search over loaded application data only.
// Case-insensitive, trimmed, diacritic-tolerant; no API/provider/storage calls.
function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss");
}

function errorLabel(t: (key: string) => string, err: unknown): string {
  if (err instanceof ApplicationValidationError || err instanceof ApplicationRepositoryError) {
    return t(`applications.error.${err.code}`);
  }
  return t("applications.actionError");
}

// U08: pure list derivation shared by the memoized `visible` list and the
// guarded preview of a pending filter/search change, so both always agree on
// filtering, searching and sorting.
function computeVisibleApplications(
  applications: SessionApplicationV1[],
  filter: ApplicationFilter,
  sort: ApplicationSort,
  searchTokens: string[]
): SessionApplicationV1[] {
  const filtered = applications.filter((application) => {
    if (filter === "followUpOpen") {
      if (application.followUp?.status !== "open") return false;
    } else if (filter === "followUpOverdue") {
      if (!(application.followUp?.status === "open" && daysFromToday(application.followUp.dueOn) < 0)) {
        return false;
      }
    } else if (filter !== "all" && application.status !== filter) {
      return false;
    }
    if (searchTokens.length > 0) {
      const haystack = normalizeSearchText(
        `${application.job.title} ${application.job.companyName} ${application.job.location.join(" ")}`
      );
      if (!searchTokens.every((token) => haystack.includes(token))) return false;
    }
    return true;
  });
  return [...filtered].sort((a, b) => {
    if (sort === "followUp") {
      const aFollowUp = a.followUp?.status === "open" ? a.followUp.dueOn : null;
      const bFollowUp = b.followUp?.status === "open" ? b.followUp.dueOn : null;
      if (aFollowUp !== bFollowUp) {
        if (aFollowUp === null) return 1;
        if (bFollowUp === null) return -1;
        return aFollowUp.localeCompare(bFollowUp);
      }
      return (b.updatedAt.localeCompare(a.updatedAt)) || a.localId.localeCompare(b.localId);
    }
    const aTime = Date.parse(a.applicationDate ?? a.createdAt);
    const bTime = Date.parse(b.applicationDate ?? b.createdAt);
    return sort === "newest" ? bTime - aTime : aTime - bTime;
  });
}

export default function ApplicationsSection({
  repository,
  storageMode = "session",
  migration,
  onChanged,
  models = [],
  defaultModel = null,
  recommendedModel = null,
  onOpenLetter,
  isAuthenticated = false,
  refreshToken = 0,
  cvDocuments = [],
  cvBuilderProfiles = [],
  persistentCvs = [],
  onOpenCvProfile,
  navigationTarget = null,
  authProfileKey,
  synthetic = false,
  openRequest = null,
  onOpenRequestHandled,
}: Props) {
  const { t, lang } = useLang();
  const locale = lang === "de" ? "de-DE" : "en-GB";
  // C13: workspace tab/selection restoration from the profile URL entry.
  const routeEnabled =
    typeof window !== "undefined" && window.location.pathname === "/profil";
  const initialRouteRef = useRef<ProfileRouteState | null>(
    routeEnabled ? parseProfileRouteState() : null
  );
  const routeInitialApplicationIdRef = useRef<string | null>(
    initialRouteRef.current?.applicationId ?? null
  );
  const [applications, setApplications] = useState<SessionApplicationV1[]>([]);
  // UX-06/UX-03: compact area navigation for the applications workspace. The
  // MOCEF workspace sits collapsed directly below the area navigation and is
  // section 1 of 3, followed by the career dashboard and applications
  // management. No routing change is introduced.
  const initialMocefOpen = Boolean(routeEnabled && initialRouteRef.current?.mocefTab);
  const [, setActiveArea] = useState<WorkspaceArea>(initialMocefOpen ? "mocef" : "applications");
  const [workspaceOpen, setWorkspaceOpen] = useState(initialMocefOpen);
  const [mocefDirty, setMocefDirty] = useState(false);
  const [mocefOpenRequest, setMocefOpenRequest] = useState(0);
  const [mocefCloseRequest, setMocefCloseRequest] = useState(0);
  const [mocefConfirmedCloseRequest, setMocefConfirmedCloseRequest] = useState(0);
  const [mocefCollapseRequest, setMocefCollapseRequest] = useState(0);
  const [detailHighlightId, setDetailHighlightId] = useState<string | null>(null);
  const [jumpHighlightArea, setJumpHighlightArea] = useState<WorkspaceArea | null>(null);
  const [jumpHighlightTarget, setJumpHighlightTarget] = useState<string | null>(null);
  // 01F: a file detected for the other exchange area is handed over once and
  // consumed by the target area's incoming-import effect.
  const [pendingCrossImport, setPendingCrossImport] = useState<ExchangeIncomingImport | null>(null);
  const pendingCrossImportRef = useRef<ExchangeIncomingImport | null>(null);
  const crossImportJumpTimerRef = useRef<number | null>(null);
  const crossImportIdRef = useRef(0);

  const resetPendingCrossImport = () => {
    if (typeof window !== "undefined" && crossImportJumpTimerRef.current !== null) {
      window.clearTimeout(crossImportJumpTimerRef.current);
    }
    crossImportJumpTimerRef.current = null;
    pendingCrossImportRef.current = null;
    setPendingCrossImport(null);
  };
  // FA03: the Career Intelligence dashboard is a pure function of the loaded
  // applications. The timestamp is fixed per mount so the view is stable.
  const [careerAsOf] = useState(() => new Date().toISOString());
  const careerDashboard = useMemo(
    () => computeCareerDashboard(applications, {
      asOf: careerAsOf,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Berlin",
      population: "authorized-snapshot",
      ...(synthetic ? { synthetic: true } : {}),
    }),
    [applications, careerAsOf, synthetic],
  );
  // FA04: personal career knowledge — planning and the controlled MOCEF
  // context exchange. The context starts empty and only changes on explicit
  // user confirmation inside the exchange component.
  const careerProfileKey = authProfileKey ?? "anonymous";
  // authIdentity contract: an unverified identity is never persisted.
  // Synthetic demo data never touches the real anonymous/identity storage.
  const careerPersistable = !synthetic && careerProfileKey !== UNVERIFIED_AUTH_KEY;
  const careerIdentityScope = synthetic
    ? "demo:synthetic"
    : `${isAuthenticated ? "auth" : "guest"}:${careerProfileKey}`;
  const freshCareerContext = () => synthetic
    ? createDemoCareerContext(new Date(careerAsOf), lang === "de" ? "de" : "en")
    : createCareerContext({
        documentId: "career-context-session",
        language: lang === "de" ? "de" : "en",
        asOf: careerAsOf.slice(0, 10),
      });
  const [careerScope, setCareerScope] = useState(careerIdentityScope);
  const [careerContext, setCareerContext] = useState<CareerContextV1>(() =>
    synthetic
      ? freshCareerContext()
      : (careerPersistable ? readCareerContextSession(careerProfileKey) : null) ??
        createCareerContext({ documentId: "career-context-session", language: lang === "de" ? "de" : "en", asOf: careerAsOf.slice(0, 10) }),
  );
  // Reset the state during render (before effects run) on an identity change
  // so the previous identity's context can never be written under the new
  // identity's session key, even transiently.
  if (careerScope !== careerIdentityScope) {
    setCareerScope(careerIdentityScope);
    setCareerContext(freshCareerContext());
  }
  const previousCareerIdentity = useRef({
    key: careerProfileKey,
    auth: isAuthenticated,
  });
  useEffect(() => {
    // Demo mode: synthetic context stays purely in memory, never reading,
    // writing or clearing the real anonymous/identity career-context storage.
    if (synthetic) return;
    const previous = previousCareerIdentity.current;
    previousCareerIdentity.current = { key: careerProfileKey, auth: isAuthenticated };
    // R01: never leave another identity's context readable.
    if (!careerPersistable) {
      clearCareerContextSession();
      return;
    }
    clearOtherCareerContextSessions(careerProfileKey);
    if (previous.key !== careerProfileKey || previous.auth !== isAuthenticated) {
      clearCareerContextSession(previous.key);
      clearCareerContextSession(careerProfileKey);
    }
  }, [careerProfileKey, careerPersistable, isAuthenticated, synthetic]);
  useEffect(() => {
    if (synthetic || !careerPersistable) return;
    writeCareerContextSession(careerProfileKey, careerContext);
  }, [careerContext, careerProfileKey, careerPersistable, synthetic]);
  const resetCareerContext = () => {
    if (!synthetic) clearCareerContextSession(careerProfileKey);
    setCareerContext(freshCareerContext());
  };
  const careerPlanning = useMemo(
    () => buildCareerPlanning(applications, [], {
      asOf: careerAsOf,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Berlin",
    }),
    [applications, careerAsOf],
  );
  const [migrationOpen, setMigrationOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [letterDirty, setLetterDirty] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 01L: mobile list/detail pane state; desktop always shows both panes.
  const [mobilePane, setMobilePane] = useState<MobilePane>(() =>
    initialRouteRef.current?.applicationId ? "detail" : "list"
  );
  const [filter, setFilter] = useState<ApplicationFilter>("all");
  const [sort, setSort] = useState<ApplicationSort>("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [interviewAt, setInterviewAt] = useState("");
  const [interviewNote, setInterviewNote] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [newApplicationError, setNewApplicationError] = useState("");
  const [newApplicationNotice, setNewApplicationNotice] = useState("");
  const [newApplicationOpen, setNewApplicationOpen] = useState(false);
  const [manualDescriptionTarget, setManualDescriptionTarget] =
    useState<SessionApplicationV1 | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editDirty, setEditDirty] = useState(false);
  const [ownLetterDirty, setOwnLetterDirty] = useState(false);
  const [editError, setEditError] = useState("");
  const [pendingNavigation, setPendingNavigation] = useState<PendingNavigation | null>(null);
  const [activeTab, setActiveTab] = useState<ApplicationTab>(
    () => initialRouteRef.current?.applicationView ?? "overview"
  );
  const [followUpDue, setFollowUpDue] = useState("");
  const [followUpNote, setFollowUpNote] = useState("");
  const [followUpError, setFollowUpError] = useState("");
  const [operationNotice, setOperationNotice] = useState("");
  const tabBaseId = useId();
  const tabRefs = useRef<Record<ApplicationTab, HTMLButtonElement | null>>({
    overview: null,
    communication: null,
    documents: null,
    history: null,
  });
  const overviewHeadingRef = useRef<HTMLHeadingElement>(null);
  const detailRef = useRef<HTMLElement>(null);
  const applicationsListRef = useRef<HTMLUListElement>(null);
  const detailHighlightTimerRef = useRef<number | null>(null);
  const jumpHighlightTimerRef = useRef<number | null>(null);
  const revealFrameRef = useRef<number | null>(null);
  const pendingMocefActionRef = useRef<PendingMocefAction | null>(null);
  const editTriggerRef = useRef<HTMLButtonElement | null>(null);
  const selectApplicationRef = useRef<
    (id: string, options?: { tab?: ApplicationTab }) => boolean
  >(() => false);
  const mountedRef = useRef(true);
  const applicationsRef = useRef<SessionApplicationV1[]>([]);
  const repositoryRef = useRef(repository);
  const loadedRepositoryRef = useRef<ApplicationRepository | null>(null);
  const onChangedRef = useRef(onChanged);
  const operationsRef = useRef<Set<AbortController>>(new Set());
  const runningRef = useRef(false);
  const appliedNavigationRef = useRef<Props["navigationTarget"]>(null);
  const editFormRef = useRef<ApplicationEditFormHandle | null>(null);
  const ownLetterEditorRef = useRef<ApplicationOwnLetterEditorHandle | null>(null);
  const letterComparisonRef = useRef<ApplicationLetterComparisonHandle | null>(null);
  const pendingNavigationRef = useRef<PendingNavigation | null>(null);
  const pendingNavigationSaveRef = useRef<HTMLButtonElement | null>(null);
  const pendingNavigationDiscardRef = useRef<HTMLButtonElement | null>(null);
  const pendingNavigationDialogRef = useRef<HTMLDivElement | null>(null);
  const mobilePaneRef = useRef<MobilePane>(mobilePane);
  const listScrollTopRef = useRef(0);
  mobilePaneRef.current = mobilePane;
  const appliedOpenRequestRef = useRef<ApplicationsOpenRequest | null>(null);
  const closeRequestedForRequestRef = useRef<ApplicationsOpenRequest | null>(null);
  const onOpenRequestHandledRef = useRef(onOpenRequestHandled);

  useEffect(() => {
    onChangedRef.current = onChanged;
  }, [onChanged]);

  useEffect(() => {
    onOpenRequestHandledRef.current = onOpenRequestHandled;
  }, [onOpenRequestHandled]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (detailHighlightTimerRef.current !== null) {
        window.clearTimeout(detailHighlightTimerRef.current);
        detailHighlightTimerRef.current = null;
      }
      if (jumpHighlightTimerRef.current !== null) {
        window.clearTimeout(jumpHighlightTimerRef.current);
        jumpHighlightTimerRef.current = null;
      }
      if (crossImportJumpTimerRef.current !== null) {
        window.clearTimeout(crossImportJumpTimerRef.current);
        crossImportJumpTimerRef.current = null;
      }
      pendingCrossImportRef.current = null;
      if (revealFrameRef.current !== null) {
        window.cancelAnimationFrame(revealFrameRef.current);
        revealFrameRef.current = null;
      }
      pendingMocefActionRef.current = null;
      operationsRef.current.forEach((controller) => controller.abort());
    };
  }, []);

  useEffect(() => {
    repositoryRef.current = repository;
    operationsRef.current.forEach((controller) => controller.abort());
    // 01F: a pending cross-import handoff and its jump timer belong to the
    // previous repository and must never surface in the new one.
    resetPendingCrossImport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repository]);

  useEffect(() => {
    // 01F: an identity switch discards a pending cross-import handoff and its
    // jump timer; nothing is carried into the next identity scope.
    resetPendingCrossImport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [careerIdentityScope]);

  const notify = (next: SessionApplicationV1[]) => {
    if (!mountedRef.current || repositoryRef.current !== repository) return;
    applicationsRef.current = next;
    setApplications(next);
    onChangedRef.current?.(next);
  };

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const repositoryChanged = loadedRepositoryRef.current !== repository;
    if (repositoryChanged) {
      // Owner-/Session-Wechsel: niemals die Bewerbungen des vorherigen
      // Repositories weiteranzeigen, während das neue list() läuft.
      loadedRepositoryRef.current = repository;
      applicationsRef.current = [];
      setApplications([]);
      setSelectedId(null);
      setHasLoaded(false);
    }
    setLoading(true);
    setLoadError("");
    // Load every page so the list, cockpit and career dashboard never show a
    // partial snapshot. Stop on a missing or repeated cursor (max 100 pages).
    const loadAllPages = async () => {
      const items: SessionApplicationV1[] = [];
      const seenCursors = new Set<string>();
      let cursor: string | null = null;
      for (let pageIndex = 0; pageIndex < 100; pageIndex += 1) {
        const page = await repository.list({
          signal: controller.signal,
          ...(cursor ? { cursor } : {}),
        });
        if (!active) return null;
        if (Array.isArray(page.items)) items.push(...page.items);
        const nextCursor = page.nextCursor;
        if (!nextCursor) break;
        if (seenCursors.has(nextCursor)) break;
        seenCursors.add(nextCursor);
        cursor = nextCursor;
      }
      return items;
    };
    loadAllPages()
      .then((items) => {
        if (!active || !items) return;
        applicationsRef.current = items;
        setApplications(items);
        setHasLoaded(true);
        onChangedRef.current?.(items);
      })
      .catch((err) => {
        if (!active || (err instanceof ApplicationRepositoryError && err.code === "aborted")) return;
        // Erst nach bestätigtem vollständigem Abruf darf ein Empty State
        // erscheinen; ein Ladefehler bleibt ein eigener, sichtbarer Zustand.
        setLoadError(errorLabel(t, err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [repository, t, refreshToken, loadAttempt]);

  useEffect(() => {
    setEditing(false);
    setEditDirty(false);
    setOwnLetterDirty(false);
    setEditError("");
    pendingNavigationRef.current = null;
    setPendingNavigation(null);
    setPendingSubmit(false);
    setDeleteConfirmId(null);
    setLetterDirty(false);
    setNewApplicationOpen(false);
    setNewApplicationError("");
    setNewApplicationNotice("");
    setManualDescriptionTarget(null);
    pendingMocefActionRef.current = null;
    setMocefDirty(false);
    setMobilePane("list");
    listScrollTopRef.current = 0;
    setDetailHighlightId(null);
    if (detailHighlightTimerRef.current !== null) {
      window.clearTimeout(detailHighlightTimerRef.current);
      detailHighlightTimerRef.current = null;
    }
    if (revealFrameRef.current !== null) {
      window.cancelAnimationFrame(revealFrameRef.current);
      revealFrameRef.current = null;
    }
  }, [repository]);

  useEffect(() => {
    setFollowUpDue(selected?.followUp?.dueOn ?? "");
    setFollowUpNote(selected?.followUp?.note ?? "");
    setFollowUpError("");
  }, [selectedId, repository]);

  useEffect(() => {
    const requested = routeInitialApplicationIdRef.current;
    if (requested) {
      if (applications.some((application) => application.localId === requested)) {
        routeInitialApplicationIdRef.current = null;
        setSelectedId(requested);
        setMobilePane("detail");
        return;
      }
      if (applications.length === 0) return;
      routeInitialApplicationIdRef.current = null;
    }
    setSelectedId((current) => {
      if (!current && applications[0]) return applications[0].localId;
      if (current && !applications.some((application) => application.localId === current)) {
        return applications[0]?.localId ?? null;
      }
      return current;
    });
  }, [applications]);

  useEffect(() => {
    setLetterDirty(false);
    setManualDescriptionTarget(null);
  }, [selectedId]);

  useEffect(() => {
    if (!navigationTarget || appliedNavigationRef.current === navigationTarget) return;
    const targetFound =
      !navigationTarget.localId ||
      applications.some((application) => application.localId === navigationTarget.localId);
    if (!targetFound) return;
    appliedNavigationRef.current = navigationTarget;
    // U08: a staged view must not re-apply after a programmatic navigation
    // and strand the newly selected application behind a stale dialog.
    dropStagedView();
    if (navigationTarget.tab) setActiveTab(navigationTarget.tab);
    if (navigationTarget.localId) setSelectedId(navigationTarget.localId);
    if (navigationTarget.localId || navigationTarget.tab) {
      captureListScroll();
      setMobilePane("detail");
    }
    if (routeEnabled) {
      writeProfileRouteState(
        {
          tab: "applications",
          ...(navigationTarget.localId
            ? { applicationId: navigationTarget.localId }
            : {}),
          ...(navigationTarget.tab
            ? { applicationView: navigationTarget.tab }
            : {}),
        },
        "replace",
        { preserveHash: true }
      );
    }
  }, [navigationTarget, applications, routeEnabled]);

  // C13: browser back/forward restores the application sub-tab and selection.
  useEffect(() => {
    if (!routeEnabled) return;
    const onPopState = () => {
      if (window.location.pathname !== "/profil") return;
      const next = parseProfileRouteState();
      if (next.tab !== "applications") return;
      // U08: browser history navigation supersedes a staged view; the target
      // selection must not stay hidden behind a stale guard dialog.
      dropStagedView();
      captureListScroll();
      setActiveTab(next.applicationView);
      setMobilePane("detail");
      if (next.applicationId) {
        const exists = applicationsRef.current.some(
          (application) => application.localId === next.applicationId
        );
        if (exists) setSelectedId(next.applicationId);
        else routeInitialApplicationIdRef.current = next.applicationId;
      } else {
        setSelectedId(applicationsRef.current[0]?.localId ?? null);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [routeEnabled]);

  const metrics = useMemo(() => ({
    total: applications.length,
    draft: applications.filter((application) => application.status === "draft").length,
    submitted: applications.filter((application) => application.status === "submitted").length,
    interview: applications.filter((application) => application.status === "interview").length,
    openFollowUps: applications.filter((application) => application.followUp?.status === "open").length,
  }), [applications]);

  const actionItems = useMemo(() => {
    const groups = { overdue: [] as SessionApplicationV1[], today: [] as SessionApplicationV1[], soon: [] as SessionApplicationV1[] };
    for (const application of applications) {
      if (application.followUp?.status !== "open") continue;
      const days = daysFromToday(application.followUp.dueOn);
      if (days < 0) groups.overdue.push(application);
      else if (days === 0) groups.today.push(application);
      else if (days <= 7) groups.soon.push(application);
    }
    const byDue = (a: SessionApplicationV1, b: SessionApplicationV1) =>
      (a.followUp?.dueOn ?? "").localeCompare(b.followUp?.dueOn ?? "") ||
      a.localId.localeCompare(b.localId);
    groups.overdue.sort(byDue);
    groups.today.sort(byDue);
    groups.soon.sort(byDue);
    return groups;
  }, [applications]);

  const searchTokens = useMemo(
    () => normalizeSearchText(searchQuery).trim().split(/\s+/).filter(Boolean),
    [searchQuery]
  );

  const visible = useMemo(
    () => computeVisibleApplications(applications, filter, sort, searchTokens),
    [applications, filter, sort, searchTokens]
  );

  const selected = applications.find((application) => application.localId === selectedId) ?? null;
  const selectedVisibleIndex = selected
    ? visible.findIndex((application) => application.localId === selected.localId)
    : -1;
  const previousVisibleId =
    selectedVisibleIndex > 0 ? visible[selectedVisibleIndex - 1].localId : null;
  const nextVisibleId =
    selectedVisibleIndex >= 0 && selectedVisibleIndex < visible.length - 1
      ? visible[selectedVisibleIndex + 1].localId
      : null;
  // 01L review M3: never leave the mobile detail pane blank when the selected
  // application disappears (delete, repository refresh, filter/empty state).
  useEffect(() => {
    if (!hasLoaded || selected) return;
    if (mobilePane === "detail" && !routeInitialApplicationIdRef.current) {
      setMobilePane("list");
    }
  }, [hasLoaded, selected, mobilePane]);
  const repositoryReady = loadedRepositoryRef.current === repository;
  const isInitialLoading = !repositoryReady || (loading && !hasLoaded);
  const isRefreshing = repositoryReady && loading && hasLoaded;
  const showData = repositoryReady && hasLoaded && applications.length > 0;
  const showEmpty =
    repositoryReady && hasLoaded && !loading && !loadError && applications.length === 0;
  const showInitialLoadError =
    repositoryReady && !hasLoaded && !loading && Boolean(loadError) && applications.length === 0;
  const showRefreshError = repositoryReady && hasLoaded && !loading && Boolean(loadError);

  // U08: the selection always mirrors the visible (filtered/searched/sorted)
  // list: kept while still visible, otherwise the first visible application is
  // selected deterministically, or an explicit none for an empty list. A
  // staged (guard-pending) view change waits for continue/discard/save, and a
  // pending route target keeps its own selection flow. No writes or
  // repository mutations happen here; selection stays pure UI state.
  useEffect(() => {
    if (!showData) return;
    if (pendingNavigationRef.current?.target.kind === "view") return;
    if (routeInitialApplicationIdRef.current) return;
    setSelectedId((current) => {
      if (current && visible.some((application) => application.localId === current)) return current;
      return visible[0]?.localId ?? null;
    });
  }, [showData, visible, selectedId]);

  useEffect(() => {
    // 01F: the career-context area is only mounted while applications are
    // shown; a pending handoff for it must not survive to reappear later.
    if (showData) return;
    if (pendingCrossImportRef.current?.target !== "career-context") return;
    resetPendingCrossImport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showData]);

  const replace = (updated: SessionApplicationV1) => {
    const next = applicationsRef.current.map((application) =>
      application.localId === updated.localId ? updated : application
    );
    notify(next);
  };

  const runResult = async <T,>(
    action: (signal: AbortSignal, current: () => boolean) => Promise<T>
  ): Promise<T> => {
    if (runningRef.current) {
      throw new ApplicationRepositoryError(
        "Another application operation is already running",
        "conflict"
      );
    }
    runningRef.current = true;
    setBusy(true);
    const controller = new AbortController();
    const repositoryAtStart = repository;
    const current = () =>
      mountedRef.current &&
      repositoryRef.current === repositoryAtStart &&
      !controller.signal.aborted;
    operationsRef.current.add(controller);
    setError("");
    try {
      return await action(controller.signal, current);
    } finally {
      operationsRef.current.delete(controller);
      runningRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  };

  const run = async (
    action: (signal: AbortSignal, current: () => boolean) => Promise<void>,
    onError?: (message: string, err: unknown) => void
  ) => {
    if (runningRef.current) return;
    runningRef.current = true;
    setBusy(true);
    const controller = new AbortController();
    const repositoryAtStart = repository;
    const current = () =>
      mountedRef.current &&
      repositoryRef.current === repositoryAtStart &&
      !controller.signal.aborted;
    operationsRef.current.add(controller);
    setError("");
    setOperationNotice("");
    try {
      await action(controller.signal, current);
    } catch (err) {
      if (!current()) return;
      if (err instanceof ApplicationRepositoryError && err.code === "version_conflict") {
        void repository
          .list()
          .then((page) => {
            if (!current()) return;
            applicationsRef.current = page.items;
            setApplications(page.items);
          })
          .catch(() => {});
      }
      const message = errorLabel(t, err);
      if (onError) onError(message, err);
      else setError(message);
    } finally {
      operationsRef.current.delete(controller);
      runningRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  };

  const tabId = (tab: ApplicationTab) => `${tabBaseId}-tab-${tab}`;
  const panelId = (tab: ApplicationTab) => `${tabBaseId}-panel-${tab}`;

  // 01L review M2: display:none resets scrollTop in real browsers when the
  // mobile detail pane hides the list. Track the real list scroll separately
  // and only touch it while the list is actually visible.
  const isNarrowListViewport = () => {
    if (typeof window === "undefined") return false;
    if (typeof window.matchMedia === "function") {
      const query = window.matchMedia("(max-width: 980px)");
      if (query?.matches) return true;
    }
    return (
      typeof window.innerWidth === "number" &&
      window.innerWidth > 0 &&
      window.innerWidth <= 980
    );
  };

  const isListHiddenOnMobile = (list: HTMLElement): boolean => {
    if (mobilePaneRef.current === "detail" && isNarrowListViewport()) return true;
    if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
      const style = window.getComputedStyle(list);
      if (style.display === "none" || style.visibility === "hidden") return true;
    }
    return false;
  };

  const captureListScroll = () => {
    const list = applicationsListRef.current;
    if (!list) return;
    if (mobilePaneRef.current === "detail") return;
    if (isListHiddenOnMobile(list)) return;
    listScrollTopRef.current = list.scrollTop;
  };

  const handleListScroll = () => {
    const list = applicationsListRef.current;
    if (!list) return;
    if (mobilePaneRef.current === "detail") return;
    if (isListHiddenOnMobile(list)) return;
    listScrollTopRef.current = list.scrollTop;
  };

  // 01L: bring the selected card into view inside the independent list scroll
  // container only. Never touches page/document scroll; safe on refresh because
  // the effect below depends on explicit selection/filter/sort state.
  const revealListItemInContainer = (applicationId: string) => {
    const list = applicationsListRef.current;
    if (!list) return;
    if (isListHiddenOnMobile(list)) return;
    const row =
      Array.from(list.querySelectorAll<HTMLElement>("[data-application-id]")).find(
        (element) => element.dataset.applicationId === applicationId
      ) ?? null;
    if (!row) return;
    const listRect = list.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    const margin = 8;
    if (listRect.height > 0 && rowRect.height > 0) {
      if (rowRect.top < listRect.top) {
        list.scrollTop = Math.max(0, list.scrollTop + rowRect.top - listRect.top - margin);
      } else if (rowRect.bottom > listRect.bottom) {
        list.scrollTop = Math.max(
          0,
          list.scrollTop + rowRect.bottom - listRect.bottom + margin
        );
      }
      listScrollTopRef.current = list.scrollTop;
      return;
    }
    const listHeight = list.clientHeight;
    if (listHeight <= 0 || row.offsetHeight <= 0) return;
    const rowTop = row.offsetTop;
    const rowBottom = rowTop + row.offsetHeight;
    if (rowTop < list.scrollTop) {
      list.scrollTop = Math.max(0, rowTop - margin);
    } else if (rowBottom > list.scrollTop + listHeight) {
      list.scrollTop = Math.max(0, rowBottom - listHeight + margin);
    }
    listScrollTopRef.current = list.scrollTop;
  };

  useEffect(() => {
    if (!selectedId || typeof window === "undefined") return;
    const frame = window.requestAnimationFrame(() => {
      if (mountedRef.current) revealListItemInContainer(selectedId);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedId, filter, sort]);

  const clearDetailHighlight = () => {
    if (detailHighlightTimerRef.current !== null) {
      window.clearTimeout(detailHighlightTimerRef.current);
      detailHighlightTimerRef.current = null;
    }
    if (revealFrameRef.current !== null) {
      window.cancelAnimationFrame(revealFrameRef.current);
      revealFrameRef.current = null;
    }
    setDetailHighlightId(null);
  };

  // K07: controlled reveal for explicit selections only. Scrolls only when the
  // detail is outside the usable viewport, focuses the detail heading without
  // scrolling and applies a short, cleaned-up target highlight.
  const revealApplicationDetail = (applicationId: string) => {
    if (typeof window === "undefined") return;
    if (revealFrameRef.current !== null) window.cancelAnimationFrame(revealFrameRef.current);
    revealFrameRef.current = window.requestAnimationFrame(() => {
      revealFrameRef.current = null;
      if (!mountedRef.current) return;
      const detail = detailRef.current;
      if (!detail || detail.dataset.applicationId !== applicationId) return;
      const reducedMotion = prefersReducedMotion();
      if (!isTargetVisibleInViewport(detail)) {
        detail.scrollIntoView?.({ block: "start", behavior: reducedMotion ? "auto" : "smooth" });
      }
      overviewHeadingRef.current?.focus?.({ preventScroll: true });
      if (detailHighlightTimerRef.current !== null) {
        window.clearTimeout(detailHighlightTimerRef.current);
      }
      setDetailHighlightId(applicationId);
      detailHighlightTimerRef.current = window.setTimeout(() => {
        detailHighlightTimerRef.current = null;
        if (mountedRef.current) setDetailHighlightId(null);
      }, TARGET_HIGHLIGHT_MS);
    });
  };

  const closeEditMask = (restoreFocus = true) => {
    setEditing(false);
    setEditDirty(false);
    setEditError("");
    if (restoreFocus && typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        if (!mountedRef.current) return;
        editTriggerRef.current?.focus({ preventScroll: true });
      });
    }
  };

  // 01L review M1: user-initiated close (X, Escape, form Cancel) must not
  // silently drop dirty edit input. Clean closes stay immediate; dirty closes
  // open the existing pending-navigation guard above the mask.
  const requestCloseEditMask = () => {
    if (busy) return;
    if (editDirty) {
      beginPendingNavigation({ kind: "close" }, "edit");
      return;
    }
    closeEditMask(true);
  };

  const applySelection = (id: string, tab?: ApplicationTab) => {
    const nextTab = tab ?? "overview";
    captureListScroll();
    setSelectedId(id);
    setActiveTab(nextTab);
    setMobilePane("detail");
    setEditing(false);
    setEditDirty(false);
    setOwnLetterDirty(false);
    setEditError("");
    setError("");
    setPendingSubmit(false);
    setDeleteConfirmId(null);
    setOperationNotice("");
    if (routeEnabled) {
      writeProfileRouteState(
        { tab: "applications", applicationId: id, applicationView: nextTab },
        "push",
        { preserveHash: true }
      );
    }
    revealApplicationDetail(id);
  };

  const applyPendingNavigation = (target: PendingNavigation["target"]) => {
    if (target.kind === "close") {
      closeEditMask(true);
      return;
    }
    if (target.kind === "view") {
      // U08: apply the staged view; the reconciliation effect then selects the
      // first visible application deterministically (or explicit none for 0).
      const nextTokens = normalizeSearchText(target.search).trim().split(/\s+/).filter(Boolean);
      const nextVisible = computeVisibleApplications(
        applicationsRef.current,
        target.filter,
        sort,
        nextTokens
      );
      const selectionChanges =
        selectedId === null
          ? nextVisible.length > 0
          : !nextVisible.some((entry) => entry.localId === selectedId);
      setFilter(target.filter);
      setSearchQuery(target.search);
      if (selectionChanges) setSelectedId(nextVisible[0]?.localId ?? null);
      setError("");
      requestAnimationFrame(() => {
        if (!mountedRef.current) return;
        applicationsListRef.current?.focus({ preventScroll: true });
      });
      return;
    }
    if (target.kind === "area") {
      performWorkspaceAreaSelection(target.area);
      return;
    }
    if (target.kind === "tab") {
      setActiveTab(target.tab);
      setError("");
      if (routeEnabled) {
        writeProfileRouteState(
          { tab: "applications", applicationView: target.tab },
          "push",
          { preserveHash: true }
        );
      }
      requestAnimationFrame(() => tabRefs.current[target.tab]?.focus());
      return;
    }
    const nextTab = target.tab ?? "overview";
    captureListScroll();
    setSelectedId(target.localId);
    setActiveTab(nextTab);
    setMobilePane("detail");
    setEditing(false);
    setEditDirty(false);
    setOwnLetterDirty(false);
    setEditError("");
    setError("");
    setPendingSubmit(false);
    setDeleteConfirmId(null);
    if (routeEnabled) {
      writeProfileRouteState(
        {
          tab: "applications",
          applicationId: target.localId,
          applicationView: nextTab,
        },
        "push",
        { preserveHash: true }
      );
    }
    revealApplicationDetail(target.localId);
    requestAnimationFrame(() => overviewHeadingRef.current?.focus({ preventScroll: true }));
  };

  const beginPendingNavigation = (target: PendingNavigation["target"], source: PendingNavigation["source"]) => {
    const pending: PendingNavigation = { target, source };
    pendingNavigationRef.current = pending;
    setPendingNavigation(pending);
    setError("");
    focusPendingNavigationTrigger();
  };

  // U08: MOCEF has no Save button in the guard dialog, so its Discard button
  // takes the initial focus; every other source starts on Save.
  const focusPendingNavigationTrigger = () => {
    requestAnimationFrame(() => {
      const target =
        pendingNavigationRef.current?.source === "mocef"
          ? pendingNavigationDiscardRef.current
          : pendingNavigationSaveRef.current;
      target?.focus();
    });
  };

  const guardNavigation = (target: PendingNavigation["target"]): boolean => {
    if (letterDirty) {
      setError(t("applications.letterComparison.finishFirst"));
      return false;
    }
    if (editing) {
      if (editDirty) {
        beginPendingNavigation(target, "edit");
        return false;
      }
      setEditing(false);
      setEditDirty(false);
      setEditError("");
    }
    if (ownLetterDirty) {
      beginPendingNavigation(target, "ownLetter");
      return false;
    }
    return true;
  };

  // U08: dirty drafts that exist beside the list view. Priority matches the
  // edit mask order: edit form, own letter, letter comparison, MOCEF input.
  const viewGuardSource = (): PendingNavigation["source"] | null => {
    if (editing && editDirty) return "edit";
    if (ownLetterDirty) return "ownLetter";
    if (letterDirty) return "letter";
    if (mocefDirty) return "mocef";
    return null;
  };

  // U08: programmatic navigation (openRequest, navigationTarget, popstate)
  // supersedes a staged filter/search view. Dropping it keeps the applied
  // filter and the selection in sync and never strands a hidden selection
  // behind a stale guard dialog; dirty drafts themselves stay untouched.
  const dropStagedView = () => {
    if (pendingNavigationRef.current?.target.kind !== "view") return;
    pendingNavigationRef.current = null;
    setPendingNavigation(null);
  };

  // U08: filter/search changes preview their effect with the shared list
  // derivation. A change that keeps the selection visible (or leaves an empty
  // selection empty) applies immediately. A change that would switch or clear
  // the selection while a draft is dirty is staged in the existing
  // pending-navigation guard: continue keeps the old filter, selection and
  // draft; discard applies the new view and drops the draft; save-and-switch
  // saves first and then applies the new view. Sort changes never change list
  // membership and are not guarded.
  const requestViewChange = (next: { filter?: ApplicationFilter; search?: string }): boolean => {
    const nextFilter = next.filter ?? filter;
    const nextSearch = next.search ?? searchQuery;
    if (nextFilter === filter && nextSearch === searchQuery) return true;
    const nextTokens = normalizeSearchText(nextSearch).trim().split(/\s+/).filter(Boolean);
    const nextVisible = computeVisibleApplications(
      applicationsRef.current,
      nextFilter,
      sort,
      nextTokens
    );
    const selectionChanges =
      selectedId === null ? nextVisible.length > 0 : !nextVisible.some((entry) => entry.localId === selectedId);
    const source = selectionChanges ? viewGuardSource() : null;
    if (!source) {
      setFilter(nextFilter);
      setSearchQuery(nextSearch);
      // Resolve the deterministic selection in the same batch so the detail
      // pane never renders a hidden selection for a frame.
      if (selectionChanges) setSelectedId(nextVisible[0]?.localId ?? null);
      return true;
    }
    beginPendingNavigation({ kind: "view", filter: nextFilter, search: nextSearch }, source);
    return false;
  };

  const continueEditing = () => {
    const source = pendingNavigationRef.current?.source;
    pendingNavigationRef.current = null;
    setPendingNavigation(null);
    requestAnimationFrame(() => {
      if (source === "ownLetter") ownLetterEditorRef.current?.focus();
      else if (source === "edit") editFormRef.current?.focus();
      else if (mountedRef.current) {
        // U08: letter/MOCEF view guards have no form to return to here; keep
        // keyboard focus on the (focusable) application list container.
        applicationsListRef.current?.focus({ preventScroll: true });
      }
    });
  };

  const discardPendingEdit = () => {
    const pending = pendingNavigationRef.current;
    if (!pending) return;
    if (pending.source === "mocef" && pending.target.kind === "view") {
      // P2: the custom pending-navigation dialog already confirmed the
      // discard; close/reset the workspace without a second native prompt.
      // Keep the staged view pending until the confirmed close result arrives.
      setPendingNavigation(null);
      setMocefConfirmedCloseRequest((value) => value + 1);
      return;
    }
    pendingNavigationRef.current = null;
    setPendingNavigation(null);
    if (pending.source === "ownLetter") {
      ownLetterEditorRef.current?.discard();
      setOwnLetterDirty(false);
    } else if (pending.source === "letter") {
      letterComparisonRef.current?.discard();
      setLetterDirty(false);
    } else if (pending.source === "edit") {
      setEditing(false);
      setEditDirty(false);
      setEditError("");
    }
    applyPendingNavigation(pending.target);
  };

  const savePendingEdit = () => {
    const pending = pendingNavigationRef.current;
    if (!pending) return;
    // U08: MOCEF input has no save action here — its workspace discards via
    // the close confirmation, so only discard/continue are offered.
    if (pending.source === "mocef") return;
    if (pending.source === "ownLetter") ownLetterEditorRef.current?.save();
    else if (pending.source === "letter") letterComparisonRef.current?.save();
    else editFormRef.current?.save();
  };

  // U08: a staged view that waited for a letter save is applied as soon as the
  // save completes (save-and-switch). A failed save keeps it staged so the
  // guard dialog can be retried, discarded or continued.
  const applyStagedViewAfterLetterSave = () => {
    const pending = pendingNavigationRef.current;
    if (pending?.source !== "letter" || pending.target.kind !== "view") return;
    pendingNavigationRef.current = null;
    setPendingNavigation(null);
    applyPendingNavigation(pending.target);
  };

  useEffect(() => {
    if (!pendingNavigation) return;
    const frame = requestAnimationFrame(() => {
      const target =
        pendingNavigation.source === "mocef"
          ? pendingNavigationDiscardRef.current
          : pendingNavigationSaveRef.current;
      target?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        continueEditing();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = pendingNavigationDialogRef.current;
      if (!dialog) return;
      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [pendingNavigation]);

  // K06: `selectedId` is the single source of truth. Action-needed items,
  // list cards, planning items, openRequest/navigationTarget/popstate and the
  // detail all resolve through this selection path.
  const selectApplication = (id: string, options?: { tab?: ApplicationTab }): boolean => {
    const nextTab = options?.tab;
    const pendingTarget: PendingNavigation["target"] = {
      kind: "application",
      localId: id,
      ...(nextTab ? { tab: nextTab } : {}),
    };
    if (!guardNavigation(pendingTarget)) return false;
    if (id === selectedId) {
      captureListScroll();
      if (nextTab) {
        setActiveTab(nextTab);
        if (routeEnabled) {
          writeProfileRouteState(
            { tab: "applications", applicationId: id, applicationView: nextTab },
            "replace",
            { preserveHash: true }
          );
        }
      }
      setMobilePane("detail");
      revealApplicationDetail(id);
      revealListItemInContainer(id);
      return true;
    }
    if (workspaceOpen && mocefDirty) {
      // K16: unsaved MOCEF workflow input has priority. Ask the workspace to
      // close (its dirty confirm prompt decides) and only select/reveal after
      // a confirmed close; cancel keeps selection, filter and input untouched.
      pendingMocefActionRef.current = {
        kind: "select",
        localId: id,
        ...(nextTab ? { tab: nextTab } : {}),
      };
      clearDetailHighlight();
      setMocefCloseRequest((value) => value + 1);
      return false;
    }
    applySelection(id, nextTab);
    return true;
  };

  selectApplicationRef.current = selectApplication;
  const handleCardSelect = useCallback((localId: string) => {
    selectApplicationRef.current(localId);
  }, []);

  // 01L correction: previous/next follows the current filtered, searched and
  // sorted `visible` order and reuses the existing selectApplication path so
  // dirty edit/own-letter/MOCEF guards, reveal, highlight and mobile pane
  // behavior stay identical. Boundary or hidden selection disables both.
  const handlePreviousApplication = () => {
    if (previousVisibleId) selectApplication(previousVisibleId);
  };
  const handleNextApplication = () => {
    if (nextVisibleId) selectApplication(nextVisibleId);
  };

  const selectTab = (tab: ApplicationTab): boolean => {
    if (tab === activeTab) return true;
    if (!guardNavigation({ kind: "tab", tab })) return false;
    setActiveTab(tab);
    setError("");
    if (routeEnabled) {
      writeProfileRouteState(
        { tab: "applications", applicationView: tab },
        "push",
        { preserveHash: true }
      );
    }
    return true;
  };

  const scrollToTarget = (target: HTMLElement | null) => {
    if (!target) return;
    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView?.({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  const handleNavigateToOverview = () => {
    if (!selectTab("overview")) return;
    requestAnimationFrame(() => {
      scrollToTarget(overviewHeadingRef.current);
      overviewHeadingRef.current?.focus({ preventScroll: true });
    });
  };

  const focusSelectedListCard = () => {
    applicationsListRef.current
      ?.querySelector<HTMLButtonElement>(".applications-list__item--active")
      ?.focus({ preventScroll: true });
  };

  const handleMobileBackToList = () => {
    setMobilePane("list");
    requestAnimationFrame(() => {
      if (!mountedRef.current) return;
      const list = applicationsListRef.current;
      if (list) list.scrollTop = listScrollTopRef.current;
      focusSelectedListCard();
    });
  };

  const handleShowApplicationList = () => {
    setMobilePane("list");
    requestAnimationFrame(() => {
      const list = applicationsListRef.current;
      if (list) list.scrollTop = listScrollTopRef.current;
      scrollToTarget(list);
      focusSelectedListCard();
    });
  };

  const handleMobilePaneSelect = (id: string) => {
    if (id === "list") {
      setMobilePane("list");
      requestAnimationFrame(() => {
        if (!mountedRef.current) return;
        const list = applicationsListRef.current;
        if (list) list.scrollTop = listScrollTopRef.current;
      });
      return;
    }
    captureListScroll();
    setMobilePane("detail");
  };

  const handleOpenDraft = () => {
    if (!selectTab("documents")) return;
    requestAnimationFrame(() => {
      const ownLetter = document.getElementById("applications-own-letter");
      scrollToTarget(ownLetter);
      ownLetterEditorRef.current?.open();
    });
  };

  // JM-CAREER-DASHBOARD-ANALYTICS-01: dashboard drill-down. Maps onto the
  // existing filter state only — no routing, no API call, no reload.
  const handleCareerDrillDown = (target: CareerDashboardDrillDown) => {
    requestViewChange({ filter: target.kind === "status" ? target.status : "all" });
    focusAreaTarget("applications-title");
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, tab: ApplicationTab) => {
    const index = APPLICATION_TABS.indexOf(tab);
    let nextIndex: number;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % APPLICATION_TABS.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + APPLICATION_TABS.length) % APPLICATION_TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = APPLICATION_TABS.length - 1;
    else return;
    event.preventDefault();
    const next = APPLICATION_TABS[nextIndex];
    if (selectTab(next)) tabRefs.current[next]?.focus();
  };

  const handleTransition = (to: ApplicationStatus, confirmed = false) => {
    if (!selected) return;
    if (to === "submitted" && !confirmed) {
      setPendingSubmit(true);
      return;
    }
    void run(async (signal, current) => {
      const updated = await repository.transitionStatus(selected.localId, {
        expectedVersion: selected.version,
        to,
        at: nowIso(),
        signal,
        ...(to === "submitted" ? { confirmed: true } : {}),
      });
      if (!current()) return;
      replace(updated);
      setPendingSubmit(false);
      setOperationNotice(t("applications.notice.statusSaved"));
    });
  };

  const handleSaveVersion = () => {
    if (!selected || !selected.documents.coverLetterDraft.trim()) return;
    void run(async (signal, current) => {
      const updated = await repository.addCoverLetterVersion(selected.localId, {
        expectedVersion: selected.version,
        signal,
        version: {
          versionId: localId(),
          jobId: selected.job.jobId,
          createdAt: nowIso(),
          content: selected.documents.coverLetterDraft,
          source: "manual",
        },
      });
      if (!current()) return;
      replace(updated);
      setOperationNotice(t("applications.notice.versionSaved"));
    });
  };

  const handleCvReferenceChange = (value: string) => {
    if (!selected) return;
    let cvReference: SessionApplicationV1["documents"]["cvReference"] | null = null;
    if (value.startsWith("builder:")) {
      const cvId = value.slice("builder:".length);
      const profile = cvBuilderProfiles.find((entry) => entry.cvId === cvId);
      if (!profile) return;
      cvReference = { cvId: profile.cvId, label: profile.name, cvSource: "builder" };
    } else if (value.startsWith("uploaded:")) {
      const cvId = value.slice("uploaded:".length);
      const document = cvDocuments.find((entry) => entry.id === cvId);
      if (!document) return;
      cvReference = { cvId: document.id, label: document.name, cvSource: "uploaded" };
    } else if (value.startsWith("persistent:")) {
      const cvId = value.slice("persistent:".length);
      const document = persistentCvs.find((entry) => entry.cvId === cvId);
      if (!document || document.processingStatus !== "ready") return;
      cvReference = {
        cvId: document.cvId,
        ...(document.documentId ? { documentId: document.documentId } : {}),
        label: document.filename,
        cvSource: "uploaded",
      };
    } else if (value !== "none") {
      return;
    }
    void run(async (signal, current) => {
      const updated = await repository.update(selected.localId, {
        expectedVersion: selected.version,
        changes: { cvReference },
        signal,
      });
      if (!current()) return;
      replace(updated);
      setOperationNotice(t("applications.notice.cvReferenceSaved"));
    });
  };

  const handleFeedback = () => {
    if (!selected || !feedback.trim()) return;
    void run(async (signal, current) => {
      const updated = await repository.addHistory(selected.localId, {
        kind: "feedback",
        signal,
        expectedVersion: selected.version,
        id: localId(),
        at: nowIso(),
        text: feedback.trim(),
      });
      if (!current()) return;
      replace(updated);
      setFeedback("");
      setOperationNotice(t("applications.notice.feedbackSaved"));
    });
  };

  const handleInterview = () => {
    if (!selected || !interviewAt) return;
    void run(async (signal, current) => {
      const updated = await repository.addHistory(selected.localId, {
        kind: "interview",
        signal,
        expectedVersion: selected.version,
        id: localId(),
        at: nowIso(),
        scheduledAt: new Date(interviewAt).toISOString(),
        ...(interviewNote.trim() ? { note: interviewNote.trim() } : {}),
      });
      if (!current()) return;
      replace(updated);
      setInterviewAt("");
      setInterviewNote("");
      setOperationNotice(t("applications.notice.interviewSaved"));
    });
  };

  const handleNote = () => {
    if (!selected || !note.trim()) return;
    void run(async (signal, current) => {
      const updated = await repository.addHistory(selected.localId, {
        kind: "note",
        signal,
        expectedVersion: selected.version,
        id: localId(),
        at: nowIso(),
        text: note.trim(),
      });
      if (!current()) return;
      replace(updated);
      setNote("");
      setOperationNotice(t("applications.notice.noteSaved"));
    });
  };

  const saveFollowUp = (followUp: ApplicationFollowUpV1) => {
    if (!selected) return;
    setFollowUpError("");
    void run(
      async (signal, current) => {
        const updated = await repository.update(selected.localId, {
          expectedVersion: selected.version,
          changes: { followUp },
          signal,
        });
        if (!current()) return;
        replace(updated);
        setFollowUpDue(updated.followUp?.dueOn ?? "");
        setFollowUpNote(updated.followUp?.note ?? "");
        setOperationNotice(t("applications.notice.followUpSaved"));
      },
      (message) => setFollowUpError(message)
    );
  };

  const handleSaveFollowUp = () => {
    if (!selected || !isValidCalendarDate(followUpDue)) {
      setFollowUpError(t("applications.followUp.invalidDate"));
      return;
    }
    const existing = selected.followUp;
    saveFollowUp({
      dueOn: followUpDue,
      ...(followUpNote.trim() ? { note: followUpNote.trim() } : {}),
      status: existing?.status ?? "open",
      ...(existing?.status === "completed" && existing.completedAt
        ? { completedAt: existing.completedAt }
        : {}),
    });
  };

  const handleCompleteFollowUp = () => {
    if (!selected?.followUp) return;
    saveFollowUp({
      ...selected.followUp,
      status: "completed",
      completedAt: nowIso(),
    });
  };

  const handleReopenFollowUp = () => {
    if (!selected?.followUp) return;
    saveFollowUp({
      dueOn: selected.followUp.dueOn,
      ...(selected.followUp.note ? { note: selected.followUp.note } : {}),
      status: "open",
    });
  };

  const handleRemoveFollowUp = () => {
    if (!selected) return;
    void run(
      async (signal, current) => {
        const updated = await repository.update(selected.localId, {
          expectedVersion: selected.version,
          changes: { followUp: null },
          signal,
        });
        if (!current()) return;
        replace(updated);
        setFollowUpDue("");
        setFollowUpNote("");
        setOperationNotice(t("applications.notice.followUpRemoved"));
      },
      (message) => setFollowUpError(message)
    );
  };

  const handleSaveLetterVersion = async (version: CoverLetterVersionV1): Promise<SessionApplicationV1> => {
    if (!selected) throw new Error("No application selected");
    return runResult(async (signal, current) => {
      const updated = await repository.addCoverLetterVersion(selected.localId, {
        expectedVersion: selected.version,
        version,
        signal,
      });
      if (!current()) {
        throw new ApplicationRepositoryError("Application operation was aborted", "aborted");
      }
      replace(updated);
      // U08: save-and-switch — apply the staged view after a successful save.
      applyStagedViewAfterLetterSave();
      return updated;
    });
  };

  const handleAdoptLetterDraft = async (content: string): Promise<SessionApplicationV1> => {
    if (!selected) throw new Error("No application selected");
    return runResult(async (signal, current) => {
      const updated = await repository.update(selected.localId, {
        expectedVersion: selected.version,
        changes: {
          coverLetterDraft: content,
          documentStatus: content.trim() ? "draft" : "missing",
        },
        signal,
      });
      if (!current()) {
        throw new ApplicationRepositoryError("Application operation was aborted", "aborted");
      }
      replace(updated);
      // U08: save-and-switch — apply the staged view after adopting the draft.
      applyStagedViewAfterLetterSave();
      return updated;
    });
  };

  const handleSaveEdits = (changes: SessionApplicationUpdateChanges) => {
    if (!selected) return;
    setEditError("");
    const pending = pendingNavigationRef.current;
    void run(
      async (signal, current) => {
        const updated = await repository.update(selected.localId, {
          expectedVersion: selected.version,
          changes,
          signal,
        });
        if (!current()) return;
        replace(updated);
        setEditing(false);
        setEditDirty(false);
        setOperationNotice(t("applications.notice.saved"));
        if (pending?.source === "edit") {
          pendingNavigationRef.current = null;
          setPendingNavigation(null);
          applyPendingNavigation(pending.target);
        } else if (typeof window !== "undefined") {
          window.requestAnimationFrame(() => {
            if (mountedRef.current) editTriggerRef.current?.focus({ preventScroll: true });
          });
        }
      },
      (message, err) => {
        setEditError(message);
        if (err instanceof ApplicationRepositoryError && err.code === "session_ended") {
          setError(message);
          setEditing(false);
          setEditDirty(false);
          pendingNavigationRef.current = null;
          setPendingNavigation(null);
          if (typeof window !== "undefined") {
            window.requestAnimationFrame(() => {
              if (mountedRef.current) editTriggerRef.current?.focus({ preventScroll: true });
            });
          }
        }
      }
    );
  };

  const handleSaveOwnLetter = async (content: string): Promise<void> => {
    if (!selected) throw new Error("No application selected");
    const applicationId = selected.localId;
    const expectedVersion = selected.version;
    const updated = await runResult(async (signal, current) => {
      const nextApplication = await repository.update(applicationId, {
        expectedVersion,
        changes: {
          coverLetterDraft: content,
          documentStatus: content.trim() ? "draft" : "missing",
        },
        signal,
      });
      if (!current()) {
        throw new ApplicationRepositoryError("Application update was aborted", "aborted");
      }
      return nextApplication;
    });
    replace(updated);
    setOwnLetterDirty(false);
    const pending = pendingNavigationRef.current;
    if (pending?.source === "ownLetter") {
      pendingNavigationRef.current = null;
      setPendingNavigation(null);
      applyPendingNavigation(pending.target);
    }
  };

  const handleExport = (application: SessionApplicationV1) => {
    void run(async (signal, current) => {
      const exported = await repository.export(application.localId, signal);
      if (!current()) return;
      const blob = new Blob([JSON.stringify(exported, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `bewerbung-${application.localId}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setOperationNotice(t("applications.notice.exported"));
    });
  };

  const handleDelete = (localIdToDelete: string) => {
    const current = applications.find((application) => application.localId === localIdToDelete);
    if (!current) return;
    void run(async (signal, isCurrent) => {
      await repository.delete(localIdToDelete, { expectedVersion: current.version, signal });
      if (!isCurrent()) return;
      notify(applications.filter((application) => application.localId !== localIdToDelete));
      setDeleteConfirmId(null);
      setEditing(false);
      setEditError("");
      setSelectedId(null);
      if (mobilePaneRef.current === "detail") setMobilePane("list");
      setOperationNotice(t("applications.notice.deleted"));
    });
  };

  const feedbackEntries = selected?.history.filter((entry) => entry.kind === "feedback") ?? [];
  const interviewEntries = selected?.history.filter((entry) => entry.kind === "interview") ?? [];

  const timeline = selected
    ? [
        ...selected.statusHistory.map((entry, index) => ({
          key: `status-${index}`,
          at: entry.at,
          label: `${statusLabel(t, entry.to)}`,
          detail: entry.note ?? "",
        })),
        ...selected.history.map((entry) => ({
          key: entry.id,
          at: entry.at,
          label:
            entry.kind === "feedback"
              ? t("applications.timeline.feedback")
              : entry.kind === "interview"
                ? t("applications.timeline.interview")
                : t("applications.timeline.note"),
          detail: entry.kind === "interview" ? `${entry.scheduledAt}${entry.note ? ` — ${entry.note}` : ""}` : entry.text,
        })),
      ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    : [];

  const handleOpenManualLetter = (job: Job) => {
    if (!onOpenLetter) {
      setNewApplicationError(t("applications.new.unavailable"));
      return;
    }
    setNewApplicationError("");
    onOpenLetter(job);
  };

  const handleSaveManualDraft = async (
    job: Job,
    reference: ApplicationJobReferenceV1
  ) => {
    setNewApplicationNotice("");
    if (!isAuthenticated) {
      setNewApplicationError(t("applications.new.authRequired"));
      throw new Error("Authentication required");
    }
    try {
      const existing = await repository.findByJob(job.slug);
      if (existing) {
        setSelectedId(existing.localId);
        setActiveTab("overview");
        setNewApplicationNotice(t("applications.new.draftExisting"));
        setNewApplicationOpen(false);
        return;
      }
      const application = await repository.create({
        job: reference,
        coverLetter: "",
        // Stable for this manual draft context. An uncertain create response can
        // be retried without creating a duplicate server application.
        idempotencyKey: `manual-draft:${reference.jobId}`,
      });
      const page = await repository.list();
      notify(page.items);
      setSelectedId(application.localId);
      setActiveTab("overview");
      setNewApplicationNotice(t(
        storageMode === "remote"
          ? "applications.new.draftCreatedRemote"
          : "applications.new.draftCreated"
      ));
      setNewApplicationOpen(false);
    } catch (err) {
      setNewApplicationError(errorLabel(t, err));
      throw err;
    }
  };

  const handleOpenLetterForApplication = (application: SessionApplicationV1) => {
    if (!isAuthenticated) {
      setError(t("applications.new.authRequired"));
      return;
    }
    if (!onOpenLetter) {
      setError(t("applications.new.unavailable"));
      return;
    }
    const session = getManualJobSession(application.job.jobId);
    if (session) {
      setError("");
      onOpenLetter(session.job);
      return;
    }
    setManualDescriptionTarget(application);
    setActiveTab("documents");
  };

  const handleManualDescriptionReady = (job: Job) => {
    setManualDescriptionTarget(null);
    if (onOpenLetter) onOpenLetter(job);
  };

  type JumpTargetId =
    | "applications-title"
    | "applications-career-title"
    | "mocef-workspace"
    | "career-context-exchange";

  const focusAreaTarget = (targetId: JumpTargetId) => {
    if (typeof window === "undefined") return;
    window.setTimeout(() => {
      const element = document.getElementById(targetId);
      if (!element) return;
      const reducedMotion = prefersReducedMotion();
      element.scrollIntoView?.({ block: "start", behavior: reducedMotion ? "auto" : "smooth" });
      element.focus?.({ preventScroll: true });
    }, 0);
  };

  // K08: the area buttons are jump navigation, not content tabs. Each jump
  // briefly highlights the clicked button and the target section/heading and
  // then returns to the normal style; no persistent active state is stored.
  const flashJumpTarget = (
    targetId: JumpTargetId,
    area: WorkspaceArea | null,
    durationMs: number = JUMP_HIGHLIGHT_MS,
  ) => {
    if (typeof window === "undefined") return;
    if (crossImportJumpTimerRef.current !== null) {
      window.clearTimeout(crossImportJumpTimerRef.current);
      crossImportJumpTimerRef.current = null;
    }
    if (jumpHighlightTimerRef.current !== null) {
      window.clearTimeout(jumpHighlightTimerRef.current);
    }
    setJumpHighlightArea(area);
    setJumpHighlightTarget(targetId);
    jumpHighlightTimerRef.current = window.setTimeout(() => {
      jumpHighlightTimerRef.current = null;
      if (mountedRef.current) {
        setJumpHighlightArea(null);
        setJumpHighlightTarget(null);
      }
    }, durationMs);
    focusAreaTarget(targetId);
  };

  const performAreaJump = (area: WorkspaceArea) => {
    if (typeof window === "undefined") return;
    const targetId: JumpTargetId =
      area === "applications"
        ? "applications-title"
        : area === "career"
          ? "applications-career-title"
          : "mocef-workspace";
    setActiveArea(area);
    flashJumpTarget(targetId, area);
  };

  const handleCrossImportHandled = (id: number) => {
    setPendingCrossImport((current) => (current && current.id === id ? null : current));
    const pending = pendingCrossImportRef.current;
    if (!pending || pending.id !== id) return;
    pendingCrossImportRef.current = null;
    const targetId: JumpTargetId =
      pending.target === "mocef" ? "mocef-workspace" : "career-context-exchange";
    const area: WorkspaceArea = pending.target === "mocef" ? "mocef" : "career";
    // 01F: the jump starts only after the target area has consumed the
    // incoming import: the dialog is unmounted, the scroll lock released and
    // the target preview committed before scroll/focus/highlight begin.
    if (crossImportJumpTimerRef.current !== null) {
      window.clearTimeout(crossImportJumpTimerRef.current);
    }
    crossImportJumpTimerRef.current = window.setTimeout(() => {
      crossImportJumpTimerRef.current = null;
      if (!mountedRef.current) return;
      flashJumpTarget(targetId, area, IMPORT_TARGET_HIGHLIGHT_MS);
    }, CROSS_IMPORT_JUMP_DELAY_MS);
  };

  // 01F: the source area hands the file over on an explicit dialog click; the
  // target area opens through its own incoming-import effect, never on file
  // selection alone. Only the handoff and area switch happen here; the target
  // jump (scroll/focus/highlight) is scheduled once the handoff is handled.
  // Returns false when the requested target area is not mounted/available
  // (career context without applications), so no stale pending handoff exists.
  const requestCrossImport = (target: ExchangeImportTarget, file: ExchangeImportFilePayload): boolean => {
    if (target === "career-context" && !showData) return false;
    crossImportIdRef.current += 1;
    const next = { id: crossImportIdRef.current, target, file };
    pendingCrossImportRef.current = next;
    if (crossImportJumpTimerRef.current !== null) {
      window.clearTimeout(crossImportJumpTimerRef.current);
      crossImportJumpTimerRef.current = null;
    }
    setPendingCrossImport(next);
    setActiveArea(target === "mocef" ? "mocef" : "career");
    return true;
  };

  useEffect(() => {
    if (!openRequest) {
      appliedOpenRequestRef.current = null;
      closeRequestedForRequestRef.current = null;
      return;
    }
    if (!hasLoaded) {
      // Initial load failed: consume the pending request once so it cannot
      // apply unexpectedly on a later retry.
      if (loadError && appliedOpenRequestRef.current !== openRequest) {
        appliedOpenRequestRef.current = openRequest;
        closeRequestedForRequestRef.current = null;
        onOpenRequestHandledRef.current?.();
      }
      return;
    }
    if (appliedOpenRequestRef.current === openRequest) return;
    if (workspaceOpen) {
      // The MOCEF workspace may hold unsaved workflow input and block the
      // close via a discard prompt. Request the close once per openRequest and
      // wait for workspaceOpen to become false before applying anything.
      if (closeRequestedForRequestRef.current !== openRequest) {
        closeRequestedForRequestRef.current = openRequest;
        setMocefCloseRequest((value) => value + 1);
      }
      return;
    }
    appliedOpenRequestRef.current = openRequest;
    closeRequestedForRequestRef.current = null;
    if (openRequest.kind === "status") {
      captureListScroll();
      // U08: the programmatic filter supersedes any staged view so the new
      // filter applies atomically and the reconciliation effect re-selects a
      // visible application instead of stranding a hidden one.
      dropStagedView();
      setFilter(openRequest.status);
      setMobilePane("detail");
      setActiveArea("applications");
      onOpenRequestHandledRef.current?.();
      focusAreaTarget("applications-title");
      return;
    }
    setActiveArea("career");
    onOpenRequestHandledRef.current?.();
    focusAreaTarget(
      applications.length > 0 ? "applications-career-title" : "applications-title"
    );
  }, [openRequest, hasLoaded, loadError, applications.length, workspaceOpen]);

  const performWorkspaceAreaSelection = (next: WorkspaceArea) => {
    if (next === "mocef") {
      setActiveArea("mocef");
      if (!workspaceOpen) setMocefOpenRequest((value) => value + 1);
      performAreaJump("mocef");
      return;
    }
    if (workspaceOpen) {
      // UX-03: switching to another area collapses the workspace without
      // discarding any input/selection/export state, then performs the jump.
      pendingMocefActionRef.current = { kind: "area", area: next };
      setMocefCollapseRequest((value) => value + 1);
      return;
    }
    performAreaJump(next);
  };

  const selectWorkspaceArea = (next: WorkspaceArea) => {
    if (!guardNavigation({ kind: "area", area: next })) return;
    performWorkspaceAreaSelection(next);
  };

  const handleMocefOpenChange = (nextOpen: boolean) => {
    setWorkspaceOpen(nextOpen);
    // UX-03: collapsing keeps unsaved MOCEF input (dirty stays exactly as the
    // workspace reports it); only explicit discard/reset clears it.
    setActiveArea((current) => {
      if (nextOpen) return "mocef";
      return current === "mocef" ? "applications" : current;
    });
  };

  const handleMocefCollapsed = (collapsed: boolean) => {
    if (!collapsed) return;
    setWorkspaceOpen(false);
    // Collapsing never clears dirty state or pending workspace input.
    const pending = pendingMocefActionRef.current;
    pendingMocefActionRef.current = null;
    if (!pending) return;
    if (pending.kind === "select") {
      applySelection(pending.localId, pending.tab);
      return;
    }
    performAreaJump(pending.area);
  };

  const handleMocefCloseResult = (closed: boolean) => {
    // Switching to another area or application while the workspace has
    // unsaved workflow input can be cancelled by the discard prompt; keep the
    // MOCEF area/selection/filter untouched then.
    if (!closed) {
      setActiveArea("mocef");
      pendingMocefActionRef.current = null;
      clearDetailHighlight();
      // U08: a cancelled MOCEF discard keeps the old filter, selection and
      // draft — drop the staged view without applying it.
      dropStagedView();
      // The user cancelled the discard prompt: consume a pending open request
      // instead of applying it later, and leave the status filter unchanged.
      if (openRequest && appliedOpenRequestRef.current !== openRequest) {
        appliedOpenRequestRef.current = openRequest;
        onOpenRequestHandledRef.current?.();
      }
      closeRequestedForRequestRef.current = null;
      return;
    }
    setWorkspaceOpen(false);
    setMocefDirty(false);
    // U08: confirmed MOCEF discard drops the draft and applies the staged
    // filter/search view; the reconciliation effect then picks the selection.
    const viewPending = pendingNavigationRef.current;
    if (viewPending?.target.kind === "view") {
      pendingNavigationRef.current = null;
      setPendingNavigation(null);
      applyPendingNavigation(viewPending.target);
    }
    const pending = pendingMocefActionRef.current;
    pendingMocefActionRef.current = null;
    if (!pending) return;
    if (pending.kind === "select") {
      applySelection(pending.localId, pending.tab);
      return;
    }
    performAreaJump(pending.area);
  };

  const selectedCvReference = selected?.documents.cvReference ?? null;
  const selectedCvSource = selectedCvReference?.cvSource ?? "uploaded";
  const selectedBuilderCv =
    selectedCvReference && selectedCvSource === "builder"
      ? cvBuilderProfiles.find((profile) => profile.cvId === selectedCvReference.cvId) ?? null
      : null;
  const selectedUploadedCv =
    selectedCvReference && selectedCvSource === "uploaded"
      ? cvDocuments.find((document) => document.id === selectedCvReference.cvId) ?? null
      : null;
  const selectedPersistentCv =
    selectedCvReference && selectedCvSource === "uploaded"
      ? persistentCvs.find((document) => document.cvId === selectedCvReference.cvId) ?? null
      : null;
  const selectedCvAvailable = selectedCvReference
    ? selectedCvSource === "builder"
      ? Boolean(selectedBuilderCv && hasCvBuilderTextContent(selectedBuilderCv.cvData))
      : Boolean(selectedUploadedCv || (selectedPersistentCv && selectedPersistentCv.processingStatus === "ready"))
    : true;
  const selectedCvValue = selectedCvReference
    ? selectedCvSource === "builder"
      ? `builder:${selectedCvReference.cvId}`
      : selectedPersistentCv
        ? `persistent:${selectedCvReference.cvId}`
        : `uploaded:${selectedCvReference.cvId}`
    : "none";

  // U08: pending-navigation copy per dirty source. MOCEF input is discarded
  // through its own workspace close confirmation, so it offers no Save.
  const pendingNavTitleKey =
    pendingNavigation?.source === "letter"
      ? "applications.letter.unsavedTitle"
      : pendingNavigation?.source === "mocef"
        ? "applications.mocef.unsavedTitle"
        : pendingNavigation?.source === "ownLetter"
          ? "applications.ownLetter.unsavedTitle"
          : "applications.edit.unsavedTitle";
  const pendingNavTextKey =
    pendingNavigation?.source === "letter"
      ? "applications.letter.unsavedText"
      : pendingNavigation?.source === "mocef"
        ? "applications.mocef.unsavedText"
        : pendingNavigation?.source === "ownLetter"
          ? "applications.ownLetter.unsavedText"
          : "applications.edit.unsavedText";
  const pendingNavSaveLabel =
    pendingNavigation?.source === "ownLetter"
      ? t("applications.ownLetter.saveAndSwitch")
      : pendingNavigation?.source === "letter"
        ? t("applications.letter.saveAndSwitch")
        : pendingNavigation?.target.kind === "close"
          ? t("applications.edit.saveChanges")
          : t("applications.edit.saveAndSwitch");

  return (
    <section className="applications-section" aria-labelledby="applications-title">
      <div className="applications-section__head">
        <div>
          <h2
            id="applications-title"
            tabIndex={-1}
            className={jumpHighlightTarget === "applications-title" ? "applications-jump-target" : undefined}
          >
            {t("dashboard.nav.applications")}
          </h2>
          <p className="applications-session-note" role="note">
            {storageMode === "remote" ? t("applications.remoteNotice") : t("applications.sessionOnly")}
            {migration && storageMode !== "remote" && applications.length ? (
              <button
                type="button"
                className="btn-ghost applications-migration-open"
                onClick={() => setMigrationOpen(true)}
              >
                {t("applications.migration.action")}
              </button>
            ) : null}
          </p>
        </div>
        <button
          type="button"
          className="letter-btn applications-new__open"
          aria-expanded={newApplicationOpen}
          aria-controls="applications-new-form"
          onClick={() => {
            setNewApplicationError("");
            setNewApplicationNotice("");
            setNewApplicationOpen((current) => !current);
          }}
        >
          + {t("applications.new.open")}
        </button>
      </div>

      <nav className="applications-areas" aria-label={t("applications.areas.aria")}>
        <div className="applications-areas__list" role="group">
          {([
            ["applications", "applications.areas.applications"],
            ["career", "applications.areas.career"],
            ["mocef", "applications.areas.mocef"],
          ] as const).map(([id, labelKey]) => (
            <button
              key={id}
              type="button"
              data-area={id}
              className={`applications-area-button${jumpHighlightArea === id ? " applications-area-button--jump" : ""}`}
              onClick={() => selectWorkspaceArea(id)}
            >
              {t(labelKey)}
            </button>
          ))}
        </div>
      </nav>

      <MocefExchangeWorkspace
        repository={repository}
        applications={applications}
        storageMode={storageMode}
        contextKey={careerProfileKey}
        onChanged={() => setLoadAttempt((attempt) => attempt + 1)}
        onOpenChange={handleMocefOpenChange}
        onDirtyChange={setMocefDirty}
        jumpHighlighted={jumpHighlightTarget === "mocef-workspace"}
        openRequest={mocefOpenRequest}
        closeRequest={mocefCloseRequest}
        confirmedCloseRequest={mocefConfirmedCloseRequest}
        onCloseResult={handleMocefCloseResult}
        collapseRequest={mocefCollapseRequest}
        onCollapseResult={handleMocefCollapsed}
        onOpenExternalImport={requestCrossImport}
        incomingImport={pendingCrossImport?.target === "mocef" ? pendingCrossImport : null}
        onIncomingImportHandled={handleCrossImportHandled}
      />

      {newApplicationOpen && (
        <div id="applications-new-form">
          <NewApplicationForm
            onGenerate={handleOpenManualLetter}
            onCancel={() => setNewApplicationOpen(false)}
            canSaveDraft={isAuthenticated}
            onSaveDraft={handleSaveManualDraft}
          />
        </div>
      )}

      {newApplicationError && (
        <p className="applications-new__error" role="alert">{newApplicationError}</p>
      )}
      {newApplicationNotice && (
        <p className="applications-new__ok" role="status">{newApplicationNotice}</p>
      )}

      {isInitialLoading && (
        <div className="applications-loading" role="status" aria-live="polite">
          <p className="applications-loading__text">{t("applications.loading")}</p>
          <div className="applications-skeleton" aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <div className="applications-skeleton__card" key={index}>
                <span className="applications-skeleton__line applications-skeleton__line--title" />
                <span className="applications-skeleton__line" />
                <span className="applications-skeleton__line applications-skeleton__line--short" />
              </div>
            ))}
          </div>
        </div>
      )}

      {isRefreshing && (
        <p className="applications-refreshing" role="status">
          {t("applications.loading.refreshing")}
        </p>
      )}

      {showInitialLoadError && (
        <div className="applications-load-error" role="alert">
          <div>
            <h3>{t("applications.loading.errorTitle")}</h3>
            <p>{loadError}</p>
          </div>
          <button
            type="button"
            className="letter-btn applications-load-error__retry"
            onClick={() => setLoadAttempt((attempt) => attempt + 1)}
          >
            {t("applications.loading.retry")}
          </button>
        </div>
      )}

      {showRefreshError && (
        <div className="applications-load-error" role="alert">
          <div>
            <p>{t("applications.loading.refreshError")}</p>
            <p>{loadError}</p>
          </div>
          <button
            type="button"
            className="letter-btn applications-load-error__retry"
            onClick={() => setLoadAttempt((attempt) => attempt + 1)}
          >
            {t("applications.loading.retry")}
          </button>
        </div>
      )}

      {showData && (
        <section className="applications-career" aria-labelledby="applications-career-title">
          <div className="jm-cockpit-section-head">
            <span className="jm-cockpit-section-position">
              {t("applications.cockpit.position", { index: 2, total: 3 })}
            </span>
            <h3
              id="applications-career-title"
              tabIndex={-1}
              className={jumpHighlightTarget === "applications-career-title" ? "applications-jump-target" : undefined}
            >
              {t("applications.cockpit.careerTitle")}
            </h3>
          </div>
            <CareerDashboard
              dashboard={careerDashboard}
              hiddenMetrics={["totalApplications", "drafts"]}
              applications={applications}
              careerContext={careerContext}
              onDrillDown={handleCareerDrillDown}
            />
            <CareerPlanningPanel
              planning={careerPlanning}
              onOpenApplication={(applicationId) => {
                selectApplication(applicationId);
              }}
            />
            <CareerContextExchange
              baseContext={careerContext}
              onApply={setCareerContext}
              onReset={resetCareerContext}
              onOpenExternalImport={requestCrossImport}
              incomingImport={pendingCrossImport?.target === "career-context" ? pendingCrossImport : null}
              onIncomingImportHandled={handleCrossImportHandled}
              contextKey={careerIdentityScope}
              jumpHighlighted={jumpHighlightTarget === "career-context-exchange"}
            />
          </section>
      )}

      {(showData || showEmpty) && (
        <section className="applications-management" aria-labelledby="applications-management-title">
          <div className="jm-cockpit-section-head">
            <span className="jm-cockpit-section-position">
              {t("applications.cockpit.position", { index: 3, total: 3 })}
            </span>
            <h3 id="applications-management-title">{t("dashboard.featureApplications")}</h3>
          </div>
          {showData && (
        <div className="applications-cockpit">
          <section className="applications-metrics" aria-labelledby="applications-metrics-title">
            <div className="jm-cockpit-section-head jm-cockpit-section-head--sub">
              <h4 id="applications-metrics-title">{t("applications.cockpit.title")}</h4>
            </div>
            <div className="jm-cockpit-kpi-group" data-kpi-group="status">
              <h5 className="jm-cockpit-group-title">{t("applications.cockpit.kpiGroupStatus")}</h5>
              <div className="applications-metrics__grid">
                {[
                  ["total", metrics.total, "applications.cockpit.total"],
                  ["draft", metrics.draft, "applications.cockpit.draft"],
                  ["submitted", metrics.submitted, "applications.cockpit.submitted"],
                  ["interview", metrics.interview, "applications.cockpit.interview"],
                ].map(([key, count, labelKey]) => (
                  <div className="applications-metric-card" key={String(key)}>
                    <strong>{String(count)}</strong>
                    <span>{t(String(labelKey))}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="jm-cockpit-kpi-group" data-kpi-group="follow-ups">
              <h5 className="jm-cockpit-group-title">{t("applications.cockpit.kpiGroupFollowUps")}</h5>
              <div className="applications-metrics__grid">
                {[
                  ["followUpOpen", metrics.openFollowUps, "applications.cockpit.openFollowUps"],
                ].map(([key, count, labelKey]) => (
                  <div className="applications-metric-card" key={String(key)}>
                    <strong>{String(count)}</strong>
                    <span>{t(String(labelKey))}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="applications-action-needed" aria-labelledby="applications-action-title">
            <div className="jm-cockpit-section-head jm-cockpit-section-head--sub">
              <h4 id="applications-action-title">{t("applications.cockpit.actionNeeded")}</h4>
            </div>
            {actionItems.overdue.length + actionItems.today.length + actionItems.soon.length === 0 ? (
              <p className="applications-cockpit__empty">{t("applications.cockpit.noActions")}</p>
            ) : (
              <div className="applications-action-needed__groups">
                {[
                  ["overdue", actionItems.overdue, "applications.cockpit.overdue"],
                  ["today", actionItems.today, "applications.cockpit.dueToday"],
                  ["soon", actionItems.soon, "applications.cockpit.dueSoon"],
                ].map(([kind, items, labelKey]) =>
                  (items as SessionApplicationV1[]).length === 0 ? null : (
                    <div className="applications-action-group" key={String(kind)}>
                      <h5>{t(String(labelKey))} ({ (items as SessionApplicationV1[]).length })</h5>
                      <ul>
                        {(items as SessionApplicationV1[]).map((application) => {
                          const isSelected = selected?.localId === application.localId;
                          return (
                            <li key={application.localId}>
                              <button
                                type="button"
                                className={`applications-action-item${isSelected ? " applications-action-item--selected" : ""}`}
                                data-selected={isSelected ? "true" : "false"}
                                aria-current={isSelected ? "true" : undefined}
                                onClick={() => {
                                  selectApplication(application.localId, { tab: "communication" });
                                }}
                              >
                                <strong>{application.job.title}</strong>
                                <span>{application.job.companyName}</span>
                                <span>{application.followUp ? followUpShortLabel(application.followUp, locale, t) : ""}</span>
                                {isSelected ? (
                                  <span className="applications-action-item__selected">
                                    <span aria-hidden="true">✓</span> {t("applications.compact.selected")}
                                  </span>
                                ) : null}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {showData && (
        <div className="applications-quick-filters" role="group" aria-label={t("applications.cockpit.quickFilters")}>
          {QUICK_FILTERS.map(({ id, labelKey }) => (
            <button
              key={id}
              type="button"
              className={`applications-quick-filter${filter === id ? " applications-quick-filter--active" : ""}`}
              aria-pressed={filter === id}
              onClick={() => requestViewChange({ filter: id })}
            >
              {t(labelKey)}
            </button>
          ))}
        </div>
      )}

      {showData && (
        <div className="applications-controls">
          <label className="letter-field">
            <span>{t("applications.filter")}</span>
            <select
              value={filter}
              onChange={(event) => requestViewChange({ filter: event.target.value as ApplicationFilter })}
            >
              <option value="all">{t("applications.filterAll")}</option>
              {STATUS_ORDER.map((status) => (
                <option key={status} value={status}>{statusLabel(t, status)}</option>
              ))}
              <option value="followUpOpen">{t("applications.cockpit.openFollowUps")}</option>
              <option value="followUpOverdue">{t("applications.cockpit.overdue")}</option>
            </select>
          </label>
          <label className="letter-field">
            <span>{t("applications.sort")}</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as ApplicationSort)}>
              <option value="newest">{t("applications.sortNewest")}</option>
              <option value="oldest">{t("applications.sortOldest")}</option>
              <option value="followUp">{t("applications.cockpit.sortFollowUp")}</option>
            </select>
          </label>
        </div>
      )}

      {showData && (
        <div className="applications-search" role="search" aria-label={t("applications.search.region")}>
          <label className="applications-search__field">
            <span>{t("applications.search.label")}</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => requestViewChange({ search: event.target.value })}
              placeholder={t("applications.search.placeholder")}
              autoComplete="off"
            />
          </label>
          {searchQuery !== "" && (
            <button
              type="button"
              className="applications-search__clear"
              aria-label={t("applications.search.clear")}
              onClick={() => requestViewChange({ search: "" })}
            >
              <span aria-hidden="true">×</span>
            </button>
          )}
          {searchQuery.trim() !== "" && (
            <p className="applications-search__status" role="status" aria-live="polite">
              {t("applications.search.count", {
                shown: visible.length,
                total: applications.length,
              })}
            </p>
          )}
        </div>
      )}

      {showEmpty && (
        <div className="applications-empty">
          <h4>{t("applications.emptyTitle")}</h4>
          <p>{t("applications.emptyText")}</p>
        </div>
      )}

      {showData && (
        <PremiumNavigationDots
          className="applications-mobile-dots"
          ariaLabel={t("applications.compact.mobileDotsAria")}
          activeId={mobilePane}
          onSelect={handleMobilePaneSelect}
          items={[
            { id: "list", label: t("applications.compact.mobileList") },
            { id: "detail", label: t("applications.compact.mobileDetail") },
          ]}
        />
      )}

      {showData && (
        <div className="applications-layout" data-mobile-pane={mobilePane}>
          <ul
            ref={applicationsListRef}
            className="applications-list"
            aria-label={t("applications.listAria")}
            tabIndex={0}
            onScroll={handleListScroll}
          >
            {visible.length === 0 ? (
              <li className="applications-empty">
                {searchQuery.trim() !== ""
                  ? t("applications.search.noResults")
                  : t("applications.noFilterResults")}
              </li>
            ) : visible.map((application) => (
              <li key={application.localId} data-application-id={application.localId}>
                <ApplicationCard
                  application={application}
                  selected={selected?.localId === application.localId}
                  onSelect={handleCardSelect}
                />
              </li>
            ))}
          </ul>

          <ApplicationListNavigator
            items={visible.map((application) => ({
              id: application.localId,
              title: application.job.title,
              companyName: application.job.companyName,
            }))}
            listRef={applicationsListRef}
          />

          {selected && selectedVisibleIndex >= 0 ? (
            <article
              ref={detailRef}
              className={`applications-detail${
                detailHighlightId === selected.localId ? " applications-detail--target-highlight" : ""
              }`}
              data-application-id={selected.localId}
              aria-label={t("applications.detailAria")}
              aria-busy={busy}
            >
              <h4 className="applications-detail__title">{t("applications.detailAria")}</h4>
              <div className="applications-detail__head">
                <div className="applications-detail__heading">
                  <button
                    type="button"
                    className="applications-detail__back"
                    onClick={handleMobileBackToList}
                  >
                    <span aria-hidden="true">←</span>
                    <span>{t("applications.compact.backToList")}</span>
                  </button>
                  <h5 ref={overviewHeadingRef} tabIndex={-1}>{selected.job.title}</h5>
                  <p>{selected.job.companyName} · {selected.job.location.join(", ") || "-"}</p>
                </div>
                <div className="applications-detail__actions">
                  <span className={`applications-status-pill applications-status-pill--${selected.status}`}>
                    {statusLabel(t, selected.status)}
                  </span>
                  {!editing && (
                    <button
                      ref={editTriggerRef}
                      type="button"
                      className="letter-btn"
                      onClick={() => {
                        setEditError("");
                        setError("");
                        setActiveTab("overview");
                        setEditing(true);
                      }}
                      disabled={busy}
                    >
                      {t("applications.edit")}
                    </button>
                  )}
                </div>
              </div>

              <nav className="applications-detail__pager" aria-label={t("applications.pager.aria")}>
                <button
                  type="button"
                  className="applications-detail__pager-button"
                  onClick={handlePreviousApplication}
                  disabled={!previousVisibleId || busy}
                  aria-label={t("applications.pager.previous")}
                >
                  <span aria-hidden="true">←</span>
                  <span>{t("applications.pager.previousShort")}</span>
                </button>
                <span className="applications-detail__pager-position">
                  <span aria-hidden="true">
                    {selectedVisibleIndex >= 0
                      ? `${selectedVisibleIndex + 1} / ${visible.length}`
                      : `– / ${visible.length}`}
                  </span>
                  <span className="visually-hidden">
                    {selectedVisibleIndex >= 0
                      ? t("applications.pager.position", {
                          index: selectedVisibleIndex + 1,
                          total: visible.length,
                        })
                      : t("applications.pager.notInList")}
                  </span>
                </span>
                <button
                  type="button"
                  className="applications-detail__pager-button"
                  onClick={handleNextApplication}
                  disabled={!nextVisibleId || busy}
                  aria-label={t("applications.pager.next")}
                >
                  <span>{t("applications.pager.nextShort")}</span>
                  <span aria-hidden="true">→</span>
                </button>
              </nav>

              <div className="applications-detail__meta">
                <span>{t("applications.created")}: {formatDate(selected.createdAt, locale)}</span>
                <span>{t("applications.updated")}: {formatDate(selected.updatedAt, locale)}</span>
                <span>{t("applications.applied")}: {formatApplicationDate(selected.applicationDate, locale)}</span>
              </div>

              <div
                className="applications-tabs"
                role="tablist"
                aria-label={t("applications.tabs.aria")}
              >
                {APPLICATION_TABS.map((tab) => (
                  <button
                    key={tab}
                    ref={(element) => {
                      tabRefs.current[tab] = element;
                    }}
                    id={tabId(tab)}
                    type="button"
                    role="tab"
                    className={`applications-tab${activeTab === tab ? " applications-tab--active" : ""}`}
                    aria-selected={activeTab === tab}
                    aria-controls={panelId(tab)}
                    tabIndex={activeTab === tab ? 0 : -1}
                    onClick={() => selectTab(tab)}
                    onKeyDown={(event) => handleTabKeyDown(event, tab)}
                  >
                    {t(`applications.tabs.${tab}`)}
                  </button>
                ))}
              </div>

              {error && <p className="letter-review-warning" role="alert">{error}</p>}
              {(busy || operationNotice) && (
                <p className="applications-operation-status" role="status" aria-live="polite">
                  {busy ? t("applications.notice.saving") : operationNotice}
                </p>
              )}

              {activeTab === "overview" && (
                <div
                  className="applications-tabpanel"
                  role="tabpanel"
                  id={panelId("overview")}
                  aria-labelledby={tabId("overview")}
                  tabIndex={0}
                >
                  <>
                      {selected.job.originalUrl && (
                        <a className="remaining-link" href={selected.job.originalUrl} target="_blank" rel="noopener noreferrer">
                          {t("applications.openOriginal")}
                        </a>
                      )}

                      <section className="applications-block">
                        <h5>{t("applications.section.job")}</h5>
                        <p><strong>{t("applications.sources")}:</strong> {sourceLabels(selected.job.source, t).join(" · ") || "-"}</p>
                        <p><strong>{t("applications.jobId")}:</strong> {selected.job.jobId}</p>
                      </section>

                      <section className="applications-block">
                        <h5>{t("applications.section.application")}</h5>
                        <p><strong>{t("applications.channel")}:</strong> {selected.applicationChannel ? t(`applications.channel.${selected.applicationChannel}`) : "-"}</p>
                        <p><strong>{t("applications.contact")}:</strong> {[selected.contact?.name, selected.contact?.email, selected.contact?.phone].filter(Boolean).join(" · ") || "-"}</p>
                        <p><strong>{t("applications.notes")}:</strong> {selected.notes || "-"}</p>
                      </section>

                      <section className="applications-block">
                        <h5>{t("applications.section.salary")}</h5>
                        <p><strong>{t("applications.expectation")}:</strong> {formatSalary(selected.salary?.expectation, t)}</p>
                        <p><strong>{t("applications.offer")}:</strong> {formatSalary(selected.salary?.offer, t)}</p>
                      </section>
                  </>

                  {selected.followUp && (
                    <div
                      className={`applications-followup-summary${
                        selected.followUp.status === "open" && daysFromToday(selected.followUp.dueOn) < 0
                          ? " applications-followup-summary--overdue"
                          : ""
                      }`}
                      role="status"
                    >
                      <strong>{t("applications.followUp.next")}</strong>{" "}
                      {followUpSummaryLabel(selected.followUp, locale, t)}
                      {selected.followUp.note ? <span>{selected.followUp.note}</span> : null}
                    </div>
                  )}

                  <section className="applications-block">
                    <h5>{t("applications.section.status")}</h5>
                    <div className="applications-status-actions">
                      {STATUS_ORDER.filter((status) => canTransitionApplicationStatus(selected.status, status)).map((status) => (
                        <button key={status} type="button" className="btn-ghost" onClick={() => handleTransition(status)} disabled={busy}>
                          {statusLabel(t, status)}
                        </button>
                      ))}
                    </div>
                    {pendingSubmit && (
                      <div className="applications-confirm" role="alert">
                        <p>{t("applications.confirmSubmitQuestion")}</p>
                        <button type="button" className="letter-btn" onClick={() => handleTransition("submitted", true)} disabled={busy}>
                          {t("applications.confirmSubmitYes")}
                        </button>
                        <button type="button" className="btn-ghost" onClick={() => setPendingSubmit(false)}>
                          {t("applications.cancel")}
                        </button>
                      </div>
                    )}
                  </section>
                </div>
              )}

              {activeTab === "communication" && (
                <div
                  className="applications-tabpanel"
                  role="tabpanel"
                  id={panelId("communication")}
                  aria-labelledby={tabId("communication")}
                  tabIndex={0}
                >
                  <section className="applications-block applications-followup-editor">
                    <h5>{t("applications.followUp.title")}</h5>
                    {selected.followUp && (
                      <p className="applications-followup-status">
                        <strong>{followUpShortLabel(selected.followUp, locale, t)}</strong>
                        {selected.followUp.status === "completed" && selected.followUp.completedAt
                          ? ` · ${t("applications.followUp.completedAt", {
                              date: formatDate(selected.followUp.completedAt, locale),
                            })}`
                          : ""}
                      </p>
                    )}
                    <label className="letter-field">
                      <span>{t("applications.followUp.date")}</span>
                      <input
                        type="date"
                        value={followUpDue}
                        onChange={(event) => setFollowUpDue(event.target.value)}
                        disabled={busy}
                      />
                    </label>
                    <label className="letter-field">
                      <span>{t("applications.followUp.note")}</span>
                      <textarea
                        value={followUpNote}
                        onChange={(event) => setFollowUpNote(event.target.value)}
                        rows={2}
                        maxLength={2000}
                        disabled={busy}
                      />
                    </label>
                    <div className="applications-followup-actions">
                      <button type="button" className="letter-btn" onClick={handleSaveFollowUp} disabled={busy}>
                        {t("applications.followUp.save")}
                      </button>
                      {selected.followUp?.status === "open" && (
                        <button type="button" className="btn-ghost" onClick={handleCompleteFollowUp} disabled={busy}>
                          {t("applications.followUp.complete")}
                        </button>
                      )}
                      {selected.followUp?.status === "completed" && (
                        <button type="button" className="btn-ghost" onClick={handleReopenFollowUp} disabled={busy}>
                          {t("applications.followUp.reopen")}
                        </button>
                      )}
                      {selected.followUp && (
                        <button type="button" className="btn-ghost" onClick={handleRemoveFollowUp} disabled={busy}>
                          {t("applications.followUp.remove")}
                        </button>
                      )}
                    </div>
                    {followUpError && <p className="letter-review-warning" role="alert">{followUpError}</p>}
                  </section>

                  <section className="applications-block">
                    <h5>{t("applications.communication.feedback")}</h5>
                    <label className="letter-field">
                      <span>{t("applications.feedbackLabel")}</span>
                      <textarea value={feedback} onChange={(event) => setFeedback(event.target.value)} rows={2} maxLength={5000} />
                    </label>
                    <button type="button" className="btn-ghost" onClick={handleFeedback} disabled={busy || !feedback.trim()}>
                      {t("applications.addFeedback")}
                    </button>
                    {feedbackEntries.length === 0 ? (
                      <p>{t("applications.communication.noFeedback")}</p>
                    ) : (
                      <ul className="applications-communication">
                        {feedbackEntries.map((entry) => (
                          <li key={entry.id}>
                            <strong>{t("applications.timeline.feedback")}</strong> · {formatDate(entry.at, locale)}
                            <p>{entry.text}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className="applications-block">
                    <h5>{t("applications.interview")}</h5>
                    <label className="letter-field">
                      <span>{t("applications.interviewAt")}</span>
                      <input type="datetime-local" value={interviewAt} onChange={(event) => setInterviewAt(event.target.value)} />
                    </label>
                    <label className="letter-field">
                      <span>{t("applications.interviewNote")}</span>
                      <input value={interviewNote} onChange={(event) => setInterviewNote(event.target.value)} maxLength={2000} />
                    </label>
                    <button type="button" className="btn-ghost" onClick={handleInterview} disabled={busy || !interviewAt}>
                      {t("applications.addInterview")}
                    </button>
                    {interviewEntries.length === 0 ? (
                      <p>{t("applications.communication.noInterviews")}</p>
                    ) : (
                      <ul className="applications-communication">
                        {interviewEntries.map((entry) => (
                          <li key={entry.id}>
                            <strong>{t("applications.timeline.interview")}</strong> · {formatDate(entry.at, locale)}
                            <p>{t("applications.communication.interviewAt")}: {formatDate(entry.scheduledAt, locale)}{entry.note ? ` — ${entry.note}` : ""}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              )}

              {activeTab === "documents" && (
                <div
                  className="applications-tabpanel"
                  role="tabpanel"
                  id={panelId("documents")}
                  aria-labelledby={tabId("documents")}
                  tabIndex={0}
                >
                  {isAuthenticated &&
                    (selected.job.jobOrigin === "manual" ||
                      selected.job.source.includes("manual")) && (
                      <div className="applications-documents-actions">
                        <button
                          type="button"
                          className="letter-btn"
                          onClick={() => handleOpenLetterForApplication(selected)}
                        >
                          {t("applications.createLetter")}
                        </button>
                      </div>
                    )}

                  {manualDescriptionTarget?.localId === selected.localId && (
                    <ManualJobDescriptionPrompt
                      key={`${selected.localId}-description`}
                      application={selected}
                      onReady={handleManualDescriptionReady}
                      onCancel={() => setManualDescriptionTarget(null)}
                    />
                  )}

                  <section className="applications-block">
                    <h5>{t("applications.section.documents")}</h5>
                    <p><strong>{t("applications.documentStatus")}:</strong> {t(`applications.documentStatus.${selected.documents.documentStatus}`)}</p>
                    <p>
                      <strong>{t("applications.cvReference")}:</strong>{" "}
                      {selectedCvReference?.label || selectedCvReference?.cvId || "-"}
                    </p>
                    <p>
                      <strong>{t("applications.cvSource")}:</strong>{" "}
                      {selectedCvReference
                        ? t(
                            selectedCvSource === "builder"
                              ? "applications.cvSource.builder"
                              : "applications.cvSource.uploaded"
                          )
                        : "-"}
                    </p>
                    {selectedCvReference && !selectedCvAvailable && (
                      <p className="applications-session-note" role="alert">
                        {t("applications.cvReferenceUnavailable")}
                      </p>
                    )}
                    {selectedBuilderCv && onOpenCvProfile && (
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => onOpenCvProfile(selectedBuilderCv.cvId)}
                      >
                        {t("applications.openCvProfile")}
                      </button>
                    )}
                    <label className="applications-field">
                      <span>{t("applications.changeCvReference")}</span>
                      <select
                        value={selectedCvValue}
                        onChange={(event) => handleCvReferenceChange(event.target.value)}
                        disabled={busy}
                      >
                        <option value="none">{t("applications.cvNone")}</option>
                        {selectedCvReference && !selectedCvAvailable && (
                          <option value={selectedCvValue}>
                            {t("applications.cvReferenceUnavailable")}
                          </option>
                        )}
                        {cvDocuments.length > 0 && (
                          <optgroup label={t("applications.cvSource.uploaded")}>
                            {cvDocuments.map((document) => (
                              <option key={`uploaded:${document.id}`} value={`uploaded:${document.id}`}>
                                {document.name}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {persistentCvs.length > 0 && (
                          <optgroup label={t("applications.cvSource.persistent")}>
                            {persistentCvs.map((document) => (
                              <option
                                key={`persistent:${document.cvId}`}
                                value={`persistent:${document.cvId}`}
                                disabled={document.processingStatus !== "ready"}
                              >
                                {document.filename}
                                {document.processingStatus === "ready"
                                  ? ""
                                  : ` — ${t("applications.cvNotUsable")}`}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {cvBuilderProfiles.length > 0 && (
                          <optgroup label={t("applications.cvSource.builder")}>
                            {cvBuilderProfiles.map((profile) => (
                              <option
                                key={`builder:${profile.cvId}`}
                                value={`builder:${profile.cvId}`}
                                disabled={!hasCvBuilderTextContent(profile.cvData)}
                              >
                                {profile.name}
                                {hasCvBuilderTextContent(profile.cvData)
                                  ? ""
                                  : ` — ${t("applications.cvNotUsable")}`}
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </select>
                    </label>
                    <ApplicationOwnLetterEditor
                      key={`${selected.localId}-own-letter`}
                      ref={ownLetterEditorRef}
                      value={selected.documents.coverLetterDraft}
                      storageMode={storageMode}
                      busy={busy}
                      onDirtyChange={setOwnLetterDirty}
                      onSave={handleSaveOwnLetter}
                    />
                    <p><strong>{t("applications.versions")}:</strong> {selected.documents.coverLetterVersions.length}</p>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={handleSaveVersion}
                      disabled={busy || !selected.documents.coverLetterDraft.trim()}
                    >
                      {t("applications.saveVersion")}
                    </button>
                    {selected.documents.coverLetterVersions.map((version) => (
                      <details key={version.versionId}>
                        <summary>{version.versionId} · {formatDate(version.createdAt, locale)}</summary>
                        <pre className="applications-cover-letter">{version.content}</pre>
                      </details>
                    ))}
                  </section>

                  <ApplicationLetterComparison
                    ref={letterComparisonRef}
                    application={selected}
                    models={models}
                    defaultModel={defaultModel}
                    recommendedModel={recommendedModel}
                    busy={busy}
                    onSaveVersion={handleSaveLetterVersion}
                    onAdoptDraft={handleAdoptLetterDraft}
                    onDirtyChange={setLetterDirty}
                    onNavigateToOverview={handleNavigateToOverview}
                    onShowApplicationList={handleShowApplicationList}
                    onOpenDraft={handleOpenDraft}
                  />

                  <section className="applications-block">
                    <h5>{t("applications.exportTitle")}</h5>
                    <button type="button" className="btn-ghost" onClick={() => handleExport(selected)} disabled={busy}>
                      {t("applications.export")}
                    </button>
                  </section>
                </div>
              )}

              {activeTab === "history" && (
                <div
                  className="applications-tabpanel"
                  role="tabpanel"
                  id={panelId("history")}
                  aria-labelledby={tabId("history")}
                  tabIndex={0}
                >
                  <section className="applications-block">
                    <h5>{t("applications.timeline.title")}</h5>
                    {timeline.length === 0 ? <p>{t("applications.timeline.empty")}</p> : (
                      <ol className="applications-timeline">
                        {timeline.map((entry) => (
                          <li key={entry.key}>
                            <strong>{entry.label}</strong> · {formatDate(entry.at, locale)}
                            {entry.detail && <p>{entry.detail}</p>}
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>

                  <section className="applications-block">
                    <h5>{t("applications.note")}</h5>
                    <label className="letter-field">
                      <span>{t("applications.noteLabel")}</span>
                      <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} maxLength={5000} />
                    </label>
                    <button type="button" className="btn-ghost" onClick={handleNote} disabled={busy || !note.trim()}>
                      {t("applications.addNote")}
                    </button>
                  </section>
                </div>
              )}

              <div className="applications-danger">
                {deleteConfirmId === selected.localId ? (
                  <div role="alert">
                    <p>{storageMode === "remote" ? t("applications.deleteConfirmRemote") : t("applications.deleteConfirm")}</p>
                    <button type="button" className="letter-btn" onClick={() => handleDelete(selected.localId)} disabled={busy}>
                      {t("applications.deleteYes")}
                    </button>
                    <button type="button" className="btn-ghost" onClick={() => setDeleteConfirmId(null)}>
                      {t("applications.cancel")}
                    </button>
                  </div>
                ) : (
                  <button type="button" className="btn-ghost" onClick={() => setDeleteConfirmId(selected.localId)} disabled={busy}>
                    {storageMode === "remote" ? t("applications.deleteRemote") : t("applications.delete")}
                  </button>
                )}
              </div>
            </article>
          ) : (
            // U08: explicit empty detail state — no visible match / no visible
            // selection (filter or search hides everything). The reset goes
            // through the guarded view-change path, so dirty drafts keep their
            // save/discard/continue protection; pagers and back stay absent
            // until a visible selection exists again.
            <article
              className="applications-detail applications-detail--empty"
              aria-label={t("applications.detail.emptyTitle")}
            >
              <h4 className="applications-detail__title">{t("applications.detail.emptyTitle")}</h4>
              <p>{t("applications.detail.emptyText")}</p>
              <button
                type="button"
                className="letter-btn applications-detail__empty-reset"
                onClick={() => requestViewChange({ filter: "all", search: "" })}
              >
                {t("applications.detail.emptyReset")}
              </button>
            </article>
          )}
        </div>
      )}
        </section>
      )}
      {migration ? (
        <ApplicationMigrationDialog
          open={migrationOpen}
          applications={applications}
          port={migration}
          onClose={() => setMigrationOpen(false)}
        />
      ) : null}
      {editing && selected ? (
        <ApplicationEditMask
          key={`${selected.localId}-${selected.version}`}
          title={t("applications.edit.title")}
          description={
            lang === "de"
              ? "Bearbeite die Bewerbungsdaten unabhängig von Liste und Detailansicht."
              : "Edit the application details independently of the list and detail view."
          }
          closeLabel={lang === "de" ? "Bearbeitungsdialog schließen" : "Close edit dialog"}
          busy={busy}
          blocked={Boolean(pendingNavigation)}
          onClose={() => requestCloseEditMask()}
        >
          <ApplicationEditForm
            ref={editFormRef}
            key={`${selected.localId}-${selected.version}`}
            application={selected}
            busy={busy}
            error={editError}
            onSave={handleSaveEdits}
            onDirtyChange={setEditDirty}
            onCancel={() => requestCloseEditMask()}
          />
        </ApplicationEditMask>
      ) : null}
      {pendingNavigation && typeof document !== "undefined"
        ? createPortal(
            <div className="applications-guard-layer">
              <div
                ref={pendingNavigationDialogRef}
                className="applications-confirm applications-edit-navigation"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="applications-edit-unsaved-title"
                aria-describedby="applications-edit-unsaved-text"
              >
                <h5 id="applications-edit-unsaved-title">{t(pendingNavTitleKey)}</h5>
                <p id="applications-edit-unsaved-text">{t(pendingNavTextKey)}</p>
                <div className="applications-edit-navigation__actions">
                  {pendingNavigation.source !== "mocef" && (
                    <button
                      ref={pendingNavigationSaveRef}
                      type="button"
                      className="letter-btn"
                      onClick={savePendingEdit}
                      disabled={busy}
                    >
                      {pendingNavSaveLabel}
                    </button>
                  )}
                  <button
                    ref={pendingNavigationDiscardRef}
                    type="button"
                    className="btn-ghost"
                    onClick={discardPendingEdit}
                    disabled={busy}
                  >
                    {t("applications.edit.discardChanges")}
                  </button>
                  <button type="button" className="btn-ghost" onClick={continueEditing}>
                    {t("applications.edit.continueEditing")}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </section>
  );
}
