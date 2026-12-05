/**
 * buildHistorySteps — the step form of the build-history check: a build step's number, and a count of the build's
 * steps.
 *
 * Why: the step a piece of code came from is build history (D-206). The same word names the steps of the flows and
 *      procedures the service runs (a journey, a login, a key rotation), which must pass, or the clean-up would
 *      reword correct text.
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - Matches the word step in any case with a number up to three digits, a letter after it or a range.
 *   - Passes: a step directly after the name of a flow or procedure (FLOWS: «J1's step 3», «the login's step 2»,
 *     «OIDC login step 12», «journey J1, step 13», «the runbook's step 14», a requirement's number such as
 *     «LTI-003 step 3»), or followed by «of» and a number or such a name («step 2 of 3», «step 2 of the LTI
 *     launch»); a step as the text of a link to a heading of the same document; a hyphenated step inside a name
 *     (after «#», «.», «/» or a hyphen, or with a hyphen and a word after it); in a text whose numbered
 *     procedure opens a line with step one and a colon, every line opened so; and a step no larger than the last
 *     step of the procedure around it, hyphenated or not («the last step-2 restart» of a key rotation), where a
 *     procedure is «(1)», «(2)» and on in its block or a Markdown ordered list whose item holds it
 *     (./buildHistoryProcedures.mjs), unless a build cue (below, up to the decision number) stands beside it.
 *   - Of the rest, a step whose largest number is ten or more counts. A smaller one counts only when the words around
 *     it say it is a build step. The build cues: a session label or its possessive (`S6's step 3`, also written
 *     out as «Session 6's») or «repair» just before it; «since» or a verb of building with «in» just before it; a
 *     trap, finding, fix, review or commit «of» it; just after it «review», a verb of building (builds, added,
 *     turned) or a part the build made (unit or integration tests, a bridge, a mapper); «of the repairs» (or review,
 *     build, clean-up) after it; a decision number in its bracket, before or after it. The weaker cues, which a
 *     procedure's own step may carry too: a possessive after it, unless its block (a paragraph, list item, table row
 *     or whole comment) names a journey and none follows the possessive; or the end of a bracket after a comma when
 *     the bracket names no document (a section sign, a numbered section or a link). Otherwise small numbers are
 *     mostly the steps of a described procedure, and precision comes before recall, so a bare present-tense verb
 *     after a small step («step 3 sets …») does not count.
 *   - A count of ten or more steps («took 39 steps», «all 85 steps») counts unless its sentence names a flow, a
 *     check, a gate or another procedure before it («the local gate (144 steps …)»).
 *   - Known limit: a build step below ten with none of the cues above passes («the final code of step 6»), since it
 *     cannot be told from a step of a procedure the text describes; write the build's work in words there.
 * Collaborators: ./buildHistoryForms.mjs (the only caller); ./buildHistorySessions.mjs uses DASH and UNITS;
 *   ./buildHistoryProcedures.mjs (the procedure around a step).
 * Tests: tools/doc-lint/test/buildHistorySteps.test.mjs, tools/doc-lint/test/buildHistoryForms.test.mjs,
 *   tools/doc-lint/test/buildHistoryProcedures.test.mjs, tools/doc-lint/test/buildHistoryExports.test.mjs
 */
import { procedureLength } from './buildHistoryProcedures.mjs';

/** A dash between the two numbers of a range, with an optional space on each side. */
export const DASH = '\\s?[–—-]\\s?';
/** Units after a number that make it a quantity rather than a step or a session. */
export const UNITS =
  'ms|s|secs?|seconds?|min|minutes?|h|hours?|days?|weeks?|times|tabs?|users?|cookies?|MB|KB|GB';

const STEP = new RegExp(
  `\\bsteps?(?:\\s+|-)\\d{1,3}[a-z]?(?:(?:${DASH}|,\\s?|\\s+(?:and|to)\\s+)\\d{1,3}[a-z]?)*(?!\\w|\\s*(?:${UNITS}|px|%)\\b)`,
  'gi',
);
const COUNT = /\b(\d{1,3})\s+(?:(?:more|further|build|small)\s+)?steps\b/gi;
// WHY: a requirement's number (LTI-003, two letters or more) names the procedure that requirement describes.
const FLOWS =
  'J\\d+|[A-Z][A-Z0-9]+-\\d{3}|journeys?|login|launch|flow|procedure|wizard|handshake|runbook|checklist|protocol|' +
  'rotation|install(?:ation)?|setup|drill|spike';
const FLOW_BEFORE = new RegExp(`\\b(?:${FLOWS})(?:['’]s)?[\\s,]{1,2}$`, 'i');
const FLOW_AFTER = new RegExp(
  `^\\s+of\\s+(?:\\d|(?:(?:the|a|an|its|this|each|every)\\s+)?(?:[\\w-]+\\s+){0,2}?(?:${FLOWS})\\b)`,
  'i',
);
const PROCEDURES = new RegExp(
  `\\b(?:${FLOWS}|gates?|checks?|scripts?|tests?|suites?|workflows?|pipelines?|jobs?|guides?|recipes?|routines?)\\b`,
  'i',
);
const SESSION_BEFORE =
  /(?:(?:(?<![\w./#-])S\d|\b(?:session|milestone)\s+\d)(?:['’]s\b)?[»"”']?,?|\brepairs?)\s+$/i;
const BUILT_IN =
  /\b(?:since|until|(?:added|came|moved|changed|introduced|fixed|removed|written|built|done|made|landed|merged|renamed|widened|amended)\s+(?:in|with|by|during))\s+$/i;
const BUILDS_AFTER =
  /^\s+(?:review|builds?|built|adds|added|introduced?s?|brought|brings|turned|moved|rewrote|wrote|removed|fixed|shipped|landed|came|(?:unit|integration|browser|end-to-end)\s+tests?|bridge|mapper)\b/i;
const POSSESSIVE = /^['’]s\b/;
const OWNS_JOURNEY = /^['’]s\s+(?:[\w-]+\s+)?(?:J\d+|journeys?)\b/i;
// WHY: a trap, finding or fix «of step 3» belongs to the step of the build that met it.
const FOUND_IN = /\b(?:traps?|findings?|fix(?:es)?|reviews?|commits?)(?:\s*\([a-z0-9]\))?\s+of\s+$/i;
const JOURNEY = /\b(?:J\d+|journeys?)\b/i;
// WHY: a blank line, a table row or a list item starts a new block, which is as far as a journey's name reaches.
const BLOCK_EDGE = /\n[ \t]*(?:(?:\/\/+|\*+(?!\/)|#+|>+)[ \t]*)?(?=\n)|\n(?=[ \t]*(?:\||[-+] |\d+\. ))/g;
const OF_THE_BUILD =
  /^\s+of\s+the\s+(?:[\w-]+\s+)?(?:repairs?|reviews?|build|clean-up|milestones?|sessions?)\b/i;
const NAMES_DOCUMENT = /§|\bsections?\s+\d|\.md\b|\]\(/;
const PROCEDURE_LINE = /^[\s/>*#\-\d.)]*\**$/;
const LINE_MARKERS = /\n[ \t]*(?:\/\/+|\*+|#+|>+)?/g;

/** The text inside the bracket that is still open at the end of `before`, or null when none is. */
function openBracket(before) {
  let depth = 0;
  for (let i = before.length - 1; i >= 0; i -= 1) {
    if (before[i] === ')') depth += 1;
    else if (before[i] === '(' && depth === 0) return before.slice(i + 1);
    else if (before[i] === '(') depth -= 1;
  }
  return null;
}

/** The block of text (a paragraph, a list item, a table row or a whole comment) that holds an offset. */
function blockAround(text, index) {
  let [start, end] = [0, text.length];
  for (const edge of text.matchAll(BLOCK_EDGE)) {
    if (edge.index >= index) {
      end = edge.index;
      break;
    }
    start = edge.index;
  }
  return text.slice(start, end);
}

/** True when the words around a step say it is a build step, even beside a numbered procedure. */
function hasBuildCue(wide, after) {
  const before = wide.slice(-40);
  if (SESSION_BEFORE.test(before) || BUILT_IN.test(before) || FOUND_IN.test(before)) return true;
  if (BUILDS_AFTER.test(after) || OF_THE_BUILD.test(after)) return true;
  const bracket = openBracket(wide);
  const rest = after.slice(0, Math.max(0, after.indexOf(')')));
  return bracket !== null && /\bD-\d{3,4}\b/.test(bracket + rest);
}

/** True when a weaker cue, one a procedure's own step may carry too, says a step below ten is a build step. */
function hasWeakCue(wide, after, block) {
  // WHY: a possessive is a build cue, but a journey's step takes one too, as in «step 2's share» of a journey's
  // poll; a journey named right after the possessive is then the build step's own work, as in «step 8's J2 test»
  if (POSSESSIVE.test(after)) return OWNS_JOURNEY.test(after) || !JOURNEY.test(block);
  const bracket = openBracket(wide);
  return bracket !== null && /,\s*$/.test(bracket) && /^\s*\)/.test(after) && !NAMES_DOCUMENT.test(bracket);
}

/** True when a hyphenated step is part of a name, or the step is the text of a link to a heading. */
function isNamePart(text, m, end) {
  if (/^steps?-/i.test(m[0]) && (/[#./-]$/.test(text.slice(0, m.index)) || /^-\w/.test(text.slice(end))))
    return true;
  return text[m.index - 1] === '[' && text.startsWith('](#', end);
}

/** Every count of ten or more steps whose sentence names no procedure before it. */
const stepCountsIn = (text) =>
  [...text.matchAll(COUNT)].filter((m) => {
    if (Number(m[1]) < 10) return false;
    const sentence = text
      .slice(Math.max(0, m.index - 200), m.index)
      .split(/[.!?](?:\s|$)|\n[ \t>]*\n|\|/)
      .pop();
    return !PROCEDURES.test(sentence);
  });

/**
 * Every build step number, and every count of the build's steps, in one comment or one document.
 * @param {string} text - One source comment with its markers, or a whole Markdown document.
 * @returns {{index: number, text: string}[]} Each match and its offset in the text.
 */
export function stepsIn(text) {
  const procedure = /^[\s/>*#\-\d.)]*\**step\s+1\b\**[:.)]/im.test(text);
  const steps = [...text.matchAll(STEP)].filter((m) => {
    const end = m.index + m[0].length;
    const wide = text.slice(Math.max(0, m.index - 160), m.index).replace(LINE_MARKERS, ' ');
    const after = text.slice(end, end + 120).replace(LINE_MARKERS, ' ');
    if (FLOW_BEFORE.test(wide) || FLOW_AFTER.test(after) || isNamePart(text, m, end)) return false;
    const lineStart = text.lastIndexOf('\n', m.index) + 1;
    const opensLine = PROCEDURE_LINE.test(text.slice(lineStart, m.index));
    if (procedure && opensLine && /^\**[:.)]/.test(text.slice(end))) return false;
    const largest = Math.max(...m[0].match(/\d+/g).map(Number));
    const block = blockAround(text, m.index);
    const cue = hasBuildCue(wide, after);
    // WHY: «the last step-2 restart» of a key rotation numbered (1) to (3) is that rotation's own step, but
    // «Fixed in step 2» beside a list that numbers (1) and (2) is still the build's.
    if (!cue && largest <= procedureLength(text, m.index, block)) return false;
    return largest >= 10 || /^steps?-/i.test(m[0]) || cue || hasWeakCue(wide, after, block);
  });
  return [...steps, ...stepCountsIn(text)].map((m) => ({ index: m.index, text: m[0] }));
}
