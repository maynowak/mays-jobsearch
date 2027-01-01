import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LangProvider } from '../i18n';
import { SYNTHETIC_HR_MOCEF_EXCHANGE_V1 } from '../lib/mocef/hr/fixtures';
import { serializeHrMocefJson } from '../lib/mocef/hr/serializer';
import type { HrMocefExchangeV1 } from '../lib/mocef/hr/types';
import HrMocefImportSection from './HrMocefImportSection';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

function fileWithBytes(name: string, bytes: Uint8Array): File {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  const file = new File([buffer], name);
  Object.defineProperty(file, 'arrayBuffer', {
    configurable: true,
    value: async () => buffer,
  });
  return file;
}

function fileWithText(name: string, text: string): File {
  return fileWithBytes(name, new TextEncoder().encode(text));
}

function deferredFileWithText(name: string, text: string): { file: File; resolve: () => void } {
  const bytes = new TextEncoder().encode(text);
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  const file = new File([buffer], name);
  let resolveRead: ((value: ArrayBuffer) => void) | null = null;
  Object.defineProperty(file, 'arrayBuffer', {
    configurable: true,
    value: () => new Promise<ArrayBuffer>((resolve) => { resolveRead = resolve; }),
  });
  return { file, resolve: () => resolveRead?.(buffer) };
}

function view(active = true, resetGeneration = 0, language: 'de' | 'en' = 'en') {
  localStorage.setItem('mj-lang', language);
  return render(
    <LangProvider>
      <HrMocefImportSection active={active} resetGeneration={resetGeneration} />
    </LangProvider>,
  );
}

async function selectFile(file: File) {
  fireEvent.change(screen.getByTestId('hr-mocef-import-file'), { target: { files: [file] } });
}

describe('HrMocefImportSection', () => {
  it('shows a local read-only preview with separate format, contract and semantic statuses', async () => {
    const { container } = view();
    await selectFile(fileWithText('valid.json', serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1)));

    expect(await screen.findByText('Read-only analysis only. No HR draft was changed or data applied.')).toBeTruthy();
    expect(container.querySelector('[data-hr-import-format-status="VALID"]')).toBeTruthy();
    expect(container.querySelector('[data-hr-import-contract-status="VALID"]')).toBeTruthy();
    expect(container.querySelector('[data-hr-import-semantic-status="NOT_FULLY_VERIFIED"]')).toBeTruthy();
    expect(container.querySelectorAll('[data-hr-import-category]').length).toBe(9);
    expect(screen.queryByRole('button', { name: /apply|replace|merge/i })).toBeNull();
  });

  it('renders imported HTML-like content as inert text, never as an HTML element', async () => {
    const document = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1) as HrMocefExchangeV1;
    const job = document.datasets.find((dataset) => dataset.category === 'HR-JOB');
    expect(job?.category).toBe('HR-JOB');
    if (!job || job.category !== 'HR-JOB') throw new Error('Synthetic HR-JOB dataset missing');
    job.content.title = '<img src=x onerror=alert(1)> <script>not executable</script>';
    const { container } = view();

    await selectFile(fileWithText('untrusted.json', serializeHrMocefJson(document)));

    const content = await screen.findByTestId('hr-mocef-import-content');
    expect(content.querySelector('img')).toBeNull();
    expect(content.querySelector('script')).toBeNull();
    expect(content.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(content.textContent).toContain('<script>not executable</script>');
    expect(container.querySelector('[data-hr-import-content]')).toBeTruthy();
  });

  it('shows generic safe errors without the parser message or document values', async () => {
    const { container } = view();
    await selectFile(fileWithText('invalid.json', '{"privateText":"SYNTHETIC_SECRET_MARKER"}'));

    expect(await screen.findByText('The document does not satisfy the supported HR-MOCEF contract.')).toBeTruthy();
    expect(container.textContent).not.toContain('SYNTHETIC_SECRET_MARKER');
    expect(container.textContent).not.toContain('Unknown field');
    expect(container.querySelector('[data-hr-import-content]')).toBeNull();
  });

  it('clears the preview on cancellation and workspace deactivation', async () => {
    const result = view();
    const file = fileWithText('valid.json', serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1));
    await selectFile(file);
    expect(await screen.findByTestId('hr-mocef-import-content')).toBeTruthy();

    fireEvent.click(screen.getByTestId('hr-mocef-import-file'));
    fireEvent.focus(window);
    expect(await screen.findByText('File selection cancelled. The preview has been cleared.')).toBeTruthy();
    expect(screen.queryByTestId('hr-mocef-import-content')).toBeNull();

    await selectFile(file);
    expect(await screen.findByTestId('hr-mocef-import-content')).toBeTruthy();
    result.rerender(
      <LangProvider>
        <HrMocefImportSection active={false} resetGeneration={0} />
      </LangProvider>,
    );
    await waitFor(() => expect(screen.queryByTestId('hr-mocef-import-content')).toBeNull());
  });

  it('clears import state when the HR workspace reset generation changes', async () => {
    const result = view();
    await selectFile(fileWithText('valid.json', serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1)));
    expect(await screen.findByTestId('hr-mocef-import-content')).toBeTruthy();
    result.rerender(
      <LangProvider>
        <HrMocefImportSection active resetGeneration={1} />
      </LangProvider>,
    );
    await waitFor(() => expect(screen.queryByTestId('hr-mocef-import-content')).toBeNull());
  });

  it('localizes a fail-closed file error in German', async () => {
    view(true, 0, 'de');
    await selectFile(fileWithText('unsupported.txt', 'synthetic local text'));
    expect(await screen.findByText('Unterstützt werden nur .json- und .md-Dateien.')).toBeTruthy();
  });

  it('discards an older async file read after a newer selection', async () => {
    const { container } = view();
    const older = deferredFileWithText('older.json', serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1));
    await selectFile(older.file);
    expect(await screen.findByText(/Reading older.json locally/)).toBeTruthy();

    const newerText = serializeHrMocefJson({
      ...SYNTHETIC_HR_MOCEF_EXCHANGE_V1,
      exchangeId: 'newer-synthetic-exchange',
    });
    await selectFile(fileWithText('newer.json', newerText));
    expect(await screen.findByText('newer.json')).toBeTruthy();

    await act(async () => {
      older.resolve();
      await Promise.resolve();
    });
    await waitFor(() => expect(container.textContent).toContain('newer.json'));
    expect(container.textContent).not.toContain('older.json');
  });

  it('uses a labelled native file input and exposes file-read status', async () => {
    view();
    const input = screen.getByLabelText('Choose HR-MOCEF file (.json or .md)');
    input.focus();
    expect(document.activeElement).toBe(input);

    const pending = deferredFileWithText('pending.json', serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1));
    await selectFile(pending.file);
    expect(await screen.findByText('Reading pending.json locally…')).toBeTruthy();
    expect(screen.getByRole('status')).toBeTruthy();
    pending.resolve();
    expect(await screen.findByText('Read-only analysis only. No HR draft was changed or data applied.')).toBeTruthy();
  });

  it('clears preview on unmount and a new identity-keyed remount', async () => {
    const result = view();
    await selectFile(fileWithText('identity.json', serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1)));
    expect(await screen.findByTestId('hr-mocef-import-content')).toBeTruthy();
    result.unmount();

    view();
    expect(screen.queryByTestId('hr-mocef-import-content')).toBeNull();
    expect(screen.queryByText('identity.json')).toBeNull();
  });
});
