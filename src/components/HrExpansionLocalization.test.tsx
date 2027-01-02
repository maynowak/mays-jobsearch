import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LangProvider, useLang } from '../i18n';
import type { HrProcessDraft } from '../lib/hrAlphaContracts';
import { createHrDeadlineExample } from '../lib/hrDeadlineIntelligence';
import { createHrInterviewExample } from '../lib/hrInterviewAssistant';
import { createHrProcessExample } from '../lib/hrProcessAnalysis';
import HrApprovalWorkflowPanel from './HrApprovalWorkflowPanel';
import HrBureaucracyDashboard from './HrBureaucracyDashboard';
import HrCommunicationWorkspace from './HrCommunicationWorkspace';
import HrDeadlineWorkspace from './HrDeadlineWorkspace';
import HrInterviewWorkspace from './HrInterviewWorkspace';
import HrProcessRedundancyPanel from './HrProcessRedundancyPanel';
import HrRequirementsWorkspace from './HrRequirementsWorkspace';
import HrWorkIntelligencePanel from './HrWorkIntelligencePanel';

afterEach(cleanup);

const LanguageSwitch = () => {
  const { lang, setLang } = useLang();
  return <button type="button" data-locale-switch onClick={() => setLang(lang === 'de' ? 'en' : 'de')}>Switch language</button>;
};

describe('HR expansion DE/EN localization and draft preservation', () => {
  it('localizes generated analyses and preserves interview, communication and deadline drafts across language switches', () => {
    localStorage.setItem('mj-lang', 'de');
    const process: HrProcessDraft = createHrProcessExample();
    const job = createHrInterviewExample('de').jobDescription;
    const deadlineDraft = createHrDeadlineExample(process);
    const proposal = { ...process, steps: process.steps.map((step) => ({ ...step })) };
    const Harness = () => {
      const [currentDeadlineDraft, setCurrentDeadlineDraft] = useState(deadlineDraft);
      return (
        <LangProvider>
          <LanguageSwitch />
          <HrWorkIntelligencePanel draft={job} />
          <HrInterviewWorkspace draft={job} />
          <HrProcessRedundancyPanel original={process} proposal={proposal} onProposalChange={() => {}} />
          <HrApprovalWorkflowPanel process={process} />
          <HrDeadlineWorkspace process={process} draft={currentDeadlineDraft} onDraftChange={setCurrentDeadlineDraft} />
          <HrBureaucracyDashboard original={process} proposal={proposal} deadlineDraft={currentDeadlineDraft} />
          <HrCommunicationWorkspace />
        </LangProvider>
      );
    };
    const { container } = render(<Harness />);

    expect(screen.getByRole('heading', { name: 'Bürokratie-Dashboard' })).toBeInTheDocument();
    expect(container.querySelector('[data-hr-work-explanation]')?.textContent).toContain('Der Quelltext erwähnt');
    expect(container.querySelector('[data-hr-deadline-section="criticalDependency"]')?.textContent).not.toContain('critical chain');
    expect(container.textContent).not.toContain('hr03.');
    expect(container.textContent).not.toContain('stage:');
    expect(container.textContent).not.toContain('deadline-');
    fireEvent.click(container.querySelector('[data-testid="hr-approval-mode-parallel-approval"]')!);
    expect(container.querySelector('[data-testid="hr-approval-stage"][data-source-step-id="approval"]'))
      .toHaveAttribute('data-mode', 'parallel');

    const agendaTitle = container.querySelector<HTMLInputElement>('[data-hr-interview-agenda-title-input="interview-agenda-introduction"]')!;
    fireEvent.change(agendaTitle, { target: { value: 'Eigener Einstieg' } });
    const communicationSubject = container.querySelector<HTMLTextAreaElement>('[data-hr-communication-subject-input]')!;
    fireEvent.change(communicationSubject, { target: { value: 'Eigener Kommunikationstext' } });
    const dueDate = container.querySelector<HTMLInputElement>('[data-hr-deadline-due-input="deadline-intake"]')!;
    fireEvent.change(dueDate, { target: { value: '2027-01-08' } });

    fireEvent.click(container.querySelector('[data-locale-switch]')!);
    expect(screen.getByRole('heading', { name: 'Bureaucracy dashboard' })).toBeInTheDocument();
    expect(container.querySelector('[data-hr-work-explanation]')?.textContent).toContain('source text mentions');
    expect(container.querySelector('[data-hr-interview-question-text]')?.textContent).toMatch(/How would|Which concrete|Tell us/);
    expect(agendaTitle.value).toBe('Eigener Einstieg');
    expect(communicationSubject.value).toBe('Eigener Kommunikationstext');
    expect(dueDate.value).toBe('2027-01-08');
    expect(container.querySelector('[data-testid="hr-approval-stage"][data-source-step-id="approval"]'))
      .toHaveAttribute('data-mode', 'parallel');
    expect(container.querySelector<HTMLInputElement>('[data-hr-communication-placeholder-input="candidateName"]')?.value)
      .toBe('Alex Example (Synthetic)');
    expect(container.textContent).not.toContain('hr03.');

    fireEvent.click(container.querySelector('[data-locale-switch]')!);
    expect(screen.getByRole('heading', { name: 'Bürokratie-Dashboard' })).toBeInTheDocument();
    expect(agendaTitle.value).toBe('Eigener Einstieg');
    expect(communicationSubject.value).toBe('Eigener Kommunikationstext');
    expect(dueDate.value).toBe('2027-01-08');
    expect(container.querySelector<HTMLInputElement>('[data-hr-communication-placeholder-input="candidateName"]')?.value)
      .toBe('Alex Beispiel (Synthetic)');
  });

  it('renders F12 REVIEW warnings in DE and EN without raw i18n keys', () => {
    localStorage.setItem('mj-lang', 'de');
    const draft = {
      ...createHrInterviewExample('de').jobDescription,
      requiredQualifications: 'Candidates must be physically fit\nApplicants must not use a wheelchair',
    };
    const { container } = render(
      <LangProvider>
        <LanguageSwitch />
        <HrInterviewWorkspace draft={draft} />
      </LangProvider>,
    );

    const reviewWarning = () => container.querySelector('[data-hr-interview-safety-source="Candidates must be physically fit"]');
    const blockWarning = () => container.querySelector('[data-hr-interview-safety-source="Applicants must not use a wheelchair"]');
    expect(reviewWarning()?.getAttribute('data-hr-interview-safety-classification')).toBe('REVIEW');
    expect(blockWarning()?.getAttribute('data-hr-interview-safety-classification')).toBe('BLOCK');
    expect(reviewWarning()?.textContent).toContain('menschlich geprüft');
    expect(reviewWarning()?.textContent).toContain('Agenda-Auswahl');
    expect(container.textContent).not.toContain('hrAlpha.');
    expect(container.textContent).not.toContain('hrUx.');

    fireEvent.click(container.querySelector('[data-locale-switch]')!);
    expect(reviewWarning()?.getAttribute('data-hr-interview-safety-classification')).toBe('REVIEW');
    expect(reviewWarning()?.textContent).toContain('human review');
    expect(reviewWarning()?.textContent).toContain('agenda selection');
    expect(container.textContent).not.toContain('hrAlpha.');
    expect(container.textContent).not.toContain('hrUx.');

    fireEvent.click(container.querySelector('[data-locale-switch]')!);
    expect(reviewWarning()?.textContent).toContain('menschlich geprüft');

  });

  it('renders the F08 current analysis status in DE and EN without raw i18n keys', () => {
    localStorage.setItem('mj-lang', 'de');
    const { container } = render(
      <LangProvider>
        <LanguageSwitch />
        <HrRequirementsWorkspace />
      </LangProvider>,
    );

    const status = () => container.querySelector('[data-hr-requirements-analysis-state]');
    expect(status()).toHaveAttribute('data-hr-requirements-analysis-state', 'notRun');
    fireEvent.click(container.querySelector('[data-hr-requirements-reanalyze]')!);
    expect(status()).toHaveAttribute('data-hr-requirements-analysis-state', 'current');
    expect(container.querySelector('[data-hr-requirements-freshness]')?.textContent).toContain('Die Analyse ist aktuell.');
    expect(container.textContent).not.toContain('hrUx.analysis.current');

    fireEvent.click(container.querySelector('[data-locale-switch]')!);
    expect(status()).toHaveAttribute('data-hr-requirements-analysis-state', 'current');
    expect(container.querySelector('[data-hr-requirements-freshness]')?.textContent).toContain('Analysis is current.');
    expect(container.textContent).not.toContain('hrUx.analysis.current');
    expect(container.textContent).not.toContain('hrUx.analysis.');

    fireEvent.click(container.querySelector('[data-locale-switch]')!);
    expect(status()).toHaveAttribute('data-hr-requirements-analysis-state', 'current');
    expect(container.querySelector('[data-hr-requirements-freshness]')?.textContent).toContain('Die Analyse ist aktuell.');
    expect(container.textContent).not.toContain('hrUx.analysis.');
  });
});
