/**
 * buildHistoryForms — the forms of build history that the buildHistory check counts in code comments and documents.
 *
 * Why: a reader new to the project needs the reason in words, not who asked for something, nor the session, step,
 *      pull request or day it came from; that history lives in PROGRESS.md and docs/DECISIONS.md (D-206). Each form
 *      lets the ordinary uses of its words pass, since a false alarm teaches people to ignore the check.
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - owner: the word owner, or repository owner, after «the», «our», an opening bracket or a comment marker, or at
 *     the start of a line, followed by a possessive and a noun of deciding (one of NOUNS below, such as decision,
 *     request or choice), by a verb of deciding in the past tense (one of VERBS, such as decided, asked or approved),
 *     or by decision, request or choice without the possessive («owner decision»); also such a verb followed by «by»
 *     or «with» and the (repository) owner. The owner named as a role, without a request or a
 *     decision, passes; so does an owner of an activity or a file: one named with another possessive or article,
 *     followed by «of», accepting a consent text, or written as an identifier. Known limit: an activity's owner
 *     written as «the owner» before a verb of deciding counts; write «the activity's owner» there.
 *   - session: the word session in any case with one digit, or a range of them; a capital S with one digit, alone,
 *     with a plus or in a range. The storage service has the same name as the third session, so that label counts
 *     only beside a session's marks: in a range, with a plus, alone in brackets (unless a word for stored things,
 *     such as files, storage or bucket, stands before the bracket), after «from», «since», «after», «before» or
 *     «until» in brackets, as a label with a colon that opens a line or a bracket, or before «step», «gate», «review»
 *     or «session». In a document, the session column of a requirement heading passes, and so does every S-label of
 *     a document that also numbers them past nine (its own list, such as a list of sources). A label before MUST,
 *     SHOULD or MAY names the specs' requirements of that session, as the traceability tool reads them, and passes. A
 *     longer word holding S and digits, a path, a class name and an identifier pass.
 *   - step: the word step in any case with a number up to three digits, a letter after it or a range. Precision comes
 *     before recall: a step whose largest number is below ten passes unless a session label or «repair» stands just
 *     before it, «review» follows it, or a hyphen joins it to its number as in a compound, since small numbers are mostly the steps of a
 *     described procedure. Also passing: a step followed by «of», a step after the name of a flow (a journey, a
 *     login, a launch, OIDC, LTI, a procedure, a wizard), a step as the text of a link to a heading of the same
 *     document, a hyphenated step inside a name (after «#», «.», «/» or a hyphen, or with a hyphen and a word after
 *     it, as in an anchor, a class or a file name), and, in a text whose numbered procedure opens a line with step
 *     one and a colon, every line opened the same way.
 *   - pull-request: the words pull request, or PR in capitals, with a number, with or without the hash (a hashed one
 *     also after a comma or bracket); in a list after them every number counts. A colour, an issue, a heading anchor
 *     and a ranking pass, and so does a pull request of another project: «upstream» at most two words before it.
 *   - date (comments only): see ./buildHistoryDates.mjs.
 *   - bare-decision: a comment that holds nothing but decision numbers and filler. The deviation tag with its number
 *     is the prescribed form for a deviation (DOC-010) and is not bare.
 *   - private-link: a link to a private claude.ai artifact, which no reader outside the project can open.
 *   - In every form, a match in a sample (quoted on its line, or code in a fenced code block) passes; see
 *     ./buildHistorySamples.mjs.
 *   - Pure functions over text; historyIn never returns bare-decision or private-link.
 * Collaborators: ./buildHistoryDates.mjs (the date form), ./buildHistorySamples.mjs (quotes and code blocks),
 *   ./buildHistoryAllowance.mjs (labels in messages).
 * Tests: tools/doc-lint/test/buildHistoryForms.test.mjs
 */
import { datesIn } from './buildHistoryDates.mjs';
import { sampleTest } from './buildHistorySamples.mjs';

/** The forms of build history, each with a short label for messages. */
export const FORMS = [
  { id: 'owner', label: "mentions of the repository owner's requests or decisions" },
  { id: 'session', label: 'build session labels' },
  { id: 'step', label: 'build step numbers' },
  { id: 'pull-request', label: 'pull request numbers' },
  { id: 'date', label: 'dates of when something was decided, written or checked' },
  { id: 'bare-decision', label: 'comments that hold only a decision number' },
  { id: 'private-link', label: 'links to a private claude.ai artifact' },
];

const NOUNS = 'decision|request|choice|approval|wish|idea|instruction|answer|go-ahead|preference';
// WHY: «accepted» and «confirmed» are left out: an activity's owner accepts a consent text.
const VERBS = 'decided|asked|chose|approved|wanted|wished|agreed|requested|picked|preferred';
const OWNER = new RegExp(
  `(?:\\b(?:the|our)\\s+|(?<=\\(|^|[/*#]\\s*))(?:repository\\s+)?owner(?:['’]s\\s+(?:${NOUNS})s?|\\s+(?:${VERBS})|\\s+(?:decision|request|choice)s?)\\b` +
    `|\\b(?:${VERBS})\\s+(?:by|with)\\s+the\\s+(?:repository\\s+)?owner\\b`,
  'gim',
);

const DASH = '\\s?[–—-]\\s?';
// WHY: a label is not part of a longer word, path, class name or identifier (ES256, .stack-S2, S3_ENDPOINT).
const S_LABEL = new RegExp(`(?<![\\w./#-])S\\d\\+?(?:${DASH}S?\\d\\+?)?(?![\\w]|[-_./]\\w)`, 'g');
const UNITS = 'ms|s|secs?|seconds?|min|minutes?|h|hours?|days?|weeks?|times|tabs?|users?|cookies?|MB|KB|GB';
const SESSION_WORD = new RegExp(`\\bsessions?\\s+\\d(?:${DASH}\\d)?(?!\\d|\\s*(?:${UNITS}|%)\\b)`, 'gi');
const REQUIREMENT_HEADING = /^#{1,6}\s+[A-Z][A-Z0-9]*-\d{3}\s+·\s+[A-Z]+\s+·\s+(?=S\d)/gm;

const STORED = /\b(?:files?|storage|stores?|buckets?|objects?|uploads?|blobs?|media)\s*\($/i;

/** True when an S3 that stands alone is a session label rather than the storage service. */
function isSessionS3(text, start, end) {
  const before = text.slice(Math.max(0, start - 24), start);
  const after = text.slice(end, end + 24);
  if (/sessions?\s+$/i.test(before)) return true;
  if (/\($/.test(before) && /^[),;]/.test(after)) return !STORED.test(before);
  if (/\((?:from|since|after|before|until)\s+$/i.test(before) && /^\)/.test(after)) return true;
  // WHY: a colon makes a label only where the label opens a line or a bracket («Redis or S3: …» is storage).
  if (/^:\s/.test(after)) return /(?:^|\n|\()[\s/*#>-]*$/.test(before);
  return /^\s+(?:step|gate|review|session)\b/i.test(after);
}

function sessionsIn(text, kind) {
  const headingColumns = new Set();
  if (kind === 'document') {
    for (const m of text.matchAll(REQUIREMENT_HEADING)) headingColumns.add(m.index + m[0].length);
  }
  // WHY: a document that numbers S-labels past nine (a list of sources) uses them as its own names.
  const ownNumbering = kind === 'document' && /(?<![\w./#-])S[1-9]\d\b/.test(text);
  const labels = [...(ownNumbering ? [] : text.matchAll(S_LABEL))].filter(
    (m) =>
      !headingColumns.has(m.index) &&
      !/^\s+(?:MUST|SHOULD|MAY)\b/.test(text.slice(m.index + m[0].length, m.index + m[0].length + 8)) &&
      (m[0] !== 'S3' || isSessionS3(text, m.index, m.index + m[0].length)),
  );
  return [...labels, ...text.matchAll(SESSION_WORD)];
}

const STEP = new RegExp(
  `\\bsteps?(?:\\s+|-)\\d{1,3}[a-z]?(?:(?:${DASH}|,\\s?|\\s+(?:and|to)\\s+)\\d{1,3}[a-z]?)*(?!\\w|\\s*(?:${UNITS}|px|%)\\b)`,
  'gi',
);
const FLOW = /(?:\bJ\d+|journey|login|launch|OIDC|LTI|flow|procedure|wizard|handshake)\W{1,3}(?:\w+\s+)?$/i;
const BUILD_CUE = /(?:(?<![\w./#-])S\d|\brepair)\s+$/i;
const PROCEDURE_LINE = /^[\s/>*#\-\d.)]*\**$/;

function stepsIn(text) {
  const procedure = /^[\s/>*#\-\d.)]*\**step\s+1\b\**[:.)]/im.test(text);
  return [...text.matchAll(STEP)].filter((m) => {
    const end = m.index + m[0].length;
    const before = text.slice(Math.max(0, m.index - 40), m.index).replace(/\n[ \t]*(?:\/\/+|\*+|#+)?/g, ' ');
    if (/^\s+of\b/i.test(text.slice(end)) || FLOW.test(before)) return false;
    if (/^steps?-/i.test(m[0]) && (/[#./-]$/.test(text.slice(0, m.index)) || /^-\w/.test(text.slice(end)))) {
      return false;
    }
    if (text[m.index - 1] === '[' && text.startsWith('](#', end)) return false;
    const lineStart = text.lastIndexOf('\n', m.index) + 1;
    const opensLine = PROCEDURE_LINE.test(text.slice(lineStart, m.index));
    if (procedure && opensLine && /^\**[:.)]/.test(text.slice(end))) return false;
    const largest = Math.max(...m[0].match(/\d+/g).map(Number));
    const review = /^\s+review\b/i.test(text.slice(end));
    return largest >= 10 || /^steps?-/i.test(m[0]) || BUILD_CUE.test(before) || review;
  });
}

const UPSTREAM = /\bupstream(?:\s+[\w'’-]+){0,2}\s+$/i;
const PULL_REQUEST =
  /\b(?:[Pp]ull\s+[Rr]equests?|PRs?)(?:[\s,(]+(?=#)|\s?)(#?)\d+\b((?:\s*(?:,|and|or|&)\s*#?\d+\b)*)/g;

function pullRequestsIn(text) {
  return [...text.matchAll(PULL_REQUEST)].flatMap((m) => {
    if (UPSTREAM.test(text.slice(Math.max(0, m.index - 40), m.index))) return [];
    const first = m[0].slice(0, m[0].length - m[2].length);
    const more = [...m[2].matchAll(m[1] ? /#\d+/g : /\d+/g)].map((n) => ({
      index: m.index + first.length + n.index,
      0: n[0],
    }));
    return [{ index: m.index, 0: first }, ...more];
  });
}

const KINDS = new Set(['comment', 'document']);

/**
 * Every piece of build history in one comment or one document, except a bare decision number and a private link.
 * @param {string} text - One source comment with its markers (`//`, `/* *\/`, `#`), or a whole Markdown document.
 * @param {'comment' | 'document'} kind - What the text is; dates count only in comments.
 * @returns {{form: string, index: number, text: string}[]} The matches in the order of the text.
 */
export function historyIn(text, kind) {
  if (!KINDS.has(kind)) throw new Error(`historyIn: unknown kind ${kind}; use 'comment' or 'document'`);
  const as = (form, matches) => [...matches].map((m) => ({ form, index: m.index, text: m[0] }));
  const isSample = sampleTest(text, kind);
  return [
    ...as('owner', text.matchAll(OWNER)),
    ...as('session', sessionsIn(text, kind)),
    ...as('step', stepsIn(text)),
    ...as('pull-request', pullRequestsIn(text)),
    ...(kind === 'comment' ? datesIn(text).map((m) => ({ form: 'date', ...m })) : []),
  ]
    .filter((match) => !isSample(match.index))
    .sort((a, b) => a.index - b.index);
}

const MARKERS = /^\s*(?:\/\*+|\/\/+|\*+(?!\/)|#+)|\*+\/\s*$/gm;
const FILLER = /\b(?:WHY|SECURITY|PRIVACY|A11Y|PEDAGOGY|UPSTREAM):|@?\b(?:see|also|per|as|in|and|or|cf)\b/gi;
const DECISION = /\bD-\d{3,4}\b(?:['’]s\b)?/g;

/**
 * True when a comment holds nothing but decision numbers and filler: markers, a rationale tag, «see», «per»,
 * «as in», «also», «and», punctuation and brackets. `SPEC-DEVIATION: D-nnn` is never bare (DOC-010).
 * @param {string} commentText - One comment with its markers; merged line comments are joined by newlines.
 * @returns {boolean} Whether the decision number stands in place of a reason.
 */
export function isBareDecisionComment(commentText) {
  if (/SPEC-DEVIATION:/.test(commentText)) return false;
  const words = commentText.replace(MARKERS, ' ');
  if (!/\bD-\d{3,4}\b/.test(words)) return false;
  return !/[\p{L}\p{N}]/u.test(words.replace(DECISION, ' ').replace(FILLER, ' '));
}

const PRIVATE_LINK = /(?<![\w.-])(?:https?:\/\/)?(?:www\.)?claude\.ai\/(?:code\/)?artifact\/[\w-]+/g;

/**
 * Every link to a private claude.ai artifact, with or without its scheme.
 * @param {string} text - Any text: a comment, a document or a whole file.
 * @returns {{index: number, text: string}[]} Each link and its offset in the text.
 */
export const privateLinksIn = (text) =>
  [...text.matchAll(PRIVATE_LINK)].map((m) => ({ index: m.index, text: m[0] }));
