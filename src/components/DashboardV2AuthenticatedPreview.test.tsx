import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LangProvider } from '../i18n';
import DashboardV2AuthenticatedPreview from './DashboardV2AuthenticatedPreview';

interface MockAuth {
  isLoading: boolean;
  isAuthenticated: boolean;
  error?: Error;
  user?: { profile: { iss?: string; sub?: string; email?: string; name?: string } };
  signinRedirect: ReturnType<typeof vi.fn>;
  signoutRedirect: ReturnType<typeof vi.fn>;
}

const authState = vi.hoisted(() => ({
  value: {
    isLoading: false,
    isAuthenticated: false,
    error: undefined,
    user: undefined,
    signinRedirect: vi.fn(),
    signoutRedirect: vi.fn(),
  } as MockAuth,
}));
const signInMock = vi.hoisted(() => vi.fn());
const signOutMock = vi.hoisted(() => vi.fn());

vi.mock('react-oidc-context', () => ({
  useAuth: () => authState.value,
}));

vi.mock('../lib/authFlow', () => ({
  signIn: signInMock,
  signOut: signOutMock,
}));

const renderPreview = () =>
  render(
    <LangProvider>
      <DashboardV2AuthenticatedPreview />
    </LangProvider>
  );

describe('MAYS-UI-S3: authenticated dashboard preview', () => {
  beforeEach(() => {
    localStorage.setItem('mj-lang', 'de');
    authState.value = {
      isLoading: false,
      isAuthenticated: false,
      error: undefined,
      user: undefined,
      signinRedirect: vi.fn(),
      signoutRedirect: vi.fn(),
    };
    signInMock.mockClear();
    signOutMock.mockClear();
  });

  afterEach(() => cleanup());

  it('shows a login prompt without demo claims while signed out', () => {
    renderPreview();
    expect(screen.getByText('Du bist nicht angemeldet.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Anmelden' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Anmelden' }));
    expect(signInMock).toHaveBeenCalledWith(authState.value);
    expect(screen.queryByText('dev@example.com')).toBeNull();
  });

  it('keeps the session applications entry available to guests without claiming auth', () => {
    render(
      <LangProvider>
        <DashboardV2AuthenticatedPreview
          applicationsSection={<div>Session applications</div>}
        />
      </LangProvider>
    );
    expect(screen.getByText('Du bist nicht angemeldet.')).toBeTruthy();
    expect(screen.getByText('Session applications')).toBeTruthy();
    expect(screen.queryByText('dev@example.com')).toBeNull();
  });

  it('renders existing claims and routes logout through signOut', () => {
    authState.value = {
      isLoading: false,
      isAuthenticated: true,
      error: undefined,
      user: { profile: { iss: 'https://issuer.example.invalid', sub: 'auth-sub', email: 'auth@example.invalid', name: 'Auth Test User' } },
      signinRedirect: vi.fn(),
      signoutRedirect: vi.fn(),
    };
    renderPreview();
    expect(screen.getByText('auth@example.invalid')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Einstellungen' }));
    expect(screen.getByText(/Identität über das angemeldete Konto verifiziert/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Mein Profil' }));
    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
    expect(signOutMock).toHaveBeenCalledWith(authState.value);
    expect(screen.queryByText('DEV-MODUS: Demo-Daten')).toBeNull();
  });

  it('does not carry local HR drafts across a live authenticated identity change or logout', () => {
    authState.value = {
      isLoading: false,
      isAuthenticated: true,
      error: undefined,
      user: { profile: { iss: 'https://issuer.example.invalid', sub: 'hr-user-a', email: 'a@example.invalid' } },
      signinRedirect: vi.fn(),
      signoutRedirect: vi.fn(),
    };
    const view = render(
      <LangProvider>
        <DashboardV2AuthenticatedPreview workspaceMode="HR" />
      </LangProvider>
    );
    const sectionSelect = document.querySelector<HTMLSelectElement>('#hr-dashboard-section-select');
    expect(sectionSelect).not.toBeNull();
    fireEvent.change(sectionSelect!, { target: { value: 'recruiting' } });
    fireEvent.change(document.querySelector('[data-hr-module="recruiting"] input')!, {
      target: { value: 'Synthetic private draft for account A' },
    });
    expect(screen.getByDisplayValue('Synthetic private draft for account A')).toBeTruthy();

    authState.value = {
      ...authState.value,
      user: { profile: { iss: 'https://issuer.example.invalid', sub: 'hr-user-b', email: 'b@example.invalid' } },
    };
    view.rerender(
      <LangProvider>
        <DashboardV2AuthenticatedPreview workspaceMode="HR" />
      </LangProvider>
    );
    expect(screen.queryByDisplayValue('Synthetic private draft for account A')).toBeNull();

    authState.value = { ...authState.value, isAuthenticated: false, user: undefined };
    view.rerender(
      <LangProvider>
        <DashboardV2AuthenticatedPreview workspaceMode="HR" />
      </LangProvider>
    );
    expect(screen.queryByDisplayValue('Synthetic private draft for account A')).toBeNull();
    expect(screen.getByText('Du bist nicht angemeldet.')).toBeTruthy();
  });

  it('covers loading and auth-error states', () => {
    authState.value = { ...authState.value, isLoading: true };
    renderPreview();
    expect(screen.getByRole('status')).toHaveTextContent('Lade Benutzerdaten…');
    cleanup();

    authState.value = { ...authState.value, isLoading: false, error: new Error('mock') };
    renderPreview();
    expect(screen.getByRole('alert')).toHaveTextContent('Etwas ist schiefgelaufen.');
  });
});
