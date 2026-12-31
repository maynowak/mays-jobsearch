/**
 * Generates public/sitemap.xml from the shared registry-derived route truth.
 * Baseline: 19 public routes preserved exactly (order/lastmod/priorities).
 * Campaign additions are emitted only for PG01–PG07 PASS + explicit release
 * approval routes (Wave B: zero approved campaign routes).
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SITE_ORIGIN, getSitemapEntries } from './seo/public-routes.mjs';

const OUTPUT = resolve('public/sitemap.xml');

const entries = getSitemapEntries();

const escapeXml = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const urlEntries = entries
  .map((entry) => `  <url>
    <loc>${escapeXml(`${SITE_ORIGIN}${entry.path}`)}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority === 1 ? '1.0' : entry.priority}</priority>
  </url>`)
  .join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>
`;

writeFileSync(OUTPUT, xml, 'utf8');
console.log(`Sitemap geschrieben: ${OUTPUT} (${entries.length} URLs)`);
