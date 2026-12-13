import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider } from '../../src/i18n';
import MocefHelpDialog from '../../src/components/MocefHelpDialog';

const params = new URLSearchParams(window.location.search);
localStorage.setItem('mj-lang', params.get('lang') === 'en' ? 'en' : 'de');

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>
      <MocefHelpDialog onClose={() => undefined} />
    </LangProvider>
  </StrictMode>,
);
