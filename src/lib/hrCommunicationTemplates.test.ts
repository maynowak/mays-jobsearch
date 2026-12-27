import { describe, expect, it } from 'vitest';
import type { HrCommunicationTemplateId } from './hrExpansionContracts';
import {
  HR_COMMUNICATION_DEMO_VALUES,
  HR_COMMUNICATION_PLACEHOLDERS,
  HR_COMMUNICATION_TEMPLATE_IDS,
  createHrCommunicationDemoValues,
  createHrCommunicationTemplates,
  renderHrCommunicationTemplate,
  renderHrCommunicationText,
  validateHrCommunicationTemplate,
} from './hrCommunicationTemplates';

const EXPECTED_IDS: readonly HrCommunicationTemplateId[] = [
  'applicationAcknowledgement',
  'interviewInvitation',
  'interviewRescheduling',
  'missingInformation',
  'applicationStatusUpdate',
  'respectfulRejection',
  'internalCoordination',
];

const EXPECTED_CATEGORIES: Readonly<
  Record<HrCommunicationTemplateId, 'applicant' | 'internal'>
> = {
  applicationAcknowledgement: 'applicant',
  interviewInvitation: 'applicant',
  interviewRescheduling: 'applicant',
  missingInformation: 'applicant',
  applicationStatusUpdate: 'applicant',
  respectfulRejection: 'applicant',
  internalCoordination: 'internal',
};

const DEMO_MARKERS = [
  'Beispielwerk Demo GmbH',
  'Alex Beispiel',
  'Frontend Developer',
  '2026-12-15',
  'Jordan Muster',
  '2026-12-12',
];

const extractTokens = (text: string): readonly string[] =>
  Array.from(text.matchAll(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g), (match) => match[1]);

describe('hrCommunicationTemplates', () => {
  it('provides all seven deterministic templates in DE and EN with expected categories', () => {
    expect(HR_COMMUNICATION_TEMPLATE_IDS).toEqual(EXPECTED_IDS);
    expect(createHrCommunicationTemplates('de')).toEqual(createHrCommunicationTemplates('de'));
    expect(createHrCommunicationTemplates('en')).toEqual(createHrCommunicationTemplates('en'));

    const de = createHrCommunicationTemplates('de');
    const en = createHrCommunicationTemplates('en');
    expect(de.map(({ id }) => id)).toEqual(EXPECTED_IDS);
    expect(en.map(({ id }) => id)).toEqual(EXPECTED_IDS);

    for (const id of EXPECTED_IDS) {
      const german = de.find((template) => template.id === id)!;
      const english = en.find((template) => template.id === id)!;
      expect(german.category).toBe(EXPECTED_CATEGORIES[id]);
      expect(english.category).toBe(EXPECTED_CATEGORIES[id]);
      expect(german.subject.trim()).not.toBe('');
      expect(german.body.trim()).not.toBe('');
      expect(english.subject.trim()).not.toBe('');
      expect(english.body.trim()).not.toBe('');
      expect(german.subject).not.toBe(english.subject);
      expect(german.body).not.toBe(english.body);
    }

    expect(de.find(({ id }) => id === 'internalCoordination')?.category).toBe('internal');
    expect(de.filter(({ category }) => category === 'applicant')).toHaveLength(6);
  });

  it('declares the exact placeholder set per template and uses only those placeholders', () => {
    for (const lang of ['de', 'en'] as const) {
      for (const template of createHrCommunicationTemplates(lang)) {
        const declared = HR_COMMUNICATION_PLACEHOLDERS[template.id];
        expect(template.placeholders).toEqual(declared);
        expect(declared.length).toBeGreaterThan(0);

        const tokens = [...extractTokens(template.subject), ...extractTokens(template.body)];
        expect(new Set(tokens)).toEqual(new Set(declared));
        for (const name of declared) {
          expect(`${template.subject}\n${template.body}`).toContain(`{{${name}}}`);
        }
        expect(template.subject.replace(/\{\{\s*[A-Za-z0-9_]+\s*\}\}/g, '')).not.toContain('{{');
        expect(template.body.replace(/\{\{\s*[A-Za-z0-9_]+\s*\}\}/g, '')).not.toContain('{{');
      }
    }
  });

  it('never embeds synthetic demo values or concrete company facts in the raw templates', () => {
    for (const lang of ['de', 'en'] as const) {
      for (const template of createHrCommunicationTemplates(lang)) {
        const raw = `${template.subject}\n${template.body}`;
        for (const marker of DEMO_MARKERS) {
          expect(raw).not.toContain(marker);
        }
        expect(raw).not.toMatch(/Synthetic/);
        expect(raw).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
        expect(raw).not.toMatch(/https?:\/\//);
      }
    }
  });

  it('provides synthetic demo values for every declared placeholder and renders without leftovers', () => {
    const declared = new Set(
      Object.values(HR_COMMUNICATION_PLACEHOLDERS).flatMap((names) => [...names]),
    );
    expect(new Set(Object.keys(HR_COMMUNICATION_DEMO_VALUES))).toEqual(declared);
    for (const value of Object.values(HR_COMMUNICATION_DEMO_VALUES)) {
      expect(value).toContain('Synthetic');
      expect(value).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    }

    for (const lang of ['de', 'en'] as const) {
      const localizedValues = createHrCommunicationDemoValues(lang);
      expect(Object.keys(localizedValues)).toEqual(Object.keys(HR_COMMUNICATION_DEMO_VALUES));
      for (const template of createHrCommunicationTemplates(lang)) {
        const rendered = renderHrCommunicationTemplate(template, localizedValues);
        expect(rendered.subject).not.toContain('{{');
        expect(rendered.body).not.toContain('{{');
        expect(rendered.body).toContain(localizedValues.candidateName);
        expect(rendered.subject).toContain('Frontend Developer (Synthetic Demo Role)');
      }
    }
    expect(createHrCommunicationDemoValues('en').status).toBe('Application documents reviewed (Synthetic)');
    expect(createHrCommunicationDemoValues('de').status).toBe('Unterlagen vollständig geprüft (Synthetic)');
  });

  it('substitutes placeholders literally and leaves missing or blank values visibly unresolved', () => {
    expect(
      renderHrCommunicationText(
        'Hello {{candidateName}} / {{ roleTitle }} / {{unknown}}',
        { candidateName: 'Sam Synthetic', roleTitle: '   ' },
      ),
    ).toBe('Hello Sam Synthetic / {{ roleTitle }} / {{unknown}}');

    expect(
      renderHrCommunicationText('Hi {{name}}', { name: 'A $& B' }),
    ).toBe('Hi A $& B');

    expect(
      renderHrCommunicationText('Hi {{candidateName}}', {
        candidateName: 'Value with {{roleTitle}}',
        roleTitle: 'Should not be substituted recursively',
      }),
    ).toBe('Hi Value with {{roleTitle}}');

    const [template] = createHrCommunicationTemplates('en');
    const rendered = renderHrCommunicationTemplate(template, {});
    expect(rendered.subject).toBe(template.subject);
    expect(rendered.body).toBe(template.body);
    expect(rendered.body).toContain('{{candidateName}}');
    expect(rendered.body).toContain('{{contactName}}');
  });

  it('validates unknown variables and missing values before a template is copy-ready', () => {
    const [template] = createHrCommunicationTemplates('en');
    const values = createHrCommunicationDemoValues('en');
    expect(validateHrCommunicationTemplate(template, values)).toMatchObject({
      unknownPlaceholders: [],
      missingRequiredValues: [],
      unresolvedPlaceholders: [],
      readyToCopy: true,
    });

    const incomplete = {
      ...template,
      subject: 'Hello {{candidateName}} — {{roleTtile}}',
      body: 'We will contact you about {{roleTitle}}.',
    };
    const result = validateHrCommunicationTemplate(incomplete, { ...values, candidateName: '  ' });
    expect(result).toEqual({
      unknownPlaceholders: ['roleTtile'],
      missingRequiredValues: ['candidateName'],
      unresolvedPlaceholders: ['candidateName', 'roleTtile'],
      readyToCopy: false,
    });
  });

  it('uses respectful, neutral and non-discriminatory wording for respectful rejection', () => {
    const de = createHrCommunicationTemplates('de').find(
      ({ id }) => id === 'respectfulRejection',
    )!;
    const en = createHrCommunicationTemplates('en').find(
      ({ id }) => id === 'respectfulRejection',
    )!;

    expect(de.subject).toContain('{{roleTitle}}');
    expect(de.body).toContain('vielen Dank');
    expect(de.body).toContain('nicht weiter berücksichtigen');
    expect(de.body).toContain('keine Aussage über Ihre Qualifikation oder Eignung im Allgemeinen');
    expect(de.body).toContain('alles Gute');

    expect(en.subject).toContain('{{roleTitle}}');
    expect(en.body).toContain('Thank you');
    expect(en.body).toContain('unable to take your application');
    expect(en.body).toContain('makes no statement about your qualifications or suitability in general');
    expect(en.body).toContain('all the best');

    const discriminatory = /\b(?:age|gender|religion|nationality|ethnicity|disability|health|pregnancy|family\s+status|marital|photo|culture\s+fit|alter|geschlecht|religion|nationalität|ethnie|behinderung|gesundheit|schwangerschaft|familienstand|foto)\b/iu;
    for (const template of [de, en]) {
      expect(`${template.subject}\n${template.body}`).not.toMatch(discriminatory);
    }
  });

  it('renders every template into independent local copies on each factory call', () => {
    const first = createHrCommunicationTemplates('de');
    const second = createHrCommunicationTemplates('de');
    expect(second).toEqual(first);
    expect(second).not.toBe(first);
    expect(second[0]).not.toBe(first[0]);
    expect(second[0].placeholders).not.toBe(first[0].placeholders);
  });
});
