import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LangProvider } from '../i18n';
import {
  createHrCommunicationDemoValues,
  createHrCommunicationTemplates,
} from '../lib/hrCommunicationTemplates';
import { createHrDeadlineExample } from '../lib/hrDeadlineIntelligence';
import { createHrProcessExample } from '../lib/hrProcessAnalysis';
import { SYNTHETIC_HR_MOCEF_EXCHANGE_V1 } from '../lib/mocef/hr/fixtures';
import type {
  HrMocefApplyContext,
  HrMocefApplyPlan,
} from '../lib/mocef/hr/importApplyPlan';
import { serializeHrMocefJson } from '../lib/mocef/hr/serializer';
import HrMocefImportSection from './HrMocefImportSection';

function context(): HrMocefApplyContext {
  const original = createHrProcessExample();
  const proposal = createHrProcessExample();
  const deadlineDraft = createHrDeadlineExample(original);
  const templates = createHrCommunicationTemplates('en');
  const values = createHrCommunicationDemoValues('en');
  return {
    jobDescription: {
      title: '',
      originalDescription: '',
      responsibilities: '',
      requiredQualifications: '',
      optionalQualifications: '',
      employmentConditions: '',
      benefits: '',
    },
    process: {
      original,
      proposal,
      deadlineDraft,
      approval: null,
      originalEdited: false,
      proposalEdited: false,
      deadlineEdited: false,
    },
    communication: {
      templates: templates.map((template) => ({
        template,
        subject: template.subject,
        body: template.body,
        placeholderValues: { ...values },
        edited: false,
      })),
      selectedTemplateId: 'applicationAcknowledgement',
    },
  };
}

function fileWithText(name: string, text: string): File {
  const bytes = new TextEncoder().encode(text);
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  const file = new File([buffer], name);
  Object.defineProperty(file, 'arrayBuffer', {
    configurable: true,
    value: async () => buffer,
  });
  return file;
}

function renderImport(
  applyContext: HrMocefApplyContext,
  onApplyImport: (plan: HrMocefApplyPlan) => boolean,
) {
  localStorage.setItem('mj-lang', 'en');
  return render(
    <LangProvider>
      <HrMocefImportSection
        active
        resetGeneration={0}
        applyContext={applyContext}
        onApplyImport={onApplyImport}
      />
    </LangProvider>,
  );
}

async function selectFixtureFile() {
  const input = screen.getByTestId('hr-mocef-import-file');
  await act(async () => {
    fireEvent.change(input, {
      target: { files: [fileWithText('valid.json', serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1))] },
    });
  });
}

describe('HrMocefImportSection W4 in-memory apply', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('shows the typed preview, requires explicit confirmation and calls the atomic apply callback once', async () => {
    const applyContext = context();
    const onApplyImport = vi.fn<(plan: HrMocefApplyPlan) => boolean>(() => true);
    const { container } = renderImport(applyContext, onApplyImport);

    await selectFixtureFile();

    expect(await screen.findByText(
      'Preview only. No HR draft changes until you explicitly confirm the in-memory apply.',
    )).toBeTruthy();
    expect(container.querySelector('[data-hr-import-apply-plan]')).not.toBeNull();
    expect(container.querySelectorAll('[data-hr-import-apply-entry="NEU"]').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('[data-hr-import-apply-entry="NICHT_UEBERNEHMBAR"][data-hr-import-apply-blocking="false"]').length).toBe(5);
    const statusLabels = [...container.querySelectorAll('[data-hr-import-apply-status]')].map((node) => node.textContent);
    expect(statusLabels).toContain('NEU');
    expect(statusLabels).toContain('UNVERÄNDERT');
    expect(statusLabels).toContain('NICHT ÜBERNEHMBAR');
    expect(container.querySelector('[data-hr-import-apply-recomputed]')?.textContent).toContain('HR Intelligence');
    expect(container.querySelector('[data-hr-import-apply-summary]')?.textContent).toContain('new');

    const applyButton = screen.getByRole('button', { name: 'Apply in memory…' });
    expect(applyButton).toBeEnabled();
    fireEvent.click(applyButton);

    const dialog = screen.getByRole('dialog', { name: 'Confirm in-memory apply' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(screen.getByRole('button', { name: 'Cancel' })).toBe(document.activeElement);
    expect(dialog.textContent).toContain('does not save, upload or send data');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onApplyImport).not.toHaveBeenCalled();
    expect(container.querySelector('[data-hr-import-apply-plan]')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Apply in memory…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, apply in memory' }));

    await waitFor(() => expect(onApplyImport).toHaveBeenCalledTimes(1));
    const plan = onApplyImport.mock.calls[0]![0];
    expect(plan.canApply).toBe(true);
    expect(plan.application?.jobDescription?.title).toBe('Cloud Engineer (synthetic)');
    expect(plan.application?.process?.original?.steps[0]?.id).toBe('step-intake');
    expect(plan.application?.process?.deadlineDraft?.asOfDate).toBe('2026-12-28');
    expect(plan.application?.communication?.templates[0]?.templateId).toBe('applicationAcknowledgement');

    expect(await screen.findByText(
      'The selected data was applied in memory only. Nothing was saved or sent.',
    )).toBeTruthy();
    expect(container.querySelector('[data-hr-import-apply-plan]')).toBeNull();
    expect(container.querySelector('[data-hr-import-content]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Apply in memory…' })).toBeNull();
    expect(onApplyImport).toHaveBeenCalledTimes(1);
  });

  it('blocks conflicts and invalid references with a disabled apply button and no callback', async () => {
    const applyContext = context();
    applyContext.jobDescription.title = 'Existing authored title';
    const onApplyImport = vi.fn(() => true);
    const { container } = renderImport(applyContext, onApplyImport);

    await selectFixtureFile();

    expect(await screen.findByText(
      'Apply is blocked because at least one value conflicts with an existing edited draft. Resolve the conflict manually and choose the file again.',
    )).toBeTruthy();
    const conflict = container.querySelector('[data-hr-import-apply-entry="KONFLIKT"]');
    expect(conflict?.getAttribute('data-hr-import-apply-blocking')).toBe('true');
    expect(conflict?.textContent).toContain('Existing authored title');
    expect(conflict?.textContent).toContain('Cloud Engineer (synthetic)');
    expect(container.querySelector('[data-hr-import-apply-blocked="CONFLICT"]')).not.toBeNull();
    const button = screen.getByRole('button', { name: 'Apply in memory…' });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onApplyImport).not.toHaveBeenCalled();
    expect(applyContext.jobDescription.title).toBe('Existing authored title');
  });

  it('keeps the preview and shows a safe error if the callback rejects the apply', async () => {
    const applyContext = context();
    const onApplyImport = vi.fn(() => false);
    const { container } = renderImport(applyContext, onApplyImport);

    await selectFixtureFile();
    fireEvent.click(screen.getByRole('button', { name: 'Apply in memory…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, apply in memory' }));

    expect(await screen.findByText(
      'The in-memory apply could not be completed. No data was saved.',
    )).toBeTruthy();
    expect(onApplyImport).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-hr-import-apply-error]')).not.toBeNull();
    expect(container.querySelector('[data-hr-import-apply-plan]')).not.toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('localizes the W4 apply preview and confirmation in German', async () => {
    const applyContext = context();
    const onApplyImport = vi.fn(() => true);
    localStorage.setItem('mj-lang', 'de');
    const { container } = render(
      <LangProvider>
        <HrMocefImportSection
          active
          resetGeneration={0}
          applyContext={applyContext}
          onApplyImport={onApplyImport}
        />
      </LangProvider>,
    );

    await selectFixtureFile();

    expect(await screen.findByText('Übernahmevorschau (nur im Arbeitsspeicher)')).toBeTruthy();
    expect(container.querySelector('[data-hr-import-apply-entry="NEU"]')).not.toBeNull();
    const button = screen.getByRole('button', { name: 'Im Arbeitsspeicher übernehmen…' });
    fireEvent.click(button);
    expect(screen.getByRole('dialog', { name: 'In-Memory-Übernahme bestätigen' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ja, im Arbeitsspeicher übernehmen' }));
    await waitFor(() => expect(onApplyImport).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(
      'Die ausgewählten Daten wurden nur im Arbeitsspeicher übernommen. Nichts wurde gespeichert oder gesendet.',
    )).toBeTruthy();
  });
});
