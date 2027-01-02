import { describe, expect, it } from 'vitest';
import { SYNTHETIC_HR_MOCEF_EXCHANGE_V1 } from './fixtures';
import { analyzeHrMocefImportFile, HR_MOCEF_IMPORT_MAX_BYTES, HrMocefImportError } from './importAnalysis';
import { serializeHrMocefJson, serializeHrMocefMarkdown } from './serializer';
import type { HrMocefExchangeV1 } from './types';

const fakeFile = (name: string, bytes: Uint8Array, size = bytes.byteLength) => ({
  name,
  size,
  arrayBuffer: async () => {
    const buffer = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buffer).set(bytes);
    return buffer;
  },
});

const fileForText = (name: string, text: string) => fakeFile(name, new TextEncoder().encode(text));

describe('HR MOCEF local import analysis', () => {
  it('accepts valid W2 JSON and reports limited semantic verification', async () => {
    const analysis = await analyzeHrMocefImportFile(fileForText('hr-export.json', serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1)));
    expect(analysis.format).toBe('json');
    expect(analysis.formatStatus).toBe('VALID');
    expect(analysis.contractStatus).toBe('VALID');
    expect(analysis.semanticStatus).toBe('NOT_FULLY_VERIFIED');
    expect(analysis.categoryCount).toBe(9);
    expect(analysis.datasetCount).toBe(SYNTHETIC_HR_MOCEF_EXCHANGE_V1.datasets.length);
    expect(analysis.validatedReferenceClasses).toContain('HR-PROC.steps[].id/dependsOn');
  });

  it('reports VALID for a single category with no uncovered content-reference classes', async () => {
    const document = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1) as HrMocefExchangeV1;
    const job = document.datasets.find((dataset) => dataset.category === 'HR-JOB');
    expect(job?.category).toBe('HR-JOB');
    if (!job || job.category !== 'HR-JOB') throw new Error('Synthetic HR-JOB dataset missing');
    document.datasets = [job];
    document.supportedCategories = ['HR-JOB'];
    document.relationships = [];
    delete document.visualizationContext;

    const analysis = await analyzeHrMocefImportFile(fileForText('single-category.json', serializeHrMocefJson(document)));
    expect(analysis.semanticStatus).toBe('VALID');
    expect(analysis.categoryCount).toBe(1);
  });

  it('accepts valid W2 Markdown and rejects extension/content mismatch', async () => {
    const markdown = serializeHrMocefMarkdown(SYNTHETIC_HR_MOCEF_EXCHANGE_V1);
    await expect(analyzeHrMocefImportFile(fileForText('hr-export.md', markdown)))
      .resolves.toMatchObject({ format: 'markdown', contractStatus: 'VALID' });
    await expect(analyzeHrMocefImportFile(fileForText('hr-export.json', markdown)))
      .rejects.toMatchObject({ stage: 'INVALID_FORMAT', code: 'EXTENSION_CONTENT_MISMATCH' });
  });

  it('requires a supported extension and rejects empty/oversized/invalid UTF-8 files', async () => {
    await expect(analyzeHrMocefImportFile(fileForText('hr-export.txt', '{}')))
      .rejects.toMatchObject({ code: 'UNSUPPORTED_EXTENSION' });
    await expect(analyzeHrMocefImportFile(fileForText('empty.json', '  \n')))
      .rejects.toMatchObject({ stage: 'INVALID_FILE', code: 'EMPTY_FILE' });
    await expect(analyzeHrMocefImportFile(fakeFile('large.json', new Uint8Array(0), HR_MOCEF_IMPORT_MAX_BYTES + 1)))
      .rejects.toMatchObject({ stage: 'INVALID_FILE', code: 'FILE_TOO_LARGE' });
    await expect(analyzeHrMocefImportFile(fakeFile('decoded-large.json', new Uint8Array(HR_MOCEF_IMPORT_MAX_BYTES + 1), 1)))
      .rejects.toMatchObject({ stage: 'INVALID_FILE', code: 'FILE_TOO_LARGE' });
    await expect(analyzeHrMocefImportFile(fakeFile('invalid.json', new Uint8Array([0xc3, 0x28]))))
      .rejects.toMatchObject({ stage: 'INVALID_FILE', code: 'INVALID_UTF8' });
  });

  it('normalizes one UTF-8 BOM and rejects a second leading BOM', async () => {
    const json = serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1);
    await expect(analyzeHrMocefImportFile(fileForText('bom.json', `\uFEFF${json}`)))
      .resolves.toMatchObject({ contractStatus: 'VALID' });
    await expect(analyzeHrMocefImportFile(fileForText('two-bom.json', `\uFEFF\uFEFF${json}`)))
      .rejects.toMatchObject({ stage: 'INVALID_FILE', code: 'MULTIPLE_BOM' });
  });

  it('returns fail-closed stage classifications without exposing parser content', async () => {
    await expect(analyzeHrMocefImportFile(fileForText('malformed.json', '{')))
      .rejects.toMatchObject({ stage: 'INVALID_FORMAT', code: 'INVALID_FORMAT' });
    await expect(analyzeHrMocefImportFile(fileForText('bad.json', '{"format":')))
      .rejects.toBeInstanceOf(HrMocefImportError);
    await expect(analyzeHrMocefImportFile(fileForText('bad.json', '{"format":')))
      .rejects.toMatchObject({ stage: 'INVALID_FORMAT', code: 'INVALID_FORMAT' });
    await expect(analyzeHrMocefImportFile(fileForText('wrong-version.json', JSON.stringify({ ...SYNTHETIC_HR_MOCEF_EXCHANGE_V1, schemaVersion: 999 }))))
      .rejects.toMatchObject({ stage: 'INVALID_FORMAT', code: 'INVALID_FORMAT' });
  });

  it('surfaces known HR-REP source gaps as warnings without claiming full integrity', async () => {
    const document = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1) as HrMocefExchangeV1;
    const report = document.datasets.find((dataset) => dataset.category === 'HR-REP');
    expect(report?.category).toBe('HR-REP');
    if (!report || report.category !== 'HR-REP') throw new Error('Synthetic HR-REP dataset missing');
    const metric = report.content.metrics?.[0];
    expect(metric).toBeDefined();
    if (!metric) throw new Error('Synthetic HR-REP metric missing');
    metric.sourceDatasetIds = ['missing-source-dataset'];

    const analysis = await analyzeHrMocefImportFile(fileForText('reference-gap.json', serializeHrMocefJson(document)));
    expect(analysis.semanticStatus).toBe('NOT_FULLY_VERIFIED');
    expect(analysis.findings).toContainEqual(expect.objectContaining({
      status: 'WARNING',
      datasetId: report.datasetId,
      field: 'metrics[].sourceDatasetIds',
      missingDatasetIds: ['missing-source-dataset'],
    }));
    expect(analysis.findings).toContainEqual(expect.objectContaining({
      status: 'NOT_FULLY_VERIFIED',
      field: 'metrics[].id (uniqueness)',
    }));
  });
});
