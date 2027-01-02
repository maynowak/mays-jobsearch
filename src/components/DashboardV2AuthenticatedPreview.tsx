import { useAuth } from 'react-oidc-context';
import { useLang } from '../i18n';
import { signIn, signOut } from '../lib/authFlow';
import { deriveAuthTransitionKey } from '../lib/authIdentity';
import DashboardV2, { type DashboardUser } from './DashboardV2';
import ProfileStatusOverview from './ProfileStatusOverview';
import {
  deriveProfileStatusRows,
  loadingProfileStatusSignals,
  type ProfileStatusRowId,
  type ProfileStatusSignals,
} from '../lib/profileStatus';
import type { ReactNode } from 'react';
import Button from './ui/Button';
import { deriveStorageConsentOwner } from '../lib/storageConsent';
import type { PrivacyConsentWiring } from '../lib/privacyConsentWiring';
import type { ApplicationRepository } from '../lib/applications/repositoryTypes';
import type { ApplicationStatus } from '../lib/applications/contractTypes';
import type { WorkspaceMode } from '../lib/workspaceMode';

interface Props {
  cvSection?: ReactNode;
  applicationsSection?: ReactNode;
  preferencesSection?: ReactNode;
  cvStorageEnabled?: boolean;
  cvStorageConsentStatus?: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" | null;
  searchProfileStorageEnabled?: boolean;
  searchProfileConsentStatus?: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" | null;
  // JM-PROFILE-LOADING-UX-01: Signale + Retry für die Statusübersicht.
  statusOverview?: ProfileStatusSignals;
  onRetryStatus?: (row: ProfileStatusRowId) => void;
  privacyConsent?: PrivacyConsentWiring;
  // JM-CAREER-DASHBOARD-ANALYTICS-01J: optional overview career summary.
  careerSummaryRepository?: ApplicationRepository | null;
  careerSummarySynthetic?: boolean;
  careerSummarySourcePending?: boolean;
  onOpenApplicationsStatus?: (status: ApplicationStatus) => void;
  onOpenApplicationsCareer?: () => void;
  // JM-HR-WORKSPACE-SETTINGS-01: lokale UI-Präferenz an DashboardV2 durchreichen.
  workspaceMode?: WorkspaceMode;
  onWorkspaceModeChange?: (mode: WorkspaceMode) => void;
}

const DashboardV2AuthenticatedPreview = ({
  cvSection,
  applicationsSection,
  preferencesSection,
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
  workspaceMode,
  onWorkspaceModeChange,
}: Props) => {
  const auth = useAuth();
  const { t } = useLang();

  if (auth.isLoading) {
    // JM-PROFILE-LOADING-UX-01: Ladeinformationen sofort sichtbar — die
    // Statusübersicht erklärt, was geprüft wird, während die Sitzung lädt.
    return (
      <>
        <p className="dashboard-v2-state" role="status">{t('dashboard.loading')}</p>
        <ProfileStatusOverview rows={deriveProfileStatusRows(loadingProfileStatusSignals(null, null))} />
      </>
    );
  }

  if (auth.error) {
    const errorSignals = loadingProfileStatusSignals(null, null);
    errorSignals.auth = { loading: false, error: true, authenticated: false, profileAvailable: false };
    return (
      <>
        <div className="dashboard-v2-state" role="alert">
          <p>{t('auth.errorUnknown')}</p>
          <Button onClick={() => void signIn(auth)}>{t('auth.loginTitle')}</Button>
        </div>
        <ProfileStatusOverview rows={deriveProfileStatusRows(errorSignals)} />
      </>
    );
  }

  if (!auth.isAuthenticated) {
    return (
      <div className="dashboard-v2-state dashboard-v2-state--guest">
        <p>{t('profile.notAuthenticated')}</p>
        <Button onClick={() => void signIn(auth)}>{t('auth.loginTitle')}</Button>
        {applicationsSection ? (
          <div className="dashboard-v2-state__applications">{applicationsSection}</div>
        ) : null}
      </div>
    );
  }

  const profile = auth.user?.profile;
  // Ephemeral isolation key: two authenticated profiles without verified
  // iss+sub must not share the same local HR workspace state.
  const workspaceIdentityKey = deriveAuthTransitionKey(true, profile, auth.user);
  const storageConsentIdentityVerified = Boolean(deriveStorageConsentOwner(true, profile));
  const user: DashboardUser = {
    sub: typeof profile?.sub === 'string' ? profile.sub : undefined,
    email: typeof profile?.email === 'string' ? profile.email : undefined,
    name:
      typeof profile?.name === 'string'
        ? profile.name
        : typeof profile?.preferred_username === 'string'
          ? profile.preferred_username
          : undefined,
  };

  return (
    <DashboardV2
      user={user}
      isDemo={false}
      onLogout={() => void signOut(auth)}
      cvSection={cvSection}
      applicationsSection={applicationsSection}
      preferencesSection={preferencesSection}
      storageConsentIdentityVerified={storageConsentIdentityVerified}
      cvStorageEnabled={cvStorageEnabled}
      cvStorageConsentStatus={cvStorageConsentStatus}
      searchProfileStorageEnabled={searchProfileStorageEnabled}
      searchProfileConsentStatus={searchProfileConsentStatus}
      statusOverview={statusOverview}
      onRetryStatus={onRetryStatus}
      privacyConsent={privacyConsent}
      careerSummaryRepository={careerSummaryRepository}
      careerSummarySynthetic={careerSummarySynthetic}
      careerSummarySourcePending={careerSummarySourcePending}
      onOpenApplicationsStatus={onOpenApplicationsStatus}
      onOpenApplicationsCareer={onOpenApplicationsCareer}
      workspaceMode={workspaceMode}
      onWorkspaceModeChange={onWorkspaceModeChange}
      workspaceIdentityKey={workspaceIdentityKey ?? 'auth:unverified'}
    />
  );
};

export default DashboardV2AuthenticatedPreview;
