// Safe HTML escaping helpers for the static campaign generator.

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export const escapeAttr = escapeHtml;
export const escapeText = escapeHtml;

export function decodeHtmlEntities(value) {
  return String(value ?? '').replace(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi, (entity) => {
    const body = entity.slice(1, -1).toLowerCase();
    if (body.startsWith('#x')) return String.fromCodePoint(Number.parseInt(body.slice(2), 16));
    if (body.startsWith('#')) return String.fromCodePoint(Number.parseInt(body.slice(1), 10));
    return NAMED_ENTITIES[body] ?? entity;
  });
}

export function stripTags(value) {
  return decodeHtmlEntities(String(value ?? '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

export function attr(name, value) {
  return `${name}="${escapeAttr(value)}"`;
}

export function metaName(name, content) {
  return `<meta name="${escapeAttr(name)}" content="${escapeAttr(content)}">`;
}

export function metaProperty(property, content) {
  return `<meta property="${escapeAttr(property)}" content="${escapeAttr(content)}">`;
}
