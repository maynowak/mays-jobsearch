import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider } from '../../src/i18n';
import { CareerContextExchange } from '../../src/components/CareerContextExchange';
import { createCareerContext, type CareerContextV1 } from '../../src/lib/career/knowledge';
import { exportCareerContextMarkdown } from '../../src/lib/career/contextExchange';

const params = new URLSearchParams(window.location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'de';
localStorage.setItem('mj-lang', lang);

type Hook = { exported: string; applied: CareerContextV1 | null };
const hook: Hook = { exported: '', applied: null };
(window as unknown as { __career: Hook }).__career = hook;

function Harness() {
  const [context, setContext] = useState<CareerContextV1>(() =>
    createCareerContext({ documentId: 'fa04-roundtrip', language: lang as 'de' | 'en', asOf: '2026-12-13' }),
  );
  // Export the current context once so the test can feed it back.
  if (!hook.exported) {
    hook.exported = exportCareerContextMarkdown(context);
  }
  return (
    <CareerContextExchange
      baseContext={context}
      onApply={(next) => {
        hook.applied = next;
        setContext(next);
        hook.exported = exportCareerContextMarkdown(next);
      }}
    />
  );
}

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>
      <Harness />
    </LangProvider>
  </StrictMode>,
);
