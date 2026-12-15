import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider } from '../../src/i18n';
import AtsOverlay from '../../src/components/AtsOverlay';
import type { Job, Profile } from '../../src/types';

const params = new URLSearchParams(window.location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'de';
localStorage.setItem('mj-lang', lang);

const job: Job = {
  slug: 'ats-cockpit-harness-job',
  title: 'Frontend Developer',
  company_name: 'Acme Corp',
  tags: ['React', 'TypeScript'],
  location: ['Berlin'],
  remote: true,
  url: 'https://example.invalid/job',
  description:
    'We are looking for a Frontend Developer with React, TypeScript, Kubernetes experience and a Bachelor degree.',
  descriptionPlain:
    'We are looking for a Frontend Developer with React, TypeScript, Kubernetes experience and a Bachelor degree.',
  created_at: new Date().toISOString(),
};

const profile: Profile = {
  skills: 'React, TypeScript',
  targetRoles: ['Frontend Developer'],
  city: 'Berlin',
  radiusKm: 25,
  workModes: ['remote'],
  employmentTypes: ['full_time'],
};

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <LangProvider>
    <AtsOverlay
      job={job}
      profile={profile}
      onClose={() => undefined}
      onSkillAdded={async () => undefined}
    />
  </LangProvider>
);
