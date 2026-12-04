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
 *     words is judged with them only, so another project's pull request does not count as a bare number.
 *   - Counts a link to a pull request of this repository (`github.com/<owner>/<repository>/pull/<n>`), when the
 *     caller knows the repository's name; a link to another repository's pull request, or to a run, passes.
 *   - Another project's pull request passes: «upstream» at most two words before it; the project's name right before
 *     it, possessive or not, as an owner and repository joined by a slash or as one of the projects this repository
 *     builds on (UPSTREAM_PROJECTS: Lumi, H5P and its libraries, ltijs and the like); or a bracket that also holds a
 *     date before the build began, which no pull request of this project can have. Any other word before it, a
 *     capitalized topic («the Canvas PR»), a hyphenated one («the follow-up PR») or a bot that also works here
 *     («Dependabot PR»), leaves it this project's.
 * Collaborators: ./buildHistoryForms.mjs (the only caller).
 * Tests: tools/doc-lint/test/buildHistoryLinks.test.mjs, tools/doc-lint/test/buildHistoryDocuments.test.mjs,
 *   tools/doc-lint/test/buildHistoryEdges.test.mjs
 */

const UPSTREAM = /\bupstream(?:\s+[\w'’-]+){0,2}\s+$/i;
const PULL_REQUEST =
  /\b(?:[Pp]ull\s+[Rr]equests?|PRs?)(?:[\s,(]+(?=#)|\s?)(#?)\d+\b((?:\s*(?:,|and|or|&)\s*#?\d+\b)*)/g;
const PROJECT = /(?:^|[^\w'’/-])([\w.-]+(?:\/[\w.-]+)?)(?:['’]s)?\s+$/;
const UPSTREAM_PROJECTS =
  /^(?:Lumi|lumieducation|H5P|h5p-[\w.-]+|ltijs|Prisma|Playwright|Next(?:\.js)?|Node(?:\.js)?|Express|Chromium|axe-core|openid-client|sanitize-html|pino|vitest|moto)$/i;
// WHY: the first build session was in October of that year; a pull request bracketed with an earlier date is another
// project's (an upstream commit's date and the pull request that made it).
const EARLY_DATE = /\b20(?:[01]\d|2[0-5])-[01]\d-[0-3]\d\b|\b2026-0\d-[0-3]\d\b/;
const BARE = /(?<![\w&/#\][-])(?<!\]\()#\d{1,3}(?![\w-])/g;
const NUMBERS_OTHER =
  /\b(?:issues?|bugs?|tickets?|alerts?|items?|rows?|lines?|findings?|questions?|no\.?|number)\s*$/i;
const PULL_LINK = /\bhttps?:\/\/(?:www\.)?github\.com\/[\w.-]+\/([\w.-]+?)\/pull\/\d+\b/gi;

/** True when the words right before a pull request, or its bracket, name another project. */
function otherProject(before) {
  if (UPSTREAM.test(before)) return true;
  const bracket = before.slice(before.lastIndexOf('(') + 1);
  if (before.includes('(') && !bracket.includes(')') && EARLY_DATE.test(bracket)) return true;
  const word = PROJECT.exec(before)?.[1];
  return word !== undefined && (word.includes('/') || UPSTREAM_PROJECTS.test(word));
}

/** The pull requests named by their words, each number of a list on its own. */
function namedIn(text) {
  return [...text.matchAll(PULL_REQUEST)].flatMap((m) => {
    if (otherProject(text.slice(Math.max(0, m.index - 40), m.index))) return [];
    const first = m[0].slice(0, m[0].length - m[2].length);
    const more = [...m[2].matchAll(m[1] ? /#\d+/g : /\d+/g)].map((n) => ({
      index: m.index + first.length + n.index,
      text: n[0],
    }));
    return [{ index: m.index, text: first }, ...more];
  });
}

/**
 * Every pull request of this project in one comment or one document.
 * @param {string} text - One source comment with its markers, or a whole Markdown document.
 * @param {'comment' | 'document'} kind - What the text is; bare numbers count only in a document.
 * @param {string | null} [repository] - This repository's name on GitHub, when known; its pull request links count.
 * @returns {{index: number, text: string}[]} Each match and its offset in the text.
 */
export function pullRequestsIn(text, kind, repository = null) {
  const named = namedIn(text);
  // WHY: a number named with its pull request words was judged there, whether it is this project's or another's.
  const spans = [...text.matchAll(PULL_REQUEST)];
  const covered = (index) => spans.some((m) => index >= m.index && index < m.index + m[0].length);
  const bare = (kind === 'document' ? [...text.matchAll(BARE)] : []).filter((m) => {
    const before = text.slice(Math.max(0, m.index - 40), m.index);
    return !covered(m.index) && !NUMBERS_OTHER.test(before) && !otherProject(before);
  });
  const links = [...text.matchAll(PULL_LINK)].filter(
    (m) => repository !== null && m[1].replace(/\.git$/, '').toLowerCase() === repository.toLowerCase(),
  );
  return [...named, ...[...bare, ...links].map((m) => ({ index: m.index, text: m[0] }))];
}
