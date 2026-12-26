// JM-HR-WORKSPACE-NAVIGATION-01: Lokales Navigationsmodell des HR-Shells.
// Reine UI-Daten (in-memory) — keine Persistenz, keine API, keine Rolle,
// keine Berechtigung. Die Labels und Modulbeschreibungen werden über die
// bestehende DE/EN-i18n (workspace.hr.*) aufgelöst; dieser Modellteil hält
// nur die Struktur, damit Shell und Tests ohne Sprachlogik auskommen.

export type HrNavigationSectionId =
  | 'overview'
  | 'recruiting'
  | 'processManagement'
  | 'hrIntelligence'
  | 'communication'
  | 'dataExchange'
  | 'settings';

export interface HrNavigationSection {
  id: HrNavigationSectionId;
  /** i18n-Schlüssel für den Navigations- und Modultitel. */
  labelKey: string;
  /** i18n-Schlüssel für den geplanten Modulinhalt (Empty State). */
  descriptionKey: string;
}

/** Direct panel navigation targets hosted inside their existing parent modules. */
export interface HrQuickNavigationDestination {
  id: string;
  labelKey: string;
  sectionId: HrNavigationSectionId;
  targetId: string;
}

export interface HrQuickNavigationGroup {
  id: string;
  labelKey: string;
  destinations: readonly HrQuickNavigationDestination[];
}

export const HR_DEFAULT_NAVIGATION_SECTION: HrNavigationSection = {
  id: 'overview',
  labelKey: 'workspace.hr.nav.overview',
  descriptionKey: 'workspace.hr.module.overview',
};

/**
 * Reihenfolge der HR-Navigations-Einträge. „Zurück zu Karriere" ist kein
 * Modul und steht deshalb nicht in dieser Liste — der Eintrag wird von der
 * Shell mit HR_BACK_TO_CAREER_ITEM_ID angehängt und löst onBackToCareer aus.
 */
export const HR_NAVIGATION_SECTIONS: readonly HrNavigationSection[] = [
  HR_DEFAULT_NAVIGATION_SECTION,
  {
    id: 'recruiting',
    labelKey: 'workspace.hr.nav.recruiting',
    descriptionKey: 'workspace.hr.module.recruiting',
  },
  {
    id: 'processManagement',
    labelKey: 'workspace.hr.nav.processManagement',
    descriptionKey: 'workspace.hr.module.processManagement',
  },
  {
    id: 'hrIntelligence',
    labelKey: 'workspace.hr.nav.hrIntelligence',
    descriptionKey: 'workspace.hr.module.hrIntelligence',
  },
  {
    id: 'communication',
    labelKey: 'workspace.hr.nav.communication',
    descriptionKey: 'workspace.hr.module.communication',
  },
  {
    id: 'dataExchange',
    labelKey: 'workspace.hr.nav.dataExchange',
    descriptionKey: 'workspace.hr.module.dataExchange',
  },
  {
    id: 'settings',
    labelKey: 'workspace.hr.nav.settings',
    descriptionKey: 'workspace.hr.module.settings',
  },
];

/** Compact links to functional panels inside the existing parent sections. */
export const HR_QUICK_NAVIGATION_GROUPS: readonly HrQuickNavigationGroup[] = [
  {
    id: 'recruiting',
    labelKey: 'workspace.hr.nav.recruiting',
    destinations: [
      { id: 'jobDescription', labelKey: 'hrAlpha.job.title', sectionId: 'recruiting', targetId: 'hr-job-workspace-title' },
      { id: 'newWork', labelKey: 'hrAlpha.work.title', sectionId: 'recruiting', targetId: 'hr-work-intelligence-title' },
    ],
  },
  {
    id: 'intelligence',
    labelKey: 'workspace.hr.nav.hrIntelligence',
    destinations: [
      { id: 'requirements', labelKey: 'hrAlpha.requirements.title', sectionId: 'hrIntelligence', targetId: 'hr-requirements-title' },
      { id: 'interview', labelKey: 'hrAlpha.interview.title', sectionId: 'hrIntelligence', targetId: 'hr-interview-title' },
    ],
  },
  {
    id: 'process',
    labelKey: 'workspace.hr.nav.processManagement',
    destinations: [
      { id: 'processDefinition', labelKey: 'hrAlpha.process.heading', sectionId: 'processManagement', targetId: 'hr-process-title' },
      { id: 'processRedundancy', labelKey: 'hrAlpha.redundancy.heading', sectionId: 'processManagement', targetId: 'hr03-process-redundancy' },
      { id: 'approvalWorkflow', labelKey: 'hrAlpha.approval.heading', sectionId: 'processManagement', targetId: 'hr03-approval-workflow' },
      { id: 'deadlineIntelligence', labelKey: 'hrAlpha.deadline.heading', sectionId: 'processManagement', targetId: 'hr03-deadline-workspace' },
      { id: 'bureaucracyDashboard', labelKey: 'hr03.dashboard.heading', sectionId: 'processManagement', targetId: 'hr03-bureaucracy-dashboard-title' },
    ],
  },
  {
    id: 'communication',
    labelKey: 'workspace.hr.nav.communication',
    destinations: [
      { id: 'communication', labelKey: 'hrAlpha.communication.heading', sectionId: 'communication', targetId: 'hr-communication-title' },
    ],
  },
];

/** Id des Navigations-Eintrags „Zurück zu Karriere" (Aktion, kein Modul). */
export const HR_BACK_TO_CAREER_ITEM_ID = 'back-to-career';

/** Unbekannte/unschädliche Ids fallen sicher auf die Standard-Sektion zurück. */
export function resolveHrNavigationSection(id: string): HrNavigationSection {
  return (
    HR_NAVIGATION_SECTIONS.find((section) => section.id === id) ??
    HR_DEFAULT_NAVIGATION_SECTION
  );
}
