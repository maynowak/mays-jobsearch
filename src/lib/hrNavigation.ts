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

/** Id des Navigations-Eintrags „Zurück zu Karriere" (Aktion, kein Modul). */
export const HR_BACK_TO_CAREER_ITEM_ID = 'back-to-career';

/** Unbekannte/unschädliche Ids fallen sicher auf die Standard-Sektion zurück. */
export function resolveHrNavigationSection(id: string): HrNavigationSection {
  return (
    HR_NAVIGATION_SECTIONS.find((section) => section.id === id) ??
    HR_DEFAULT_NAVIGATION_SECTION
  );
}
