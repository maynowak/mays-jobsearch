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
      '    <span>Arbeitsstand – nicht veröffentlicht, nicht indexierbar.</span>',
      `    <code>${escapeHtml(route.routeId)} · Preview-Safe Design Draft</code>`,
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

function renderHub({ route, content, routes, assets, mode, candidateHrefByMotif, openDesignPreview = false }) {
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

function buildFooter({ route }) {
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
    '    <p class="footer-note">Mays-Jobsearch · www.mays-job-matcher.app · Design C.2 Kampagnenfundament. Keine Tracker, keine externen Skripte.</p>',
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
  const footer = buildFooter({ route });
  return [head, previewBanner(route, mode, openDesignPreview), header, main, footer].filter(Boolean).join('\n');
}

export { absoluteUrl };
