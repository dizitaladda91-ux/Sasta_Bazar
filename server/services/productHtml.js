import sanitizeHtml from 'sanitize-html';

export function sanitizeProductHtml(html) {
  return sanitizeHtml(String(html || ''), { allowedSchemesRelative: false });
}
