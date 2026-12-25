import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LangProvider } from '../i18n';
import HrDemoOverview from './HrDemoOverview';
import type { HrAlphaNavigationTarget } from '../lib/hrAlphaContracts';

const renderOverview = (onNavigate = vi.fn<(target: HrAlphaNavigationTarget) => void>()) => {
  render(<LangProvider><HrDemoOverview onNavigate={onNavigate} /></LangProvider>);
  return onNavigate;
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HrDemoOverview', () => {
  it('labels overview content synthetic and local-only', () => {
    renderOverview();
    expect(screen.getByText('hrAlpha.demo.syntheticNotice')).toBeTruthy();
    expect(screen.getByText('hrAlpha.demo.localOnly')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'hrAlpha.demo.positions' })).toBeTruthy();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0);
  });

  it('navigates through typed targets from activities and shortcuts', () => {
    const navigate = renderOverview();
    fireEvent.click(screen.getAllByRole('button', { name: 'hrAlpha.demo.openActivity' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.demo.shortcutRecruiting' }));
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.demo.openProcesses' }));
    expect(navigate.mock.calls.map(([target]) => target)).toEqual(['recruiting', 'recruiting', 'processManagement']);
  });

  it('resets local activity interaction to fixture state', () => {
    renderOverview();
    const done = screen.getAllByRole('button', { name: 'hrAlpha.demo.completeActivity' })[0];
    fireEvent.click(done);
    expect(screen.getByRole('button', { name: 'hrAlpha.demo.reopenActivity' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.demo.reset' }));
    expect(screen.getAllByRole('button', { name: 'hrAlpha.demo.completeActivity' })).toHaveLength(3);
  });

  it('does not fetch or use browser storage', () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    renderOverview();
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
    fireEvent.click(screen.getAllByRole('button', { name: 'hrAlpha.demo.completeActivity' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.demo.reset' }));
    expect(fetch).not.toHaveBeenCalled();
    expect(storageSpy).not.toHaveBeenCalled();
  });
});
