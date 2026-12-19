import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { LangProvider } from '../i18n';
import DashboardV2, { DEMO_USER } from './DashboardV2';
import type { ProfileStatusSignals } from '../lib/profileStatus';

afterEach(() => {
  document.body.classList.remove('may-help-open');
});

const grantedConsent = { loading: false, error: false, checked: true, status: 'GRANTED' as const };

const loadedStatusSignals: ProfileStatusSignals = {
  ownerKey: 'iss|sub-1',
  activeOwnerKey: 'iss|sub-1',
  auth: { loading: false, error: false, authenticated: true, profileAvailable: true },
  cvStorage: { available: true, listLoading: false, error: false, consent: grantedConsent },
  searchProfiles: {
    available: true,
    loading: false,
    error: false,
    consent: grantedConsent,
  },
  applicationStorage: {
    released: true,
    capabilityEnabled: true,
    probing: false,
    allowed: true,
    consent: grantedConsent,
  },
};

const renderDashboard = () =>
  render(
    <LangProvider>
      <DashboardV2 user={DEMO_USER} isDemo />
    </LangProvider>
  );

describe('MAYS-UI-S2: Aurora dashboard preview', () => {
  beforeEach(() => {
    localStorage.setItem('mj-lang', 'de');
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    cleanup();
    window.history.replaceState({}, '', '/');
  });

  it('opens the applications section from the existing profile query', () => {
    window.history.replaceState({}, '', '/profil?tab=applications');
    render(
      <LangProvider>
        <DashboardV2
          user={DEMO_USER}
          isDemo
          applicationsSection={<section aria-label="Meine Bewerbungen">Inhalt</section>}
        />
      </LangProvider>
    );

    expect(screen.getByRole('region', { name: 'Meine Bewerbungen' })).toBeTruthy();
    const navigation = screen.getByRole('navigation', { name: 'Navigieren' });
    expect(navigation.querySelector('[aria-current="page"]')).toHaveTextContent('Bewerbungen');
  });

  it('renders the complete translated demo content', () => {
    renderDashboard();

    expect(screen.getByRole('heading', { name: 'Profil' })).toBeTruthy();
    expect(screen.getByText('dev@example.com')).toBeTruthy();
    expect(screen.getByText('dev-demo-user-123')).toBeTruthy();
    // JM-PROFILE-LOADING-UX-01: Ohne echte Signale (Demo) gibt es keine
    // Statusübersicht; die alte Ein-Karten-Anzeige "Konto-Status" ist ersetzt.
    expect(screen.queryByTestId('profile-status-overview')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Mays Job Matcher wird weiterentwickelt' })).toBeTruthy();
    expect(screen.getByText(/Während der Entwicklungsphase können sich einzelne Funktionen/)).toBeTruthy();
    expect(screen.getByText('Zukünftige Funktionen')).toBeTruthy();
    expect(screen.getAllByText('Demo').length).toBeGreaterThan(0);
    expect(screen.queryByText('Authentifiziert')).toBeNull();
    expect(screen.queryByText('Modalität')).toBeNull();
    expect(screen.getByRole('button', { name: /Lebenslauf/ })).toBeDisabled();
    // New demo profile fields are expected in demo mode
    expect(screen.getByText('Java, Python, AWS, Terraform, Docker, React, TypeScript')).toBeTruthy();
    expect(screen.getByText(/Alle personenbezogenen Angaben sind fiktiv/)).toBeTruthy();
  });

  // JM-PROFILE-LOADING-UX-01: Die Statusübersicht wird aus echten Signalen
  // gerendert und ersetzt die alte "Konto-Status"-Einzelkarte.
  it('renders the status overview from real signals at the top of the profile', () => {
    render(
      <LangProvider>
        <DashboardV2
          user={{ email: 'real@example.invalid', sub: 'real-sub', name: 'Real User' }}
          isDemo={false}
          statusOverview={loadedStatusSignals}
        />
      </LangProvider>
    );

    const overview = screen.getByTestId('profile-status-overview');
    expect(overview).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Statusübersicht' })).toBeTruthy();
    expect(screen.getByText('Angemeldet')).toBeTruthy();
    expect(screen.getByText('Deine Anmeldung wurde bestätigt.')).toBeTruthy();
    expect(screen.getAllByText('Erteilt')).toHaveLength(3);
    // Übersicht steht oberhalb der Profilkarte.
    const profileCard = document.querySelector('.dashboard-v2__profile-card');
    expect(profileCard).toBeTruthy();
    expect(
      Boolean(overview.compareDocumentPosition(profileCard as Node) & Node.DOCUMENT_POSITION_FOLLOWING)
    ).toBe(true);
  });

  it('offers an explicit demo exit without touching authenticated state', () => {
    const onExitDemo = vi.fn();
    render(
      <LangProvider>
        <DashboardV2 user={DEMO_USER} isDemo onExitDemo={onExitDemo} />
      </LangProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Demo beenden' }));
    expect(onExitDemo).toHaveBeenCalledTimes(1);
  });

  it('never overlays authenticated data with demo data from a stale demo key', () => {
    localStorage.setItem('mj-demo-mode-open', 'true');
    try {
      render(
        <LangProvider>
          <DashboardV2
            user={{ email: 'real@example.invalid', sub: 'real-sub', name: 'Real User' }}
            isDemo={false}
            onLogout={() => undefined}
          />
        </LangProvider>
      );

      expect(screen.getByText('real@example.invalid')).toBeTruthy();
      expect(screen.queryByText(/Java, Python, AWS/)).toBeNull();
      expect(screen.getByRole('button', { name: 'Logout' })).toBeTruthy();
    } finally {
      localStorage.removeItem('mj-demo-mode-open');
    }
  });

  it('updates the active navigation item', () => {
    renderDashboard();

    const navigation = screen.getByRole('navigation', { name: 'Navigieren' });
    fireEvent.click(screen.getByRole('button', { name: 'Mein Profil' }));
    expect(navigation.querySelector('[aria-current="page"]')).toHaveTextContent('Mein Profil');
  });

  it('keeps the demo status neutral in English as well', () => {
    localStorage.setItem('mj-lang', 'en');
    renderDashboard();

    expect(screen.getAllByText('Demo').length).toBeGreaterThan(0);
    expect(screen.queryByText('Authenticated')).toBeNull();
    expect(screen.queryByText('Modality')).toBeNull();
  });

  it('renders supplied authenticated claims and invokes logout without demo markers', () => {
    const onLogout = () => undefined;
    render(
      <LangProvider>
        <DashboardV2
          user={{ email: 'person@example.invalid', sub: 'subject-123', name: 'Realistic Test User' }}
          isDemo={false}
          onLogout={onLogout}
        />
      </LangProvider>
    );

    expect(screen.getByText('person@example.invalid')).toBeTruthy();
    expect(screen.getByText('subject-123')).toBeTruthy();
    expect(screen.getByText('Realistic Test User')).toBeTruthy();
    expect(screen.queryByText('DEV-MODUS: Demo-Daten')).toBeNull();
    expect(screen.getByRole('button', { name: 'Logout' })).toBeTruthy();
  });

  it('renders a neutral fallback for missing claims', () => {
    render(
      <LangProvider>
        <DashboardV2 user={{}} isDemo={false} />
      </LangProvider>
    );

    expect(screen.getAllByText('-')).toHaveLength(3);
  });

  it('does not render the standalone MOCEF navigation above the profile navigation', () => {
    render(
      <LangProvider>
        <DashboardV2
          user={DEMO_USER}
          isDemo
          applicationsSection={<section aria-label="Meine Bewerbungen">Inhalt</section>}
        />
      </LangProvider>
    );

    expect(document.querySelector('.dashboard-v2__mocef-nav')).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'MOCEF-Navigation' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Hilfe' })).toBeInTheDocument();
    expect(screen.getAllByRole('navigation', { name: 'Navigieren' })).toHaveLength(1);
  });

  it('offers a compact mobile section switcher for the same sections', () => {
    render(
      <LangProvider>
        <DashboardV2
          user={DEMO_USER}
          isDemo
          cvSection={<section aria-label="Lebenslauf-Inhalt">CV</section>}
        />
      </LangProvider>
    );

    const switcher = screen.getByLabelText('Profilbereich wechseln') as HTMLSelectElement;
    expect(switcher.value).toBe('overview');
    fireEvent.change(switcher, { target: { value: 'cv' } });
    expect(switcher.value).toBe('cv');
    expect(screen.getByRole('region', { name: 'Lebenslauf-Inhalt' })).toBeInTheDocument();
  });
});

// MAYS-SEARCH-PROFILE-MANUAL-01: "Job-Praferenzen" ist keine "Coming soon"-Position
// mehr, sobald die manuellen Suchprofile gerendert werden koennen.
describe('MAYS-SEARCH-PROFILE-MANUAL-01: Job preferences navigation', () => {
  beforeEach(() => {
    localStorage.setItem('mj-lang', 'de');
  });

  afterEach(() => {
    cleanup();
  });

  const renderWithPreferences = () =>
    render(
      <LangProvider>
        <DashboardV2
          user={DEMO_USER}
          isDemo
          preferencesSection={<section aria-label="Manuelle Suchprofile">Inhalt</section>}
        />
      </LangProvider>
    );

  it('enables the preferences entry and renders the supplied section', () => {
    renderWithPreferences();

    const preferencesButton = screen.getByRole('button', { name: 'Job-Präferenzen' });
    expect(preferencesButton).not.toBeDisabled();

    fireEvent.click(preferencesButton);
    expect(screen.getByRole('region', { name: 'Manuelle Suchprofile' })).toBeTruthy();
    const navigation = screen.getByRole('navigation', { name: 'Navigieren' });
    expect(navigation.querySelector('[aria-current="page"]')).toHaveTextContent('Job-Präferenzen');
  });

  it('keeps the entry disabled without a preferences section', () => {
    renderDashboard();
    expect(screen.getByRole('button', { name: /Job-Präferenzen/ })).toBeDisabled();
  });

  it('enables applications navigation when the section is supplied', () => {
    render(
      <LangProvider>
        <DashboardV2
          user={DEMO_USER}
          isDemo
          applicationsSection={<section aria-label="Meine Bewerbungen">Inhalt</section>}
        />
      </LangProvider>
    );

    const applicationsButton = screen.getByRole('button', { name: 'Bewerbungen' });
    expect(applicationsButton).not.toBeDisabled();
    fireEvent.click(applicationsButton);
    expect(screen.getByRole('region', { name: 'Meine Bewerbungen' })).toBeTruthy();
  });

  it('keeps applications navigation disabled without the section', () => {
    renderDashboard();
    expect(screen.getByRole('button', { name: /Bewerbungen/ })).toBeDisabled();
  });

  it('no longer lists the implemented preferences as an upcoming feature', () => {
    renderWithPreferences();
    const upcoming = screen.getByRole('heading', { name: 'Zukünftige Funktionen' }).closest('.aurora-card') as HTMLElement;
    expect(within(upcoming).queryByText('Job-Präferenzen')).toBeNull();
  });

  it("informs the user on the profile overview and opens the preparation-only storage area", () => {
    renderDashboard();
    expect(screen.getByText(/wird vorbereitet und ist derzeit noch nicht verfügbar/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Datenschutz & Speicherung ansehen" }));
    // JM-ACCOUNT-MANAGEMENT-01 / JM-16: "Mein Konto" steht in den
    // Einstellungen über der unveränderten Datenschutzfläche.
    expect(screen.getByRole("heading", { name: "Mein Konto" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Datenschutz & Einwilligungen" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Datenschutz & Datenspeicherung" })).toBeInTheDocument();
    expect(screen.getByText(/wird vorbereitet und ist derzeit noch nicht verfügbar/)).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});

describe('JM-RIS-CV-PROFILE-VISIBILITY-AND-MAY-HELP-01', () => {
  beforeEach(() => {
    localStorage.setItem('mj-lang', 'de');
    localStorage.removeItem('mj-may-help-open');
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem('mj-may-help-open');
  });

  it('starts collapsed, toggles May, keeps context and persists the preference', () => {
    const view = render(
      <LangProvider>
        <DashboardV2
          user={DEMO_USER}
          isDemo
          cvSection={<section aria-label="Lebenslauf-Inhalt">CV</section>}
        />
      </LangProvider>
    );

    expect(screen.queryByText('Hilfe zu diesem Bereich')).toBeNull();
    const button = screen.getByRole('button', { name: 'Hilfe' });
    expect(button).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Hilfe zu diesem Bereich')).toBeInTheDocument();
    expect(localStorage.getItem('mj-may-help-open')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Lebenslauf' }));
    expect(screen.getByText('Hilfe zu diesem Bereich')).toBeInTheDocument();

    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(localStorage.getItem('mj-may-help-open')).toBe('false');
    view.unmount();
  });

  it('releases the sticky navbar while May help is open to prevent overlap', () => {
    render(
      <LangProvider>
        <DashboardV2 user={DEMO_USER} isDemo />
      </LangProvider>
    );

    const button = screen.getByRole('button', { name: 'Hilfe' });
    fireEvent.click(button);
    expect(document.body).toHaveClass('may-help-open');

    fireEvent.click(button);
    expect(document.body).not.toHaveClass('may-help-open');
  });

  it('scrolls the opened May help panel below the sticky navigation', async () => {
    const scrollIntoView = vi.fn();
    const original = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollIntoView;

    try {
      render(
        <LangProvider>
          <DashboardV2 user={DEMO_USER} isDemo />
        </LangProvider>
      );

      fireEvent.click(screen.getByRole('button', { name: 'Hilfe' }));

      await waitFor(() =>
        expect(scrollIntoView).toHaveBeenCalledWith(
          expect.objectContaining({ block: 'nearest', inline: 'nearest' })
        )
      );
    } finally {
      HTMLElement.prototype.scrollIntoView = original;
    }
  });

  it('restores an open May preference after reload', () => {
    localStorage.setItem('mj-may-help-open', 'true');
    render(
      <LangProvider>
        <DashboardV2 user={DEMO_USER} isDemo />
      </LangProvider>
    );

    expect(screen.getByRole('button', { name: 'Hilfe' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Hilfe zu diesem Bereich')).toBeInTheDocument();
  });

  it("renders the development notice and simplified help in English", () => {
    localStorage.setItem('mj-lang', 'en');
    renderDashboard();
    expect(screen.getByRole('heading', { name: 'Mays Job Matcher is being developed' })).toBeTruthy();
    const help = screen.getByRole('button', { name: 'Help' });
    fireEvent.click(help);
    expect(screen.getByRole('heading', { name: 'Help for this area' })).toBeTruthy();
    expect(screen.queryByText(/Hello, I'm May/)).toBeNull();
  });
});
