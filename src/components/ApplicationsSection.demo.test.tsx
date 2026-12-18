import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LangProvider } from '../i18n';
import ApplicationsSection from './ApplicationsSection';
import { createDemoDashboardApplications } from '../lib/demoData';
import { createSessionApplicationRepository } from '../lib/applications/sessionRepository';
import { createCareerContext } from '../lib/career/knowledge';
import {
  CAREER_CONTEXT_SESSION_KEY,
  careerContextSessionKey,
  writeCareerContextSession,
} from '../lib/career/contextSession';

function renderDemo() {
  const repository = createSessionApplicationRepository({
    initial: createDemoDashboardApplications(new Date()),
  });
  return render(
    <LangProvider>
      <ApplicationsSection
        repository={repository}
        storageMode="session"
        synthetic
        isAuthenticated={false}
      />
    </LangProvider>
  );
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  localStorage.setItem('mj-lang', 'de');
});

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('JM-CAREER-DASHBOARD-ANALYTICS-01I demo ApplicationsSection', () => {
  it('renders the synthetic Career Dashboard with demo applications and accepted opportunities', async () => {
    const { container } = renderDemo();

    expect((await screen.findAllByText('Demo Software Engineer')).length).toBeGreaterThan(0);
    expect(await screen.findByRole('button', { name: 'Möglichkeiten: 2' })).toBeInTheDocument();

    const footer = container.querySelector<HTMLElement>('.career-dashboard__data-quality');
    expect(footer).not.toBeNull();
    const footerText = footer?.textContent ?? '';
    expect(footerText).toContain('Bestätigte Bewerbungen: 32');
    expect(footerText).toContain('Unbestätigte Vorschläge: 2 · separat');
    expect(footerText).toContain('Synthetisch');
    expect(screen.getAllByText(/Synthetisch/).length).toBeGreaterThan(0);
  });

  it('never reads, writes or clears the real career-context session storage', async () => {
    const anonymousKey = careerContextSessionKey('anonymous');
    const identityKey = careerContextSessionKey('iss-demo|sub-other');
    const realContext = createCareerContext({
      documentId: 'real-context',
      language: 'de',
      asOf: '2026-06-15',
    });
    writeCareerContextSession('anonymous', realContext);
    writeCareerContextSession('iss-demo|sub-other', realContext);
    const beforeAnonymous = sessionStorage.getItem(anonymousKey);
    const beforeIdentity = sessionStorage.getItem(identityKey);

    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem');
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem');

    renderDemo();

    expect(await screen.findByRole('button', { name: 'Möglichkeiten: 2' })).toBeInTheDocument();
    const careerSessionPrefix = `${CAREER_CONTEXT_SESSION_KEY}:`;
    const touchedKeys = [
      ...getItemSpy.mock.calls.map(([key]) => String(key)),
      ...setItemSpy.mock.calls.map(([key]) => String(key)),
      ...removeItemSpy.mock.calls.map(([key]) => String(key)),
    ].filter((key) => key.startsWith(careerSessionPrefix));
    expect(touchedKeys).toEqual([]);
    expect(sessionStorage.getItem(anonymousKey)).toBe(beforeAnonymous);
    expect(sessionStorage.getItem(identityKey)).toBe(beforeIdentity);
  });
});
