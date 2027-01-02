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

interface LayoutOptions {
  active?: boolean;
  selectionResetRequest?: { generation: number; datasetIds: string[] };
}

function workspaceTree(
  model: ReturnType<typeof fixtureModel>,
  onNavigate = vi.fn(),
  options: LayoutOptions = {},
) {
  return (
    <LangProvider>
      <HrDataWorkspace
        datasets={model.datasets}
        relationships={model.relationships}
        onNavigate={onNavigate}
        selectionResetRequest={options.selectionResetRequest ?? { generation: 0, datasetIds: [] }}
        active={options.active ?? true}
      />
    </LangProvider>
  );
}

function renderWorkspace(
  model = fixtureModel(),
  lang: 'de' | 'en' = 'en',
  options: LayoutOptions = {},
) {
  localStorage.setItem('mj-lang', lang);
  const onNavigate = vi.fn();
  const utils = render(workspaceTree(model, onNavigate, options));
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

function sensitiveFixtureModel() {
  const model = fixtureModel();
  const communication = model.datasets.find((dataset) => dataset.datasetId === 'dataset-communication-01')!;
  const templates = (communication.content as unknown as { templates: Array<Record<string, unknown>> }).templates;
  templates[0] = { ...templates[0], placeholderValues: { candidateName: 'Synthetic Candidate' } };
  return model;
}

function selectHrComTemplates(container: HTMLElement) {
  fireEvent.click(categoryButton(container, 'HR-COM'));
  fireEvent.click(datasetCheckbox(container, 'dataset-communication-01'));
  fireEvent.click(fieldCheckboxes(container, 'dataset-communication-01')[0]);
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
    vi.useRealTimers();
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
    expect(container.querySelector('[data-hr-export-format-value]')).toHaveTextContent('JSON (.json)');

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
    expect(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')).toBeDisabled();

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
    expect(container.querySelector('[data-hr-export-format-value]')).toHaveTextContent('MOCEF Markdown (.md)');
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

  it('W2-AC-19/TC-02 warns with category, dataset, reference field and missing references under OPTION_A', async () => {
    const { container } = renderWorkspace();
    selectDatasetAndFirstField(container, 'HR-REP', 'dataset-report-01');
    expect(container.querySelector('[data-hr-export-validation="valid"]')).toBeInTheDocument();
    const warning = container.querySelector<HTMLElement>('[data-hr-export-reference-warnings]');
    expect(warning).toBeInTheDocument();
    expect(warning).toHaveTextContent('Category');
    expect(warning).toHaveTextContent('HR-REP');
    expect(warning).toHaveTextContent('Dataset');
    expect(warning).toHaveTextContent('dataset-report-01');
    expect(warning).toHaveTextContent('Reference field');
    expect(warning).toHaveTextContent('metrics[].sourceDatasetIds');
    expect(warning).toHaveTextContent('Missing references');
    expect(warning).toHaveTextContent('dataset-process-01');
    expect(warning).not.toHaveTextContent('placeholderValues');
    const download = container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!;
    expect(download).toBeEnabled();
    fireEvent.click(download);
    expect(downloads).toHaveLength(1);
    const parsed = JSON.parse(await readBlob(downloads[0].blob!)) as {
      datasets: Array<{ content: { metrics: Array<{ sourceDatasetIds: string[] }> } }>;
    };
    expect(parsed.datasets[0].content.metrics[0].sourceDatasetIds).toEqual(['dataset-process-01']);
  });

  it('TC-02 renders German reference warning details without sensitive content', () => {
    const { container } = renderWorkspace(fixtureModel(), 'de');
    selectDatasetAndFirstField(container, 'HR-REP', 'dataset-report-01');
    const warning = container.querySelector<HTMLElement>('[data-hr-export-reference-warnings]')!;
    expect(warning).toHaveTextContent('Kategorie');
    expect(warning).toHaveTextContent('HR-REP');
    expect(warning).toHaveTextContent('Dataset');
    expect(warning).toHaveTextContent('dataset-report-01');
    expect(warning).toHaveTextContent('Referenzfeld');
    expect(warning).toHaveTextContent('metrics[].sourceDatasetIds');
    expect(warning).toHaveTextContent('Fehlende Referenzen');
    expect(warning).toHaveTextContent('dataset-process-01');
    expect(warning).not.toHaveTextContent('placeholderValues');
    expect(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')).toBeEnabled();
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
    expect(container.querySelector('[data-hr-export-selection-notice]')).toHaveTextContent('Selection updated.');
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

  it('TC-01 resets privacy opt-in when the module/workspace becomes inactive and closes a pending dialog without losing selection', () => {
    const model = sensitiveFixtureModel();
    const { container, rerender } = renderWorkspace(model, 'en', { active: true });
    selectHrComTemplates(container);
    fireEvent.click(container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')!);
    expect(container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')).toBeChecked();
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    expect(container.querySelector('[data-hr-export-privacy-dialog]')).toBeInTheDocument();

    rerender(workspaceTree(model, vi.fn(), { active: false }));
    expect(container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')).not.toBeChecked();
    expect(container.querySelector('[data-hr-export-privacy-dialog]')).not.toBeInTheDocument();
    expect(downloads).toHaveLength(0);
    expect(container.querySelector('[data-hr-data-preview-dataset="dataset-communication-01"]')).toBeInTheDocument();
    expect(fieldCheckboxes(container, 'dataset-communication-01')[0]).toBeChecked();

    rerender(workspaceTree(model, vi.fn(), { active: true }));
    expect(container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')).not.toBeChecked();
    expect(container.querySelector('[data-hr-export-validation="valid"]')).toBeInTheDocument();
  });

  it('TC-01 resets privacy opt-in on relevant data change and on reset request', () => {
    const model = sensitiveFixtureModel();
    const { container, rerender } = renderWorkspace(model, 'en');
    selectHrComTemplates(container);
    fireEvent.click(container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')!);
    expect(container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')).toBeChecked();

    const changed = structuredClone(model);
    const changedCommunication = changed.datasets.find((dataset) => dataset.datasetId === 'dataset-communication-01')!;
    const changedTemplates = (changedCommunication.content as unknown as { templates: Array<Record<string, unknown>> }).templates;
    changedTemplates[0] = { ...changedTemplates[0], subject: 'Updated synthetic subject' };
    rerender(workspaceTree(changed));
    expect(container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')).not.toBeChecked();
    expect(container.querySelector('[data-hr-data-preview-dataset="dataset-communication-01"]')).toHaveTextContent('Updated synthetic subject');
    expect(container.querySelector('[data-hr-export-selection-notice]')).not.toBeInTheDocument();

    fireEvent.click(container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')!);
    expect(container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')).toBeChecked();
    rerender(workspaceTree(changed, vi.fn(), {
      selectionResetRequest: { generation: 1, datasetIds: ['dataset-job-01'] },
    }));
    expect(container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')).not.toBeChecked();
    expect(container.querySelector('[data-hr-data-preview-dataset="dataset-communication-01"]')).toBeInTheDocument();
  });

  it('TC-01/TC-05 resets privacy opt-in on dataset selection change and on field selection change', () => {
    const model = sensitiveFixtureModel();
    const { container } = renderWorkspace(model, 'en');
    selectHrComTemplates(container);
    const checkbox = () => container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')!;
    fireEvent.click(checkbox());
    expect(checkbox()).toBeChecked();
    fireEvent.click(datasetCheckbox(container, 'dataset-communication-01'));
    expect(checkbox()).not.toBeChecked();
    fireEvent.click(datasetCheckbox(container, 'dataset-communication-01'));
    fireEvent.click(fieldCheckboxes(container, 'dataset-communication-01')[0]);
    expect(checkbox()).not.toBeChecked();
    fireEvent.click(checkbox());
    expect(checkbox()).toBeChecked();
    fireEvent.click(fieldCheckboxes(container, 'dataset-communication-01')[0]);
    expect(checkbox()).not.toBeChecked();
  });

  it('TC-03 shows the stale selection status only after actual read-model pruning and keeps valid selections', () => {
    const model = fixtureModel();
    const { container, rerender } = renderWorkspace(model, 'en');
    selectDatasetAndFirstField(container, 'HR-JOB', 'dataset-job-01');
    fireEvent.click(categoryButton(container, 'HR-COM'));
    fireEvent.click(datasetCheckbox(container, 'dataset-communication-01'));
    fireEvent.click(fieldCheckboxes(container, 'dataset-communication-01')[0]);
    expect(container.querySelector('[data-hr-export-validation="valid"]')).toBeInTheDocument();
    expect(container.querySelector('[data-hr-export-selection-notice]')).not.toBeInTheDocument();

    const changed = structuredClone(model);
    const changedCommunication = changed.datasets.find((dataset) => dataset.datasetId === 'dataset-communication-01')!;
    const changedTemplates = (changedCommunication.content as unknown as { templates: Array<Record<string, unknown>> }).templates;
    changedTemplates[0] = { ...changedTemplates[0], subject: 'Changed without pruning' };
    rerender(workspaceTree(changed));
    expect(container.querySelector('[data-hr-export-selection-notice]')).not.toBeInTheDocument();
    expect(container.querySelector('[data-hr-export-validation="valid"]')).toBeInTheDocument();

    const pruned = {
      datasets: changed.datasets.filter((dataset) => dataset.datasetId !== 'dataset-communication-01'),
      relationships: changed.relationships.filter(
        (relationship) => relationship.fromDatasetId !== 'dataset-communication-01'
          && relationship.toDatasetId !== 'dataset-communication-01',
      ),
    };
    rerender(workspaceTree(pruned));
    expect(container.querySelector('[data-hr-data-preview-dataset="dataset-communication-01"]')).not.toBeInTheDocument();
    expect(container.querySelector('[data-hr-data-preview-dataset="dataset-job-01"]')).toBeInTheDocument();
    expect(fieldCheckboxes(container, 'dataset-job-01')[0]).toBeChecked();
    expect(container.querySelector('[data-hr-export-validation="valid"]')).toBeInTheDocument();
    expect(container.querySelector('[data-hr-export-download]')).toBeEnabled();
    expect(container.querySelector('[data-hr-export-selection-notice]')).toHaveTextContent('Selection updated.');
  });

  it('TC-03 keeps the German stale selection status exact', () => {
    const model = fixtureModel();
    const { container, rerender } = renderWorkspace(model, 'de');
    selectDatasetAndFirstField(container, 'HR-COM', 'dataset-communication-01');
    const pruned = {
      datasets: model.datasets.filter((dataset) => dataset.datasetId !== 'dataset-communication-01'),
      relationships: model.relationships.filter(
        (relationship) => relationship.fromDatasetId !== 'dataset-communication-01'
          && relationship.toDatasetId !== 'dataset-communication-01',
      ),
    };
    rerender(workspaceTree(pruned));
    expect(container.querySelector('[data-hr-export-selection-notice]')).toHaveTextContent('Auswahl aktualisiert.');
  });

  it('TC-04 shows the actual file extension in preview and preserves download extensions in German', () => {
    const { container } = renderWorkspace(undefined, 'de');
    selectDatasetAndFirstField(container, 'HR-JOB', 'dataset-job-01');
    expect(container.querySelector('[data-hr-export-format-value]')).toHaveTextContent('JSON (.json)');
    fireEvent.click(container.querySelector<HTMLInputElement>('[data-hr-export-format="markdown"]')!);
    expect(container.querySelector('[data-hr-export-format-value]')).toHaveTextContent('MOCEF-Markdown (.md)');
    expect(container.querySelector('[data-hr-export-format="markdown"]')?.closest('label')).toHaveTextContent('MOCEF-Markdown (.md)');
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    expect(downloads[0].fileName).toMatch(/\.md$/);
  });

  it('TC-05 object URL cleanup covers Escape, cancel, renewed download, normal download and anchor failure', () => {
    const model = sensitiveFixtureModel();
    const { container } = renderWorkspace(model, 'en');
    selectHrComTemplates(container);
    const sensitiveCheckbox = container.querySelector<HTMLInputElement>('[data-hr-export-include-sensitive]')!;
    fireEvent.click(sensitiveCheckbox);
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    expect(container.querySelector('[data-hr-export-privacy-dialog]')).toBeInTheDocument();
    expect(vi.mocked(URL.createObjectURL)).not.toHaveBeenCalled();

    fireEvent.keyDown(container.querySelector('[data-hr-export-privacy-dialog]')!, { key: 'Escape' });
    expect(container.querySelector('[data-hr-export-privacy-dialog]')).not.toBeInTheDocument();
    expect(vi.mocked(URL.createObjectURL)).not.toHaveBeenCalled();

    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-dialog-cancel]')!);
    expect(container.querySelector('[data-hr-export-privacy-dialog]')).not.toBeInTheDocument();
    expect(vi.mocked(URL.createObjectURL)).not.toHaveBeenCalled();

    vi.useFakeTimers();
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-dialog-confirm]')!);
    expect(downloads).toHaveLength(1);
    expect(vi.mocked(URL.createObjectURL)).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll('a[download]')).toHaveLength(0);
    expect(vi.mocked(URL.revokeObjectURL)).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(vi.mocked(URL.revokeObjectURL)).toHaveBeenCalledWith('blob:hr-mocef-w2-test');
    vi.useRealTimers();

    const before = vi.mocked(URL.createObjectURL).mock.calls.length;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementationOnce(() => {
      throw new Error('anchor click blocked');
    });
    vi.useFakeTimers();
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-dialog-confirm]')!);
    expect(container.querySelector('[data-hr-export-download-status="error"]')).toHaveTextContent('The export could not be prepared');
    expect(vi.mocked(URL.createObjectURL).mock.calls.length).toBe(before + 1);
    expect(document.querySelectorAll('a[download]')).toHaveLength(0);
    vi.advanceTimersByTime(1000);
    expect(vi.mocked(URL.revokeObjectURL)).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it('TC-05 oversize export reports a safe error and never triggers a download', () => {
    const model = fixtureModel();
    const communication = model.datasets.find((dataset) => dataset.datasetId === 'dataset-communication-01')!;
    const template = (communication.content as unknown as { templates: Array<Record<string, unknown>> }).templates[0]!;
    const marker = 'SyntheticSecretMarker';
    const body = `${'S'.repeat(50_000 - marker.length)}${marker}`;
    communication.includedFields = ['templates'];
    communication.content = {
      templates: Array.from({ length: 22 }, (_, index) => ({
        ...template,
        templateId: `bulk-${index}`,
        subject: 'Synthetic bulk template',
        body,
      })),
    } as unknown as typeof communication.content;

    const { container } = renderWorkspace(model, 'en');
    selectHrComTemplates(container);
    expect(container.querySelector('[data-hr-export-validation="valid"]')).toBeInTheDocument();
    fireEvent.click(container.querySelector<HTMLButtonElement>('[data-hr-export-download]')!);
    const error = container.querySelector<HTMLElement>('[data-hr-export-download-status="error"]');
    expect(error).toBeInTheDocument();
    expect(error).toHaveTextContent('The export exceeds the 1 MB MOCEF limit');
    expect(error).not.toHaveTextContent(marker);
    expect(downloads).toHaveLength(0);
    expect(vi.mocked(URL.createObjectURL)).not.toHaveBeenCalled();
    expect(document.querySelectorAll('a[download]')).toHaveLength(0);
  });
});
