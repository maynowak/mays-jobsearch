import { useState } from 'react';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LangProvider } from '../i18n';
import DashboardV2, { DEMO_USER } from './DashboardV2';

// JM-HR-WORKSPACE-SETTINGS-01: Settings-integration und minimaler HR-Shell.
// DashboardV2 erhält den optionalen UI-only Modus workspaceMode (Standard
// CAREER) sowie onWorkspaceModeChange; HR ist weder Auth noch Persistenz.
const DashboardWithMode = DashboardV2 as unknown as ComponentType<
  Record<string, unknown>
>;

type ModeHandler = (mode: string) => void;

function renderDashboard(
  props: Record<string, unknown> = {},
  lang: 'de' | 'en' = 'de'
) {
  localStorage.setItem('mj-lang', lang);
  window.history.replaceState({}, '', '/profil?tab=settings');
  return render(
    <LangProvider>
      <DashboardWithMode user={DEMO_USER} isDemo {...props} />
    </LangProvider>
  );
}

function renderControlledDashboard(
  initialMode: string,
  onModeChange: ModeHandler,
  extraProps: Record<string, unknown> = {}
) {
  const Harness = () => {
    const [mode, setMode] = useState(initialMode);
    return (
      <DashboardWithMode
        user={DEMO_USER}
        isDemo
        workspaceMode={mode}
        onWorkspaceModeChange={(next: string) => {
          onModeChange(next);
          setMode(next);
        }}
        {...extraProps}
      />
    );
  };
  localStorage.setItem('mj-lang', 'de');
  window.history.replaceState({}, '', '/profil?tab=settings');
  return render(
    <LangProvider>
      <Harness />
    </LangProvider>
  );
}

function expectMinimalHrShell() {
  const hrLandmarks = [
    ...screen.queryAllByRole('heading', {
      name: /HR|Personalwesen|Human Resources/i,
    }),
    ...screen.queryAllByRole('region', {
      name: /HR|Personalwesen|Human Resources/i,
    }),
  ];
  const hrVisibleText = screen
    .queryAllByText(/HR|Personalwesen|Human Resources/i)
    .some((element) => !element.closest('label, fieldset, [role="radiogroup"]'));
  expect(hrLandmarks.length > 0 || hrVisibleText).toBe(true);
  expect(document.body.textContent).toMatch(/HR|Personalwesen|Human Resources/i);
}

function expectNoCareerSettingsData() {
  expect(screen.queryByRole('heading', { name: 'Mein Konto' })).toBeNull();
  expect(screen.queryByText(DEMO_USER.email!)).toBeNull();
  expect(screen.queryByText(DEMO_USER.sub!)).toBeNull();
  expect(
    screen.queryByRole('heading', { name: 'Datenschutz & Datenspeicherung' })
  ).toBeNull();
  expect(screen.queryByRole('radio')).toBeNull();
}

beforeEach(() => {
  localStorage.setItem('mj-lang', 'de');
  window.history.replaceState({}, '', '/profil?tab=settings');
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
});

describe('JM-HR-WORKSPACE-SETTINGS-01: DashboardV2 workspace mode', () => {
  it('renders the workspace mode section above Mein Konto while preserving account and consent sections', () => {
    renderDashboard();

    const group =
      screen.queryByRole('radiogroup') ?? screen.queryByRole('group');
    expect(group).not.toBeNull();
    expect(screen.getByRole('radio', { name: /Karriere/i })).toBeChecked();
    expect(
      screen.getByRole('radio', { name: /Personalwesen \(HR\)/ })
    ).not.toBeChecked();

    const accountSection = document.getElementById('account-section');
    expect(accountSection).not.toBeNull();
    expect(screen.getByRole('heading', { name: 'Mein Konto' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Datenschutz & Datenspeicherung' })
    ).toBeInTheDocument();
    expect(
      Boolean(
        group!.compareDocumentPosition(accountSection!) &
          Node.DOCUMENT_POSITION_FOLLOWING
      )
    ).toBe(true);
  });

  it('defaults to CAREER when workspaceMode and onWorkspaceModeChange are omitted', () => {
    renderDashboard();

    expect(screen.getByRole('radio', { name: /Karriere/i })).toBeChecked();
    expect(
      screen.getByRole('radio', { name: /Personalwesen \(HR\)/ })
    ).not.toBeChecked();
    expect(screen.getByRole('heading', { name: 'Mein Konto' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Datenschutz & Datenspeicherung' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /HR|Human Resources|Personalwesen/i })
    ).toBeNull();
  });

  it.each(['EMPLOYER', 'hr', 'Hr', 'HR ', '', null])(
    'falls back safely to CAREER for invalid workspaceMode prop %j',
    (invalidMode) => {
      renderDashboard({ workspaceMode: invalidMode });

      expect(screen.getByRole('radio', { name: /Karriere/i })).toBeChecked();
      expect(
        screen.getByRole('radio', { name: /Personalwesen \(HR\)/ })
      ).not.toBeChecked();
      expect(
        screen.getByRole('heading', { name: 'Mein Konto' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { name: 'Datenschutz & Datenspeicherung' })
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: /HR|Human Resources|Personalwesen/i })
      ).toBeNull();
    }
  );

  it('reports a settings selection of HR through onWorkspaceModeChange', () => {
    const onWorkspaceModeChange = vi.fn<ModeHandler>();
    renderDashboard({ workspaceMode: 'CAREER', onWorkspaceModeChange });

    fireEvent.click(
      screen.getByRole('radio', { name: /Personalwesen \(HR\)/ })
    );

    expect(onWorkspaceModeChange).toHaveBeenCalledTimes(1);
    expect(onWorkspaceModeChange).toHaveBeenCalledWith('HR');
  });

  it('renders the minimal neutral HR shell without Career data or API calls', () => {
    const fetchSpy = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({}),
    }));
    vi.stubGlobal('fetch', fetchSpy);
    const onWorkspaceModeChange = vi.fn<ModeHandler>();

    renderDashboard({
      workspaceMode: 'HR',
      onWorkspaceModeChange,
      cvSection: <section aria-label="Karriere-Lebenslauf">CV-Sentinel</section>,
      applicationsSection: (
        <section aria-label="Karriere-Bewerbungen">Applications-Sentinel</section>
      ),
    });

    expectMinimalHrShell();
    expectNoCareerSettingsData();
    expect(screen.queryByText('CV-Sentinel')).toBeNull();
    expect(screen.queryByText('Applications-Sentinel')).toBeNull();
    expect(
      screen.queryByRole('region', { name: 'Karriere-Lebenslauf' })
    ).toBeNull();
    expect(
      screen.queryByRole('region', { name: 'Karriere-Bewerbungen' })
    ).toBeNull();

    const returnControl = screen.getByRole('button', {
      name: /Karriere|Career/i,
    });
    fireEvent.click(returnControl);
    expect(onWorkspaceModeChange).toHaveBeenCalledTimes(1);
    expect(onWorkspaceModeChange).toHaveBeenCalledWith('CAREER');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('renders the HR shell without Career CV or application sections on a non-settings route', () => {
    const fetchSpy = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({}),
    }));
    vi.stubGlobal('fetch', fetchSpy);
    localStorage.setItem('mj-lang', 'de');
    window.history.replaceState({}, '', '/profil?tab=applications');

    render(
      <LangProvider>
        <DashboardWithMode
          user={DEMO_USER}
          isDemo
          workspaceMode="HR"
          cvSection={
            <section aria-label="Karriere-Lebenslauf">CV-Sentinel</section>
          }
          applicationsSection={
            <section aria-label="Karriere-Bewerbungen">
              Applications-Sentinel
            </section>
          }
          preferencesSection={
            <section aria-label="Karriere-Suchprofile">
              Preferences-Sentinel
            </section>
          }
        />
      </LangProvider>
    );

    expectMinimalHrShell();
    expectNoCareerSettingsData();
    expect(screen.queryByText('CV-Sentinel')).toBeNull();
    expect(screen.queryByText('Applications-Sentinel')).toBeNull();
    expect(screen.queryByText('Preferences-Sentinel')).toBeNull();
    expect(
      screen.queryByRole('region', { name: 'Karriere-Bewerbungen' })
    ).toBeNull();
    expect(
      screen.queryByRole('region', { name: 'Karriere-Lebenslauf' })
    ).toBeNull();
    expect(
      screen.queryByRole('region', { name: 'Karriere-Suchprofile' })
    ).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('restores the Career settings content when switching back from HR to CAREER', () => {
    const onWorkspaceModeChange = vi.fn<ModeHandler>();
    renderControlledDashboard('HR', onWorkspaceModeChange);

    expectMinimalHrShell();
    expectNoCareerSettingsData();

    fireEvent.click(screen.getByRole('button', { name: /Karriere|Career/i }));

    expect(onWorkspaceModeChange).toHaveBeenCalledTimes(1);
    expect(onWorkspaceModeChange).toHaveBeenCalledWith('CAREER');
    expect(
      screen.getByRole('heading', { name: 'Mein Konto' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Datenschutz & Datenspeicherung' })
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Karriere/i })).toBeChecked();
    expect(
      screen.queryByRole('heading', { name: /HR|Human Resources|Personalwesen/i })
    ).toBeNull();
  });
});
