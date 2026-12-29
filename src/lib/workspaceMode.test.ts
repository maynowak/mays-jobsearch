import { describe, expect, it } from 'vitest';
import { normalizeWorkspaceMode } from './workspaceMode';

// JM-HR-WORKSPACE-SETTINGS-01: CAREER ist der sichere Standard; nur die
// exakten Moduswerte CAREER und HR werden akzeptiert. Jeder unbekannte,
// fehlende oder anders geschriebene Wert fällt auf CAREER zurück.
describe('JM-HR-WORKSPACE-SETTINGS-01: normalizeWorkspaceMode', () => {
  it('defaults to CAREER when the value is omitted, undefined or null', () => {
    expect(normalizeWorkspaceMode()).toBe('CAREER');
    expect(normalizeWorkspaceMode(undefined)).toBe('CAREER');
    expect(normalizeWorkspaceMode(null)).toBe('CAREER');
  });

  it('returns the exact approved mode values unchanged', () => {
    expect(normalizeWorkspaceMode('CAREER')).toBe('CAREER');
    expect(normalizeWorkspaceMode('HR')).toBe('HR');
  });

  it.each([
    ['empty', ''],
    ['whitespace', '   '],
    ['lowercase hr', 'hr'],
    ['mixed-case hr', 'Hr'],
    ['leading space hr', ' HR'],
    ['trailing space hr', 'HR '],
    ['wrapped hr', '\tHR\n'],
    ['lowercase career', 'career'],
    ['mixed-case career', 'Career'],
    ['trailing space career', 'CAREER '],
    ['hyphenated hr workspace', 'hr-workspace'],
    ['employer', 'EMPLOYER'],
    ['recruiter', 'RECRUITER'],
    ['numeric string', '0'],
    ['object key string', '__proto__'],
    ['unrelated value', 'settings'],
  ])('falls back to CAREER for invalid string value (%s)', (_label, value) => {
    expect(normalizeWorkspaceMode(value)).toBe('CAREER');
  });

  it('is idempotent for already normalized modes', () => {
    const normalized = normalizeWorkspaceMode('HR');
    expect(normalizeWorkspaceMode(normalized)).toBe('HR');

    const fallback = normalizeWorkspaceMode('unknown');
    expect(normalizeWorkspaceMode(fallback)).toBe('CAREER');
  });
});
