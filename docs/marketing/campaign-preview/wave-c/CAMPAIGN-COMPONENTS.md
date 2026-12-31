# Campaign Components — Wave C

Shared visual system implemented in `scripts/campaign/templates/page.mjs` and `scripts/campaign/templates/campaign.css` for the public-safe design preview.

## Components

| Component | Behavior / visual role |
| --- | --- |
| Campaign Header | Brand name + visible domain, Hub link, product CTA; compact, sticky dark navigation |
| Preview Notice | Thin top strip `Design-Preview · Arbeitsstand · Entwurf, nicht veröffentlicht.`; subtle captions in layout |
| Campaign Hero | Two-column desktop hero: oversized display hook, lockup, short story, yellow primary CTA + secondary motif CTA; poster stage with P01 image concept and JOBS map |
| JOBS World Map Signature | Reusable inline SVG: dotted continents, turquoise data points, dashed connection arcs, `JOBS` label, abstract bar chart and suitcase; decorative, no numeric/real location data, no interface projection |
| Story Act Rail | Four campaign acts with roman numeral, title, motif range and guiding question; responsive 4→2→1 columns |
| Motif Act Section | Act header + grid of motif cards; five acts including Finale/P13 |
| Motif Card | Full-card link; feature card (large image, P01/P02), placeholder card (JOBS projection + motif ID), finale card (dashed/quiet, `In Entwicklung`) |
| Poster Container | Responsive image frame with fixed aspect ratio, `object-fit: cover`, `data-asset-slot`/`data-asset-id`, caption; supports independent asset replacement |
| Campaign CTA | Yellow rounded primary product action; quiet cream outline secondary action |
| Theme / Motif Navigation | Prev/next motif links + central `Alle 13 Motive` return link on every motif page |
| Product Entry Band | Product statement + yellow `Jobsuche starten` CTA + brand/domain link |
| Footer | Brand + visible domain link, legal links (`Datenschutz`, `Impressum`, `Datenschutzprinzipien`), hub link, restrained preview caption |

## Typography & layout

- Serif display for hooks, titles, motif copy and section headings; sans-serif for navigation, labels, metadata and CTAs.
- Natural capitalization throughout (no forced uppercase transforms).
- Generous spacing, restrained borders, rounded poster/card surfaces, dark night-blue depth with turquoise projected light and brass framing.
- Focus-visible outlines, 44px minimum interactive targets, reduced-motion support, keyboard navigation.

## Link rule (all pages)

- `BRAND = Mays-Jobsearch`
- `VISIBLE_DOMAIN = www.mays-job-matcher.app`
- `LINK_TARGET = https://www.mays-job-matcher.app/`
- Thematic product CTA for confirmed live product targets; hub overview CTA for neutral placeholders.

## Preview isolation

- Open preview pages use `noindex,nofollow`, no production canonical/OG/X tags, a visible Design-Preview label, no scripts/forms/iframes/external resources/tracking.
- Production campaign emitter/publication gates remain untouched and fail-closed.
