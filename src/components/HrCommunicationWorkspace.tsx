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
} from '../lib/hrCommunicationTemplates';

interface Props {
  initialTemplateId?: HrCommunicationTemplateId;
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

export default function HrCommunicationWorkspace({ initialTemplateId }: Props) {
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
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const previousTemplatesRef = useRef(new Map(templates.map((item) => [item.id, item])));
  const languageRef = useRef(lang);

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

  useEffect(() => {
    setCopyState('idle');
  }, [rendered.subject, rendered.body]);

  const selectTemplate = (id: HrCommunicationTemplateId) => {
    setSelectedId(id);
    setCopyState('idle');
  };

  const resetTemplate = () => {
    setDraftsByTemplate((current) => ({
      ...current,
      [selectedId]: {
        subject: template.subject,
        body: template.body,
        values: { ...createHrCommunicationDemoValues(lang) },
      },
    }));
    setCopyState('idle');
  };

  const updatePlaceholder = (name: string, value: string) => {
    updateDraft({ values: { ...draft.values, [name]: value } });
  };

  const copyRenderedTemplate = async () => {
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
      aria-labelledby="hr-communication-title"
    >
      <h2 id="hr-communication-title" data-dialog-return-focus tabIndex={-1}>
        {t('hrAlpha.communication.heading')}
      </h2>
      <p data-hr-communication-local-only>{t('hrAlpha.communication.localOnly')}</p>
      <p data-hr-communication-no-send>{t('hrAlpha.communication.noSend')}</p>
      <p data-hr-communication-edit-state={isEdited ? 'edited' : 'original'}>
        {t(isEdited ? 'hr03.communication.editedDraft' : 'hr03.communication.originalTemplate')}
      </p>

      <label>
        {t('hrAlpha.communication.template')}
        <select
          data-hr-communication-template-select
          value={template.id}
          onChange={(event) =>
            selectTemplate(event.target.value as HrCommunicationTemplateId)
          }
        >
          {HR_COMMUNICATION_TEMPLATE_IDS.map((id) => (
            <option key={id} value={id}>
              {t(`hrAlpha.communication.templateName.${id}`)}
            </option>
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
              data-hr-communication-subject-input
              rows={2}
              value={draft.subject}
              onChange={(event) => updateDraft({ subject: event.target.value })}
            />
          </label>
          <label>
            {t('hrAlpha.communication.body')}
            <textarea
              data-hr-communication-body-input
              rows={10}
              value={draft.body}
              onChange={(event) => updateDraft({ body: event.target.value })}
            />
          </label>

          <h4>{t('hrAlpha.communication.placeholders')}</h4>
          {template.placeholders.map((name) => (
            <label key={name}>
              {t(`hrAlpha.communication.placeholder.${name}`)}
              <input
                type="text"
                data-hr-communication-placeholder-input={name}
                placeholder={`{{${name}}}`}
                value={draft.values[name] ?? ''}
                onChange={(event) => updatePlaceholder(name, event.target.value)}
              />
            </label>
          ))}

          <div>
            <button
              type="button"
              data-hr-communication-reset
              onClick={resetTemplate}
            >
              {t('hrAlpha.communication.reset')}
            </button>
            <button
              type="button"
              data-hr-communication-copy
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
    </section>
  );
}
