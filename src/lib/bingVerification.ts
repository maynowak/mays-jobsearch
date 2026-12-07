/**
 * JM-SEO-MULTI-ENGINE-INDEXING-01 — Bing Webmaster verification injection.
 *
 * The verification token is public (not a secret) and is supplied by the
 * deployment environment. Without a token the HTML is returned unchanged, so
 * no placeholder or fake verification value is ever shipped.
 */
export function injectBingVerification(
  html: string,
  token: string | undefined,
  path: string
): string {
  const value = String(token ?? "").trim();
  if (!value) return html;
  if (!/index\.html$/.test(path)) return html;
  if (/name=["']msvalidate\.01["']/i.test(html)) return html;
  const escaped = value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return html.replace(
    "</head>",
    `    <meta name="msvalidate.01" content="${escaped}" />\n  </head>`
  );
}
