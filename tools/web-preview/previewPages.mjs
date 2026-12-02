/**
 * previewPages — the preview's own small pages and files (D-184): the placeholder shown in H5P's place, the style
 * sheet of the preview's pages (the design tokens plus a few rules), and the helpers that write them.
 *
 * Why: the web app frames the H5P player and editor (`/h5p/*`, `/lti/play`, `/lti/edit`); the preview has no H5P, so
 *      a short note in the page's language fills the frame and says why (NFR-008).
 * Spec: NFR-008
 * Invariants:
 *   - Every text is escaped; the pages run no script and load only the preview's own style sheet.
 *   - The placeholder may be framed by this address only (`frame-ancestors 'self'`, no `X-Frame-Options`), as the web
 *     app frames it; the chooser by none.
 *   - Colours and fonts come from the design tokens (packages/design-tokens), light and dark.
 * Collaborators: ./previewServer.mjs, ./chooserPage.mjs, ./previewTexts.mjs.
 * Tests: tools/web-preview/test/previewPages.test.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { textsOf } from './previewTexts.mjs';

/** Where the preview's style sheet is served. */
export const PREVIEW_STYLE_PATH = '/__preview/preview.css';

const tokenFile = (name) =>
  readFileSync(fileURLToPath(new URL(`../../packages/design-tokens/dist/${name}`, import.meta.url)), 'utf8');

/** The preview's own rules, on top of the tokens. */
const OWN_RULES = `
body { margin: 0; background: var(--hvl-surface); color: var(--hvl-ink); font-family: var(--hvl-font-ui);
  line-height: var(--hvl-line-height-body); text-align: left; }
main { max-width: 46rem; margin: 0 auto; padding: 1.5rem 1rem 3rem; }
h1 { font-family: var(--hvl-font-display); color: var(--hvl-primary-dark); font-size: 2rem; line-height: 1.25; }
h2 { color: var(--hvl-primary-dark); font-size: 1.25rem; margin-top: 2rem; }
fieldset { border: 1px solid var(--hvl-ink-muted); border-radius: var(--hvl-radius-card); margin: 0 0 1rem;
  padding: 0.75rem 1rem 1rem; }
legend { font-weight: bold; padding: 0 0.25rem; }
label { display: flex; gap: 0.5rem; align-items: center; min-height: 2.75rem; }
input[type='radio'] { width: 1.25rem; height: 1.25rem; }
button { min-height: 2.75rem; padding: 0.5rem 1.5rem; border: 2px solid var(--hvl-primary-dark);
  border-radius: var(--hvl-radius-pill); background: var(--hvl-primary-dark); color: var(--hvl-surface);
  font: inherit; font-weight: bold; cursor: pointer; }
:focus-visible { outline: 3px solid var(--hvl-focus-outer); outline-offset: 2px;
  box-shadow: 0 0 0 2px var(--hvl-focus-inner); }
a { color: var(--hvl-primary-dark); }
.note { color: var(--hvl-ink-muted); }
.placeholder { box-sizing: border-box; min-height: 100vh; display: grid; place-content: center; padding: 1.5rem;
  background: var(--hvl-surface-alt); border: 2px dashed var(--hvl-ink-muted); }
.placeholder h1 { font-size: 1.5rem; }
.placeholder p { max-width: 32rem; }
`;

/** The style sheet of the preview's pages: the light and dark tokens, then the preview's rules. */
export const PREVIEW_STYLE = `${tokenFile('tokens.css')}\n${tokenFile('tokens-dark.css')}\n${OWN_RULES}`;

/**
 * Escapes text for HTML.
 * @param {string} text - Plain text.
 * @returns {string} The text with `&`, `<`, `>`, `"` and `'` escaped.
 */
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * A whole page of the preview.
 * @param {{ locale: string, title: string, body: string }} page - The language, the title (plain text) and the
 *   body's HTML.
 * @returns {string} The document.
 */
export const pageHtml = ({ locale, title, body }) =>
  `<!doctype html>\n<html lang="${escapeHtml(locale)}">\n<head>\n<meta charset="utf-8">\n` +
  `<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${escapeHtml(title)}</title>\n` +
  `<link rel="stylesheet" href="${PREVIEW_STYLE_PATH}">\n</head>\n<body>\n${body}\n</body>\n</html>\n`;

/**
 * The policy of a preview page.
 * @param {string} frameAncestors - Who may frame it: `'self'` or `'none'`.
 * @returns {string} The header value.
 */
export const previewPageCsp = (frameAncestors) =>
  [
    "default-src 'none'",
    "style-src 'self'",
    "img-src 'self'",
    "form-action 'self'",
    "base-uri 'none'",
    `frame-ancestors ${frameAncestors}`,
  ].join('; ');

/**
 * Writes an HTML answer.
 * @param {import('node:http').ServerResponse} res - The response.
 * @param {string} html - The document.
 * @param {string} frameAncestors - Who may frame it.
 */
export function sendHtml(res, html, frameAncestors) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Security-Policy', previewPageCsp(frameAncestors));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (frameAncestors === "'none'") res.setHeader('X-Frame-Options', 'DENY');
  res.end(html);
}

/**
 * The note shown in H5P's place.
 * @param {string} locale - The page's language.
 * @returns {string} The document.
 */
export function placeholderHtml(locale) {
  const texts = textsOf(locale);
  return pageHtml({
    locale,
    title: texts.placeholderTitle,
    body:
      `<main class="placeholder">\n<h1>${escapeHtml(texts.placeholderTitle)}</h1>\n` +
      `<p>${escapeHtml(texts.placeholderBody)}</p>\n</main>`,
  });
}
