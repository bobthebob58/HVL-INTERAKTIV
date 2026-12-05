/**
 * allowanceRise — compares the build-history check's allowance list at the base and in the last commit, for the
 * comment-only proof: the list may only shrink.
 *
 * Why: the allowance list holds how many lines of build history each file may keep. A comment clean-up lowers those
 *      counts in the same change, so the proof lets the list change; but a count raised together with new history
 *      would let that history through both checks. The proof therefore reads the list on both sides (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - The list is `{ file: { form: count } }`. A list absent on one side is empty there. A count that rose, a form
 *     that appeared for a file, and a file that appeared are each named, in file order and then form order, up to
 *     five and how many more. A count must be a number that did not rise; anything else is named as a rise.
 *   - A side that is not valid JSON, or is not such an object of objects, is one problem naming that side.
 * Collaborators: ./gitRun.mjs (UTF-8), ./visibleText.mjs (names on one line); ./changeVerdicts.mjs (the caller).
 * Tests: tools/doc-lint/test/commentOnlyAllowance.test.mjs
 */
import { utf8Text } from './gitRun.mjs';
import { visible } from './visibleText.mjs';

const SHOWN = 5;
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/** A side of the list as an object, or why it is not one; an absent side is empty. */
function listOf(bytes) {
  if (bytes === undefined) return { list: {} };
  let list;
  try {
    list = JSON.parse(utf8Text(bytes) ?? '');
  } catch {
    return { error: 'not valid JSON' };
  }
  const counts = isObject(list) && Object.values(list).every(isObject);
  return counts ? { list } : { error: 'not a list of counts by file and form' };
}

/** Each rise from one list to the next, in words. */
function risesOf(before, after) {
  const rises = [];
  for (const file of Object.keys(after).sort()) {
    if (!Object.hasOwn(before, file)) {
      rises.push(`${visible(file)} appeared`);
      continue;
    }
    for (const form of Object.keys(after[file]).sort()) {
      const [was, is] = [before[file][form], after[file][form]];
      const named = visible(`${file} ${form}`);
      if (!Object.hasOwn(before[file], form)) rises.push(`${named} appeared`);
      else if (!(typeof is === 'number' && typeof was === 'number' && is <= was))
        rises.push(`${named} rose from ${visible(JSON.stringify(was))} to ${visible(JSON.stringify(is))}`);
    }
  }
  return rises;
}

/**
 * Why the list's change is not a shrinking one, if it is not.
 * @param {Uint8Array | undefined} base - The list's bytes at the base, or undefined when it was absent.
 * @param {Uint8Array | undefined} head - The list's bytes in the last commit, or undefined when it is absent.
 * @returns {string | undefined} The reason, without the closing words, or undefined when every count stayed or fell.
 */
export function allowanceRise(base, head) {
  const [before, after] = [listOf(base), listOf(head)];
  if (after.error) return `${after.error} in the last commit`;
  if (before.error) return `${before.error} at the base`;
  const rises = risesOf(before.list, after.list);
  if (rises.length === 0) return undefined;
  const more = rises.length > SHOWN ? ` and ${rises.length - SHOWN} more` : '';
  return `the list may only shrink, but ${rises.slice(0, SHOWN).join(', ')}${more}`;
}
