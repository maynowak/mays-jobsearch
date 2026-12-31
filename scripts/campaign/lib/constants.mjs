// MAYS-MARKETING-CAMPAIGN-01-WAVE-B — shared constants (no framework, no network).

export const SITE_HOST = 'www.mays-job-matcher.app';
export const SITE_ORIGIN = `https://${SITE_HOST}`;
export const BRAND_NAME = 'Mays-Jobsearch';
export const BRAND_DOMAIN = SITE_HOST;
export const BRAND_LINK = `${SITE_ORIGIN}/`;

export const GATE_IDS = ['PG01', 'PG02', 'PG03', 'PG04', 'PG05', 'PG06', 'PG07'];
export const VALID_GATE_STATUSES = ['OPEN', 'BLOCKED', 'PASS'];
export const LIFECYCLE_STATES = [
  'ROUTE_DEFINED',
  'TEMPLATE_READY',
  'CONTENT_DRAFT',
  'ASSET_PENDING',
  'OWNER_APPROVED',
  'PREVIEW_READY',
  'PUBLICATION_READY',
  'PUBLISHED',
];

export const CAMPAIGN_PATH_PATTERN = /^(?:\/en)?\/wehe-du-benutzt-es(?:\/[a-z0-9-]+)?$/;
export const CAMPAIGN_ROUTE_PREFIX = '/wehe-du-benutzt-es';
export const CAMPAIGN_EN_ROUTE_PREFIX = '/en/wehe-du-benutzt-es';

export const HUB_PATH_DE = '/wehe-du-benutzt-es';
export const HUB_PATH_EN = '/en/wehe-du-benutzt-es';

export const EXPECTED_MOTIF_IDS = ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'P08', 'P09', 'P10', 'P11', 'P12', 'P13'];
export const EXPECTED_MOTIF_SLUGS = {
  P01: 'weeeehe',
  P02: 'unbekannt',
  P03: 'papier',
  P04: 'aktenschrank',
  P05: 'ats',
  P06: 'anschreiben',
  P07: 'lebenslauf',
  P08: 'mocef',
  P09: 'interview',
  P10: 'planung',
  P11: 'diagramme',
  P12: 'datenschutz',
  P13: 'hr-ausblick',
};

export const VISUAL_ORDER = ['P01', 'P02', 'P04', 'P05', 'P08', 'P11', 'P03', 'P06', 'P07', 'P09', 'P10', 'P12', 'P13'];

export const P01_COPY_EXPECTED =
  "Weeeehe!\nAus eigener Jobsuche entstanden,\num vieles an einem Ort zu wandeln.\nZu viele Portale → Zu viele Klicks → Immer wieder von vorne.\nWo habe ich das noch mal?\nWas habe ich wann und warum gemacht?\nLieber Mays-Jobsearch als helfende Hand!";

export const P02_COPY_EXPECTED =
  "Unbekannt? Muss ja schlecht sein.\nJobsuche, Matching, ATS-Analyse, Lebenslauf und Bewerbungsmanagement.\nKomisch, oder?";

export const P13_COPY_EXPECTED =
  "Dieses Motiv befindet sich in Entwicklung. Inhalte werden vor Veröffentlichung geprüft.";

export const PUBLIC_META_ROBOTS = 'index,follow,max-image-preview:large';
export const PREVIEW_META_ROBOTS = 'noindex,nofollow';
