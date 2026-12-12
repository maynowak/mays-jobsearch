/**
 * JM-UX-RESULTS-RESTORE-01 — isolated Results harness.
 *
 * Renders the real Results component with synthetic data so the results
 * layout can be measured and captured deterministically at fixed viewports.
 * No API, no AI, no network: the component only ever sees already-loaded data.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider } from '../../src/i18n';
import Results from '../../src/components/Results';
import type { Job, Match } from '../../src/types';

type Mode = 'mixed' | 'found-only' | 'scored-only' | 'empty';

const params = new URLSearchParams(window.location.search);
const mode = (params.get('mode') ?? 'mixed') as Mode;
const view = params.get('view') === 'list' ? 'list' : 'grid';
const lang = params.get('lang') === 'en' ? 'en' : 'de';

localStorage.setItem('mj-lang', lang);
localStorage.setItem('mj-results-view', view);

const COMPANIES = [
  'Nordlicht Systems GmbH',
  'Bergmann & Partner Consulting',
  'Havelwerk Digital',
  'Kranich Analytics AG',
  'Spreefeld Robotics',
];

const TITLES = [
  'Senior Frontend Engineer (React)',
  'Fullstack Entwickler:in TypeScript',
  'Platform Engineer Kubernetes',
  'Data Engineer (Python / dbt)',
  'Produktdesigner:in UX',
  'QA Automation Engineer',
  'Backend Entwickler:in Node.js',
  'Cloud Security Engineer',
  'Technical Writer',
  'Scrum Master',
];

function makeJob(index: number): Job {
  const title = `${TITLES[index % TITLES.length]} — Stelle ${index + 1}`;
  return {
    slug: `job-${index}`,
    title,
    company_name: COMPANIES[index % COMPANIES.length],
    location: index % 3 === 0 ? ['Berlin', 'Potsdam'] : ['Berlin'],
    remote: index % 2 === 0,
    tags: ['TypeScript', 'React', 'Remote', `Team-${(index % 4) + 1}`],
    url: `https://example.invalid/jobs/${index}`,
    created_at: Date.now() - index * 86_400_000,
    source: index % 2 === 0 ? ['arbeitnow'] : ['arbeitsagentur'],
    jobTypes: ['Vollzeit'],
    contractType: index % 3 === 0 ? 'Unbefristet' : 'Befristet',
    salary: index % 4 === 0 ? '65.000 – 80.000 €' : undefined,
    description:
      '<p>Wir suchen Verstärkung für unser Produktteam. Du arbeitest an einer ' +
      'komponentenbasierten Oberfläche, stimmst dich mit Design und Backend ab ' +
      'und verantwortest Qualität sowie Barrierefreiheit deiner Features.</p>',
    descriptionPlain:
      'Wir suchen Verstärkung für unser Produktteam. Du arbeitest an einer ' +
      'komponentenbasierten Oberfläche, stimmst dich mit Design und Backend ab ' +
      'und verantwortest Qualität sowie Barrierefreiheit deiner Features.',
  };
}

function makeMatch(job: Job, rank: number): Match {
  return {
    score: 96 - rank * 5,
    why:
      'Die ausgeschriebene Rolle deckt sich mit deinen Schwerpunkten: ' +
      'komponentenbasierte Frontend-Entwicklung, TypeScript und enge ' +
      'Zusammenarbeit mit Design. Zusätzlich passt das Remote-Modell zu ' +
      'deinem Suchprofil und die Teamgröße entspricht deiner Erfahrung.',
    prepare:
      'Bereite zwei Beispiele vor, in denen du eine komplexe Oberfläche ' +
      'strukturiert hast: Ausgangslage, Entscheidung, Ergebnis. Nenne ' +
      'konkrete Metriken (Ladezeit, Fehlerquote). Frage nach dem ' +
      'Verhältnis von Design-System-Pflege zu Feature-Arbeit und nach der ' +
      'Teststrategie im Team.',
    job,
  };
}

const total = mode === 'empty' ? 0 : 50;
const scoredCount = mode === 'found-only' ? 0 : mode === 'scored-only' ? 12 : 10;
const jobs: Job[] = Array.from({ length: total }, (_, i) => makeJob(i));
const matches: Match[] = jobs
  .slice(0, scoredCount)
  .map((job, index) => makeMatch(job, index));

function Harness() {
  return (
    <div className="search-world">
      <div className="search-world__content">
        <main className="container layout-search">
          <aside className="search-sidebar" aria-hidden="true">
            <div className="search-card" style={{ padding: 16 }}>
              <p>Suchmaske (Platzhalter — nicht Teil der Messung)</p>
            </div>
          </aside>
          <section className="results-workspace">
            {total === 0 ? (
              <section id="matches" className="results">
                <div className="results-header">
                  <h2>Keine Ergebnisse</h2>
                </div>
              </section>
            ) : (
              <Results
                matches={matches}
                foundJobs={jobs}
                onGenerateLetter={() => undefined}
                onAtsEvaluate={() => undefined}
                analyzingJobSlug={null}
              />
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>
      <Harness />
    </LangProvider>
  </StrictMode>,
);
