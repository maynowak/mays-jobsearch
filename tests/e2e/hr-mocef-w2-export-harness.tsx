import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider } from '../../src/i18n';
import HrDataWorkspace from '../../src/components/HrDataWorkspace';
import { SYNTHETIC_HR_MOCEF_EXCHANGE_V1 } from '../../src/lib/mocef/hr/fixtures';
import type { HrMocefDataset, HrMocefRelationship } from '../../src/lib/mocef/hr/types';

const params = new URLSearchParams(window.location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'de';
localStorage.setItem('mj-lang', lang);

const fixture = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1);
const datasets = fixture.datasets as unknown as HrMocefDataset[];
const communication = datasets.find((dataset) => dataset.datasetId === 'dataset-communication-01');
if (communication) {
  const templates = (communication.content as unknown as { templates: Array<Record<string, unknown>> }).templates;
  templates[0] = {
    ...templates[0],
    placeholderValues: { candidateName: 'Synthetic Candidate' },
  };
}
const relationships = fixture.relationships as unknown as HrMocefRelationship[];

function Harness() {
  const [resetRequest, setResetRequest] = useState({ generation: 0, datasetIds: [] as string[] });
  return (
    <main>
      <button
        type="button"
        data-harness-reset
        onClick={() => setResetRequest((current) => ({
          generation: current.generation + 1,
          datasetIds: ['dataset-job-01'],
        }))}
      >
        Reset seeded HR dataset
      </button>
      <HrDataWorkspace
        datasets={datasets}
        relationships={relationships}
        onNavigate={() => undefined}
        selectionResetRequest={resetRequest}
      />
    </main>
  );
}

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>
      <Harness />
    </LangProvider>
  </StrictMode>,
);
