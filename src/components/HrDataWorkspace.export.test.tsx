import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { LangProvider } from '../i18n';
import { SYNTHETIC_HR_MOCEF_EXCHANGE_V1 } from '../lib/mocef/hr/fixtures';
import type { HrMocefDataset, HrMocefRelationship } from '../lib/mocef/hr/types';
import HrDataWorkspace from './HrDataWorkspace';

function fixtureModel() {
  const clone = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1);
  return {
    datasets: clone.datasets as unknown as HrMocefDataset[],
    relationships: clone.relationships as unknown as HrMocefRelationship[],
  };
}

interface DownloadCapture {
  fileName: string;
  blob: Blob | null;
}

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

function renderWorkspace(model = fixtureModel(), lang: 'de' | 'en' = 'en') {
  localStorage.setItem('mj-lang', lang);
  const onNavigate = vi.fn();
  const utils = render(
    <LangProvider>
      <HrDataWorkspace
        datasets={model.datasets}
        relationships={model.relationships}
        onNavigate={onNavigate}
        selectionResetRequest={{ generation: 0, datasetIds: [] }}
      />
    </LangProvider>,
  );
  return { ...utils, onNavigate, model };
}

function categoryButton(container: HTMLElement, category: string): HTMLButtonElement {
  const button = container.querySelector<HTMLButtonElement>(`[data-hr-data-category="${category}"]`);
  if (!button) throw new Error(`Missing category button ${category}`);
  return button;
}

function datasetCheckbox(container: HTMLElement, datasetId: string): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>(`[data-hr-dataset="${datasetId}"] input[type="checkbox"]`);
  if (!input) throw new Error(`Missing dataset checkbox ${datasetId}`);
  return input;
}

function fieldCheckboxes(container: HTMLElement, datasetId: string): HTMLInputElement[] {
  return [...container.querySelectorAll<HTMLInputElement>(`[data-hr-dataset="${datasetId}"] .hr-data-workspace__fields input[type="checkbox"]`)];
}

function selectDatasetAndFirstField(container: HTMLElement, category: string, datasetId: string) {
  fireEvent.click(categoryButton(container, category));
  fireEvent.click(datasetCheckbox(container, datasetId));
  const fields = fieldCheckboxes(container, datasetId);
  if (fields.length === 0) throw new Error(`Missing fields for ${datasetId}`);
  fireEvent.click(fields[0]);
}

describe('HrDataWorkspace W2 export UI', () => {
  let downloads: DownloadCapture[];
  let lastBlob: Blob | null;

  beforeEach(() => {
    downloads = [];
    lastBlob = null;
    localStorage.setItem('mj-lang', 'en');
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn((blob: Blob) => {
        lastBlob = blob;
        return 'blob:hr-mocef-w2-test';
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
    vi.restoreAllMocks();
  });

  it('W2-AC-01/04/05/06 exports one selected category as JSON with explicit field selection', async () => {
    const { container } = renderWorkspace();
    const exportButton = container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!;
    expect(exportButton).toBeDisabled();
    expect(container.querySelector('[data-hr-export-empty-state]')).toBeInTheDocument();

    selectDatasetAndFirstField(container, 'HR-JOB', 'dataset-job-01');
    expect(fieldCheckboxes(container, 'dataset-job-01').filter((input) => input.checked)).toHaveLength(1);
    expect(container.querySelector('[data-hr-export-validation="valid"]')).toBeInTheDocument();
    expect(exportButton).toBeEnabled();
    expect(container.querySelector('[data-hr-export-dataset-count]')).toHaveTextContent('1');

    fireEvent.click(exportButton);
    expect(downloads).toHaveLength(1);
    expect(downloads[0].fileName).toMatch(/^hr-mocef-export-[0-9A-Za-z-]+\.json$/);
    expect(downloads[0].blob?.type).toBe('application/json;charset=utf-8');
    const text = await readBlob(downloads[0].blob!);
    const parsed = JSON.parse(text) as {
      format: string;
      schemaVersion: number;
      sourceSystem: string;
      supportedCategories: string[];
      datasets: Array<{ datasetId: string; category: string; includedFields: string[]; content: Record<string, unknown> }>;
      relationships: unknown[];
    };
    expect(parsed.format).toBe('mays.hr-workspace-exchange');
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.sourceSystem).toBe('mays-jobsearch');
    expect(parsed.supportedCategories).toEqual(['HR-JOB']);
    expect(parsed.datasets).toHaveLength(1);
    expect(parsed.datasets[0].datasetId).toBe('dataset-job-01');
    expect(parsed.datasets[0].includedFields).toEqual(['title']);
    expect(parsed.datasets[0].content).toEqual({ title: 'Cloud Engineer (synthetic)' });
    expect(parsed.relationships).toEqual([]);
  });

  it('W2-AC-02/03/04/05 selects multiple and all nine categories only by explicit actions', () => {
    const { container } = renderWorkspace();
    const selectAllCategories = container.querySelector<HTMLButtonElement>('[data-hr-data-select-all-categories]')!;
    const selectAllDatasets = container.querySelector<HTMLButtonElement>('[data-hr-data-select-all-datasets]')!;
    expect(selectAllDatasets).toBeDisabled();

    fireEvent.click(selectAllCategories);
    const topics = [...container.querySelectorAll<HTMLButtonElement>('[data-hr-data-category]')];
    expect(topics).toHaveLength(9);
    expect(topics.every((topic) => topic.getAttribute('aria-pressed') === 'true')).toBe(true);
    expect(container.querySelectorAll('[data-hr-dataset] input:checked')).toHaveLength(0);
    expect(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')).toBeDisabled();

    fireEvent.click(selectAllDatasets);
    const datasetChoices = [...container.querySelectorAll<HTMLInputElement>('[data-hr-dataset] > label input[type="checkbox"]')];
    expect(datasetChoices).toHaveLength(9);
    expect(datasetChoices.every((input) => input.checked)).toBe(true);
    expect(fieldCheckboxes(container, 'dataset-job-01').every((input) => !input.checked)).toBe(true);
    expect(container.querySelector('[data-hr-export-error="hr_mocef_selection_fields_empty"]')).toBeInTheDocument();

    for (const dataset of container.querySelectorAll<HTMLElement>('[data-hr-dataset]')) {
      for (const field of dataset.querySelectorAll<HTMLInputElement>('.hr-data-workspace__fields input[type="checkbox"]')) {
        if (!field.checked) fireEvent.click(field);
      }
    }
    expect(container.querySelector('[data-hr-export-validation="valid"]')).toBeInTheDocument();
    expect(container.querySelector('[data-hr-export-categories]')).toHaveTextContent('Recruiting');
    expect(container.querySelector('[data-hr-export-dataset-count]')).toHaveTextContent('9');
    expect(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')).toBeEnabled();
  });

  it('W2-AC-01/02 combined selection keeps only selected datasets, fields and top-level relationships', async () => {
    const { container } = renderWorkspace();
    selectDatasetAndFirstField(container, 'HR-JOB', 'dataset-job-01');
    fireEvent.click(categoryButton(container, 'HR-REQ'));
    fireEvent.click(datasetCheckbox(container, 'dataset-req-01'));
    // HR-REQ has one field in the fixture; select it explicitly.
    for (const field of fieldCheckboxes(container, 'dataset-req-01')) fireEvent.click(field);
    expect(container.querySelector('[data-hr-export-dataset-count]')).toHaveTextContent('2');
    expect(container.querySelector('[data-hr-export-validation="valid"]')).toBeInTheDocument();
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    const parsed = JSON.parse(await readBlob(downloads[0].blob!)) as {
      supportedCategories: string[];
      datasets: Array<{ datasetId: string }>;
      relationships: Array<{ relationshipId: string }>;
    };
    expect(parsed.supportedCategories).toEqual(['HR-JOB', 'HR-REQ']);
    expect(parsed.datasets.map((dataset) => dataset.datasetId)).toEqual(['dataset-job-01', 'dataset-req-01']);
    expect(parsed.relationships.map((relationship) => relationship.relationshipId)).toEqual(['rel-req-job']);
  });

  it('W2-AC-07/08 downloads MOCEF Markdown with one machine block and no auto-download', async () => {
    const { container } = renderWorkspace();
    selectDatasetAndFirstField(container, 'HR-JOB', 'dataset-job-01');
    fireEvent.click(container.querySelector<HTMLInputElement>('[data-hr-export-format="markdown"]')!);
    expect(container.querySelector('[data-hr-export-format-value]')).toHaveTextContent('MOCEF Markdown');
    expect(downloads).toHaveLength(0);
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    expect(downloads).toHaveLength(1);
    expect(downloads[0].fileName).toMatch(/^hr-mocef-export-[0-9A-Za-z-]+\.md$/);
    expect(downloads[0].blob?.type).toBe('text/markdown;charset=utf-8');
    const text = await readBlob(downloads[0].blob!);
    expect(text).toContain('## Maschinendaten');
    expect(text.match(/## Maschinendaten/g)).toHaveLength(1);
    expect(text).toContain('```json');
  });

  it('W2-AC-09/10 privacy P1: placeholder values are excluded by default and require checkbox + dialog + confirmation', async () => {
    const model = fixtureModel();
    const communication = model.datasets.find((dataset) => dataset.datasetId === 'dataset-communication-01')!;
    const templates = (communication.content as unknown as { templates: Array<Record<string, unknown>> }).templates;
    templates[0] = { ...templates[0], placeholderValues: { candidateName: 'Synthetic Candidate' } };
    const { container } = renderWorkspace(model, 'en');

    fireEvent.click(categoryButton(container, 'HR-COM'));
    fireEvent.click(datasetCheckbox(container, 'dataset-communication-01'));
    fireEvent.click(fieldCheckboxes(container, 'dataset-communication-01')[0]);
    expect(container.querySelector('[data-hr-export-validation="valid"]')).toBeInTheDocument();
    expect(container.querySelector('[data-hr-export-excluded-sensitive]')).toBeInTheDocument();
    expect(container.querySelector('[data-hr-data-preview-dataset="dataset-communication-01"]')).not.toHaveTextContent('Synthetic Candidate');
    const sensitiveCheckbox = container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')!;
    expect(sensitiveCheckbox).not.toBeChecked();
    expect(sensitiveCheckbox).toBeEnabled();
    expect(container.querySelector('[data-hr-export-privacy-default]')).toHaveTextContent('Sensitive placeholder values are not exported by default.');

    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    expect(downloads).toHaveLength(1);
    const defaultDocument = JSON.parse(await readBlob(downloads[0].blob!)) as {
      datasets: Array<{ content: { templates: Array<Record<string, unknown>> } }>;
    };
    expect(defaultDocument.datasets[0].content.templates[0]).not.toHaveProperty('placeholderValues');
    downloads.length = 0;

    fireEvent.click(sensitiveCheckbox);
    expect(sensitiveCheckbox).toBeChecked();
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    expect(downloads).toHaveLength(0);
    const dialog = container.querySelector<HTMLElement>('[data-hr-export-privacy-dialog]')!;
    expect(dialog).toHaveTextContent('Export sensitive placeholder values?');
    expect(dialog).toHaveTextContent('The export contains selected placeholder values from HR-COM. Confirm that you are allowed to include these values.');
    expect(within(dialog).getByRole('button', { name: 'Yes, export placeholder values' })).toBeInTheDocument();
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
    expect(cancel).toHaveFocus();
    fireEvent.click(cancel);
    expect(container.querySelector('[data-hr-export-privacy-dialog]')).not.toBeInTheDocument();
    expect(downloads).toHaveLength(0);

    // A selection change invalidates the opt-in/confirmation state.
    fireEvent.click(fieldCheckboxes(container, 'dataset-communication-01')[0]);
    expect(sensitiveCheckbox).not.toBeChecked();
    fireEvent.click(fieldCheckboxes(container, 'dataset-communication-01')[0]);
    fireEvent.click(sensitiveCheckbox);

    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-dialog-confirm]')!);
    expect(downloads).toHaveLength(1);
    const explicitDocument = JSON.parse(await readBlob(downloads[0].blob!)) as {
      datasets: Array<{ content: { templates: Array<Record<string, unknown>> } }>;
    };
    expect(explicitDocument.datasets[0].content.templates[0].placeholderValues).toEqual({ candidateName: 'Synthetic Candidate' });
  });

  it('W2-AC-16 uses the approved German privacy labels and dialog', () => {
    const model = fixtureModel();
    const communication = model.datasets.find((dataset) => dataset.datasetId === 'dataset-communication-01')!;
    const templates = (communication.content as unknown as { templates: Array<Record<string, unknown>> }).templates;
    templates[0] = { ...templates[0], placeholderValues: { candidateName: 'Synthetic Candidate' } };
    const { container } = renderWorkspace(model, 'de');
    fireEvent.click(categoryButton(container, 'HR-COM'));
    fireEvent.click(datasetCheckbox(container, 'dataset-communication-01'));
    fireEvent.click(fieldCheckboxes(container, 'dataset-communication-01')[0]);
    expect(container.querySelector('[data-hr-export-privacy-default]')).toHaveTextContent('Sensible Platzhalterwerte werden standardmäßig nicht exportiert.');
    const checkbox = container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')!;
    expect(checkbox.closest('label')).toHaveTextContent('Sensible HR-COM-Platzhalterwerte in den Export einschließen');
    fireEvent.click(checkbox);
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    const dialog = container.querySelector<HTMLElement>('[data-hr-export-privacy-dialog]')!;
    expect(dialog).toHaveTextContent('Sensible Platzhalterwerte exportieren?');
    expect(dialog).toHaveTextContent('Der Export enthält ausgewählte Platzhalterwerte aus HR-COM. Bitte bestätigen Sie, dass Sie diese Werte einschließen dürfen.');
    expect(within(dialog).getByRole('button', { name: 'Ja, Platzhalterwerte exportieren' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Abbrechen' })).toHaveFocus();
  });

  it('W2-AC-19 warns about content-internal reference gaps before download under OPTION_A', async () => {
    const { container } = renderWorkspace();
    selectDatasetAndFirstField(container, 'HR-REP', 'dataset-report-01');
    expect(container.querySelector('[data-hr-export-validation="valid"]')).toBeInTheDocument();
    const warning = container.querySelector<HTMLElement>('[data-hr-export-reference-warnings]');
    expect(warning).toBeInTheDocument();
    expect(warning).toHaveTextContent('dataset-report-01');
    expect(warning).toHaveTextContent('dataset-process-01');
    const download = container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!;
    expect(download).toBeEnabled();
    fireEvent.click(download);
    expect(downloads).toHaveLength(1);
    const parsed = JSON.parse(await readBlob(downloads[0].blob!)) as {
      datasets: Array<{ content: { metrics: Array<{ sourceDatasetIds: string[] }> } }>;
    };
    expect(parsed.datasets[0].content.metrics[0].sourceDatasetIds).toEqual(['dataset-process-01']);
  });

  it('W2-AC-11/12/13/14/15 handles stale selection, reset notices, errors and does not mutate inputs or call fetch', () => {
    const { container, rerender, model } = renderWorkspace();
    const before = structuredClone(model);
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    selectDatasetAndFirstField(container, 'HR-JOB', 'dataset-job-01');
    expect(container.querySelector('[data-hr-export-validation="valid"]')).toBeInTheDocument();

    rerender(
      <LangProvider>
        <HrDataWorkspace
          datasets={model.datasets}
          relationships={model.relationships}
          onNavigate={vi.fn()}
          selectionResetRequest={{ generation: 1, datasetIds: ['dataset-job-01'] }}
        />
      </LangProvider>,
    );
    expect(container.querySelector('[data-hr-data-preview-dataset="dataset-job-01"]')).not.toBeInTheDocument();
    expect(container.querySelector('[data-hr-export-selection-notice]')).toBeInTheDocument();
    expect(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')).toBeDisabled();
    expect(container.querySelector('[data-hr-export-empty-state]')).toBeInTheDocument();
    expect(model).toEqual(before);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('W2-AC-11 shows a visible error when local download preparation fails', () => {
    const { container } = renderWorkspace();
    selectDatasetAndFirstField(container, 'HR-JOB', 'dataset-job-01');
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => {
        throw new Error('object URL unavailable');
      }),
    });
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    expect(container.querySelector('[data-hr-export-download-status="error"]')).toHaveTextContent('The export could not be prepared');
    expect(container.querySelector('[data-hr-export-download-status="error"]')).toHaveAttribute('role', 'alert');
  });
});
