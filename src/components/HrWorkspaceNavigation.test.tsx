import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from '@testing-library/react';
import { LangProvider } from '../i18n';
import type { WorkspaceMode } from '../lib/workspaceMode';
import DashboardV2, { DEMO_USER } from './DashboardV2';
import HrWorkspaceShell from './HrWorkspaceShell';

// JM-HR-WORKSPACE-NAVIGATION-01: deterministische Komponenten- und
// Integrationsregressionen für die unabhängige HR-Navigation (Desktop-Buttons
// + mobiler Bereichswechsel), lokalisierte Empty-States, In-Memory-Auswahl und
// „Zurück zu Karriere". Keine echten Netzwerk- oder Persistenzpfade.

type LangCode = 'de' | 'en';

interface SectionCopy {
  id: string;
  label: string;
  descriptionSnippet: string;
}

interface LocalizedCopy {
  navTitle: string;
  selectLabel: string;
  quickAccessLabel: string;
  currentLabel: string;
  activeLabel: string;
  back: string;
  backToTop: string;
  previewBadge: string;
  previewNoteSnippet: string;
  noDataSnippet: string;
  settingsReturnSnippet: string;
  demoTitle: string;
  jobTitle: string;
  processTitle: string;
  requirementsTitle: string;
  communicationTitle: string;
  dataWorkspaceTitle: string;
  titleField: string;
  requiredField: string;
  analyzeRequirements: string;
  requirementsView: string;
  technicalCategory: string;
  processName: string;
  processExampleName: string;
  originalTitle: string;
  proposalTitle: string;
  sections: readonly SectionCopy[];
}

const COPY: Record<LangCode, LocalizedCopy> = {
  de: {
    navTitle: 'Bereichsnavigation',
    selectLabel: 'HR-Bereich wechseln',
    quickAccessLabel: 'Direktzugriff auf HR-Module',
    currentLabel: 'Aktueller Bereich',
    activeLabel: 'aktuell',
    back: 'Zurück zu Karriere',
    backToTop: 'Nach oben',
    previewBadge: 'Nicht implementiert',
    previewNoteSnippet: 'Dieser Bereich ist ein gekennzeichneter Platzhalter',
    noDataSnippet: 'Aus diesem Platzhalter werden keine HR-Daten geladen',
    settingsReturnSnippet: 'HR-Einstellungen sind hier nicht verfügbar',
    demoTitle: 'HR-Übersicht',
    jobTitle: 'Stellenbeschreibungs-Editor',
    processTitle: 'HR-Prozessintelligenz',
    requirementsTitle: 'Anforderungsintelligenz',
    communicationTitle: 'HR-Kommunikationsvorlagen',
    dataWorkspaceTitle: 'HR-Datenarbeitsbereich',
    titleField: 'Stellentitel',
    requiredField: 'Erforderliche Qualifikationen',
    analyzeRequirements: 'Anforderungen analysieren',
    requirementsView: 'Anforderungen',
    technicalCategory: 'Fachliche Kompetenzen',
    processName: 'Prozessname',
    processExampleName: 'Synthetische Interviewkoordination',
    originalTitle: 'Originalprozess',
    proposalTitle: 'Verbesserungsvorschlag',
    sections: [
      {
        id: 'overview',
        label: 'HR-Übersicht',
        descriptionSnippet: 'Startpunkt: Hier ist eine Übersicht',
      },
      {
        id: 'recruiting',
        label: 'Recruiting',
        descriptionSnippet:
          'Stellen und Kandidatinnen sowie Kandidaten',
      },
      {
        id: 'processManagement',
        label: 'Prozessmanagement',
        descriptionSnippet: 'HR-Workflows und Freigabeschritte',
      },
      {
        id: 'hrIntelligence',
        label: 'HR-Intelligenz',
        descriptionSnippet: 'ohne externe HR-KI',
      },
      {
        id: 'communication',
        label: 'Kommunikation',
        descriptionSnippet: 'Nachrichten und Vorlagen',
      },
      {
        id: 'dataExchange',
        label: 'Datenaustausch',
        descriptionSnippet: 'Der HR-Datenaustausch ist nicht implementiert',
      },
      {
        id: 'settings',
        label: 'Einstellungen',
        descriptionSnippet: 'Einstellungen für den HR-Arbeitsbereich sind nicht implementiert',
      },
    ],
  },
  en: {
    navTitle: 'Section navigation',
    selectLabel: 'Switch HR section',
    quickAccessLabel: 'Quick access to HR modules',
    currentLabel: 'Current section',
    activeLabel: 'current',
    back: 'Return to Career',
    backToTop: 'Back to top',
    previewBadge: 'Not implemented',
    previewNoteSnippet: 'This section is a labeled placeholder',
    noDataSnippet: 'No HR data is loaded, stored or sent from this placeholder',
    settingsReturnSnippet: 'HR settings are unavailable here',
    demoTitle: 'HR overview',
    jobTitle: 'Job description editor',
    processTitle: 'HR process intelligence',
    requirementsTitle: 'Requirements intelligence',
    communicationTitle: 'HR communication templates',
    dataWorkspaceTitle: 'HR Data Workspace',
    titleField: 'Job title',
    requiredField: 'Required qualifications',
    analyzeRequirements: 'Analyze requirements',
    requirementsView: 'Requirements',
    technicalCategory: 'Technical competencies',
    processName: 'Process name',
    processExampleName: 'Synthetic interview coordination',
    originalTitle: 'Original process',
    proposalTitle: 'Improvement proposal',
    sections: [
      {
        id: 'overview',
        label: 'HR Overview',
        descriptionSnippet:
          'Start here: an overview of recruiting activity',
      },
      {
        id: 'recruiting',
        label: 'Recruiting',
        descriptionSnippet: 'Vacancies and candidates will be managed',
      },
      {
        id: 'processManagement',
        label: 'Process Management',
        descriptionSnippet: 'HR workflows and approval steps',
      },
      {
        id: 'hrIntelligence',
        label: 'HR Intelligence',
        descriptionSnippet: 'without any external HR AI',
      },
      {
        id: 'communication',
        label: 'Communication',
        descriptionSnippet: 'Messages and templates for applicants and colleagues',
      },
      {
        id: 'dataExchange',
        label: 'Data Exchange',
        descriptionSnippet: 'HR data exchange is not implemented',
      },
      {
        id: 'settings',
        label: 'Settings',
        descriptionSnippet: 'HR workspace settings are not implemented',
      },
    ],
  },
};

function renderHrShell(
  lang: LangCode,
  onBackToCareer?: () => void
) {
  localStorage.setItem('mj-lang', lang);
  return render(
    <LangProvider>
      <HrWorkspaceShell onBackToCareer={onBackToCareer} />
    </LangProvider>
  );
}

function getNavigation(copy: LocalizedCopy) {
  return screen.getByRole('navigation', { name: copy.navTitle });
}

function getMobileSelect(copy: LocalizedCopy) {
  return screen.getByRole('combobox', {
    name: copy.selectLabel,
  }) as HTMLSelectElement;
}

function getModuleMain() {
  return screen.getByRole('main');
}

function getModuleHeading() {
  return document.getElementById('hr-workspace-module-title') as HTMLElement;
}

function expectModuleState(copy: LocalizedCopy, section: SectionCopy) {
  const main = getModuleMain();
  const functionalIds = ['overview', 'recruiting', 'processManagement', 'hrIntelligence', 'communication', 'dataExchange'];
  for (const id of functionalIds) {
    const root = main.querySelector<HTMLElement>(`[data-hr-module="${id}"]`);
    expect(root).not.toBeNull();
    expect(root?.hidden).toBe(id !== section.id);
    expect(root?.hasAttribute('inert')).toBe(id !== section.id);
  }
  const heading = getModuleHeading();
  expect(heading).toHaveAttribute('id', 'hr-workspace-module-title');
  expect(heading).toHaveTextContent(section.label);
  if (functionalIds.includes(section.id)) {
    const root = main.querySelector<HTMLElement>(`[data-hr-module="${section.id}"]`);
    expect(root).not.toBeNull();
    expect(root).toBeVisible();
    expect(root).not.toHaveAttribute('inert');
    const functionalTitle = section.id === 'overview' ? copy.demoTitle : section.id === 'recruiting' ? copy.jobTitle : section.id === 'processManagement' ? copy.processTitle : section.id === 'communication' ? copy.communicationTitle : section.id === 'dataExchange' ? copy.dataWorkspaceTitle : copy.requirementsTitle;
    expect(root).toHaveTextContent(functionalTitle);
    expect(main).not.toHaveTextContent(copy.previewNoteSnippet);
    expect(main.querySelector('[data-hr-module-placeholder]')).toBeNull();
    return;
  }
  const placeholder = main.querySelector<HTMLElement>(`[data-hr-module-placeholder="${section.id}"]`);
  expect(placeholder).not.toBeNull();
  expect(placeholder).toHaveAttribute('data-hr-module-placeholder-status', 'notImplemented');
  expect(placeholder?.querySelectorAll('button, input, select, textarea')).toHaveLength(0);
  expect(main).toHaveTextContent(section.descriptionSnippet);
  expect(main).toHaveTextContent(copy.previewBadge);
  expect(main).toHaveTextContent(copy.previewNoteSnippet);
  expect(main).toHaveTextContent(copy.noDataSnippet);
  if (section.id === 'settings') {
    expect(main).toHaveTextContent(copy.settingsReturnSnippet);
  } else {
    expect(main).not.toHaveTextContent(copy.settingsReturnSnippet);
  }
}

function expectActiveSection(
  copy: LocalizedCopy,
  nav: HTMLElement,
  select: HTMLSelectElement,
  activeId: string
) {
  const active = copy.sections.find((section) => section.id === activeId);
  expect(active).toBeDefined();
  if (!active) return;

  expect(nav.querySelectorAll('[aria-current="page"]')).toHaveLength(1);

  for (const section of copy.sections) {
    const button = within(nav).getByRole('button', { name: section.label });
    const isActive = section.id === activeId;
    expect(button.getAttribute('aria-current')).toBe(
      isActive ? 'page' : null
    );
    const item = button.closest('li');
    expect(item).not.toBeNull();
    expect(item!.classList.contains('aurora-sidebar-active')).toBe(isActive);
    const marker = button.querySelector(
      '.ui-dashboard-navigation__active-marker'
    );
    if (isActive) {
      expect(marker).not.toBeNull();
      expect(marker).toHaveAttribute('aria-hidden', 'true');
      expect(marker).toHaveTextContent('✓');
    } else {
      expect(marker).toBeNull();
    }
  }

  const backButton = within(nav).getByRole('button', { name: copy.back });
  expect(backButton.getAttribute('aria-current')).toBeNull();
  expect(select).toHaveValue(activeId);

  const options = within(select).getAllByRole(
    'option'
  ) as HTMLOptionElement[];
  const activeOption = options.find((option) => option.value === activeId);
  expect(activeOption).toBeDefined();
  expect(activeOption!.textContent).toContain(active.label);
  expect(activeOption!.textContent).toContain(copy.activeLabel);

  const current = document.getElementById('hr-dashboard-section-current');
  expect(current).not.toBeNull();
  expect(current!.textContent).toContain(copy.currentLabel);
  expect(current!.textContent).toContain(active.label);
}

type ModeHandler = (mode: WorkspaceMode) => void;

interface ControlledHrDashboardProps {
  onModeChange: (mode: WorkspaceMode) => void;
}

function ControlledHrDashboard({ onModeChange }: ControlledHrDashboardProps) {
  const [mode, setMode] = useState<WorkspaceMode>('HR');
  return (
    <DashboardV2
      user={DEMO_USER}
      isDemo
      workspaceMode={mode}
      onWorkspaceModeChange={(next) => {
        onModeChange(next);
        setMode(next);
      }}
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
  );
}

beforeEach(() => {
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, '', '/');
});

describe.each(['de', 'en'] as const)(
  'HrWorkspaceShell navigation (%s)',
  (lang) => {
    const copy = COPY[lang];

    beforeEach(() => {
      localStorage.setItem('mj-lang', lang);
    });

    it('exposes all seven modules plus Return to Career in desktop nav and mobile select', () => {
      renderHrShell(lang);
      const nav = getNavigation(copy);
      const select = getMobileSelect(copy);

      const buttons = within(nav).getAllByRole('button');
      expect(buttons).toHaveLength(8);
      const expectedLabels = [
        ...copy.sections.map((section) => section.label),
        copy.back,
      ];
      expect(
        buttons.map((button) =>
          button.textContent?.replace('✓', '').trim()
        )
      ).toEqual(expectedLabels);
      for (const label of expectedLabels) {
        expect(
          within(nav).getByRole('button', { name: label })
        ).toBeEnabled();
      }

      const options = within(select).getAllByRole(
        'option'
      ) as HTMLOptionElement[];
      expect(options).toHaveLength(8);
      expect(options.map((option) => option.value)).toEqual([
        ...copy.sections.map((section) => section.id),
        'back-to-career',
      ]);
      expectedLabels.forEach((label, index) => {
        expect(options[index].textContent).toContain(label);
        expect(options[index].disabled).toBe(false);
      });

      expect(select).toHaveAccessibleName(copy.selectLabel);
      expect(select.id).toBe('hr-dashboard-section-select');
      const label = document.querySelector<HTMLLabelElement>(
        `label[for="${select.id}"]`
      );
      expect(label).not.toBeNull();
      expect(label).toHaveTextContent(copy.selectLabel);
    });

    it('provides grouped direct access to all functional panels and focuses the selected panel', () => {
      renderHrShell(lang);
      const quickNav = screen.getByRole('navigation', { name: copy.quickAccessLabel });
      const destinations = Array.from(
        quickNav.querySelectorAll<HTMLButtonElement>('[data-hr-quick-target]'),
      );
      expect(destinations.map((button) => button.dataset.hrQuickTarget)).toEqual([
        'jobDescription', 'newWork', 'requirements', 'interview', 'processDefinition',
        'processRedundancy', 'approvalWorkflow', 'deadlineIntelligence', 'bureaucracyDashboard', 'communication',
      ]);
      expect(quickNav.querySelectorAll('[data-hr-quick-group]')).toHaveLength(4);

      fireEvent.click(quickNav.querySelector('[data-hr-quick-target="requirements"]')!);
      expect(document.querySelector('[data-hr-module="hrIntelligence"]')).toBeVisible();
      expect(document.activeElement).toHaveAttribute('id', 'hr-requirements-title');

      fireEvent.click(document.querySelector('[data-hr-requirements-view="interview"]')!);
      fireEvent.click(document.querySelector('[data-hr-requirements-open-interview]')!);
      expect(document.querySelector('[data-hr-panel-disclosure="interview"]')).toHaveAttribute('open');
      expect(document.activeElement).toHaveAttribute('id', 'hr-interview-title');

      fireEvent.click(quickNav.querySelector('[data-hr-quick-target="interview"]')!);
      expect(document.querySelector('[data-hr-panel-disclosure="interview"]')).toHaveAttribute('open');
      expect(document.activeElement).toHaveAttribute('id', 'hr-interview-title');

      fireEvent.click(quickNav.querySelector('[data-hr-quick-target="newWork"]')!);
      expect(document.querySelector('[data-hr-panel-disclosure="newWork"]')).toHaveAttribute('open');
      expect(document.activeElement).toHaveAttribute('id', 'hr-work-intelligence-title');

      fireEvent.click(quickNav.querySelector('[data-hr-quick-target="bureaucracyDashboard"]')!);
      expect(document.querySelector('[data-hr-module="processManagement"]')).toBeVisible();
      expect(document.activeElement).toHaveAttribute('id', 'hr03-bureaucracy-dashboard-title');
      expect(quickNav.querySelector('[data-hr-quick-target="bureaucracyDashboard"]')).toHaveAttribute('aria-current', 'page');
    });

    it('defaults to HR Overview with localized empty state and active indicators', () => {
      renderHrShell(lang);
      const nav = getNavigation(copy);
      const select = getMobileSelect(copy);
      const overview = copy.sections[0];
      expect(overview.id).toBe('overview');

      const main = getModuleMain();
      expect(main).toHaveAccessibleName(overview.label);
      expectModuleState(copy, overview);
      expectActiveSection(copy, nav, select, 'overview');
      expect(document.body.textContent).not.toMatch(/workspace\./);
    });

    it('opens the read-only HR Data Workspace with real category and record selection', async () => {
      renderHrShell(lang);
      const nav = getNavigation(copy);
      const dataExchange = copy.sections.find((section) => section.id === 'dataExchange');
      expect(dataExchange).toBeDefined();
      if (!dataExchange) return;
      fireEvent.click(within(nav).getByRole('button', { name: dataExchange.label }));
      expectModuleState(copy, dataExchange);
      const workspace = screen.getByRole('region', { name: copy.dataWorkspaceTitle });
      const topics = [...workspace.querySelectorAll<HTMLButtonElement>('[data-hr-data-category]')];
      expect(topics).toHaveLength(9);
      expect(workspace).toHaveTextContent(copy.dataWorkspaceTitle);
      expect(workspace).toHaveTextContent(lang === 'de' ? 'Exportvorschau' : 'Export preview');

      const jobTopic = workspace.querySelector<HTMLButtonElement>('[data-hr-data-category="HR-JOB"]');
      expect(jobTopic).not.toBeNull();
      expect(jobTopic).toHaveAttribute('data-hr-data-available-count', '0');
      fireEvent.click(jobTopic!);
      expect(workspace.querySelector('[data-hr-data-empty-category="HR-JOB"]')).toBeInTheDocument();
      expect(workspace).toHaveTextContent(lang === 'de' ? 'erzeugt keine Beispieldatensätze' : 'does not create sample records');

      const processTopic = workspace.querySelector<HTMLButtonElement>('[data-hr-data-category="HR-PROC"]');
      expect(processTopic).not.toBeNull();
      await waitFor(() => expect(processTopic).toHaveAttribute('data-hr-data-available-count', '2'));
      fireEvent.click(processTopic!);
      const processDataset = workspace.querySelector<HTMLElement>('[data-hr-dataset="hr-process-original"]');
      expect(processDataset).not.toBeNull();
      fireEvent.click(processDataset!.querySelector('input[type="checkbox"]')!);
      expect(workspace.querySelector('[data-hr-data-preview-dataset="hr-process-original"]')).toBeInTheDocument();
      const fieldCheckboxes = [...workspace.querySelectorAll<HTMLInputElement>('.hr-data-workspace__fields input[type="checkbox"]')];
      expect(fieldCheckboxes).toHaveLength(4);
      expect(fieldCheckboxes.every((checkbox) => !checkbox.checked)).toBe(true);
      fireEvent.click(fieldCheckboxes[0]);
      expect(workspace.querySelector('[data-hr-data-preview-dataset="hr-process-original"] dl dt')).toHaveTextContent(lang === 'de' ? 'Quelle' : 'Source');
      fireEvent.click(fieldCheckboxes[0]);
      expect(workspace.querySelector('[data-hr-data-preview-dataset="hr-process-original"]')).toHaveTextContent(lang === 'de' ? 'Für jedes ausgewählte Dataset mindestens ein Feld auswählen' : 'Select fields for every selected dataset');
      const processTopicAgain = workspace.querySelector<HTMLButtonElement>('[data-hr-data-category="HR-PROC"]');
      expect(processTopicAgain).not.toBeNull();
      fireEvent.click(processTopicAgain!);
      expect(workspace.querySelector('[data-hr-data-preview-dataset="hr-process-original"]')).not.toBeInTheDocument();

      fireEvent.click(within(workspace).getByRole('button', { name: lang === 'de' ? 'Auswahl zurücksetzen' : 'Clear selection' }));
      expect(workspace.querySelector('[data-hr-data-selection-empty]')).toBeInTheDocument();
    });

    it('clears selection for reset HR source datasets', async () => {
      renderHrShell(lang);
      const nav = getNavigation(copy);
      const dataExchange = copy.sections.find((section) => section.id === 'dataExchange');
      const processManagement = copy.sections.find((section) => section.id === 'processManagement');
      expect(dataExchange).toBeDefined();
      expect(processManagement).toBeDefined();
      if (!dataExchange || !processManagement) return;

      fireEvent.click(within(nav).getByRole('button', { name: dataExchange.label }));
      const workspace = screen.getByRole('region', { name: copy.dataWorkspaceTitle });
      const processTopic = workspace.querySelector<HTMLButtonElement>('[data-hr-data-category="HR-PROC"]');
      expect(processTopic).not.toBeNull();
      await waitFor(() => expect(processTopic).toHaveAttribute('data-hr-data-available-count', '2'));
      fireEvent.click(processTopic!);
      const sourceDataset = workspace.querySelector<HTMLElement>('[data-hr-dataset="hr-process-original"]');
      expect(sourceDataset).not.toBeNull();
      fireEvent.click(sourceDataset!.querySelector('input[type="checkbox"]')!);
      expect(workspace.querySelector('[data-hr-data-preview-dataset="hr-process-original"]')).toBeInTheDocument();

      fireEvent.click(within(nav).getByRole('button', { name: processManagement.label }));
      fireEvent.click(document.querySelector('[data-hr-process-reset]')!);
      fireEvent.click(within(nav).getByRole('button', { name: dataExchange.label }));

      expect(workspace.querySelector('[data-hr-data-preview-dataset="hr-process-original"]')).not.toBeInTheDocument();
      expect(workspace.querySelector('[data-hr-data-selection-empty]')).toBeInTheDocument();
    });

    it('clears the interview dataset selection when its agenda is restored', async () => {
      renderHrShell(lang);
      const nav = getNavigation(copy);
      const dataExchange = copy.sections.find((section) => section.id === 'dataExchange');
      const hrIntelligence = copy.sections.find((section) => section.id === 'hrIntelligence');
      expect(dataExchange).toBeDefined();
      expect(hrIntelligence).toBeDefined();
      if (!dataExchange || !hrIntelligence) return;

      fireEvent.click(within(nav).getByRole('button', { name: dataExchange.label }));
      const workspace = screen.getByRole('region', { name: copy.dataWorkspaceTitle });
      const interviewTopic = workspace.querySelector<HTMLButtonElement>('[data-hr-data-category="HR-INT"]');
      expect(interviewTopic).not.toBeNull();
      await waitFor(() => expect(interviewTopic).toHaveAttribute('data-hr-data-available-count', '1'));
      fireEvent.click(interviewTopic!);
      const interviewDataset = workspace.querySelector<HTMLElement>('[data-hr-dataset="hr-interview-current"]');
      expect(interviewDataset).not.toBeNull();
      fireEvent.click(interviewDataset!.querySelector('input[type="checkbox"]')!);

      fireEvent.click(within(nav).getByRole('button', { name: hrIntelligence.label }));
      const interviewDisclosure = document.querySelector<HTMLDetailsElement>('[data-hr-panel-disclosure="interview"]');
      expect(interviewDisclosure).not.toBeNull();
      if (!interviewDisclosure?.open) fireEvent.click(interviewDisclosure!.querySelector('summary')!);
      fireEvent.click(document.querySelector('[data-hr-interview-agenda-reset]')!);
      fireEvent.click(within(nav).getByRole('button', { name: dataExchange.label }));

      expect(workspace.querySelector('[data-hr-data-preview-dataset="hr-interview-current"]')).not.toBeInTheDocument();
      expect(workspace.querySelector('[data-hr-data-selection-empty]')).toBeInTheDocument();
    });

    it('clears only a reset communication template from the Data Workspace selection', async () => {
      renderHrShell(lang);
      const nav = getNavigation(copy);
      const dataExchange = copy.sections.find((section) => section.id === 'dataExchange');
      const communication = copy.sections.find((section) => section.id === 'communication');
      expect(dataExchange).toBeDefined();
      expect(communication).toBeDefined();
      if (!dataExchange || !communication) return;

      fireEvent.click(within(nav).getByRole('button', { name: dataExchange.label }));
      const workspace = screen.getByRole('region', { name: copy.dataWorkspaceTitle });
      const communicationTopic = workspace.querySelector<HTMLButtonElement>('[data-hr-data-category="HR-COM"]');
      expect(communicationTopic).not.toBeNull();
      await waitFor(() => expect(communicationTopic).toHaveAttribute('data-hr-data-available-count', '7'));
      fireEvent.click(communicationTopic!);
      const communicationDataset = workspace.querySelector<HTMLElement>('[data-hr-dataset="hr-communication-applicationAcknowledgement"]');
      expect(communicationDataset).not.toBeNull();
      fireEvent.click(communicationDataset!.querySelector('input[type="checkbox"]')!);

      fireEvent.click(within(nav).getByRole('button', { name: communication.label }));
      fireEvent.click(document.querySelector('[data-hr-communication-reset]')!);
      fireEvent.click(within(nav).getByRole('button', { name: dataExchange.label }));

      expect(workspace.querySelector('[data-hr-data-preview-dataset="hr-communication-applicationAcknowledgement"]')).not.toBeInTheDocument();
      expect(workspace.querySelector('[data-hr-data-selection-empty]')).toBeInTheDocument();
    });

    it('offers accessible compact and wide layout radios without persisting the choice', () => {
      renderHrShell(lang);
      const layoutLabel = lang === 'de' ? 'HR-Workspace-Layout' : 'HR workspace layout';
      const compactLabel = lang === 'de' ? 'Kompakt' : 'Compact';
      const wideLabel = lang === 'de' ? 'Breit' : 'Wide';
      const group = screen.getByRole('group', { name: layoutLabel });
      const compact = within(group).getByRole('radio', { name: compactLabel });
      const wide = within(group).getByRole('radio', { name: wideLabel });
      const shell = document.querySelector('.hr-workspace-shell');
      const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
      storageSpy.mockClear();

      expect(compact).toBeChecked();
      expect(wide).not.toBeChecked();
      expect(shell).toHaveAttribute('data-hr-layout', 'compact');

      fireEvent.click(wide);
      expect(wide).toBeChecked();
      expect(shell).toHaveAttribute('data-hr-layout', 'wide');
      expect(storageSpy).not.toHaveBeenCalled();
      storageSpy.mockRestore();
    });

    it('switches through every module from the desktop navigation and clears the previous active state', () => {
      renderHrShell(lang);
      const nav = getNavigation(copy);
      const select = getMobileSelect(copy);

      for (const section of copy.sections) {
        fireEvent.click(
          within(nav).getByRole('button', { name: section.label })
        );
        expectModuleState(copy, section);
        expectActiveSection(copy, nav, select, section.id);
        expect(window.location.pathname).toBe('/');
        expect(window.location.search).toBe('');
      }

      const overview = copy.sections[0];
      fireEvent.click(
        within(nav).getByRole('button', { name: overview.label })
      );
      expectModuleState(copy, overview);
      expectActiveSection(copy, nav, select, overview.id);
    });

    it('switches through every module from the mobile select and synchronizes the desktop active state', () => {
      renderHrShell(lang);
      const nav = getNavigation(copy);
      const select = getMobileSelect(copy);

      for (const section of copy.sections) {
        fireEvent.change(select, { target: { value: section.id } });
        expectModuleState(copy, section);
        expectActiveSection(copy, nav, select, section.id);
      }
    });

    it('shares the local job draft with requirements analysis and preserves it when modules are revisited', () => {
      const fetchSpy = vi.fn();
      const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
      vi.stubGlobal('fetch', fetchSpy);
      renderHrShell(lang);
      storageSpy.mockClear();
      const nav = getNavigation(copy);
      fireEvent.click(within(nav).getByRole('button', { name: copy.sections.find((item) => item.id === 'recruiting')!.label }));
      const jobTitle = screen.getByLabelText(copy.titleField);
      fireEvent.change(jobTitle, { target: { value: 'Synthetic data analyst' } });
      fireEvent.change(screen.getByLabelText(copy.requiredField), {
        target: { value: 'Python\n5 years experience\nBachelor degree' },
      });

      fireEvent.click(within(nav).getByRole('button', { name: copy.sections.find((item) => item.id === 'hrIntelligence')!.label }));
      fireEvent.click(screen.getByRole('tab', { name: copy.requirementsView }));
      fireEvent.click(screen.getByRole('button', { name: copy.analyzeRequirements }));
      expect(screen.getByDisplayValue('Python')).toBeInTheDocument();
      expect(screen.getAllByRole('option', { name: copy.technicalCategory }).some((option) => (option as HTMLOptionElement).selected)).toBe(true);

      fireEvent.click(within(nav).getByRole('button', { name: copy.sections.find((item) => item.id === 'recruiting')!.label }));
      expect(screen.getByLabelText(copy.titleField)).toHaveValue('Synthetic data analyst');
      expect(screen.getByLabelText(copy.requiredField)).toHaveValue('Python\n5 years experience\nBachelor degree');
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(storageSpy).not.toHaveBeenCalled();
      storageSpy.mockRestore();
      fetchSpy.mockRestore();
    });

    it('shows functional HR process controls instead of the previous process placeholder', () => {
      renderHrShell(lang);
      const nav = getNavigation(copy);
      fireEvent.click(within(nav).getByRole('button', { name: copy.sections.find((item) => item.id === 'processManagement')!.label }));
      expect(screen.getByRole('heading', { name: copy.processTitle })).toBeVisible();
      expect(screen.getAllByLabelText(copy.processName)[0]).toHaveValue(copy.processExampleName);
      expect(screen.getByRole('heading', { name: copy.sections.find((item) => item.id === 'processManagement')!.label })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: copy.originalTitle })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: copy.proposalTitle })).toBeInTheDocument();
    });

    it('invokes onBackToCareer from the single desktop Return to Career button without changing the active module', () => {
      const onBackToCareer = vi.fn();
      renderHrShell(lang, onBackToCareer);
      const nav = getNavigation(copy);
      const select = getMobileSelect(copy);
      const recruiting = copy.sections[1];

      fireEvent.click(
        within(nav).getByRole('button', { name: recruiting.label })
      );
      expectActiveSection(copy, nav, select, recruiting.id);

      const backButtons = screen.getAllByRole('button', { name: copy.back });
      expect(backButtons).toHaveLength(1);
      const backButton = backButtons[0];
      expect(backButton.tagName).toBe('BUTTON');
      expect(backButton).toHaveAttribute('type', 'button');
      expect(backButton).toBeEnabled();

      fireEvent.click(backButton);
      expect(onBackToCareer).toHaveBeenCalledTimes(1);
      expect(onBackToCareer).toHaveBeenCalledWith();
      expectModuleState(copy, recruiting);
      expectActiveSection(copy, nav, select, recruiting.id);
    });

    it('invokes onBackToCareer from the mobile Return to Career option and keeps the active module', () => {
      const onBackToCareer = vi.fn();
      renderHrShell(lang, onBackToCareer);
      const nav = getNavigation(copy);
      const select = getMobileSelect(copy);
      const settings = copy.sections.find(
        (section) => section.id === 'settings'
      )!;

      fireEvent.change(select, { target: { value: settings.id } });
      expectActiveSection(copy, nav, select, settings.id);

      const backOption = within(select).getByRole('option', {
        name: copy.back,
      }) as HTMLOptionElement;
      expect(backOption.value).toBe('back-to-career');

      fireEvent.change(select, { target: { value: 'back-to-career' } });
      expect(onBackToCareer).toHaveBeenCalledTimes(1);
      expect(onBackToCareer).toHaveBeenCalledWith();
      expectModuleState(copy, settings);
      expectActiveSection(copy, nav, select, settings.id);
    });

    it('renders enabled native focusable controls and one unambiguous Return to Career button', () => {
      renderHrShell(lang);
      const nav = getNavigation(copy);
      const select = getMobileSelect(copy);
      const buttons = within(nav).getAllByRole('button');
      expect(buttons).toHaveLength(8);

      for (const button of buttons) {
        expect(button.tagName).toBe('BUTTON');
        expect(button).toHaveAttribute('type', 'button');
        expect(button).toBeEnabled();
        expect(button).not.toHaveAttribute('aria-disabled');
        expect(button.tabIndex).toBeGreaterThanOrEqual(0);
        button.focus();
        expect(button).toHaveFocus();
      }

      expect(select.tagName).toBe('SELECT');
      expect(select).toBeEnabled();
      expect(select.tabIndex).toBeGreaterThanOrEqual(0);
      select.focus();
      expect(select).toHaveFocus();

      const options = within(select).getAllByRole('option');
      expect(options).toHaveLength(8);
      for (const option of options) {
        expect(option).not.toBeDisabled();
      }

      expect(screen.getAllByRole('button', { name: copy.back })).toHaveLength(
        1
      );
      expect(screen.getAllByRole('option', { name: copy.back })).toHaveLength(
        1
      );
      expect(
        within(nav).getAllByRole('button', { name: copy.back })
      ).toHaveLength(1);
    });
  }
);

describe('HR workspace localization and non-persistence', () => {
  it('localizes navigation and empty states in German and English without raw i18n keys', () => {
    localStorage.setItem('mj-lang', 'de');
    render(
      <LangProvider>
        <HrWorkspaceShell />
      </LangProvider>
    );
    const deNav = screen.getByRole('navigation', {
      name: COPY.de.navTitle,
    });
    const deLabels = within(deNav)
      .getAllByRole('button')
      .map((button) => button.textContent?.replace('✓', '').trim());
    const deText = document.body.textContent ?? '';
    expect(deLabels).toEqual([
      ...COPY.de.sections.map((section) => section.label),
      COPY.de.back,
    ]);
    expect(deText).not.toMatch(/workspace\./);
    expect(deText).toContain(COPY.de.sections[2].label);
    expect(deText).not.toContain(COPY.en.sections[2].label);
    cleanup();

    localStorage.setItem('mj-lang', 'en');
    render(
      <LangProvider>
        <HrWorkspaceShell />
      </LangProvider>
    );
    const enNav = screen.getByRole('navigation', {
      name: COPY.en.navTitle,
    });
    const enLabels = within(enNav)
      .getAllByRole('button')
      .map((button) => button.textContent?.replace('✓', '').trim());
    const enText = document.body.textContent ?? '';
    expect(enLabels).toEqual([
      ...COPY.en.sections.map((section) => section.label),
      COPY.en.back,
    ]);
    expect(enText).not.toMatch(/workspace\./);
    expect(enLabels).not.toEqual(deLabels);
    expect(enText).not.toContain(COPY.de.back);
    expect(enText).not.toContain(COPY.de.navTitle);
    expect(deText).not.toContain(COPY.en.back);
    expect(deText).not.toContain(COPY.en.navTitle);
  });

  it.each(['de', 'en'] as const)('provides an accessible HR Back-to-Top link without changing the route (%s)', (lang) => {
    const copy = COPY[lang];
    renderHrShell(lang);
    const backToTop = screen.getByRole('link', { name: copy.backToTop });
    expect(backToTop).toHaveAttribute('href', '#hr-workspace-shell-title');
    expect(backToTop).toHaveAttribute('data-hr-back-to-top');
  });

  it('does not call fetch or write browser storage during HR navigation and Return to Career actions', () => {
    const fetchSpy = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({}),
    }));
    vi.stubGlobal('fetch', fetchSpy);
    localStorage.setItem('mj-lang', 'de');
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem');
    const clear = vi.spyOn(Storage.prototype, 'clear');
    const cookieSet = vi.spyOn(Document.prototype, 'cookie', 'set');
    const onBackToCareer = vi.fn();

    render(
      <LangProvider>
        <HrWorkspaceShell onBackToCareer={onBackToCareer} />
      </LangProvider>
    );
    setItem.mockClear();
    removeItem.mockClear();
    clear.mockClear();
    cookieSet.mockClear();

    const nav = getNavigation(COPY.de);
    const select = getMobileSelect(COPY.de);
    fireEvent.click(
      within(nav).getByRole('button', {
        name: COPY.de.sections[1].label,
      })
    );
    fireEvent.change(select, { target: { value: 'settings' } });
    fireEvent.change(select, { target: { value: 'back-to-career' } });
    fireEvent.click(
      within(nav).getByRole('button', { name: COPY.de.back })
    );

    expect(onBackToCareer).toHaveBeenCalledTimes(2);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(removeItem).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
    expect(cookieSet).not.toHaveBeenCalled();
    expect(Object.keys(localStorage)).toEqual(['mj-lang']);
    expect(sessionStorage.length).toBe(0);
  });
});

describe('DashboardV2 HR navigation integration', () => {
  beforeEach(() => {
    localStorage.setItem('mj-lang', 'de');
    window.history.replaceState({}, '', '/profil?tab=applications');
  });

  it('returns from HR to the preserved Career applications tab without fetch', () => {
    const fetchSpy = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({}),
    }));
    vi.stubGlobal('fetch', fetchSpy);
    const onModeChange = vi.fn<ModeHandler>();

    render(
      <LangProvider>
        <ControlledHrDashboard onModeChange={onModeChange} />
      </LangProvider>
    );

    expect(
      screen.getByRole('heading', { name: 'Personalwesen (HR)' })
    ).toBeInTheDocument();
    expect(screen.getByText('Applications-Sentinel')).not.toBeVisible();
    expect(
      screen.queryByRole('region', { name: 'Karriere-Bewerbungen' })
    ).toBeNull();

    const nav = getNavigation(COPY.de);
    fireEvent.click(
      within(nav).getByRole('button', { name: 'Prozessmanagement' })
    );
    expect(getModuleHeading()).toHaveTextContent('Prozessmanagement');
    expect(window.location.pathname).toBe('/profil');
    expect(window.location.search).toBe('?tab=applications');

    fireEvent.click(
      within(nav).getByRole('button', { name: COPY.de.back })
    );
    expect(onModeChange).toHaveBeenCalledTimes(1);
    expect(onModeChange).toHaveBeenCalledWith('CAREER');

    const careerApplications = screen.getByRole('region', {
      name: 'Karriere-Bewerbungen',
    });
    expect(careerApplications).toHaveTextContent('Applications-Sentinel');
    expect(
      screen.queryByRole('heading', { name: 'Personalwesen (HR)' })
    ).toBeNull();

    const careerNav = screen.getByRole('navigation', { name: 'Navigieren' });
    expect(
      within(careerNav).getByRole('button', { name: 'Bewerbungen' })
    ).toHaveAttribute('aria-current', 'page');
    expect(window.location.search).toBe('?tab=applications');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns to the preserved Career settings tab from the mobile Return to Career option without fetch', () => {
    window.history.replaceState({}, '', '/profil?tab=settings');
    const fetchSpy = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({}),
    }));
    vi.stubGlobal('fetch', fetchSpy);
    const onModeChange = vi.fn<ModeHandler>();

    render(
      <LangProvider>
        <ControlledHrDashboard onModeChange={onModeChange} />
      </LangProvider>
    );

    const select = screen.getByRole('combobox') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'settings' } });
    expect(getModuleHeading()).toHaveTextContent('Einstellungen');
    expect(getModuleMain()).toHaveTextContent(
      COPY.de.settingsReturnSnippet
    );
    expect(
      screen.queryByRole('heading', { name: 'Mein Konto' })
    ).toBeNull();

    fireEvent.change(select, { target: { value: 'back-to-career' } });
    expect(onModeChange).toHaveBeenCalledTimes(1);
    expect(onModeChange).toHaveBeenCalledWith('CAREER');

    expect(
      screen.getByRole('heading', { name: 'Mein Konto' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: 'Datenschutz & Datenspeicherung',
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Karriere/i })).toBeChecked();
    expect(
      screen.getByRole('radio', { name: /Personalwesen \(HR\)/ })
    ).not.toBeChecked();
    expect(
      screen.queryByRole('heading', { name: 'Personalwesen (HR)' })
    ).toBeNull();
    expect(window.location.search).toBe('?tab=settings');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
