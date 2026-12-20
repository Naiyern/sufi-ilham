/**
 * Build-time safety helpers for catalogue HTML.
 *
 * Book descriptions (`desc` in books.json) and reader chapter HTML are
 * authored markup, but they are rendered with `set:html` / `innerHTML`, so
 * they go through an allowlist sanitiser first: an `<img onerror>`, a
 * `<script>`, or a `javascript:` link pasted into the catalogue can never
 * reach the page. Only the small formatting vocabulary the catalogue
 * actually uses (paragraphs, emphasis, lists, links, blockquotes) survives,
 * plus `lang`/`dir` for the Urdu and Hindi descriptions.
 *
 * `embedJson` covers the other raw-HTML sink: JSON serialised into inline
 * `<script>` blocks. `JSON.stringify` does not escape `<`, so a title
 * containing `</script>` would terminate the block early; escaping those
 * characters keeps the JSON valid (parsers decode `\u003c` back to `<`)
 * while making breakout impossible.
 */
import sanitizeHtmlLibrary from 'sanitize-html';

const ALLOWED_TAGS = ['p', 'br', 'b', 'strong', 'i', 'em', 'ul', 'ol', 'li', 'blockquote', 'a', 'span'];

export function sanitizeHtml(html: string | undefined | null): string {
  if (!html) return '';
  return sanitizeHtmlLibrary(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      '*': ['lang', 'dir'],
      a: ['href', 'title'],
    },
    allowedSchemes: ['https', 'http', 'mailto'],
    disallowedTagsMode: 'discard',
  });
}

export function embedJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
