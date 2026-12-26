import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '../i18n';
import type {
  HrCommunicationTemplate,
  HrCommunicationTemplateId,
} from '../lib/hrExpansionContracts';
import {
  HR_COMMUNICATION_DEMO_VALUES,
  HR_COMMUNICATION_TEMPLATE_IDS,
  createHrCommunicationTemplates,
  renderHrCommunicationTemplate,
} from '../lib/hrCommunicationTemplates';

interface Props {
  initialTemplateId?: HrCommunicationTemplateId;
}

interface EditableTemplateFields {
  subject: string;
  body: string;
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
  const [fields, setFields] = useState<EditableTemplateFields>(() => ({
    subject: template.subject,
    body: template.body,
  }));
  const [values, setValues] = useState<Record<string, string>>(() => ({
    ...HR_COMMUNICATION_DEMO_VALUES,
  }));
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const previousTemplateRef = useRef<HrCommunicationTemplate>(template);
  const languageAtTemplateRef = useRef(lang);

  useEffect(() => {
    if (languageAtTemplateRef.current === lang) return;
    const next = findTemplate(createHrCommunicationTemplates(lang), selectedId);
    const previous = previousTemplateRef.current;
    setFields((current) => ({
      subject: current.subject === previous.subject ? next.subject : current.subject,
      body: current.body === previous.body ? next.body : current.body,
    }));
    previousTemplateRef.current = next;
    languageAtTemplateRef.current = lang;
    setCopyState('idle');
  }, [lang, selectedId]);

  const rendered = renderHrCommunicationTemplate(
    { ...template, subject: fields.subject, body: fields.body },
    values,
  );

  useEffect(() => {
    setCopyState('idle');
  }, [rendered.subject, rendered.body]);

  const selectTemplate = (id: HrCommunicationTemplateId) => {
    const next = findTemplate(createHrCommunicationTemplates(lang), id);
    setSelectedId(id);
    previousTemplateRef.current = next;
    languageAtTemplateRef.current = lang;
    setFields({ subject: next.subject, body: next.body });
    setCopyState('idle');
  };

  const resetTemplate = () => {
    const fresh = findTemplate(createHrCommunicationTemplates(lang), selectedId);
    previousTemplateRef.current = fresh;
    languageAtTemplateRef.current = lang;
    setFields({ subject: fresh.subject, body: fresh.body });
    setValues({ ...HR_COMMUNICATION_DEMO_VALUES });
    setCopyState('idle');
  };

  const updatePlaceholder = (name: string, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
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
              value={fields.subject}
              onChange={(event) =>
                setFields((current) => ({ ...current, subject: event.target.value }))
              }
            />
          </label>
          <label>
            {t('hrAlpha.communication.body')}
            <textarea
              data-hr-communication-body-input
              rows={10}
              value={fields.body}
              onChange={(event) =>
                setFields((current) => ({ ...current, body: event.target.value }))
              }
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
                value={values[name] ?? ''}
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
