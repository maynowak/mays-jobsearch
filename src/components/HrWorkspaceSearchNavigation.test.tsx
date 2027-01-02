import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LangProvider } from '../i18n';
import HrWorkspaceShell from './HrWorkspaceShell';

const searchInput = () => screen.getByLabelText('Search local HR content') as HTMLInputElement;
const waitForHighlight = async (idPrefix: string) => {
  await waitFor(() => {
    const hit = document.querySelector<HTMLElement>('[data-hr-search-hit="true"]');
    expect(hit).not.toBeNull();
    expect(hit?.id.startsWith(idPrefix)).toBe(true);
  }, { timeout: 2500 });
};

describe('HrWorkspaceShell search integration and navigation adapters', () => {
  beforeEach(() => {
    localStorage.setItem('mj-lang', 'en');
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('updates the index from current HR data and navigates to job, requirement, interview, communication, process and overview sources without mutation', async () => {
    render(<LangProvider><HrWorkspaceShell /></LangProvider>);

    // Load synthetic job/interview content through the existing local button.
    fireEvent.click(document.querySelector('[data-hr-interview-load-example]')!);
    await waitFor(() => {
      expect((document.getElementById('hr-search-job-field-title') as HTMLInputElement).value).toContain('Frontend Developer');
    });

    // Add a synthetic BLOCK line to exercise safety navigation and requirement editing.
    const qualifications = document.getElementById('hr-search-job-field-requiredQualifications') as HTMLTextAreaElement;
    const originalQualifications = qualifications.value;
    fireEvent.change(qualifications, { target: { value: `${originalQualifications}\nNo disabilities` } });
    await waitFor(() => expect(qualifications.value).toContain('No disabilities'));
    fireEvent.click(document.querySelector('[data-hr-requirements-analyze]')!);
    await waitFor(() => expect(document.querySelector('[data-hr-requirements-freshness]')?.getAttribute('data-hr-requirements-freshness')).toBe('current'));

    // 1) Job description field -> focus editable field, select term, preserve content.
    fireEvent.change(searchInput(), { target: { value: 'TypeScript' } });
    const jobResult = document.querySelector<HTMLButtonElement>('[data-hr-search-result="jobDescription:field:requiredQualifications"]');
    expect(jobResult).not.toBeNull();
    fireEvent.click(jobResult!);
    await waitFor(() => expect(document.querySelector('[data-hr-module="recruiting"]')?.hasAttribute('hidden')).toBe(false));
    await waitForHighlight('hr-search-job-field-requiredQualifications');
    const focusedJobField = document.getElementById('hr-search-job-field-requiredQualifications') as HTMLTextAreaElement;
    await waitFor(() => expect(document.activeElement).toBe(focusedJobField));
    expect(focusedJobField.value).toContain('TypeScript');
    expect(focusedJobField.selectionStart).toBe(focusedJobField.value.indexOf('TypeScript'));
    expect(focusedJobField.selectionEnd).toBe(focusedJobField.value.indexOf('TypeScript') + 'TypeScript'.length);
    expect(document.getElementById('hr-search-job-field-requiredQualifications')?.getAttribute('data-hr-search-hit')).toBe('true');

    // 2) Safety warning -> review tab, warning target highlighted/focused, source unchanged.
    fireEvent.change(searchInput(), { target: { value: 'disabilities' } });
    const safetyResult = document.querySelector<HTMLButtonElement>('[data-hr-search-result^="requirements:safety:"]');
    expect(safetyResult).not.toBeNull();
    fireEvent.click(safetyResult!);
    await waitFor(() => expect(document.querySelector('[data-hr-module="hrIntelligence"]')?.hasAttribute('hidden')).toBe(false));
    await waitFor(() => expect(document.querySelector('[data-hr-requirements-view="review"]')?.getAttribute('aria-selected')).toBe('true'));
    await waitForHighlight('hr-search-safety-warning-');
    expect(qualifications.value).toContain('No disabilities');

    // 3) Requirement record -> requirements tab, open card, focus editable input.
    fireEvent.change(searchInput(), { target: { value: 'disabilities' } });
    const requirementResult = document.querySelector<HTMLButtonElement>('[data-hr-search-result^="requirements:requirement:"]');
    expect(requirementResult).not.toBeNull();
    fireEvent.click(requirementResult!);
    await waitFor(() => expect(document.querySelector('[data-hr-requirements-view="requirements"]')?.getAttribute('aria-selected')).toBe('true'));
    await waitForHighlight('hr-search-requirement-');
    await waitFor(() => {
      const active = document.activeElement as HTMLElement | null;
      expect(active?.id.startsWith('hr-search-requirement-input-')).toBe(true);
    });
    expect(qualifications.value).toBe(`${originalQualifications}\nNo disabilities`);

    // 4) Interview question -> open interview panel and question details, focus summary, do not change draft.
    fireEvent.change(searchInput(), { target: { value: 'TypeScript' } });
    const questionResult = document.querySelector<HTMLButtonElement>('[data-hr-search-result^="interview:question:"]');
    expect(questionResult).not.toBeNull();
    fireEvent.click(questionResult!);
    await waitFor(() => expect(document.querySelector('[data-hr-panel-disclosure="interview"]')?.hasAttribute('open')).toBe(true));
    await waitForHighlight('hr-search-interview-question-');
    await waitFor(() => {
      const active = document.activeElement as HTMLElement | null;
      expect(active?.id.startsWith('hr-search-interview-summary-')).toBe(true);
    });
    expect(qualifications.value).toBe(`${originalQualifications}\nNo disabilities`);

    // 5) Communication subject -> select template and focus subject textarea without overwriting it.
    fireEvent.change(searchInput(), { target: { value: 'Application received' } });
    const communicationResult = document.querySelector<HTMLButtonElement>('[data-hr-search-result="communication:applicationAcknowledgement:subject"]');
    expect(communicationResult).not.toBeNull();
    fireEvent.click(communicationResult!);
    await waitFor(() => expect(document.querySelector('[data-hr-module="communication"]')?.hasAttribute('hidden')).toBe(false));
    await waitFor(() => expect((document.getElementById('hr-search-communication-template') as HTMLSelectElement).value).toBe('applicationAcknowledgement'));
    await waitForHighlight('hr-search-communication-subject');
    await waitFor(() => expect(document.activeElement).toBe(document.getElementById('hr-search-communication-subject')));
    expect((document.getElementById('hr-search-communication-subject') as HTMLTextAreaElement).value).toContain('Application received');

    // 6) Process source -> open its module/details and focus an existing input/summary.
    fireEvent.change(searchInput(), { target: { value: 'Synthetic' } });
    const processResult = document.querySelector<HTMLButtonElement>('[data-hr-search-result-area="process"]');
    expect(processResult).not.toBeNull();
    fireEvent.click(processResult!);
    await waitFor(() => expect(document.querySelector('[data-hr-module="processManagement"]')?.hasAttribute('hidden')).toBe(false));
    await waitForHighlight('hr-search-process-');

    // 7) Overview process card -> activate overview and mark card as temporary hit.
    fireEvent.change(searchInput(), { target: { value: 'Onboarding' } });
    const overviewResult = document.querySelector<HTMLButtonElement>('[data-hr-search-result-area="overview"]');
    expect(overviewResult).not.toBeNull();
    fireEvent.click(overviewResult!);
    await waitFor(() => expect(document.querySelector('[data-hr-module="overview"]')?.hasAttribute('hidden')).toBe(false));
    await waitForHighlight('hr-search-overview-');
    expect(document.querySelector('[data-hr-search-hit="true"]')?.id).toContain('process-onboarding');
  }, 15000);
});
