import { describe, expect, it } from 'vitest';
import { createHrDemoSnapshot } from './hrDemoData';

describe('createHrDemoSnapshot', () => {
  it('creates labeled synthetic overview fixtures with no personal records', () => {
    const snapshot = createHrDemoSnapshot();
    expect(snapshot.activities.length).toBeGreaterThan(0);
    expect(snapshot.positions.length).toBeGreaterThan(0);
    expect(snapshot.processes.length).toBeGreaterThan(0);
    expect(JSON.stringify(snapshot)).toContain('hrAlpha.demo.');
    expect(JSON.stringify(snapshot)).not.toMatch(/@|\+\d{7,}/);
  });

  it('returns independent fresh fixtures for reset', () => {
    const first = createHrDemoSnapshot();
    const second = createHrDemoSnapshot();
    expect(first).not.toBe(second);
    expect(first.activities).not.toBe(second.activities);
    expect(second.activities[0].status).toBe('pending');
  });
});
