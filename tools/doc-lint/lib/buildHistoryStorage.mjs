/**
 * buildHistoryStorage — tells the label of the third build session from the storage service of the same name, S3.
 *
 * Why: comments and documents name the storage service S3 hundreds of times, in the present tense, and the third
 *      build session by the same two characters. The session's label is build history and must count, or it stays
 *      behind after the clean-up; the storage service must pass, or the clean-up would reword correct text (D-206).
 *      The words around the label decide, as a reader would.
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - Counts as the session, whatever stands near it: after «session», «since», «until» or «Session 3»; beside
 *     another session's label («the S3 and S4 routes») or a date (a date in brackets after it, or a date and a dot
 *     or comma before it); before a word of the build (step, gate, review, scope, code, requirement, verification, entry point, a route) or a verb
 *     of building (builds, provides, supplies, brings, fixed, relies, must test and the like).
 *   - Otherwise it is the storage service when a colon follows it (unless it opens a bracket that names no stored
 *     thing, as in «(S3: mock OIDC …)»), or when a word of storage stands in its clause: MinIO, AWS, moto, a bucket,
 *     an endpoint, an emulator, object storage or the storage service.
 *   - Otherwise it is the session after «in», «as in», «from», «after» or «before», unless a stored thing (files,
 *     bytes, media, objects) or a verb of storing or reading (live, stay, kept, reads, writes) stands just before
 *     that word; alone in brackets (unless a word for stored things stands before the bracket); after a decision
 *     number, the progress log or a date in its bracket; and alone in a table cell.
 *   - Comment and quote markers at the start of a line are read as spaces.
 * Collaborators: ./buildHistorySessions.mjs (the only caller).
 * Tests: tools/doc-lint/test/buildHistorySessions.test.mjs, tools/doc-lint/test/buildHistoryEdges.test.mjs
 */

const LINE_MARKERS = /\n[ \t]*(?:\/\/+|\*+(?!\/)|#+|>+)?/g;
const DATE = '20\\d\\d-[01]\\d-[0-3]\\d';
const OTHER_LABEL = '(?<![\\w./#-])S(?!3\\b)\\d\\+?';

const SESSION_BEFORE = new RegExp(
  [
    '\\b(?:sessions?|since|until|till)\\s+$',
    '\\bsessions?\\s+3\\b[^.]{0,30}$',
    `${OTHER_LABEL}\\s*(?:,|and|or|&|[–—-])\\s*$`,
    `${DATE}\\s*[·,]?\\s*$`,
  ].join('|'),
  'i',
);
const BUILD_VERBS =
  'builds?|built|adds|added|provides|supplies|brings|brought|embeds|derives|maps|mounts|wires|introduces|' +
  'introduced|fixed|fixes|replaced|replaces|relies|ships|shipped|delivers|delivered|must\\s+test';
const SESSION_AFTER = new RegExp(
  [
    `^\\s+(?:step|gate|review|session|scope|code|requirements?|verification|entry\\s+point|${BUILD_VERBS})\\b`,
    '^\\s+(?:[\\w-]+\\s+)?routes?\\b',
    `^\\s*(?:,|and|or|&)\\s*${OTHER_LABEL}\\b`,
    `^\\s*\\(\\s*${DATE}`,
  ].join('|'),
  'i',
);
const STORAGE =
  /\b(?:MinIO|AWS|moto|buckets?|object\s+storage|storage(?:\s+service)?|endpoints?|emulator)\b/i;
// WHY: a stored thing or a verb of storing just before «in» or «from» makes S3 the place where things are kept.
const STORED =
  /\b(?:files?|bytes|media|objects?|images?|videos?|uploads?|blobs?|backups?|data|live|lives|stay|stays|stored|kept|saved|held|reads?|writes?|loads?|fetch(?:es)?|downloads?|copies|streams?)\b/i;
const CUE_BEFORE = /\b(?:(?:as\s+)?in|from|after|before)\s+\(?$/i;
const STORED_BRACKET = /\b(?:files?|storage|stores?|buckets?|objects?|uploads?|blobs?|media)\s*\($/i;
const BRACKET_LIST = new RegExp(`\\((?:[^()]*?(?:\\bD-\\d{3,4}\\b|PROGRESS|${DATE})[^()]*?,\\s*)$`);

/** The clause a window of text belongs to: the part after the last mark that ends one, or before the first. */
const clauseOf = (window, side) =>
  side === 'before' ? window.split(/[.;:|]\s|[;|]/).pop() : window.split(/[.;:|]\s|[;|]|\.$/)[0];

/**
 * True when an S3 that stands alone is the third build session's label rather than the storage service.
 * @param {string} text - The comment or document the label is in.
 * @param {number} start - Where the label starts.
 * @param {number} end - Where the label ends.
 * @returns {boolean} Whether the label names the session.
 */
export function isSessionS3(text, start, end) {
  const before = text.slice(Math.max(0, start - 80), start).replace(LINE_MARKERS, ' ');
  const after = text.slice(end, end + 80).replace(LINE_MARKERS, ' ');
  if (SESSION_BEFORE.test(before) || SESSION_AFTER.test(after)) return true;
  if (after.startsWith(':')) return /\(\s*$/.test(before) && !STORAGE.test(after.split(')')[0]);
  if (STORAGE.test(clauseOf(before, 'before')) || STORAGE.test(clauseOf(after, 'after'))) return false;
  if (CUE_BEFORE.test(before))
    return !STORED.test(clauseOf(before, 'before').trim().split(/\s+/).slice(-5).join(' '));
  if (/\(\s*$/.test(before) && /^\s*[),;]/.test(after)) return !STORED_BRACKET.test(before);
  if (BRACKET_LIST.test(before) && /^\s*[),;]/.test(after)) return true;
  return /\|\s*$/.test(before) && /^\s*\|/.test(after);
}
