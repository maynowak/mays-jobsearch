import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LangProvider } from '../../src/i18n';
import DashboardV2 from '../../src/components/DashboardV2';
import ProfileParticles from '../../src/components/ProfileParticles';
import ApplicationsSection, {
  type ApplicationsOpenRequest,
} from '../../src/components/ApplicationsSection';
import { createSessionApplicationRepository } from '../../src/lib/applications/sessionRepository';
import { createDemoDashboardApplications } from '../../src/lib/demoData';
import type { ApplicationStatus } from '../../src/lib/applications/contractTypes';

const params = new URLSearchParams(window.location.search);
localStorage.setItem('mj-lang', params.get('lang') === 'en' ? 'en' : 'de');

/**
 * Browser QA harness for JM-CAREER-DASHBOARD-ANALYTICS-01J.
 *
 * Mounts the real DashboardV2 and real ApplicationsSection in the
 * authenticated product overview shape (isDemo={false}, synthetic={false}),
 * backed by a stable in-memory session repository seeded with the 32
 * deterministic synthetic applications from createDemoDashboardApplications.
 * Safe synthetic data only; no real data, no network, no backend/auth changes.
 *
 * Query params:
 *   ?lang=en            -> sets localStorage mj-lang='en' (otherwise 'de').
 *   ?tab=applications   -> DashboardV2's initial tab is read from
 *                          parseProfileRouteState() against window.location.search,
 *                          so the query is honored without changing the pathname.
 */
const repository = createSessionApplicationRepository({
  initial: createDemoDashboardApplications(new Date()),
});

const qaUser = {
  sub: 'qa-subject-01',
  email: 'qa@example.invalid',
  name: 'QA Test User',
};

function Harness() {
  const [openRequest, setOpenRequest] = useState<ApplicationsOpenRequest | null>(null);
  const openRequestNonceRef = useRef(0);

  const handleOpenApplicationsStatus = (status: ApplicationStatus) => {
    openRequestNonceRef.current += 1;
    setOpenRequest({
      kind: 'status',
      status,
      nonce: openRequestNonceRef.current,
    });
  };

  const handleOpenApplicationsCareer = () => {
    openRequestNonceRef.current += 1;
    setOpenRequest({
      kind: 'career',
      nonce: openRequestNonceRef.current,
    });
  };

  return (
    <main className="container legal-main layout-dashboard layout-profile-command">
      <ProfileParticles />
      <DashboardV2
        user={qaUser}
        isDemo={false}
        onLogout={() => {}}
        cvSection={<section aria-label="QA Lebenslauf">CV QA</section>}
        preferencesSection={<section aria-label="QA Suchprofile">Prefs QA</section>}
        applicationsSection={
          <ApplicationsSection
            repository={repository}
            storageMode="session"
            isAuthenticated={true}
            authProfileKey="qa-profile"
            openRequest={openRequest}
            onOpenRequestHandled={() => setOpenRequest(null)}
          />
        }
        careerSummaryRepository={repository}
        careerSummarySynthetic={false}
        onOpenApplicationsStatus={handleOpenApplicationsStatus}
        onOpenApplicationsCareer={handleOpenApplicationsCareer}
      />
    </main>
  );
}

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>
      <Harness />
    </LangProvider>
  </StrictMode>,
);
