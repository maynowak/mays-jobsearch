// MAYS-MARKETING-CAMPAIGN-01-WAVE-B — static-first campaign HTML template.
// Escapes all registry text. No scripts, no tracking, no external assets.

import {
  BRAND_DOMAIN,
  BRAND_LINK,
  BRAND_NAME,
  PREVIEW_META_ROBOTS,
  PUBLIC_META_ROBOTS,
  SITE_ORIGIN,
} from '../lib/constants.mjs';
import { escapeAttr, escapeHtml, metaName, metaProperty } from '../lib/html.mjs';
import { getVariant } from '../lib/registry.mjs';

function absoluteUrl(path) {
  return `${SITE_ORIGIN}${path}`;
}

function rootRelative(publicUrl) {
  try {
    return new URL(publicUrl).pathname;
  } catch {
    return publicUrl;
  }
}

function buildHead({ route, entity, metadata, ogImageUrl, ogImageAlt, hreflangLinks, mode, openDesignPreview = false }) {
  const title = metadata.title;
  const description = metadata.description;
  const canonical = route.canonical;
  const robots = mode === 'public' ? PUBLIC_META_ROBOTS : PREVIEW_META_ROBOTS;
  const locale = route.language === 'de' ? 'de_DE' : 'en_US';
  const hreflang = (hreflangLinks || []).map((link) =>
    `<link rel="alternate" hreflang="${escapeAttr(link.hreflang)}" href="${escapeAttr(link.href)}">`
  );
  if (openDesignPreview) {
    // Open design preview: noindex only; no production canonical/OG/X-card URLs
    // that could be misread as an approved public campaign page.
    return [
      '<!DOCTYPE html>',
      `<html lang="${escapeAttr(route.language)}">`,
      '<head>',
      '  <meta charset="utf-8">',
      '  <meta name="viewport" content="width=device-width, initial-scale=1">',
      `  <title>${escapeHtml(title)}</title>`,
      `  ${metaName('description', description)}`,
      `  ${metaName('robots', robots)}`,
      '  <link rel="icon" href="/favicon.ico" sizes="any">',
      '  <link rel="stylesheet" href="/campaign/campaign.css">',
      '</head>',
      `<body class="campaign-page campaign-page--${mode} campaign-page--open-preview" data-campaign-mode="${escapeAttr(mode)}" data-open-design-preview="true" data-campaign-route-id="${escapeAttr(route.routeId)}">`,
      '  <a class="skip-link" href="#main">Zum Inhalt springen</a>',
    ].join('\n');
  }
  return [
    '<!DOCTYPE html>',
    `<html lang="${escapeAttr(route.language)}">`,
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${escapeHtml(title)}</title>`,
    `  ${metaName('description', description)}`,
    `  ${metaName('robots', robots)}`,
    `  <link rel="canonical" href="${escapeAttr(canonical)}">`,
    ...hreflang.map((line) => `  ${line}`),
    `  ${metaProperty('og:type', 'website')}`,
    `  ${metaProperty('og:locale', locale)}`,
    `  ${metaProperty('og:site_name', BRAND_NAME)}`,
    `  ${metaProperty('og:title', title)}`,
    `  ${metaProperty('og:description', description)}`,
    `  ${metaProperty('og:url', canonical)}`,
    `  ${metaProperty('og:image', ogImageUrl)}`,
    `  ${metaProperty('og:image:width', '1200')}`,
    `  ${metaProperty('og:image:height', '630')}`,
    `  ${metaProperty('og:image:alt', ogImageAlt)}`,
    `  ${metaName('twitter:card', 'summary_large_image')}`,
    `  ${metaName('twitter:title', title)}`,
    `  ${metaName('twitter:description', description)}`,
    `  ${metaName('twitter:image', ogImageUrl)}`,
    `  ${metaName('twitter:image:alt', ogImageAlt)}`,
    '  <link rel="icon" href="/favicon.ico" sizes="any">',
    '  <link rel="stylesheet" href="/campaign/campaign.css">',
    '</head>',
    `<body class="campaign-page campaign-page--${mode}" data-campaign-mode="${escapeAttr(mode)}" data-campaign-route-id="${escapeAttr(route.routeId)}">`,
    '  <a class="skip-link" href="#main">Zum Inhalt springen</a>',
  ].join('\n');
}

function previewBanner(route, mode, openDesignPreview = false) {
  if (mode !== 'preview') return '';
  if (openDesignPreview) {
    return [
      '<div class="preview-banner" role="status">',
      '  <div class="campaign-shell preview-banner__inner">',
      '    <strong>Design-Preview</strong>',
      '    <span>Arbeitsstand · Entwurf, nicht veröffentlicht.</span>',
      '    <span class="preview-banner__brand">Mays-Jobsearch · www.mays-job-matcher.app</span>',
      '  </div>',
      '</div>',
    ].join('\n');
  }
  return [
    '<div class="preview-banner" role="status">',
    '  <div class="campaign-shell preview-banner__inner">',
    '    <strong>Vorschau-Arbeitsstand</strong>',
    '    <span>Nicht freigegeben, nicht veröffentlicht, nicht indexierbar.</span>',
    `    <code>${escapeHtml(route.routeId)} · ${escapeHtml(route.lifecycle.state)} · PUBLIC_INDEXABLE=0</code>`,
    '  </div>',
    '</div>',
  ].join('\n');
}

function buildHeader({ route, cta }) {
  const hubPath = route.parentHub;
  const homeLabel = 'Startseite';
  return [
    '<header class="site-header">',
    '  <div class="campaign-shell site-header__inner">',
    `    <a class="brand" href="${escapeAttr(BRAND_LINK)}" aria-label="${escapeAttr(`${BRAND_NAME} Startseite`)}">`,
    `      <span class="brand__name">${escapeHtml(BRAND_NAME)}</span>`,
    `      <span class="brand__domain">${escapeHtml(BRAND_DOMAIN)}</span>`,
    '    </a>',
    '    <nav class="site-nav" aria-label="Kampagnen-Navigation">',
    `      <a href="/">${escapeHtml(homeLabel)}</a>`,
    `      <a href="${escapeAttr(hubPath)}"${route.kind === 'hub' ? ' aria-current="page"' : ''}>Kampagnen-Hub</a>`,
    `      <a class="nav-cta" href="${escapeAttr(cta.target)}">${escapeHtml(cta.label)}</a>`,
    '    </nav>',
    '  </div>',
    '</header>',
  ].join('\n');
}

function previewGateBlock({ route, eligibility, extraNotice, mode, openDesignPreview = false }) {
  if (mode !== 'preview') return '';
  if (openDesignPreview) {
    return [
      '  <aside class="preview-note preview-note--open" aria-label="Design-Preview-Hinweis">',
      '    <strong>Design-Preview:</strong> Arbeitsstand zur visuellen Entwicklung. Inhalte und Bilder sind Platzhalter bzw. Entwürfe; keine Veröffentlichung, keine Produktzusage.',
      '  </aside>',
    ].join('\n');
  }
  const reasons = eligibility?.excludedReasons || [];
  const list = reasons.length
    ? reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join('')
    : '<li>Keine Sperren im Fixture-Kontext.</li>';
  return [
    '  <aside class="preview-note" aria-label="Vorschauhinweis">',
    `    <strong>Vorschau:</strong> ${escapeHtml(extraNotice || 'Dieser Arbeitsstand ist nicht veröffentlicht und nicht indexierbar.')}`,
    '    <details class="preview-gates">',
    `      <summary>Vorschau-Status: ${escapeHtml(route.lifecycle.state)} · ${reasons.length} offene Sperren</summary>`,
    `      <ul>${list}</ul>`,
    '    </details>',
    '  </aside>',
  ].join('\n');
}

function renderHubVisual({ route, hub, mode, candidateHrefByMotif }) {
  if (mode === 'preview') {
    // Hub has no separate motif asset; the P01 candidate is intentionally not
    // reused as a hub hero to avoid pretending a hub visual exists.
    return [
      '<figure class="hero__visual">',
      '  <div class="visual-frame">',
      `    <div class="projection-placeholder" role="img" aria-label="${escapeAttr(hub.altText.de)}">`,
      '      <div>',
      '        <div class="projection-placeholder__jobs" aria-hidden="true">JOBS</div>',
      `        <p class="projection-placeholder__title">${escapeHtml(hub.title)}</p>`,
      '        <p class="projection-placeholder__label">Kampagnen-Hub mit 13 Motiven · Visuals P01 und P02 zuerst, weitere Assets folgen nach Freigabe.</p>',
      '      </div>',
      '    </div>',
      '    <figcaption>Konzeptansicht der digitalen JOBS-Wandprojektion. Kein freigegebenes Motiv-Asset.</figcaption>',
      '  </div>',
      '</figure>',
    ].join('\n');
  }
  return [
    '<figure class="hero__visual">',
    '  <div class="visual-frame">',
    `    <div class="projection-placeholder" role="img" aria-label="${escapeAttr(hub.altText.de)}">`,
    '      <div>',
    '        <div class="projection-placeholder__jobs" aria-hidden="true">JOBS</div>',
    `        <p class="projection-placeholder__title">${escapeHtml(hub.title)}</p>`,
    '      </div>',
    '    </div>',
    '  </div>',
    '</figure>',
  ].join('\n');
}

const WAVE_C_ACTS = [
  { key: 'neugier', number: 'I', title: 'Neugier', range: 'P01–P02', question: 'Was ist das?' },
  { key: 'wiedererkennung', number: 'II', title: 'Wiedererkennung', range: 'P03–P04', question: 'Das kenne ich!' },
  { key: 'faehigkeiten', number: 'III', title: 'Fähigkeiten', range: 'P05–P08', question: 'Das könnte mir helfen.' },
  { key: 'neue-moeglichkeiten', number: 'IV', title: 'Neue Möglichkeiten', range: 'P09–P12', question: 'Das kann ich damit machen?' },
  { key: 'finale', number: 'V', title: 'Finale', range: 'P13', question: 'Die andere Perspektive.' },
];
const WAVE_C_MOTIF_ACT = {
  P01: 'neugier', P02: 'neugier', P03: 'wiedererkennung', P04: 'wiedererkennung',
  P05: 'faehigkeiten', P06: 'faehigkeiten', P07: 'faehigkeiten', P08: 'faehigkeiten',
  P09: 'neue-moeglichkeiten', P10: 'neue-moeglichkeiten', P11: 'neue-moeglichkeiten', P12: 'neue-moeglichkeiten',
  P13: 'finale',
};

function waveCActFor(motifId) {
  return WAVE_C_ACTS.find((act) => act.key === WAVE_C_MOTIF_ACT[motifId]) || WAVE_C_ACTS[0];
}

/** Reusable digital JOBS signature: dotted world map, data points, arcs, JOBS label, bars, case. No numeric data. */
function jobsWorldMapSignature(scope = 'default') {
  const cls = `jobs-signature jobs-signature--${scope}`;
  return [
    `<svg class="${cls}" viewBox="0 0 640 360" role="presentation" aria-hidden="true" focusable="false">`,
    '  <g fill="none" stroke="#19D1E6" stroke-width="1.1" opacity="0.24">',
    '    <path d="M20 70h600M20 140h600M20 210h600M20 280h600"/>',
    '    <path d="M80 20v320M180 20v320M280 20v320M380 20v320M480 20v320M580 20v320"/>',
    '  </g>',
    '  <g fill="#19D1E6" opacity="0.66">',
    '    <path d="M92 112c18-19 48-24 74-12 15 7 17 23 4 34-15 12-41 11-57 3-10-5-26-8-21-25z"/>',
    '    <path d="M142 152c13-7 28 4 31 21 3 20-7 43-17 59-10 16-22 33-32 29-10-4-7-26-4-44 3-23 8-53 22-65z"/>',
    '    <path d="M358 108c24-10 55-8 82 3 22 8 42 10 60 17 14 6 8 21-13 24-27 5-52 2-79-3-22-4-50-6-60-18-6-9 1-19 10-23z"/>',
    '    <path d="M434 166c18-4 40 2 52 16 9 12 1 29-17 36-20 9-44 17-62 14-17-2-20-19-10-34 8-14 21-28 37-32z"/>',
    '    <path d="M350 220c16-4 35 2 47 12 6 8-4 18-18 22-15 4-35 4-46-4-9-7 1-25 17-30z"/>',
    '    <path d="M492 238c15-5 38-4 47 8 6 8 0 18-16 22-15 4-36 4-47-3-8-6 2-22 16-27z"/>',
    '    <ellipse cx="552" cy="288" rx="16" ry="10"/>',
    '  </g>',
    '  <g fill="none" stroke="#19D1E6" stroke-width="1.3" stroke-dasharray="2 7" opacity="0.8">',
    '    <path d="M160 170C250 70 390 64 470 118"/>',
    '    <path d="M168 208C262 288 400 270 472 196"/>',
    '    <path d="M450 182C488 146 520 140 556 166"/>',
    '  </g>',
    '  <g fill="#F4E9D1">',
    '    <circle cx="160" cy="170" r="3.4"/><circle cx="264" cy="96" r="2.8"/><circle cx="354" cy="86" r="3"/><circle cx="454" cy="116" r="3.2"/>',
    '    <circle cx="168" cy="208" r="3.2"/><circle cx="282" cy="276" r="2.8"/><circle cx="390" cy="268" r="3"/><circle cx="472" cy="196" r="3.2"/><circle cx="556" cy="166" r="2.8"/>',
    '  </g>',
    '  <g fill="#FFD526"><circle cx="454" cy="116" r="2" /><circle cx="472" cy="196" r="2" /><circle cx="556" cy="166" r="2" /></g>',
    '  <g opacity="0.82">',
    '    <text x="510" y="88" text-anchor="middle" font-family="Georgia, serif" font-size="64" font-weight="700" letter-spacing="5" fill="none" stroke="#19D1E6" stroke-width="1.7">JOBS</text>',
    '    <text x="510" y="88" text-anchor="middle" font-family="Georgia, serif" font-size="64" font-weight="700" letter-spacing="5" fill="#19D1E6" opacity="0.14">JOBS</text>',
    '  </g>',
    '  <g transform="translate(56 264)" opacity="0.9">',
    '    <rect x="0" y="0" width="18" height="38" rx="3" fill="#927452"/>',
    '    <rect x="0" y="0" width="18" height="38" rx="3" fill="none" stroke="#F4E9D1" stroke-opacity="0.45"/>',
    '    <path d="M5 0v-8a4 4 0 0 1 4-4h0a4 4 0 0 1 4 4v8" stroke="#F4E9D1" stroke-opacity="0.55" fill="none" stroke-width="2"/>',
    '    <path d="M4 18h10M4 26h7" stroke="#0D1C2A" stroke-width="2"/>',
    '  </g>',
    '  <g transform="translate(104 282)" fill="#927452">',
    '    <rect x="0" y="16" width="8" height="18" rx="1"/><rect x="13" y="8" width="8" height="26" rx="1"/><rect x="26" y="0" width="8" height="34" rx="1"/><rect x="39" y="11" width="8" height="23" rx="1"/>',
    '    <rect x="53" y="4" width="8" height="30" rx="1" fill="#FFD526" opacity="0.85"/>',
    '  </g>',
    '</svg>',
  ].join('\n');
}

function renderOpenHub({ route, content, routes, candidateHrefByMotif }) {
  const hub = content.hub;
  const cta = hub.cta.de;
  const heroDraft = hub.previewPlaceholder?.heroDraft;
  const heroHeadline = heroDraft?.lines?.[0] || 'Weeeehe!';
  const heroLines = heroDraft?.lines || ['Weeeehe!', 'Aus eigener Jobsuche entstanden,', 'um vieles an einem Ort zu wandeln.', 'Mays-Jobsearch als helfende Hand.'];
  const heroHook = `${heroLines[1] || ''} ${heroLines[2] || ''}`.trim();
  const heroPunch = heroLines[3] || 'Mays-Jobsearch als helfende Hand.';
  const motifRoutes = routes.filter((candidate) => candidate.kind === 'motif' && candidate.language === route.language);
  const motifById = Object.fromEntries(content.motifs.map((motif) => [motif.id, motif]));
  const p01Href = candidateHrefByMotif?.P01 || null;

  const heroPoster = p01Href
    ? [
        '<figure class="hero-poster" data-asset-slot="hub-hero" data-asset-id="MAYS-WEHE-P01-C2-DE-LINK-v01-candidate">',
        `  <img src="${escapeAttr(p01Href)}" width="1200" height="630" alt="${escapeAttr(motifById.P01?.altText.de || 'Bildkonzept für die Kampagne')}">`,
        '  <figcaption>Bildkonzept V01 · synthetischer Entwurf, keine finale Fotografie</figcaption>',
        '</figure>',
      ].join('\n')
    : '<div class="hero-poster hero-poster--empty" role="img" aria-label="Kampagnenbild in Vorbereitung"><span>Bildkonzept in Vorbereitung</span></div>';

  const storyCards = WAVE_C_ACTS.slice(0, 4).map((act) => [
    `<article class="story-act story-act--${act.key}" data-act="${act.key}">`,
    `  <span class="story-act__number">${escapeHtml(act.number)}</span>`,
    `  <h3>${escapeHtml(act.title)}</h3>`,
    `  <p class="story-act__question">${escapeHtml(act.question)}</p>`,
    `  <span class="story-act__range">${escapeHtml(act.range)}</span>`,
    '</article>',
  ].join('\n'));

  const motifGroups = WAVE_C_ACTS.map((act) => {
    const actRoutes = motifRoutes.filter((motifRoute) => WAVE_C_MOTIF_ACT[motifRoute.motifId] === act.key);
    if (!actRoutes.length) return '';
    const cards = actRoutes.map((motifRoute) => {
      const motif = motifById[motifRoute.motifId];
      if (!motif) return '';
      const anchorId = (motif.hubAnchor || '#motif').replace(/^#/, '');
      const candidateHref = candidateHrefByMotif?.[motif.id] || null;
      const feature = Boolean(candidateHref);
      const stateLabel = motif.id === 'P13' ? 'In Entwicklung' : feature ? 'Bildkonzept V01' : 'Platzhalter';
      const visual = feature
        ? `<img src="${escapeAttr(candidateHref)}" width="1200" height="630" alt="${escapeAttr(motif.altText.de)}" data-asset-slot="motif-card" data-asset-id="MAYS-WEHE-${escapeAttr(motif.id)}-C2-DE-LINK-v01-candidate">`
        : `<div class="card-projection">${jobsWorldMapSignature('card')}<span>${escapeHtml(motif.id)}</span></div>`;
      const hrBadge = motif.id === 'P13' ? '<span class="motif-card__badge">In Entwicklung</span>' : '';
      return [
        `<article class="motif-card${feature ? ' motif-card--feature' : ' motif-card--placeholder'}${motif.id === 'P13' ? ' motif-card--finale' : ''}" id="${escapeAttr(anchorId)}">`,
        `  <a class="motif-card__link" href="${escapeAttr(motifRoute.path)}">`,
        `    <div class="motif-card__visual">${visual}</div>`,
        '    <div class="motif-card__body">',
        `      <span class="motif-card__meta"><span>${escapeHtml(motif.id)}</span><span>${escapeHtml(stateLabel)}</span></span>`,
        `      <strong class="motif-card__title">${escapeHtml(motif.title)}</strong>`,
        `      <span class="motif-card__subtitle">${escapeHtml(motif.subtitle)}</span>`,
        `      ${hrBadge}`,
        `      <span class="motif-card__cta">Motiv öffnen <span aria-hidden="true">→</span></span>`,
        '    </div>',
        '  </a>',
        '</article>',
      ].join('\n');
    });
    return [
      `<section class="motif-act motif-act--${act.key}" aria-labelledby="act-${act.key}">`,
      '  <header class="motif-act__head">',
      `    <span class="motif-act__number">${escapeHtml(act.number)}</span>`,
      `    <h3 id="act-${act.key}">${escapeHtml(act.title)}</h3>`,
      `    <span class="motif-act__range">${escapeHtml(act.range)}</span>`,
      `    <span class="motif-act__question">${escapeHtml(act.question)}</span>`,
      '  </header>',
      `  <div class="motif-grid">${cards.map((card) => `\n${card.split('\n').map((line) => `    ${line}`).join('\n')}\n  `).join('')}</div>`,
      '</section>',
    ].join('\n');
  });

  return [
    '<main id="main" class="campaign-main campaign-main--wave-c" tabindex="-1">',
    '  <section class="campaign-hero campaign-shell" aria-labelledby="page-title">',
    '    <div class="campaign-hero__copy">',
    '      <p class="eyebrow">Mays-Jobsearch · Wehe du benutzt es</p>',
    `      <h1 id="page-title">${escapeHtml(heroHeadline)}</h1>`,
    `      <p class="campaign-hero__lockup">Wehe du benutzt es</p>`,
    `      <p class="campaign-hero__hook">${escapeHtml(heroHook)}</p>`,
    `      <p class="campaign-hero__punch">${escapeHtml(heroPunch)}</p>`,
    '      <div class="actions">',
    `        <a class="button" href="${escapeAttr(cta.target)}">${escapeHtml(cta.label)}</a>`,
    '        <a class="button--secondary" href="#motive">13 Motive entdecken</a>',
    '      </div>',
    '      <p class="design-preview-caption">Design-Preview · Arbeitsstand, Arbeitsfassung des Hero-Textes</p>',
    '    </div>',
    '    <div class="campaign-hero__stage">',
    jobsWorldMapSignature('hero').split('\n').map((line) => `      ${line}`).join('\n'),
    heroPoster.split('\n').map((line) => `      ${line}`).join('\n'),
    '    </div>',
    '  </section>',
    '  <section class="campaign-story campaign-shell" aria-labelledby="story-heading">',
    '    <div class="section-kicker"><span>Kampagnengeschichte</span></div>',
    '    <div class="campaign-story__head">',
    '      <h2 id="story-heading">Vier Akte, eine Reise.</h2>',
    '      <p>Von der ersten Frage bis zum neuen Blick auf die eigene Jobsuche.</p>',
    '    </div>',
    '    <div class="story-acts">',
    ...storyCards.map((card) => card.split('\n').map((line) => `      ${line}`).join('\n')),
    '    </div>',
    '  </section>',
    '  <section class="motif-overview campaign-shell" id="motive" aria-labelledby="motifs-heading">',
    '    <div class="section-kicker"><span>Die Motive</span></div>',
    '    <div class="motif-overview__head">',
    '      <h2 id="motifs-heading">13 Motive. Ein Arbeitsbereich.</h2>',
    '      <p>Jedes Motiv erzählt einen eigenen Ausschnitt der Kampagne. Einzelne Motive sind bereits als Bildkonzept angelegt, weitere folgen als Designplatzhalter.</p>',
    '    </div>',
    ...motifGroups.filter(Boolean).map((group) => group.split('\n').map((line) => `    ${line}`).join('\n')),
    '  </section>',
    '  <section class="product-entry campaign-shell" aria-labelledby="product-entry-heading">',
    '    <div class="product-entry__inner">',
    '      <div>',
    '        <p class="eyebrow">Mays-Jobsearch</p>',
    '        <h2 id="product-entry-heading">Jobsuche, Matching und Bewerbungen an einem Ort.</h2>',
    '      </div>',
    '      <div class="product-entry__actions">',
    `        <a class="button" href="/">Jobsuche starten</a>`,
    `        <a class="product-entry__brand" href="${escapeAttr(BRAND_LINK)}">${escapeHtml(BRAND_NAME)} <span>${escapeHtml(BRAND_DOMAIN)}</span></a>`,
    '      </div>',
    '    </div>',
    '  </section>',
    '</main>',
  ].join('\n');
}

function renderOpenMotif({ route, content, routes, candidateHref }) {
  const motif = content.motifs.find((candidate) => candidate.id === route.motifId);
  const act = waveCActFor(motif.id);
  const cta = motif.cta.de;
  const copy = motif.copyDe;
  const motifRoutes = routes.filter((candidate) => candidate.kind === 'motif' && candidate.language === route.language);
  const orderedIds = content.motifs.map((m) => m.id);
  motifRoutes.sort((a, b) => orderedIds.indexOf(a.motifId) - orderedIds.indexOf(b.motifId));
  const currentIndex = motifRoutes.findIndex((r) => r.routeId === route.routeId);
  const prevRoute = motifRoutes[(currentIndex - 1 + motifRoutes.length) % motifRoutes.length];
  const nextRoute = motifRoutes[(currentIndex + 1) % motifRoutes.length];
  const prevMotif = content.motifs.find((m) => m.id === prevRoute?.motifId);
  const nextMotif = content.motifs.find((m) => m.id === nextRoute?.motifId);
  const hrBadge = motif.id === 'P13' ? '<p class="status-badge status-badge--hr" data-hr-status="in-development">In Entwicklung</p>' : '';

  let visual;
  if (candidateHref) {
    visual = [
      '<figure class="poster-frame" data-asset-slot="motif-hero" data-asset-id="MAYS-WEHE-' + escapeAttr(motif.id) + '-C2-DE-LINK-v01-candidate">',
      `  <img src="${escapeAttr(candidateHref)}" width="1200" height="630" alt="${escapeAttr(motif.altText.de)}">`,
      '  <figcaption>Bildkonzept V01 · synthetischer Entwurf, keine finale Fotografie</figcaption>',
      '</figure>',
    ].join('\n');
  } else {
    visual = [
      '<figure class="poster-frame poster-frame--placeholder">',
      `  <div class="poster-placeholder" role="img" aria-label="${escapeAttr(motif.altText.de)}">`,
      jobsWorldMapSignature('poster').split('\n').map((line) => `    ${line}`).join('\n'),
      '    <div class="poster-placeholder__copy"><span>Designplatzhalter</span><strong>' + escapeHtml(motif.title) + '</strong></div>',
      '  </div>',
      '  <figcaption>Designplatzhalter · finale Bildsprache folgt</figcaption>',
      '</figure>',
    ].join('\n');
  }

  return [
    '<main id="main" class="campaign-main campaign-main--wave-c" tabindex="-1">',
    '  <div class="campaign-shell">',
    '    <nav class="breadcrumb" aria-label="Brotkrumen">',
    `      <a href="${escapeAttr(BRAND_LINK)}">Startseite</a><span aria-hidden="true">/</span>`,
    `      <a href="${escapeAttr(route.parentHub)}">Kampagnen-Hub</a><span aria-hidden="true">/</span>`,
    `      <span aria-current="page">${escapeHtml(motif.title)}</span>`,
    '    </nav>',
    '  </div>',
    '  <article class="motif-page motif-page--wave-c">',
    '    <section class="motif-hero campaign-shell" aria-labelledby="page-title">',
    '      <div class="motif-hero__copy">',
    `        <p class="eyebrow">${escapeHtml(act.number)} · ${escapeHtml(act.title)} · ${escapeHtml(motif.id)}</p>`,
    `        <h1 id="page-title">${escapeHtml(motif.title)}</h1>`,
    `        <p class="hero__lead">${escapeHtml(motif.subtitle)}</p>`,
    hrBadge ? `        ${hrBadge}` : '',
    copy ? `        <p class="motif-copy" data-copy-status="${escapeAttr(motif.copyStatus)}">${escapeHtml(copy)}</p>` : '',
    '        <div class="actions">',
    `          <a class="button" href="${escapeAttr(cta.target)}">${escapeHtml(cta.label || 'Zur Kampagnen-Übersicht')}</a>`,
    `          <a class="button--secondary" href="${escapeAttr(route.parentHub)}">Zurück zum Kampagnen-Hub</a>`,
    '        </div>',
    '        <p class="design-preview-caption">Design-Preview · Arbeitsstand</p>',
    '      </div>',
    '      <div class="motif-hero__visual">',
    visual.split('\n').map((line) => `        ${line}`).join('\n'),
    '      </div>',
    '    </section>',
    '    <nav class="motif-pager campaign-shell" aria-label="Motivnavigation">',
    `      <a class="motif-pager__link" href="${escapeAttr(prevRoute.path)}"><span class="motif-pager__dir">← Vorheriges Motiv</span><strong>${escapeHtml(prevMotif.title)}</strong></a>`,
    `      <a class="motif-pager__hub" href="${escapeAttr(route.parentHub)}">Alle 13 Motive</a>`,
    `      <a class="motif-pager__link motif-pager__link--next" href="${escapeAttr(nextRoute.path)}"><span class="motif-pager__dir">Nächstes Motiv →</span><strong>${escapeHtml(nextMotif.title)}</strong></a>`,
    '    </nav>',
    '  </article>',
    '</main>',
  ].filter((line) => line !== '').join('\n');
}

function renderHub({ route, content, routes, assets, mode, candidateHrefByMotif, openDesignPreview = false }) {
  if (openDesignPreview) return renderOpenHub({ route, content, routes, candidateHrefByMotif });
  const hub = content.hub;
  const metadata = hub.metadata[route.language];
  const cta = hub.cta[route.language];
  const motifRoutes = routes.filter((candidate) => candidate.kind === 'motif' && candidate.language === route.language);
  const motifById = Object.fromEntries(content.motifs.map((motif) => [motif.id, motif]));
  const cards = motifRoutes.map((motifRoute) => {
    const motif = motifById[motifRoute.motifId];
    if (!motif) return '';
    const anchorId = (motif.hubAnchor || '#motif').replace(/^#/, '');
    const candidateHref = candidateHrefByMotif?.[motif.id] || null;
    let visual = `<span>${escapeHtml(motif.title)}</span>`;
    if (mode === 'preview' && candidateHref) {
      visual = `<img src="${escapeAttr(candidateHref)}" width="1200" height="630" alt="${escapeAttr(motif.altText[route.language])}" loading="lazy">`;
    } else if (mode === 'public') {
      const assetMotif = assets?.motifs?.find((candidate) => candidate.motifId === motif.id);
      const webVariant = assetMotif ? getVariant(assetMotif, route.language, 'WEB') : null;
      if (webVariant && webVariant.approvalStatus === 'APPROVED' && webVariant.filePresent === true) {
        visual = `<img src="${escapeAttr(rootRelative(webVariant.publicUrlProposed))}" width="1200" height="630" alt="${escapeAttr(assetMotif.altText[route.language])}" loading="lazy">`;
      }
    }
    const hrBadge = motif.id === 'P13' ? '<span class="motif-card__badge">In Entwicklung</span>' : '';
    return [
      `<article class="motif-card" id="${escapeAttr(anchorId)}">`,
      `  <div class="motif-card__visual">${visual}</div>`,
      '  <div class="motif-card__body">',
      `    <span class="motif-card__id">${escapeHtml(motif.id)} · ${escapeHtml(motif.act)}</span>`,
      `    <h3>${escapeHtml(motif.title)}</h3>`,
      `    <p>${escapeHtml(motif.subtitle)}</p>`,
      hrBadge,
      `    <a class="motif-card__link" href="${escapeAttr(motifRoute.path)}">Motiv ansehen <span aria-hidden="true">→</span></a>`,
      '  </div>',
      '</article>',
    ].join('\n');
  });

  const placeholderNote = mode === 'preview' ? hub.previewPlaceholder.notice : '';
  return [
    '<main id="main" class="campaign-main" tabindex="-1">',
    '  <section class="hero hero--hub campaign-shell" aria-labelledby="page-title">',
    '    <div class="hero__copy">',
    `      <p class="eyebrow">${escapeHtml(BRAND_NAME)} · Kampagnen-Hub · 13 Motive</p>`,
    `      <h1 id="page-title">${escapeHtml(hub.title)}</h1>`,
    ...(mode === 'public' && hub.copyDe ? [`      <p class="motif-copy hub-copy">${escapeHtml(hub.copyDe)}</p>`] : []),
    `      <p class="hero__lead">${escapeHtml(hub.workingSubtitle)}</p>`,
    ...(placeholderNote ? [`      <p class="preview-note"><strong>Arbeitsstand:</strong> ${escapeHtml(placeholderNote)}</p>`] : []),
    '      <div class="actions">',
    `        <a class="button" href="${escapeAttr(cta.target)}">${escapeHtml(cta.label)}</a>`,
    '        <a class="button--secondary" href="#motive">13 Motive ansehen</a>',
    '      </div>',
    ...(mode === 'preview' ? ['      <div class="preview-gates-wrap">', previewGateBlock({ route, eligibility: route.__eligibility, extraNotice: 'Der endgültige Hub-Text ist noch nicht owner-freigegeben.', mode, openDesignPreview }), '      </div>'] : []),
    '    </div>',
    renderHubVisual({ route, hub, mode, candidateHrefByMotif }).split('\n').map((line) => `    ${line}`).join('\n'),
    '  </section>',
    '  <section class="section campaign-shell" id="motive" aria-labelledby="motifs-heading">',
    '    <div class="section__head">',
    '      <div>',
    '        <p class="eyebrow">Alle 13 Motive · einzeln verlinkbar</p>',
    '        <h2 id="motifs-heading">13 Motive. Ein Arbeitsbereich.</h2>',
    '      </div>',
    '      <p>Jedes Motiv ist eine eigene Kampagnenseite mit direktem Produkt-CTA, sichtbarer Marke und Rücklink zum Hub.</p>',
    '    </div>',
    '    <div class="motif-grid">',
    ...cards.map((card) => card.split('\n').map((line) => `      ${line}`).join('\n')),
    '    </div>',
    '  </section>',
    '</main>',
  ].join('\n');
}

function renderMotifVisual({ motif, assetMotif, route, mode, candidateHref }) {
  const alt = assetMotif?.altText?.[route.language] || motif.altText[route.language];
  if (mode === 'preview' && candidateHref) {
    return [
      '<figure class="hero__visual">',
      '  <div class="visual-frame">',
      `    <img src="${escapeAttr(candidateHref)}" width="1200" height="630" alt="${escapeAttr(alt)}">`,
      '    <figcaption>Visueller Vorschau-Entwurf (synthetisch, kein finales Fotomaterial) · nicht freigegeben.</figcaption>',
      '  </div>',
      '</figure>',
    ].join('\n');
  }
  if (mode === 'public') {
    const visualVariant = assetMotif ? getVariant(assetMotif, route.language, 'WEB') : null;
    if (visualVariant) {
      return [
        '<figure class="hero__visual">',
        '  <div class="visual-frame">',
        `    <img src="${escapeAttr(rootRelative(visualVariant.publicUrlProposed))}" width="1200" height="630" alt="${escapeAttr(alt)}">`,
        '  </div>',
        '</figure>',
      ].join('\n');
    }
  }
  return [
    '<figure class="hero__visual">',
    '  <div class="visual-frame">',
    `    <div class="projection-placeholder" role="img" aria-label="${escapeAttr(alt)}">`,
    '      <div>',
    '        <div class="projection-placeholder__jobs" aria-hidden="true">JOBS</div>',
    `        <p class="projection-placeholder__title">${escapeHtml(motif.title)}</p>`,
    '        <p class="projection-placeholder__label">Visualisierung in Vorbereitung · Asset noch nicht freigegeben.</p>',
    '      </div>',
    '    </div>',
    '    <figcaption>Strukturelle Vorschau ohne freigegebenes Motiv-Asset.</figcaption>',
    '  </div>',
    '</figure>',
  ].join('\n');
}

function renderMotif({ route, content, routes, assets, mode, candidateHref, openDesignPreview = false }) {
  if (openDesignPreview) return renderOpenMotif({ route, content, routes, candidateHref });
  const motif = content.motifs.find((candidate) => candidate.id === route.motifId);
  const assetMotif = assets.motifs.find((candidate) => candidate.motifId === route.motifId);
  const metadata = motif.metadata[route.language];
  const cta = motif.cta[route.language];
  const copy = route.language === 'de' ? motif.copyDe : motif.copyEn;
  const hrBadge = motif.id === 'P13'
    ? '<p class="status-badge status-badge--hr" data-hr-status="in-development">In Entwicklung</p>'
    : '';
  const hubAnchor = `${route.parentHub}${motif.hubAnchor}`;
  return [
    '<main id="main" class="campaign-main" tabindex="-1">',
    '  <div class="campaign-shell">',
    '    <nav class="breadcrumb" aria-label="Brotkrumen">',
    `      <a href="${escapeAttr(BRAND_LINK)}">Startseite</a><span aria-hidden="true">/</span>`,
    `      <a href="${escapeAttr(route.parentHub)}">Kampagnen-Hub</a><span aria-hidden="true">/</span>`,
    `      <span aria-current="page">${escapeHtml(motif.title)}</span>`,
    '    </nav>',
    '  </div>',
    '  <article class="motif-page">',
    '    <section class="hero campaign-shell" aria-labelledby="page-title">',
    '      <div class="hero__copy">',
    `        <p class="eyebrow">${escapeHtml(motif.act)} · ${escapeHtml(motif.id)} · ${escapeHtml(motif.copyStatus === 'OWNER_VERSION' ? 'Owner-Text' : 'Arbeitsentwurf')}</p>`,
    `        <h1 id="page-title">${escapeHtml(motif.title)}</h1>`,
    `        <p class="hero__lead">${escapeHtml(motif.subtitle)}</p>`,
    hrBadge ? `        ${hrBadge}` : '',
    copy ? `        <p class="motif-copy" data-copy-status="${escapeAttr(motif.copyStatus)}">${escapeHtml(copy)}</p>` : '        <p class="preview-note"><strong>Arbeitsstand:</strong> Kein freigegebener Text für diese Sprache vorhanden.</p>',
    '        <div class="actions">',
    `          <a class="button" href="${escapeAttr(cta.target)}">${escapeHtml(cta.label || 'Text ausstehend')}</a>`,
    `          <a class="button--secondary" href="${escapeAttr(route.parentHub)}">Zurück zum Kampagnen-Hub</a>`,
    '        </div>',
    ...(mode === 'preview' ? [previewGateBlock({
      route,
      eligibility: route.__eligibility,
      extraNotice: (motif.id === 'P13' && !openDesignPreview
        ? 'Dieses Motiv ist als Ausblick „In Entwicklung“ gekennzeichnet; keine Produktverfügbarkeit.'
        : null),
      mode,
      openDesignPreview,
    })] : []),
    '      </div>',
    renderMotifVisual({ motif, assetMotif, route, mode, candidateHref }).split('\n').map((line) => `      ${line}`).join('\n'),
    '    </section>',
    '    <nav class="related campaign-shell" aria-label="Weitere Kampagnenseiten">',
    `      <a href="${escapeAttr(route.parentHub)}">Alle 13 Motive im Kampagnen-Hub</a>`,
    `      <a href="${escapeAttr(hubAnchor)}">Zum Hub-Abschnitt ${escapeHtml(motif.hubAnchor)}</a>`,
    '      <a href="/">Mays-Jobsearch Startseite</a>',
    '    </nav>',
    '  </article>',
    '</main>',
  ].filter((line) => line !== '').join('\n');
}

function buildFooter({ route, openDesignPreview = false }) {
  const footerNote = openDesignPreview
    ? 'Mays-Jobsearch · www.mays-job-matcher.app · Design-Preview · Entwurf, nicht veröffentlicht.'
    : 'Mays-Jobsearch · www.mays-job-matcher.app · Design C.2 Kampagnenfundament. Keine Tracker, keine externen Skripte.';
  return [
    '<footer class="site-footer">',
    '  <div class="campaign-shell site-footer__inner">',
    `    <a class="site-footer__brand" href="${escapeAttr(BRAND_LINK)}">${escapeHtml(BRAND_NAME)} <span>${escapeHtml(BRAND_DOMAIN)}</span></a>`,
    '    <nav aria-label="Rechtliches">',
    '      <a href="/datenschutz">Datenschutz</a>',
    '      <a href="/impressum">Impressum</a>',
    '      <a href="/datenschutzprinzipien">Datenschutzprinzipien</a>',
    `      <a href="${escapeAttr(route.parentHub)}">Kampagnen-Hub</a>`,
    '    </nav>',
    `    <p class="footer-note">${escapeHtml(footerNote)}</p>`,
    '  </div>',
    '</footer>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

/**
 * Renders one campaign route (hub or motif) in preview or public mode.
 * Public rendering is only called by the guarded emitter after all gates pass.
 */
export function renderCampaignPage({
  route,
  content,
  routes,
  assets,
  mode = 'preview',
  eligibility = null,
  hreflangLinks = [],
  candidateHref = null,
  candidateHrefByMotif = {},
  openDesignPreview = false,
}) {
  if (!['preview', 'public'].includes(mode)) throw new Error(`invalid render mode: ${mode}`);
  const entity = route.kind === 'hub'
    ? content.hub
    : content.motifs.find((motif) => motif.id === route.motifId);
  if (!entity) throw new Error(`content missing for route ${route.routeId}`);
  const metadata = entity.metadata[route.language];
  if (!metadata) throw new Error(`metadata missing for ${route.routeId}`);

  let ogImageUrl;
  let ogImageAlt;
  if (route.kind === 'motif') {
    const assetMotif = assets.motifs.find((motif) => motif.motifId === route.motifId);
    const linkVariant = assetMotif ? getVariant(assetMotif, route.language, 'LINK') : null;
    if (!linkVariant) throw new Error(`LINK asset variant missing for ${route.routeId}`);
    ogImageUrl = linkVariant.publicUrlProposed;
    ogImageAlt = assetMotif.altText[route.language];
  } else {
    // The hub shares the campaign-series P01 planned LINK preview as OG fallback;
    // no extra 209th variant is invented in the 208-variant plan.
    const hubAsset = assets.motifs.find((motif) => motif.motifId === 'P01');
    const linkVariant = getVariant(hubAsset, route.language, 'LINK');
    ogImageUrl = linkVariant.publicUrlProposed;
    ogImageAlt = entity.altText[route.language];
  }

  const routeWithEligibility = Object.assign(Object.create(Object.getPrototypeOf(route)), route, { __eligibility: eligibility });
  const head = buildHead({ route, entity, metadata, ogImageUrl, ogImageAlt, hreflangLinks, mode, openDesignPreview });
  const header = buildHeader({ route, cta: entity.cta[route.language] });
  const main = route.kind === 'hub'
    ? renderHub({ route: routeWithEligibility, content, routes, assets, mode, candidateHrefByMotif, openDesignPreview })
    : renderMotif({ route: routeWithEligibility, content, routes, assets, mode, candidateHref, openDesignPreview });
  const footer = buildFooter({ route, openDesignPreview });
  return [head, previewBanner(route, mode, openDesignPreview), header, main, footer].filter(Boolean).join('\n');
}

export { absoluteUrl };
