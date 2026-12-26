import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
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
    expect(screen.getByText('Synthetic demonstration data only')).toBeTruthy();
    expect(screen.getByText('This overview is temporary and local to this tab. It is not connected to an HR system.')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Example open positions' })).toBeTruthy();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0);
  });

  it('navigates through typed targets from activities and shortcuts', () => {
    const navigate = renderOverview();
    fireEvent.click(screen.getAllByRole('button', { name: 'Open tool' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Open job description editor' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open process analysis' }));
    expect(navigate.mock.calls.map(([target]) => target)).toEqual(['recruiting', 'recruiting', 'processManagement']);
  });

  it('resets local activity interaction to fixture state', () => {
    renderOverview();
    const done = screen.getAllByRole('button', { name: 'Mark complete' })[0];
    fireEvent.click(done);
    expect(screen.getByRole('button', { name: 'Reopen activity' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset demo' }));
    expect(screen.getAllByRole('button', { name: 'Mark complete' })).toHaveLength(3);
  });

  it('restores an in-progress activity to its original status when reopened', () => {
    renderOverview();
    const activity = screen.getByRole('heading', { name: 'Prepare an example interview plan' }).closest('li');
    expect(activity).not.toBeNull();
    expect(within(activity as HTMLElement).getByText('In progress')).toBeInTheDocument();
    fireEvent.click(within(activity as HTMLElement).getByRole('button', { name: 'Mark complete' }));
    expect(within(activity as HTMLElement).getByText('Complete')).toBeInTheDocument();
    fireEvent.click(within(activity as HTMLElement).getByRole('button', { name: 'Reopen activity' }));
    expect(within(activity as HTMLElement).getByText('In progress')).toBeInTheDocument();
  });

  it('does not fetch or use browser storage', () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    renderOverview();
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
    fireEvent.click(screen.getAllByRole('button', { name: 'Mark complete' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Reset demo' }));
    expect(fetch).not.toHaveBeenCalled();
    expect(storageSpy).not.toHaveBeenCalled();
  });
});
