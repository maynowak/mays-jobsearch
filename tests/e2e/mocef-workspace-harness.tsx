import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider } from '../../src/i18n';
import MocefExchangeWorkspace from '../../src/components/MocefExchangeWorkspace';
import { createSessionApplicationRepository } from '../../src/lib/applications/sessionRepository';
import { serializeApplicationDocument } from '../../src/lib/mocef/serializer';

const params = new URLSearchParams(window.location.search);
localStorage.setItem('mj-lang', params.get('lang') === 'en' ? 'en' : 'de');

const repository = createSessionApplicationRepository({ initial: [] });

const sample = serializeApplicationDocument({
  format: 'mays.application-exchange',
  schemaVersion: 1,
  kind: 'changes',
  documentId: 'fa02-visual-acceptance',
  generatedAt: '2026-12-13T09:00:00Z',
  language: 'de',
  producer: { kind: 'human' },
  exportScope: 'changes_only',
  snapshot: [],
  operations: [
    {
      operationId: 'create-ui-1',
      op: 'create',
      input: {
        job: {
          jobId: 'fa02-job-1',
          title: 'Frontend Engineer (React)',
          companyName: 'Nordlicht Systems GmbH',
          location: ['Berlin'],
          source: ['manual'],
          jobOrigin: 'manual',
        },
      },
    },
    {
      operationId: 'create-ui-2',
      op: 'create',
      input: {
        job: {
          jobId: 'fa02-job-2',
          title: 'Platform Engineer',
          companyName: 'Havelwerk Digital',
          location: ['Potsdam'],
          source: ['manual'],
          jobOrigin: 'manual',
        },
      },
    },
  ],
} as never);

(window as unknown as { __mocefSample: string }).__mocefSample = sample;

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>
      <MocefExchangeWorkspace
        repository={repository}
        applications={[]}
        storageMode="session"
        onChanged={() => undefined}
      />
    </LangProvider>
  </StrictMode>,
);
