/**
 * buildHistoryForms — the forms of build history that the buildHistory check counts in code comments and documents.
 *
 * Why: a reader new to the project needs the reason in words, not who asked for something, nor the session, step,
 *      pull request or day it came from; that history lives in PROGRESS.md and docs/DECISIONS.md (D-206). Each form
 *      lets the ordinary uses of its words pass, since a false alarm teaches people to ignore the check, and a form
 *      that counts correct present-tense text would make the clean-up reword it.
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - owner: the repository owner credited with a decision or a request; see ./buildHistoryOwner.mjs.
 *   - session: a build session label, or the word session or milestone with its number; see
 *     ./buildHistorySessions.mjs, and ./buildHistoryStorage.mjs for the label shared with the storage service.
 *   - step: a build step number, or a count of the build's steps; see ./buildHistorySteps.mjs.
 *   - pull-request: a pull request of this project, by its words, a bare number in a document, or a link to this
 *     repository's pull request; see ./buildHistoryPullRequests.mjs.
 *   - date: a date that says when something was decided, written or checked, in a comment and in a document; see
 *     ./buildHistoryDates.mjs.
 *   - bare-decision: a comment that holds nothing but decision numbers and filler. The deviation tag with its number
 *     is the prescribed form for a deviation (DOC-010) and is not bare.
 *   - private-link: a link to a claude.ai artifact, session, chat, share or project page, in any letter case. Most
 *     of these open only for the people the project gave access to; a share link opens for anyone who has it, but
 *     its owner can withdraw it at any time, so none of them is a reference a later reader can rely on. The public
 *     product page passes.
 *   - In every form, a match in a sample passes: code in a backtick span or in a fenced block tagged with a
 *     programming, shell, data or diagram language, and, in the files that describe the check itself, a span in
 *     double or curly quotes, or in guillemets that do not open with a session label or a date; see
 *     ./buildHistorySamples.mjs.
 *   - Pure functions over text; historyIn never returns bare-decision or private-link.
 * Collaborators: the form modules above, ./buildHistorySamples.mjs (quotes and code blocks),
 *   ./buildHistoryAllowance.mjs (labels in messages), ./buildHistoryScan.mjs (the caller).
 * Tests: tools/doc-lint/test/buildHistoryForms.test.mjs, tools/doc-lint/test/buildHistoryLinks.test.mjs,
 *   tools/doc-lint/test/buildHistorySessions.test.mjs, tools/doc-lint/test/buildHistorySteps.test.mjs,
 *   tools/doc-lint/test/buildHistoryStorage.test.mjs, tools/doc-lint/test/buildHistoryOwner.test.mjs,
 *   tools/doc-lint/test/buildHistoryOwnerVerbs.test.mjs, tools/doc-lint/test/buildHistoryOwnerActed.test.mjs,
 *   tools/doc-lint/test/buildHistoryProcedures.test.mjs, tools/doc-lint/test/buildHistoryUpstream.test.mjs,
 *   tools/doc-lint/test/buildHistoryEdges.test.mjs, tools/doc-lint/test/buildHistoryDocuments.test.mjs,
 *   tools/doc-lint/test/buildHistorySamples.test.mjs, tools/doc-lint/test/buildHistoryAllowance.test.mjs,
 *   tools/doc-lint/test/buildHistoryExports.test.mjs
 */
import { datesIn } from './buildHistoryDates.mjs';
import { ownersIn } from './buildHistoryOwner.mjs';
import { pullRequestsIn } from './buildHistoryPullRequests.mjs';
import { sampleTest } from './buildHistorySamples.mjs';
import { sessionsIn } from './buildHistorySessions.mjs';
import { stepsIn } from './buildHistorySteps.mjs';

/** The forms of build history, each with a short label for messages. */
export const FORMS = [
  { id: 'owner', label: "mentions of the repository owner's requests or decisions" },
  { id: 'session', label: 'build session labels' },
  { id: 'step', label: 'build step numbers' },
  { id: 'pull-request', label: 'pull request numbers' },
  { id: 'date', label: 'dates of when something was decided, written or checked' },
  { id: 'bare-decision', label: 'comments that hold only a decision number' },
  { id: 'private-link', label: 'links to a claude.ai artifact, session, chat, share or project' },
];

const KINDS = new Set(['comment', 'document']);

/**
 * Every piece of build history in one comment or one document, except a bare decision number and a private link.
 * @param {string} text - One source comment with its markers (`//`, `/* *\/`, `#`), or a whole Markdown document.
 * @param {'comment' | 'document'} kind - What the text is; a bare pull request number counts only in a document.
 * @param {{repository?: string | null, quotedSamples?: boolean}} [options] - This repository's name on GitHub, when
 *   known, so that a link to one of its pull requests counts; and whether a span in double quotes, guillemets or curly
 *   quotes is a sample, as it is only in the files that describe the check itself.
 * @returns {{form: string, index: number, text: string}[]} The matches in the order of the text.
 */
export function historyIn(text, kind, { repository = null, quotedSamples = false } = {}) {
  if (!KINDS.has(kind)) throw new Error(`historyIn: unknown kind ${kind}; use 'comment' or 'document'`);
  const as = (form, matches) => matches.map((m) => ({ form, index: m.index, text: m.text }));
  const isSample = sampleTest(text, kind, { quotedSamples });
  return [
    ...as('owner', ownersIn(text)),
    ...as('session', sessionsIn(text, kind)),
    ...as('step', stepsIn(text)),
    ...as('pull-request', pullRequestsIn(text, kind, repository)),
    ...as('date', datesIn(text, { quotedSamples })),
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

// WHY: the product's own pages (claude.ai/code, claude.ai/new) are public; a page with an ID after its kind is not.
const PRIVATE_LINK =
  /(?<![\w.-])(?:https?:\/\/)?(?:www\.)?claude\.ai\/(?:code\/)?(?:(?:artifacts?|chats?|share|projects?)\/[\w-]+|sessions?[/_][\w-]+)/gi;

/**
 * Every link to a claude.ai artifact, session, chat, share or project page, with or without its scheme, in any
 * letter case.
 * @param {string} text - Any text: a comment, a document or a whole file.
 * @returns {{index: number, text: string}[]} Each link and its offset in the text.
 */
export const privateLinksIn = (text) =>
  [...text.matchAll(PRIVATE_LINK)].map((m) => ({ index: m.index, text: m[0] }));
