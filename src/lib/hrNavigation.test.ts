import { describe, expect, it } from 'vitest';
import {
  HR_BACK_TO_CAREER_ITEM_ID,
  HR_DEFAULT_NAVIGATION_SECTION,
  HR_NAVIGATION_SECTIONS,
  resolveHrNavigationSection,
} from './hrNavigation';

// JM-HR-WORKSPACE-NAVIGATION-01: deterministisches Navigationsmodell des
// HR-Shells. Reine UI-Daten, keine Persistenz, kein Netzwerk, keine Rollen.

const REQUIRED_SECTION_IDS = [
  'overview',
  'recruiting',
  'processManagement',
  'hrIntelligence',
  'communication',
  'dataExchange',
  'settings',
] as const;

describe('JM-HR-WORKSPACE-NAVIGATION-01: HR navigation model', () => {
  it('exposes the seven required modules in the exact required order with unique ids and i18n keys', () => {
    expect(HR_NAVIGATION_SECTIONS.map((section) => section.id)).toEqual(
      REQUIRED_SECTION_IDS
    );
    expect(HR_NAVIGATION_SECTIONS).toHaveLength(7);

    const ids = HR_NAVIGATION_SECTIONS.map((section) => section.id);
    expect(new Set(ids).size).toBe(ids.length);

    const labelKeys = HR_NAVIGATION_SECTIONS.map((section) => section.labelKey);
    const descriptionKeys = HR_NAVIGATION_SECTIONS.map(
      (section) => section.descriptionKey
    );
    expect(new Set(labelKeys).size).toBe(labelKeys.length);
    expect(new Set(descriptionKeys).size).toBe(descriptionKeys.length);

    for (const section of HR_NAVIGATION_SECTIONS) {
      expect(section.labelKey.trim().length).toBeGreaterThan(0);
      expect(section.labelKey.startsWith('workspace.hr.nav.')).toBe(true);
      expect(section.descriptionKey.trim().length).toBeGreaterThan(0);
      expect(section.descriptionKey.startsWith('workspace.hr.module.')).toBe(
        true
      );
    }
  });

  it('keeps Back to Career as an action outside the module list and resolves it safely', () => {
    expect(HR_BACK_TO_CAREER_ITEM_ID).toBe('back-to-career');
    expect(HR_NAVIGATION_SECTIONS.map((section) => section.id as string)).not.toContain(
      HR_BACK_TO_CAREER_ITEM_ID
    );
    expect(resolveHrNavigationSection(HR_BACK_TO_CAREER_ITEM_ID)).toEqual(
      HR_DEFAULT_NAVIGATION_SECTION
    );
  });

  it('defines HR Overview as the default first section', () => {
    expect(HR_DEFAULT_NAVIGATION_SECTION.id).toBe('overview');
    expect(HR_DEFAULT_NAVIGATION_SECTION.labelKey).toBe(
      'workspace.hr.nav.overview'
    );
    expect(HR_DEFAULT_NAVIGATION_SECTION.descriptionKey).toBe(
      'workspace.hr.module.overview'
    );
    expect(HR_NAVIGATION_SECTIONS[0]).toBe(HR_DEFAULT_NAVIGATION_SECTION);
  });

  it('resolves every known module id to its own section', () => {
    for (const section of HR_NAVIGATION_SECTIONS) {
      expect(resolveHrNavigationSection(section.id)).toBe(section);
    }
  });

  it.each([
    ['empty', ''],
    ['unknown', 'unknown'],
    ['trailing space', 'overview '],
    ['leading space', ' overview'],
    ['wrong case', 'Overview'],
    ['upper case', 'SETTINGS'],
    ['prefix', 'hr-overview'],
    ['nested path', 'recruiting/candidates'],
    ['back to career action', 'back-to-career'],
    ['object prototype key', '__proto__'],
    ['constructor key', 'constructor'],
    ['prototype helper', 'hasOwnProperty'],
    ['toString key', 'toString'],
  ])('falls back to HR Overview for unknown id (%s)', (_label, id) => {
    expect(resolveHrNavigationSection(id)).toEqual(
      HR_DEFAULT_NAVIGATION_SECTION
    );
  });

  it('does not throw and falls back to HR Overview for non-string runtime inputs', () => {
    expect(
      resolveHrNavigationSection(undefined as unknown as string)
    ).toEqual(HR_DEFAULT_NAVIGATION_SECTION);
    expect(
      resolveHrNavigationSection(null as unknown as string)
    ).toEqual(HR_DEFAULT_NAVIGATION_SECTION);
    expect(resolveHrNavigationSection(42 as unknown as string)).toEqual(
      HR_DEFAULT_NAVIGATION_SECTION
    );
  });
});
