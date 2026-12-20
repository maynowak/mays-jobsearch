// JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F: owner acceptance criterion —
// "Jede vom eigenen System exportierte, unterstützte Markdown-Datei muss
// wieder erkannt und dem richtigen Importverfahren zugeordnet werden können."
//
// All fixtures below come from the REAL production export functions
// (src/lib/mocef/export.ts, src/lib/career/contextExchange.ts), except the
// changes document: there is no dedicated changes exporter, so it is synthetic
// / manually built on the basis of a real stored application ID and version
// and validated by the production parser/serializer. Detection is
// content-only: detectExchangeImport takes the Markdown text and never a file
// name, so each file must be recognized purely by its validated content.

import { describe, expect, it } from 'vitest';
import {
  buildChangesTemplate,
  buildConflictReport,
  buildPortfolioFiles,
  buildSyntheticExample,
  buildTemplate,
} from '../mocef/export';
import { parseMocefMarkdown } from '../mocef/parser';
import { serializeApplicationDocument } from '../mocef/serializer';
import type { MocefApplicationDocument } from '../mocef/types';
import {
  exportCareerContextMarkdown,
  parseAndPreviewCareerContextMarkdown,
} from '../career/contextExchange';
import { createCareerContext } from '../career/knowledge';
import {
  createSessionApplication,
  type SessionApplicationV1,
} from '../applications/sessionApplications';
import { detectExchangeImport } from './exchangeImportDetection';

function application(localId: string): SessionApplicationV1 {
  return createSessionApplication({
    localId,
    now: '2026-12-08T09:00:00Z',
    job: {
      jobId: `roundtrip-job-${localId}`,
      title: `Roundtrip Job ${localId}`,
      companyName: 'Roundtrip GmbH',
      location: ['Berlin'],
      source: ['manual'],
      jobOrigin: 'manual',
    },
    coverLetter: 'Roundtrip cover letter draft',
  });
}

function careerBase() {
  return createCareerContext({
    documentId: 'roundtrip-career',
    language: 'de',
    asOf: '2026-12-08',
  });
}

function expectValidMocef(
  markdown: string,
  kind: MocefApplicationDocument['kind'],
): void {
  expect(detectExchangeImport(markdown)).toEqual({
    status: 'valid',
    format: 'mocef',
    kind,
    target: 'mocef',
  });
  // The production parser accepts the same bytes — detection never weakens it.
  expect(parseMocefMarkdown(markdown).kind).toBe(kind);
}

function expectValidCareer(markdown: string): void {
  expect(detectExchangeImport(markdown)).toEqual({
    status: 'valid',
    format: 'career-context',
    kind: 'career-context',
    target: 'career-context',
  });
}

describe('01F acceptance — self-exported Markdown files roundtrip through content-only detection', () => {
  it('detects the full_authorized portfolio export as a read-only MOCEF comparison', () => {
    const files = buildPortfolioFiles(
      [application('portfolio-1'), application('portfolio-2')],
      'session',
      'full_authorized',
    );
    expect(files).toHaveLength(1);
    expectValidMocef(files[0].markdown, 'portfolio');
  });

  it('detects a selected_fields portfolio export with explicitly selected groups', () => {
    const files = buildPortfolioFiles([application('portfolio-selected')], 'session', 'selected_fields', {
      includeContact: true,
      includeNotes: true,
      includeCoverLetters: true,
      includeHistory: true,
    });
    expect(files).toHaveLength(1);
    expectValidMocef(files[0].markdown, 'portfolio');
  });

  it('detects a summaryOnly portfolio export', () => {
    const files = buildPortfolioFiles([application('portfolio-summary')], 'session', 'selected_fields', {
      summaryOnly: true,
      includeNotes: true,
      includeContact: true,
    });
    expect(files).toHaveLength(1);
    expectValidMocef(files[0].markdown, 'portfolio');
  });

  it('detects the empty portfolio export', () => {
    const files = buildPortfolioFiles([], 'session', 'full_authorized');
    expect(files).toHaveLength(1);
    expectValidMocef(files[0].markdown, 'portfolio');
  });

  it('detects every part of a multi-part portfolio export', () => {
    // Three applications whose history pushes each single part above the
    // split budget, so buildPortfolioFiles must produce multiple parts.
    const bigHistoryApp = (localId: string): SessionApplicationV1 => {
      const base = application(localId);
      const history = Array.from({ length: 170 }, (_, index) => ({
        kind: 'note' as const,
        id: `${localId}-note-${index}`,
        at: '2026-06-01T10:00:00Z',
        text: `Synthetic history note ${index} `.padEnd(3500, 'x'),
      }));
      return { ...base, history };
    };

    const files = buildPortfolioFiles(
      [bigHistoryApp('part-a'), bigHistoryApp('part-b'), bigHistoryApp('part-c')],
      'session',
      'full_authorized',
      { includeHistory: true },
    );
    expect(files.length).toBeGreaterThan(1);
    files.forEach((file, index) => {
      expectValidMocef(file.markdown, 'portfolio');
      expect(file.part).toBe(index + 1);
      expect(file.totalParts).toBe(files.length);
      expect(file.document.extensions?.['mays.partition']).toEqual({
        part: index + 1,
        totalParts: files.length,
        storage: 'session',
      });
    });
  });

  it('detects the AI authoring template (de and en) as a template, never an import', () => {
    expectValidMocef(buildTemplate('de').markdown, 'template');
    expectValidMocef(buildTemplate('en').markdown, 'template');
  });

  it('detects the changes template as a template', () => {
    const file = buildChangesTemplate([application('changes-template-1')], 'session');
    expectValidMocef(file.markdown, 'template');
  });

  it('detects the downloadable synthetic example as a read-only MOCEF portfolio', () => {
    const file = buildSyntheticExample();
    expect(file.fileName).toBe('mocef-synthetic-example.md');
    expectValidMocef(file.markdown, 'portfolio');
  });

  it('detects the conflict report as a read-only conflict document', () => {
    const report = buildConflictReport({
      storage: 'session',
      targetId: 'roundtrip-target',
      expectedVersion: 2,
      actualVersion: 1,
      operationId: 'roundtrip-op-1',
      safeReason: 'Import blocked (version_conflict)',
    });
    expectValidMocef(report.markdown, 'conflict');
  });

  it('detects a synthetic changes document referencing a real stored application ID and version', () => {
    const target = application('changes-target');
    const changes: MocefApplicationDocument = {
      format: 'mays.application-exchange',
      schemaVersion: 1,
      kind: 'changes',
      documentId: 'roundtrip-changes',
      generatedAt: '2026-12-08T11:00:00Z',
      language: 'de',
      producer: { kind: 'human' },
      exportScope: 'changes_only',
      snapshot: [],
      operations: [
        {
          operationId: 'roundtrip-update-op',
          op: 'update',
          target: { storage: 'session', id: target.localId },
          expectedVersion: target.version,
          changes: { notes: 'Roundtrip note from a synthetic changes document' },
        },
      ],
      extensions: {},
    };
    expectValidMocef(serializeApplicationDocument(changes), 'changes');
  });

  it('detects career-context exports with and without locators and previews them', () => {
    const base = careerBase();
    const withoutLocator = exportCareerContextMarkdown(base, { includeLocator: false });
    const withLocator = exportCareerContextMarkdown(base, { includeLocator: true });

    expectValidCareer(withoutLocator);
    expectValidCareer(withLocator);

    // Kontextvorschau: the exported file previews without errors or conflicts.
    const preview = parseAndPreviewCareerContextMarkdown(base, withoutLocator);
    expect(preview.errors).toHaveLength(0);
    expect(preview.conflicts).toHaveLength(0);
  });
});
