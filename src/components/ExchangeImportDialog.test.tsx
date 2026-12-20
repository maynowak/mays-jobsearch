import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { LangProvider } from '../i18n';
import { ExchangeImportDialog } from './ExchangeImportDialog';
import type { DetectedExchangeImport, ExchangeImportFilePayload } from '../lib/import/exchangeImportDetection';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8');

function contrastRatio(a: string, b: string): number {
  const luminance = (hex: string) => {
    const value = hex.replace('#', '');
    const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255);
    const linear = channels.map((channel) =>
      channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

function file(overrides: Partial<ExchangeImportFilePayload> = {}): ExchangeImportFilePayload {
  return {
    name: 'example.md',
    size: 2048,
    markdown: '# Export\n\nSome raw markdown content.\n',
    ...overrides,
  };
}

function mocefChanges(): DetectedExchangeImport {
  return { status: 'valid', format: 'mocef', kind: 'changes', target: 'mocef' };
}

function careerContext(): DetectedExchangeImport {
  return { status: 'valid', format: 'career-context', kind: 'career-context', target: 'career-context' };
}

function invalidImport(): DetectedExchangeImport {
  return {
    status: 'invalid',
    format: null,
    kind: null,
    target: null,
    errorKey: 'mocef.import.error.missingBlock',
  };
}

/** Resolve the value cell of a metadata row (dl > dt + dd). */
function factValue(dialog: HTMLElement, label: string): string {
  const terms = Array.from(dialog.querySelectorAll('dt'));
  const term = terms.find((element) => element.textContent === label);
  if (!term) throw new Error(`Missing fact label: ${label}`);
  return term.nextElementSibling?.textContent ?? '';
}

function renderDialog(
  props: Partial<Parameters<typeof ExchangeImportDialog>[0]> = {},
) {
  const onOpenTarget = vi.fn();
  const onCancel = vi.fn();
  const view = render(
    <LangProvider>
      <ExchangeImportDialog
        file={file()}
        detection={mocefChanges()}
        currentTarget="career-context"
        onOpenTarget={onOpenTarget}
        onCancel={onCancel}
        {...props}
      />
    </LangProvider>,
  );
  return { ...view, onOpenTarget, onCancel };
}

describe('ExchangeImportDialog', () => {
  beforeEach(() => localStorage.setItem('mj-lang', 'de'));
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('shows file name, size, detected kind, target and the next action as metadata', () => {
    renderDialog();
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('id', 'exchange-import-dialog');
    expect(dialog).toHaveAttribute('data-import-status', 'valid');
    expect(dialog).toHaveAttribute('data-import-kind', 'changes');
    expect(dialog).toHaveAttribute('data-import-target', 'mocef');
    expect(dialog).toHaveAttribute('data-import-current-target', 'career-context');

    expect(within(dialog).getByText('example.md')).toBeInTheDocument();
    expect(within(dialog).getByText('(2,0 KB)')).toBeInTheDocument();
    expect(factValue(dialog, 'Erkannte Dokumentart')).toContain('MOCEF-Änderungsdokument');
    expect(factValue(dialog, 'Erkanntes Format')).toContain('MOCEF-Markdown-Austausch');
    expect(factValue(dialog, 'Zielbereich')).toContain('MOCEF-Arbeitsbereich');
    expect(factValue(dialog, 'Aktueller Bereich')).toContain('Karriere-Kontext');
    // Dateiname ist nur Metadatum, nicht Erkennungsgrundlage.
    expect(within(dialog).getByText(/Datei:/)).toBeInTheDocument();
  });

  it('offers the corrected target action when the file belongs to the other area', () => {
    const { onOpenTarget } = renderDialog();
    const dialog = screen.getByRole('dialog');
    const action = within(dialog).getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' });
    expect(action).toHaveAttribute('data-import-action', '');
    expect(action).toHaveAttribute('data-import-action-target', 'mocef');
    const hint = within(dialog).getByText(/gehört in den anderen Zielbereich/);
    expect(hint).toBeInTheDocument();
    expect(hint).toHaveClass('exchange-import-dialog__hint--wrong');

    fireEvent.click(action);
    expect(onOpenTarget).toHaveBeenCalledWith('mocef');
    expect(onOpenTarget).toHaveBeenCalledTimes(1);
  });

  it('uses a review action when the file already belongs to the current area', () => {
    const { onOpenTarget } = renderDialog({
      detection: careerContext(),
      currentTarget: 'career-context',
    });
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('data-import-target', 'career-context');
    const action = within(dialog).getByRole('button', { name: 'Im Karriere-Kontext prüfen' });
    fireEvent.click(action);
    expect(onOpenTarget).toHaveBeenCalledWith('career-context');
  });

  it('shows the MOCEF review action for a MOCEF file selected in the MOCEF area', () => {
    const { onOpenTarget } = renderDialog({
      detection: mocefChanges(),
      currentTarget: 'mocef',
    });
    const dialog = screen.getByRole('dialog');
    const action = within(dialog).getByRole('button', { name: 'Im MOCEF-Arbeitsbereich prüfen' });
    fireEvent.click(action);
    expect(onOpenTarget).toHaveBeenCalledWith('mocef');
    expect(within(dialog).queryByText(/anderen Zielbereich/)).toBeNull();
  });

  it('shows an error and no target action for invalid content', () => {
    const { onOpenTarget } = renderDialog({ detection: invalidImport() });
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('data-import-status', 'invalid');
    expect(dialog).toHaveAttribute('data-import-kind', 'unknown');
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Die Datei enthält keinen MOCEF-Maschinenblock. Bitte verwende eine unveränderte MOCEF-Markdown-Datei.',
    );
    expect(within(dialog).queryByRole('button', { name: /öffnen|prüfen/ })).toBeNull();
    expect(dialog.querySelector('[data-import-action]')).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Abbrechen' })).toBeInTheDocument();
    expect(within(dialog).getByText(/kann keinem Zielbereich zugeordnet werden/)).toBeInTheDocument();

    // Invalid content never triggers a target action.
    expect(onOpenTarget).not.toHaveBeenCalled();
  });

  it('keeps the raw Markdown collapsed by default and shows it completely on demand', () => {
    renderDialog();
    const details = document.querySelector('details.exchange-import-dialog__raw') as HTMLDetailsElement;
    expect(details).not.toBeNull();
    expect(details.open).toBe(false);
    expect(within(details).getByText('Markdown-Rohtext anzeigen')).toBeInTheDocument();
    const summary = details.querySelector('summary') as HTMLElement;
    expect(summary).not.toBeNull();
    expect(summary.tabIndex).toBeGreaterThanOrEqual(0);
    const chevron = summary.querySelector('.exchange-import-dialog__raw-chevron') as HTMLElement;
    expect(chevron).not.toBeNull();
    expect(chevron).toHaveAttribute('aria-hidden', 'true');

    fireEvent.click(summary);
    expect(details.open).toBe(true);
    expect(within(details).getByText('Markdown-Rohtext ausblenden')).toBeInTheDocument();
    const pre = details.querySelector('pre') as HTMLElement;
    expect(pre).toHaveTextContent('# Export');
    expect(pre).toHaveTextContent('Some raw markdown content.');
  });

  it('closes via X, Cancel and Escape and restores focus to the opener', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();

    const { onCancel, unmount } = renderDialog();
    expect(screen.getByRole('button', { name: 'Importdialog schließen' })).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'Importdialog schließen' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }));
    expect(onCancel).toHaveBeenCalledTimes(3);

    unmount();
    expect(opener).toHaveFocus();
    opener.remove();
  });

  it('closes on a backdrop click in valid, wrong-target and invalid states', () => {
    const states: Array<Partial<Parameters<typeof ExchangeImportDialog>[0]>> = [
      { currentTarget: 'mocef', detection: mocefChanges() },
      { currentTarget: 'career-context', detection: mocefChanges() },
      { currentTarget: 'mocef', detection: invalidImport() },
      { currentTarget: 'career-context', detection: invalidImport() },
    ];
    for (const props of states) {
      const { onCancel } = renderDialog(props);
      const backdrop = document.querySelector('.exchange-import-dialog-backdrop') as HTMLElement;
      const dialog = screen.getByRole('dialog');
      // Clicking inside the dialog never closes it.
      fireEvent.mouseDown(dialog);
      expect(onCancel).not.toHaveBeenCalled();
      // Clicking the backdrop closes it without applying anything.
      fireEvent.mouseDown(backdrop);
      expect(onCancel).toHaveBeenCalledTimes(1);
      cleanup();
      localStorage.setItem('mj-lang', 'de');
    }
  });

  it('traps Tab and Shift+Tab inside the dialog', () => {
    renderDialog();
    const dialog = screen.getByRole('dialog');
    const close = within(dialog).getByRole('button', { name: 'Importdialog schließen' });
    const cancel = within(dialog).getByRole('button', { name: 'Abbrechen' });
    const action = within(dialog).getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' });

    action.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(close).toHaveFocus();

    close.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(action).toHaveFocus();

    cancel.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    // Cancel is not the first focusable, so the trap leaves focus untouched.
    expect(cancel).toHaveFocus();
  });

  it('renders the English dialog labels', () => {
    localStorage.setItem('mj-lang', 'en');
    renderDialog({ currentTarget: 'career-context', detection: mocefChanges() });
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/^File:/)).toBeInTheDocument();
    expect(factValue(dialog, 'Detected document type')).toContain('MOCEF changes document');
    expect(factValue(dialog, 'Target area')).toContain('MOCEF workspace');
    expect(within(dialog).getByRole('button', { name: 'Open MOCEF workspace' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(within(dialog).getByText('Show raw Markdown')).toBeInTheDocument();
  });
});

describe('ExchangeImportDialog — visual correction contract', () => {
  it('uses a high-contrast raw disclosure summary colour instead of accent on a light surface', () => {
    const summaryRule = css.match(/\.exchange-import-dialog__raw summary\s*\{([^}]*)\}/);
    expect(summaryRule?.[1]).toMatch(/color:\s*var\(--brand-dark\);/);
    expect(summaryRule?.[1]).not.toMatch(/color:\s*var\(--accent\);/);
    const brandDark = css.match(/--brand-dark:\s*(#[0-9a-fA-F]{6})/)?.[1];
    const surface = css.match(/--surface:\s*(#[0-9a-fA-F]{6})/)?.[1];
    expect(brandDark).toBeTruthy();
    expect(surface).toBeTruthy();
    expect(contrastRatio(brandDark as string, surface as string)).toBeGreaterThanOrEqual(4.5);
  });

  it('shows a non-colour disclosure chevron that rotates when open, without motion under reduced motion', () => {
    expect(css).toMatch(
      /\.exchange-import-dialog__raw-chevron\s*\{[^}]*display:\s*inline-block;/,
    );
    expect(css).toMatch(
      /\.exchange-import-dialog__raw\[open\]\s+\.exchange-import-dialog__raw-chevron\s*\{[^}]*transform:\s*rotate\(90deg\);/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.exchange-import-dialog__raw-chevron\s*\{[^}]*transition:\s*none;/,
    );
  });

  it('keeps the dialog compact on tablet, stable file sizes and DOM-ordered mobile actions', () => {
    expect(css).toMatch(
      /@media \(max-width: 768px\)\s*\{\s*\.exchange-import-dialog\s*\{\s*width:\s*min\(560px,\s*100%\);/,
    );
    expect(css).toMatch(/\.exchange-import-dialog__file-size\s*\{[^}]*white-space:\s*nowrap;/);
    expect(css).toMatch(
      /@media \(max-width: 390px\)\s*\{[\s\S]*?\.exchange-import-dialog__actions\s*\{\s*flex-direction:\s*column;\s*align-items:\s*stretch;/,
    );
    expect(css).not.toMatch(/column-reverse/);
    expect(css).toMatch(
      /@media \(max-width: 390px\)\s*\{[\s\S]*?\.exchange-import-dialog__fact\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\);/,
    );
  });

  it('uses a two-column facts grid with wrapping values and a visibly emphasized wrong-area hint', () => {
    expect(css).toMatch(
      /\.exchange-import-dialog__fact\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*minmax\(0,\s*2fr\)\s+minmax\(0,\s*3fr\);/,
    );
    expect(css).toMatch(/\.exchange-import-dialog__fact dd\s*\{[^}]*overflow-wrap:\s*anywhere;/);
    expect(css).toMatch(
      /\.exchange-import-dialog__hint--wrong\s*\{[^}]*color:\s*var\(--text\);[^}]*border-left:\s*3px solid var\(--brand-dark\);/,
    );
  });

  it('disables the dialog button hover transform under reduced motion', () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.exchange-import-dialog \.letter-btn:hover,\s*\.exchange-import-dialog \.btn-ghost:hover\s*\{\s*transform:\s*none;/,
    );
  });
});
