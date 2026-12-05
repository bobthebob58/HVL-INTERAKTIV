/**
 * buildHistoryPullRequests — the pull-request form of the build-history check: a pull request of this project, by
 * its words and number, by a bare number in a document, or by a link.
 *
 * Why: the pull request a piece of code or text came in is build history (D-206). Another project's pull request is a
 *      fact about that project, a colour or an anchor is not a number at all, and a link to a GitHub Actions run is
 *      evidence; those must pass, or the clean-up would reword correct text.
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - Counts the words pull request, or PR in capitals, with a number, with or without the hash (a hashed one also
 *     after a comma or bracket); in a list after them every number counts.
 *   - In a document, also counts a bare hash and one to three digits, unless it is part of a word, a path, an anchor
 *     («(#52-the-targeted-check)» or a link's «](#7)»), a colour or a longer number, or follows a word that numbers
 *     something else (issue, alert, finding, question, row, line, number). A number named with the pull request
 *     words is judged with them only, so another project's pull request does not count as a bare number. A bare
 *     number that continues a list of hashed numbers (joined by a comma, «and», «or» or «&») counts only when the
 *     list's first number counts too, so in «Upstream H5P issue #12 and #13» both numbers are the issue's.
 *   - Counts a link to a pull request of this repository (`github.com/<owner>/<repository>/pull/<n>`), when the
 *     caller knows the repository's name; a link to another repository's pull request, or to a run, passes.
 *   - Another project's pull request passes only when that project is named just before it or in a bracket right
 *     after it: «upstream», an owner and repository joined by a slash («and/or» is not one), or a project whose own
 *     pull requests this repository cites (CITED_PROJECTS: Lumi, ltijs, H5P and H5P's php and editor libraries).
 *     A tool this project uses (Playwright, Node, Prisma, Express) is not such a project, since this project's own
 *     pull requests are named after the tool they change («the Playwright PR»). Before it, the name stands right
 *     before the pull request words, perhaps possessive or with a colon («Upstream: PR #3501», «H5P's PR»). One more
 *     word may stand between, if it does not start a new phrase («the upstream fix in PR» counts), only in three
 *     shapes: after «upstream» or an owner and repository («upstream dependabot PR»); after a cited project in the
 *     possessive («H5P's dependabot PR»); or as the project's own part in the possessive («the ltijs repository's
 *     pull request», «the Lumi team's PR»). A cited project followed by a word of this project's topic
 *     («the H5P texts PR», «the Lumi fix PR») leaves it this project's. After it, the bracket holds the name alone
 *     («PR #4100 (lumieducation/h5p-nodejs-library)»); a bracket with more («(D-123, Lumi)») does not. Any other
 *     word before it, a capitalized topic («the Canvas PR»), a hyphenated one («the follow-up PR»), a bot that also
 *     works here («Dependabot PR») or a date in its bracket, leaves it this project's.
 *   - One table form passes too: Dependabot's pull request («dependabot PR #343») in a table row whose first cell
 *     names an H5P repository (h5p-php-library, h5p-editor-php-library or h5p/<name>), since that row describes the
 *     repository the bot works in.
 * Collaborators: ./buildHistoryForms.mjs (the only caller).
 * Tests: tools/doc-lint/test/buildHistoryLinks.test.mjs, tools/doc-lint/test/buildHistoryDocuments.test.mjs,
 *   tools/doc-lint/test/buildHistoryEdges.test.mjs, tools/doc-lint/test/buildHistoryUpstream.test.mjs,
 *   tools/doc-lint/test/buildHistoryExports.test.mjs
 */

const PULL_REQUEST =
  /\b(?:[Pp]ull\s+[Rr]equests?|PRs?)(?:[\s,(]+(?=#)|\s?)(#?)\d+\b((?:\s*(?:,|and|or|&)\s*#?\d+\b)*)/g;
const CITED_PROJECTS =
  /^(?:Lumi|lumieducation|H5P|ltijs|h5p-php-library|h5p-editor-php-library|h5p-nodejs-library)$/i;
// WHY: a project's name followed by a colon («Upstream: PR #3501», «Lumi: PR #12») still says whose pull request
// it is, so the last word may end in a colon.
const LAST_WORD = /(?:^|[^\w'’/.-])([\w.'’/-]+):?\s+$/;
const LAST_TWO_WORDS = /(?:^|[^\w'’/.-])([\w.'’/-]+)\s+([\w.'’/-]+)\s+$/;
// WHY: a word that starts a new phrase ends the project's name, so «upstream fix in PR #70» is this project's.
const PHRASE_WORD =
  /^(?:the|a|an|and|or|of|in|on|at|to|for|from|with|by|so|as|is|was|are|were|this|that|these|its|our|their)$/i;
// WHY: a project's own part in the possessive («the Lumi team's PR #3501») still names that project as the pull
// request's home.
const PROJECT_HOME =
  /^(?:repository|repo|team|maintainers?|project|authors?|developers?|library|organi[sz]ation|org|core|editor)['’]s$/i;
const NAMED_AFTER = /^\s*\(\s*([\w.'’/-]+)\s*\)/;
const BARE = /(?<![\w&/#\][-])(?<!\]\()#\d{1,3}(?![\w-])/g;
const NUMBERS_OTHER =
  /\b(?:issues?|bugs?|tickets?|alerts?|items?|rows?|lines?|findings?|questions?|no\.?|number)\s*$/i;
const PULL_LINK = /\bhttps?:\/\/(?:www\.)?github\.com\/[\w.-]+\/([\w.-]+?)\/pull\/\d+\b/gi;
// WHY: a bare number that continues a list belongs to what the list's first number is («issue #12 and #13»), so the
// list is followed back through the comma, «and», «or» or «&» that joins each number to the one before.
const LIST_BEFORE = /#\d{1,3}(?:\s*,\s*(?:(?:and|or)\s+)?|\s+(?:and|or)\s+|\s*&\s*)$/i;
const H5P_REPOSITORY = /(?<![\w/-])(?:h5p-(?:editor-)?php-library|h5p\/[\w.-]+)\b/i;

const isOwnerAndRepository = (name) =>
  /^[\w.-]+\/[\w.-]+$/.test(name) && !/^(?:and\/or|or\/and)$/i.test(name);

/** True when one word, possessive or not, names another project: «upstream», owner/repository or a cited one. */
function namesProject(word) {
  const name = word.replace(/['’]s$/, '');
  return /^upstream$/i.test(name) || CITED_PROJECTS.test(name) || isOwnerAndRepository(name);
}

/** True when the words right before a pull request name another project, alone or in one of three two-word shapes. */
function otherProject(before) {
  const last = LAST_WORD.exec(before)?.[1];
  if (last !== undefined && namesProject(last)) return true;
  const two = LAST_TWO_WORDS.exec(before);
  if (two === null || !namesProject(two[1]) || PHRASE_WORD.test(two[2])) return false;
  if (/['’]s$/.test(two[2])) return PROJECT_HOME.test(two[2]);
  const name = two[1].replace(/['’]s$/, '');
  return /^upstream$/i.test(name) || isOwnerAndRepository(name) || /['’]s$/.test(two[1]);
}

/** True when a bracket right after a pull request holds nothing but another project's name, as in «(Lumi)». */
function namedAfter(after) {
  const name = NAMED_AFTER.exec(after)?.[1];
  return name !== undefined && namesProject(name);
}

/** True for «dependabot PR» in a table row whose first cell names an H5P repository. */
function dependabotOfH5pRow(text, index) {
  if (!/\bdependabot\s+$/i.test(text.slice(Math.max(0, index - 20), index))) return false;
  const lineEnd = text.indexOf('\n', index);
  const line = text.slice(text.lastIndexOf('\n', index - 1) + 1, lineEnd < 0 ? text.length : lineEnd);
  return /^\s*\|/.test(line) && H5P_REPOSITORY.test(line.split('|')[1]);
}

/** The pull requests named by their words, each with whether it is another project's. */
function namedSpans(text) {
  return [...text.matchAll(PULL_REQUEST)].map((m) => {
    const end = m.index + m[0].length;
    const other =
      otherProject(text.slice(Math.max(0, m.index - 40), m.index)) ||
      namedAfter(text.slice(end, end + 80)) ||
      dependabotOfH5pRow(text, m.index);
    return { m, end, other };
  });
}

/** This project's pull requests named by their words, each number of a list on its own. */
function namedIn(spans) {
  return spans
    .filter((span) => !span.other)
    .flatMap(({ m }) => {
      const first = m[0].slice(0, m[0].length - m[2].length);
      const more = [...m[2].matchAll(m[1] ? /#\d+/g : /\d+/g)].map((n) => ({
        index: m.index + first.length + n.index,
        text: n[0],
      }));
      return [{ index: m.index, text: first }, ...more];
    });
}

/** Where the list a bare number continues starts: the offset of its first hashed number, or the number's own. */
function listStart(text, index) {
  const linkBefore = (offset) => LIST_BEFORE.exec(text.slice(Math.max(0, offset - 40), offset));
  let start = index;
  let link = linkBefore(start);
  while (link !== null) {
    start -= link[0].length;
    link = linkBefore(start);
  }
  return start;
}

/**
 * Every pull request of this project in one comment or one document.
 * @param {string} text - One source comment with its markers, or a whole Markdown document.
 * @param {'comment' | 'document'} kind - What the text is; bare numbers count only in a document.
 * @param {string | null} [repository] - This repository's name on GitHub, when known; its pull request links count.
 * @returns {{index: number, text: string}[]} Each match and its offset in the text.
 */
export function pullRequestsIn(text, kind, repository = null) {
  const spans = namedSpans(text);
  // WHY: a number named with its pull request words was judged there, whether it is this project's or another's.
  const spanAt = (index) => spans.find((span) => index >= span.m.index && index < span.end);
  const isOwn = (index) => {
    const span = spanAt(index);
    if (span !== undefined) return !span.other;
    const before = text.slice(Math.max(0, index - 40), index);
    const after = text.slice(index, index + 80).replace(/^#\d+/, '');
    return !NUMBERS_OTHER.test(before) && !otherProject(before) && !namedAfter(after);
  };
  // WHY: a number in a list is this project's only when the list's first number is too («issue #12 and #13»).
  const bare = (kind === 'document' ? [...text.matchAll(BARE)] : []).filter(
    (m) => spanAt(m.index) === undefined && isOwn(m.index) && isOwn(listStart(text, m.index)),
  );
  const links = [...text.matchAll(PULL_LINK)].filter(
    (m) => repository !== null && m[1].replace(/\.git$/, '').toLowerCase() === repository.toLowerCase(),
  );
  return [...namedIn(spans), ...[...bare, ...links].map((m) => ({ index: m.index, text: m[0] }))];
}
