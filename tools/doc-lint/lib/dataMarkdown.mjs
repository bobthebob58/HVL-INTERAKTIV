/**
 * dataMarkdown — which Markdown files code reads, and the text each one's readers use.
 *
 * Why: most Markdown is a document for people. Some is data: the server loads the studio guide
 *      (`content/laeringsdesign/guide.*.md`) and the portfolio templates (`content/mappe/template.*.md`), and tests
 *      read fixtures. A change there changes what the service or a test does, so the proof compares such a file
 *      like code (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - Markdown under `content/` or in any `fixtures/` folder is data, except the guides for the people who edit
 *     there (GUIDES_FOR_PEOPLE), which the server does not load. All other Markdown is a document. A document can
 *     still be read by a test; ./documentReaders.mjs finds the code that names it, and the proof fails a change
 *     to such a document instead of listing it.
 *   - A portfolio template, in `content/mappe/` or a studio-content fixture, is read only by the server's template
 *     loader (apps/server/src/learningDesign/content/mappeTemplateSource.ts, `cleanMappeTemplate`). It drops the
 *     text of each `<!-- … -->` note but keeps its line breaks, so the text the proof compares is the file with
 *     each note's text dropped the same way. The loader also drops the byte order mark and the front matter; the
 *     proof keeps both, so only a note may change.
 *   - Every other data file is compared whole: the guide's reader refuses HTML, a note included, and a fixture's
 *     test reads the file as it is.
 * Known limit: the table is written by hand from the code's readers. A new reader of one of these files must be
 *   added here; a change that adds one is a change of code, which the proof refuses in any case.
 * Collaborators: ./changeVerdicts.mjs (the caller).
 * Tests: tools/doc-lint/test/dataMarkdown.test.mjs, tools/doc-lint/test/commentOnlyData.test.mjs
 */

/** The guides for people under `content/` and in fixtures folders: the server does not load them. */
export const GUIDES_FOR_PEOPLE = new Set([
  'content/README.md',
  'content/h5p-tekstar/README.md',
  'content/laeringsdesign/README.md',
  'content/mappe/README.md',
  'apps/server/test/fixtures/README.md',
  'apps/server/test/fixtures/studio-content/README.md',
  'apps/server/test/fixtures/xapi/README.md',
  'apps/server/test/insight/fixtures/README.md',
]);

const DATA_PLACE = /^content\/|(?:^|\/)fixtures\//;
const TEMPLATE =
  /^(?:content|apps\/server\/test\/fixtures\/studio-content\/[^/]+)\/mappe\/template\.(?:nn|nb|en)\.md$/;
// WHY: the same pattern as the loader's, so the front matter ends where the loader ends it.
const FRONT_MATTER = /^---[ \t]*\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/;

/**
 * Whether a Markdown file is a document for people or data that code reads.
 * @param {string} path - The file, from the repository's root; it ends in `.md`.
 * @returns {'document' | 'data'} Its role.
 */
export function markdownRole(path) {
  return DATA_PLACE.test(path) && !GUIDES_FOR_PEOPLE.has(path) ? 'data' : 'document';
}

/** The text with each closed note's text dropped and its line breaks kept, as the template loader does it. */
function withoutNotes(source) {
  let text = '';
  let from = 0;
  for (;;) {
    const open = source.indexOf('<!--', from);
    const close = open === -1 ? -1 : source.indexOf('-->', open + 4);
    // WHY: the loader leaves a note that is never closed in place and reports it, so it stays in the view.
    if (close === -1) return text + source.slice(from);
    text += source.slice(from, open) + source.slice(open, close + 3).replace(/[^\n]/g, '');
    from = close + 3;
  }
}

/** A portfolio template as the proof compares it: the byte order mark and front matter kept, the notes dropped. */
function templateView(text) {
  const mark = text.startsWith('\uFEFF') ? '\uFEFF' : '';
  const source = text.slice(mark.length);
  const front = (/^---[ \t]*\r?\n/.test(source) && FRONT_MATTER.exec(source)?.[0]) || '';
  return mark + front + withoutNotes(source.slice(front.length));
}

/**
 * The text of a data Markdown file that its readers use: two versions are the same to every reader when their
 * views are equal.
 * @param {string} path - The file, from the repository's root.
 * @param {string} text - Its text.
 * @returns {string} The view: a portfolio template without the text of its notes, any other file whole.
 */
export function dataMarkdownView(path, text) {
  return TEMPLATE.test(path) ? templateView(text) : text;
}
