import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { LangProvider, useLang } from '../i18n';
import { SYNTHETIC_HR_MOCEF_EXCHANGE_V1 } from '../lib/mocef/hr/fixtures';
import { serializeHrMocefJson } from '../lib/mocef/hr/serializer';
import HrWorkspaceShell from './HrWorkspaceShell';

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

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

function navigate(nav: HTMLElement, label: string) {
  fireEvent.click(within(nav).getByRole('button', { name: label }));
}

async function uploadFile(name: string, text: string) {
  const input = screen.getByTestId('hr-mocef-import-file');
  await act(async () => {
    fireEvent.change(input, { target: { files: [fileWithText(name, text)] } });
  });
}

const storageContainsSyntheticImport = (): boolean => {
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key) continue;
    const value = localStorage.getItem(key) ?? '';
    if (value.includes('Cloud Engineer (synthetic)') || value.includes('Synthetic acknowledgement')) return true;
  }
  return false;
};

describe('HrWorkspaceShell W4 MOCEF in-memory apply integration', () => {
  let downloads: Array<{ fileName: string; blob: Blob | null }>;
  let lastBlob: Blob | null;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('mj-lang', 'en');
    downloads = [];
    lastBlob = null;
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn((blob: Blob) => {
        lastBlob = blob;
        return 'blob:hr-mocef-w4-test';
      }),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function captureDownload(this: HTMLAnchorElement) {
      downloads.push({ fileName: this.download, blob: lastBlob });
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('applies job/process/deadline/communication atomically, preserves data across language changes and re-imports the exported roundtrip as unchanged', async () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<LangProvider><HrWorkspaceShell /></LangProvider>);
    const nav = document.querySelector<HTMLElement>('.hr-workspace-shell__nav-card')!;
    const originalBefore = document.querySelector<HTMLElement>('[data-hr-process-source-state="original"]')!;
    expect(within(originalBefore).getByDisplayValue('Synthetic interview coordination')).toBeTruthy();
    expect(document.querySelector<HTMLInputElement>('#hr-search-job-field-title')?.value).toBe('');
    expect(document.querySelector<HTMLTextAreaElement>('[data-hr-communication-subject-input]')?.value)
      .not.toBe('Synthetic acknowledgement');

    navigate(nav, 'Data Exchange');
    await uploadFile('synthetic-w3.json', serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1));

    expect(await screen.findByText('Apply preview (in memory only)')).toBeTruthy();
    expect(document.querySelectorAll('[data-hr-import-apply-entry="NEU"]').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('[data-hr-import-apply-entry="KONFLIKT"]')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Apply in memory…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, apply in memory' }));

    expect(await screen.findByText(
      'The selected data was applied in memory only. Nothing was saved or sent.',
    )).toBeTruthy();
    await waitFor(() => expect(document.querySelectorAll('[data-hr-import-apply-plan]')).toHaveLength(0));

    // All four safe source categories are applied from the same confirmed plan.
    expect(document.querySelector<HTMLInputElement>('#hr-search-job-field-title')?.value).toBe('Cloud Engineer (synthetic)');
    expect(document.querySelector<HTMLInputElement>('#hr-search-job-field-requiredQualifications')?.value).toBe('Kubernetes; Terraform');
    const originalAfter = document.querySelector<HTMLElement>('[data-hr-process-source-state="original"]')!;
    const proposalAfter = document.querySelector<HTMLElement>('[data-hr-ux-proposal-state]')!;
    expect(within(originalAfter).getByDisplayValue('Synthetic interview coordination')).toBeTruthy();
    expect(within(originalAfter).getByDisplayValue('Review application')).toBeTruthy();
    expect(within(proposalAfter).getByDisplayValue('Synthetic interview coordination')).toBeTruthy();
    expect(within(proposalAfter).getByDisplayValue('Review interview request')).toBeTruthy();
    expect(document.querySelector<HTMLInputElement>('[data-hr-deadline-due-input="deadline-intake"]')?.value).toBe('2027-01-08');
    expect(document.querySelector<HTMLTextAreaElement>('[data-hr-communication-subject-input]')?.value)
      .toBe('Synthetic acknowledgement');
    expect(document.querySelector<HTMLTextAreaElement>('[data-hr-communication-body-input]')?.value)
      .toBe('Synthetic draft; no message is sent.');

    // Export the current local HR read model and feed it back into the importer.
    const selectAllCategories = document.querySelector<HTMLButtonElement>('[data-hr-data-select-all-categories]')!;
    const selectAllDatasets = document.querySelector<HTMLButtonElement>('[data-hr-data-select-all-datasets]')!;
    fireEvent.click(selectAllCategories);
    fireEvent.click(selectAllDatasets);
    for (const field of document.querySelectorAll<HTMLInputElement>('.hr-data-workspace__fields input[type="checkbox"]')) {
      if (!field.checked) fireEvent.click(field);
    }
    expect(document.querySelector('[data-hr-export-validation="valid"]')).toBeTruthy();
    fireEvent.click(document.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    expect(downloads).toHaveLength(1);
    const exportedText = await readBlob(downloads[0]!.blob!);
    const exported = JSON.parse(exportedText) as {
      datasets: Array<{ category: string; content: Record<string, unknown> }>;
    };
    expect(exported.datasets.find((dataset) => dataset.category === 'HR-JOB')?.content.title)
      .toBe('Cloud Engineer (synthetic)');
    expect(exported.datasets.find((dataset) => dataset.category === 'HR-DEAD')?.content.asOfDate)
      .toBe('2026-12-28');
    expect(exported.datasets.find((dataset) => dataset.category === 'HR-COM')?.content)
      .toMatchObject({
        templates: [expect.objectContaining({
          templateId: 'applicationAcknowledgement',
          subject: 'Synthetic acknowledgement',
        })],
      });

    await uploadFile('roundtrip-export.json', exportedText);
    expect(await screen.findByText('Apply preview (in memory only)')).toBeTruthy();
    expect(document.querySelectorAll('[data-hr-import-apply-entry="NEU"]')).toHaveLength(0);
    expect(document.querySelectorAll('[data-hr-import-apply-entry="KONFLIKT"]')).toHaveLength(0);
    expect(document.querySelector('[data-hr-import-apply-blocked="NO_CHANGES"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apply in memory…' })).toBeDisabled();

    expect(setItemSpy.mock.calls.every(([key]) => key === 'mj-lang')).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageContainsSyntheticImport()).toBe(false);
  }, 20000);

  it('blocks a conflicting import before any category is partially applied', async () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<LangProvider><HrWorkspaceShell /></LangProvider>);
    const nav = document.querySelector<HTMLElement>('.hr-workspace-shell__nav-card')!;

    navigate(nav, 'Recruiting');
    const title = document.querySelector<HTMLInputElement>('#hr-search-job-field-title')!;
    fireEvent.change(title, { target: { value: 'Authored local title' } });
    navigate(nav, 'Data Exchange');
    await uploadFile('conflict.json', serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1));

    expect(await screen.findByText(
      'Apply is blocked because at least one value conflicts with an existing edited draft. Resolve the conflict manually and choose the file again.',
    )).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apply in memory…' })).toBeDisabled();
    expect(document.querySelector('[data-hr-import-apply-entry="KONFLIKT"]')?.textContent).toContain('Authored local title');

    // No partial mutation of process, deadline or communication occurred.
    const original = document.querySelector<HTMLElement>('[data-hr-process-source-state="original"]')!;
    expect(within(original).getByDisplayValue('Synthetic interview coordination')).toBeTruthy();
    expect(document.querySelector<HTMLInputElement>('[data-hr-deadline-due-input="deadline-intake"]')?.value).toBe('2026-11-24');
    expect(document.querySelector<HTMLTextAreaElement>('[data-hr-communication-subject-input]')?.value)
      .not.toBe('Synthetic acknowledgement');
    expect(document.querySelector<HTMLInputElement>('#hr-search-job-field-title')?.value).toBe('Authored local title');
    expect(document.querySelector<HTMLInputElement>('#hr-search-job-field-requiredQualifications')?.value).toBe('');
    expect(setItemSpy.mock.calls.every(([key]) => key === 'mj-lang')).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageContainsSyntheticImport()).toBe(false);
  }, 15000);

  it('preserves imported values across UI language changes', async () => {
    const LanguageSwitch = () => {
      const { lang, setLang } = useLang();
      return (
        <button type="button" onClick={() => setLang(lang === 'en' ? 'de' : 'en')}>
          Switch language
        </button>
      );
    };
    render(
      <LangProvider>
        <LanguageSwitch />
        <HrWorkspaceShell />
      </LangProvider>,
    );
    const nav = document.querySelector<HTMLElement>('.hr-workspace-shell__nav-card')!;
    navigate(nav, 'Data Exchange');
    await uploadFile('language.json', serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1));
    expect(await screen.findByText('Apply preview (in memory only)')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Apply in memory…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, apply in memory' }));
    expect(await screen.findByText(
      'The selected data was applied in memory only. Nothing was saved or sent.',
    )).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Switch language' }));
    await waitFor(() => {
      expect(document.querySelector<HTMLInputElement>('#hr-search-job-field-title')?.value).toBe('Cloud Engineer (synthetic)');
    });
    const original = document.querySelector<HTMLElement>('[data-hr-process-source-state="original"]')!;
    expect(within(original).getByDisplayValue('Synthetic interview coordination')).toBeTruthy();
    expect(document.querySelector<HTMLTextAreaElement>('[data-hr-communication-subject-input]')?.value)
      .toBe('Synthetic acknowledgement');
    expect(document.querySelector<HTMLTextAreaElement>('[data-hr-communication-body-input]')?.value)
      .toBe('Synthetic draft; no message is sent.');
  }, 15000);
});
