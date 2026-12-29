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
  const careerRoot = document.querySelector('[data-workspace-mode="HR"] > div:first-child');
  expect(careerRoot).toHaveAttribute('hidden');
  expect(careerRoot).toHaveAttribute('inert');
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
    expect(document.querySelector('[data-workspace-mode="HR"] > div:first-child')).toHaveAttribute('hidden');
    expect(document.querySelector('[data-workspace-mode="HR"] > div:first-child')).toHaveAttribute('inert');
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
    expect(screen.getByText('Applications-Sentinel')).not.toBeVisible();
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

  it('keeps the mounted Career child and its local draft state while HR is active', () => {
    const DraftSection = () => {
      const [draft, setDraft] = useState('');
      return (
        <section>
          <label htmlFor="career-draft">Career draft</label>
          <input
            id="career-draft"
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
          />
        </section>
      );
    };
    const onWorkspaceModeChange = vi.fn<ModeHandler>();
    const Harness = () => {
      const [mode, setMode] = useState('CAREER');
      return (
        <>
          <button type="button" onClick={() => setMode((current) => current === 'CAREER' ? 'HR' : 'CAREER')}>
            Toggle workspace
          </button>
          <DashboardWithMode
            user={DEMO_USER}
            isDemo
            workspaceMode={mode}
            onWorkspaceModeChange={(next: string) => {
              onWorkspaceModeChange(next);
              setMode(next);
            }}
            applicationsSection={<DraftSection />}
          />
        </>
      );
    };
    render(
      <LangProvider>
        <Harness />
      </LangProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Bewerbungen' }));

    fireEvent.change(screen.getByLabelText('Career draft'), {
      target: { value: 'keep this unsaved draft' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Toggle workspace' }));

    const draft = screen.getByLabelText('Career draft');
    expect(draft).not.toBeVisible();
    expect(draft).toHaveValue('keep this unsaved draft');
    expect(draft.closest('[inert]')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Toggle workspace' }));

    expect(screen.getByLabelText('Career draft')).toBeVisible();
    expect(screen.getByLabelText('Career draft')).toHaveValue('keep this unsaved draft');
    expect(document.querySelector('[data-workspace-mode="CAREER"]')).not.toBeNull();
  });

  it('preserves communication drafts across HR module navigation and Career/HR mode switching', () => {
    const modeChanges = vi.fn<ModeHandler>();
    const { container } = renderControlledDashboard('CAREER', modeChanges);
    fireEvent.click(screen.getByRole('radio', { name: /Personalwesen \(HR\)/ }));

    const sectionSelect = container.querySelector<HTMLSelectElement>('#hr-dashboard-section-select')!;
    fireEvent.change(sectionSelect, { target: { value: 'communication' } });
    const communication = container.querySelector<HTMLElement>('[data-hr-module="communication"]')!;
    const subject = communication.querySelector<HTMLTextAreaElement>('[data-hr-communication-subject-input]')!;
    fireEvent.change(subject, { target: { value: 'Owner-authored communication draft' } });
    expect(subject.value).toBe('Owner-authored communication draft');

    fireEvent.change(sectionSelect, { target: { value: 'processManagement' } });
    expect(communication).toHaveAttribute('hidden');
    fireEvent.change(sectionSelect, { target: { value: 'communication' } });
    expect(communication.querySelector<HTMLTextAreaElement>('[data-hr-communication-subject-input]')?.value)
      .toBe('Owner-authored communication draft');

    fireEvent.click(screen.getByRole('button', { name: /Karriere|Career/i }));
    expect(communication.closest('[inert]')).not.toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: /Personalwesen \(HR\)/ }));
    fireEvent.change(sectionSelect, { target: { value: 'communication' } });
    expect(communication.querySelector<HTMLTextAreaElement>('[data-hr-communication-subject-input]')?.value)
      .toBe('Owner-authored communication draft');
    expect(modeChanges.mock.calls.map(([mode]) => mode)).toEqual(['HR', 'CAREER', 'HR']);
  });

  it('keeps Return to Career operable when DashboardV2 has no optional mode callback', () => {
    const Harness = () => {
      const [mode] = useState('HR');
      return (
        <DashboardWithMode user={DEMO_USER} isDemo workspaceMode={mode} />
      );
    };
    localStorage.setItem('mj-lang', 'de');
    window.history.replaceState({}, '', '/profil?tab=settings');
    render(<LangProvider><Harness /></LangProvider>);
    const returnControl = screen.getByRole('button', {
      name: /Karriere|Career/i,
    });

    expect(returnControl).toBeEnabled();
    fireEvent.click(returnControl);
    expect(screen.getByRole('radio', { name: /Karriere/i })).toBeChecked();
  });

  it('moves focus into HR on entry and restores the workspace choice on return', () => {
    const onWorkspaceModeChange = vi.fn<ModeHandler>();
    renderControlledDashboard('CAREER', onWorkspaceModeChange);
    const hrChoice = screen.getByRole('radio', { name: /Personalwesen \(HR\)/ });
    hrChoice.focus();
    fireEvent.click(hrChoice);

    const hrModule = document.querySelector('[data-hr-module="overview"]');
    expect(document.activeElement).toBe(hrModule);
    expect(hrModule).toHaveAttribute('tabindex', '-1');

    fireEvent.click(screen.getByRole('button', { name: 'Prozessmanagement' }));
    const processModule = document.querySelector('[data-hr-module="processManagement"]');
    expect(processModule).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Zurück zu Karriere' }));
    expect(screen.getByRole('radio', { name: /Karriere/i })).toBeChecked();
    expect(document.activeElement).toBe(hrChoice);
    fireEvent.click(hrChoice);
    expect(document.activeElement).toBe(processModule);
    expect(processModule).toBeVisible();
  });
});
