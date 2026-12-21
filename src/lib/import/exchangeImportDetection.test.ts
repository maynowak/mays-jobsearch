import { describe, expect, it } from 'vitest';
import {
  detectExchangeImport,
  type ExchangeImportFilePayload,
} from './exchangeImportDetection';
import { exportCareerContextMarkdown } from '../career/contextExchange';
import { createCareerContext } from '../career/knowledge';
import { serializeApplicationDocument } from '../mocef/serializer';
import type { MocefApplicationDocument } from '../mocef/types';

function document(
  kind: MocefApplicationDocument['kind'],
  extra: Partial<MocefApplicationDocument> = {},
): MocefApplicationDocument {
  const base: MocefApplicationDocument = {
    format: 'mays.application-exchange',
    schemaVersion: 1,
    kind,
    documentId: `detect-${kind}`,
    generatedAt: '2026-12-08T11:00:00Z',
    language: 'de',
    producer: { kind: 'human' },
    exportScope:
      kind === 'template'
        ? 'template'
        : kind === 'changes'
          ? 'changes_only'
          : kind === 'conflict'
            ? 'conflict_report'
            : 'selected_fields',
    snapshot: [],
    operations:
      kind === 'changes'
        ? [
            {
              operationId: 'detect-op-1',
              op: 'create',
              input: {
                job: {
                  jobId: 'detect-job-1',
                  title: 'Detect Job',
                  companyName: 'Detect GmbH',
                  location: ['Berlin'],
                  source: ['manual'],
                  jobOrigin: 'manual',
                },
              },
            } as MocefApplicationDocument['operations'][number],
          ]
        : [],
    extensions: {},
    ...(kind === 'conflict'
      ? { conflict: { target: { storage: 'session' as const, id: 'detect-conflict' }, safeReason: 'detect test' } }
      : {}),
    ...extra,
  };
  return base;
}

function careerMarkdown(): string {
  return exportCareerContextMarkdown(
    createCareerContext({ documentId: 'detect-career', language: 'de', asOf: '2026-12-08' }),
  );
}

function payload(name: string, markdown: string): ExchangeImportFilePayload {
  return { name, size: markdown.length, markdown };
}

describe('detectExchangeImport — content-only detection via the existing validators', () => {
  it('detects a valid MOCEF portfolio document as a MOCEF import', () => {
    const markdown = serializeApplicationDocument(document('portfolio'));
    expect(detectExchangeImport(markdown)).toEqual({
      status: 'valid',
      format: 'mocef',
      kind: 'portfolio',
      target: 'mocef',
    });
  });

  it('detects a valid MOCEF changes document as a MOCEF import', () => {
    const markdown = serializeApplicationDocument(document('changes'));
    expect(detectExchangeImport(markdown)).toEqual({
      status: 'valid',
      format: 'mocef',
      kind: 'changes',
      target: 'mocef',
    });
  });

  it('detects a valid MOCEF template document as a MOCEF import', () => {
    const markdown = serializeApplicationDocument(document('template'));
    expect(detectExchangeImport(markdown)).toEqual({
      status: 'valid',
      format: 'mocef',
      kind: 'template',
      target: 'mocef',
    });
  });

  it('detects a valid MOCEF conflict report as a MOCEF import', () => {
    const markdown = serializeApplicationDocument(document('conflict'));
    expect(detectExchangeImport(markdown)).toEqual({
      status: 'valid',
      format: 'mocef',
      kind: 'conflict',
      target: 'mocef',
    });
  });

  it('detects a valid career-context export as a career-context import', () => {
    const markdown = careerMarkdown();
    expect(detectExchangeImport(markdown)).toEqual({
      status: 'valid',
      format: 'career-context',
      kind: 'career-context',
      target: 'career-context',
    });
  });

  it('accepts a MOCEF-envelope career document only with full career validation', () => {
    const context = createCareerContext({ documentId: 'detect-envelope', language: 'de', asOf: '2026-12-08' });
    const envelope = `# Kontext\n\n## Maschinendaten\n\n\`\`\`json\n${JSON.stringify(context, null, 2)}\n\`\`\`\n`;
    // Passes the MOCEF envelope validation (kind "career-context") but the
    // full career-context validation must still reject it.
    const envelopeOnly = { ...context, facts: [{ category: 'skill' }] };
    const brokenEnvelope = `# Kontext\n\n## Maschinendaten\n\n\`\`\`json\n${JSON.stringify(envelopeOnly, null, 2)}\n\`\`\`\n`;

    expect(detectExchangeImport(envelope)).toEqual({
      status: 'valid',
      format: 'career-context',
      kind: 'career-context',
      target: 'career-context',
    });
    const detected = detectExchangeImport(brokenEnvelope);
    expect(detected.status).toBe('invalid');
    expect(detected.target).toBeNull();
    expect(detected.kind).toBeNull();
    expect(detected.errorKey).toBe('career.context.issue.structure');
  });

  it('reports invalid content with a concrete cause instead of a guess', () => {
    const plain = detectExchangeImport('kein MOCEF-Inhalt und kein JSON-Block');
    expect(plain.status).toBe('invalid');
    expect(plain.format).toBeNull();
    expect(plain.target).toBeNull();
    expect(plain.kind).toBeNull();
    expect(plain.errorKey).toBe('career.context.issue.jsonBlocks');

    const brokenJson = detectExchangeImport('## Maschinendaten\n\n```json\n{bad\n```\n');
    expect(brokenJson.status).toBe('invalid');
    expect(brokenJson.errorKey).toBe('mocef.import.error.json');

    const wrongSchema = detectExchangeImport(careerMarkdown().replace('"schemaVersion": 1', '"schemaVersion": 99'));
    expect(wrongSchema.status).toBe('invalid');
    expect(wrongSchema.errorKey).toBe('career.context.issue.schemaVersion');
  });

  it('names the expected missing machine block per current area without changing the detection result', () => {
    const prose = 'kein MOCEF-Inhalt und kein JSON-Block';
    const neutral = detectExchangeImport(prose);
    const inMocef = detectExchangeImport(prose, 'mocef');
    const inCareer = detectExchangeImport(prose, 'career-context');

    // Status, format, kind and target stay identical for the same content;
    // only the error UX key follows the area that selected the file.
    const withoutKey = (result: ReturnType<typeof detectExchangeImport>) => ({
      status: result.status,
      format: result.format,
      kind: result.kind,
      target: result.target,
    });
    expect(withoutKey(inMocef)).toEqual(withoutKey(neutral));
    expect(withoutKey(inCareer)).toEqual(withoutKey(neutral));

    expect(neutral.errorKey).toBe('career.context.issue.jsonBlocks');
    expect(inCareer.errorKey).toBe('career.context.issue.jsonBlocks');
    expect(inMocef.errorKey).toBe('mocef.import.error.missingBlock');

    // Concrete MOCEF validation failures keep their MOCEF cause in both areas.
    const brokenJson = '## Maschinendaten\n\n```json\n{bad\n```\n';
    expect(detectExchangeImport(brokenJson, 'mocef').errorKey).toBe('mocef.import.error.json');
    expect(detectExchangeImport(brokenJson, 'career-context').errorKey).toBe('mocef.import.error.json');
  });

  it('keeps strict MOCEF validation: owner-owned fields are rejected', () => {
    const markdown = serializeApplicationDocument(
      document('portfolio', {
        snapshot: [
          {
            applicationId: 'detect-owner',
            version: 1,
            ownerId: 'forbidden-owner',
            job: {
              jobId: 'detect-job-owner',
              title: 'Owner Job',
              companyName: 'Owner GmbH',
              location: ['Berlin'],
              source: ['manual'],
              jobOrigin: 'manual',
            },
            status: 'draft',
          } as unknown as MocefApplicationDocument['snapshot'][number],
        ],
      }),
    );
    const detected = detectExchangeImport(markdown);
    expect(detected.status).toBe('invalid');
    expect(detected.errorKey).toBe('mocef.import.error.owner');
  });

  it('never uses a file name: identical content is detected identically', () => {
    const career = careerMarkdown();
    const mocef = serializeApplicationDocument(document('changes'));

    // Misleading names around the same content must not change anything:
    // the detector only ever sees the Markdown content.
    const careerAsMocefName = payload('mocef-export.md', career);
    const mocefAsCareerName = payload('career-context.md', mocef);

    expect(detectExchangeImport(careerAsMocefName.markdown)).toEqual({
      status: 'valid',
      format: 'career-context',
      kind: 'career-context',
      target: 'career-context',
    });
    expect(detectExchangeImport(mocefAsCareerName.markdown)).toEqual({
      status: 'valid',
      format: 'mocef',
      kind: 'changes',
      target: 'mocef',
    });
    expect(detectExchangeImport(career)).toEqual(detectExchangeImport(career));
    expect(detectExchangeImport(mocef)).toEqual(detectExchangeImport(mocef));
  });
});
