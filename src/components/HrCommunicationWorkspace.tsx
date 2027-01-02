import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '../i18n';
import type {
  HrCommunicationTemplate,
  HrCommunicationTemplateId,
} from '../lib/hrExpansionContracts';
import {
  HR_COMMUNICATION_TEMPLATE_IDS,
  createHrCommunicationDemoValues,
  createHrCommunicationTemplates,
  renderHrCommunicationTemplate,
  validateHrCommunicationTemplate,
} from '../lib/hrCommunicationTemplates';
import { useAccessibleDialog } from '../lib/useAccessibleDialog';
import type { HrCommunicationImportRequest, HrCommunicationWorkspaceSnapshot } from '../lib/hrWorkspaceData';
import { hrSearchTemplateIdFromSourceId, type HrSearchNavigationRequest } from '../lib/hrSearchIndex';

interface Props {
  initialTemplateId?: HrCommunicationTemplateId;
  importRequest?: HrCommunicationImportRequest | null;
  onSnapshotChange?: (snapshot: HrCommunicationWorkspaceSnapshot) => void;
  onDatasetsReset?: (datasetIds: string[]) => void;
  searchNavigationRequest?: HrSearchNavigationRequest | null;
}

interface EditableTemplateFields {
  subject: string;
  body: string;
  values: Record<string, string>;
}

type CopyState = 'idle' | 'copied' | 'unavailable';

const findTemplate = (
  templates: readonly HrCommunicationTemplate[],
  id: HrCommunicationTemplateId,
): HrCommunicationTemplate =>
  templates.find((template) => template.id === id) ?? templates[0];

export default function HrCommunicationWorkspace({ initialTemplateId, importRequest, onSnapshotChange, onDatasetsReset, searchNavigationRequest }: Props) {
  const { lang, t } = useLang();
  const templates = useMemo(() => createHrCommunicationTemplates(lang), [lang]);
  const [selectedId, setSelectedId] = useState<HrCommunicationTemplateId>(
    initialTemplateId && HR_COMMUNICATION_TEMPLATE_IDS.includes(initialTemplateId)
      ? initialTemplateId
      : HR_COMMUNICATION_TEMPLATE_IDS[0],
  );
  const template = findTemplate(templates, selectedId);
  const [draftsByTemplate, setDraftsByTemplate] = useState<Partial<Record<HrCommunicationTemplateId, EditableTemplateFields>>>({});
  const defaultDraft: EditableTemplateFields = {
    subject: template.subject,
    body: template.body,
    values: { ...createHrCommunicationDemoValues(lang) },
  };
  const draft = draftsByTemplate[selectedId] ?? defaultDraft;
  const workspaceTemplates = useMemo(() => HR_COMMUNICATION_TEMPLATE_IDS.map((id) => {
    const source = findTemplate(templates, id);
    const current = draftsByTemplate[id] ?? {
      subject: source.subject,
      body: source.body,
      values: { ...createHrCommunicationDemoValues(lang) },
    };
    return {
      template: source,
      subject: current.subject,
      body: current.body,
      placeholderValues: { ...current.values },
      edited: current.subject !== source.subject
        || current.body !== source.body
        || Object.entries(createHrCommunicationDemoValues(lang)).some(([name, value]) => current.values[name] !== value),
    };
  }), [draftsByTemplate, lang, templates]);
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const [resetConfirmationOpen, setResetConfirmationOpen] = useState(false);
  const resetDialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(resetDialogRef, resetConfirmationOpen, () => setResetConfirmationOpen(false));
  const previousTemplatesRef = useRef(new Map(templates.map((item) => [item.id, item])));
  const languageRef = useRef(lang);
  const importPinnedTemplateIdsRef = useRef(new Set<HrCommunicationTemplateId>());
  const lastImportRequestGeneration = useRef(0);

  useEffect(() => {
    if (languageRef.current === lang) return;
    const previousLanguage = languageRef.current;
    const nextTemplates = createHrCommunicationTemplates(lang);
    const nextById = new Map(nextTemplates.map((item) => [item.id, item]));
    const previousValues = createHrCommunicationDemoValues(previousLanguage);
    const nextValues = createHrCommunicationDemoValues(lang);
    setDraftsByTemplate((current) => {
      const localized = { ...current };
      HR_COMMUNICATION_TEMPLATE_IDS.forEach((id) => {
        const existing = current[id];
        const previous = previousTemplatesRef.current.get(id);
        const next = nextById.get(id);
        if (!existing || !previous || !next) return;
        if (importPinnedTemplateIdsRef.current.has(id)) return;
        localized[id] = {
          subject: existing.subject === previous.subject ? next.subject : existing.subject,
          body: existing.body === previous.body ? next.body : existing.body,
          values: Object.fromEntries(Object.entries(existing.values).map(([name, value]) => [
            name,
            value === previousValues[name] ? (nextValues[name] ?? value) : value,
          ])),
        };
      });
      return localized;
    });
    previousTemplatesRef.current = nextById;
    languageRef.current = lang;
    setCopyState('idle');
  }, [lang, templates]);

  // W4 MOCEF apply: the shell sends only prevalidated, conflict-free drafts.
  // Updates are local component state and never persisted or sent.
  useEffect(() => {
    if (!importRequest || importRequest.generation <= lastImportRequestGeneration.current) return;
    lastImportRequestGeneration.current = importRequest.generation;
    setDraftsByTemplate((current) => {
      const next = { ...current };
      for (const update of importRequest.templates) {
        next[update.templateId] = {
          subject: update.subject,
          body: update.body,
          values: { ...update.placeholderValues },
        };
        importPinnedTemplateIdsRef.current.add(update.templateId);
      }
      return next;
    });
    setCopyState('idle');
  }, [importRequest]);

  const updateDraft = (patch: Partial<EditableTemplateFields>) => {
    setDraftsByTemplate((current) => ({
      ...current,
      [selectedId]: { ...(current[selectedId] ?? defaultDraft), ...patch },
    }));
  };

  const isEdited = draft.subject !== template.subject
    || draft.body !== template.body
    || Object.entries(createHrCommunicationDemoValues(lang)).some(([name, value]) => draft.values[name] !== value);

  const rendered = renderHrCommunicationTemplate(
    { ...template, subject: draft.subject, body: draft.body },
    draft.values,
  );
  const validation = validateHrCommunicationTemplate(
    { ...template, subject: draft.subject, body: draft.body },
    draft.values,
  );

  useEffect(() => {
    setCopyState('idle');
  }, [rendered.subject, rendered.body]);

  useEffect(() => {
    onSnapshotChange?.({ templates: workspaceTemplates, selectedTemplateId: selectedId });
  }, [onSnapshotChange, selectedId, workspaceTemplates]);

  useEffect(() => {
    if (!searchNavigationRequest || searchNavigationRequest.result.area !== 'communication') return;
    const templateId = hrSearchTemplateIdFromSourceId(searchNavigationRequest.result.sourceId);
    if (templateId && HR_COMMUNICATION_TEMPLATE_IDS.includes(templateId)) {
      setSelectedId(templateId);
      setCopyState('idle');
    }
  }, [searchNavigationRequest]);

  const selectTemplate = (id: HrCommunicationTemplateId) => {
    setSelectedId(id);
    setCopyState('idle');
  };

  const resetCurrentTemplate = () => {
    importPinnedTemplateIdsRef.current.delete(selectedId);
    setDraftsByTemplate((current) => ({
      ...current,
      [selectedId]: {
        subject: template.subject,
        body: template.body,
        values: { ...createHrCommunicationDemoValues(lang) },
      },
    }));
    setCopyState('idle');
    onDatasetsReset?.([`hr-communication-${selectedId}`]);
  };

  const requestResetTemplate = () => {
    if (isEdited) setResetConfirmationOpen(true);
    else resetCurrentTemplate();
  };

  const updatePlaceholder = (name: string, value: string) => {
    updateDraft({ values: { ...draft.values, [name]: value } });
  };

  const copyRenderedTemplate = async () => {
    if (!validation.readyToCopy) {
      setCopyState('idle');
      return;
    }
    const text = `${rendered.subject}\n\n${rendered.body}`;
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (!clipboard || typeof clipboard.writeText !== 'function') {
      setCopyState('unavailable');
      return;
    }
    try {
      await clipboard.writeText(text);
      setCopyState('copied');
    } catch {
      setCopyState('unavailable');
    }
  };

  return (
    <section
      className="hr-alpha-workspace"
      data-hr-communication-workspace
      data-dialog-scope
      aria-labelledby="hr-communication-title"
    >
      <h2 id="hr-communication-title" data-dialog-return-focus tabIndex={-1}>
        {t('hrAlpha.communication.heading')}
      </h2>
      <p data-hr-communication-local-only>{t('hrAlpha.communication.localOnly')}</p>
      <p data-hr-communication-no-send>{t('hrAlpha.communication.noSend')}</p>
      <p data-hr-ux-draft-lifetime>{t('hrUx.draft.inMemoryLifetime')}</p>
      <p data-hr-communication-edit-state={isEdited ? 'edited' : 'original'}>
        {t(isEdited ? 'hr03.communication.editedDraft' : 'hr03.communication.originalTemplate')}
      </p>
      <section
        data-hr-communication-validation
        data-hr-communication-ready-to-copy={validation.readyToCopy}
        aria-live="polite"
        aria-label={t('hrUx.communication.validation.heading')}
      >
        <h3>{t('hrUx.communication.validation.heading')}</h3>
        {validation.readyToCopy ? <p>{t('hrUx.communication.validation.ready')}</p> : null}
        {!validation.readyToCopy ? (
          <div role="alert" data-hr-communication-validation-errors>
            <ul>
              {validation.unknownPlaceholders.map((name) => (
                <li key={`unknown-${name}`} data-hr-communication-unknown-placeholder={name}>
                  {t('hrUx.communication.validation.unknown', { placeholder: name })}
                </li>
              ))}
              {validation.missingRequiredValues.map((name) => (
                <li key={`missing-${name}`} data-hr-communication-missing-value={name}>
                  {t('hrUx.communication.validation.missing', { placeholder: t(`hrAlpha.communication.placeholder.${name}`) })}
                </li>
              ))}
              {validation.unresolvedPlaceholders.map((name) => (
                <li key={`unresolved-${name}`} data-hr-communication-unresolved-placeholder={name}>
                  {t('hrUx.communication.validation.unresolved', { placeholder: name })}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <label>
        {t('hrAlpha.communication.template')}
        <select
          id="hr-search-communication-template"
          data-hr-communication-template-select
          value={template.id}
          onChange={(event) =>
            selectTemplate(event.target.value as HrCommunicationTemplateId)
          }
        >
          {(['applicant', 'internal'] as const).map((category) => (
            <optgroup key={category} label={t(`hrAlpha.communication.category.${category}`)}>
              {HR_COMMUNICATION_TEMPLATE_IDS
                .filter((id) => templates.find((item) => item.id === id)?.category === category)
                .map((id) => (
                  <option key={id} value={id}>{t(`hrAlpha.communication.templateName.${id}`)}</option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <p data-hr-communication-category={template.category}>
        {t(`hrAlpha.communication.category.${template.category}`)}
      </p>

      <div className="hr-alpha-process__compare">
        <article>
          <h3>{t('hrAlpha.communication.editor')}</h3>
          <label>
            {t('hrAlpha.communication.subject')}
            <textarea
              id="hr-search-communication-subject"
              data-hr-communication-subject-input
              rows={2}
              value={draft.subject}
              onChange={(event) => updateDraft({ subject: event.target.value })}
            />
          </label>
          <label>
            {t('hrAlpha.communication.body')}
            <textarea
              id="hr-search-communication-body"
              data-hr-communication-body-input
              rows={10}
              value={draft.body}
              onChange={(event) => updateDraft({ body: event.target.value })}
            />
          </label>

          <details className="hr-ux-disclosure" data-hr-communication-placeholder-editor>
            <summary>{t('hrAlpha.communication.placeholders')}</summary>
            {template.placeholders.map((name) => (
              <label key={name}>
                {t(`hrAlpha.communication.placeholder.${name}`)}
                <input
                  type="text"
                  data-hr-communication-placeholder-input={name}
                  aria-invalid={validation.missingRequiredValues.includes(name)}
                  placeholder={`{{${name}}}`}
                  value={draft.values[name] ?? ''}
                  onChange={(event) => updatePlaceholder(name, event.target.value)}
                />
              </label>
            ))}
          </details>

          <div>
            <button
              type="button"
              data-hr-communication-reset
              onClick={requestResetTemplate}
            >
              {t('hrAlpha.communication.reset')}
            </button>
            <button
              type="button"
              data-hr-communication-copy
              disabled={!validation.readyToCopy}
              onClick={() => {
                void copyRenderedTemplate();
              }}
            >
              {t('hrAlpha.communication.copy')}
            </button>
          </div>
          {copyState !== 'idle' ? (
            <p role="status" data-hr-communication-copy-status={copyState}>
              {t(
                copyState === 'copied'
                  ? 'hrAlpha.communication.copySuccess'
                  : 'hrAlpha.communication.copyUnavailable',
              )}
            </p>
          ) : null}
        </article>

        <article
          className="hr-alpha-workspace__preview"
          aria-label={t('hrAlpha.communication.preview')}
        >
          <h3>{t('hrAlpha.communication.preview')}</h3>
          <p data-hr-communication-preview-subject>{rendered.subject}</p>
          <pre data-hr-communication-preview-body>{rendered.body}</pre>
        </article>
      </div>
      {resetConfirmationOpen ? (
        <div
          ref={resetDialogRef}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="hr-communication-reset-title"
          aria-describedby="hr-communication-reset-body"
          tabIndex={-1}
          data-hr-communication-reset-dialog
        >
          <h3 id="hr-communication-reset-title">{t('hrUx.communication.resetTitle')}</h3>
          <p id="hr-communication-reset-body">{t('hrUx.communication.resetBody', { template: t(`hrAlpha.communication.templateName.${selectedId}`) })}</p>
          <button
            type="button"
            data-dialog-initial-focus
            data-hr-communication-confirm-reset
            onClick={() => { resetCurrentTemplate(); setResetConfirmationOpen(false); }}
          >
            {t('hrUx.communication.resetConfirm')}
          </button>
          <button type="button" data-hr-communication-cancel-reset onClick={() => setResetConfirmationOpen(false)}>
            {t('hrUx.communication.resetCancel')}
          </button>
        </div>
      ) : null}
    </section>
  );
}
