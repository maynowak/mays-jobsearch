import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import profileGlobeUrl from '../assets/images/jm-profile-globe.webp';
import { DEMO_IT_PROFILE } from '../lib/demoData';
import { useLang } from '../i18n';
import Badge from './ui/Badge';
import Button from './ui/Button';
import Card from './ui/Card';
import DashboardNavigation, { DashboardSectionSwitcher, type DashboardNavigationItem } from './ui/DashboardNavigation';
import ExpandedProfileNavigation from './ui/ExpandedProfileNavigation';
import MayHelp, { type MayContext } from './MayHelp';
import StorageConsentOverview from './StorageConsentOverview';
import StorageConsentSection from './StorageConsentSection';
import ProfileStatusOverview from './ProfileStatusOverview';
import CompactCareerSummary from './CompactCareerSummary';
import type { ApplicationRepository } from '../lib/applications/repositoryTypes';
import type { ApplicationStatus } from '../lib/applications/contractTypes';
import { deriveProfileStatusRows, type ProfileStatusRowId, type ProfileStatusSignals } from '../lib/profileStatus';
import AccountSection from './AccountSection';
import WorkspaceModeSection from './WorkspaceModeSection';
import HrWorkspaceShell from './HrWorkspaceShell';
import { normalizeWorkspaceMode, type WorkspaceMode } from '../lib/workspaceMode';
import type { StorageConsentLiveState } from './StorageConsentLive';
import type { PrivacyConsentWiring } from '../lib/privacyConsentWiring';
import {
  PRIVACY_SECTION_EVENT,
  isPrivacySectionId,
  privacySectionFromHash,
  privacySectionHref,
  type PrivacySectionId,
} from '../lib/privacyNavigation';
import {
  parseProfileRouteState,
  writeProfileRouteState,
} from '../lib/profileRoute';

export interface DashboardUser {
  sub?: string;
  email?: string;
  name?: string;
}

export interface DashboardV2Props {
  user: DashboardUser;
  isDemo: boolean;
  onLogout?: () => void;
  // JM-DEMO-01: Demo-Modus verlassen, ohne authentifizierte Daten zu berühren.
  onExitDemo?: () => void;
  cvSection?: ReactNode;
  applicationsSection?: ReactNode;
  // MAYS-SEARCH-PROFILE-MANUAL-01: "Job-Praferenzen" (manuelle Suchprofile).
  preferencesSection?: ReactNode;
  storageConsentIdentityVerified?: boolean;
  cvStorageEnabled?: boolean;
  cvStorageConsentStatus?: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" | null;
  searchProfileStorageEnabled?: boolean;
  searchProfileConsentStatus?: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" | null;
  // JM-PROFILE-LOADING-UX-01: technische Signale der Statusübersicht; ohne
  // Signale (z. B. Demo) wird keine Statusübersicht gerendert.
  statusOverview?: ProfileStatusSignals;
  onRetryStatus?: (row: ProfileStatusRowId) => void;
  // JM-PRIVACY-CONSENT-CENTER-01: shared consent wiring for the central area.
  privacyConsent?: PrivacyConsentWiring;
  // JM-CAREER-DASHBOARD-ANALYTICS-01J: optional compact career summary on the
  // overview. Omitted means no summary and no additional repository reads.
  careerSummaryRepository?: ApplicationRepository | null;
  careerSummarySynthetic?: boolean;
  careerSummarySourcePending?: boolean;
  onOpenApplicationsStatus?: (status: ApplicationStatus) => void;
  onOpenApplicationsCareer?: () => void;
  // JM-HR-WORKSPACE-SETTINGS-01: optionale, rein lokale UI-Präferenz des
  // Arbeitsbereichs (Standard "CAREER", "HR" optional). Kein Login, keine
  // Rolle, keine Berechtigung, keine Speicherung — nur eine Anzeigeentscheidung.
  workspaceMode?: WorkspaceMode;
  onWorkspaceModeChange?: (mode: WorkspaceMode) => void;
  /** Resets only the local HR shell when the authenticated OIDC identity changes. */
  workspaceIdentityKey?: string;
}

export const DEMO_USER: DashboardUser = {
  sub: 'dev-demo-user-123',
  email: 'dev@example.com',
  name: 'Dev Demo User',
};

const MAY_HELP_STORAGE_KEY = 'mj-may-help-open';

function initialMayOpen(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MAY_HELP_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

const DASHBOARD_TABS = [
  'overview',
  'profile',
  'cv',
  'applications',
  'preferences',
  'settings',
] as const;

function initialDashboardTab(): string {
  if (typeof window === 'undefined') return 'overview';
  if (privacySectionFromHash()) return 'settings';
  const requested = parseProfileRouteState().tab;
  return DASHBOARD_TABS.includes(requested)
    ? requested
    : 'overview';
}

const DashboardV2 = ({
  user,
  isDemo,
  onLogout,
  onExitDemo,
  cvSection,
  applicationsSection,
  preferencesSection,
  storageConsentIdentityVerified = false,
  cvStorageEnabled = false,
  cvStorageConsentStatus = null,
  searchProfileStorageEnabled = false,
  searchProfileConsentStatus = null,
  statusOverview,
  onRetryStatus,
  privacyConsent,
  careerSummaryRepository,
  careerSummarySynthetic = false,
  careerSummarySourcePending = false,
  onOpenApplicationsStatus,
  onOpenApplicationsCareer,
  workspaceMode = 'CAREER',
  onWorkspaceModeChange,
  workspaceIdentityKey,
}: DashboardV2Props) => {
  const { lang, t } = useLang();
  const [activeId, setActiveId] = useState(initialDashboardTab);
  // UX-06: nonce only bumped on an explicit main navigation change so that
  // ordinary re-renders, filters, imports or accordion toggles never scroll.
  const [workspaceScrollNonce, setWorkspaceScrollNonce] = useState(0);
  const [workspaceExpanded, setWorkspaceExpanded] = useState(false);
  const [mayOpen, setMayOpen] = useState(initialMayOpen);
  const [pendingPrivacySection, setPendingPrivacySection] =
    useState<PrivacySectionId | null>(() => privacySectionFromHash());
  const [pendingMocefFocus, setPendingMocefFocus] = useState(false);
  const careerWorkspaceRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const previousWorkspaceModeRef = useRef<WorkspaceMode>(normalizeWorkspaceMode(workspaceMode));
  const [localWorkspaceMode, setLocalWorkspaceMode] = useState<WorkspaceMode>(
    () => normalizeWorkspaceMode(workspaceMode)
  );
  const [hrWorkspaceMounted, setHrWorkspaceMounted] = useState<boolean>(
    () => normalizeWorkspaceMode(workspaceMode) === 'HR'
  );
  // JM-ACCOUNT-MANAGEMENT-01 / JM-22: Live-Status der Bewerbungsspeicherung
  // für die Zusammenfassung in „Mein Konto“ (keine zweite Abfrage).
  const [applicationConsent, setApplicationConsent] =
    useState<StorageConsentLiveState | null>(null);
  // JM-DEMO-01: Nur der explizit übergebene Demo-Status zählt. Ein eventuell
  // verbliebener localStorage-Schlüssel darf authentifizierte Profile niemals
  // mit synthetischen Daten überlagern.
  const effectiveDemo = isDemo;
  const mayButtonRef = useRef<HTMLButtonElement>(null);
  const mayPanelRef = useRef<HTMLDivElement>(null);

  const openPrivacy = (section: PrivacySectionId) => {
    setWorkspaceExpanded(false);
    setActiveId('settings');
    setPendingPrivacySection(section);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', privacySectionHref(section));
    }
  };

  // C13: dashboard section changes are navigable history entries so browser
  // back/forward restores the actual workspace instead of leaving the app.
  const selectSection = (
    nextId: string,
    options?: { alignWorkspaceTop?: boolean }
  ) => {
    if (!DASHBOARD_TABS.includes(nextId as (typeof DASHBOARD_TABS)[number])) return;
    const next = nextId as (typeof DASHBOARD_TABS)[number];
    if (next === activeId) return;
    // JM-CAREER-DASHBOARD-ANALYTICS-01J: workspace expansion is an explicit,
    // non-persistent state of the applications area. Every section change
    // returns to the standard layout.
    setWorkspaceExpanded(false);
    setActiveId(next);
    // UX-06: explicit main navigation changes start at the top of the newly
    // selected workspace. Internal jumps (e.g. the compact career summary's
    // status/career handoff) opt out and keep their own scroll targets.
    if (options?.alignWorkspaceTop !== false) {
      setWorkspaceScrollNonce((nonce) => nonce + 1);
    }
    writeProfileRouteState(
      {
        tab: next,
        applicationId: null,
        applicationView: 'overview',
        mocefTab: null,
        mocefSelectedIds: [],
      },
      'push'
    );
  };

  // UX-06: after React rendered the newly selected section, align the
  // workspace main element below the sticky header. Runs only for the
  // explicit navigation nonce above; initial mount and re-renders skip it.
  // The demo banner stays in normal document flow and never overlaps the
  // workspace, so its height is intentionally not added here.
  useEffect(() => {
    if (workspaceScrollNonce === 0) return;
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (typeof window.scrollTo !== 'function') return;
    const main = document.getElementById('dashboard-v2-workspace-main');
    if (!main) return;
    const root = document.documentElement;
    const rootStyle =
      typeof window.getComputedStyle === 'function' ? window.getComputedStyle(root) : null;
    const parsePx = (raw: string | null | undefined, fallback: number, allowZero: boolean) => {
      const parsed = Number.parseFloat(raw ?? '');
      if (!Number.isFinite(parsed)) return fallback;
      if (parsed > 0) return parsed;
      return allowZero && parsed === 0 ? 0 : fallback;
    };
    const navbar = parsePx(rootStyle?.getPropertyValue('--navbar-height'), 74, false);
    const scrollPaddingTop = parsePx(
      rootStyle?.scrollPaddingTop || rootStyle?.getPropertyValue('scroll-padding-top'),
      0,
      true
    );
    const offset = Math.max(scrollPaddingTop, navbar + 12);
    const documentTop = main.getBoundingClientRect().top + (window.scrollY || 0);
    const top = Math.max(0, Math.round(documentTop - offset));
    window.scrollTo({ top, behavior: 'auto' });
  }, [workspaceScrollNonce]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      if (window.location.pathname !== '/profil') return;
      const next = parseProfileRouteState();
      setWorkspaceExpanded(false);
      setActiveId(next.tab);
      if (next.tab === 'settings') {
        const section = privacySectionFromHash();
        if (section) setPendingPrivacySection(section);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Scroll/focus only after React rendered the settings area.
  useEffect(() => {
    if (activeId !== 'settings' || !pendingPrivacySection) return;
    const timeout = window.setTimeout(() => {
      const element = document.getElementById(pendingPrivacySection);
      if (!element) return;
      const reducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      element.scrollIntoView({
        block: 'start',
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
      element.focus({ preventScroll: true });
      setPendingPrivacySection(null);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [activeId, pendingPrivacySection]);

  // JM-MOCEF-COCKPIT-UX-01 / JM-CAREER-DASHBOARD-ANALYTICS-01K: contextual
  // summary action jumps to the existing MOCEF workspace entry inside
  // Applications without removing its own area button.
  const openMocefWorkspace = () => {
    setWorkspaceExpanded(false);
    setActiveId('applications');
    setPendingMocefFocus(true);
    writeProfileRouteState(
      { tab: 'applications' },
      'push',
      { hash: '#mocef-workspace' }
    );
  };

  useEffect(() => {
    if (activeId !== 'applications' || !pendingMocefFocus) return;
    const timeout = window.setTimeout(() => {
      const element = document.getElementById('mocef-workspace');
      if (!element) return;
      const reducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      element.scrollIntoView?.({
        block: 'start',
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
      element.focus({ preventScroll: true });
      setPendingMocefFocus(false);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [activeId, pendingMocefFocus]);

  // Deep links and cross-component hints.
  useEffect(() => {
    const open = (section: PrivacySectionId) => {
      setWorkspaceExpanded(false);
      setActiveId('settings');
      setPendingPrivacySection(section);
    };
    const onHash = () => {
      const section = privacySectionFromHash();
      if (section) open(section);
    };
    const onEvent = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (isPrivacySectionId(detail)) open(detail);
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener(PRIVACY_SECTION_EVENT, onEvent);
    const initial = privacySectionFromHash();
    if (initial) open(initial);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener(PRIVACY_SECTION_EVENT, onEvent);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(MAY_HELP_STORAGE_KEY, mayOpen ? 'true' : 'false');
    } catch {
      /* UI preference only; storage can be unavailable */
    }
    if (mayOpen) {
      const timeout = window.setTimeout(() => {
        const panel = mayPanelRef.current;
        if (!panel) return;
        // JM-PRODUCTION-UX-ACCEPTANCE-01 / JM-UX-03: Fokus ohne verstecktes
        // Scrollen setzen und den Bereich anschließend unterhalb der sticky
        // Hauptnavigation positionieren.
        panel.focus({ preventScroll: true });
        const reducedMotion =
          typeof window.matchMedia === "function" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        panel.scrollIntoView({
          block: "nearest",
          inline: "nearest",
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }, 0);
      return () => window.clearTimeout(timeout);
    }
    return undefined;
  }, [mayOpen]);

  // JM-PRODUCTION-UX-ACCEPTANCE-01 / JM-UX-03: Solange die May-Hilfe offen
  // ist, nimmt die Hauptnavigation am normalen Dokumentfluss teil. Dadurch
  // kann sie den Hilfebereich weder beim Scrollen noch beim Wiederanzeigen
  // überdecken; nach dem Schließen gilt wieder das sticky Verhalten.
  useEffect(() => {
    document.body.classList.toggle("may-help-open", mayOpen);
    return () => document.body.classList.remove("may-help-open");
  }, [mayOpen]);

  // JM-HR-WORKSPACE-SETTINGS-01: Der HR-Modus ist eine optionale, rein
  // lokale UI-Präferenz. Beide Root-Bereiche bleiben gemountet, damit lokale
  // Career-Arbeitszustände beim Wechsel nicht verloren gehen. Der inaktive
  // Bereich ist nativ hidden und inert: weder sichtbar, im Accessibility-Tree
  // noch per Tastatur bedienbar. Der Return steht nach allen Hooks/Effects,
  // damit die Hook-Reihenfolge unverändert bleibt.
  const normalizedWorkspaceMode = onWorkspaceModeChange
    ? normalizeWorkspaceMode(workspaceMode)
    : localWorkspaceMode;
  const changeWorkspaceMode = (mode: WorkspaceMode) => {
    if (mode === 'HR' && document.activeElement instanceof HTMLElement && careerWorkspaceRef.current?.contains(document.activeElement)) {
      returnFocusRef.current = document.activeElement;
    }
    if (onWorkspaceModeChange) {
      onWorkspaceModeChange(mode);
      return;
    }
    setLocalWorkspaceMode(mode);
  };
  const isHrWorkspace = normalizedWorkspaceMode === 'HR';
  // Mount the HR shell only once HR is actually selected; after first use it
  // stays mounted so local HR/Career state and focus restoration survive
  // workspace switches without rendering the hidden HR tree on initial Career.
  const shouldMountHrWorkspace = isHrWorkspace || hrWorkspaceMounted;

  useEffect(() => {
    if (isHrWorkspace && !hrWorkspaceMounted) {
      setHrWorkspaceMounted(true);
    }
  }, [isHrWorkspace, hrWorkspaceMounted]);

  useEffect(() => {
    const previous = previousWorkspaceModeRef.current;
    if (previous === normalizedWorkspaceMode) return;
    previousWorkspaceModeRef.current = normalizedWorkspaceMode;
    if (normalizedWorkspaceMode === 'HR') {
      document.querySelector<HTMLElement>('[data-hr-module]:not([hidden])')?.focus({ preventScroll: true });
      return;
    }
    const target = returnFocusRef.current
      ?? careerWorkspaceRef.current?.querySelector<HTMLElement>('#workspace-mode-section input[type="radio"]')
      ?? careerWorkspaceRef.current?.querySelector<HTMLElement>('#dashboard-v2-title');
    returnFocusRef.current = null;
    target?.focus({ preventScroll: true });
  }, [normalizedWorkspaceMode]);

  const closeMay = () => {
    setMayOpen(false);
    mayButtonRef.current?.focus();
  };
  const applicationsActive = activeId === 'applications' && Boolean(applicationsSection);
  const workspaceExpandedActive = applicationsActive && workspaceExpanded;
  const workspaceToggleLabel = workspaceExpandedActive
    ? (lang === 'de' ? 'Arbeitsbereich verkleinern' : 'Collapse workspace')
    : (lang === 'de' ? 'Arbeitsbereich erweitern' : 'Expand workspace');
  const mayContext: MayContext = activeId === 'cv' ? 'cv' : activeId === 'applications' ? 'applications' : activeId === 'preferences' ? 'preferences' : activeId === 'settings' ? 'settings' : 'overview';
  const navigationItems: readonly DashboardNavigationItem[] = [
    { id: 'overview', label: t('dashboard.nav.overview') },
    { id: 'profile', label: t('dashboard.nav.myProfile') },
    { id: 'cv', label: t('dashboard.nav.cv'), badge: cvSection ? undefined : t('dashboard.soon'), disabled: !cvSection },
    {
      id: 'applications',
      label: t('dashboard.nav.applications'),
      badge: applicationsSection ? undefined : t('dashboard.soon'),
      disabled: !applicationsSection,
    },
    {
      id: 'preferences',
      label: t('dashboard.nav.jobPrefs'),
      badge: preferencesSection ? undefined : t('dashboard.soon'),
      disabled: !preferencesSection,
    },
    { id: 'settings', label: t('dashboard.nav.settings') },
  ];

  return (
    <div className="dashboard-v2-workspace-host" data-workspace-mode={normalizedWorkspaceMode}>
      <div ref={careerWorkspaceRef} hidden={isHrWorkspace} inert={isHrWorkspace}>
        <div
          className={`dashboard-v2${activeId === "applications" ? " dashboard-v2--applications" : ""}${workspaceExpandedActive ? " dashboard-v2--workspace-expanded" : ""}`}
          data-workspace-expanded={workspaceExpandedActive ? "true" : "false"}
          aria-labelledby="dashboard-v2-title"
        >
      <header className="dashboard-v2__header">
        <span className="dashboard-v2__header-waves" aria-hidden="true" />
        <img
          className="dashboard-v2__header-globe"
          src={profileGlobeUrl}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
        <div className="dashboard-v2__header-copy">
          {isDemo ? <Badge tone="neutral">{t('dashboard.demoMode')}</Badge> : <Badge tone="active">{t('dashboard.active')}</Badge>}
          <h1 id="dashboard-v2-title" tabIndex={-1}>{t('profile.title')}</h1>
          <p>{t('dashboard.subtitle')}</p>
        </div>
        <div className="dashboard-v2__header-actions">
          {isDemo ? (
            <div className="dashboard-v2__demo-note">
              <strong>{t('dashboard.demoNote.title')}</strong> {t('dashboard.demoNote.text')}
              {onExitDemo ? (
                <Button variant="ghost" className="dashboard-v2__demo-exit" onClick={onExitDemo}>
                  {t('demo.exitLabel')}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

      {/* UX-19: auf Mobil liegt die Profilnavigation direkt unter dem
          Profilbanner (vor Hilfe und Arbeitsbereich), damit der Bereichs-
          wechsel sofort sichtbar ist. Auf Desktop bleibt der Block
          ausgeblendet und die Sidebar daneben bestehen. */}
      <div className="dashboard-v2__mobile-nav">
        <DashboardSectionSwitcher
          items={navigationItems}
          activeId={activeId}
          title={t('dashboard.mobileNavTitle')}
          currentLabel={t('dashboard.mobileNavCurrent')}
          activeLabel={t('dashboard.mobileNavActive')}
          ariaLabel={t('dashboard.mobileNavLabel')}
          onSelect={selectSection}
        />
      </div>

      <div className="may-help-control">
        <button
          ref={mayButtonRef}
          type="button"
          className="may-help-toggle"
          aria-expanded={mayOpen}
          aria-controls="may-help-panel"
          onClick={() => {
            if (mayOpen) closeMay();
            else setMayOpen(true);
          }}
        >
          {t('dashboard.help.button')}
        </button>
        {mayOpen && (
          <div
            id="may-help-panel"
            ref={mayPanelRef}
            tabIndex={-1}
            className="may-help-panel"
          >
            <MayHelp context={mayContext} className="dashboard-v2__may" />
          </div>
        )}
      </div>

      {(activeId === 'overview' || activeId === 'profile') &&
      statusOverview &&
      !effectiveDemo ? (
        <ProfileStatusOverview
          rows={deriveProfileStatusRows(statusOverview)}
          onRetry={onRetryStatus}
          onOpenSettings={(section) =>
            section ? openPrivacy(section) : setActiveId('settings')
          }
        />
      ) : null}

      <div className="dashboard-v2__layout">
        {/* Reserved slot for the compact horizontal expanded navigation (WG-B).
            It stays empty and hidden in the standard layout, so the standard
            sidebar and mobile switcher remain the only profile navigation. */}
        <div className="dashboard-v2__expanded-nav" data-workspace-nav-slot="expanded">
          {workspaceExpandedActive ? (
            <ExpandedProfileNavigation
              items={navigationItems}
              activeId={activeId}
              ariaLabel={lang === 'de' ? 'Profilbereiche' : 'Profile sections'}
              onSelect={selectSection}
            />
          ) : null}
        </div>
        <Card className="dashboard-v2__navigation-card">
          <h2>{t('dashboard.sidebarTitle')}</h2>
          <DashboardNavigation
            items={navigationItems}
            activeId={activeId}
            ariaLabel={t('dashboard.sidebarTitle')}
            onSelect={selectSection}
          />
        </Card>

        <main className="dashboard-v2__main" id="dashboard-v2-workspace-main">
          {applicationsActive ? (
            <div className="dashboard-v2__workspace-toolbar">
              <button
                type="button"
                className="dashboard-v2__workspace-toggle"
                aria-expanded={workspaceExpandedActive}
                aria-controls="dashboard-v2-workspace-main"
                onClick={() => setWorkspaceExpanded((expanded) => !expanded)}
              >
                {workspaceToggleLabel}
              </button>
            </div>
          ) : null}
          {activeId === 'cv' && cvSection ? cvSection : activeId === 'applications' && applicationsSection ? applicationsSection : activeId === 'preferences' && preferencesSection ? preferencesSection : activeId === 'settings' ? (
            // JM-ACCOUNT-MANAGEMENT-01 / JM-16: "Mein Konto" steht oben,
            // darunter die unveränderte Datenschutz- und Einwilligungsfläche.
            // JM-HR-WORKSPACE-SETTINGS-01: darüber die lokale Wahl des
            // Arbeitsbereichs (UI-Präferenz, ohne Speicherung).
            <>
              <WorkspaceModeSection
                mode={normalizedWorkspaceMode}
                onChange={changeWorkspaceMode}
              />
              <AccountSection
                user={user}
                identityVerified={storageConsentIdentityVerified}
                cvStorageEnabled={cvStorageEnabled}
                cvStorageConsentStatus={cvStorageConsentStatus}
                searchProfileStorageEnabled={searchProfileStorageEnabled}
                searchProfileConsentStatus={searchProfileConsentStatus}
                applicationConsent={privacyConsent?.applicationConsent ?? applicationConsent}
              />
              <StorageConsentSection
                identityVerified={storageConsentIdentityVerified}
                cvStorageEnabled={cvStorageEnabled}
                cvConsentStatus={cvStorageConsentStatus}
                cvConsent={privacyConsent?.cvConsent ?? null}
                cvConsentLoading={privacyConsent?.cvLoading ?? false}
                cvConsentError={privacyConsent?.cvError ?? null}
                onCvGrant={privacyConsent?.onCvGrant}
                onCvWithdraw={privacyConsent?.onCvWithdraw}
                onCvReload={privacyConsent?.onCvReload}
                searchProfileStorageEnabled={searchProfileStorageEnabled}
                searchProfileConsentStatus={searchProfileConsentStatus}
                searchProfileConsent={privacyConsent?.searchConsent ?? null}
                searchProfileConsentLoading={privacyConsent?.searchLoading ?? false}
                searchProfileConsentError={privacyConsent?.searchError ?? null}
                onSearchGrant={privacyConsent?.onSearchGrant}
                onSearchWithdraw={privacyConsent?.onSearchWithdraw}
                onSearchReload={privacyConsent?.onSearchReload}
                consentToken={privacyConsent?.token ?? ''}
                applicationConsent={privacyConsent?.applicationConsent}
                onApplicationConsentChanged={privacyConsent?.onApplicationConsentChanged}
                onApplicationConsentState={setApplicationConsent}
              />
            </>
          ) : (
            <>
          {activeId === 'overview' && careerSummaryRepository ? (
            <CompactCareerSummary
              repository={careerSummaryRepository}
              synthetic={careerSummarySynthetic}
              sourcePending={careerSummarySourcePending}
              onOpenDashboard={() => {
                selectSection('applications', { alignWorkspaceTop: false });
                onOpenApplicationsCareer?.();
              }}
              onOpenStatus={(status) => {
                selectSection('applications', { alignWorkspaceTop: false });
                onOpenApplicationsStatus?.(status);
              }}
              onOpenMocef={applicationsSection ? openMocefWorkspace : undefined}
            />
          ) : null}
          <Card variant="primary" className="dashboard-v2__profile-card">
            <div className="dashboard-v2__card-heading">
              <h2>{t('dashboard.personalData')}</h2>
              <div className="dashboard-v2__heading-actions">
                <Badge tone={effectiveDemo ? 'neutral' : 'active'}>{effectiveDemo ? t('dashboard.demo') : t('dashboard.authStatus')}</Badge>
                {!isDemo && onLogout ? (
                  <Button variant="danger" onClick={onLogout}>{t('auth.logout')}</Button>
                ) : null}
              </div>
            </div>
            {effectiveDemo ? (
              <dl className="dashboard-v2__details">
                <div>
                  <dt>{t('profile.email')}</dt>
                  <dd>{user.email || '-'}</dd>
                </div>
                <div>
                  <dt>{t('profile.sub')}</dt>
                  <dd>{user.sub || '-'}</dd>
                </div>
                <div>
                  <dt>{t('profile.name')}</dt>
                  <dd>{user.name || '-'}</dd>
                </div>
                <div>
                  <dt>{t('profile.skills')}</dt>
                  <dd>{DEMO_IT_PROFILE.skills}</dd>
                </div>
                <div>
                  <dt>{t('profile.targetRoles')}</dt>
                  <dd>{DEMO_IT_PROFILE.targetRoles}</dd>
                </div>
                <div>
                  <dt>{t('profile.city')}</dt>
                  <dd>{DEMO_IT_PROFILE.city}</dd>
                </div>
                <div>
                  <dt>{t('profile.workModes')}</dt>
                  <dd>{DEMO_IT_PROFILE.workModes.toString()}</dd>
                </div>
                <div>
                  <dt>{t('profile.employmentTypes')}</dt>
                  <dd>{DEMO_IT_PROFILE.employmentTypes.toString()}</dd>
                </div>
              </dl>
            ) : (
              <dl className="dashboard-v2__details">
                <div>
                  <dt>{t('profile.email')}</dt>
                  <dd>{user.email || '-'}</dd>
                </div>
                <div>
                  <dt>{t('profile.sub')}</dt>
                  <dd>{user.sub || '-'}</dd>
                </div>
                <div>
                  <dt>{t('profile.name')}</dt>
                  <dd>{user.name || '-'}</dd>
                </div>
              </dl>
            )}
          </Card>

          <Card className="dashboard-v2__development-card">
            <div className="dashboard-v2__card-heading">
              <h2>{t('dashboard.development.title')}</h2>
              <Badge tone="soon">{t('dashboard.development.badge')}</Badge>
            </div>
            <p>{t('dashboard.development.text')}</p>
          </Card>

          <StorageConsentOverview
            identityVerified={storageConsentIdentityVerified}
            onOpenSettings={() => openPrivacy('privacy-application')}
            cvStorageEnabled={cvStorageEnabled}
            cvConsentStatus={cvStorageConsentStatus}
            searchProfileStorageEnabled={searchProfileStorageEnabled}
            searchProfileConsentStatus={searchProfileConsentStatus}
          />

          <Card variant="features" className="dashboard-v2__features-card">
            <div className="dashboard-v2__card-heading">
              <h2>{t('dashboard.upcomingFeatures')}</h2>
              <Badge tone="soon">{t('dashboard.soon')}</Badge>
            </div>
            <div className="dashboard-v2__features-grid">
              {[
                ...(cvSection ? [] : [t('dashboard.featureCv')]),
                ...(applicationsSection ? [] : [t('dashboard.featureApplications')]),
              ].map((feature) => (
                <div className="dashboard-v2__feature" key={feature}>
                  <Badge tone="soon">{t('dashboard.soon')}</Badge>
                  <h3>{feature}</h3>
                </div>
              ))}
            </div>
          </Card>
            </>
          )}
        </main>
      </div>
        </div>
      </div>
      {shouldMountHrWorkspace ? (
        <div hidden={!isHrWorkspace} inert={!isHrWorkspace}>
          <HrWorkspaceShell
            key={workspaceIdentityKey ?? (effectiveDemo ? 'demo' : 'anonymous')}
            onBackToCareer={() => changeWorkspaceMode('CAREER')}
            active={isHrWorkspace}
          />
        </div>
      ) : null}
    </div>
  );
};

export default DashboardV2;
