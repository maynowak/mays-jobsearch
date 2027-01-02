import type {
  HrCommunicationTemplate,
  HrCommunicationTemplateId,
} from './hrExpansionContracts';

/**
 * Deterministic local HR communication templates. All values are synthetic
 * demonstrations; no message is sent, stored or uploaded by these helpers.
 */

export type HrCommunicationLanguage = 'de' | 'en';

export const HR_COMMUNICATION_TEMPLATE_IDS: readonly HrCommunicationTemplateId[] = [
  'applicationAcknowledgement',
  'interviewInvitation',
  'interviewRescheduling',
  'missingInformation',
  'applicationStatusUpdate',
  'respectfulRejection',
  'internalCoordination',
];

export type HrCommunicationPlaceholderName =
  | 'candidateName'
  | 'roleTitle'
  | 'companyName'
  | 'interviewDate'
  | 'interviewTime'
  | 'contactName'
  | 'missingItems'
  | 'status'
  | 'nextStep'
  | 'deadline';

export const HR_COMMUNICATION_PLACEHOLDERS: Readonly<
  Record<HrCommunicationTemplateId, readonly HrCommunicationPlaceholderName[]>
> = {
  applicationAcknowledgement: [
    'candidateName',
    'roleTitle',
    'companyName',
    'contactName',
  ],
  interviewInvitation: [
    'candidateName',
    'roleTitle',
    'companyName',
    'interviewDate',
    'interviewTime',
    'contactName',
  ],
  interviewRescheduling: [
    'candidateName',
    'roleTitle',
    'companyName',
    'interviewDate',
    'interviewTime',
    'nextStep',
    'contactName',
  ],
  missingInformation: [
    'candidateName',
    'roleTitle',
    'companyName',
    'missingItems',
    'deadline',
    'contactName',
  ],
  applicationStatusUpdate: [
    'candidateName',
    'roleTitle',
    'companyName',
    'status',
    'nextStep',
    'contactName',
  ],
  respectfulRejection: [
    'candidateName',
    'roleTitle',
    'companyName',
    'contactName',
  ],
  internalCoordination: [
    'candidateName',
    'roleTitle',
    'companyName',
    'nextStep',
    'deadline',
    'contactName',
  ],
};

const TEMPLATE_CATEGORY: Readonly<
  Record<HrCommunicationTemplateId, HrCommunicationTemplate['category']>
> = {
  applicationAcknowledgement: 'applicant',
  interviewInvitation: 'applicant',
  interviewRescheduling: 'applicant',
  missingInformation: 'applicant',
  applicationStatusUpdate: 'applicant',
  respectfulRejection: 'applicant',
  internalCoordination: 'internal',
};

interface LocalizedTemplateContent {
  readonly subject: Readonly<Record<HrCommunicationLanguage, string>>;
  readonly body: Readonly<Record<HrCommunicationLanguage, string>>;
}

const TEMPLATE_CONTENT: Readonly<
  Record<HrCommunicationTemplateId, LocalizedTemplateContent>
> = {
  applicationAcknowledgement: {
    subject: {
      de: 'Eingangsbestätigung Ihrer Bewerbung als {{roleTitle}} bei {{companyName}}',
      en: 'Application received: {{roleTitle}} at {{companyName}}',
    },
    body: {
      de: [
        'Guten Tag {{candidateName}},',
        '',
        'vielen Dank für Ihre Bewerbung als {{roleTitle}} bei {{companyName}}. Hiermit bestätigen wir den Eingang Ihrer Unterlagen.',
        '',
        'Wir prüfen Ihre Bewerbung sorgfältig anhand der Anforderungen der Stelle und melden uns mit den nächsten Schritten bei Ihnen.',
        '',
        'Freundliche Grüße',
        '{{contactName}}',
      ].join('\n'),
      en: [
        'Hello {{candidateName}},',
        '',
        'Thank you for your application for the role of {{roleTitle}} at {{companyName}}. This message confirms that we have received your documents.',
        '',
        'We will review your application carefully against the requirements of the role and will contact you with the next steps.',
        '',
        'Kind regards,',
        '{{contactName}}',
      ].join('\n'),
    },
  },
  interviewInvitation: {
    subject: {
      de: 'Einladung zum Gespräch als {{roleTitle}} bei {{companyName}}',
      en: 'Invitation to a conversation: {{roleTitle}} at {{companyName}}',
    },
    body: {
      de: [
        'Guten Tag {{candidateName}},',
        '',
        'vielen Dank für Ihre Bewerbung als {{roleTitle}} bei {{companyName}}. Wir möchten Sie herzlich zu einem Gespräch einladen.',
        '',
        'Vorgeschlagener Termin: {{interviewDate}} um {{interviewTime}}.',
        '',
        'Bitte teilen Sie uns mit, ob der Termin für Sie passt. Wenn Sie ein anderes Zeitfenster benötigen, nennen Sie uns gerne Alternativen.',
        '',
        'Freundliche Grüße',
        '{{contactName}}',
      ].join('\n'),
      en: [
        'Hello {{candidateName}},',
        '',
        'Thank you for your application for the role of {{roleTitle}} at {{companyName}}. We would like to invite you to a conversation.',
        '',
        'Proposed appointment: {{interviewDate}} at {{interviewTime}}.',
        '',
        'Please let us know whether this time works for you. If you need a different time slot, you are welcome to suggest alternatives.',
        '',
        'Kind regards,',
        '{{contactName}}',
      ].join('\n'),
    },
  },
  interviewRescheduling: {
    subject: {
      de: 'Terminänderung für Ihr Gespräch als {{roleTitle}} bei {{companyName}}',
      en: 'Rescheduling your conversation: {{roleTitle}} at {{companyName}}',
    },
    body: {
      de: [
        'Guten Tag {{candidateName}},',
        '',
        'wir müssen den für {{interviewDate}} um {{interviewTime}} geplanten Gesprächstermin für die Position als {{roleTitle}} bei {{companyName}} verschieben.',
        '',
        'Als nächsten Schritt schlagen wir vor: {{nextStep}}.',
        '',
        'Bitte teilen Sie uns mit, ob dies für Sie passt oder welche Alternativen Ihnen möglich sind.',
        '',
        'Freundliche Grüße',
        '{{contactName}}',
      ].join('\n'),
      en: [
        'Hello {{candidateName}},',
        '',
        'We need to reschedule the conversation for the role of {{roleTitle}} at {{companyName}}, which was planned for {{interviewDate}} at {{interviewTime}}.',
        '',
        'As a next step, we propose: {{nextStep}}.',
        '',
        'Please let us know whether this works for you or which alternatives would suit you.',
        '',
        'Kind regards,',
        '{{contactName}}',
      ].join('\n'),
    },
  },
  missingInformation: {
    subject: {
      de: 'Rückfrage zu Ihrer Bewerbung als {{roleTitle}} bei {{companyName}}',
      en: 'Question about your application: {{roleTitle}} at {{companyName}}',
    },
    body: {
      de: [
        'Guten Tag {{candidateName}},',
        '',
        'für die weitere Prüfung Ihrer Bewerbung als {{roleTitle}} bei {{companyName}} benötigen wir noch folgende Angaben oder Unterlagen:',
        '',
        '{{missingItems}}',
        '',
        'Bitte reichen Sie diese bis {{deadline}} nach. Falls Sie Fragen haben oder mehr Zeit benötigen, melden Sie sich gerne bei uns.',
        '',
        'Freundliche Grüße',
        '{{contactName}}',
      ].join('\n'),
      en: [
        'Hello {{candidateName}},',
        '',
        'To continue reviewing your application for the role of {{roleTitle}} at {{companyName}}, we still need the following information or documents:',
        '',
        '{{missingItems}}',
        '',
        'Please send these by {{deadline}}. If you have any questions or need more time, please contact us.',
        '',
        'Kind regards,',
        '{{contactName}}',
      ].join('\n'),
    },
  },
  applicationStatusUpdate: {
    subject: {
      de: 'Zwischenstand zu Ihrer Bewerbung als {{roleTitle}} bei {{companyName}}',
      en: 'Status update on your application: {{roleTitle}} at {{companyName}}',
    },
    body: {
      de: [
        'Guten Tag {{candidateName}},',
        '',
        'hiermit möchten wir Ihnen einen Zwischenstand zu Ihrer Bewerbung als {{roleTitle}} bei {{companyName}} geben.',
        '',
        'Aktueller Stand: {{status}}',
        '',
        'Nächster Schritt: {{nextStep}}',
        '',
        'Wir melden uns bei Ihnen, sobald es Neuigkeiten gibt.',
        '',
        'Freundliche Grüße',
        '{{contactName}}',
      ].join('\n'),
      en: [
        'Hello {{candidateName}},',
        '',
        'We would like to give you a brief status update on your application for the role of {{roleTitle}} at {{companyName}}.',
        '',
        'Current status: {{status}}',
        '',
        'Next step: {{nextStep}}',
        '',
        'We will contact you as soon as there is an update.',
        '',
        'Kind regards,',
        '{{contactName}}',
      ].join('\n'),
    },
  },
  respectfulRejection: {
    subject: {
      de: 'Ihre Bewerbung als {{roleTitle}} bei {{companyName}}',
      en: 'Your application for {{roleTitle}} at {{companyName}}',
    },
    body: {
      de: [
        'Guten Tag {{candidateName}},',
        '',
        'vielen Dank für Ihr Interesse an der Position als {{roleTitle}} bei {{companyName}} und für die Zeit, die Sie in Ihre Bewerbung investiert haben.',
        '',
        'Nach sorgfältiger Prüfung können wir Ihre Bewerbung für diese Stelle nicht weiter berücksichtigen. Diese Entscheidung bezieht sich ausschließlich auf den Abgleich mit den Anforderungen dieser konkreten Position und trifft keine Aussage über Ihre Qualifikation oder Eignung im Allgemeinen.',
        '',
        'Wir wünschen Ihnen für Ihre weitere berufliche Zukunft alles Gute.',
        '',
        'Freundliche Grüße',
        '{{contactName}}',
      ].join('\n'),
      en: [
        'Hello {{candidateName}},',
        '',
        'Thank you for your interest in the role of {{roleTitle}} at {{companyName}} and for the time you invested in your application.',
        '',
        'After careful review, we are unable to take your application for this role any further. This decision relates solely to the match with the requirements of this specific position and makes no statement about your qualifications or suitability in general.',
        '',
        'We wish you all the best for your future career.',
        '',
        'Kind regards,',
        '{{contactName}}',
      ].join('\n'),
    },
  },
  internalCoordination: {
    subject: {
      de: 'Interne Abstimmung: Bewerbung als {{roleTitle}} bei {{companyName}}',
      en: 'Internal coordination: application for {{roleTitle}} at {{companyName}}',
    },
    body: {
      de: [
        'Guten Tag {{contactName}},',
        '',
        'bitte stimmen wir intern das weitere Vorgehen zur Bewerbung von {{candidateName}} als {{roleTitle}} bei {{companyName}} ab.',
        '',
        'Vorgeschlagener nächster Schritt: {{nextStep}}',
        '',
        'Bitte um kurze Rückmeldung bis {{deadline}}, damit wir den weiteren Ablauf planen können.',
        '',
        'Vielen Dank.',
      ].join('\n'),
      en: [
        'Hello {{contactName}},',
        '',
        'Please coordinate internally on the next steps for the application from {{candidateName}} for the role of {{roleTitle}} at {{companyName}}.',
        '',
        'Proposed next step: {{nextStep}}',
        '',
        'Please reply briefly by {{deadline}} so that we can plan the further process.',
        '',
        'Thank you.',
      ].join('\n'),
    },
  },
};

/**
 * Clearly synthetic demonstration values. They are prefilled in the local
 * workspace preview and must never be treated as real candidate data.
 */
const DEMO_VALUES: Readonly<Record<HrCommunicationLanguage, Readonly<Record<string, string>>>> = {
  de: {
    candidateName: 'Alex Beispiel (Synthetic)',
    roleTitle: 'Frontend Developer (Synthetic Demo Role)',
    companyName: 'Beispielwerk Demo GmbH (Synthetic)',
    interviewDate: '2026-12-15 (Synthetic)',
    interviewTime: '10:00 (Synthetic)',
    contactName: 'Jordan Muster (Synthetic)',
    missingItems: 'Arbeitszeugnis (Synthetic), Qualifikationsnachweis (Synthetic)',
    status: 'Unterlagen vollständig geprüft (Synthetic)',
    nextStep: 'Rückmeldung nach Abschluss der Prüfung (Synthetic)',
    deadline: '2026-12-12 (Synthetic)',
  },
  en: {
    candidateName: 'Alex Example (Synthetic)',
    roleTitle: 'Frontend Developer (Synthetic Demo Role)',
    companyName: 'Example Studio Demo Ltd. (Synthetic)',
    interviewDate: '2026-12-15 (Synthetic)',
    interviewTime: '10:00 (Synthetic)',
    contactName: 'Jordan Sample (Synthetic)',
    missingItems: 'Reference letter (Synthetic), qualification evidence (Synthetic)',
    status: 'Application documents reviewed (Synthetic)',
    nextStep: 'Response after the review is complete (Synthetic)',
    deadline: '2026-12-12 (Synthetic)',
  },
};

export const createHrCommunicationDemoValues = (
  lang: HrCommunicationLanguage,
): Readonly<Record<string, string>> => ({ ...DEMO_VALUES[lang] });

/** Backwards-compatible DE synthetic values for existing helper consumers/tests. */
export const HR_COMMUNICATION_DEMO_VALUES: Readonly<Record<string, string>> = createHrCommunicationDemoValues('de');

export const createHrCommunicationTemplates = (
  lang: HrCommunicationLanguage,
): readonly HrCommunicationTemplate[] =>
  HR_COMMUNICATION_TEMPLATE_IDS.map((id) => ({
    id,
    category: TEMPLATE_CATEGORY[id],
    subject: TEMPLATE_CONTENT[id].subject[lang],
    body: TEMPLATE_CONTENT[id].body[lang],
    placeholders: [...HR_COMMUNICATION_PLACEHOLDERS[id]],
  }));

const PLACEHOLDER_PATTERN = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;

export const renderHrCommunicationText = (
  text: string,
  values: Readonly<Record<string, string | undefined>>,
): string =>
  text.replace(PLACEHOLDER_PATTERN, (token, name: string) => {
    const value = values[name];
    return typeof value === 'string' && value.trim() !== '' ? value : token;
  });

export interface RenderedHrCommunicationTemplate {
  subject: string;
  body: string;
}

export interface HrCommunicationTemplateValidation {
  unknownPlaceholders: readonly string[];
  missingRequiredValues: readonly string[];
  unresolvedPlaceholders: readonly string[];
  readyToCopy: boolean;
}

export const renderHrCommunicationTemplate = (
  template: HrCommunicationTemplate,
  values: Readonly<Record<string, string | undefined>>,
): RenderedHrCommunicationTemplate => ({
  subject: renderHrCommunicationText(template.subject, values),
  body: renderHrCommunicationText(template.body, values),
});

const placeholderNamesIn = (text: string): string[] => Array.from(
  text.matchAll(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g),
  (match) => match[1],
);

/** Fail-closed validation for the local communication preview/copy action. */
export const validateHrCommunicationTemplate = (
  template: HrCommunicationTemplate,
  values: Readonly<Record<string, string | undefined>>,
): HrCommunicationTemplateValidation => {
  const declared = new Set(template.placeholders);
  const authoredNames = [
    ...placeholderNamesIn(template.subject),
    ...placeholderNamesIn(template.body),
  ];
  const unknownPlaceholders = [...new Set(authoredNames.filter((name) => !declared.has(name)))];
  const usedDeclaredNames = [...new Set(authoredNames.filter((name) => declared.has(name)))];
  const missingRequiredValues = usedDeclaredNames.filter((name) => {
    const value = values[name];
    return typeof value !== 'string' || value.trim() === '';
  });
  const rendered = renderHrCommunicationTemplate(template, values);
  const unresolvedPlaceholders = [...new Set([
    ...placeholderNamesIn(rendered.subject),
    ...placeholderNamesIn(rendered.body),
  ])];
  return {
    unknownPlaceholders,
    missingRequiredValues,
    unresolvedPlaceholders,
    readyToCopy: unknownPlaceholders.length === 0
      && missingRequiredValues.length === 0
      && unresolvedPlaceholders.length === 0,
  };
};
