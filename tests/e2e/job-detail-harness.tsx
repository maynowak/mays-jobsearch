import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider } from '../../src/i18n';
import JobDetailDialog from '../../src/components/JobDetailDialog';
import type { Job } from '../../src/types';

const params = new URLSearchParams(window.location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'de';
localStorage.setItem('mj-lang', lang);

const LONG = `${'Anfang der Stellenbeschreibung. '.repeat(30)}MITTE ${'Mittlerer Abschnitt mit Aufgaben und Anforderungen. '.repeat(40)}ENDE der Stellenbeschreibung.`;

const job = {
  slug: 'responsiv-1',
  title: 'Senior Frontend Engineer (React)',
  company_name: 'Nordlicht Systems GmbH',
  location: ['Berlin'],
  remote: true,
  tags: ['react', 'typescript'],
  url: 'https://example.invalid/job/1',
  source: ['arbeitnow'],
  description: `<p>${LONG}</p>`,
  descriptionPlain: LONG,
} as unknown as Job;

function Harness() {
  const [open, setOpen] = useState(true);
  return (
    <>
      {open && <JobDetailDialog job={job} onClose={() => setOpen(false)} onGenerateLetter={() => undefined} />}
      {!open && <button type="button" onClick={() => setOpen(true)}>reopen</button>}
    </>
  );
}

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>
      <Harness />
    </LangProvider>
  </StrictMode>,
);
