import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LangProvider } from '../i18n';
import type { HrJobDescriptionDraft } from '../lib/hrAlphaContracts';
import { createHrDemoSnapshot } from '../lib/hrDemoData';
import { createHrSearchIndex } from '../lib/hrSearchIndex';
import HrWorkspaceSearch from './HrWorkspaceSearch';
import HighlightedText from './HighlightedText';

const t = (key: string, values?: Record<string, string | number>): string =>
  values ? `${key} ${Object.values(values).join(' ')}` : key;

const emptyJob: HrJobDescriptionDraft = {
  title: '', originalDescription: '', responsibilities: '',
  requiredQualifications: '', optionalQualifications: '', employmentConditions: '', benefits: '',
};

const makeIndex = (jobDescription: HrJobDescriptionDraft) => createHrSearchIndex({
  lang: 'en',
  t,
  overview: createHrDemoSnapshot(),
  jobDescription,
});

const priorityJob: HrJobDescriptionDraft = {
  ...emptyJob,
  title: 'Platform Engineer',
  requiredQualifications: [
    'Python No disabilities',
    'Python Candidates must be physically fit',
    'Python Experience building health analytics platforms',
    ...Array.from({ length: 12 }, (_, index) => `needle item${index}`),
  ].join('\n'),
};

describe('HrWorkspaceSearch', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('renders an accessible labelled search field and a local-only hint', () => {
    localStorage.setItem('mj-lang', 'en');
    const index = makeIndex(priorityJob);
    render(<LangProvider><HrWorkspaceSearch index={index} onSelectResult={vi.fn()} /></LangProvider>);

    const search = screen.getByRole('search', { name: 'Search HR workspace' });
    expect(search).toBeInTheDocument();
    const input = screen.getByLabelText('Search local HR content');
    expect(input).toHaveAttribute('type', 'search');
    expect(input).toHaveAttribute('placeholder', 'Search HR …');
    expect(screen.getByText('Search runs locally in this tab only. No data is sent or saved.')).toBeInTheDocument();
    expect(screen.getByText('Enter a term to search local HR content.')).toBeInTheDocument();
  });

  it('groups matches by area, shows counts, highlights terms, limits each group and expands on demand', async () => {
    localStorage.setItem('mj-lang', 'en');
    const index = makeIndex(priorityJob);
    const onSelectResult = vi.fn();
    render(<LangProvider><HrWorkspaceSearch index={index} onSelectResult={onSelectResult} /></LangProvider>);
    let input = screen.getByLabelText('Search local HR content');
    fireEvent.change(input, { target: { value: 'needle' } });
    fireEvent.click(document.querySelector('[data-hr-search-filter-toggle]')!);
    fireEvent.click(document.querySelector('[data-hr-search-area-filter="requirements"]')!);
    input = screen.getByLabelText('Search local HR content');
    expect(input).toHaveValue('needle');
    await waitFor(() => {
      expect(screen.getByText('12 matches · 1 area')).toBeInTheDocument();
    });
    const group = document.querySelector('[data-hr-search-group="requirements"]');
    expect(group?.getAttribute('data-hr-search-group-count')).toBe('12');
    expect(document.querySelectorAll('[data-hr-search-result]')).toHaveLength(10);
    expect(document.querySelectorAll('mark.search-highlight').length).toBeGreaterThan(0);
    const showMore = screen.getByRole('button', { name: 'Show 2 more matches' });
    fireEvent.click(showMore);
    expect(document.querySelectorAll('[data-hr-search-result]')).toHaveLength(12);
    expect(screen.getByRole('button', { name: 'Show fewer' })).toBeInTheDocument();

    fireEvent.click(document.querySelector('[data-hr-search-result]')!);
    expect(onSelectResult).toHaveBeenCalledTimes(1);
    expect(onSelectResult.mock.calls[0]?.[1]).toBe('needle');
  });

  it('filters by HR area and read-only safety classification without relabeling unclassified records', () => {
    localStorage.setItem('mj-lang', 'en');
    const index = makeIndex(priorityJob);
    render(<LangProvider><HrWorkspaceSearch index={index} onSelectResult={vi.fn()} /></LangProvider>);
    const input = screen.getByLabelText('Search local HR content');
    fireEvent.change(input, { target: { value: 'Python' } });

    fireEvent.click(document.querySelector('[data-hr-search-safety-filter="BLOCK"]')!);
    const blockResults = Array.from(document.querySelectorAll<HTMLElement>('[data-hr-search-result]'));
    expect(blockResults.length).toBeGreaterThan(0);
    expect(blockResults.every((item) => item.getAttribute('data-hr-search-safety') === 'BLOCK')).toBe(true);

    fireEvent.click(document.querySelector('[data-hr-search-safety-filter="REVIEW"]')!);
    const reviewResults = Array.from(document.querySelectorAll<HTMLElement>('[data-hr-search-result]'));
    expect(reviewResults.length).toBeGreaterThan(0);
    expect(reviewResults.every((item) => item.getAttribute('data-hr-search-safety') === 'REVIEW')).toBe(true);

    fireEvent.click(document.querySelector('[data-hr-search-safety-filter="ALLOW"]')!);
    const allowResults = Array.from(document.querySelectorAll<HTMLElement>('[data-hr-search-result]'));
    expect(allowResults.length).toBeGreaterThan(0);
    expect(allowResults.every((item) => item.getAttribute('data-hr-search-safety') === 'ALLOW')).toBe(true);

    fireEvent.click(document.querySelector('[data-hr-search-safety-filter="all"]')!);
    fireEvent.click(document.querySelector('[data-hr-search-filter-toggle]')!);
    fireEvent.click(document.querySelector('[data-hr-search-area-filter="requirements"]')!);
    const areaResults = Array.from(document.querySelectorAll<HTMLElement>('[data-hr-search-result]'));
    expect(areaResults.length).toBeGreaterThan(0);
    expect(areaResults.every((item) => item.getAttribute('data-hr-search-result-area') === 'requirements')).toBe(true);
  });

  it('shows empty states, clears the field/filters and handles keyboard Escape/ArrowDown', async () => {
    localStorage.setItem('mj-lang', 'en');
    const index = makeIndex(priorityJob);
    render(<LangProvider><HrWorkspaceSearch index={index} onSelectResult={vi.fn()} /></LangProvider>);
    const input = screen.getByLabelText('Search local HR content');

    fireEvent.change(input, { target: { value: 'no-such-hr-term' } });
    expect(screen.getByText('No matches in the local HR workspace.')).toBeInTheDocument();
    await waitFor(() => {
      expect(document.querySelector('[data-hr-search-announcement]')?.textContent).toContain('No matches');
    }, { timeout: 1500 });

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveValue('');
    expect(screen.getByText('Enter a term to search local HR content.')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'needle' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await waitFor(() => {
      expect(document.activeElement?.getAttribute('data-hr-search-result')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Clear HR search' }));
    expect(input).toHaveValue('');
    expect(document.activeElement).toBe(input);
  });

  it('renders a compact search with collapsible area filters and result overview while preserving the query', async () => {
    localStorage.setItem('mj-lang', 'en');
    const index = makeIndex(priorityJob);
    render(<LangProvider><HrWorkspaceSearch index={index} onSelectResult={vi.fn()} /></LangProvider>);
    const input = screen.getByLabelText('Search local HR content');
    const areaPanel = document.querySelector('[data-hr-search-area-filters]') as HTMLElement;
    const resultsPanel = document.querySelector('[data-hr-search-results]') as HTMLElement;
    const resultBody = document.getElementById('hr-search-results-body') as HTMLElement;
    expect(areaPanel.hidden).toBe(true);
    expect(resultsPanel.hidden).toBe(true);
    expect(screen.getByRole('button', { name: 'BLOCK' })).toBeVisible();

    fireEvent.change(input, { target: { value: 'needle' } });
    await waitFor(() => {
      expect(document.querySelector('[data-hr-search-summary]')?.textContent).toMatch(/^\d+ matches · \d+ areas$/);
    });
    const unfilteredSummary = document.querySelector('[data-hr-search-summary]')?.textContent ?? '';
    expect(resultsPanel.hidden).toBe(false);
    expect(resultBody.hidden).toBe(false);
    fireEvent.click(document.querySelector('[data-hr-search-results-toggle]')!);
    expect(resultBody.hidden).toBe(true);
    expect(input).toHaveValue('needle');
    expect(document.querySelector('[data-hr-search-summary]')?.textContent).toBe(unfilteredSummary);
    fireEvent.click(document.querySelector('[data-hr-search-results-toggle]')!);
    expect(resultBody.hidden).toBe(false);

    fireEvent.click(document.querySelector('[data-hr-search-filter-toggle]')!);
    expect(areaPanel.hidden).toBe(false);
    expect(input).toHaveValue('needle');
    fireEvent.click(document.querySelector('[data-hr-search-area-filter="requirements"]')!);
    expect(areaPanel.hidden).toBe(true);
    expect(document.querySelector('[data-hr-search-filter-toggle]')?.textContent).toContain('Requirements Intelligence');
    expect(input).toHaveValue('needle');
    await waitFor(() => expect(screen.getByText('12 matches · 1 area')).toBeInTheDocument());
  });

  it('uses singular/plural UI labels for match and area counts in English and German', async () => {
    localStorage.setItem('mj-lang', 'en');
    const index = makeIndex(priorityJob);
    render(<LangProvider><HrWorkspaceSearch index={index} onSelectResult={vi.fn()} /></LangProvider>);
    let input = screen.getByLabelText('Search local HR content');
    fireEvent.click(document.querySelector('[data-hr-search-filter-toggle]')!);
    fireEvent.click(document.querySelector('[data-hr-search-area-filter="jobDescription"]')!);
    fireEvent.change(input, { target: { value: 'needle' } });
    await waitFor(() => expect(screen.getByText('1 match · 1 area')).toBeInTheDocument());
    fireEvent.click(document.querySelector('[data-hr-search-filter-toggle]')!);
    fireEvent.click(document.querySelector('[data-hr-search-area-filter="requirements"]')!);
    await waitFor(() => expect(screen.getByText('12 matches · 1 area')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Show 2 more matches' })).toBeInTheDocument();
    cleanup();

    localStorage.setItem('mj-lang', 'de');
    render(<LangProvider><HrWorkspaceSearch index={index} onSelectResult={vi.fn()} /></LangProvider>);
    input = screen.getByLabelText('Lokale HR-Inhalte durchsuchen');
    fireEvent.click(document.querySelector('[data-hr-search-filter-toggle]')!);
    fireEvent.click(document.querySelector('[data-hr-search-area-filter="jobDescription"]')!);
    fireEvent.change(input, { target: { value: 'needle' } });
    await waitFor(() => expect(screen.getByText('1 Treffer · 1 Bereich')).toBeInTheDocument());
    fireEvent.click(document.querySelector('[data-hr-search-filter-toggle]')!);
    fireEvent.click(document.querySelector('[data-hr-search-area-filter="requirements"]')!);
    await waitFor(() => expect(screen.getByText('12 Treffer · 1 Bereich')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: '2 weitere Treffer anzeigen' })).toBeInTheDocument();
  });

  it('highlights folded German variants at their original text positions without changing spelling', () => {
    localStorage.setItem('mj-lang', 'en');
    render(
      <LangProvider>
        <div data-testid="folded-highlight">
          <HighlightedText
            text="Überstundenausgleich und Straße"
            terms={['uberstundenausgleich', 'strasse']}
            highlightMode="hr-search"
          />
        </div>
      </LangProvider>,
    );
    const marks = Array.from(document.querySelectorAll('mark.search-highlight')).map((mark) => mark.textContent);
    expect(marks).toEqual(['Überstundenausgleich', 'Straße']);
    expect(screen.getByTestId('folded-highlight').textContent).toBe('Überstundenausgleich und Straße');
  });

  it('renders localized German labels and result text without raw i18n keys', () => {
    localStorage.setItem('mj-lang', 'de');
    const index = makeIndex(priorityJob);
    render(<LangProvider><HrWorkspaceSearch index={index} onSelectResult={vi.fn()} /></LangProvider>);
    expect(screen.getByRole('search', { name: 'HR-Workspace durchsuchen' })).toBeInTheDocument();
    const input = screen.getByLabelText('Lokale HR-Inhalte durchsuchen');
    expect(input).toHaveAttribute('placeholder', 'HR durchsuchen …');
    fireEvent.change(input, { target: { value: 'Python' } });
    expect(screen.getByText(/\d+ Treffer · \d+ Bereiche?/)).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('hrSearch.');
  });
});
