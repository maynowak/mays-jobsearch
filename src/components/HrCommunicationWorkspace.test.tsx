import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LangProvider, useLang } from '../i18n';
import type { HrCommunicationTemplateId } from '../lib/hrExpansionContracts';
import {
  HR_COMMUNICATION_TEMPLATE_IDS,
  createHrCommunicationDemoValues,
  createHrCommunicationTemplates,
  renderHrCommunicationTemplate,
} from '../lib/hrCommunicationTemplates';
import HrCommunicationWorkspace from './HrCommunicationWorkspace';

const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
const fetchSpy = vi.spyOn(globalThis, 'fetch');

interface WorkspaceProps {
  initialTemplateId?: HrCommunicationTemplateId;
}

const renderWorkspace = (props: WorkspaceProps = {}) =>
  render(
    <LangProvider>
      <HrCommunicationWorkspace {...props} />
    </LangProvider>,
  );

const setClipboard = (value: unknown) => {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value,
  });
};

const confirmTemplateReset = (container: HTMLElement) => {
  fireEvent.click(container.querySelector('[data-hr-communication-reset]')!);
  expect(container.querySelector('[data-hr-communication-reset-dialog]')).toBeInTheDocument();
  fireEvent.click(container.querySelector('[data-hr-communication-confirm-reset]')!);
  expect(container.querySelector('[data-hr-communication-reset-dialog]')).toBeNull();
};

const expectNoNetworkOrStorageWrites = () => {
  expect(fetchSpy).not.toHaveBeenCalled();
  expect(storageSpy.mock.calls.filter(([key]) => key !== 'mj-lang')).toHaveLength(0);
};

describe('HrCommunicationWorkspace', () => {
  beforeEach(() => {
    localStorage.setItem('mj-lang', 'en');
    storageSpy.mockClear();
    fetchSpy.mockClear();
    setClipboard(undefined);
  });

  afterEach(() => {
    cleanup();
    setClipboard(undefined);
  });

  it('shows all seven templates, the local-only notice and a live preview from synthetic demo values', () => {
    const { container } = renderWorkspace();
    const select = container.querySelector<HTMLSelectElement>(
      '[data-hr-communication-template-select]',
    )!;
    expect(Array.from(select.options).map((option) => option.value)).toEqual([
      ...HR_COMMUNICATION_TEMPLATE_IDS,
    ]);
    expect(select.querySelector('optgroup[label="Applicant communication"]')?.children).toHaveLength(6);
    expect(select.querySelector('optgroup[label="Internal coordination"]')?.children).toHaveLength(1);
    expect(select.value).toBe('applicationAcknowledgement');
    expect(container.querySelector('[data-hr-communication-local-only]')).not.toBeNull();
    expect(container.querySelector('[data-hr-communication-no-send]')).not.toBeNull();
    expect(
      container.querySelector('[data-hr-communication-category]')?.getAttribute(
        'data-hr-communication-category',
      ),
    ).toBe('applicant');

    const template = createHrCommunicationTemplates('en')[0];
    const expected = renderHrCommunicationTemplate(template, createHrCommunicationDemoValues('en'));
    expect(
      container.querySelector('[data-hr-communication-preview-subject]')?.textContent,
    ).toBe(expected.subject);
    expect(
      container.querySelector('[data-hr-communication-preview-body]')?.textContent,
    ).toBe(expected.body);
    expect(
      container.querySelector<HTMLInputElement>(
        '[data-hr-communication-placeholder-input="candidateName"]',
      )?.value,
    ).toBe('Alex Example (Synthetic)');
    expectNoNetworkOrStorageWrites();

    fireEvent.change(select, { target: { value: 'respectfulRejection' } });
    expect(select.value).toBe('respectfulRejection');
    const rejection = createHrCommunicationTemplates('en').find(
      ({ id }) => id === 'respectfulRejection',
    )!;
    const expectedRejection = renderHrCommunicationTemplate(
      rejection,
      createHrCommunicationDemoValues('en'),
    );
    expect(
      container.querySelector('[data-hr-communication-preview-subject]')?.textContent,
    ).toBe(expectedRejection.subject);
    expect(
      container.querySelector('[data-hr-communication-preview-body]')?.textContent,
    ).toBe(expectedRejection.body);
    expect(
      container.querySelectorAll('[data-hr-communication-placeholder-input]'),
    ).toHaveLength(4);
    expectNoNetworkOrStorageWrites();
  });

  it('keeps subject, body and placeholder edits local, updates the preview and leaves blank placeholders visible', () => {
    const { container } = renderWorkspace();
    const subjectInput = container.querySelector<HTMLTextAreaElement>(
      '[data-hr-communication-subject-input]',
    )!;
    const bodyInput = container.querySelector<HTMLTextAreaElement>(
      '[data-hr-communication-body-input]',
    )!;

    fireEvent.change(subjectInput, { target: { value: 'Local subject {{roleTitle}}' } });
    expect(
      container.querySelector('[data-hr-communication-preview-subject]')?.textContent,
    ).toBe('Local subject Frontend Developer (Synthetic Demo Role)');

    fireEvent.change(bodyInput, { target: { value: 'Edited body for {{candidateName}}' } });
    expect(
      container.querySelector('[data-hr-communication-preview-body]')?.textContent,
    ).toBe('Edited body for Alex Example (Synthetic)');

    const candidateInput = container.querySelector<HTMLInputElement>(
      '[data-hr-communication-placeholder-input="candidateName"]',
    )!;
    fireEvent.change(candidateInput, { target: { value: 'Sam Synthetic' } });
    expect(
      container.querySelector('[data-hr-communication-preview-body]')?.textContent,
    ).toBe('Edited body for Sam Synthetic');

    const roleInput = container.querySelector<HTMLInputElement>(
      '[data-hr-communication-placeholder-input="roleTitle"]',
    )!;
    fireEvent.change(roleInput, { target: { value: '' } });
    expect(
      container.querySelector('[data-hr-communication-preview-subject]')?.textContent,
    ).toBe('Local subject {{roleTitle}}');

    confirmTemplateReset(container);
    expect(subjectInput.value).toBe(createHrCommunicationTemplates('en')[0].subject);
    expect(bodyInput.value).toBe(createHrCommunicationTemplates('en')[0].body);
    expect(candidateInput.value).toBe('Alex Example (Synthetic)');
    expect(roleInput.value).toBe('Frontend Developer (Synthetic Demo Role)');
    expect(
      container.querySelector('[data-hr-communication-preview-body]')?.textContent,
    ).not.toContain('{{');
    expectNoNetworkOrStorageWrites();
  });

  it('blocks copying until required values and edited template variables validate', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const { container } = renderWorkspace();
    const subject = container.querySelector<HTMLTextAreaElement>('[data-hr-communication-subject-input]')!;
    const candidate = container.querySelector<HTMLInputElement>('[data-hr-communication-placeholder-input="candidateName"]')!;
    const copy = container.querySelector<HTMLButtonElement>('[data-hr-communication-copy]')!;

    fireEvent.change(subject, { target: { value: 'Hello {{candidateName}} / {{candidateNam}}' } });
    fireEvent.change(candidate, { target: { value: ' ' } });
    expect(container.querySelector('[data-hr-communication-unknown-placeholder="candidateNam"]')).not.toBeNull();
    expect(container.querySelector('[data-hr-communication-missing-value="candidateName"]')).not.toBeNull();
    expect(copy).toBeDisabled();
    fireEvent.click(copy);
    expect(writeText).not.toHaveBeenCalled();

    fireEvent.change(candidate, { target: { value: 'Sam Synthetic' } });
    expect(container.querySelector('[data-hr-communication-missing-value="candidateName"]')).toBeNull();
    expect(copy).toBeDisabled();
    fireEvent.change(subject, { target: { value: 'Hello {{candidateName}}' } });
    expect(container.querySelector('[data-hr-communication-validation]')?.getAttribute('data-hr-communication-ready-to-copy')).toBe('true');
    expect(copy).toBeEnabled();
    fireEvent.click(copy);
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0][0]).not.toContain('{{');
    expectNoNetworkOrStorageWrites();
  });

  it('preserves independent edited drafts across template switches and marks original versus edited templates', () => {
    const { container } = renderWorkspace();
    const select = container.querySelector<HTMLSelectElement>('[data-hr-communication-template-select]')!;
    const subject = container.querySelector<HTMLTextAreaElement>('[data-hr-communication-subject-input]')!;
    const body = container.querySelector<HTMLTextAreaElement>('[data-hr-communication-body-input]')!;
    const candidate = container.querySelector<HTMLInputElement>('[data-hr-communication-placeholder-input="candidateName"]')!;

    expect(container.querySelector('[data-hr-communication-edit-state]')?.getAttribute('data-hr-communication-edit-state')).toBe('original');
    fireEvent.change(subject, { target: { value: 'Owner-edited acknowledgement subject' } });
    fireEvent.change(candidate, { target: { value: 'Morgan Synthetic' } });
    expect(container.querySelector('[data-hr-communication-edit-state]')?.getAttribute('data-hr-communication-edit-state')).toBe('edited');

    fireEvent.change(select, { target: { value: 'interviewInvitation' } });
    expect(subject.value).toBe(createHrCommunicationTemplates('en').find(({ id }) => id === 'interviewInvitation')?.subject);
    expect(container.querySelector('[data-hr-communication-edit-state]')?.getAttribute('data-hr-communication-edit-state')).toBe('original');
    fireEvent.change(body, { target: { value: 'Invitation draft retained locally' } });

    fireEvent.change(select, { target: { value: 'applicationAcknowledgement' } });
    expect(subject.value).toBe('Owner-edited acknowledgement subject');
    expect(candidate.value).toBe('Morgan Synthetic');
    expect(container.querySelector('[data-hr-communication-edit-state]')?.getAttribute('data-hr-communication-edit-state')).toBe('edited');

    fireEvent.change(select, { target: { value: 'interviewInvitation' } });
    expect(body.value).toBe('Invitation draft retained locally');
    confirmTemplateReset(container);
    expect(body.value).toBe(createHrCommunicationTemplates('en').find(({ id }) => id === 'interviewInvitation')?.body);
    expect(container.querySelector('[data-hr-communication-edit-state]')?.getAttribute('data-hr-communication-edit-state')).toBe('original');
    fireEvent.change(select, { target: { value: 'applicationAcknowledgement' } });
    expect(subject.value).toBe('Owner-edited acknowledgement subject');
    expect(candidate.value).toBe('Morgan Synthetic');
    expectNoNetworkOrStorageWrites();
  });

  it('copies only the rendered local preview to the clipboard and reports success', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const { container } = renderWorkspace();

    fireEvent.change(
      container.querySelector('[data-hr-communication-placeholder-input="candidateName"]')!,
      { target: { value: 'Sam Synthetic' } },
    );
    const subject = container.querySelector(
      '[data-hr-communication-preview-subject]',
    )?.textContent;
    const body = container.querySelector('[data-hr-communication-preview-body]')?.textContent;
    expect(writeText).not.toHaveBeenCalled();

    fireEvent.click(container.querySelector('[data-hr-communication-copy]')!);
    await waitFor(() => {
      expect(
        container.querySelector('[data-hr-communication-copy-status="copied"]'),
      ).not.toBeNull();
    });
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(`${subject}\n\n${body}`);
    expect(writeText.mock.calls[0][0]).toContain('Sam Synthetic');
    expectNoNetworkOrStorageWrites();
  });

  it('reports an unavailable copy action gracefully when the clipboard is missing or rejects', async () => {
    const { container } = renderWorkspace();
    fireEvent.click(container.querySelector('[data-hr-communication-copy]')!);
    expect(
      container.querySelector('[data-hr-communication-copy-status="unavailable"]'),
    ).not.toBeNull();

    const rejectingWriteText = vi.fn().mockRejectedValue(new Error('denied'));
    setClipboard({ writeText: rejectingWriteText });
    fireEvent.change(
      container.querySelector('[data-hr-communication-placeholder-input="candidateName"]')!,
      { target: { value: 'Another Synthetic Name' } },
    );
    expect(container.querySelector('[data-hr-communication-copy-status]')).toBeNull();
    fireEvent.click(container.querySelector('[data-hr-communication-copy]')!);
    await waitFor(() => {
      expect(rejectingWriteText).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(
        container.querySelector('[data-hr-communication-copy-status="unavailable"]'),
      ).not.toBeNull();
    });
    expectNoNetworkOrStorageWrites();
  });

  it('honours initialTemplateId and still keeps all template options available', () => {
    const { container } = renderWorkspace({ initialTemplateId: 'internalCoordination' });
    const select = container.querySelector<HTMLSelectElement>(
      '[data-hr-communication-template-select]',
    )!;
    expect(select.value).toBe('internalCoordination');
    expect(select.options).toHaveLength(7);
    expect(
      container.querySelector('[data-hr-communication-category]')?.getAttribute(
        'data-hr-communication-category',
      ),
    ).toBe('internal');
    const template = createHrCommunicationTemplates('en').find(
      ({ id }) => id === 'internalCoordination',
    )!;
    const expected = renderHrCommunicationTemplate(template, createHrCommunicationDemoValues('en'));
    expect(
      container.querySelector('[data-hr-communication-preview-subject]')?.textContent,
    ).toBe(expected.subject);
    expect(
      container.querySelector('[data-hr-communication-preview-body]')?.textContent,
    ).toBe(expected.body);
  });

  it('localizes unedited template fields on language change while preserving user edits', async () => {
    localStorage.setItem('mj-lang', 'de');
    const LanguageSwitch = () => {
      const { lang, setLang } = useLang();
      return (
        <button
          type="button"
          data-test-language-switch
          onClick={() => setLang(lang === 'de' ? 'en' : 'de')}
        >
          switch
        </button>
      );
    };
    const { container } = render(
      <LangProvider>
        <LanguageSwitch />
        <HrCommunicationWorkspace />
      </LangProvider>,
    );
    const deTemplates = createHrCommunicationTemplates('de');
    const enTemplates = createHrCommunicationTemplates('en');
    const deTemplate = deTemplates[0];
    const enTemplate = enTemplates[0];
    const subjectInput = () =>
      container.querySelector<HTMLTextAreaElement>('[data-hr-communication-subject-input]')!;
    const bodyInput = () =>
      container.querySelector<HTMLTextAreaElement>('[data-hr-communication-body-input]')!;
    const previewSubject = () =>
      container.querySelector('[data-hr-communication-preview-subject]')?.textContent;
    const previewBody = () =>
      container.querySelector('[data-hr-communication-preview-body]')?.textContent;

    expect(subjectInput().value).toBe(deTemplate.subject);
    expect(container.querySelector<HTMLInputElement>('[data-hr-communication-placeholder-input="candidateName"]')?.value)
      .toBe(createHrCommunicationDemoValues('de').candidateName);
    expect(previewSubject()).toBe(
      renderHrCommunicationTemplate(deTemplate, createHrCommunicationDemoValues('de')).subject,
    );

    fireEvent.click(container.querySelector('[data-test-language-switch]')!);
    await waitFor(() => {
      expect(subjectInput().value).toBe(enTemplate.subject);
    });
    expect(bodyInput().value).toBe(enTemplate.body);
    expect(container.querySelector<HTMLInputElement>('[data-hr-communication-placeholder-input="candidateName"]')?.value)
      .toBe(createHrCommunicationDemoValues('en').candidateName);
    expect(previewSubject()).toBe(
      renderHrCommunicationTemplate(enTemplate, createHrCommunicationDemoValues('en')).subject,
    );

    fireEvent.click(container.querySelector('[data-test-language-switch]')!);
    await waitFor(() => {
      expect(subjectInput().value).toBe(deTemplate.subject);
    });
    expect(bodyInput().value).toBe(deTemplate.body);

    fireEvent.change(bodyInput(), { target: { value: 'Eigener lokaler Text' } });
    fireEvent.click(container.querySelector('[data-test-language-switch]')!);
    await waitFor(() => {
      expect(subjectInput().value).toBe(enTemplate.subject);
    });
    expect(bodyInput().value).toBe('Eigener lokaler Text');
    expect(previewBody()).toBe('Eigener lokaler Text');
    expect(previewSubject()).toBe(
      renderHrCommunicationTemplate(enTemplate, createHrCommunicationDemoValues('en')).subject,
    );

    confirmTemplateReset(container);
    expect(subjectInput().value).toBe(enTemplate.subject);
    expect(bodyInput().value).toBe(enTemplate.body);
    expect(
      container.querySelector<HTMLInputElement>(
        '[data-hr-communication-placeholder-input="candidateName"]',
      )?.value,
    ).toBe('Alex Example (Synthetic)');
    expectNoNetworkOrStorageWrites();
  });
});
